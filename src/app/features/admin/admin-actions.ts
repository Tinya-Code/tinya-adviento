import { firstValueFrom } from 'rxjs';
import { getSchema, registerAction, registerRenderDescriptor } from '@tinya-code/gas-admin-ui';
import { CampaignShareFieldComponent } from './campaign-share-field/campaign-share-field';

let registered = false;

/**
 * Registers custom admin actions for `days` (`apply-deadline`) and
 * `redemptions` (`export-csv`). Idempotent so it is safe to call from
 * both `appConfig` and unit tests.
 */
export function registerAdminActions(): void {
  if (registered) return;
  registered = true;

  registerRenderDescriptor('field', {
    kind: 'field',
    type: 'campaign-share',
    since: '1.0',
    load: () => Promise.resolve(CampaignShareFieldComponent),
    seed: 'string',
    surfaces: ['form', 'display'],
  });

  registerAction({
    type: 'apply-deadline',
    surfaces: ['header'],
    confirm: true,
    async run(ctx) {
      const schema = getSchema(ctx.resource);
      const endpoint = schema?.customEndpoints?.['applyDeadline'];
      if (!endpoint) {
        ctx.toast.error('applyDeadline endpoint is not configured.');
        return { ok: false };
      }

      const result = await firstValueFrom(
        ctx.api.invokeCustomEndpoint<{ updated?: number }>(endpoint, {}),
      );
      const count = result?.updated;
      ctx.toast.success(
        typeof count === 'number'
          ? `Deadline applied to ${count} coupon days.`
          : 'Deadline applied to all coupon days.',
      );
      return { ok: true, reload: true };
    },
  });

  registerAction({
    type: 'export-csv',
    surfaces: ['header'],
    async run(ctx) {
      const schema = getSchema(ctx.resource);
      const endpoint = schema?.customEndpoints?.['exportCsv'];
      if (!endpoint) {
        ctx.toast.error('exportCsv endpoint is not configured.');
        return { ok: false };
      }

      const csv = await firstValueFrom(
        ctx.api.invokeCustomEndpoint<string | Blob>(endpoint),
      );
      const blob =
        csv instanceof Blob ? csv : new Blob([csv ?? ''], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      try {
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'redemptions.csv';
        anchor.click();
      } finally {
        URL.revokeObjectURL(url);
      }

      ctx.toast.success('Redemptions CSV downloaded.');
      return { ok: true };
    },
  });
}
