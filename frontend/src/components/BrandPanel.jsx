
import {
  Sparkles,
  Search,
  ArrowUpRight,
  Star,
  ShoppingBag
} from "lucide-react";

export default function BrandPanel() {
  return (
    <section className="brand-panel">
      <div className="brand-glow glow-one"></div>
      <div className="brand-glow glow-two"></div>

      <div className="brand-content">

        <div className="brand-logo">
          <div className="logo-icon">
            <Sparkles size={22} />
          </div>
          <span>SEMANTRA<span className="logo-dot">.</span></span>
        </div>

        <div className="brand-message">
          <div className="ai-badge">
            <span className="live-dot"></span>
            AI POWERED DISCOVERY
          </div>

          <h1>
            Search beyond
            <span> keywords.</span>
            <br />
            Discover what
            <span> matters.</span>
          </h1>

          <p>
            Discover products through meaning, context and intelligence.
            Find exactly what you're looking for, even when you
            don't know the exact words.
          </p>

          <div className="brand-features">
            <div>
              <Search size={17} />
              <span>Semantic Search</span>
            </div>
            <div>
              <Sparkles size={17} />
              <span>AI Recommendations</span>
            </div>
          </div>
        </div>

        <div className="discovery-card">
          <div className="discovery-top">
            <div>
              <span className="discovery-label">SMART DISCOVERY</span>
              <h3>Recommended for you</h3>
            </div>
            <div className="discovery-icon">
              <ArrowUpRight size={18} />
            </div>
          </div>

          <div className="product-preview">
            <div className="product-art product-art-one">
              <ShoppingBag size={27} />
            </div>

            <div className="product-details">
              <h4>Everyday Essentials</h4>
              <p>Matched to your interests</p>
              <div className="match-score">
                <Star size={12} fill="currentColor" />
                AI-powered discovery
              </div>
            </div>

            <span className="match-percent">98%</span>
          </div>

          <div className="product-preview second-product">
            <div className="product-art product-art-two">
              <Sparkles size={27} />
            </div>

            <div className="product-details">
              <h4>Smart Recommendations</h4>
              <p>Meaning over keywords</p>
            </div>

            <span className="match-percent">95%</span>
          </div>
        </div>

        <div className="brand-bottom">
          <span>INTELLIGENCE MEETS DISCOVERY</span>
          <span>BUILT FOR BETTER SEARCH</span>
        </div>

      </div>
    </section>
  );
}
