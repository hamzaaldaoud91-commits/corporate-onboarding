import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import {
  Application,
  CompanyCategory,
  Stakeholder,
  StakeholderRequest,
  SubmissionResponse,
} from '../../_models/application.models';
import { TradeLicenceUpload, UploadedDocument } from '../../_models/document.models';
import { ApplicationsService } from '../../_services/applications.service';
import { AuditService } from '../../_services/audit.service';
import { newId } from '../../_utils/new-id';
import { totalOwnership } from '../../_validation/stakeholder.schema';
import {
  createCompanyForm,
  createConsentsForm,
  createLeadForm,
  createTradeLicenceForm,
} from './onboarding.forms';
import { furthestStep } from './wizard-steps';

export interface Verification {
  target: string;
  token: string | null;
}

export interface StakeholderDraft extends StakeholderRequest {
  localId: string;
}

@Injectable()
export class OnboardingStore {
  private readonly api = inject(ApplicationsService);
  private readonly audit = inject(AuditService);

  readonly application = signal<Application | null>(null);
  readonly id = computed(() => this.application()?.id ?? null);
  readonly furthestStep = computed(() => furthestStep(this.application()));
  readonly saving = signal(false);

  readonly leadForm = createLeadForm();
  readonly licenceForm = createTradeLicenceForm();
  readonly companyForm = createCompanyForm();
  readonly consentsForm = createConsentsForm();
  readonly stakeholders = signal<StakeholderDraft[]>([]);

  readonly mobileVerification = signal<Verification | null>(null);
  readonly emailVerification = signal<Verification | null>(null);
  readonly licenceFile = signal<UploadedDocument | null>(null);
  readonly documents = signal<UploadedDocument[]>([]);

  private submissionKey = newId();
  private freshEntry = false;

  load(id: string): Observable<Application> {
    return this.api.get(id).pipe(
      tap((application) => {
        this.reset();
        this.fill(application);
        this.freshEntry = true;
      }),
    );
  }

  consumeFreshEntry(): boolean {
    const fresh = this.freshEntry;
    this.freshEntry = false;
    return fresh;
  }

  reset(): void {
    this.application.set(null);
    this.leadForm.reset();
    this.licenceForm.reset();
    this.licenceForm.controls.licenceNumber.enable();
    this.companyForm.reset();
    this.consentsForm.reset();
    this.stakeholders.set([]);
    this.mobileVerification.set(null);
    this.emailVerification.set(null);
    this.licenceFile.set(null);
    this.documents.set([]);
    this.submissionKey = newId();
    this.freshEntry = false;
  }

  saveLead(): Observable<Application> {
    const lead = this.leadForm.getRawValue();
    const request = {
      companyName: lead.companyName.trim(),
      representativeName: lead.representativeName.trim(),
      email: lead.email.trim().toLowerCase(),
      mobile: lead.mobile.trim(),
    };
    const existing = this.application();
    const mobileToken = this.mobileVerification()?.token ?? null;
    const emailToken = this.emailVerification()?.token ?? null;

    const call = existing
      ? this.api.updateLead(existing.id, { ...request, mobileVerificationToken: mobileToken, emailVerificationToken: emailToken })
      : this.api.create({ ...request, mobileVerificationToken: mobileToken ?? '', emailVerificationToken: emailToken ?? '' });

    return this.saving$(call).pipe(
      tap((saved) => {
        if (existing) {
          this.logStep(1, saved.id, changedFields(existing.lead, saved.lead));
        } else {
          this.audit.log('application.created', { reference: saved.reference }, saved.id);
        }
        this.application.set(saved);
        this.mobileVerification.set({ target: saved.lead.mobile, token: null });
        this.emailVerification.set({ target: saved.lead.email, token: null });
      }),
    );
  }

  applyOcr(upload: TradeLicenceUpload): void {
    this.licenceFile.set(upload.document);
    const controls = this.licenceForm.controls;
    controls.fileId.setValue(upload.document.id);
    controls.fileId.markAsTouched();

    const { ocr } = upload;
    if (!ocr.succeeded) return;
    if (controls.licenceNumber.enabled && ocr.licenceNumber) controls.licenceNumber.setValue(ocr.licenceNumber);
    if (ocr.legalType) controls.legalType.setValue(ocr.legalType);
    if (ocr.issueDate) controls.issueDate.setValue(ocr.issueDate);
    if (ocr.expiryDate) controls.expiryDate.setValue(ocr.expiryDate);
    this.licenceForm.markAllAsTouched();
  }

