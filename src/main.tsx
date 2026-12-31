import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function renderFatalError(title: string, detail: string) {
  const rootEl = document.getElementById('root');
  if (!rootEl) return;
  rootEl.innerHTML = `
    <div style="min-height:100dvh;background:#0b0d12;color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,sans-serif;padding:24px;box-sizing:border-box;">
      <div style="max-width:430px;margin:0 auto;border:1px solid rgba(248,113,113,0.4);background:rgba(127,29,29,0.25);border-radius:16px;padding:16px;">
        <div style="font-weight:700;font-size:15px;margin-bottom:8px;">${title}</div>
        <pre style="margin:0;white-space:pre-wrap;word-break:break-word;font-size:12px;line-height:1.45;color:#fecaca;">${detail}</pre>
      </div>
    </div>
  `;
}

window.addEventListener('error', (event) => {
  const loc = event.filename ? `\n${event.filename}:${event.lineno}:${event.colno}` : '';
  renderFatalError('Errore JS all’avvio', `${event.message || 'Errore sconosciuto'}${loc}`);
});

window.addEventListener('unhandledrejection', (event) => {
  const reason =
    event.reason instanceof Error
      ? `${event.reason.message}\n${event.reason.stack || ''}`
      : String(event.reason);
  renderFatalError('Promise non gestita', reason);
});

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null; info: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null, info: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.setState({ info: info.componentStack || '' });
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-dvh bg-[#0b0d12] p-6 text-white">
          <div className="mx-auto max-w-[430px] rounded-2xl border border-red-400/40 bg-red-950/40 p-4">
            <div className="mb-2 text-sm font-bold text-red-200">Errore di rendering React</div>
            <pre className="whitespace-pre-wrap break-words text-xs text-red-100">
              {this.state.error.message}
              {'\n'}
              {this.state.info || this.state.error.stack || ''}
            </pre>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  document.body.innerHTML = '<pre style="color:#fff;background:#000;padding:16px">#root non trovato</pre>';
} else {
  createRoot(rootElement).render(
    <React.StrictMode>
      <RootErrorBoundary>
        <App />
      </RootErrorBoundary>
    </React.StrictMode>,
  );
}
