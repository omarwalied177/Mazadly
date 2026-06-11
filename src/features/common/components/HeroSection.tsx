import { useNavigate } from "react-router";
import { ArrowRight, Gavel, Plus, TrendingUp } from "lucide-react";

export function HeroSection() {
  const navigate = useNavigate();

  return (
    <section
      className="relative overflow-hidden py-20 md:py-28"
      style={{ backgroundColor: "#0B192C" }}
    >
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #3B82F6, transparent)" }}
        />
        <div
          className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, #F59E0B, transparent)" }}
        />
        <div className="absolute inset-0" style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.04) 1px, transparent 0)",
          backgroundSize: "40px 40px"
        }} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          {/* Left Content */}
          <div className="flex-1 text-center lg:text-left">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-6" style={{ borderColor: "rgba(245,158,11,0.3)", backgroundColor: "rgba(245,158,11,0.08)" }}>
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: "#F59E0B" }}></span>
              <span className="text-sm" style={{ color: "#F59E0B" }}>1,240 active auctions right now</span>
            </div>

            <h1 className="text-white mb-6" style={{ fontSize: "clamp(2.2rem, 5vw, 3.75rem)", fontWeight: 800, lineHeight: 1.15 }}>
              Find what you need —<br />
              <span style={{ color: "#F59E0B" }}>or request</span> what's missing.
            </h1>

            <p className="mb-8 max-w-xl mx-auto lg:mx-0" style={{ color: "#8896AB", fontSize: "1.125rem", lineHeight: 1.75 }}>
              Mazadly is the only marketplace where buyers can post requests and sellers compete to fulfill them — with secure escrow on every deal.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <button
                onClick={() => navigate("/post-ad")}
                className="flex items-center justify-center gap-2 px-7 py-4 rounded-xl text-sm transition-all hover:opacity-90 hover:scale-105 cursor-pointer"
                style={{ backgroundColor: "#F59E0B", color: "#0B192C", fontWeight: 700 }}
              >
                <Plus className="w-4 h-4" />
                Post an Ad
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate("/request-product")}
                className="flex items-center justify-center gap-2 px-7 py-4 rounded-xl text-sm transition-all hover:scale-105 border cursor-pointer"
                style={{ borderColor: "#3B82F6", color: "#ffffff", backgroundColor: "rgba(59,130,246,0.15)", fontWeight: 600 }}
              >
                <Gavel className="w-4 h-4" style={{ color: "#3B82F6" }} />
                Request a Product
              </button>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-8 mt-10 justify-center lg:justify-start">
              {[
                { value: "48K+", label: "Active Users" },
                { value: "$2.1M", label: "Secured via Escrow" },
                { value: "98%", label: "Satisfaction Rate" },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-white" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{stat.value}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#8896AB" }}>{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right - Feature Cards */}
          <div className="flex-1 w-full max-w-md lg:max-w-none">
            <div className="grid grid-cols-2 gap-4">
              {/* Auction Live Card */}
              <div className="col-span-2 rounded-2xl p-5 border" style={{ backgroundColor: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)" }}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: "#10B981" }}></span>
                    <span className="text-xs" style={{ color: "#10B981" }}>Live Auction</span>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-md" style={{ backgroundColor: "rgba(245,158,11,0.15)", color: "#F59E0B" }}>Ends in 02:14:38</span>
                </div>
                <div className="flex items-center gap-4">
                  <img
                    src="https://images.unsplash.com/photo-1636289026470-cb40ece1ebc3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=200"
                    alt="Luxury Watch"
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                  <div>
                    <div className="text-white text-sm" style={{ fontWeight: 600 }}>Rolex Submariner '68</div>
                    <div className="mt-1" style={{ color: "#8896AB", fontSize: "0.75rem" }}>Current Bid</div>
                    <div style={{ color: "#F59E0B", fontSize: "1.25rem", fontWeight: 700 }}>$4,250</div>
                  </div>
                  <div className="ml-auto">
                    <button
                      type="button"
                      onClick={() => navigate("/#auctions")}
                      className="px-4 py-2 rounded-xl text-xs text-white cursor-pointer border-0"
                      style={{ backgroundColor: "#3B82F6", fontWeight: 600 }}
                    >
                      Place Bid
                    </button>
                  </div>
                </div>
              </div>

              {/* Request Card */}
              <div
                className="rounded-2xl p-5 border cursor-pointer transition-all hover:scale-[1.02]"
                style={{ backgroundColor: "rgba(59,130,246,0.07)", borderColor: "rgba(59,130,246,0.2)" }}
                onClick={() => navigate("/request-product")}
              >
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-4 h-4" style={{ color: "#3B82F6" }} />
                  <span className="text-xs" style={{ color: "#3B82F6" }}>Open Request</span>
                </div>
                <div className="text-white text-xs" style={{ fontWeight: 600, lineHeight: 1.5 }}>
                  Looking for a Sony A7III Camera
                </div>
                <div className="mt-2 text-xs" style={{ color: "#8896AB" }}>Budget: up to $1,800</div>
                <div className="mt-3 flex gap-2 items-center">
                  <div className="w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center" style={{ fontSize: "0.6rem" }}>A</div>
                  <div className="w-5 h-5 rounded-full bg-purple-500 text-white text-xs flex items-center justify-center" style={{ fontSize: "0.6rem" }}>B</div>
                  <span className="text-xs" style={{ color: "#8896AB" }}>+4 offers</span>
                </div>
              </div>

              {/* Trust Card */}
              <div className="rounded-2xl p-5 border" style={{ backgroundColor: "rgba(16,185,129,0.07)", borderColor: "rgba(16,185,129,0.2)" }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-3" style={{ backgroundColor: "rgba(16,185,129,0.15)" }}>
                  <span style={{ fontSize: "1.1rem" }}>🔒</span>
                </div>
                <div className="text-white text-xs" style={{ fontWeight: 600 }}>Escrow Protected</div>
                <div className="mt-1 text-xs" style={{ color: "#8896AB", lineHeight: 1.5 }}>Funds released only after you confirm receipt.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
