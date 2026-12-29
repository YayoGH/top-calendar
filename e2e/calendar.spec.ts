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

test("mover un evento con el teclado sin perder el foco", async ({ page }) => {
  await signUp(page);
  await openWeek(page, "2027-03-10");
  await createEvent(page, "Dentista");
  const event = page.getByRole("button", { name: /Dentista/ });
  // The focus returns to the page when the dialog closes, so it has to be moved to the event.
  await event.focus();

  await page.keyboard.press("Shift+ArrowRight");
  const moved = day(page, "2027-03-11").getByRole("button", { name: "09:00 Dentista" });
  await expect(moved).toBeFocused();
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && (r.request().postData() ?? "").includes("T08:15"));
  await page.keyboard.press("Shift+ArrowDown");
  await expect(page.getByText("Dentista: jueves, 11 de marzo, 09:15")).toBeAttached();
  await (await saved).finished();

  await page.reload();
  await expect(day(page, "2027-03-11").getByRole("button", { name: "09:15 Dentista" })).toBeVisible();
});

test.describe("en un teléfono", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("mover un evento manteniendo el dedo encima", async ({ page }) => {
    await signUp(page);
    await openWeek(page, "2027-03-10");
    await createEvent(page, "Dentista");

    const event = page.getByRole("button", { name: /Dentista/ });
    await event.scrollIntoViewIfNeeded();
    const box = (await event.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    // Playwright has no long press, so the finger is driven through the browser's own protocol.
    const browser = await page.context().newCDPSession(page);
    const finger = (type: "touchStart" | "touchMove" | "touchEnd", down = 0) =>
      browser.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: y + down }] });

    const saved = page.waitForResponse((r) => r.request().method() === "POST");
    await finger("touchStart");
    await page.waitForTimeout(500);
    await finger("touchMove", 52);
    await finger("touchMove", 104);
    await finger("touchEnd");
    await (await saved).finished();

    await page.reload();
    await expect(day(page, "2027-03-10").getByRole("button", { name: "11:00 Dentista" })).toHaveCount(1);
  });

  test("cada día queda encima de su columna", async ({ page }) => {
    await signUp(page);
    await openWeek(page, "2027-03-10");
    for (const date of ["2027-03-08", "2027-03-14"]) {
      const header = (await page.locator(`[data-all-day="${date}"]`).boundingBox())!;
      const hours = (await day(page, date).boundingBox())!;
      expect(Math.abs(header.x - hours.x)).toBeLessThan(1);
    }
  });
});

test("renombrar un calendario y eliminar otro con sus eventos", async ({ page }) => {
  await signUp(page);
  await openWeek(page, "2027-03-10");
  // The only calendar cannot be deleted.
  await page.getByRole("button", { name: "Editar Personal" }).click();
  await expect(page.getByRole("button", { name: "Eliminar" })).toHaveCount(0);
  await page.getByLabel("Nombre del calendario").fill("Casa");
  await page.getByLabel("Color").selectOption({ label: "Rosa" });
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("checkbox", { name: "Casa" })).toBeVisible();

  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByLabel("Nombre del calendario").fill("Trabajo");
  await page.getByRole("button", { name: "Añadir calendario" }).click();
  await expect(page.getByRole("checkbox", { name: "Trabajo" })).toBeVisible();
  await createEvent(page, "En casa");
  await createEvent(page, "En el trabajo", undefined, "Trabajo");
  await expect(page.getByRole("button", { name: /En el trabajo/ })).toBeVisible();

  await page.getByRole("button", { name: "Editar Trabajo" }).click();
  await page.getByRole("button", { name: "Eliminar" }).click();
  await page.getByRole("button", { name: "Eliminar con sus eventos" }).click();
  await expect(page.getByRole("checkbox", { name: "Trabajo" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /En el trabajo/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /En casa/ })).toBeVisible();
});
