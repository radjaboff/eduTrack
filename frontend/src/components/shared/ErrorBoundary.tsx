import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

// Kutilmagan render xatolarini ushlab, foydalanuvchiga tushunarli ekran ko'rsatuvchi ErrorBoundary (TZ C-03)
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  // Xato yuz berganda holatni yangilaydi
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Kutilmagan xatolik yuz berdi",
    };
  }

  // Xatoni konsolga yozadi (tokenlarsiz)
  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI xatolik chegarasi:', error.message, info.componentStack);
  }

  // Sahifani boshidan yuklaydi
  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-bg px-4">
          <Card className="w-full max-w-md text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold text-text">Kutilmagan xato</h1>
            <p className="mt-2 text-sm text-muted">
              Ilovada kutilmagan xato yuz berdi. Sahifani qayta yuklab ko'ring.
            </p>
            <Button className="mt-5 w-full" onClick={this.handleReset}>
              Bosh sahifaga qaytish
            </Button>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
