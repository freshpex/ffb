import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaCheck,
  FaChartLine,
  FaUsers,
  FaBookOpen,
  FaShieldAlt,
} from "react-icons/fa";
import DashboardLayout from "./Layout/DashboardLayout";
import { getSeason } from "../../utils/season";
import { formatCurrency } from "../../utils/investmentReturns";
import {
  fetchInvestmentStatistics,
  selectInvestmentStatistics,
} from "../../redux/slices/investmentSlice";
import { selectUserProfile } from "../../redux/slices/userSlice";

export default function SeasonHub() {
  const dispatch = useDispatch();
  const profile = useSelector(selectUserProfile);
  const stats = useSelector(selectInvestmentStatistics);
  const status = useSelector((state) => state.investment.status.statistics);
  const season = getSeason();
  const key = profile?._id || profile?.id || profile?.uid;
  const storageKey = key ? `ffb-goal:${key}` : null;
  const [goal, setGoal] = useState("");
  const [savedGoal, setSavedGoal] = useState(0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    dispatch(fetchInvestmentStatistics());
  }, [dispatch]);
  useEffect(() => {
    try {
      const value = Number(localStorage.getItem(storageKey));
      setSavedGoal(value > 0 ? value : 0);
      setGoal(value > 0 ? String(value) : "");
    } catch {
      setSavedGoal(0);
    }
  }, [storageKey]);
  const saveGoal = (event) => {
    event.preventDefault();
    if (!storageKey) {
      setMessage("Your profile is still loading. Please try again shortly.");
      return;
    }
    const value = Number(goal);
    if (!Number.isFinite(value) || value <= 0) {
      setMessage("Enter a goal greater than zero.");
      return;
    }
    try {
      localStorage.setItem(storageKey, String(value));
      setSavedGoal(value);
      setMessage("Goal saved on this device.");
    } catch {
      setMessage(
        "Your browser could not save this goal. Please enable local storage.",
      );
    }
  };
  const invested = Number(stats.totalInvested) || 0;
  const progress =
    savedGoal > 0 ? Math.min(100, Math.round((invested / savedGoal) * 100)) : 0;
  const actions = [
    {
      title: "Make your account ready",
      copy: "Review your profile and verification status.",
      to: "/login/accountsettings",
      icon: FaShieldAlt,
      done: profile?.kycVerified,
    },
    {
      title: "Find a plan that fits",
      copy: "Compare amounts, durations and estimated returns.",
      to: "/login/investmentplans",
      icon: FaChartLine,
      done: Number(stats.activeInvestments) > 0,
    },
    {
      title: "Bring a friend along",
      copy: "Share your personal link and track referral activity.",
      to: "/login/referral",
      icon: FaUsers,
    },
    {
      title: "Build your knowledge",
      copy: "Make time for investment education this season.",
      to: "/login/education",
      icon: FaBookOpen,
    },
  ];
  return (
    <DashboardLayout>
      <div className="workspace-page">
        <header className="page-heading">
          <span className="eyebrow">{season.label}</span>
          <h1>{season.title}</h1>
          <p>{season.description}</p>
        </header>
        <div className="goal-layout">
          <section className="surface goal-card">
            <span className="eyebrow">A goal of your own</span>
            <h2>What are you working towards?</h2>
            <p>Set a personal target for your total invested capital.</p>
            <form onSubmit={saveGoal}>
              <label htmlFor="investment-goal">My investment goal (USD)</label>
              <div className="goal-input">
                <input
                  id="investment-goal"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  max="1000000000000"
                  step="0.01"
                  required
                  value={goal}
                  onChange={(event) => setGoal(event.target.value)}
                  placeholder="e.g. 1000"
                />
                <button className="action-primary" type="submit">
                  Save goal
                </button>
              </div>
            </form>
            <p role="status" className="field-hint">
              {message || "Personal to you. Saved only on this device."}
            </p>
            {status === "loading" ? (
              <p role="status">Loading your investment progress…</p>
            ) : status === "failed" ? (
              <button
                className="action-secondary"
                onClick={() => dispatch(fetchInvestmentStatistics())}
              >
                Retry investment progress
              </button>
            ) : savedGoal > 0 ? (
              <div className="goal-progress">
                <div>
                  <strong>{progress}% of your goal</strong>
                  <span>
                    {formatCurrency(invested)} / {formatCurrency(savedGoal)}
                  </span>
                </div>
                <progress
                  value={progress}
                  max="100"
                  aria-label="Investment goal progress"
                />
                <p>
                  {progress >= 100
                    ? "You’ve reached your target. Take a moment to review your next goal."
                    : `${formatCurrency(Math.max(0, savedGoal - invested))} remaining towards your target.`}
                </p>
              </div>
            ) : (
              <p className="planner-placeholder">
                Your progress starts with a goal.
              </p>
            )}
          </section>
          <aside className="season-note">
            <span className="eyebrow">A moment to look ahead</span>
            <h2>Good habits last beyond the holidays.</h2>
            <p>
              Review your plans, know your time horizon and keep room in your
              budget for what matters.
            </p>
            <Link to="/login/investmentplans" className="action-secondary">
              Compare investment plans <FaArrowRight />
            </Link>
          </aside>
        </div>
        <div className="section-heading">
          <div>
            <span className="eyebrow">Your next steps</span>
            <h2>Small steps. More clarity.</h2>
          </div>
        </div>
        <div className="journey-grid">
          {actions.map(({ title, copy, to, icon: Icon, done }) => (
            <Link className="surface journey-card" to={to} key={to}>
              <span className={`journey-icon ${done ? "done" : ""}`}>
                {done ? (
                  <FaCheck aria-label="Completed" />
                ) : (
                  <Icon aria-hidden="true" />
                )}
              </span>
              <h3>{title}</h3>
              <p>{copy}</p>
              <span className="text-link">
                {done ? "Review" : "Get started"}{" "}
                <FaArrowRight aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
