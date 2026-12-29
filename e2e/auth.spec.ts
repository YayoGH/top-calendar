import { expect, test } from "@playwright/test";
import { PASSWORD, signUp } from "./helpers";

test("crear una cuenta, salir y volver a entrar", async ({ page }) => {
  const email = await signUp(page);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL("/login");

  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill("otra-clave-distinta");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("El correo o la contraseña no coinciden.")).toBeVisible();

  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText(email)).toBeVisible();
});

test("el calendario pide iniciar sesión", async ({ page }) => {
  await page.goto("/calendar");
  await expect(page).toHaveURL("/login");
});

test("la demo se abre con ejemplos y sin registro", async ({ page }) => {
  await page.goto("/");
  // This text needs the browser's clock, so it also tells that the page is interactive.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Te queda/);
  await page.getByRole("button", { name: "Probar demo" }).click();

  await expect(page).toHaveURL("/calendar");
  await expect(page.getByRole("button", { name: /Reunión de equipo/ })).toBeVisible();
  await expect(page.getByText("Reservar el hotel").first()).toBeVisible();
  await page.getByRole("button", { name: "Salir de la demo" }).click();
  await expect(page).toHaveURL("/");
});
