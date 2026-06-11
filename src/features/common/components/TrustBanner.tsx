import { BadgeCheck, Lock, RefreshCw, ShieldCheck, Star, Zap } from "lucide-react";

const trustFeatures = [
  {
    icon: <Lock className="w-6 h-6" style={{ color: "#10B981" }} />,
    iconBg: "rgba(16,185,129,0.1)",
    title: "Escrow Protection",
    description: "Your payment is held securely until you confirm receipt and satisfaction. Funds are never released prematurely.",
  },
  {
    icon: <BadgeCheck className="w-6 h-6" style={{ color: "#3B82F6" }} />,
    iconBg: "rgba(59,130,246,0.1)",
    title: "Verified Sellers",
    description: "Every seller goes through ID verification and address confirmation before listing. Buyers can shop with confidence.",
  },
  {
    icon: <ShieldCheck className="w-6 h-6" style={{ color: "#8B5CF6" }} />,
    iconBg: "rgba(139,92,246,0.1)",
    title: "Buyer Protection",
    description: "If an item is not as described or never arrives, our dispute team steps in and you get a full refund.",
  },
  {
    icon: <RefreshCw className="w-6 h-6" style={{ color: "#F59E0B" }} />,
    iconBg: "rgba(245,158,11,0.1)",
    title: "Hassle-Free Returns",
    description: "Initiate a return within 48 hours of delivery. We handle the logistics so you don't have to argue.",
  },
  {
    icon: <Zap className="w-6 h-6" style={{ color: "#EF4444" }} />,
    iconBg: "rgba(239,68,68,0.1)",
    title: "Instant Settlement",
    description: "Once the buyer confirms, sellers receive funds instantly via bank transfer or digital wallet. No delays.",
  },
  {
    icon: <Star className="w-6 h-6" style={{ color: "#F59E0B" }} />,
    iconBg: "rgba(245,158,11,0.1)",
    title: "Reputation System",
    description: "Every transaction is reviewed. High-rated users unlock priority listing, lower fees, and faster payouts.",
  },
];

const escrowSteps = [
  { step: "01", label: "Buyer places bid / offer", description: "Funds are held in Mazadly Escrow" },
  { step: "02", label: "Seller ships the item", description: "Tracking number submitted to platform" },
  { step: "03", label: "Buyer confirms receipt", description: "Inspection window: 48 hours" },
  { step: "04", label: "Seller receives payment", description: "Instant transfer to wallet or bank" },
];

export function TrustBanner() {
  return (
    <section id="how-it-works" className="py-20 scroll-mt-16" style={{ backgroundColor: "#0B192C" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-5" style={{ borderColor: "rgba(16,185,129,0.3)", backgroundColor: "rgba(16,185,129,0.08)" }}>
            <ShieldCheck className="w-4 h-4" style={{ color: "#10B981" }} />
            <span className="text-sm" style={{ color: "#10B981", fontWeight: 600 }}>Built-in Trust & Security</span>
          </div>
          <h2 className="text-white mb-4" style={{ fontWeight: 800, fontSize: "clamp(1.5rem, 3vw, 2.5rem)" }}>
            Every deal is protected.
          </h2>
          <p className="max-w-xl mx-auto" style={{ color: "#8896AB", lineHeight: 1.75 }}>
            Mazadly's escrow system and verification protocols mean you can buy and sell rare, expensive, or hard-to-find items — without fear.
          </p>
        </div>

        {/* How Escrow Works */}
        <div className="rounded-2xl p-8 mb-14 border" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.08)" }}>
          <div className="text-center mb-8">
            <span className="text-sm" style={{ color: "#8896AB", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>How Escrow Works</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {escrowSteps.map((step, i) => (
              <div key={step.step} className="relative">
                {i < escrowSteps.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-1/2 w-full h-0.5" style={{ backgroundColor: "rgba(255,255,255,0.08)", zIndex: 0 }} />
                )}
                <div className="relative z-10 text-center">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 border-2"
                    style={{ backgroundColor: "rgba(59,130,246,0.15)", borderColor: "#3B82F6" }}
                  >
                    <span style={{ color: "#3B82F6", fontWeight: 800, fontSize: "0.85rem" }}>{step.step}</span>
                  </div>
                  <div className="text-white text-sm mb-1" style={{ fontWeight: 600 }}>{step.label}</div>
                  <div className="text-xs" style={{ color: "#8896AB" }}>{step.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trust Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trustFeatures.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl p-6 border transition-all hover:border-white/20"
              style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{ backgroundColor: feature.iconBg }}
              >
                {feature.icon}
              </div>
              <h3 className="text-white mb-2" style={{ fontWeight: 700, fontSize: "1rem" }}>{feature.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "#8896AB" }}>{feature.description}</p>
            </div>
          ))}
        </div>

        {/* Bottom Stats */}
        <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { value: "99.2%", label: "Dispute Resolution Rate" },
            { value: "$2.1M+", label: "Held in Escrow" },
            { value: "48K+", label: "Verified Users" },
            { value: "0", label: "Unresolved Fraud Cases" },
          ].map((stat) => (
            <div key={stat.label} className="py-6 rounded-2xl border" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
              <div className="text-white mb-1" style={{ fontWeight: 800, fontSize: "1.75rem" }}>{stat.value}</div>
              <div className="text-xs" style={{ color: "#8896AB" }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
