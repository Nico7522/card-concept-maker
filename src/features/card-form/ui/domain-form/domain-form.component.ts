import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
} from '@angular/core';
import {
  ControlContainer,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { DomainFormGroup } from '../../model/domain-form-group-interface';
import { domainEffectRequired, domainNameRequired } from '../../model/validators';
import { NgOptionComponent, NgSelectComponent } from '@ng-select/ng-select';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ErrorComponent } from '~/src/shared/ui';

@Component({
  selector: 'app-domain-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    NgOptionComponent,
    ErrorComponent,
  ],
  templateUrl: './domain-form.component.html',
  styleUrl: './domain-form.component.css',
  viewProviders: [
    {
      provide: ControlContainer,
      useFactory: () => inject(ControlContainer, { skipSelf: true }),
    },
  ],
})
export class DomainFormComponent implements OnDestroy, OnInit {
  readonly #parentContainer = inject(ControlContainer);
  readonly #destroyRef = inject(DestroyRef);
  controlKey = input.required<string>();
  label = input.required<string>();
  // Why the card cannot have a domain, null when it can
  unavailableReason = input<string | null>(null);
  domainChanged = output<boolean>();
  get domain() {
    return this.parentFormGroup.get('domain')?.get('hasDomain')?.value;
  }
  get parentFormGroup(): FormGroup {
    return this.#parentContainer.control as FormGroup;
  }
  get domainForm(): FormGroup<DomainFormGroup> {
    return this.parentFormGroup.get(
      this.controlKey(),
    ) as FormGroup<DomainFormGroup>;
  }

  ngOnInit(): void {
    this.parentFormGroup.addControl(
      this.controlKey(),
      new FormGroup<DomainFormGroup>(
        {
          hasDomain: new FormControl(false, {
            nonNullable: true,
            validators: [Validators.required],
          }),
          domainName: new FormControl('', {
            nonNullable: true,
          }),
          domainEffect: new FormControl('', {
            nonNullable: true,
          }),
        },
        {
          validators: [domainNameRequired, domainEffectRequired],
        },
      ),
    );

    this.domainForm.controls.hasDomain.valueChanges
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((value) => this.domainChanged.emit(value));
  }

  ngOnDestroy(): void {
    this.parentFormGroup.removeControl(this.controlKey());
  }
}
