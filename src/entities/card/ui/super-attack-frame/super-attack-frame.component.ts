import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { getSuperAttackIcon } from '../../config/super-attack-icons';
import { SuperAttackIcon } from '../../model/super-attack-icon';
import { KiMeterComponent } from '../ki-meter/ki-meter.component';

// Image drawn on the top left of the border (e.g. "Ultra Super Attack")
export interface SuperAttackFrameLabel {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * One super attack of the details modal: name, logo, ki, effect, level and
 * secondary effect, inside a bordered frame.
 */
@Component({
  selector: 'app-super-attack-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KiMeterComponent],
  templateUrl: './super-attack-frame.component.html',
  styleUrl: './super-attack-frame.component.css',
})
export class SuperAttackFrameComponent {
  name = input<string>();
  // Shown in red when the attack has no name
  missingNameText = input.required<string>();
  icon = input<SuperAttackIcon>();
  // Shown above the effect when set (EX super attack)
  activationCondition = input<string>();
  effect = input<string>();
  // Ki needed to launch the attack ("From 12"); the ki section is hidden when null
  kiFrom = input<number | null>(null);
  // Adds the LR part (up to 24 ki) to the ki meter
  hasLegendaryKiMeter = input(false);
  level = input.required<string>();
  secondaryEffect = input.required<string>();
  // Tailwind class of the border color; the default border color otherwise
  borderClass = input('');
  label = input<SuperAttackFrameLabel>();

  iconConfig = computed(() => getSuperAttackIcon(this.icon()));
  // Room above the frame for the images that sit on its border
  hasImageOnBorder = computed(() => !!this.iconConfig() || !!this.label());
}
