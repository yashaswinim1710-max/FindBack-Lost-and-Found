import { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('FindBack ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
            <div className="w-11 h-11 rounded-lg bg-[#0F2138]/5 text-[#0F2138] flex items-center justify-center mb-5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-[#0F2138] mb-2">
              Something interrupted your FindBack session
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              We caught a data or permission error while syncing with the community directory.
              You can safely reset the view and continue browsing.
            </p>
            <div className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-600 mb-6 break-all">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2138] hover:bg-[#183252] rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Restore FindBack
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
