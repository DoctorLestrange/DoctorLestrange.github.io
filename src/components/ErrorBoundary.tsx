import { Component, type ErrorInfo, type ReactNode } from 'react';
import { GITHUB_REPOS_URL } from '../data/githubSnapshot';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Gracefully handled by fallback UI without leaking internal stack traces
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#070709] text-[#F5F5F7] flex items-center justify-center px-6">
          <div className="max-w-md w-full rounded-2xl border border-white/[0.1] bg-[#0E0E12] p-8 text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F5F7]">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed">
              The page encountered an unexpected error. Reload to try again, or browse all
              repositories directly on GitHub.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-5 py-2.5 text-xs font-semibold text-[#070709] bg-[#F2B705] hover:bg-[#FFCA28] rounded-lg transition-colors"
              >
                Reload page
              </button>
              <a
                href={GITHUB_REPOS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 text-xs font-semibold text-[#F5F5F7] bg-[#14141A] hover:bg-[#1C1C24] border border-white/[0.12] rounded-lg transition-colors"
              >
                Open GitHub
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
