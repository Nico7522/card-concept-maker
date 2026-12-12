import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Privacy policy. Describes what the app and its API really do with personal
 * data: update it together with any change of the collected data, of the
 * third-party services (Firebase, Sightengine, Gmail...) or of the hosting.
 */
@Component({
  selector: 'app-privacy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './privacy.component.html',
})
export class PrivacyComponent {
  readonly lastUpdate = 'December 12, 2026';
}
