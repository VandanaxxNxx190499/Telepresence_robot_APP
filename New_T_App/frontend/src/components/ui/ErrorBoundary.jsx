import { Component } from 'react';

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center text-white">
          <h1 className="text-xl font-bold text-red-300">Dashboard error</h1>
          <p className="max-w-md text-sm text-lime-100/80">{this.state.error.message}</p>
          <a href="/" className="tele-btn">
            Back to home
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}
