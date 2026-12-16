import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { ActiveSkill } from '~/src/entities/card/model/character-type';
import {
  DetailsPopupComponent,
  DetailsPopupSection,
} from '../../details-popup/details-popup.component';

@Component({
  selector: 'app-active-skill-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DetailsPopupComponent],
  templateUrl: './active-skill-details.component.html',
  styleUrl: './active-skill-details.component.css',
})
export class ActiveSkillDetailsComponent {
  activeSkill = input<ActiveSkill>();

  sections = computed((): DetailsPopupSection[] => [
    { title: 'Active Skill', text: this.activeSkill()?.activeSkillName },
    {
      title: 'Active Skill Condition(s)',
      text: this.activeSkill()?.activeSkillCondition,
    },
    { title: 'Active Effect', text: this.activeSkill()?.activeSkillEffect },
  ]);
}
