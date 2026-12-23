import { FormControl } from '@angular/forms';

export interface ExchangeFormGroup {
  hasExchange: FormControl<boolean>;
  exchangeCondition: FormControl<string>;
  exchangeEffect: FormControl<string>;
}
