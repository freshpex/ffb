import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  FaCopy,
  FaShareAlt,
  FaWhatsapp,
  FaArrowRight,
  FaEnvelope,
} from "react-icons/fa";
import DashboardLayout from "./Layout/DashboardLayout";
import Tabs from "../common/Tabs";
import Pagination from "../common/Pagination";
import CommissionsTab from "./ReferralTab/CommissionsTab";
import { formatCurrency } from "../../utils/investmentReturns";
import { getSeason } from "../../utils/season";
import {
  fetchReferrals,
  fetchReferralCode,
  fetchReferralProgram,
  sendReferralInvitation,
} from "../../redux/slices/referralSlice";

export default function ReferralProgram() {
  const dispatch = useDispatch();
  const {
    referrals,
    referralLink,
    referralCode,
    statistics,
    pagination,
    program,
    statuses,
    errors,
  } = useSelector((state) => state.referral);
  const [activeTab, setActiveTab] = useState("overview");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [shareText, setShareText] = useState(
    getSeason().festive
      ? "A little planning for the new year? Explore Fidelity First Brokers with my referral link. Review the plan terms and risks before investing."
      : "Explore Fidelity First Brokers with my referral link. Review the plan terms and risks before investing.",
  );
  useEffect(() => {
    dispatch(fetchReferralCode());
    dispatch(fetchReferralProgram());
  }, [dispatch]);
  useEffect(() => {
    dispatch(fetchReferrals({ page, status: filter || undefined }));
  }, [dispatch, page, filter]);
  const copy = async (text, label) => {
    try {
      if (!text) return;
      await navigator.clipboard.writeText(text);
      setMessage(`${label} copied.`);
    } catch {
      setMessage(
        "Clipboard unavailable. Select your link below to copy it manually.",
      );
    }
  };
  const share = async () => {
    if (!referralLink) return;
    if (!navigator.share) {
      await copy(`${shareText}\n${referralLink}`, "Invitation");
      return;
    }
    try {
      await navigator.share({
        title: "Fidelity First Brokers",
        text: shareText,
        url: referralLink,
      });
    } catch (error) {
      if (error.name !== "AbortError")
        setMessage(
          "Sharing is unavailable right now. You can copy your invitation instead.",
        );
    }
  };
  const invite = async (event) => {
    event.preventDefault();
    try {
      const result = await dispatch(
        sendReferralInvitation(email.trim()),
      ).unwrap();
      if (result.failures) {
        setMessage(
          "The invitation could not be delivered. Please try sharing your link directly.",
        );
      } else {
        setMessage(`Invitation sent to ${email.trim()}.`);
        setEmail("");
      }
    } catch (error) {
      setMessage(String(error));
    }
  };
  const visible = referrals.filter((item) =>
    `${item.referee?.firstName || ""} ${item.referee?.lastName || ""} ${item.referee?.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const date = (value) =>
    value && !Number.isNaN(new Date(value).getTime())
      ? new Date(value).toLocaleDateString()
      : "—";
  return (
    <DashboardLayout>
      <div className="workspace-page">
        <header className="page-heading">
          <span className="eyebrow">Better together</span>
          <h1>Share the opportunity.</h1>
          <p>
            Your personal link, referral activity and earned rewards. All in one
            place.
          </p>
        </header>
        {message && (
          <p className="status-message" role="status">
            {message}
          </p>
        )}
        {errors.referrals && (
          <div className="status-message error" role="alert">
            {errors.referrals}{" "}
            <button
              className="action-secondary"
              onClick={() =>
                dispatch(fetchReferrals({ page, status: filter || undefined }))
              }
            >
              Retry referrals
            </button>
          </div>
        )}
        <dl className="metric-grid">
          {[
            ["Total referrals", statistics.totalReferrals],
            ["Completed referrals", statistics.activeReferrals],
            [
              "Referral bonuses earned",
              formatCurrency(statistics.totalEarnings),
            ],
            ["Completion rate", `${statistics.conversionRate}%`],
          ].map(([label, value]) => (
            <div className="surface metric-card" key={label}>
              <dt>{label}</dt>
              <dd>{statuses.referrals === "loading" ? "…" : value}</dd>
            </div>
          ))}
        </dl>
        <Tabs
          tabs={[
            { id: "overview", label: "Invite & share" },
            { id: "referrals", label: "My referrals" },
            { id: "commissions", label: "Commission history" },
          ]}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
        {activeTab === "overview" && (
          <div style={{ marginTop: 24 }}>
            <div className="referral-share">
              <section className="surface">
                <span className="eyebrow">Your invitation</span>
                <h2>Good things are worth sharing.</h2>
                <p>
                  Invite a friend using your personal link. Rewards depend on
                  the program requirements below.
                </p>
                <div className="referral-url" aria-label="Your referral link">
                  {referralLink ||
                    (errors.code
                      ? "Your link could not be loaded."
                      : "Loading your personal link…")}
                </div>
                {errors.code && (
                  <button
                    className="action-secondary"
                    onClick={() => dispatch(fetchReferralCode())}
                  >
                    Retry link
                  </button>
                )}
                <div className="button-row">
                  <button
                    className="action-primary"
                    disabled={!referralLink}
                    onClick={() => copy(referralLink, "Referral link")}
                  >
                    <FaCopy /> Copy link
                  </button>
                  <button
                    className="action-secondary"
                    disabled={!referralLink}
                    onClick={share}
                  >
                    <FaShareAlt /> Share invitation
                  </button>
                  <a
                    aria-disabled={!referralLink}
                    className="action-secondary"
                    href={
                      referralLink
                        ? `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${referralLink}`)}`
                        : undefined
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FaWhatsapp /> WhatsApp
                  </a>
                </div>
                <p className="field-hint">
                  Your referral code: <strong>{referralCode || "—"}</strong>
                  {referralCode && (
                    <button
                      className="text-link"
                      onClick={() => copy(referralCode, "Referral code")}
                      style={{ marginLeft: 12 }}
                    >
                      Copy code
                    </button>
                  )}
                </p>
                <label style={{ marginTop: 24 }}>
                  Personalize your share message
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={shareText}
                    onChange={(event) => setShareText(event.target.value)}
                  />
                </label>
              </section>
              <section className="surface">
                <span className="eyebrow">A personal introduction</span>
                <h2>Invite by email.</h2>
                <p>
                  Send your friend an invitation containing your referral link.
                </p>
                <form onSubmit={invite} style={{ marginTop: 24 }}>
                  <label>
                    Friend’s email address
                    <input
                      required
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="friend@example.com"
                    />
                  </label>
                  <button
                    type="submit"
                    className="action-primary"
                    disabled={
                      statuses.invitation === "loading" || !referralLink
                    }
                    style={{ marginTop: 16 }}
                  >
                    <FaEnvelope />{" "}
                    {statuses.invitation === "loading"
                      ? "Sending…"
                      : "Send invitation"}
                  </button>
                </form>
                <p className="field-hint">
                  Only invite people who are happy to hear from you. Your
                  personalized share message is used for sharing; email uses the
                  FFB invitation template.
                </p>
              </section>
            </div>
            <section className="surface">
              <span className="eyebrow">How it works</span>
              <h2>Clear steps. Clear expectations.</h2>
              {program ? (
                <>
                  <div className="journey-grid" style={{ marginTop: 20 }}>
                    {program.steps?.map((step) => (
                      <div key={step.step}>
                        <span className="eyebrow">0{step.step}</span>
                        <h3 style={{ margin: "12px 0" }}>{step.title}</h3>
                        <p className="field-hint">{step.description}</p>
                      </div>
                    ))}
                  </div>
                  <div className="section-heading">
                    <h2>Program requirements</h2>
                  </div>
                  <ul className="field-hint">
                    {program.details?.requirements?.map((term) => (
                      <li key={term}>{term}</li>
                    ))}
                  </ul>
                  <p className="field-hint">
                    Published base bonuses:{" "}
                    {formatCurrency(program.details?.referrerBonus)} for the
                    referrer and {formatCurrency(program.details?.refereeBonus)}{" "}
                    for the friend, once all requirements are met.
                  </p>
                  <details style={{ marginTop: 20 }}>
                    <summary
                      className="text-link"
                      style={{ cursor: "pointer", minHeight: 44 }}
                    >
                      Read program terms
                    </summary>
                    <ul className="field-hint">
                      {program.details?.terms?.map((term) => (
                        <li key={term}>{term}</li>
                      ))}
                    </ul>
                  </details>
                </>
              ) : (
                <p className="field-hint">
                  {errors.program || "Loading current program details…"}
                  {errors.program && (
                    <button
                      className="action-secondary"
                      onClick={() => dispatch(fetchReferralProgram())}
                    >
                      Retry details
                    </button>
                  )}
                </p>
              )}
            </section>
          </div>
        )}
        {activeTab === "referrals" && (
          <section className="surface" style={{ marginTop: 24 }}>
            <div className="section-heading">
              <div>
                <span className="eyebrow">Your network</span>
                <h2>Follow every introduction.</h2>
              </div>
            </div>
            <div className="filter-row">
              <label>
                Search this page
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name or email"
                />
              </label>
              <label>
                Referral status
                <select
                  value={filter}
                  onChange={(event) => {
                    setFilter(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="expired">Expired</option>
                </select>
              </label>
            </div>
            <div className="referral-list">
              {statuses.referrals === "loading" ? (
                <p className="empty-state" role="status">
                  Loading referrals…
                </p>
              ) : visible.length === 0 ? (
                <div className="empty-state">
                  {search || filter
                    ? "No referrals match this view. Try clearing your filters."
                    : "Your network starts with one introduction."}
                  <div
                    className="button-row"
                    style={{ justifyContent: "center" }}
                  >
                    <button
                      className="action-secondary"
                      onClick={() => {
                        setSearch("");
                        setFilter("");
                        setPage(1);
                        setActiveTab("overview");
                      }}
                    >
                      Share your link <FaArrowRight />
                    </button>
                  </div>
                </div>
              ) : (
                visible.map((item) => (
                  <article className="referral-person" key={item._id}>
                    <div>
                      <h3>
                        {[item.referee?.firstName, item.referee?.lastName]
                          .filter(Boolean)
                          .join(" ") || "Referral"}
                      </h3>
                      <p>{item.referee?.email || "Email unavailable"}</p>
                      <p>Joined {date(item.createdAt)}</p>
                    </div>
                    <div className="referral-meta">
                      <span>{item.status}</span>
                      <strong>
                        {item.status === "completed"
                          ? formatCurrency(item.rewards?.referrerBonus)
                          : "Not yet earned"}
                      </strong>
                    </div>
                  </article>
                ))
              )}
            </div>
            <div style={{ marginTop: 20 }}>
              <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
              />
            </div>
          </section>
        )}
        {activeTab === "commissions" && (
          <div style={{ marginTop: 24 }}>
            <CommissionsTab />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
