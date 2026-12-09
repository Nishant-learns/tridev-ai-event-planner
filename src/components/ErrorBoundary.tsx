"use client";

import React from "react";

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || "Unexpected workspace error.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-screen flex-col items-center justify-center bg-[#0b0d11] p-6 text-center text-zinc-100"
        >
          <h1 className="text-lg font-semibold">Workspace recovery required</h1>
          <p className="mt-2 max-w-md text-xs text-zinc-400">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: "" });
              window.location.reload();
            }}
            className="mt-4 rounded-lg bg-teal-400 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-teal-300"
          >
            Reload TRIDEV
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
