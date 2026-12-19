import { describe, expect, it } from "vitest";
import { NoteEngine } from "./instrument";

describe("Interpretació MIDI", () => {
  it("llegeix la velocitat, la polifonia i ambdues variants de Note Off", () => {
    const e = new NoteEngine();
    e.message("usb", [0x91, 64, 100]);
    e.message("usb", [0x91, 60, 55]);
    expect(e.snapshot().pressed).toEqual([60, 64]);
    expect(e.snapshot().velocities).toEqual({ 60: 55, 64: 100 });
    e.message("usb", [0x91, 64, 0]);
    e.message("usb", [0x81, 60, 38]);
    expect(e.snapshot().pressed).toEqual([]);
  });
  it("manté les notes amb CC64 i les allibera per sota del llindar", () => {
    const e = new NoteEngine();
    e.message("sim", [0xb0, 64, 64]);
    e.message("sim", [0x90, 60, 75]);
    e.message("sim", [0x80, 60, 0]);
    expect(e.snapshot()).toEqual({
      pressed: [],
      sustained: [60],
      pedal: true,
      velocities: { 60: 75 },
    });
    e.message("sim", [0x90, 60, 97]);
    expect(e.snapshot().sustained).toEqual([]);
    e.message("sim", [0x90, 60, 0]);
    e.message("sim", [0xb0, 64, 63]);
    expect(e.snapshot()).toEqual({
      pressed: [],
      sustained: [],
      pedal: false,
      velocities: {},
    });
  });
  it("manté separats els canals i les fonts quan comparteixen una nota", () => {
    const e = new NoteEngine();
    e.message("port", [0xb1, 64, 127]);
    e.message("port", [0x91, 60, 99]);
    e.message("port", [0x90, 60, 75]);
    e.message("port", [0x81, 60, 0]);
    expect(e.snapshot().pressed).toEqual([60]);
    e.message("port", [0x80, 60, 0]);
    expect(e.snapshot().sustained).toEqual([60]);
    e.message("port", [0xb0, 64, 0]);
    expect(e.snapshot().sustained).toEqual([60]);
  });
  it("neteja la font desconnectada i conserva les altres", () => {
    const e = new NoteEngine();
    e.on("pointer/0", 72, 100);
    e.message("midi", [0xb1, 64, 127]);
    e.message("midi", [0x91, 60, 99]);
    e.message("midi", [0x81, 60, 0]);
    e.message("midi", [0x94, 64, 99]);
    e.disconnect("midi");
    expect(e.snapshot()).toEqual({
      pressed: [72],
      sustained: [],
      pedal: false,
      velocities: { 72: 100 },
    });
  });
  it("descarta missatges de rellotge i dades incompletes", () => {
    const e = new NoteEngine();
    e.message("midi", [0xf8]);
    e.message("midi", [0x90, 62]);
    e.message("midi", [0xc0, 5]);
    expect(e.snapshot().pressed).toEqual([]);
  });
  it("tracta All Notes Off i All Sound Off amb el pedal premut", () => {
    const e = new NoteEngine();
    e.message("midi", [0x90, 72, 48]);
    e.message("midi", [0xb0, 64, 127]);
    e.message("midi", [0xb0, 123, 0]);
    expect(e.snapshot().sustained).toEqual([72]);
    e.message("midi", [0xb0, 120, 0]);
    expect(e.snapshot().sustained).toEqual([]);
  });
});
