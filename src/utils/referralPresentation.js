export const normalizePagination = (value = {}) => ({
  currentPage: Math.max(1, Number(value.currentPage ?? value.page) || 1),
  totalPages: Math.max(1, Number(value.totalPages ?? value.pages) || 1),
  totalItems: Math.max(0, Number(value.totalItems ?? value.total) || 0),
  itemsPerPage: Math.max(1, Number(value.itemsPerPage ?? value.limit) || 10),
});

export const normalizeReferralStats = (stats = {}) => {
  const total = Number(stats.totalReferrals) || 0;
  const completed =
    Number(stats.completedReferrals ?? stats.activeReferrals) || 0;
  return {
    totalReferrals: total,
    activeReferrals: completed,
    pendingReferrals: Number(stats.pendingReferrals) || 0,
    totalEarnings: Number(stats.totalEarnings) || 0,
    conversionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
};

// Protect spreadsheet exports from interpreting user-controlled text as formulas.
export const csvCell = (value) => {
  const text = String(value ?? "");
  const safe = /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};

export const commissionCsv = (rows) =>
  [
    ["Date", "Referral", "Type", "Amount (USD)", "Status", "Reference"],
    ...rows.map((row) => [
      row.createdAt,
      row.metadata?.refereeEmail || row.metadata?.refereeId?.email || "",
      row.metadata?.commissionType || row.type,
      row.amount,
      row.status,
      row.reference || row._id,
    ]),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
