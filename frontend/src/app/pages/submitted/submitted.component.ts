import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { ApplicationsService } from '../../_services/applications.service';
import { LanguageService } from '../../core/i18n/language.service';

@Component({
  selector: 'app-submitted',
  imports: [RouterLink, DatePipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="submitted" aria-labelledby="submitted-title">
      @if (application.hasValue()) {
        @let app = application.value();
        <div class="submitted-icon" aria-hidden="true"><i class="bi bi-check2-circle"></i></div>
        <h1 id="submitted-title" class="h3" tabindex="-1">{{ 'submitted.title' | translate }}</h1>
        <p class="mb-1">{{ 'submitted.message' | translate: { company: app.lead.companyName } }}</p>
        <p class="submitted-reference" data-testid="submitted-reference">
          <span class="text-body-secondary">{{ 'submitted.reference' | translate }}</span>
          <strong dir="ltr">{{ app.reference }}</strong>
        </p>
        @if (app.submittedAt) {
          <p class="small text-body-secondary">{{ app.submittedAt | date: 'd MMM y, HH:mm' : undefined : language.locale() }}</p>
        }
        <a routerLink="/" class="btn btn-primary mt-2">{{ 'submitted.backToDashboard' | translate }}</a>
      } @else if (application.error()) {
        <p role="alert">{{ 'apiErrors.Application.NotFound' | translate }}</p>
        <a routerLink="/" class="btn btn-outline-primary">{{ 'submitted.backToDashboard' | translate }}</a>
      } @else {
        <p role="status"><span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>{{ 'common.loading' | translate }}</p>
      }
    </section>
  `,
})
export class SubmittedComponent {
  readonly id = input.required<string>();
  protected readonly language = inject(LanguageService);
  private readonly api = inject(ApplicationsService);

  protected readonly application = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.get(params),
  });
}
