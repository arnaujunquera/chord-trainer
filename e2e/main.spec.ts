import { test, expect } from "@playwright/test";
test("simula un piano MIDI, avalua la solució i espera l’alliberament", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mostrar solució" }).click();
  await page.getByRole("button", { name: "MIDI desconnectat" }).click();
  await page.getByLabel("Entrada MIDI").selectOption("sim");
  const chord = [50, 53, 57, 60, 64];
  for (const n of chord) {
    await page.getByLabel("Nota MIDI").fill(String(n));
    await page.getByRole("button", { name: "Prémer nota" }).click();
  }
  await page.getByRole("button", { name: "Tancar", exact: true }).click();
  await expect(page.locator(".feedback")).toContainText("Correcte!");
  await expect(page.locator(".feedback")).toContainText("Amb ajuda");
  await page.waitForTimeout(1100);
  await expect(page.locator(".progressline")).toContainText("01");
  await page.getByRole("button", { name: "MIDI connectat" }).click();
  for (const n of chord) {
    await page.getByLabel("Nota MIDI").fill(String(n));
    await page.getByRole("button", { name: "Alliberar nota" }).click();
  }
  await page.getByRole("button", { name: "Tancar", exact: true }).click();
  await expect(page.locator(".progressline")).toContainText("02");
  await page.reload();
  await page
    .getByRole("button", { name: "Estadístiques", exact: true })
    .click();
  await expect(page.locator(".stat-metrics").getByText("100 %")).toBeVisible();
  await expect(page.locator(".heat-cell")).toHaveCount(252);
});
test("actualitza els dos lliscadors i practica l’acord explorat", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explorador", exact: true }).click();
  const sliders = page.getByRole("slider");
  await expect(sliders).toHaveCount(2);
  await sliders.first().focus();
  await sliders.first().press("ArrowRight");
  await sliders.nth(1).focus();
  await sliders.nth(1).press("End");
  await expect(page.locator(".symbol")).toHaveText("C♯7♯11");
  await page.getByRole("button", { name: "Restablir a Cmaj9" }).click();
  await expect(page.locator(".symbol")).toHaveText("Cmaj9");
  await page.getByRole("button", { name: "Practicar aquest acord" }).click();
  await expect(page.locator(".challenge .symbol")).toHaveText("Cmaj9");
});
test("reconeix una progressió amb el teclat virtual i obre la rutina", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Progressions", exact: true }).click();
  await expect(page.locator(".progression-item")).toHaveCount(3);
  await expect(page.locator(".progression-item[aria-current=step]")).toContainText("Dm7");
  await page.getByRole("button", { name: "Comença la progressió" }).click();
  await page.keyboard.down("s");
  await expect(page.locator('[data-note="62"]')).toHaveAttribute("aria-label", /fonamental/);
  await page.keyboard.down("w");
  await expect(page.locator('[data-note="61"]')).toHaveAttribute("aria-label", /aliena/);
  await page.keyboard.up("w");
  for (const k of ["f", "h", "k"]) await page.keyboard.down(k);
  await expect(page.locator(".seq-current strong")).toHaveText("G7");
  await expect(page.locator(".progression-item[aria-current=step]")).toContainText("G7");
  for (const k of ["s", "f", "h", "k"]) await page.keyboard.up(k);
  await page.getByRole("button", { name: "Atura la pràctica" }).click();
  await page.getByRole("button", { name: /Pràctica diària/ }).click();
  await page.getByRole("button", { name: "Comença la rutina" }).click();
  await expect(
    page.locator(".daily-content [role=status]").first(),
  ).toContainText("Escalfament");
});
