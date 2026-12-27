import { Component, type ReactNode } from 'react';

/**
 * Keeps the rest of the lab alive when the 3D scene fails (22/12/2026).
 *
 * The 3D chunk (three.js / react-three-fiber) throws while mounting when the device or browser gives no WebGL
 * context (WebGL turned off, a blocked or missing GPU driver, some headless browsers). With no error boundary React
 * then removes the WHOLE page: the start screen, the About panel and the language switch disappear a moment after
 * they appear. This boundary catches only errors from the scene below it and renders nothing in its place, so every
 * HTML part of the lab (start screen, About, cards, tutor) keeps working. Found by the offline check
 * (scripts/offline-check.mjs) on the CI runner, whose headless Chrome has no WebGL.
 * App.tsx checks for WebGL first (ui/No3dNotice.tsx); `onFail` tells it when the scene failed anyway, so the same
 * calm "no 3D on this device" line is shown.
 */
export class SceneBoundary extends Component<{ children: ReactNode; onFail?: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown): void {
    console.error('[lab] the 3D scene could not start; the rest of the lab keeps working.', error);
    this.props.onFail?.();
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
