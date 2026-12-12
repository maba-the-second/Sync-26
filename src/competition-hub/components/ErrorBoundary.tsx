import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Component boundary caught error:', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
    this.props.onReset?.();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 bg-[#07090E]/95 backdrop-blur-md flex items-center justify-center p-6 text-white">
          <div className="max-w-md w-full rounded-xl bg-[#0C1018] border border-white/10 p-6 text-center space-y-4">
            <h2 className="text-lg font-semibold tracking-tight">
              {this.props.fallbackTitle || 'Something went wrong'}
            </h2>
            <p className="text-sm text-white/60">
              This view encountered an unexpected error. You can close it and try opening it again.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="h-9 px-4 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-[#05080F] text-sm font-semibold transition-colors"
            >
              Return
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
