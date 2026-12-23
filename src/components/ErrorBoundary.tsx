import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected application error.' };
  }

  componentDidCatch(error: Error) {
    console.error('Nexa ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full flex flex-col items-center justify-center bg-[#0c0d10] text-white p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-violet-600/20 text-violet-300 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display text-xl font-bold">Something interrupted Nexa</h1>
          <p className="text-sm text-neutral-400 max-w-sm leading-relaxed">
            Your local progress is safe. Reload to reconnect cleanly.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reload Nexa</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
