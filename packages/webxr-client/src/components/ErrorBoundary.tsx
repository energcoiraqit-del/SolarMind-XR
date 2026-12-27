import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/**
 * Last-resort guard so an unexpected error shows a bilingual message and a
 * reload button instead of a blank screen (important during live demos).
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('SolarMind-XR crashed:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-semibold">حدث خطأ غير متوقع · Something went wrong</p>
        <p className="max-w-md font-mono text-xs text-slate-400" dir="ltr">
          {this.state.error.message}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-md bg-amber-400 px-4 py-2 font-semibold text-slate-950"
        >
          إعادة التحميل · Reload
        </button>
      </div>
    );
  }
}
