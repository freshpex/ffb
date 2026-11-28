export function getSeason(date = new Date()) {
  const festive = date.getMonth() >= 9 || date.getMonth() === 0;
  return {
    festive,
    label: festive ? "The festive edit" : "Your next chapter",
    title: festive
      ? "A little planning. A brighter season."
      : "Make room for your next goal.",
    description:
      "Bring your goals, investments and referrals together. Make your next move with a clearer picture.",
  };
}

export function getPlanEstimate(amount, plan, now = new Date()) {
  const value = Number(amount);
  const minimum = Number(plan?.minAmount);
  const maximum = Number(plan?.maxAmount);
  const days = Number(plan?.duration);
  const valid =
    !!plan &&
    plan.isActive !== false &&
    Number.isFinite(value) &&
    value > 0 &&
    value >= minimum &&
    (!maximum || value <= maximum) &&
    Number.isFinite(days) &&
    days > 0;
  const maturity = new Date(now);
  maturity.setDate(maturity.getDate() + (Number.isFinite(days) ? days : 0));
  return { valid, maturity, minimum, maximum, days };
}
