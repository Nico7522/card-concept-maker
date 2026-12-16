import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { FinishSkill } from '../../model/standby-type';
import { getFinishSkillType } from '../../config/finish-skill-types';
import { getSuperAttackIcon } from '../../config/super-attack-icons';
import { DetailsToggleDirective } from '../details-toggle.directive';
import { DetailsPopupComponent } from '../details-popup/details-popup.component';

/**
 * One finish skill of the Finish Skill modal: name, activation condition and
 * effect inside a frame like the EX super attack one. Its border and the image
 * on its top left show the type (counterattack or charge), the logo on its
 * top right the kind of attack (ki blast, melee...). Each text is cut at the
 * end of its line and shown in full in a green box on click.
 */
@Component({
  selector: 'app-finish-skill-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DetailsToggleDirective, DetailsPopupComponent],
  templateUrl: './finish-skill-frame.component.html',
  styleUrl: './finish-skill-frame.component.css',
})
export class FinishSkillFrameComponent {
  finishSkill = input.required<FinishSkill>();

  readonly typeConfig = computed(() =>
    getFinishSkillType(this.finishSkill().type),
  );
  readonly iconConfig = computed(() =>
    getSuperAttackIcon(this.finishSkill().icon),
  );
  // Dark yellow for a counterattack, dark blue for a charge
  readonly borderClass = computed(() =>
    this.finishSkill().type === 'charge'
      ? 'finish-skill--charge'
      : 'finish-skill--counterattack',
  );
}
