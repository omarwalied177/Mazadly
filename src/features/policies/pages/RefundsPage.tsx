import { PolicyLayout } from "../PolicyLayout";

export function RefundsPage() {
  return (
    <PolicyLayout title="Returns and refunds" updated="1 January 2027">
      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">What the law gives a buyer in Egypt</h2>
        <p className="mz-small">
          The Consumer Protection Agency sets two windows, and they apply here because they apply to
          any sale to a consumer in Egypt:
        </p>
        <ul className="mz-small" style={{ paddingLeft: 18 }}>
          <li>
            <span className="mz-strong">14 days</span> to return an item for no reason and get the
            money back, without explaining why.
          </li>
          <li>
            <span className="mz-strong">30 days</span> to return a faulty item for a replacement or a
            refund.
          </li>
        </ul>
        <p className="mz-small">
          The refund is made the same way the money was paid. Some things are outside the 14 days:
          perishable goods, anything made to your own specification, books, newspapers, software,
          jewellery, and underwear once its packaging is opened.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">How it works here</h2>
        <ol className="mz-small" style={{ paddingLeft: 18 }}>
          <li>Message the seller from the order and say what is wrong, with a photograph.</li>
          <li>
            Agree the return between you. The seller sends the refund directly, because the money
            never passed through Mazadly.
          </li>
          <li>
            Mark the order in the order page. If the seller will not answer or refuses, that record
            is what you take to the Consumer Protection Agency.
          </li>
        </ol>
        <p className="mz-small">
          Mazadly cannot force a refund, because it never held the money. What it can do is keep an
          accurate record of what was agreed and refuse an account that does this repeatedly.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">Auctions</h2>
        <p className="mz-small">
          A winning bid is a commitment to buy. If you win and then change your mind, the 14 days
          above still apply once the item arrives, but refusing to pay at all is not a return: the
          seller may report it and the account can lose its right to bid.
        </p>
      </div>

      <div className="mz-panel mz-panel--pad mz-stack-3">
        <h2 className="mz-h3">What is not covered</h2>
        <p className="mz-small">
          A fault the listing described honestly is not a fault. The condition grade and the
          photographs are the description, so read them before you bid.
        </p>
      </div>
    </PolicyLayout>
  );
}
