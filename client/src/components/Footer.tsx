import { S } from "../strings";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <span className="footer-brand">{S.appName}</span>
        <span className="footer-copy">&copy; {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}
