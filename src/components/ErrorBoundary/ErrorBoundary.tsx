import './ErrorBoundary.css'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

// خطای رندر یک صفحه، کل پنل را سفید نمی‌کند.
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('خطای رندر پنل:', error, info)
    }
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="error-boundary">
        <h2 className="error-boundary__title">مشکلی پیش آمد</h2>
        <p className="error-boundary__text">این بخش درست بارگذاری نشد. صفحه را دوباره بارگذاری کنید.</p>
        <button type="button" className="btn btn--primary" onClick={this.handleReload}>
          بارگذاری مجدد
        </button>
      </div>
    )
  }
}
