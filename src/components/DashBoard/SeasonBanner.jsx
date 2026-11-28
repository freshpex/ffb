import { Link } from "react-router-dom";
import { FaArrowRight, FaGift } from "react-icons/fa";
import { getSeason } from "../../utils/season";

export default function SeasonBanner() {
  const season = getSeason();
  return (
    <section className="season-banner" aria-labelledby="season-banner-title">
      <div className="season-icon">
        <FaGift aria-hidden="true" />
      </div>
      <div className="season-banner-copy">
        <span className="eyebrow">{season.label}</span>
        <h2 id="season-banner-title">{season.title}</h2>
        <p>Set a goal, compare plans and share your referral link.</p>
      </div>
      <Link to="/login/season" className="action-primary">
        Explore my goals <FaArrowRight aria-hidden="true" />
      </Link>
    </section>
  );
}
