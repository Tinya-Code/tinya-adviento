import { TestBed } from '@angular/core/testing';

import { TenantContext } from './tenant-context.service';

const KEY = 'gas.admin.activeTenantId';

describe('TenantContext', () => {
  let ctx: TenantContext;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [TenantContext] });
    ctx = TestBed.inject(TenantContext);
  });

  afterEach(() => sessionStorage.clear());

  it('exposes null activeId with nothing stored', () => {
    expect(ctx.activeId()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('set writes the signal and sessionStorage', () => {
    ctx.set('tenant-1');
    expect(ctx.activeId()).toBe('tenant-1');
    expect(sessionStorage.getItem(KEY)).toBe('tenant-1');
  });

  it('clear removes the signal and sessionStorage', () => {
    ctx.set('tenant-1');
    ctx.clear();
    expect(ctx.activeId()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it('persists across a simulated reload (fresh instance reads sessionStorage)', () => {
    ctx.set('tenant-1');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [TenantContext] });
    const reloaded = TestBed.inject(TenantContext);

    expect(reloaded.activeId()).toBe('tenant-1');
    expect(sessionStorage.getItem(KEY)).toBe('tenant-1');

    reloaded.clear();
    expect(reloaded.activeId()).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });
});
