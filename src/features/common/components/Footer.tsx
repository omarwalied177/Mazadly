import { useNavigate } from "react-router";
import { Camera, Share2, Mail, Shield, X as XIcon, Video } from "lucide-react";

export function Footer() {
  const navigate = useNavigate();

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  return (
    <footer style={{ backgroundColor: "#060E1A" }}>
      <div className="border-b" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-white mb-2" style={{ fontWeight: 800, fontSize: "1.75rem" }}>
              Ready to start buying & selling?
            </h2>
            <p style={{ color: "#8896AB" }}>Join 48,000+ users on the smartest marketplace in the region.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              onClick={() => handleNavigation("/post-ad")}
              className="px-6 py-3.5 rounded-xl text-sm transition-all hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "#F59E0B", color: "#0B192C", fontWeight: 700 }}
            >
              Post an Ad — It's Free
            </button>
            <button
              onClick={() => handleNavigation("/request-product")}
              className="px-6 py-3.5 rounded-xl text-sm border transition-all hover:bg-white/5 cursor-pointer"
              style={{ borderColor: "rgba(255,255,255,0.2)", color: "#ffffff", fontWeight: 600 }}
            >
              Request a Product
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #3B82F6, #F59E0B)" }}>
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="text-white text-xl" style={{ fontWeight: 700 }}>
                Mazad<span style={{ color: "#F59E0B" }}>ly</span>
              </span>
            </div>
            <p className="text-sm leading-relaxed mb-5" style={{ color: "#8896AB" }}>
              The dual-sided marketplace where buyers post requests and sellers compete — with every transaction protected by Mazadly Escrow.
            </p>
            <div className="flex items-center gap-3">
              {[XIcon, Camera, Share2, Video].map((Icon, i) => (
                <button
                  key={i}
                  className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors hover:bg-white/10"
                  style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                >
                  <Icon className="w-4 h-4" style={{ color: "#8896AB" }} />
                </button>
              ))}
            </div>
          </div>

          {[
            {
              title: "Platform",
              links: [
                { label: "Marketplace", action: () => handleNavigation("/") },
                { label: "Live Auctions", action: () => handleNavigation("/home#auctions") },
                { label: "Request Board", action: () => handleNavigation("/home#requests") },
                { label: "How It Works", action: () => handleNavigation("/home#how-it-works") },
                { label: "Pricing", action: () => handleNavigation("/") },
              ],
            },
            {
              title: "Account",
              links: [
                { label: "Sign Up", action: () => handleNavigation("/sign-up") },
                { label: "Sign In", action: () => handleNavigation("/sign-in") },
                { label: "Post an Ad", action: () => handleNavigation("/post-ad") },
                { label: "Place a Bid", action: () => handleNavigation("/") },
                { label: "Request Product", action: () => handleNavigation("/request-product") },
              ],
            },
            {
              title: "Support",
              links: [
                { label: "Help Center", action: () => handleNavigation("/") },
                { label: "Escrow FAQ", action: () => handleNavigation("/") },
                { label: "Dispute Resolution", action: () => handleNavigation("/") },
                { label: "Seller Guide", action: () => handleNavigation("/") },
                { label: "Contact Us", action: () => handleNavigation("/") },
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-white mb-4" style={{ fontWeight: 700, fontSize: "0.875rem", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                {col.title}
              </h4>
              <ul className="flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <button 
                      onClick={link.action}
                      className="text-sm transition-colors hover:text-white no-underline border-0 bg-transparent cursor-pointer p-0"
                      style={{ color: "#8896AB" }}
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-sm" style={{ color: "#8896AB" }}>
            © 2026 Mazadly. All rights reserved.
          </div>
          <div className="flex items-center gap-5">
            {["Privacy Policy", "Terms of Use", "Cookie Settings"].map((item) => (
              <button 
                key={item} 
                onClick={() => handleNavigation("/")}
                className="text-sm transition-colors hover:text-white no-underline border-0 bg-transparent cursor-pointer p-0"
                style={{ color: "#8896AB" }}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" style={{ color: "#8896AB" }} />
            <span className="text-sm" style={{ color: "#8896AB" }}>hello@mazadly.com</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
