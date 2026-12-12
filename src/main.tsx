import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { isLowEndDevice } from './components/canvas/frameUtils';

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('low-end-device', isLowEndDevice());
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SYNC 26 runtime error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100svh',
            background: '#000000',
            color: '#f1f5f9',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'Space Mono, monospace',
          }}
        >
          <p style={{ fontSize: '12px', letterSpacing: '0.2em', color: '#3DDF96', textTransform: 'uppercase' }}>
            SYNC 26 // SIGNAL INTERRUPTED
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 20px',
              border: '1px solid #3DDF96',
              background: 'rgba(16, 185, 129, 0.14)',
              color: '#ffffff',
              fontSize: '11px',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            RELOAD EXPERIENCE
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
