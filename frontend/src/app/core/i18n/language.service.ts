import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';

export type AppLanguage = 'en' | 'ar';

const STORAGE_KEY = 'onboarding.language';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly document = inject(DOCUMENT);

  readonly lang = signal<AppLanguage>('en');
  readonly dir = computed(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));
  readonly locale = computed(() => (this.lang() === 'ar' ? 'ar-AE' : 'en-GB'));

  init(): Observable<unknown> {
    return this.use(localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en');
  }

  toggle(): void {
    this.use(this.lang() === 'ar' ? 'en' : 'ar').subscribe();
  }

  use(lang: AppLanguage): Observable<unknown> {
    this.lang.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);

    const html = this.document.documentElement;
    html.lang = lang;
    html.dir = this.dir();

    const bootstrap = this.document.getElementById('bootstrap-css');
    if (bootstrap instanceof HTMLLinkElement) {
      bootstrap.href = `vendor/bootstrap/bootstrap${lang === 'ar' ? '.rtl' : ''}.min.css`;
    }

    return this.translate.use(lang);
  }

  nameOf(option: { nameEn: string; nameAr: string } | null | undefined): string {
    if (!option) return '';
    return this.lang() === 'ar' ? option.nameAr : option.nameEn;
  }
}
