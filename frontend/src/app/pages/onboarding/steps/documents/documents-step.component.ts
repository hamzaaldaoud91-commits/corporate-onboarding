import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { UploadedDocument } from '../../../../_models/document.models';
import { ReferenceDataService } from '../../../../_services/reference-data.service';
import { WizardActionsComponent } from '../../../../_shared/wizard-actions/wizard-actions.component';
import { problemMessage, toApiProblem } from '../../../../core/http/api-problem';
import { ToastService } from '../../../../core/toast/toast.service';
import { OnboardingStore } from '../../onboarding.store';
import { injectStepTools } from '../../step-tools';
import { DocumentItemComponent } from './document-item.component';

@Component({
  selector: 'app-documents-step',
  imports: [TranslatePipe, DocumentItemComponent, WizardActionsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './documents-step.component.html',
})
export class DocumentsStepComponent {
  protected readonly store = inject(OnboardingStore);
  private readonly refData = inject(ReferenceDataService);
  private readonly toasts = inject(ToastService);
  protected readonly tools = injectStepTools(5);

  protected readonly category = computed(() => this.store.application()?.company.companyType ?? null);
  protected readonly checklist = computed(() => this.refData.checklist(this.category()));
  protected readonly uploadedCount = computed(
    () => this.checklist().filter((requirement) => this.documentFor(requirement.code) !== null).length,
  );

  private readonly busyItems = signal<ReadonlySet<string>>(new Set());
  protected readonly busy = computed(() => this.busyItems().size > 0);

  protected documentFor(code: string): UploadedDocument | null {
    return this.store.documents().find((document) => document.documentType === code) ?? null;
  }

  protected onBusy(code: string, busy: boolean): void {
    this.busyItems.update((items) => {
      const next = new Set(items);
      if (busy) next.add(code);
      else next.delete(code);
      return next;
    });
  }

  protected next(): void {
    if (this.busy()) {
      this.tools.announce('documents.waitForUploads');
      return;
    }

    this.store.completeDocuments().subscribe({
      next: () => this.tools.goNext(),
      error: (failure: unknown) => {
        const message = problemMessage(toApiProblem(failure));
        this.toasts.error(message.key, message.params);
      },
    });
  }
}
