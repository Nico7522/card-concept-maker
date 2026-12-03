import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { Character, getSuperAttackIcon, SuperAttack } from '../..';
import { KiMeterComponent } from '../ki-meter/ki-meter.component';

@Component({
  selector: 'app-super-attack-details-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KiMeterComponent],
  templateUrl: './super-attack-details-modal.component.html',
  styleUrl: './super-attack-details-modal.component.css',
})
export class SuperAttackDetailsModalComponent {
  characterInfo = input.required<Character>();
  superAttackInfo = input.required<SuperAttack>();

  superAttackIcon = computed(() =>
    getSuperAttackIcon(this.superAttackInfo()?.superAttackIcon),
  );
  ultraSuperAttackIcon = computed(() =>
    getSuperAttackIcon(this.superAttackInfo()?.ultraSuperAttackIcon),
  );

  close = output();
  onClose() {
    this.close.emit();
  }
}
