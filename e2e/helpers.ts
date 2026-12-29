import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

export const PASSWORD = "una-clave-de-prueba";

/** Creates an account of its own for the test and leaves its calendar open. */
export async function signUp(page: Page) {
  const email = `${randomUUID()}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel(/^Contraseña/).fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText(email)).toBeVisible();
  return email;
}

export const openWeek = (page: Page, date: string) => page.goto(`/calendar?view=week&date=${date}`);

/** The hours of one day in the week view. */
export const day = (page: Page, date: string) => page.locator(`[data-day="${date}"]`);

/** Creates an event at 9:00 on the date that the calendar shows. */
export async function createEvent(page: Page, title: string, repeat?: string, calendar?: string) {
  await page.getByRole("button", { name: "Crear evento" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Título").fill(title);
  if (repeat) await dialog.getByLabel("Repetir").selectOption({ label: repeat });
  if (calendar) await dialog.getByLabel("Calendario").selectOption({ label: calendar });
  await dialog.getByRole("button", { name: "Guardar" }).click();
  await expect(dialog).toBeHidden();
}
