import { of } from 'rxjs';
import {
  actionTypes,
  getAction,
  getRenderDescriptor,
  isRenderSupported,
  setSchemaCatalog,
  validateComposition,
  type FieldSchema,
  type QrScanWidget,
  type ResourceAction,
  type TriggerAction,
} from '@tinya-code/gas-admin-ui';
import { ANIMACIONES } from '../domain/campaign.constants';
import { schemas } from './registry';
import { campaignSchema } from './campaign.schema';
import { dashboardSchema } from './dashboard.schema';
import { daysSchema } from './days.schema';
import { couponsSchema } from './coupons.schema';
import { redemptionsSchema } from './redemptions.schema';
import { tenantsSchema } from './tenants.schema';
import { superAdminsSchema } from './super-admins.schema';
import { usersSchema } from './users.schema';
import { registerAdminActions } from '../features/admin/admin-actions';

function collectFieldKeys(fields: FieldSchema[]): string[] {
  const keys: string[] = [];
  for (const field of fields) {
    keys.push(field.key);
    if (field.type === 'group') {
      keys.push(...collectFieldKeys(field.fields));
    }
  }
  return keys;
}

function collectFields(fields: FieldSchema[]): FieldSchema[] {
  const out: FieldSchema[] = [];
  for (const field of fields) {
    out.push(field);
    if (field.type === 'group') {
      out.push(...collectFields(field.fields));
    }
  }
  return out;
}

/** Every form field of every registered schema, walking into `group`s. */
function collectAllFormFields(): FieldSchema[] {
  const out: FieldSchema[] = [];
  for (const schema of schemas) {
    out.push(...collectFields(schema.fields));
  }
  return out;
}

