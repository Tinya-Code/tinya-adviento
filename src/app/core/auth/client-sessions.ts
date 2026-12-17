/**
 * Per-tenant client session storage (`multi-tenant-links S5`).
 *
 * Replaces the single global `sessionStorage.getItem('session_token')` key with
 * a `{ [tenantId]: token }` map so the same customer phone registered in
 * multiple businesses keeps an independent session per business without wiping
 * another business's token when switching `/c/:slug`.
 *
 * Auxiliary lookup maps (`slug -> tenantId` and `campaignId -> tenantId`) allow
 * API clients (`RestCampaignApi`, `RestCouponApi`) and `publicAuthGuard` to
 * resolve the right tenant token even when only `:slug` or `campaignId` is in
 * scope. Legacy `session_token` is consulted ONLY when the per-tenant map is
 * completely empty.
 */

const SESSIONS_KEY = 'client_sessions';
const SLUG_TENANTS_KEY = 'client_slug_tenants';
const CAMPAIGN_TENANTS_KEY = 'client_campaign_tenants';
const LEGACY_TOKEN_KEY = 'session_token';

function readMap(storageKey: string): Record<string, string> {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.trim() !== '') {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeMap(storageKey: string, map: Record<string, string>): void {
  try {
    if (Object.keys(map).length === 0) {
      sessionStorage.removeItem(storageKey);
    } else {
      sessionStorage.setItem(storageKey, JSON.stringify(map));
    }
  } catch {
    // sessionStorage may be unavailable or full.
  }
}

export function readClientSessions(): Record<string, string> {
  return readMap(SESSIONS_KEY);
}

/**
 * Records a token for a client session scoped to `tenantId` (or `slug` when the
 * tenantId is absent in legacy/test responses). Never overwrites tokens for
 * other tenants.
 */
export function setClientSession(params: {
  token: string;
  tenantId?: string | null;
  slug?: string | null;
}): void {
  const token = params.token.trim();
  if (!token) return;

  const tenantId = params.tenantId?.trim() || undefined;
  const slug = params.slug?.trim() || undefined;
  const sessions = readMap(SESSIONS_KEY);

  if (tenantId) {
    sessions[tenantId] = token;
    if (slug && slug !== tenantId) {
      // Remove any pre-tenant slug placeholder once real tenantId is known.
      delete sessions[slug];
      const slugMap = readMap(SLUG_TENANTS_KEY);
      slugMap[slug] = tenantId;
      writeMap(SLUG_TENANTS_KEY, slugMap);
    }
  } else if (slug) {
    sessions[slug] = token;
  } else {
    sessions['default'] = token;
  }

  writeMap(SESSIONS_KEY, sessions);
}

/** Associates a campaign slug + id with its tenantId once loaded from the API. */
export function rememberCampaignTenant(params: {
  slug?: string | null;
  campaignId?: string | null;
  tenantId?: string | null;
}): void {
  const tenantId = params.tenantId?.trim() || undefined;
  if (!tenantId) return;

  const slug = params.slug?.trim() || undefined;
  const campaignId = params.campaignId?.trim() || undefined;

  if (slug) {
    const slugMap = readMap(SLUG_TENANTS_KEY);
    if (slugMap[slug] !== tenantId) {
      slugMap[slug] = tenantId;
      writeMap(SLUG_TENANTS_KEY, slugMap);
    }
    // Migrate token if login happened before campaign tenantId was known.
    const sessions = readMap(SESSIONS_KEY);
    if (!sessions[tenantId] && sessions[slug] && slug !== tenantId) {
      sessions[tenantId] = sessions[slug];
      delete sessions[slug];
      writeMap(SESSIONS_KEY, sessions);
    }
  }

  if (campaignId) {
    const campaignMap = readMap(CAMPAIGN_TENANTS_KEY);
    if (campaignMap[campaignId] !== tenantId) {
      campaignMap[campaignId] = tenantId;
      writeMap(CAMPAIGN_TENANTS_KEY, campaignMap);
    }
  }
}

export function getTenantIdForSlug(slug?: string | null): string | undefined {
  const key = slug?.trim();
  return key ? readMap(SLUG_TENANTS_KEY)[key] : undefined;
}

/**
 * Resolves the Bearer token for the target business (`tenantId`, `campaignId`,
 * or `slug`). Falls back to legacy `session_token` ONLY if the per-tenant map
 * is empty (never leaking Tenant A's token into Tenant B).
 */
export function resolveClientToken(scope?: {
  tenantId?: string | null;
  campaignId?: string | null;
  slug?: string | null;
}): string | null {
  const sessions = readMap(SESSIONS_KEY);
  if (Object.keys(sessions).length === 0) {
    return sessionStorage.getItem(LEGACY_TOKEN_KEY);
  }

  const tenantId = scope?.tenantId?.trim() || undefined;
  const campaignId = scope?.campaignId?.trim() || undefined;
  const slug = scope?.slug?.trim() || undefined;

  if (tenantId) {
    if (sessions[tenantId]) return sessions[tenantId];
    if (slug && sessions[slug]) return sessions[slug];
    return null;
  }

  if (campaignId) {
    const mappedTenant = readMap(CAMPAIGN_TENANTS_KEY)[campaignId];
    if (mappedTenant) return sessions[mappedTenant] ?? null;
  }

  if (slug) {
    const mappedTenant = readMap(SLUG_TENANTS_KEY)[slug];
    if (mappedTenant) return sessions[mappedTenant] ?? null;
    if (sessions[slug]) return sessions[slug];
  }

  return null;
}

/** Resolves a token when no explicit route scope is present (e.g. `/v/:code`). */
export function resolveFallbackClientToken(): string | null {
  const sessions = readMap(SESSIONS_KEY);
  const tokens = Object.values(sessions);
  if (tokens.length === 1) {
    return tokens[0];
  }
  return sessionStorage.getItem(LEGACY_TOKEN_KEY);
}

/**
 * Clears ONLY the specified tenant/slug session (leaving other tenants intact).
 */
export function extractRenewedToken(
  response: Pick<Response, 'headers'>,
  body?: unknown,
): string | null {
  const headerToken = response.headers?.get?.('x-renewed-token')?.trim();
  if (headerToken) {
    return headerToken;
  }
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const meta = (body as { meta?: { renewedToken?: unknown } }).meta;
    if (typeof meta?.renewedToken === 'string' && meta.renewedToken.trim() !== '') {
      return meta.renewedToken.trim();
    }
  }
  return null;
}

