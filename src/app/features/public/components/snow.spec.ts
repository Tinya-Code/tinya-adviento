import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SnowConfig } from '../../../domain/campaign.types';
import { SnowComponent } from './snow';

const NIEVE: SnowConfig = {
  activa: true,
  cantidad: 12,
  velocidad: 1,
  tamano: 2.5,
  viento: 0.3,
  color: '#ffffff',
};

describe('SnowComponent frame loop', () => {
  /** Every `requestAnimationFrame` callback queued since the test started. */
  let frames: FrameRequestCallback[];
  let context: {
    clearRect: ReturnType<typeof vi.fn>;
    beginPath: ReturnType<typeof vi.fn>;
    arc: ReturnType<typeof vi.fn>;
    fill: ReturnType<typeof vi.fn>;
    fillStyle: string;
    globalAlpha: number;
  };

  /** Runs every frame queued so far; each callback may queue the next one. */
  const flushFrames = (): void => {
    const pending = frames.splice(0);
    pending.forEach((callback) => callback(0));
  };

  beforeEach(() => {
    frames = [];
    context = {
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      fillStyle: '',
      globalAlpha: 1,
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
      }),
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));

    TestBed.configureTestingModule({ imports: [SnowComponent] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps requesting frames while the snow config has not arrived yet', () => {
    const fixture = TestBed.createComponent(SnowComponent);
    fixture.detectChanges();

    // First frame runs with `nieve() === null`: the loop must stay alive.
    flushFrames();
    expect(frames.length).toBeGreaterThan(0);
    expect(context.arc).not.toHaveBeenCalled();

    // Config arrives late (async campaign load): the loop must draw it.
    fixture.componentRef.setInput('nieve', NIEVE);
    flushFrames();
    expect(context.arc).toHaveBeenCalledTimes(NIEVE.cantidad);
  });

  it('stops drawing when the config turns snow off but keeps the loop alive', () => {
    const fixture = TestBed.createComponent(SnowComponent);
    fixture.detectChanges();

    fixture.componentRef.setInput('nieve', { ...NIEVE, activa: false });
    flushFrames();

    expect(context.arc).not.toHaveBeenCalled();
    expect(frames.length).toBeGreaterThan(0);
  });
});
