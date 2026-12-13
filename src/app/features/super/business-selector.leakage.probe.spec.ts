import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';

import { BusinessSelectorComponent } from './business-selector';
import { TenantContext } from '../../core/tenant/tenant-context.service';
import { ApiService, AuthService } from '@tinya-code/gas-admin-ui';

const api = { list: vi.fn().mockReturnValue(of([])) };
const tenant = { activeId: () => null, set: vi.fn(), clear: vi.fn() };
const router = { navigateByUrl: vi.fn().mockResolvedValue(true), url: '/' };

function setup(role: string) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [BusinessSelectorComponent],
    providers: [
      { provide: AuthService, useValue: { role: () => role } },
      { provide: ApiService, useValue: api },
      { provide: TenantContext, useValue: tenant },
      { provide: Router, useValue: router },
    ],
  });
}

describe('BusinessSelectorComponent leakage (probe)', () => {
  beforeEach(() => {
    api.list.mockClear();
    tenant.set.mockClear();
    tenant.clear.mockClear();
    router.navigateByUrl.mockClear();
  });

  it('renders nothing for a non-superadmin (no .business-selector in DOM)', () => {
    setup('admin');
    const fixture = TestBed.createComponent(BusinessSelectorComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('.business-selector');
    expect(el).toBeNull();
    expect(api.list).not.toHaveBeenCalled();
    expect(tenant.set).not.toHaveBeenCalled();
  });

  it('renders the selector for superadmin', () => {
    setup('superadmin');
    const fixture = TestBed.createComponent(BusinessSelectorComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement.querySelector('.business-selector');
    expect(el).not.toBeNull();
    expect(el.textContent).toContain('Negocio');
  });
});
