import { expect, test } from "@playwright/test";
import { createEvent, day, openWeek, signUp } from "./helpers";

test("crear un evento y arrastrarlo a otro día y hora", async ({ page }) => {
  await signUp(page);
  await openWeek(page, "2027-03-10");
  await createEvent(page, "Dentista");
  const event = page.getByRole("button", { name: /Dentista/ });
  await expect(day(page, "2027-03-10").getByRole("button", { name: "09:00 Dentista" })).toBeVisible();

  const saved = page.waitForResponse((r) => r.request().method() === "POST");
  // An hour is 52px tall and the event is held by its middle: 11:30 puts its start at 11:00.
  await event.dragTo(day(page, "2027-03-11"), { targetPosition: { x: 40, y: 11.5 * 52 } });
  await (await saved).finished();

  await page.reload();
  await expect(day(page, "2027-03-11").getByRole("button", { name: "11:00 Dentista" })).toBeVisible();
  await expect(event).toHaveCount(1);
});

test("borrar un solo día de un evento semanal", async ({ page }) => {
  await signUp(page);
  await openWeek(page, "2027-03-10");
  await createEvent(page, "Yoga", "Por semanas");

  await page.getByRole("link", { name: "Siguiente" }).click();
  await day(page, "2027-03-17").getByRole("button", { name: /Yoga/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("button", { name: /Yoga/ })).toHaveCount(0);

  await openWeek(page, "2027-03-10");
  await expect(day(page, "2027-03-10").getByRole("button", { name: "09:00 Yoga" })).toBeVisible();
  // The clocks change on March 28; the event stays at 9:00.
  await openWeek(page, "2027-03-31");
  await expect(day(page, "2027-03-31").getByRole("button", { name: "09:00 Yoga" })).toBeVisible();
});

test("añadir, completar y eliminar una tarea", async ({ page }) => {
  await signUp(page);
  await page.getByLabel("Tarea", { exact: true }).fill("Comprar pan");
  await page.getByRole("button", { name: "Añadir tarea" }).click();

  const done = page.getByRole("checkbox", { name: "Completar Comprar pan" });
  await done.click();
  await expect(done).toBeChecked();
  // It stays disabled until the change is saved.
  await expect(done).toBeEnabled();
  await page.reload();
  await expect(done).toBeChecked();

  await page.getByRole("button", { name: "Comprar pan" }).click();
  await page.getByRole("button", { name: "Eliminar" }).click();
  await expect(done).toHaveCount(0);
});
