import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

const RELOAD_FLAG = 'zelora_chunk_reload_attempted';

function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Loading chunk|Failed to fetch dynamically imported module|ChunkLoadError/i.test(message);
}

/**
 * Without this, a stale JS chunk reference (e.g. a user has the app open
 * across a deploy) throws inside React's lazy() Suspense boundary with no
 * catch anywhere — React unmounts the whole tree to a blank screen instead
 * of showing anything, and only a manual refresh recovers.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkLoadError(error) && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1');
      window.location.reload();
      return;
    }
    console.error('Unhandled render error', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-3 px-4 text-center">
          <p className="text-sm font-semibold text-ink-800">Algo no cargo correctamente.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Recargar pagina
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
