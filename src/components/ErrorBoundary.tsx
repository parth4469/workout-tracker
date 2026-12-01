import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from './ui';
import { BrandLogo } from './BrandLogo';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ApexFit Caught UI Error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto my-12 p-6 sm:p-8 rounded-2xl border border-neutral-800 bg-[#0c0c0e] text-center space-y-4">
          <div className="flex items-center justify-center gap-2.5">
            <BrandLogo variant="badge" size="md" decorative />
            <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-800 text-rose-400 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-white tracking-tight">
              {this.props.fallbackTitle || 'Section Recovered'}
            </h3>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-sm mx-auto">
              ApexFit encountered an unexpected view state and safely recovered session telemetry.
            </p>
          </div>
          <div className="pt-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={this.handleReset}
            >
              Resume Session
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
