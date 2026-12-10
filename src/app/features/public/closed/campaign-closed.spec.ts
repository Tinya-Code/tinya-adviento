import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { CampaignClosedComponent } from './campaign-closed';

const template = fs.readFileSync(
  path.join(process.cwd(), 'src/app/features/public/closed/campaign-closed.html'),
  'utf8',
);

describe('CampaignClosedComponent', () => {
  const setup = async () => {
    await TestBed.configureTestingModule({
      imports: [CampaignClosedComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(CampaignClosedComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  };

  it('renders the closed-campaign title', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('La campaña aún no está abierta');
  });

  it('renders the closed-campaign body', async () => {
    const fixture = await setup();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Vuelve más tarde para abrir tus casillas 🎄');
  });

  it('has no links (a link back would bounce through the guard)', async () => {
    const fixture = await setup();
    expect(fixture.nativeElement.querySelector('a')).toBeNull();
  });

  it('template does not use innerHTML', () => {
    expect(template).not.toContain('[innerHTML]');
    expect(template).not.toContain('innerHTML');
  });
});
