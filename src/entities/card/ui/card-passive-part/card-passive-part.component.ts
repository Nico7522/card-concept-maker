import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { ActiveSkill } from '../../model/character-type';
import { Standby } from '../../model/standby-type';
import { ActiveSkillDetailsComponent } from './active-skill-details/active-skill-details.component';
import { DetailsToggleDirective } from '../details-toggle.directive';
import {
  DetailsPopupComponent,
  DetailsPopupSection,
} from '../details-popup/details-popup.component';

@Component({
  selector: 'app-card-passive-part',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ActiveSkillDetailsComponent,
    DetailsToggleDirective,
    DetailsPopupComponent,
  ],
  templateUrl: './card-passive-part.component.html',
  styleUrl: './card-passive-part.component.css',
})
export class CardPassivePartComponent {
  isAmodalOpen = input.required<boolean>();
  passiveName = input<string>();
  activeSkill = input<ActiveSkill>();
  // Standby skill of the first form; absent on the standby forms and on cards without one
  standby = input<Standby>();
  openPassiveDetailsModal = output<void>();
  openFinishSkillsModal = output<void>();

  // Fixed text, like in the game: a standby skill has no name
  readonly standbyName = 'Enters Standby Mode';

  readonly standbySections = computed((): DetailsPopupSection[] => [
    { title: 'Standby Skill', text: this.standbyName },
    {
      title: 'Standby Skill Condition(s)',
      text: this.standby()?.condition,
    },
    { title: 'Standby Effect', text: this.standby()?.effect },
  ]);

  showFullPassiveDetails() {
    this.openPassiveDetailsModal.emit();
  }

  showFinishSkills() {
    this.openFinishSkillsModal.emit();
  }
}
