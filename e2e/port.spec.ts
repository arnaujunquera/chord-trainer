import { test, expect } from "@playwright/test";
test("obre un port Web MIDI i neteja notes i pedal en desconnectar-lo", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const access = new EventTarget();
    const port = {
      id: "usb-test",
      name: "Piano de prova",
      state: "connected",
      onmidimessage: null as null | ((e: { data: Uint8Array }) => void),
      open: async () => {},
      close: async () => {},
    };
    Object.assign(access, { inputs: new Map([[port.id, port]]) });
    Object.defineProperty(navigator, "requestMIDIAccess", {
      value: async () => access,
    });
    window.addEventListener("piano-message", (e) =>
      port.onmidimessage?.({
        data: new Uint8Array((e as CustomEvent<number[]>).detail),
      }),
    );
    window.addEventListener("piano-disconnect", () => {
      port.state = "disconnected";
      access.dispatchEvent(new Event("statechange"));
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "MIDI desconnectat" }).click();
  await page.getByRole("button", { name: "Connectar dispositiu MIDI" }).click();
  await expect(page.getByLabel("Entrada MIDI")).toHaveValue("usb-test");
  await page.getByRole("button", { name: "Tancar", exact: true }).click();
  const note = page.locator('[data-note="50"]');
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent("piano-message", { detail: [144, 50, 45] }),
    ),
  );
  await expect(note).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => {
    for (const detail of [
      [176, 64, 127],
      [144, 50, 0],
    ])
      window.dispatchEvent(new CustomEvent("piano-message", { detail }));
  });
  await expect(note).toHaveAttribute("aria-pressed", "false");
  await expect(note).toHaveAttribute("aria-label", /sostinguda/);
  await page.evaluate(() =>
    window.dispatchEvent(new Event("piano-disconnect")),
  );
  await expect(
    page.getByRole("button", { name: "MIDI desconnectat" }),
  ).toBeVisible();
  await expect(note).toHaveAttribute("aria-label", "Re3");
});
