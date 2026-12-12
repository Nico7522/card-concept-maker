import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
  signal,
} from '@angular/core';
import {
  ControlContainer,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ErrorComponent } from '~/src/shared/ui';
import { NgOptionComponent, NgSelectComponent } from '@ng-select/ng-select';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '~/src/shared/api';
import { CardForm } from '../model/card-form-interface';
import { ActiveSkillFormComponent } from './active-skill-form/active-skill-form.component';
import { ArtworkFormComponent } from './artwork-form/artwork-form.component';
import { BaseStatFormComponent } from './base-stat-form/base-stat-form.component';
import { CategoriesFormComponent } from './categories-form/categories-form.component';
import { DomainFormComponent } from './domain-form/domain-form.component';
import { LinksFormComponent } from './links-form/links-form.component';
import { PassiveFormComponent } from './passive-form/passive-form.component';
import { SuperAttackFormComponent } from './super-attack-form/super-attack-form.component';

// Same limit as the Firestore security rules (cards: cardName.size() <= 100)
export const CARD_NAME_MAX_LENGTH = 100;

export interface TransformationChangedEvent {
  hasTransformation: boolean;
}

@Component({
  selector: 'app-card-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BaseStatFormComponent,
    CategoriesFormComponent,
    ActiveSkillFormComponent,
    ArtworkFormComponent,
    DomainFormComponent,
    LinksFormComponent,
    PassiveFormComponent,
    SuperAttackFormComponent,
    ErrorComponent,
    NgSelectComponent,
    NgOptionComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './card-form.component.html',
  styleUrl: './card-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class CardFormComponent implements OnInit, OnDestroy {
  readonly #parentContainer = inject(ControlContainer);
  readonly #destroyRef = inject(DestroyRef);
  readonly #authService = inject(AuthService);
  user = this.#authService.user;
  artwork = output<FormData>();

  // Signal informing the parent component that the active skill has a transformation
  transformationChanged = output<TransformationChangedEvent>();
  controlKey = input.required<string>();
  label = input.required<string>();
  allowTransformation = input<boolean>(true);
  isLegendary = signal(false);
  readonly cardNameMaxLength = CARD_NAME_MAX_LENGTH;
  get cardForm(): FormGroup<CardForm> {
    return this.parentFormGroup.get(this.controlKey()) as FormGroup<CardForm>;
  }

  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }

  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<CardForm>({
        cardName: new FormControl('', {
          nonNullable: true,
          validators: [
            Validators.required,
            Validators.maxLength(CARD_NAME_MAX_LENGTH),
          ],
        }),
        type: new FormControl('teq', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        class: new FormControl('super', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        leaderSkill: new FormControl('', {
          nonNullable: true,
          validators: [Validators.required],
        }),
        isLegendary: new FormControl(false, {
          nonNullable: true,
          validators: [Validators.required],
        }),
      } as CardForm),
    );
    this.parentFormGroup
      .get(this.controlKey())
      ?.get('isLegendary')
      ?.valueChanges?.pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((value) => {
        this.isLegendary.set(value as boolean);
      });
  }

  handleArtwork(formData: FormData) {
    this.artwork.emit(formData);
  }

  handleTransformationChanged(hasTransformation: boolean) {
    this.transformationChanged.emit({ hasTransformation });
  }
}
