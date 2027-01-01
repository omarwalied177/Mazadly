import type { ReactNode } from "react";
import { Link } from "react-router";
import { SUPPORT_CONTACT, SUPPORT_CONTACT_IS_SET } from "../../shared/lib/site";

// Every policy page says the same thing at the bottom, because the missing
// contact is the one gap a reader has to know about before they trust any of it.
export function SupportNotice() {
  if (SUPPORT_CONTACT_IS_SET) {
    return (
      <div className="mz-panel mz-panel--pad mz-stack-2">
        <h2 className="mz-h3">Contact</h2>
        <p className="mz-small">
          Write to <span className="mz-strong">{SUPPORT_CONTACT}</span> about a refund, a dispute or
          a request to delete your data.
        </p>
      </div>
    );
  }

  return (
    <div className="mz-panel mz-panel--pad mz-stack-2" style={{ borderColor: "var(--warn)" }}>
      <h2 className="mz-h3">There is no support contact yet</h2>
      <p className="mz-small">
        The person who runs this site has not published a contact address. That means there is
        nobody to write to about a refund, a dispute or a request to delete your data, and no
        deadline anyone is accountable for.
      </p>
      <p className="mz-small">
        Until an address appears here, treat this as a draft and do not send money to a stranger
        through this site.
      </p>
    </div>
  );
}

export function PolicyLayout({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="mz-section">
      <div className="mz-container mz-container--narrow mz-stack-5">
        <div className="mz-stack-2">
          <div className="mz-eyebrow">Policies</div>
          <h1 className="mz-h1">{title}</h1>
          <p className="mz-micro">Last updated {updated}</p>
        </div>
        {children}
        <SupportNotice />
        <div className="mz-row" style={{ justifyContent: "flex-start", gap: "var(--s3)" }}>
          <Link to="/terms" className="mz-small mz-link">Terms</Link>
          <Link to="/refunds" className="mz-small mz-link">Refunds</Link>
          <Link to="/privacy" className="mz-small mz-link">Privacy</Link>
        </div>
      </div>
    </div>
  );
}
