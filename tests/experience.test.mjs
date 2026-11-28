import test from "node:test";
import assert from "node:assert/strict";
import { getSeason, getPlanEstimate } from "../src/utils/season.js";
import { calculateExpectedReturn } from "../src/utils/investmentReturns.js";
import {
  normalizePagination,
  normalizeReferralStats,
  csvCell,
  commissionCsv,
} from "../src/utils/referralPresentation.js";

test("comparison respects plan limits and availability", () => {
  const plan = { minAmount: 100, maxAmount: 500, duration: 30 };
  for (const amount of ["", -1, 0, 99, 501, Infinity, "invalid"])
    assert.equal(getPlanEstimate(amount, plan).valid, false);
  for (const amount of [100, 250, 500])
    assert.equal(getPlanEstimate(amount, plan).valid, true);
  assert.equal(getPlanEstimate(200, { ...plan, isActive: false }).valid, false);
  assert.equal(getPlanEstimate(200, { ...plan, duration: 0 }).valid, false);
  assert.equal(
    getPlanEstimate(100000, { ...plan, maxAmount: null }).valid,
    true,
  );
});
test("calculator follows existing fixed-base and percentage return conventions", () => {
  assert.equal(
    calculateExpectedReturn(200, { baseAmount: 100, roiAmount: 15 }),
    30,
  );
  assert.equal(calculateExpectedReturn(200, { returnRate: 12 }), 24);
  assert.equal(calculateExpectedReturn(200, { roi: 10 }), 20);
});
test("estimated maturity crosses the year correctly", () => {
  const now = new Date(2026, 11, 20, 12);
  const { maturity } = getPlanEstimate(
    100,
    { minAmount: 100, duration: 30 },
    now,
  );
  assert.equal(maturity.getFullYear(), 2027);
  assert.equal(maturity.getMonth(), 0);
  assert.equal(maturity.getDate(), 19);
  assert.equal(now.getMonth(), 11);
});
test("seasonal copy expires into evergreen copy", () => {
  assert.equal(getSeason(new Date(2026, 10, 1)).festive, true);
  assert.equal(getSeason(new Date(2027, 0, 1)).festive, true);
  assert.equal(getSeason(new Date(2027, 3, 1)).festive, false);
});
test("normalizes both backend pagination contracts including empty lists", () => {
  assert.deepEqual(
    normalizePagination({ page: 2, pages: 3, total: 24, limit: 10 }),
    { currentPage: 2, totalPages: 3, totalItems: 24, itemsPerPage: 10 },
  );
  assert.deepEqual(
    normalizePagination({
      currentPage: 2,
      totalPages: 3,
      totalItems: 24,
      itemsPerPage: 10,
    }),
    { currentPage: 2, totalPages: 3, totalItems: 24, itemsPerPage: 10 },
  );
  assert.equal(normalizePagination({ pages: 0 }).totalPages, 1);
});
test("completion statistics use backend completed referrals instead of missing fields", () => {
  const stats = normalizeReferralStats({
    totalReferrals: 8,
    completedReferrals: 3,
    totalEarnings: 150,
  });
  assert.equal(stats.activeReferrals, 3);
  assert.equal(stats.conversionRate, 38);
  assert.equal(normalizeReferralStats().conversionRate, 0);
});
test("CSV quotes text and neutralizes spreadsheet formulas", () => {
  assert.equal(csvCell('=HYPERLINK("bad")'), '"\'=HYPERLINK(""bad"")"');
  assert.equal(csvCell("a,b"), '"a,b"');
  assert.equal(csvCell(" +danger"), '"\' +danger"');
  const csv = commissionCsv([
    {
      amount: 50,
      status: "completed",
      metadata: { refereeEmail: "friend@example.com" },
    },
  ]);
  assert.match(csv, /friend@example.com/);
  assert.match(csv, /"50"/);
  assert.equal(csv.split("\r\n").length, 2);
});
