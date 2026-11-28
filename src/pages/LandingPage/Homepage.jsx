import { Link } from "react-router-dom";
import { FaArrowRight } from "react-icons/fa";
import { getSeason } from "../../utils/season";
import planningImage from "../../assets/images/season-planning.webp";

export default function Homepage() {
  const season = getSeason();
  return (
    <section className="landing-hero" aria-labelledby="hero-title">
      <div className="landing-hero-grid">
        <div className="landing-hero-copy">
          <span className="eyebrow">
            Fidelity First Brokers · {season.label}
          </span>
          <h1 id="hero-title">
            Your next chapter
            <br />
            starts with
            <br />
            <em>a clearer plan.</em>
          </h1>
          <p>
            Make space for your financial goals. Explore investment plans, build
            your knowledge and keep your portfolio close, wherever the season
            takes you.
          </p>
          <div className="button-row">
            <Link to="/signup" className="action-primary">
              Create an account <FaArrowRight aria-hidden="true" />
            </Link>
            <Link to="/login/investmentplans" className="action-secondary">
              Explore plans
            </Link>
          </div>
          <p className="field-hint">
            Already with us?{" "}
            <Link to="/login" className="text-link">
              Sign in to your dashboard
            </Link>
          </p>
          <p className="field-hint">
            Investments carry risk. Review each plan’s terms; returns are not
            guaranteed.
          </p>
        </div>
        <article className="hero-editorial">
          <img
            className="hero-editorial-image"
            src={planningImage}
            alt="A plant growing beside a jar of saved coins"
            fetchPriority="high"
          />
          <div className="hero-editorial-copy">
            <span className="eyebrow">A season for thoughtful choices</span>
            <h2>
              Big goals begin
              <br />
              with small, considered steps.
            </h2>
            <p>
              Set a personal target, compare investment horizons and invite a
              friend to explore FFB with you.
            </p>
            <Link className="text-link" to="/login/season">
              Discover your goals hub <FaArrowRight aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
      <div className="hero-paths">
        {[
          [
            "01 / INVEST WITH CLARITY",
            "A plan that fits your horizon",
            "Compare available plans, amounts and estimated maturity dates.",
            "/login/investmentplans",
          ],
          [
            "02 / SHARE THE JOURNEY",
            "Your network. Your referral link.",
            "Make a personal introduction and follow your referral rewards.",
            "/login/referral",
          ],
          [
            "03 / KEEP LEARNING",
            "Knowledge for your next move",
            "Explore guides and resources to understand your investment choices.",
            "/resources/guides",
          ],
        ].map(([label, title, copy, to]) => (
          <Link className="hero-path" key={to} to={to}>
            <span>{label}</span>
            <h3>
              {title}{" "}
              <FaArrowRight
                style={{ display: "inline", marginLeft: 8, fontSize: 12 }}
                aria-hidden="true"
              />
            </h3>
            <p>{copy}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
