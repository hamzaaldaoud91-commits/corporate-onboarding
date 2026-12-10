import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DemoService } from './_services/demo.service';
import { ToastContainerComponent } from './core/toast/toast-container.component';
import { DemoPanelComponent } from './layout/demo-panel/demo-panel.component';
import { HeaderComponent } from './layout/header/header.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TranslatePipe, HeaderComponent, ToastContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#main">{{ 'app.skipToContent' | translate }}</a>
    <app-header (openDemo)="openDemo()" />
    <main id="main" class="container-xl app-main" tabindex="-1">
      <router-outlet />
    </main>
    <app-toast-container />
  `,
})
export class App {
  private readonly dialog = inject(Dialog);

  constructor() {
    inject(DemoService).refresh().subscribe();
  }

  protected openDemo(): void {
    this.dialog.open(DemoPanelComponent, {
      ariaLabelledBy: 'demo-title',
      panelClass: 'app-dialog-panel',
      backdropClass: 'app-dialog-backdrop',
    });
  }
}
