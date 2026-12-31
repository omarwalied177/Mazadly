import { Link } from "react-router";
import { ImageOff } from "lucide-react";
import { ImageWithFallback } from "../../../shared/figma/ImageWithFallback";
import { getPrice, type ApiAd } from "../../../shared/api/ads";
import { formatMoney } from "../../../shared/lib/format";
import { Countdown } from "./Countdown";

export function ListingCard({ ad }: { ad: ApiAd }) {
  const price = getPrice(ad);
  const isAuction = ad.listingType === "auction";
  const image = ad.images?.[0];

  return (
    <Link to={`/listing/${ad._id}`} className="mz-item">
      <div className="mz-item__media">
        {image ? (
          <ImageWithFallback src={image} alt={ad.title} loading="lazy" />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ink-3)",
            }}
          >
            <ImageOff size={20} />
          </div>
        )}
      </div>

      <div className="mz-item__body">
        <div className="mz-item__meta">
          {ad.category}
          {ad.condition ? ` · ${ad.condition}` : ""}
        </div>
        <div className="mz-item__title">{ad.title}</div>
        <div className="mz-item__foot">
          <span className="mz-price">{formatMoney(price)}</span>
          {isAuction ? <Countdown endDate={ad.auctionEndDate} /> : <span className="mz-micro">Fixed price</span>}
        </div>
        <div className="mz-item__meta">
          {isAuction
            ? `${ad.bidsCount ?? 0} bid${(ad.bidsCount ?? 0) === 1 ? "" : "s"} · ${ad.sellerName || "Seller"}`
            : ad.sellerName || "Seller"}
        </div>
      </div>
    </Link>
  );
}
