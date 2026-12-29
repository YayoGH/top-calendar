import { expect, test } from "@playwright/test";
import { PASSWORD, signUp } from "./helpers";

test("eliminar la cuenta pide el correo y la borra de verdad", async ({ page }) => {
  const email = await signUp(page);
  await page.getByRole("link", { name: "Tu cuenta" }).click();

  await page.getByLabel(/^Escribe tu correo/).fill("otra@example.com");
  await page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  await expect(page.getByText("Escribe el correo de tu cuenta para confirmar.")).toBeVisible();

  await page.getByLabel(/^Escribe tu correo/).fill(email);
  await page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  await expect(page.getByText("Tu cuenta y todos sus datos se han eliminado.")).toBeVisible();

  await page.goto("/calendar");
  await expect(page).toHaveURL("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("El correo o la contraseña no coinciden.")).toBeVisible();
});
