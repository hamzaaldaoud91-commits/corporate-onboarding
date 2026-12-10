import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { debounceTime } from 'rxjs';
import { APPLICATION_STATUSES, ApplicationStatus, ApplicationSummary } from '../../_models/application.models';
import { ApplicationsService } from '../../_services/applications.service';
import { StatusBadgeComponent } from '../../_shared/status-badge/status-badge.component';
import { LanguageService } from '../../core/i18n/language.service';

type SortOrder = 'newest' | 'oldest';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, DatePipe, TranslatePipe, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly api = inject(ApplicationsService);
  protected readonly language = inject(LanguageService);

  protected readonly statuses = APPLICATION_STATUSES;
  protected readonly search = signal('');
  protected readonly status = signal<ApplicationStatus | ''>('');
  protected readonly sort = signal<SortOrder>('newest');

  private readonly searchTerm = toSignal(toObservable(this.search).pipe(debounceTime(300)), { initialValue: '' });

  protected readonly applications = rxResource({
    params: () => ({ search: this.searchTerm(), status: this.status() || null }),
    stream: ({ params }) => this.api.list(params),
  });

  protected readonly rows = computed<ApplicationSummary[]>(() => {
    const rows = this.applications.hasValue() ? [...this.applications.value()] : [];
    return this.sort() === 'newest' ? rows : rows.reverse();
  });

  protected readonly filtered = computed(() => this.searchTerm().trim() !== '' || this.status() !== '');

  protected toggleSort(): void {
    this.sort.update((order) => (order === 'newest' ? 'oldest' : 'newest'));
  }

  protected clearFilters(): void {
    this.search.set('');
    this.status.set('');
  }
}
