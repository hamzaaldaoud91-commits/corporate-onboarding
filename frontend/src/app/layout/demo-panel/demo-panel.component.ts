import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DemoService } from '../../_services/demo.service';
import { ToastService } from '../../core/toast/toast.service';

interface SampleFile {
  file: string;
  scenario: string;
}

@Component({
  selector: 'app-demo-panel',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-dialog app-dialog-wide">
      <div class="app-dialog-header">
        <h2 class="h5 mb-0" id="demo-title"><i class="bi bi-tools me-2" aria-hidden="true"></i>{{ 'demo.title' | translate }}</h2>
        <button type="button" class="btn-close" [attr.aria-label]="'common.close' | translate" (click)="close()"></button>
      </div>
      @if (demo.state(); as state) {
        <div class="app-dialog-body">
          <dl class="demo-facts">
            <dt>{{ 'demo.otpCode' | translate }}</dt>
            <dd><code>{{ state.otpCode }}</code></dd>
            <dt>{{ 'demo.duplicateSubmitted' | translate }}</dt>
            <dd><code>{{ state.submittedLicenceNumber }}</code></dd>
            <dt>{{ 'demo.duplicateDraft' | translate }}</dt>
            <dd><code>{{ state.draftLicenceNumber }}</code></dd>
            <dt>{{ 'demo.uploadFailure' | translate }}</dt>
            <dd>{{ 'demo.uploadFailureText' | translate: { keyword: state.uploadFailureKeyword } }}</dd>
          </dl>

          <div class="form-check form-switch my-3">
            <input class="form-check-input" type="checkbox" role="switch" id="fail-next" [checked]="state.failNextSubmission"
                   (change)="setFailure($event)" data-testid="fail-next-submission" />
            <label class="form-check-label" for="fail-next">{{ 'demo.failNext' | translate }}</label>
          </div>

          <h3 class="h6">{{ 'demo.samples' | translate }}</h3>
          <ul class="demo-samples">
            @for (sample of samples; track sample.file) {
              <li>
                <a [href]="'samples/' + sample.file" download>{{ sample.file }}</a>
                <span class="text-body-secondary small">{{ sample.scenario | translate }}</span>
              </li>
            }
          </ul>
        </div>
        <div class="app-dialog-footer">
          <button type="button" class="btn btn-outline-danger" [disabled]="resetting()" (click)="reset()">
            <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>{{ 'demo.reset' | translate }}
          </button>
          <button type="button" class="btn btn-primary" (click)="close()">{{ 'common.close' | translate }}</button>
        </div>
      }
    </div>
  `,
})
export class DemoPanelComponent {
  protected readonly demo = inject(DemoService);
  private readonly dialogRef = inject(DialogRef);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  protected readonly resetting = signal(false);

  protected readonly samples: SampleFile[] = [
    { file: 'trade-licence.pdf', scenario: 'demo.sample.valid' },
    { file: 'trade-licence-expired.pdf', scenario: 'demo.sample.expired' },
    { file: 'trade-licence-duplicate-submitted.pdf', scenario: 'demo.sample.duplicateSubmitted' },
    { file: 'trade-licence-duplicate-draft.pdf', scenario: 'demo.sample.duplicateDraft' },
    { file: 'trade-licence-unreadable.pdf', scenario: 'demo.sample.unreadable' },
    { file: 'company-document.pdf', scenario: 'demo.sample.document' },
    { file: 'passport-copy.png', scenario: 'demo.sample.image' },
    { file: 'upload-fail.pdf', scenario: 'demo.sample.uploadFail' },
  ];

  protected setFailure(event: Event): void {
    const enabled = event.target instanceof HTMLInputElement && event.target.checked;
    this.demo.setSubmissionFailure(enabled).subscribe();
  }

  protected reset(): void {
    this.resetting.set(true);
    this.demo.reset().subscribe({
      next: () => {
        this.resetting.set(false);
        this.toasts.success('demo.resetDone');
        this.close();
        void this.router.navigateByUrl('/').then(() => location.reload());
      },
      error: () => this.resetting.set(false),
    });
  }

  protected close(): void {
    this.dialogRef.close();
  }
}
