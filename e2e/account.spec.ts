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

test("el apodo sustituye al correo en el calendario y se puede quitar", async ({ page }) => {
  const email = await signUp(page);
  const account = page.getByRole("link", { name: "Tu cuenta" });
  const save = async (nickname: string, notice: string) => {
    await account.click();
    await page.getByLabel("Apodo").fill(nickname);
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText(notice)).toBeVisible();
    await page.getByRole("link", { name: "Volver al calendario" }).click();
  };

  await save("Luna", "Apodo guardado.");
  await expect(account).toContainText("Luna");
  await expect(page.getByText(email)).toHaveCount(0);

  await save("", "Apodo eliminado.");
  await expect(account).toContainText(email);
});
