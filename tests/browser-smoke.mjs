// Isolated UI checks. Every API response is a fixture; no live service receives requests.
// Set FFB_PLAYWRIGHT_MODULE to an installed Playwright module if it is not a dev dependency.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const modulePath = process.env.FFB_PLAYWRIGHT_MODULE;
const { chromium } = await import(
  modulePath ? pathToFileURL(modulePath).href : "playwright"
);
const base = process.env.FFB_PREVIEW_URL || "http://127.0.0.1:5173";
const output = resolve(process.env.FFB_QA_OUTPUT || "test-results");
await mkdir(output, { recursive: true });
const profile = {
  _id: "qa-user",
  uid: "qa-uid",
  firstName: "Alex",
  lastName: "Taylor",
  email: "alex@example.com",
  status: "active",
  kycVerified: true,
  balance: 2000,
  accountNumber: "FFB000123",
};
const admin = {
  _id: "qa-admin",
  firstName: "Admin",
  email: "admin@example.com",
  role: "admin",
};
const plans = [
  {
    id: "starter",
    name: "Starter",
    minAmount: 100,
    maxAmount: 1000,
    duration: 30,
    roi: 10,
    riskLevel: "medium",
    isActive: true,
    description: "A 30-day investment plan.",
    features: ["30-day term"],
  },
  {
    id: "growth",
    name: "Growth",
    minAmount: 500,
    maxAmount: 5000,
    duration: 90,
    roi: 15,
    baseAmount: 500,
    roiAmount: 75,
    riskLevel: "high",
    isActive: true,
    description: "A 90-day investment plan.",
    features: ["90-day term"],
  },
  {
    id: "paused",
    name: "Paused",
    minAmount: 100,
    duration: 30,
    roi: 10,
    isActive: false,
    description: "Temporarily unavailable.",
  },
];
const program = {
  details: {
    referrerBonus: 50,
    refereeBonus: 25,
    requirements: ["Complete verification", "Meet program requirements"],
    terms: ["No self-referrals"],
  },
  steps: [
    { step: 1, title: "Get your link", description: "Copy your unique link." },
    {
      step: 2,
      title: "Invite a friend",
      description: "Share your invitation.",
    },
  ],
};
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.FFB_CHROMIUM_EXECUTABLE,
});
const results = [];
try {
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    await context.addInitScript(
      ({ profile }) => {
        localStorage.setItem("ffb_auth_token", "isolated-qa-user-token");
        localStorage.setItem("ffb_admin_token", "isolated-qa-admin-token");
        localStorage.setItem("ffb_current_user", JSON.stringify(profile));
      },
      { profile },
    );
    const calls = [];
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === base && !url.pathname.startsWith("/api/"))
        return route.continue();
      const path = url.pathname.replace(/^\/api/, "");
      if (!url.pathname.startsWith("/api/"))
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "{}",
        });
      calls.push({ path, query: url.search, method: route.request().method() });
      let data = {};
      let body;
      if (path === "/users/profile") data = profile;
      else if (path === "/admin/verify-token") body = { admin };
      else if (path === "/investments/plans") data = plans;
      else if (path === "/investments/user") data = { active: [], history: [] };
      else if (path === "/investments/user/statistics")
        data = {
          totalInvested: 250,
          totalReturns: 25,
          activeInvestments: 1,
          completedInvestments: 0,
        };
      else if (path === "/dashboard")
        data = {
          accountSummary: {
            availableBalance: 2000,
            totalInvestments: 250,
            totalAssets: 2250,
          },
          recentTransactions: [],
          investmentSummary: {},
          accountActivity: {},
          accountBalanceHistory: { data: [] },
          priceAlerts: [],
          latestNews: [],
        };
      else if (path === "/dashboard/account-summary")
        data = {
          availableBalance: 2000,
          totalInvestments: 250,
          totalAssets: 2250,
        };
      else if (path === "/investments" && route.request().method() === "POST")
        return route.fulfill({
          status: 400,
          contentType: "application/json",
          headers: { "access-control-allow-origin": "*" },
          body: JSON.stringify({
            message: "Fixture investment rejected. Please retry.",
          }),
        });
      else if (path === "/referrals/code")
        data = {
          referralCode: "ALEX123",
          referralLink: "https://ffbroker.cam/signup?ref=ALEX123",
        };
      else if (path === "/referrals/program") data = program;
      else if (path === "/referrals")
        data = {
          referrals: [
            {
              _id: "ref-1",
              referee: { firstName: "Jamie", email: "jamie@example.com" },
              createdAt: "2026-10-15",
              status: "completed",
              rewards: { referrerBonus: 50 },
            },
          ],
          stats: {
            totalReferrals: 12,
            completedReferrals: 3,
            totalEarnings: 150,
          },
          pagination: {
            total: 12,
            page: Number(url.searchParams.get("page") || 1),
            limit: 10,
            pages: 2,
          },
        };
      else if (path === "/referrals/commissions")
        data = {
          commissions: [
            {
              _id: "commission-1",
              amount: 50,
              status: "completed",
              createdAt: "2026-10-15",
              metadata: {
                refereeEmail: "jamie@example.com",
                commissionType: "signup_bonus",
              },
            },
          ],
          pagination: {
            currentPage: Number(url.searchParams.get("page") || 1),
            totalPages: 2,
            totalItems: 12,
            itemsPerPage: 10,
          },
        };
      else if (path === "/notifications") data = [];
      else if (path === "/admin/notifications")
        data = { notifications: [], unreadCount: 0 };
      else if (path === "/admin/users")
        data = {
          users: [profile],
          pagination: { total: 1, pages: 1, page: 1 },
        };
      else if (path === "/admin/transactions")
        data = { transactions: [], pagination: { total: 0 } };
      else if (path === "/admin/kyc")
        data = { kycRequests: [], pagination: { total: 0 } };
      else if (path === "/support")
        data = { supportTickets: [], pagination: { total: 0 } };
      else if (path.includes("portfolio"))
        data = { positions: [], balances: { USDT: 2000 } };
      else if (
        path.includes("price-alerts") ||
        path.includes("market-news") ||
        path.includes("recent-transactions")
      )
        data = [];
      else if (path.includes("market-pulse"))
        data = {
          indices: [],
          trendingAssets: [],
          marketMovers: { gainers: [], losers: [] },
          marketSentiment: { marketBreadth: {} },
        };
      body ??= { success: true, data };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-headers": "*",
        },
        body: JSON.stringify(body),
      });
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const visit = async (path, heading) => {
      console.log(`Checking ${width}px ${path}`);
      await page.goto(`${base}${path}`);
      try {
        await page
          .getByRole("heading", { name: heading, exact: true })
          .waitFor();
      } catch (error) {
        await page.screenshot({
          path: resolve(output, `failure-${width}.png`),
        });
        console.log({
          errors,
          headings: await page.locator("h1,h2").allTextContents(),
        });
        throw error;
      }
      const overflow = await page.evaluate(() => {
        const main = document.querySelector(
          "#dashboard-content, #admin-content",
        );
        return (
          document.documentElement.scrollWidth > innerWidth + 1 ||
          (!!main && main.scrollWidth > main.clientWidth + 1)
        );
      });
      if (overflow) {
        console.log(
          await page.evaluate(() =>
            [...document.querySelectorAll("body *")]
              .filter((el) => {
                const r = el.getBoundingClientRect();
                return (
                  r.width > 0 &&
                  r.right > innerWidth + 2 &&
                  getComputedStyle(el).position !== "fixed"
                );
              })
              .slice(0, 20)
              .map((el) => ({
                tag: el.tagName,
                class: el.className,
                text: el.textContent.slice(0, 50),
                right: el.getBoundingClientRect().right,
              })),
          ),
        );
        await page.screenshot({
          path: resolve(output, `overflow-${width}.png`),
          fullPage: false,
        });
      }
      assert.equal(overflow, false, `${path} overflow at ${width}`);
    };
    await visit("/", /Your next chapter/);
    await page.screenshot({
      path: resolve(output, `landing-${width}.png`),
      fullPage: false,
    });
    await visit("/login/dashboardpage", "Welcome to your dashboard.");
    await page
      .getByRole("heading", { name: "Account Summary", exact: true })
      .waitFor();
    await page.screenshot({
      path: resolve(output, `dashboard-${width}.png`),
      fullPage: false,
    });
    await visit("/login/season", "A little planning. A brighter season.");
    await page.getByLabel("My investment goal (USD)").fill("1000");
    await page.getByRole("button", { name: "Save goal", exact: true }).click();
    await page
      .getByText("Goal saved on this device.", { exact: true })
      .waitFor();
    await page.getByText("25% of your goal", { exact: true }).waitFor();
    await page.reload();
    await page.getByText("25% of your goal", { exact: true }).waitFor();
    await page
      .getByRole("button", { name: "Notifications", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Notifications", exact: true })
      .waitFor();
    await page.keyboard.press("Escape");
    await page
      .getByRole("dialog", { name: "Notifications", exact: true })
      .waitFor({ state: "hidden" });
    if (width < 1024) {
      await page.getByRole("button", { name: "More", exact: true }).click();
      await page.getByRole("dialog", { name: "Account navigation" }).waitFor();
      await page.keyboard.press("Escape");
      await page
        .getByRole("dialog", { name: "Account navigation" })
        .waitFor({ state: "hidden" });
    }
    await page.screenshot({
      path: resolve(output, `goals-${width}.png`),
      fullPage: false,
    });
    await visit("/login/investmentplans", "Investment Plans");
    await page.getByLabel("Amount to compare (USD)").fill("500");
    await page
      .getByRole("button", { name: "Review Starter", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Invest in Starter", exact: true })
      .waitFor();
    assert.equal(
      await page.getByLabel("Investment Amount", { exact: true }).inputValue(),
      "500",
    );
    await page
      .getByRole("button", { name: "Confirm Investment", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "Fixture investment rejected" })
      .waitFor();
    assert.equal(await page.getByRole("dialog").count(), 1);
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.screenshot({
      path: resolve(output, `investments-${width}.png`),
      fullPage: false,
    });
    await visit("/login/referral", "Share the opportunity.");
    await page
      .getByLabel("Your referral link")
      .filter({ hasText: "ALEX123" })
      .waitFor();
    await page
      .getByRole("button", { name: "My referrals", exact: true })
      .click();
    await page.getByRole("button", { name: "Next page", exact: true }).click();
    await page.getByRole("button", { name: "Page 2", exact: true }).waitFor();
    await page
      .getByRole("button", { name: "Commission history", exact: true })
      .click();
    await page.getByText("jamie@example.com", { exact: true }).waitFor();
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Export this page", exact: true })
      .click();
    assert.match(
      (await downloadPromise).suggestedFilename(),
      /commissions-page-1.csv/,
    );
    await page
      .getByRole("button", { name: "Invite & share", exact: true })
      .click();
    await page.screenshot({
      path: resolve(output, `referrals-${width}.png`),
      fullPage: false,
    });
    await visit("/admin/season", "Prepare a better season.");
    await page
      .getByLabel("Subject", { exact: true })
      .fill("A thoughtful festive season");
    await page.getByRole("button", { name: "Save draft", exact: true }).click();
    await page
      .getByText("Draft saved on this device. Ready for your review.", {
        exact: true,
      })
      .waitFor();
    await page.reload();
    assert.equal(
      await page.getByLabel("Subject", { exact: true }).inputValue(),
      "A thoughtful festive season",
    );
    await page.screenshot({
      path: resolve(output, `admin-season-${width}.png`),
      fullPage: false,
    });
    await visit("/admin/dashboard", "Admin Dashboard");
    await page
      .getByRole("button", { name: "Refresh overview", exact: true })
      .waitFor();
    await page.screenshot({
      path: resolve(output, `admin-dashboard-${width}.png`),
      fullPage: false,
    });
    assert.equal(
      calls.some((call) => /deposit|withdraw/i.test(call.path)),
      false,
      "UI checks never call deposit or withdrawal endpoints",
    );
    assert(
      calls.some(
        (call) => call.path === "/referrals" && call.query.includes("page=2"),
      ),
      "Referral pagination reaches API",
    );
    assert.deepEqual(errors, [], `Browser runtime errors at ${width}`);
    results.push({
      width,
      routes: 7,
      checks:
        "no overflow, goals persist, calculator amount retained, rejection visible, referrals paginate, CSV downloads, admin draft persists",
      runtimeErrors: errors.length,
    });
    await context.close();
  }
  console.log(JSON.stringify({ results, screenshots: output }, null, 2));
} finally {
  await browser.close();
}
