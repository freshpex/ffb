import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { FaArrowRight, FaCopy, FaDownload } from "react-icons/fa";
import { getSeason } from "../../utils/season";

const initialDraft = {
  subject: "A little planning. A brighter season.",
  body: "Make time for your financial goals this season.\n\nCompare our available investment plans, review their terms and choose a time horizon that works for you.\n\nAlready part of FFB? Share your personal referral link from your dashboard and follow your referral activity in one place.\n\nVisit your dashboard to get started.\n\nInvestment returns are not guaranteed. Please review each plan’s terms and risks.",
};

export default function AdminSeasonWorkspace() {
  const admin = useSelector((state) => state.adminAuth.admin);
  const storageKey = admin?._id || admin?.id;
  const [draft, setDraft] = useState(initialDraft);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setDraft(initialDraft);
    if (!storageKey) return;
    try {
      const saved = JSON.parse(
        localStorage.getItem(`ffb-season-draft:${storageKey}`),
      );
      if (
        saved &&
        typeof saved.subject === "string" &&
        typeof saved.body === "string"
      )
        setDraft(saved);
    } catch {
      /* Use the editable template. */
    }
  }, [storageKey]);
  const save = (event) => {
    event.preventDefault();
    if (!storageKey) {
      setMessage(
        "Your admin profile is still loading. Please try again shortly.",
      );
      return;
    }
    try {
      localStorage.setItem(
        `ffb-season-draft:${storageKey}`,
        JSON.stringify(draft),
      );
      setMessage("Draft saved on this device. Ready for your review.");
    } catch {
      setMessage(
        "Could not save the draft in this browser. You can still download it.",
      );
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`);
      setMessage(
        "Campaign copy copied. Review your recipients in Email before sending.",
      );
    } catch {
      setMessage(
        "Clipboard unavailable. Select the preview text or download the draft.",
      );
    }
  };
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([`${draft.subject}\n\n${draft.body}`], {
        type: "text/plain;charset=utf-8",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "ffb-season-campaign-draft.txt";
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("Campaign draft downloaded.");
  };
  return (
    <div className="workspace-page" style={{ padding: 0 }}>
      <header className="page-heading">
        <span className="eyebrow">Seasonal operations</span>
        <h1>Prepare a better season.</h1>
        <p>
          Keep the customer journey moving and prepare thoughtful campaign
          messages.
        </p>
      </header>
      <section className="surface">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Operational shortcuts</span>
            <h2>Start with the people who need you.</h2>
            <p>
              Review account readiness, support requests and audience
              performance.
            </p>
          </div>
        </div>
        <div className="admin-work-links">
          {[
            ["/admin/kyc", "Review verification queue"],
            ["/admin/support", "Help customers get unstuck"],
            ["/admin/users", "Review your customers"],
            ["/admin/analytics/users", "Explore user growth"],
            ["/admin/analytics/financial", "Review financial performance"],
            ["/admin/education", "Prepare learning content"],
          ].map(([to, title]) => (
            <Link key={to} to={to}>
              {title}
              <FaArrowRight aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
      <div className="campaign-layout">
        <section className="surface">
          <span className="eyebrow">{getSeason().label} · Campaign draft</span>
          <h2>A message worth sharing.</h2>
          <p>
            Prepare and save a draft here, then review recipients in the Email
            center. Drafts stay on this device.
          </p>
          <form className="campaign-form" onSubmit={save}>
            <label>
              Subject
              <input
                required
                maxLength={160}
                value={draft.subject}
                onChange={(event) =>
                  setDraft({ ...draft, subject: event.target.value })
                }
              />
            </label>
            <label>
              Message
              <textarea
                required
                maxLength={10000}
                rows={12}
                value={draft.body}
                onChange={(event) =>
                  setDraft({ ...draft, body: event.target.value })
                }
              />
            </label>
            <div className="button-row">
              <button type="submit" className="action-primary">
                Save draft
              </button>
              <button
                type="button"
                className="action-secondary"
                onClick={() => {
                  setDraft(initialDraft);
                  setMessage("Template restored. Save to keep this version.");
                }}
              >
                Restore template
              </button>
            </div>
          </form>
        </section>
        <section className="surface">
          <span className="eyebrow">Preview</span>
          <h2>{draft.subject || "Your campaign subject"}</h2>
          <p className="draft-preview">
            {draft.body || "Your campaign message will appear here."}
          </p>
          <div className="button-row">
            <button className="action-secondary" onClick={copy}>
              <FaCopy /> Copy message
            </button>
            <button className="action-secondary" onClick={download}>
              <FaDownload /> Download
            </button>
            <Link to="/admin/emails" className="action-primary">
              Open Email center <FaArrowRight />
            </Link>
          </div>
          <p className="field-hint">
            Check your offer terms, audience and contact preferences before
            sending. This workspace does not send messages or change plan rates.
          </p>
        </section>
      </div>
      {message && (
        <p role="status" className="status-message" style={{ marginTop: 20 }}>
          {message}
        </p>
      )}
    </div>
  );
}
