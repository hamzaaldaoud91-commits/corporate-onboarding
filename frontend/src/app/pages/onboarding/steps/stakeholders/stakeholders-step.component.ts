import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Dialog } from '@angular/cdk/dialog';
import { TranslatePipe } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { AuditService } from '../../../../_services/audit.service';
import { ReferenceDataService } from '../../../../_services/reference-data.service';
import { ConfirmDialogService } from '../../../../_shared/confirm-dialog/confirm-dialog.service';
import { WizardActionsComponent } from '../../../../_shared/wizard-actions/wizard-actions.component';
import { STAKEHOLDERS_MAXIMUM } from '../../../../_validation/patterns';
import { stakeholderListSchema, totalOwnership } from '../../../../_validation/stakeholder.schema';
import { problemMessage, toApiProblem } from '../../../../core/http/api-problem';
import { LanguageService } from '../../../../core/i18n/language.service';
import { ToastService } from '../../../../core/toast/toast.service';
import { OnboardingStore, StakeholderDraft } from '../../onboarding.store';
import { injectStepTools } from '../../step-tools';
import { StakeholderDialogComponent, StakeholderDialogData } from './stakeholder-dialog.component';

@Component({
  selector: 'app-stakeholders-step',
  imports: [TranslatePipe, DecimalPipe, WizardActionsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stakeholders-step.component.html',
})
export class StakeholdersStepComponent {
  protected readonly store = inject(OnboardingStore);
  protected readonly refData = inject(ReferenceDataService);
  protected readonly language = inject(LanguageService);
  private readonly dialog = inject(Dialog);
  private readonly dialogs = inject(ConfirmDialogService);
  private readonly audit = inject(AuditService);
  private readonly toasts = inject(ToastService);
  protected readonly tools = injectStepTools(4);

  protected readonly maximum = STAKEHOLDERS_MAXIMUM;
  protected readonly list = this.store.stakeholders;
  protected readonly total = computed(() => totalOwnership(this.list()));
  protected readonly overLimit = computed(() => this.total() > 100);
  protected readonly full = computed(() => this.list().length >= STAKEHOLDERS_MAXIMUM);
  protected readonly attempted = signal(false);

  protected readonly listErrors = computed(() => {
    const result = stakeholderListSchema.safeParse(this.list());
    return result.success ? [] : [...new Set(result.error.issues.map((issue) => issue.message))];
  });
  protected readonly shownErrors = computed(() => (this.attempted() ? this.listErrors() : this.overLimit() ? this.listErrors() : []));
  protected readonly canProceed = computed(() => this.listErrors().length === 0);

  protected displayName(stakeholder: StakeholderDraft): string {
    return (stakeholder.type === 'Individual' ? stakeholder.fullName : stakeholder.entityName) ?? '';
  }

  protected country(stakeholder: StakeholderDraft): string {
    return this.refData.name('countries', stakeholder.type === 'Individual' ? stakeholder.nationality : stakeholder.countryOfIncorporation);
  }

  protected isUs(stakeholder: StakeholderDraft): boolean {
    return stakeholder.usTaxId !== null;
  }

  protected async add(): Promise<void> {
    if (this.full()) {
      this.tools.announce('validation.stakeholdersMaximum');
      return;
    }
    const added = await this.openDialog({ stakeholder: null });
    if (!added) return;
    this.list.update((list) => [...list, added]);
    this.audit.log('stakeholder.added', { type: added.type, role: added.role, ownership: added.ownershipPercentage }, this.store.id());
    this.tools.announce('steps.stakeholders.added', { name: this.displayName(added) });
  }

  protected async edit(stakeholder: StakeholderDraft): Promise<void> {
    const edited = await this.openDialog({ stakeholder });
    if (!edited) return;
    this.list.update((list) => list.map((item) => (item.localId === stakeholder.localId ? edited : item)));
    const changed = Object.keys(edited).filter(
      (key) => JSON.stringify(edited[key as keyof StakeholderDraft]) !== JSON.stringify(stakeholder[key as keyof StakeholderDraft]),
    );
    this.audit.log('stakeholder.updated', { type: edited.type, changedFields: changed.join(',') || 'none' }, this.store.id());
  }

  protected async remove(stakeholder: StakeholderDraft): Promise<void> {
    const confirmed = await this.dialogs.confirm(
      'steps.stakeholders.removeTitle',
      'steps.stakeholders.removeMessage',
      'common.remove',
      { name: this.displayName(stakeholder) },
    );
    if (!confirmed) return;
    this.list.update((list) => list.filter((item) => item.localId !== stakeholder.localId));
    this.audit.log('stakeholder.removed', { type: stakeholder.type, ownership: stakeholder.ownershipPercentage }, this.store.id());
    this.tools.announce('steps.stakeholders.removed', { name: this.displayName(stakeholder) });
  }

  protected next(): void {
    if (!this.canProceed()) {
      this.attempted.set(true);
      this.tools.revealErrors(undefined, this.listErrors()[0]);
      return;
    }

    this.store.saveStakeholders().subscribe({
      next: () => this.tools.goNext(),
      error: (failure: unknown) => {
        const message = problemMessage(toApiProblem(failure));
        this.toasts.error(message.key, message.params);
      },
    });
  }

  private openDialog(data: StakeholderDialogData): Promise<StakeholderDraft | undefined> {
    const ref = this.dialog.open<StakeholderDraft, StakeholderDialogData>(StakeholderDialogComponent, {
      data,
      ariaLabelledBy: 'stakeholder-dialog-title',
      panelClass: 'app-dialog-panel',
      backdropClass: 'app-dialog-backdrop',
      disableClose: false,
    });
    return firstValueFrom(ref.closed);
  }
}
