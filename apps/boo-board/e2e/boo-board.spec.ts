import { expect, test } from "@playwright/test";

/**
 * The single end-to-end case for Skeleton Key. It is also the script the
 * Playwright MCP server drives (see .kiro/settings/mcp.json and
 * docs/how-we-built-it.md).
 */
test("a new post appears on the board without a reload", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Boo Board" })).toBeVisible();
  await expect(page.getByTestId("post-card").first()).toBeVisible();

  const message = `E2E ghost says hello ${Date.now()}`;

  await page.getByLabel("Your name").fill("Playwright");
  await page.getByLabel("Your message").fill(message);
  await page.getByRole("button", { name: "Post to the board" }).click();

  await expect(page.getByText(message)).toBeVisible();
  await expect(page.getByText("Playwright").first()).toBeVisible();
});
