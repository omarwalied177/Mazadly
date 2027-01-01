import { PolicyLayout } from "../PolicyLayout";

export function TermsPage() {
  return (
    <PolicyLayout title="Terms of use" updated="1 January 2027">
      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">What Mazadly is</h2>
        <p className="mz-small">
          Mazadly is a place to list an item and to bid on one. It is not a shop and not a party to
          any sale. The deal is between the seller and the buyer, and the two of them are the only
          people who can carry it out.
        </p>
        <p className="mz-small">
          Mazadly does not take payments, hold money, or guarantee that an item exists, arrives or
          matches its description.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Your account</h2>
        <ul className="mz-small" style={{ paddingLeft: 18 }}>
          <li>You must be 18 or older to hold an account.</li>
          <li>One person, one account. The name on it should be yours.</li>
          <li>Keep your password to yourself. Anything done with your account is treated as done by you.</li>
          <li>An account with no real activity behind it may be closed.</li>
        </ul>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Listings and bids</h2>
        <ul className="mz-small" style={{ paddingLeft: 18 }}>
          <li>A listing must be your own item, described honestly, with real photographs of it.</li>
          <li>The condition grade is one of five fixed grades. Choose the one that is true.</li>
          <li>A bid is a commitment to buy at that price if you win. Do not bid to test the water.</li>
          <li>A seller may not bid on their own listing or buy their own item, and the site refuses it.</li>
          <li>A listing that already has bids cannot be deleted by the seller.</li>
        </ul>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">What cannot be listed</h2>
        <p className="mz-small">
          Weapons, drugs, medicines, tobacco and vapes, live animals, stolen goods, counterfeit
          brands, ID documents, accounts and logins, and anything else that is illegal to sell in
          Egypt. A listing that breaks this is removed and the account may be closed.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Fees</h2>
        <p className="mz-small">
          Listing and bidding are free today. If that changes, the fee will be shown before you
          commit to anything, and it will not be applied to a listing or a bid that already exists.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">When something goes wrong</h2>
        <p className="mz-small">
          The order page records what was agreed, where it was going and what each side confirmed.
          Use it, and the messages, before anything else. Refunds are covered on the refunds page.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Changes</h2>
        <p className="mz-small">
          These terms will change as the service does. The date at the top is the date of the
          version you are reading, and a change will never be applied backwards to an order that
          has already been placed.
        </p>
      </div>
    </PolicyLayout>
  );
}