describe('Admin schemas (Fase 5 & 6)', () => {
  it('validates composition for every schema in the registry', () => {
    registerAdminActions();
    expect(schemas.map((s) => s.id)).toEqual([
      'dashboard',
      'campaign',
      'days',
      'coupons',
      'redemptions',
      'users',
      'tenants',
      'super-admins',
    ]);
    for (const schema of schemas) {
      expect(() => validateComposition(schema)).not.toThrow();
    }
  });

  it('restricts tenants and super-admins schemas to superadmin role', () => {
    expect(tenantsSchema.access).toEqual({ roles: ['superadmin'] });
    expect(superAdminsSchema.access).toEqual({ roles: ['superadmin'] });
  });

  it('declares scope tenant on campaign, dashboard, days, coupons, redemptions and users (S5)', () => {
    const scoped = schemas
      .filter((s) => (s as { scope?: string }).scope === 'tenant')
      .map((s) => s.id)
      .sort();
    expect(scoped).toEqual(['campaign', 'coupons', 'dashboard', 'days', 'redemptions', 'users']);
    // The superadmin's own views never declare it.
    expect((tenantsSchema as { scope?: string }).scope).toBeUndefined();
    expect((superAdminsSchema as { scope?: string }).scope).toBeUndefined();
  });

  it('declares the users resource for client accounts (users-schema S1)', () => {
    expect(usersSchema.label).toBe('Usuario');
    expect(usersSchema.labelPlural).toBe('Usuarios');
    expect(usersSchema.kind).toBe('collection');
    // Owner: "esto solo es a nivel de admin no de super admins asi que la vista
    // no estaria en super admin solo cuando entre al tenant si".
    expect(usersSchema.access).toEqual({});
    expect(usersSchema.scope).toBe('tenant');
    expect(usersSchema.uiViews).toEqual({
      list: { type: 'list' },
      create: { type: 'form', path: 'new' },
      edit: { type: 'form', path: ':key/edit' },
    });
    expect(usersSchema.endpoint).toEqual({
      list: '/admin/users',
      // Edit mode loads the record through `api.get()` (form-view load());
      // without it the edit form fails with "No se pudo cargar el registro".
      get: '/admin/users/{key}',
      create: '/auth/register',
      update: '/admin/users/{key}',
      // S1: partial updates ride PATCH; PUT stays server-side for the
      // deploy transition (deprecated in docs/rest-contract.md).
      updateMethod: 'PATCH',
      remove: '/admin/users/{key}',
    });
    expect(usersSchema.keyField).toBe('id');
    expect(usersSchema.titleField).toBe('name');
    expect(usersSchema.search).toEqual(['name', 'phone']);
    expect(usersSchema.listColumns.map((c) => c.key)).toEqual(['name', 'phone', 'status']);
    // RegisterDto: "Solo nombre y teléfono, sin email ni contraseña."
    expect(usersSchema.fields.map((f) => f.key)).toEqual(['name', 'phone']);
    expect(usersSchema.fields.find((f) => f.key === 'name')).toMatchObject({
      type: 'text',
      required: true,
    });
    const phone = usersSchema.fields.find((f) => f.key === 'phone');
    expect(phone).toMatchObject({
      type: 'phone',
      required: true,
      // Perú (S10): solo móvil de 9 dígitos que empieza con 9. El `pattern`
      // es la única regla declarada: `^9\d{8}$` ya excluye letras, el `+` del
      // código de país y cualquier otra longitud.
      validators: { pattern: '^9\\d{8}$' },
    });
    // The pattern error reuses `help` as its human message (field-validators
    // patternMessageFor), so the schema must explain the expected format.
    expect(phone?.help).toContain('9 dígitos');
    const rule = new RegExp(
      (phone as { validators?: { pattern?: string } }).validators?.pattern ?? '',
    );
    expect(rule.test('924932128')).toBe(true);
    expect(rule.test('123456789')).toBe(false); // no empieza con 9
    expect(rule.test('51924932128')).toBe(false); // trae el código de país
    expect(rule.test('9249321')).toBe(false); // corto
    expect(rule.test('9249321288')).toBe(false); // largo
    expect(rule.test('92493212a')).toBe(false); // letras
  });

  it('declares the destroy trigger action on users and super-admins (S8)', () => {
    const usersDestroy = usersSchema.actions?.find((a) => a.id === 'destroy');
    const superDestroy = superAdminsSchema.actions?.find((a) => a.id === 'destroy');

    expect(usersDestroy).toMatchObject({
      id: 'destroy',
      type: 'trigger',
      label: 'Eliminar definitivamente',
    });
    expect((usersDestroy as TriggerAction | undefined)?.confirmMessage).toBeTruthy();
    expect(superDestroy).toMatchObject({
      id: 'destroy',
      type: 'trigger',
      label: 'Eliminar definitivamente',
    });
    expect((superDestroy as TriggerAction | undefined)?.confirmMessage).toBeTruthy();
  });

  it('uses the tenants status vocabulary on super-admins (filter, column, field) (S8)', () => {
    const filter = superAdminsSchema.filters?.find((f) => f.key === 'status');
    expect(filter).toMatchObject({ key: 'status', label: 'Estado', type: 'select' });
    expect(
      (filter as { options?: { value: string; label: string }[] })?.options?.map((o) => o.value),
    ).toEqual(['active', 'suspended']);

    expect(superAdminsSchema.listColumns.map((c) => c.key)).not.toContain('active');
    expect(superAdminsSchema.listColumns.find((c) => c.key === 'status')?.format).toBe('badge');

    const field = superAdminsSchema.fields.find((f) => f.key === 'status');
    expect(field).toMatchObject({ key: 'status', type: 'select', default: 'active' });
    expect(
      (field as { options?: { value: string; label: string }[] })?.options?.map((o) => o.value),
    ).toEqual(['active', 'suspended']);
  });

  it('declares a create-only password field on super-admins backed by a registered renderer', () => {
    const pwd = superAdminsSchema.fields.find((f) => f.key === 'password');
    expect(pwd).toBeDefined();
    expect(pwd).toMatchObject({
      type: 'password',
      required: true,
      hiddenOn: 'update',
    });
    expect(isRenderSupported('field', 'password')).toBe(true);
  });

  it('uses product-language labels for businesses, links and canjes (S1)', () => {
    // Businesses (was «Arrendatario»).
    expect(tenantsSchema.label).toBe('Negocio');
    expect(tenantsSchema.labelPlural).toBe('Negocios');
    expect(tenantsSchema.fields.find((f) => f.key === 'id')?.label).toBe('ID del negocio');

    // Super-admin relation + column (was «Arrendatario»).
    expect(superAdminsSchema.listColumns.find((c) => c.key === 'tenantId')?.label).toBe(
      'ID del negocio',
    );
    expect(superAdminsSchema.fields.find((f) => f.key === 'tenantId')?.label).toBe('Negocio');

    // Day link field (was «URL de medios o destino»).
    expect(daysSchema.fields.find((f) => f.key === 'url')?.label).toBe('Enlace del día');

    // Redemption log (was «Redención»/«Redenciones»).
    expect(redemptionsSchema.label).toBe('Canje');
    expect(redemptionsSchema.labelPlural).toBe('Canjes');
    expect(redemptionsSchema.listColumns.find((c) => c.key === 'at')?.label).toBe('Fecha de canje');
    expect(redemptionsSchema.fields.find((f) => f.key === 'at')?.label).toBe('Fecha de canje');
    expect(couponsSchema.fields.find((f) => f.key === 'usedAt')?.label).toBe('Fecha de canje');
  });

  it('includes both QR-scan wallet and downloadable campaign QR widgets on the dashboard (S6)', () => {
    expect(dashboardSchema.widgets?.map((w) => w.key)).toEqual(['scanRedeem', 'campaignSlug']);
    const qrWidget = dashboardSchema.widgets?.find((w) => w.key === 'campaignSlug');
    expect(qrWidget?.type).toBe('qr-code');

    registerAdminActions();
    const descriptor = getRenderDescriptor('widget', 'qr-code') as
      | { inputs?: (config: unknown, extras: { data?: unknown }) => Record<string, unknown> }
      | undefined;
    expect(descriptor?.inputs).toBeDefined();
    const resolved = descriptor?.inputs?.(qrWidget, { data: 'aviento' });
    expect(resolved?.['link']).toBe(`${location.origin}/c/aviento`);
  });

  it('drops the plan field from the business resource (S7)', () => {
    // Owner: "en este caso los palnes no es necesario".
    expect(tenantsSchema.fields.map((f) => f.key)).not.toContain('plan');
    expect(tenantsSchema.listColumns.map((c) => c.key)).not.toContain('plan');
  });

  it('offers a create-only and an update-only password field (S3)', () => {
    const passwords = superAdminsSchema.fields.filter((f) => f.key === 'password');
    expect(passwords).toHaveLength(2);

    const createOnly = passwords.find((f) => f.hiddenOn === 'update');
    const updateOnly = passwords.find((f) => f.hiddenOn === 'create');

    // Create: required (the form never lets the auto-generated password go
    // unseen); update: optional, blank keeps the current password.
    expect(createOnly).toMatchObject({ type: 'password', required: true });
    expect(updateOnly).toMatchObject({ type: 'password', required: false });
    expect(updateOnly?.label).toBe('Nueva contraseña');
  });

  it('hides the record identity fields in every form mode — the key travels in the path, never in the body (S3)', () => {
    const uid = superAdminsSchema.fields.find((f) => f.key === 'uid');
    const tenantId = tenantsSchema.fields.find((f) => f.key === 'id');

    // `hidden()` keeps them out of validation AND out of buildPayload
    // (the form model skips hidden fields): an update body can no longer
    // carry the redundant `uid`/`id` the API DTOs used to whitelist.
    // The `:key` route param remains the only identity.
    expect(uid?.hiddenOn).toBe('always');
    expect(tenantId?.hiddenOn).toBe('always');
  });

  it('declares PATCH as the update verb on every resource with an update endpoint (S1)', () => {
    const withUpdate = [campaignSchema, daysSchema, usersSchema, superAdminsSchema, tenantsSchema];

    for (const schema of withUpdate) {
      expect(schema.endpoint?.update, schema.id).toBeDefined();
      expect(schema.endpoint?.updateMethod, schema.id).toBe('PATCH');
    }

    // Resources without an update endpoint carry no verb declaration.
    expect(couponsSchema.endpoint?.update).toBeUndefined();
    expect(couponsSchema.endpoint?.updateMethod).toBeUndefined();
  });

  it('declares the loading-screen animation selector on campaignSchema (restored intro.animacion)', () => {
    const sectionIds = campaignSchema.layout?.sections?.map((s) => s.id);
    expect(sectionIds).toContain('intro');

    const intro = campaignSchema.fields.find((f) => f.key === 'intro');
    expect(intro).toMatchObject({ type: 'group', section: 'intro' });

    const anim = (intro as Extract<FieldSchema, { type: 'group' }>).fields.find(
      (f) => f.key === 'animacion',
    );
    expect(anim).toMatchObject({ type: 'rich-select', default: 'galleta' });
    const options = (anim as Extract<FieldSchema, { type: 'rich-select' }>).options ?? [];
    expect(options.map((o) => o.value)).toEqual([...ANIMACIONES]);
  });

  it('defines the design, theme and business sections on campaignSchema without exposing pin, secret, or fechaSimulada', () => {
    const sectionIds = campaignSchema.layout?.sections?.map((s) => s.id);
    expect(sectionIds).toEqual(['intro', 'design', 'theme', 'business']);

    const allKeys = collectFieldKeys(campaignSchema.fields);
    expect(allKeys).not.toContain('pin');
    expect(allKeys).not.toContain('secreto');
    expect(allKeys).not.toContain('secret');
    expect(allKeys).not.toContain('fechaSimulada');
    expect(campaignSchema.endpoint.responseUnwrap).toBeUndefined();

    const allFieldTypes = schemas.flatMap((s) => s.fields.map((f) => f.type));
    expect(allFieldTypes).not.toContain('image');
    expect(allFieldTypes).not.toContain('file');
  });

  it('declares the business link and QR share field in campaignSchema business section (S4)', () => {
    const shareField = campaignSchema.fields.find((f) => f.key === 'slug');
    expect(shareField).toMatchObject({
      key: 'slug',
      type: 'campaign-share',
      readonly: true,
      section: 'business',
    });
  });

  it('declares a default on every select and rich-select field (S12)', () => {
    const selectFields = collectAllFormFields().filter(
      (f) => f.type === 'select' || f.type === 'rich-select',
    );
    expect(selectFields.length).toBeGreaterThan(0);
    for (const field of selectFields) {
      expect(field.default).toBeDefined();
    }
  });

  it('configures conditional fields and applyDeadline customEndpoint on daysSchema', () => {
    expect(daysSchema.customEndpoints?.['applyDeadline']).toMatchObject({
      method: 'POST',
      path: '/admin/campaigns/current/apply-deadline',
    });

    const discountField = daysSchema.fields.find((f) => f.key === 'discount');
    expect(discountField?.visibleWhen).toEqual({
      field: 'tipo',
      operator: 'eq',
      value: 'cupon',
    });
  });

  it('shows each discount subfield only for the discount types it applies to', () => {
    const discount = daysSchema.fields.find((f) => f.key === 'discount');
    const subfields = (discount as Extract<FieldSchema, { type: 'group' }>).fields;

    // Valor: percent | fixed — i.e. NOT nxm AND NOT free (array AND).
    expect(subfields.find((f) => f.key === 'value')?.visibleWhen).toEqual([
      { field: 'type', operator: 'ne', value: 'nxm' },
      { field: 'type', operator: 'ne', value: 'free' },
    ]);
    // Comprar (N) / Pagar (M): only NxM.
    expect(subfields.find((f) => f.key === 'buy')?.visibleWhen).toEqual({
      field: 'type',
      operator: 'eq',
      value: 'nxm',
    });
    expect(subfields.find((f) => f.key === 'pay')?.visibleWhen).toEqual({
      field: 'type',
      operator: 'eq',
      value: 'nxm',
    });
  });

  it('offers the video day type with its provider and video URL (S4)', () => {
    const tipoField = daysSchema.fields.find((f) => f.key === 'tipo');
    const options = (tipoField as Extract<FieldSchema, { type: 'select' }>).options ?? [];
    expect(options.map((o) => o.value)).toContain('video');

    const tipoFilter = daysSchema.filters?.find((f) => f.key === 'tipo');
    expect(tipoFilter?.options?.map((o) => o.value)).toContain('video');

    const provider = daysSchema.fields.find((f) => f.key === 'provider');
    expect(provider?.visibleWhen).toEqual({ field: 'tipo', operator: 'eq', value: 'video' });
    expect(provider?.required).toBe(true);
    expect(provider?.default).toBe('youtube');

    const videoUrl = daysSchema.fields.find((f) => f.key === 'videoUrl');
    expect(videoUrl?.visibleWhen).toEqual({ field: 'tipo', operator: 'eq', value: 'video' });
    expect(videoUrl?.required).toBe(true);
  });

  it('keeps coupons and redemptions read-only and exposes redemptions CSV endpoint', () => {
    expect(couponsSchema.endpoint.create).toBeUndefined();
    expect(couponsSchema.endpoint.update).toBeUndefined();
    expect(couponsSchema.endpoint.remove).toBeUndefined();

    expect(redemptionsSchema.endpoint.create).toBeUndefined();
    expect(redemptionsSchema.endpoint.update).toBeUndefined();
    expect(redemptionsSchema.endpoint.remove).toBeUndefined();
    expect(redemptionsSchema.customEndpoints?.['exportCsv']).toMatchObject({
      method: 'GET',
      path: '/admin/campaigns/current/redemptions.csv',
    });
  });

  it('registers apply-deadline and export-csv custom actions', async () => {
    setSchemaCatalog(schemas);
    registerAdminActions();

    expect(actionTypes()).toContain('apply-deadline');
    expect(actionTypes()).toContain('export-csv');

    const applyAction = getAction('apply-deadline');
    expect(applyAction).toBeDefined();

    const invokeCustomEndpoint = vi.fn().mockReturnValue(of({ updated: 10 }));
    const success = vi.fn();
    const result = await applyAction!.run(
      {
        record: null,
        resource: 'days',
        keyField: 'day',
        vars: {},
        api: { invokeCustomEndpoint } as never,
        router: {} as never,
        toast: { success, error: vi.fn() } as never,
        user: null,
      },
      {
        id: 'applyDeadline',
        type: 'apply-deadline',
        label: 'Aplicar',
      } as unknown as ResourceAction,
    );

    expect(invokeCustomEndpoint).toHaveBeenCalledWith(
      daysSchema.customEndpoints!['applyDeadline'],
      {},
    );
    expect(success).toHaveBeenCalledWith('Deadline applied to 10 coupon days.');
    expect(result).toEqual({ ok: true, reload: true });
  });

  it('declares the qr-scan redeem request only once (widget request; no coupons customEndpoint)', () => {
    expect(couponsSchema.customEndpoints?.['redeem']).toBeUndefined();
    expect(couponsSchema.customEndpoints).toBeUndefined();

    const dashboard = schemas.find((s) => s.id === 'dashboard');
    expect(dashboard).toBeDefined();
    const qr = dashboard?.widgets?.find((w) => w.type === 'qr-scan') as QrScanWidget | undefined;
    expect(qr).toBeDefined();
    expect(qr?.request).toEqual({
      method: 'POST',
      endpoint: '/admin/campaigns/current/coupons/{code}/redeem',
    });
  });

  it('number fields declare bounds via min/max on the type, not duplicated in validators', () => {
    const numberFields = schemas
      .flatMap((schema) => collectFields(schema.fields))
      .filter((f) => f.type === 'number');
    expect(numberFields.length).toBeGreaterThan(0);
    for (const f of numberFields) {
      expect(f.validators?.min).toBeUndefined();
      expect(f.validators?.max).toBeUndefined();
    }
  });
});
