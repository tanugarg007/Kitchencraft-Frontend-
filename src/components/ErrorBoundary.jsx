import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error) {
    console.error("Admin page error:", error);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="p-6 text-red-700">
          <h2 className="text-lg font-semibold mb-2">Something went wrong</h2>
          <pre className="text-sm whitespace-pre-wrap">{String(this.state.error?.message || this.state.error)}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}