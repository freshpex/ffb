import { NavLink } from "react-router-dom";
import {
  FaHome,
  FaChartLine,
  FaUsers,
  FaGift,
  FaBars,
  FaIdCard,
  FaHeadset,
} from "react-icons/fa";

export default function MobileNavigation({ admin = false, onMenu }) {
  const items = admin
    ? [
        ["/admin/dashboard", "Overview", FaHome],
        ["/admin/users", "Users", FaUsers],
        ["/admin/kyc", "KYC", FaIdCard],
        ["/admin/support", "Support", FaHeadset],
      ]
    : [
        ["/login/dashboardpage", "Home", FaHome],
        ["/login/investmentplans", "Invest", FaChartLine],
        ["/login/season", "My goals", FaGift],
        ["/login/referral", "Refer", FaUsers],
      ];
  return (
    <nav
      className="mobile-navigation"
      aria-label={admin ? "Admin shortcuts" : "Main navigation"}
    >
      {items.map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            isActive ? "mobile-nav-item active" : "mobile-nav-item"
          }
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onMenu}
        data-sidebar-toggle="true"
        className="mobile-nav-item"
      >
        <FaBars aria-hidden="true" />
        <span>More</span>
      </button>
    </nav>
  );
}