/**
 * Replaces the expiring client session token for the matching business scope
 * after the API rotates it in `SessionService` (deleting the old token doc).
 */
export function rotateClientSession(params: {
  renewedToken: string;
  previousToken?: string | null;
  tenantId?: string | null;
  campaignId?: string | null;
  slug?: string | null;
}): void {
  const renewedToken = params.renewedToken.trim();
  if (!renewedToken) return;

  const sessions = readMap(SESSIONS_KEY);
  const tenantId = params.tenantId?.trim() || undefined;
  const campaignId = params.campaignId?.trim() || undefined;
  const slug = params.slug?.trim() || undefined;

  const resolvedTenant =
    tenantId ??
    (campaignId ? readMap(CAMPAIGN_TENANTS_KEY)[campaignId] : undefined) ??
    (slug ? readMap(SLUG_TENANTS_KEY)[slug] : undefined);

  if (resolvedTenant) {
    sessions[resolvedTenant] = renewedToken;
    if (slug && slug !== resolvedTenant) {
      delete sessions[slug];
    }
    writeMap(SESSIONS_KEY, sessions);
    return;
  }

  if (slug) {
    sessions[slug] = renewedToken;
    writeMap(SESSIONS_KEY, sessions);
    return;
  }

  const prev = params.previousToken?.trim();
  if (prev) {
    const matchedKey = Object.keys(sessions).find((k) => sessions[k] === prev);
    if (matchedKey) {
      sessions[matchedKey] = renewedToken;
      writeMap(SESSIONS_KEY, sessions);
      return;
    }
  }

  if (Object.keys(sessions).length === 0 && sessionStorage.getItem(LEGACY_TOKEN_KEY)) {
    try {
      sessionStorage.setItem(LEGACY_TOKEN_KEY, renewedToken);
    } catch {
      // sessionStorage may be unavailable or full.
    }
  }
}

/**
 * Removes ONLY the specified tenant/slug session (leaving other tenants intact).
 */
export function clearClientSession(scope?: {
  tenantId?: string | null;
  slug?: string | null;
}): void {
  const sessions = readMap(SESSIONS_KEY);
  const tenantId = scope?.tenantId?.trim() || undefined;
  const slug = scope?.slug?.trim() || undefined;

  if (tenantId) {
    delete sessions[tenantId];
  }
  if (slug) {
    delete sessions[slug];
    const mappedTenant = readMap(SLUG_TENANTS_KEY)[slug];
    if (mappedTenant) {
      delete sessions[mappedTenant];
    }
  }
  writeMap(SESSIONS_KEY, sessions);
  if (sessionStorage.getItem(LEGACY_TOKEN_KEY)) {
    sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  }
}
