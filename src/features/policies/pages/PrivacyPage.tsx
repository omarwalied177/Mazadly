import { PolicyLayout } from "../PolicyLayout";

export function PrivacyPage() {
  return (
    <PolicyLayout title="Privacy" updated="1 January 2027">
      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">What is stored</h2>
        <ul className="mz-small" style={{ paddingLeft: 18 }}>
          <li>Your name, email address and a password that is stored only as a bcrypt hash.</li>
          <li>Your listings, bids, requests, offers, messages and ratings.</li>
          <li>
            On an order: the recipient name, phone number, city, address and any note you add. This
            is what a delivery needs.
          </li>
          <li>Photographs you upload, which are stored by Cloudinary on our behalf.</li>
          <li>An audit line for every change: who did what, when, and from which address.</li>
        </ul>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Who can see it</h2>
        <ul className="mz-small" style={{ paddingLeft: 18 }}>
          <li>Your name and your listings are public. Your email address is not.</li>
          <li>An order is visible to the buyer, the seller and an administrator. Nobody else.</li>
          <li>A message is visible to the two people in the conversation.</li>
          <li>The offer list on a request is visible to the person who posted it. Everyone else sees a count.</li>
        </ul>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Where it lives</h2>
        <p className="mz-small">
          The database is MongoDB Atlas and the images are on Cloudinary. The site is served by
          Vercel. Each of those is a company with its own privacy terms, and each holds the part it
          runs.
        </p>
        <p className="mz-small">
          No advertising tracker is installed on this site. The only thing kept in your browser is
          your sign-in token, and signing out removes it.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Your data, and getting rid of it</h2>
        <p className="mz-small">
          You can change your name and email from your account page. To have an account and its
          listings deleted, ask through the contact below. An order is kept after it finishes,
          because it is the record of a deal between two people, but the address and phone number on
          it can be removed on request once the order is complete.
        </p>
      </div>
    </PolicyLayout>
  );
}
