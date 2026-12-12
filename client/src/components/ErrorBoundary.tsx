import { Component, ReactNode, ErrorInfo } from "react";
import { Link, useLocation } from "react-router-dom";
import { S } from "../strings";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

// Class boundary that actually catches render errors. Accepts a `resetKeys`
// prop: whenever it changes (e.g. the route pathname) the boundary resets so a
// crashed page does not take down the rest of the app.
class ErrorBoundaryImpl extends Component<Props & { resetKeys?: string }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught a render error:", error, errorInfo);
  }

  componentDidUpdate(prevProps: Props & { resetKeys?: string }) {
    if (prevProps.resetKeys !== this.props.resetKeys) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page-container" style={{ paddingTop: 40, textAlign: "center" }}>
          <p>{S.errors.generic}</p>
          <p style={{ marginTop: 12 }}>
            <Link to="/events" className="text-accent hover:underline">
              {S.eventDetail.backToEvents}
            </Link>
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

// Small boundary around the routes: when anything throws while rendering, show
// a short message and a back link instead of a blank page. Resets on route
// changes so a crashed page does not take down the whole app.
export default function ErrorBoundary({ children }: Props) {
  const { pathname } = useLocation();
  return <ErrorBoundaryImpl resetKeys={pathname}>{children}</ErrorBoundaryImpl>;
}