  saveTradeLicence(): Observable<Application> {
    const id = this.requireId();
    const value = this.licenceForm.getRawValue();
    return this.saving$(
      this.api.saveTradeLicence(id, {
        licenceNumber: value.licenceNumber.trim().toUpperCase(),
        legalType: value.legalType,
        issueDate: value.issueDate,
        expiryDate: value.expiryDate,
      }),
    ).pipe(
      tap((saved) => {
        this.logStep(2, saved.id, changedFields(this.application()?.tradeLicence ?? {}, saved.tradeLicence, ['file', 'isLocked']));
        this.application.set(saved);
        this.licenceForm.controls.licenceNumber.setValue(saved.tradeLicence.licenceNumber ?? '');
        this.licenceForm.controls.licenceNumber.disable();
      }),
    );
  }

  saveCompany(): Observable<Application> {
    const id = this.requireId();
    const value = this.companyForm.getRawValue();
    return this.saving$(
      this.api.saveCompany(id, { ...value, companyType: value.companyType as CompanyCategory }),
    ).pipe(
      tap((saved) => {
        this.logStep(3, saved.id, changedFields(this.application()?.company ?? {}, saved.company));
        this.application.set(saved);
        this.documents.set(saved.documents);
      }),
    );
  }

  saveStakeholders(): Observable<Application> {
    const id = this.requireId();
    const stakeholders = this.stakeholders().map(({ localId: _localId, ...stakeholder }) => stakeholder);
    return this.saving$(this.api.saveStakeholders(id, { stakeholders })).pipe(
      tap((saved) => {
        this.audit.log(
          'step.saved',
          { step: 4, stakeholders: saved.stakeholders.length, totalOwnership: totalOwnership(saved.stakeholders) },
          saved.id,
        );
        this.application.set(saved);
        this.stakeholders.set(saved.stakeholders.map(toDraft));
      }),
    );
  }

  documentSaved(document: UploadedDocument): void {
    this.documents.update((list) => [...list.filter((d) => d.documentType !== document.documentType), document]);
  }

  documentRemoved(documentType: string): void {
    this.documents.update((list) => list.filter((d) => d.documentType !== documentType));
  }

  completeDocuments(): Observable<Application> {
    const id = this.requireId();
    return this.saving$(this.api.completeDocuments(id)).pipe(
      tap((saved) => {
        this.audit.log('step.saved', { step: 5, documentsUploaded: saved.documents.length }, saved.id);
        this.application.set(saved);
      }),
    );
  }

  submit(): Observable<SubmissionResponse> {
    const id = this.requireId();
    return this.saving$(this.api.submit(id, this.consentsForm.getRawValue(), this.submissionKey)).pipe(
      tap({
        next: (submission) => {
          this.audit.log('application.submitted', { reference: submission.reference }, id);
          this.application.update((app) => (app ? { ...app, status: submission.status, submittedAt: submission.submittedAt } : app));
        },
        error: () => this.audit.log('application.submit.failed', {}, id),
      }),
    );
  }

  private fill(application: Application): void {
    this.application.set(application);
    const { lead, tradeLicence, company } = application;

    this.leadForm.reset({ ...lead });
    this.mobileVerification.set({ target: lead.mobile, token: null });
    this.emailVerification.set({ target: lead.email, token: null });

    this.licenceFile.set(tradeLicence.file);
    this.licenceForm.reset({
      fileId: tradeLicence.file?.id ?? '',
      licenceNumber: tradeLicence.licenceNumber ?? '',
      legalType: tradeLicence.legalType ?? '',
      issueDate: tradeLicence.issueDate ?? '',
      expiryDate: tradeLicence.expiryDate ?? '',
    });
    if (tradeLicence.isLocked) this.licenceForm.controls.licenceNumber.disable();

    this.companyForm.reset({
      companyType: company.companyType ?? '',
      sector: company.sector ?? '',
      industry: company.industry ?? '',
      staffRange: company.staffRange ?? '',
      emirate: company.emirate ?? '',
      branch: company.branch ?? '',
      currencies: [...company.currencies],
    });

    this.stakeholders.set(application.stakeholders.map(toDraft));
    this.documents.set(application.documents);
  }

  private saving$<T>(call: Observable<T>): Observable<T> {
    this.saving.set(true);
    return call.pipe(finalize(() => this.saving.set(false)));
  }

  private logStep(step: number, applicationId: string, fields: string[]): void {
    this.audit.log('step.saved', { step, changedFields: fields.join(',') || 'none' }, applicationId);
  }

  private requireId(): string {
    const id = this.id();
    if (!id) throw new Error('The application has not been created yet.');
    return id;
  }
}

export function toDraft(stakeholder: Stakeholder): StakeholderDraft {
  return { ...stakeholder, localId: stakeholder.id };
}

function changedFields(before: object, after: object, ignore: string[] = []): string[] {
  const previous = before as Record<string, unknown>;
  return Object.entries(after as Record<string, unknown>)
    .filter(([key, value]) => !ignore.includes(key) && JSON.stringify(previous[key] ?? null) !== JSON.stringify(value ?? null))
    .map(([key]) => key);
}
