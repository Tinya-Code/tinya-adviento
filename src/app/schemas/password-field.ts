import { Component, computed, input } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import {
  childTree,
  registerRenderDescriptor,
  type FieldSchema,
  type RootTree,
} from '@tinya-code/gas-admin-ui';

/**
 * Password input for resource forms.
 *
 * `gas-admin-ui` ships no built-in `password` field type: `SUPPORTED_FIELD_TYPE_LIST`
 * has 24 entries and `buildFormSchema()` silently skips any field whose type has no
 * registered renderer. The public custom-render contract (`registerRenderDescriptor`,
 * module scope — `buildFormSchema()` consults the registry outside DI) is how this
 * app adds the type. Mirrors the built-in `FieldText` contract: `{ field, tree }`.
 */
@Component({
  selector: 'app-field-password',
  standalone: true,
  imports: [FormField],
  template: `
    <input
      type="password"
      autocomplete="new-password"
      class="field-input"
      [id]="state().name()"
      [formField]="node()"
      [placeholder]="field().placeholder ?? ''"
    />
  `,
})
export class PasswordFieldComponent {
  readonly field = input.required<FieldSchema>();
  readonly tree = input.required<RootTree>();

  protected readonly node = computed(() =>
    childTree<string>(this.tree(), this.field().key),
  );
  protected readonly state = computed(() => this.node()());
}

registerRenderDescriptor('field', {
  kind: 'field',
  type: 'password',
  since: '1.0',
  seed: 'string',
  surfaces: ['form'],
  load: () => Promise.resolve(PasswordFieldComponent),
});
