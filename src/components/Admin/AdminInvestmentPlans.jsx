import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FaArchive,
  FaCheck,
  FaCoins,
  FaEye,
  FaExclamationTriangle,
  FaFileAlt,
  FaPlus,
  FaSave,
  FaTimes,
} from "react-icons/fa";
import { adminService } from "../../services/apiService";
import { useToast } from "../../context/ToastContext";

const templates = [
  {
    name: "Steady income",
    description: "A shorter-duration plan with scheduled monthly payouts.",
    statement:
      "Illustrative estimate only; returns are not guaranteed. Your capital is at risk and you may lose some or all of your investment.",
    minimumInvestment: 100,
    maximumInvestment: 10000,
    annualInterestRate: 6,
    durationDays: 90,
    payoutFrequency: "monthly",
    riskLevel: "low",
    category: "fixed",
    earlyWithdrawalAllowed: false,
    earlyWithdrawalFee: 0,
    compounding: false,
    isPromoted: false,
    tags: ["Monthly payouts", "Short term"],
  },
  {
    name: "Growth portfolio",
    description: "A medium-term plan designed for investors seeking growth.",
    statement:
      "Returns are estimates, not guarantees. Investment value may rise or fall, and you may lose some or all of your capital.",
    minimumInvestment: 500,
    maximumInvestment: 50000,
    annualInterestRate: 12,
    durationDays: 180,
    payoutFrequency: "quarterly",
    riskLevel: "medium",
    category: "variable",
    earlyWithdrawalAllowed: true,
    earlyWithdrawalFee: 5,
    compounding: true,
    isPromoted: false,
    tags: ["Quarterly payouts", "Growth"],
  },
  {
    name: "Long-term opportunity",
    description: "A longer-term plan with returns settled at maturity.",
    statement:
      "Returns are not guaranteed. This higher-risk investment may result in partial or total loss of capital.",
    minimumInvestment: 1000,
    maximumInvestment: null,
    annualInterestRate: 18,
    durationDays: 365,
    payoutFrequency: "maturity",
    riskLevel: "high",
    category: "real_estate",
    earlyWithdrawalAllowed: false,
    earlyWithdrawalFee: 0,
    compounding: true,
    isPromoted: false,
    tags: ["Long term", "Maturity payout"],
  },
];

const blankPlan = {
  name: "",
  description: "",
  statement: "",
  minimumInvestment: "",
  maximumInvestment: "",
  annualInterestRate: "",
  durationDays: "",
  payoutFrequency: "maturity",
  riskLevel: "medium",
  category: "fixed",
  earlyWithdrawalAllowed: false,
  earlyWithdrawalFee: 0,
  compounding: false,
  isPromoted: false,
  tags: [],
  currency: "USD",
  kycRequired: true,
};

const formFromPlan = (plan) => ({
  ...blankPlan,
  ...plan,
  ...(plan.pendingChanges || {}),
  minimumInvestment:
    (plan.pendingChanges || plan).minimumInvestment ?? plan.minimumInvestment ?? "",
  maximumInvestment:
    (plan.pendingChanges || plan).maximumInvestment ?? plan.maximumInvestment ?? "",
  annualInterestRate:
    (plan.pendingChanges || plan).annualInterestRate ??
    plan.annualInterestRate ??
    "",
  durationDays:
    (plan.pendingChanges || plan).durationDays ?? plan.durationDays ?? "",
  tags: (plan.pendingChanges || plan).tags ?? plan.tags ?? [],
});

const money = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });

const statusLabel = (plan) =>
  plan.status === "draft"
    ? "Draft"
    : plan.status === "closed"
      ? "Closed"
      : Object.keys(plan.pendingChanges || {}).length
        ? "Review required"
        : "Published";

const Input = ({ label, name, value, onChange, type = "text", required, min, step }) => (
  <label className="block text-sm text-gray-300">
    <span className="mb-1.5 block font-medium">{label}</span>
    <input
      className="w-full rounded-xl border border-gray-700 bg-gray-900 px-3 py-2.5 text-gray-100 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
      name={name}
      value={value ?? ""}
      onChange={onChange}
      type={type}
      required={required}
      min={min}
      step={step}
    />
  </label>
);

