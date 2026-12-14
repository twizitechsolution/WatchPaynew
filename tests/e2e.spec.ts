import { test, expect } from "@playwright/test";

test.describe("WatchPay E2E Verification", () => {
  test("unauthenticated /user redirects to /login", async ({ page }) => {
    await page.goto("/user");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByAltText("1XPay", { exact: true })).toBeVisible();
  });

  test("invalid login shows error message", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[name="mobile"]', "9008110631");
    await page.fill('input[name="password"]', "wrongpass");
    await page.click("#loginSubmit");
    await expect(page.getByText(/Invalid mobile number or password/i)).toBeVisible();
  });

  test("full authenticated user journey: login, dashboard, accounts, add-account, withdraw, support, profile, logout", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`${msg.text()} @ ${msg.location()?.url}`);
    });
    page.on("response", (res) => {
      if (res.status() === 404) consoleErrors.unshift(`404: ${res.url()}`);
    });

    // 1. Login
    await page.goto("/login");
    await page.fill('input[name="mobile"]', "9008110631");
    await page.fill('input[name="password"]', "12345678");
    await page.click("#loginSubmit");
    await expect(page).toHaveURL(/\/user$/);

    // 2. Dismiss 3-slide Information Poster modal
    await expect(page.locator("#wpHomePosterOverlay")).toBeVisible();
    await page.getByRole("button", { name: "Confirm & Next" }).click();
    await page.getByRole("button", { name: "Confirm & Next" }).click();
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.locator("#wpHomePosterOverlay")).toBeHidden();

    // 3. Dashboard checks & Run/Stop toggle
    await expect(page.getByText("My Linked Bank Cards")).toBeVisible();
    await expect(page.getByText(/₹[\d,]+\.\d{2}/).first()).toBeVisible();
    const runBtn = page.getByRole("button", { name: "Run Account" });
    const stopBtn = page.getByRole("button", { name: "Stop Account" });
    if (await runBtn.isDisabled()) {
      await stopBtn.click();
      await expect(page.getByText("STOPPED", { exact: true })).toBeVisible();
    }
    await runBtn.click();
    await expect(page.getByText("RUNNING", { exact: true })).toBeVisible();
    await stopBtn.click();
    await expect(page.getByText("STOPPED", { exact: true })).toBeVisible();

    // 4. My Accounts via Bottom Nav & Account Info Modal
    await page.getByRole("link", { name: "Accounts" }).click();
    await expect(page).toHaveURL(/\/user\/accounts/);
    await expect(page.getByText("Sbi Bank")).toBeVisible();
    await page.getByRole("button", { name: "Account Info" }).first().click();
    await expect(page.getByText("Account Details")).toBeVisible();
    await page.getByRole("button", { name: "Close modal" }).click();

    // 5. Add Account Wizard (UPI)
    await page.goto("/user/add-account");
    await page.getByRole("button", { name: /UPI ID/i }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: /Select UPI App/i }).click();
    await page.getByRole("button", { name: "PhonePe" }).click();
    await page.fill('input[placeholder="Enter banking name"]', "Abhinav Meena");
    await page.fill('input[placeholder="e.g. name@upi"]', "testdemo@ybl");
    await page.fill('input[placeholder="10-digit mobile number"]', "9008110631");
    await page.fill('input[placeholder="4-6 digit PIN"]', "1234");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Submit Account" }).click();
    await expect(page.getByText("Account Added Successfully!")).toBeVisible();

    // 6. Withdraw page validation
    await page.goto("/user/withdraw");
    await expect(page.getByText("Commission Wallet Balance")).toBeVisible();
    await page.getByRole("button", { name: /Choose account/i }).click();
    await page.getByRole("button", { name: /Sbi Bank/i }).click();
    await page.fill('input[name="amount"]', "250");
    await page.getByRole("button", { name: "Request Withdrawal" }).click();
    await expect(page.getByText("₹250.00").first()).toBeVisible();

    // 7. Referral, Transactions, Debit History, Notifications
    await page.goto("/user/referral");
    await expect(page.getByText("KDQWP", { exact: true })).toBeVisible();
    await page.goto("/user/transactions");
    await expect(page.getByText("Transactions").first()).toBeVisible();
    await page.goto("/user/debit-history");
    await expect(page.getByText("Debit History").first()).toBeVisible();
    await page.goto("/user/notifications");
    await expect(page.getByText("Device Push Alerts")).toBeVisible();

    // 8. Support Ticket Creation
    await page.goto("/user/online-support");
    await page.getByRole("button", { name: /Create New Ticket/i }).first().click();
    await page.fill('input[name="subject"]', "Test E2E Ticket");
    await page.fill('textarea[name="description"]', "Verifying ticket creation in Playwright E2E.");
    await page.getByRole("button", { name: "Submit Ticket" }).click();
    await expect(page.getByText("Test E2E Ticket").first()).toBeVisible();

    // 9. Profile & Logout
    await page.goto("/user/profile");
    await expect(page.getByText("VIP 1")).toBeVisible();
    await page.getByRole("button", { name: "Logout" }).first().click();
    await expect(page).toHaveURL(/\/login/);

    expect(consoleErrors.join("\n")).toBe("");
  });

  test("mobile responsive layout shows bottom navigation", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/login");
    await page.fill('input[name="mobile"]', "9008110631");
    await page.fill('input[name="password"]', "12345678");
    await page.click("#loginSubmit");
    await expect(page).toHaveURL(/\/user$/);

    const mobileNav = page.getByRole("navigation", { name: "Mobile Navigation" });
    await expect(mobileNav).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
  });

  test("Run Account triggers live order popup, increases balance/commission, and records transaction", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.fill('input[name="mobile"]', "9008110631");
    await page.fill('input[name="password"]', "12345678");
    await page.click("#loginSubmit");
    await expect(page).toHaveURL(/\/user$/);

    // Dismiss poster modal
    await page.getByRole("button", { name: "Confirm & Next" }).click();
    await page.getByRole("button", { name: "Confirm & Next" }).click();
    await page.getByRole("button", { name: "Confirm" }).click();

    const runBtn = page.getByRole("button", { name: "Run Account" });
    const stopBtn = page.getByRole("button", { name: "Stop Account" });
    if (await runBtn.isDisabled()) {
      await stopBtn.click();
    }

    const initialBalanceText = await page.locator("text=/₹[\\d,]+\\.\\d{2}/").first().innerText();

    // Toggle Run Account ON
    await runBtn.click();
    await expect(page.getByText("RUNNING", { exact: true })).toBeVisible();

    // Wait for automatic live order notification popup (.sms-toast or .paytm-toast)
    const livePopup = page.locator(".sms-toast, .paytm-toast");
    await expect(livePopup.first()).toBeVisible({ timeout: 10000 });

    // Verify balance updated and "Earned:" or "Debited / Sent" transaction appeared
    await expect(page.getByText(/Earned:|Debited \/ Sent/i).first()).toBeVisible({ timeout: 5000 });
    const updatedBalanceText = await page.locator("text=/₹[\\d,]+\\.\\d{2}/").first().innerText();
    expect(updatedBalanceText).not.toEqual(initialBalanceText);

    // Stop Account cleanly
    await stopBtn.click();
    await expect(page.getByText("STOPPED", { exact: true })).toBeVisible();
  });
});
