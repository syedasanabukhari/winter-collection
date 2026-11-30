import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  handleResetStorageAndReload = () => {
    try {
      const keysToClear: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && (key.startsWith('winter_') || key.startsWith('zp_'))) {
          keysToClear.push(key);
        }
      }
      keysToClear.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage access errors
    }
    try {
      window.sessionStorage.clear();
    } catch {
      // Ignore storage access errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-[#FDF9F3] text-[#1C1C18] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#D4C3BD] rounded-lg p-8 text-center flex flex-col gap-4 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-widest text-[#77583C]">
              Zari &amp; Pashm Atelier
            </span>
            <h1 className="font-serif text-3xl font-semibold text-[#321910]">
              We encountered a display issue
            </h1>
            <p className="text-sm text-[#504440] leading-relaxed">
              Your session data may be out of date. Reload the page or reset the local cache to restore the Winter ’26 storefront.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-5 py-2.5 rounded border border-[#D4C3BD] text-xs font-bold uppercase tracking-wider text-[#321910] hover:border-[#321910] cursor-pointer"
              >
                Reload Page
              </button>
              <button
                type="button"
                onClick={this.handleResetStorageAndReload}
                className="px-5 py-2.5 rounded bg-[#321910] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#4A2E23] cursor-pointer"
              >
                Reset Cache &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
