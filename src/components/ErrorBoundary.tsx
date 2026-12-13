import React from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  resetKeys?: ReadonlyArray<unknown>;
  onResetHome?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function areResetKeysDifferent(
  prevKeys?: ReadonlyArray<unknown>,
  nextKeys?: ReadonlyArray<unknown>
): boolean {
  if (!prevKeys || !nextKeys) return false;
  if (prevKeys.length !== nextKeys.length) return true;
  for (let i = 0; i < prevKeys.length; i += 1) {
    if (!Object.is(prevKeys[i], nextKeys[i])) return true;
  }
  return false;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage:
        error?.message && error.message.trim()
          ? error.message.trim()
          : 'Unexpected display error.',
    };
  }

  public componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (
      this.state.hasError &&
      areResetKeysDifferent(prevProps.resetKeys, this.props.resetKeys)
    ) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReturnHome = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onResetHome?.();
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        data-testid="app-error-boundary"
        className="w-full max-w-lg mx-auto my-8 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm"
      >
        <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-3">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h2 className="font-display text-lg font-bold text-slate-900">
          {this.props.title ?? 'Something paused in this view'}
        </h2>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          {this.props.description ??
            'Your progress is saved safely. Try reloading this view or return to your home workspace.'}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={this.handleRetry}
            data-testid="error-boundary-retry"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
          {this.props.onResetHome && (
            <button
              type="button"
              onClick={this.handleReturnHome}
              data-testid="error-boundary-home"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Return Home
            </button>
          )}
        </div>
      </div>
    );
  }
}
