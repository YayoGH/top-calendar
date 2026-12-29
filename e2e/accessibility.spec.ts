import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createEvent, signUp } from "./helpers";

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
}

for (const path of ["/", "/login", "/signup", "/forgot-password", "/privacidad"]) {
  test(`${path} cumple WCAG AA`, async ({ page }) => {
    await page.goto(path);
    await expectAccessible(page);
  });
}

test("la página de la cuenta cumple WCAG AA", async ({ page }) => {
  await signUp(page);
  await page.goto("/cuenta");
  await expect(page.getByRole("heading", { name: "Tu cuenta" })).toBeVisible();
  await expectAccessible(page);
});

test("el calendario y su diálogo cumplen WCAG AA", async ({ page }) => {
  await signUp(page);
  await createEvent(page, "Dentista");
  for (const view of ["month", "week", "day"]) {
    await page.goto(`/calendar?view=${view}`);
    await expect(page.getByRole("button", { name: /Dentista/ })).toBeVisible();
    await expectAccessible(page);
  }
  await page.getByRole("button", { name: /Dentista/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectAccessible(page);
});