const AdminInvestmentPlans = () => {
  const { showToast } = useToast();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingPlan, setEditingPlan] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [form, setForm] = useState(blankPlan);
  const [showReview, setShowReview] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await adminService.getInvestmentPlans();
      setPlans(response.data.data || []);
    } catch (requestError) {
      const message =
        requestError.response?.data?.message || "Could not load investment plans.";
      setError(message);
      showToast(message, { type: "error" });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    document.title = "Investment Plans | Admin";
    loadPlans();
  }, [loadPlans]);

  const openNewPlan = (template) => {
    setEditingPlan(null);
    setShowEditor(true);
    setShowReview(false);
    setForm({ ...blankPlan, ...(template || {}) });
  };

  const openEditPlan = (plan) => {
    setEditingPlan(plan);
    setShowEditor(true);
    setShowReview(false);
    setForm(formFromPlan(plan));
  };

  const setField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const normalizedForm = useMemo(
    () => ({
      ...form,
      minimumInvestment: Number(form.minimumInvestment),
      maximumInvestment:
        form.maximumInvestment === "" || form.maximumInvestment == null
          ? undefined
          : Number(form.maximumInvestment),
      annualInterestRate: Number(form.annualInterestRate),
      durationDays: Number(form.durationDays),
      earlyWithdrawalFee: Number(form.earlyWithdrawalFee || 0),
      tags:
        typeof form.tags === "string"
          ? form.tags.split(/\r?\n/).map((tag) => tag.trim()).filter(Boolean)
          : form.tags,
    }),
    [form],
  );

  const saveDraft = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingPlan) {
        await adminService.saveInvestmentPlanDraft(editingPlan._id, normalizedForm);
        showToast(
          editingPlan.status === "published"
            ? "Changes saved for review. The live plan is unchanged until publication."
            : "Draft updated.",
          { type: "success" },
        );
      } else {
        const response = await adminService.createInvestmentPlan(normalizedForm);
        setEditingPlan(response.data.data);
        showToast("Plan saved as a draft.", { type: "success" });
      }
      setShowReview(true);
      await loadPlans();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Could not save this plan.",
        { type: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

  const publishPlan = async (plan) => {
    const hasChanges = Object.keys(plan.pendingChanges || {}).length > 0;
    const activeCount = plan.activeInvestments || 0;
    const activePrincipal = Number(plan.activePrincipal || 0);
    const message = hasChanges
      ? `Publishing changed terms will immediately cancel ${activeCount} active investment(s). Their ${money(activePrincipal)} principal will not be refunded. Continue?`
      : `Publish “${plan.name}” for new investments?`;
    if (!window.confirm(message)) return;

    setSaving(true);
    try {
      const response = await adminService.publishInvestmentPlan(plan._id);
      const forfeited = Number(response.data.forfeitedPrincipal || 0);
      showToast(
        hasChanges
          ? `Plan updated. ${money(forfeited)} in active principal was forfeited and not refunded.`
          : "Investment plan published.",
        { type: "success", duration: 7000 },
      );
      setEditingPlan(null);
      setShowEditor(false);
      setShowReview(false);
      setForm(blankPlan);
      await loadPlans();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Could not publish this plan.",
        { type: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

  const closePlan = async (plan) => {
    const activeCount = plan.activeInvestments || 0;
    const activePrincipal = Number(plan.activePrincipal || 0);
    if (
      !window.confirm(
        `Closing “${plan.name}” will stop new investments and cancel ${activeCount} active investment(s). Their ${money(activePrincipal)} principal will not be refunded. This action cannot be undone. Continue?`,
      )
    ) {
      return;
    }

    setSaving(true);
    try {
      const response = await adminService.closeInvestmentPlan(plan._id);
      const forfeited = Number(response.data.forfeitedPrincipal || 0);
      showToast(
        `Plan closed. ${money(forfeited)} in active principal was forfeited and not refunded.`,
        { type: "success", duration: 7000 },
      );
      if (editingPlan?._id === plan._id) {
        setEditingPlan(null);
        setShowEditor(false);
        setShowReview(false);
      }
      await loadPlans();
    } catch (requestError) {
      showToast(
        requestError.response?.data?.message || "Could not close this plan.",
        { type: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

  const reviewPlan = editingPlan
    ? {
        ...editingPlan,
        ...normalizedForm,
        _id: editingPlan._id,
      }
    : normalizedForm;
  const termRate =
    (Number(reviewPlan.annualInterestRate || 0) *
      Number(reviewPlan.durationDays || 0)) /
    365;
  const expectedGain =
    (Number(reviewPlan.minimumInvestment || 0) * termRate) / 100;
  const pendingPlan = editingPlan
    ? plans.find((plan) => plan._id === editingPlan._id) || editingPlan
    : null;
  const canPublish =
    editingPlan &&
    (editingPlan.status === "draft" ||
      Object.keys(pendingPlan?.pendingChanges || {}).length > 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-gray-900 to-primary-950 p-6 shadow-xl md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary-400/20 bg-primary-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-200">
              <FaCoins /> Product studio
            </div>
            <h1 className="text-2xl font-bold text-white md:text-3xl">
              Investment plans
            </h1>
            <p className="mt-2 text-sm leading-6 text-gray-300 md:text-base">
              Configure terms, prepare a draft, review the customer-facing
              disclosure, then publish when it is ready.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openNewPlan()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-500 px-5 py-3 font-semibold text-white shadow-lg shadow-primary-950/30 transition hover:bg-primary-400"
          >
            <FaPlus /> Create plan
          </button>
        </div>
      </header>

      <section className="rounded-2xl border border-amber-500/30 bg-amber-950/30 p-4 text-sm text-amber-100">
        <div className="flex gap-3">
          <FaExclamationTriangle className="mt-0.5 shrink-0 text-amber-400" />
          <p>
            Publishing changed terms or closing a published plan cancels every
            active investment in that plan. The invested principal is forfeited
            and is not returned to the user balance. Changes remain drafts until
            you explicitly publish them.
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-white">Plan library</h2>
              <p className="mt-1 text-sm text-gray-400">
                Review live plans, drafts, and plans kept for customer history.
              </p>
            </div>
            <button
              type="button"
              onClick={loadPlans}
              className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-300 hover:bg-gray-800"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-gray-800 bg-gray-900/70 p-8 text-center text-gray-400">
              Loading plan library…
            </div>
          ) : plans.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-700 bg-gray-900/50 p-8 text-center">
              <FaFileAlt className="mx-auto text-3xl text-gray-600" />
              <h3 className="mt-3 font-semibold text-gray-200">
                No plans configured yet
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                Start from a blank plan or use a template to prefill the terms.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {plans.map((plan) => {
                const hasPendingChanges =
                  Object.keys(plan.pendingChanges || {}).length > 0;
                const returnRate =
                  (Number(plan.annualInterestRate || 0) *
                    Number(plan.durationDays || 0)) /
                  365;
                return (
                  <article
                    key={plan._id}
                    className="rounded-2xl border border-gray-800 bg-gray-900/80 p-4 shadow-lg md:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-white">
                            {plan.name}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              plan.status === "closed"
                                ? "bg-gray-700 text-gray-300"
                                : plan.status === "draft"
                                  ? "bg-blue-500/15 text-blue-200"
                                  : hasPendingChanges
                                    ? "bg-amber-500/15 text-amber-200"
                                    : "bg-emerald-500/15 text-emerald-200"
                            }`}
                          >
                            {statusLabel(plan)}
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-sm text-gray-400">
                          {plan.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400">
                          <span>
                            {money(plan.minimumInvestment)}
                            {plan.maximumInvestment
                              ? ` – ${money(plan.maximumInvestment)}`
                              : "+"}
                          </span>
                          <span>{plan.durationDays} days</span>
                          <span>{returnRate.toFixed(2)}% estimated term return</span>
                          <span>
                            {plan.activeInvestments || 0} active ·{" "}
                            {money(plan.activePrincipal)} principal
                          </span>
                        </div>
                        {hasPendingChanges && (
                          <p className="mt-3 text-xs text-amber-200">
                            Saved changes are not live yet. Review and publish
                            to apply them.
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        {plan.status !== "closed" && (
                          <button
                            type="button"
                            onClick={() => openEditPlan(plan)}
                            className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-200 hover:bg-gray-800"
                          >
                            Edit
                          </button>
                        )}
                        {plan.status === "draft" || hasPendingChanges ? (
                          <button
                            type="button"
                            onClick={() => {
                              openEditPlan(plan);
                              setShowReview(true);
                            }}
                            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-3 py-2 text-sm font-medium text-white hover:bg-primary-500"
                          >
                            <FaEye /> Review
                          </button>
                        ) : null}
                        {plan.status !== "closed" && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => closePlan(plan)}
                            title="Close plan and cancel active investments"
                            className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-200 hover:bg-red-950/50 disabled:opacity-50"
                          >
                            <FaArchive /> Close
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-gray-800 bg-gray-900/80 p-5">
            <h2 className="text-lg font-semibold text-white">Start with a template</h2>
            <p className="mt-1 text-sm text-gray-400">
              Templates only prefill a new draft; nothing is published automatically.
            </p>
            <div className="mt-4 grid gap-2">
              {templates.map((template) => (
                <button
                  type="button"
                  key={template.name}
                  onClick={() => openNewPlan(template)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-800 bg-gray-950/60 p-3 text-left transition hover:border-primary-500/60 hover:bg-primary-950/20"
                >
                  <span>
                    <span className="block text-sm font-semibold text-gray-100">
                      {template.name}
                    </span>
                    <span className="mt-1 block text-xs text-gray-400">
                      {template.durationDays} days · {template.riskLevel} risk ·{" "}
                      {template.annualInterestRate}% annual estimate
                    </span>
                  </span>
                  <FaPlus className="shrink-0 text-primary-300" />
                </button>
              ))}
            </div>
          </div>

          {editingPlan && showReview && (
            <div className="rounded-2xl border border-primary-500/30 bg-primary-950/20 p-5">
              <div className="flex items-center gap-2 text-primary-100">
                <FaEye />
                <h2 className="text-lg font-semibold">Review before publishing</h2>
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">Customer title</p>
                  <p className="mt-1 font-semibold text-white">{reviewPlan.name}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">Description</p>
                  <p className="mt-1 whitespace-pre-wrap text-gray-300">{reviewPlan.description}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-gray-950/70 p-3">
                    <p className="text-xs text-gray-500">Investment range</p>
                    <p className="mt-1 font-semibold text-white">
                      {money(reviewPlan.minimumInvestment)}
                      {reviewPlan.maximumInvestment
                        ? ` – ${money(reviewPlan.maximumInvestment)}`
                        : "+"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-gray-950/70 p-3">
                    <p className="text-xs text-gray-500">Expected return*</p>
                    <p className="mt-1 font-semibold text-white">
                      {termRate.toFixed(2)}% over {reviewPlan.durationDays} days
                    </p>
                  </div>
                  <div className="rounded-xl bg-gray-950/70 p-3">
                    <p className="text-xs text-gray-500">Minimum example</p>
                    <p className="mt-1 font-semibold text-white">
                      {money(expectedGain)} estimated gain
                    </p>
                  </div>
                  <div className="rounded-xl bg-gray-950/70 p-3">
                    <p className="text-xs text-gray-500">Risk & payout</p>
                    <p className="mt-1 font-semibold capitalize text-white">
                      {reviewPlan.riskLevel} · {reviewPlan.payoutFrequency}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                    Customer statement
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-amber-100">
                    {reviewPlan.statement}
                  </p>
                </div>
                <p className="text-xs leading-5 text-gray-400">
                  *Estimate uses simple interest: annual rate × duration ÷ 365.
                  Actual returns are subject to the statement and product terms.
                </p>
              </div>
              {canPublish && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => publishPlan(pendingPlan)}
                  className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <FaCheck /> {saving ? "Publishing…" : "Publish plan"}
                </button>
              )}
            </div>
          )}
        </aside>
      </section>

      {showEditor && !showReview && (
        <section
          id="investment-plan-editor"
          className="rounded-2xl border border-gray-800 bg-gray-900/90 p-5 shadow-xl md:p-7"
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {editingPlan
                  ? `Edit ${editingPlan.name}`
                  : form.name
                    ? `New draft: ${form.name}`
                    : "Create a plan"}
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                Enter the complete terms and customer disclosure. Save first,
                then review before publishing.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close plan editor"
              onClick={() => {
                setEditingPlan(null);
                setShowEditor(false);
                setShowReview(false);
                setForm(blankPlan);
              }}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white"
            >
              <FaTimes />
            </button>
          </div>

          <form onSubmit={saveDraft} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Input label="Plan name" name="name" value={form.name} onChange={setField} required />
              <label className="block text-sm text-gray-300">
                <span className="mb-1.5 block font-medium">Risk level</span>
                <select
                  name="riskLevel"
                  value={form.riskLevel}
                  onChange={setField}
                  className="w-full rounded-xl border border-gray-700 bg-gray-900 px-3 py-2.5 text-gray-100 focus:border-primary-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label className="block text-sm text-gray-300 md:col-span-2">
                <span className="mb-1.5 block font-medium">Plan description</span>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={setField}
                  required
                  rows={3}
                  className="w-full rounded-xl border border-gray-700 bg-gray-900 px-3 py-2.5 text-gray-100 focus:border-primary-500"
                />
              </label>
              <label className="block text-sm text-gray-300 md:col-span-2">
                <span className="mb-1.5 block font-medium">
                  Customer statement and risk disclosure
                </span>
                <textarea
                  name="statement"
                  value={form.statement}
                  onChange={setField}
                  required
                  rows={4}
                  placeholder="Explain the terms, risks, and whether returns are guaranteed."
                  className="w-full rounded-xl border border-gray-700 bg-gray-900 px-3 py-2.5 text-gray-100 focus:border-primary-500"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Minimum investment ($)"
                name="minimumInvestment"
                value={form.minimumInvestment}
                onChange={setField}
                type="number"
                min="0.01"
                step="0.01"
                required
              />
              <Input
                label="Maximum investment ($, optional)"
                name="maximumInvestment"
                value={form.maximumInvestment}
                onChange={setField}
                type="number"
                min="0.01"
                step="0.01"
              />
              <Input
                label="Annual interest estimate (%)"
                name="annualInterestRate"
                value={form.annualInterestRate}
                onChange={setField}
                type="number"
                min="0"
                step="0.01"
                required
              />
              <Input
                label="Duration (days)"
                name="durationDays"
                value={form.durationDays}
                onChange={setField}
                type="number"
                min="1"
                step="1"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block text-sm text-gray-300">
                <span className="mb-1.5 block font-medium">Payout schedule</span>
                <select
                  name="payoutFrequency"
                  value={form.payoutFrequency}
                  onChange={setField}
                  className="w-full rounded-xl border border-gray-700 bg-gray-900 px-3 py-2.5 text-gray-100 focus:border-primary-500"
                >
                  {["daily", "weekly", "monthly", "quarterly", "annually", "maturity"].map((item) => (
                    <option key={item} value={item}>
                      {item.charAt(0).toUpperCase() + item.slice(1)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm text-gray-300">
                <span className="mb-1.5 block font-medium">Category</span>
                <select
                  name="category"
                  value={form.category}
                  onChange={setField}
                  className="w-full rounded-xl border border-gray-700 bg-gray-900 px-3 py-2.5 text-gray-100 focus:border-primary-500"
                >
                  {["fixed", "variable", "crypto", "stocks", "bonds", "real_estate", "commodity", "mutual_fund"].map((item) => (
                    <option key={item} value={item}>
                      {item.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Early withdrawal fee (%)"
                name="earlyWithdrawalFee"
                value={form.earlyWithdrawalFee}
                onChange={setField}
                type="number"
                min="0"
                max="100"
                step="0.1"
              />
              <label className="block text-sm text-gray-300">
                <span className="mb-1.5 block font-medium">Plan features (one per line)</span>
                <textarea
                  name="tags"
                  value={Array.isArray(form.tags) ? form.tags.join("\n") : form.tags}
                  onChange={setField}
                  rows={2}
                  className="w-full rounded-xl border border-gray-700 bg-gray-900 px-3 py-2.5 text-gray-100 focus:border-primary-500"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-3 border-t border-gray-800 pt-4">
              {[
                ["earlyWithdrawalAllowed", "Allow early withdrawal"],
                ["compounding", "Compound returns"],
                ["isPromoted", "Feature this plan"],
                ["kycRequired", "Require verified KYC"],
              ].map(([name, label]) => (
                <label key={name} className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    name={name}
                    checked={Boolean(form[name])}
                    onChange={setField}
                    className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-primary-500 focus:ring-primary-500"
                  />
                  {label}
                </label>
              ))}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-gray-800 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingPlan(null);
                  setShowEditor(false);
                  setShowReview(false);
                  setForm(blankPlan);
                }}
                className="rounded-xl border border-gray-700 px-5 py-3 text-sm font-semibold text-gray-300 hover:bg-gray-800"
              >
                Discard editor
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-500 disabled:opacity-50"
              >
                <FaSave /> {saving ? "Saving…" : "Save draft for review"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
};

export default AdminInvestmentPlans;
