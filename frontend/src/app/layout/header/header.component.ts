import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DemoService } from '../../_services/demo.service';
import { LanguageService } from '../../core/i18n/language.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="app-header">
      <div class="container-xl app-header-inner">
        <a routerLink="/" class="brand">
          <span class="brand-mark" aria-hidden="true"><i class="bi bi-bank2"></i></span>
          <span>
            <span class="brand-name">{{ 'app.name' | translate }}</span>
            <span class="brand-sub">{{ 'app.tagline' | translate }}</span>
          </span>
        </a>
        <div class="header-actions">
          @if (demo.state()) {
            <button type="button" class="btn btn-sm btn-outline-light" (click)="openDemo.emit()" data-testid="demo-tools"
                    [attr.aria-label]="'demo.button' | translate">
              <i class="bi bi-tools" aria-hidden="true"></i><span class="btn-label ms-1">{{ 'demo.button' | translate }}</span>
            </button>
          }
          <button type="button" class="btn btn-sm btn-light" (click)="language.toggle()"
                  [attr.lang]="language.lang() === 'ar' ? 'en' : 'ar'" data-testid="language-toggle">
            <i class="bi bi-translate me-1" aria-hidden="true"></i>{{ language.lang() === 'ar' ? 'English' : 'العربية' }}
          </button>
        </div>
      </div>
    </header>
  `,
})
export class HeaderComponent {
  protected readonly language = inject(LanguageService);
  protected readonly demo = inject(DemoService);
  readonly openDemo = output<void>();
}
