import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Zonic ErrorBoundary caught error]:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-[#0b0b0f] text-slate-100 flex items-center justify-center p-4 font-sans selection:bg-[#e8b84b] selection:text-[#0b0b0f]">
          <div className="w-full max-w-lg bg-[#121218] border-2 border-red-500/40 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
            {/* Glow effect */}
            <div className="absolute top-0 right-0 w-48 h-48 bg-red-500/10 rounded-full blur-2xl pointer-events-none -translate-y-1/2 translate-x-1/2" />
            
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-400 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-white font-display tracking-wide uppercase">
                  Something Went Wrong
                </h2>
                <p className="text-xs text-[#9e9ca8]">
                  Zonic encountered an unexpected error while rendering this view.
                </p>
              </div>
            </div>

            {this.state.error && (
              <div className="mb-6 p-4 rounded-xl bg-[#0b0b0f] border border-red-500/30 text-xs font-mono text-red-300 overflow-x-auto max-h-48 leading-relaxed">
                <p className="font-bold mb-1 text-red-400">{this.state.error.name}: {this.state.error.message}</p>
                {this.state.errorInfo?.componentStack && (
                  <pre className="text-[10px] text-[#9e9ca8] mt-2 whitespace-pre-wrap">
                    {this.state.errorInfo.componentStack.slice(0, 500)}
                  </pre>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={this.handleReload}
                className="w-full sm:w-auto flex-1 py-3 px-5 rounded-xl bg-[#e8b84b] text-[#0b0b0f] font-bold font-display text-xs tracking-wide hover:bg-[#f2c96b] active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#e8b84b]/20 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                Reload Application
              </button>
              <button
                onClick={this.handleGoHome}
                className="w-full sm:w-auto flex-1 py-3 px-5 rounded-xl bg-[#181821] border border-white/[0.08] text-white font-bold font-display text-xs tracking-wide hover:bg-[#380b7a] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="h-4 w-4 text-[#e8b84b]" />
                Go to Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
