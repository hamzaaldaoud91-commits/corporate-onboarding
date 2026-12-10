import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, shareReplay, tap, throwError } from 'rxjs';
import { CompanyCategory } from '../_models/application.models';
import { DocumentRequirement, LookupOption, ReferenceData } from '../_models/reference-data.models';
import { LanguageService } from '../core/i18n/language.service';

type LookupList = Exclude<keyof ReferenceData, 'documentRequirements' | 'tradeLicenceMaxSizeMb'>;

@Injectable({ providedIn: 'root' })
export class ReferenceDataService {
  private readonly http = inject(HttpClient);
  private readonly language = inject(LanguageService);
  private request?: Observable<ReferenceData>;

  readonly data = signal<ReferenceData | null>(null);

  load(): Observable<ReferenceData> {
    this.request ??= this.http.get<ReferenceData>('/api/reference-data').pipe(
      tap((data) => this.data.set(data)),
      shareReplay(1),
      catchError((error: unknown) => {
        this.request = undefined;
        return throwError(() => error);
      }),
    );
    return this.request;
  }

  options(list: LookupList, parentCode?: string | null): LookupOption[] {
    const options = this.data()?.[list] ?? [];
    return parentCode === undefined ? options : options.filter((option) => option.parentCode === parentCode);
  }

  name(list: LookupList, code: string | null | undefined): string {
    if (!code) return '';
    const option = this.options(list).find((item) => item.code === code);
    return option ? this.language.nameOf(option) : code;
  }

  checklist(category: CompanyCategory | null | undefined): DocumentRequirement[] {
    return (this.data()?.documentRequirements ?? []).filter((requirement) => requirement.category === category);
  }
}
