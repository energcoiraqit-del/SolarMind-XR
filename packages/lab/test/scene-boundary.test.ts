/**
 * 3D scene error boundary (22/12/2026): a device with no WebGL makes the 3D chunk throw while mounting; without a
 * boundary React removed the whole page (start screen, About panel). The CI offline check caught it on a runner with
 * no WebGL. Node only.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { SceneBoundary } from '../src/ui/SceneBoundary';

const APP = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'App.tsx'), 'utf8');

describe('3D scene error boundary', () => {
  it('an error in the scene switches the boundary to "failed", which renders nothing', () => {
    expect(SceneBoundary.getDerivedStateFromError()).toEqual({ failed: true });
    const b = new SceneBoundary({ children: 'scene' });
    expect(b.render()).toBe('scene');
    b.state = { failed: true };
    expect(b.render()).toBeNull();
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    b.componentDidCatch(new Error('Error creating WebGL context.'));
    expect(err).toHaveBeenCalledOnce();
    err.mockRestore();
  });

  it('a crash tells App (onFail), so the "no 3D on this device" line is shown', () => {
    const onFail = vi.fn();
    const b = new SceneBoundary({ children: 'scene', onFail });
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    b.componentDidCatch(new Error('Error creating WebGL context.'));
    err.mockRestore();
    expect(onFail).toHaveBeenCalledOnce();
  });

  it('App wraps the lazily loaded 3D scene (and only the scene) in the boundary', () => {
    expect(APP).toMatch(/<SceneBoundary onFail=\{\(\) => setNo3d\(true\)\}><Suspense fallback=\{null\}><LabScene \/><\/Suspense><\/SceneBoundary>/);
    expect(APP.match(/<SceneBoundary[ >]/g)).toHaveLength(1);
  });
});
