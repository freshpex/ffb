import { useState } from "react";
import { FaCalculator, FaArrowRight } from "react-icons/fa";
import {
  calculateExpectedReturn,
  formatCurrency,
} from "../../../utils/investmentReturns";
import { getPlanEstimate } from "../../../utils/season";

export default function InvestmentPlanner({ plans, onChoose }) {
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("all");
  const available = plans.filter((plan) => plan.isActive !== false);
  const matching = available.filter(
    (plan) => duration === "all" || Number(plan.duration) <= Number(duration),
  );
  return (
    <section className="surface planner" aria-labelledby="planner-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            <FaCalculator aria-hidden="true" /> Plan before you invest
          </span>
          <h2 id="planner-title">One amount. A clearer comparison.</h2>
          <p>
            Compare the published terms and estimated maturity of available
            plans.
          </p>
        </div>
      </div>
      <div className="planner-controls">
        <label>
          Amount to compare (USD)
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={amount}
            placeholder="Enter an amount"
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <label>
          Investment horizon
          <select
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          >
            <option value="all">Any duration</option>
            <option value="30">Up to 30 days</option>
            <option value="90">Up to 90 days</option>
            <option value="365">Up to one year</option>
          </select>
        </label>
      </div>
      {Number(amount) > 0 ? (
        <div className="comparison-grid">
          {matching.map((plan) => {
            const estimate = getPlanEstimate(amount, plan);
            const profit = calculateExpectedReturn(amount, plan);
            return (
              <article className="comparison-card" key={plan.id || plan._id}>
                <div className="comparison-heading">
                  <h3>{plan.name}</h3>
                  <span>{plan.duration} days</span>
                </div>
                <dl>
                  <div>
                    <dt>Estimated return</dt>
                    <dd>{estimate.valid ? formatCurrency(profit) : "—"}</dd>
                  </div>
                  <div>
                    <dt>Capital + estimated return</dt>
                    <dd>
                      {estimate.valid
                        ? formatCurrency(Number(amount) + profit)
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Estimated maturity</dt>
                    <dd>
                      {estimate.valid
                        ? estimate.maturity.toLocaleDateString(undefined, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt>Risk level</dt>
                    <dd>{plan.riskLevel || "Not specified"}</dd>
                  </div>
                </dl>
                {estimate.valid ? (
                  <button
                    className="action-secondary"
                    onClick={() => onChoose(plan, amount)}
                  >
                    Review {plan.name} <FaArrowRight aria-hidden="true" />
                  </button>
                ) : (
                  <p className="field-hint">
                    Amount must be {formatCurrency(estimate.minimum)}
                    {estimate.maximum
                      ? `–${formatCurrency(estimate.maximum)}`
                      : " or more"}
                    .
                  </p>
                )}
              </article>
            );
          })}
          {matching.length === 0 && (
            <p className="empty-state">
              No available plans match this horizon. Try a longer duration.
            </p>
          )}
        </div>
      ) : (
        <div className="planner-placeholder">
          Enter your amount to compare returns, plan limits and maturity dates
          side by side.
        </div>
      )}
      <p className="field-hint">
        Estimates use current plan terms, without compounding. Returns are not
        guaranteed; review the plan details and risks before investing.
      </p>
    </section>
  );
}
