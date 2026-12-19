import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export interface NoteSnapshot {
  pressed: number[];
  sustained: number[];
  velocities: Record<number, number>;
  pedal: boolean;
}

interface Channel {
  held: Map<number, number>;
  ringing: Map<number, number>;
  pedal: boolean;
}

/** A source can be a MIDI channel, a pointer, or a computer key. */
export class NoteEngine {
  private channels = new Map<string, Channel>();
  private listeners = new Set<() => void>();
  private state: NoteSnapshot = {
    pressed: [],
    sustained: [],
    velocities: {},
    pedal: false,
  };
  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private channel(id: string) {
    let c = this.channels.get(id);
    if (!c) {
      c = { held: new Map(), ringing: new Map(), pedal: false };
      this.channels.set(id, c);
    }
    return c;
  }
  private notify() {
    const pressed = new Set<number>(),
      sustained = new Set<number>();
    const velocities: Record<number, number> = {};
    let pedal = false;
    for (const [id, c] of this.channels) {
      if (!c.pedal && !c.held.size && !c.ringing.size) {
        this.channels.delete(id);
        continue;
      }
      pedal ||= c.pedal;
      for (const [n, v] of c.ringing) {
        sustained.add(n);
        velocities[n] = Math.max(velocities[n] || 0, v);
      }
      for (const [n, v] of c.held) {
        pressed.add(n);
        velocities[n] = Math.max(velocities[n] || 0, v);
      }
    }
    for (const n of pressed) sustained.delete(n);
    const sorted = (set: Set<number>) => [...set].sort((a, b) => a - b);
    this.state = {
      pressed: sorted(pressed),
      sustained: sorted(sustained),
      velocities,
      pedal,
    };
    this.listeners.forEach((fn) => fn());
  }
  on(id: string, n: number, v: number) {
    if (!Number.isInteger(n) || n < 0 || n > 127) return;
    if (v === 0) {
      this.off(id, n);
      return;
    }
    const c = this.channel(id);
    c.held.set(n, v);
    c.ringing.delete(n);
    this.notify();
  }
  off(id: string, n: number) {
    const c = this.channels.get(id);
    const v = c?.held.get(n);
    if (!c || v === undefined) return;
    if (c.pedal) c.ringing.set(n, v);
    c.held.delete(n);
    this.notify();
  }
  message(port: string, data: ArrayLike<number>) {
    const [status, key, value] = [data[0], data[1], data[2]];
    if (data.length < 3 || key > 127 || value > 127 || key < 0 || value < 0)
      return;
    const id = port + "/" + (status & 15);
    switch (status & 240) {
      case 144:
        this.on(id, key, value);
        break;
      case 128:
        this.off(id, key);
        break;
      case 176: {
        const c = this.channel(id);
        if (key === 64) {
          c.pedal = value >= 64;
          if (!c.pedal) c.ringing.clear();
        } else if (key === 120) {
          c.held.clear();
          c.ringing.clear();
        } else if (key === 123) {
          if (c.pedal) for (const pair of c.held) c.ringing.set(...pair);
          c.held.clear();
        } else if (key === 121) {
          c.pedal = false;
          c.ringing.clear();
        } else return;
        this.notify();
      }
    }
  }
  disconnect(port: string) {
    for (const id of this.channels.keys())
      if (id === port || id.startsWith(port + "/")) this.channels.delete(id);
    this.notify();
  }
}

class PianoSound {
  private context?: AudioContext;
  private voices = new Map<string, () => void>();
  unlock = () => {
    if (!this.context && typeof AudioContext !== "undefined")
      this.context = new AudioContext();
    if (this.context?.state === "suspended")
      void this.context.resume().catch(() => undefined);
    return this.context;
  };
  private tone(
    note: number,
    velocity: number,
    start: number,
    duration: number,
  ) {
    const ctx = this.context!;
    const gain = ctx.createGain();
    const freq = 440 * 2 ** ((note - 69) / 12);
    const peak = 0.13 * (velocity / 127) ** 1.4;
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, peak),
      start + 0.008,
    );
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0005, peak * 0.35),
      start + 0.24,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    const fundamental = ctx.createOscillator();
    fundamental.type = "triangle";
    fundamental.frequency.value = freq;
    fundamental.connect(gain);
    fundamental.start(start);
    fundamental.stop(start + duration + 0.02);
    fundamental.onended = () => {
      fundamental.disconnect();
      gain.disconnect();
    };
    return () => {
      const t = ctx.currentTime;
      if (t >= start + duration) return;
      if (typeof gain.gain.cancelAndHoldAtTime === "function")
        gain.gain.cancelAndHoldAtTime(t);
      else {
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(Math.max(0.001, peak * 0.35), t);
      }
      gain.gain.setTargetAtTime(0.0001, t, 0.025);
      fundamental.stop(t + 0.15);
    };
  }
  on(id: string, note: number, velocity: number) {
    const ctx = this.unlock();
    if (!ctx) return;
    this.off(id);
    this.voices.set(id, this.tone(note, velocity, ctx.currentTime, 6));
  }
  off(id: string) {
    this.voices.get(id)?.();
    this.voices.delete(id);
  }
  silence() {
    for (const stop of this.voices.values()) stop();
    this.voices.clear();
  }
  play = (notes: number[], arpeggio = false) => {
    const ctx = this.unlock();
    if (!ctx) return;
    notes.forEach((note, i) =>
      this.tone(note, 86, ctx.currentTime + (arpeggio ? i * 0.17 : 0), 1.35),
    );
  };
  tick = (accent = false) => {
    const ctx = this.unlock();
    if (!ctx) return;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime;
    osc.frequency.value = accent ? 1320 : 880;
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  };
  success = () => {
    const ctx = this.unlock();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659.25, 880].forEach((frequency, index) => {
      const start = now + index * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.025, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    });
  };
  dispose() {
    this.silence();
    if (this.context) void this.context.close().catch(() => undefined);
    this.context = undefined;
  }
}

export const KEY_CODES = [
  "KeyA",
  "KeyW",
  "KeyS",
  "KeyE",
  "KeyD",
  "KeyF",
  "KeyT",
  "KeyG",
  "KeyY",
  "KeyH",
  "KeyU",
  "KeyJ",
  "KeyK",
  "KeyO",
  "KeyL",
  "KeyP",
  "Semicolon",
];
const readInputs = (a: MIDIAccess) =>
  Array.from(a.inputs.values()).filter((i) => i.state === "connected");

export function useInstrument() {
  const [engine] = useState(() => new NoteEngine());
  const [sound] = useState(() => new PianoSound());
  const notes = useSyncExternalStore(engine.subscribe, engine.snapshot);
  const [access, setAccess] = useState<MIDIAccess>();
  const [device, setDevice] = useState("");
  const [inputs, setInputs] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState("");
  const active = useRef<MIDIInput | null>(null);
  const choice = useRef("");
  const [keyboardBase, setKeyboardBase] = useState(60);
  const selectDevice = useCallback(
    (id: string) => {
      choice.current = id;
      if (active.current) {
        active.current.onmidimessage = null;
        void active.current.close().catch(() => undefined);
        active.current = null;
      }
      engine.disconnect("midi");
      engine.disconnect("sim");
      setError("");
      if (!id || id === "sim") {
        setDevice(id);
        return;
      }
      const input = access?.inputs.get(id);
      if (!input || input.state !== "connected") {
        setDevice("");
        return;
      }
      active.current = input;
      input.onmidimessage = (event) => {
        if (active.current === input && event.data)
          engine.message("midi", event.data);
      };
      setDevice(id);
      void input.open().catch(() => {
        if (active.current !== input) return;
        input.onmidimessage = null;
        active.current = null;
        engine.disconnect("midi");
        setDevice("");
        setError("No s’ha pogut obrir el dispositiu MIDI.");
      });
    },
    [access, engine],
  );
  const connect = useCallback(async () => {
    setError("");
    sound.unlock();
    if (!window.isSecureContext) {
      setError("La connexió MIDI necessita HTTPS o localhost.");
      return;
    }
    if (!navigator.requestMIDIAccess) {
      setError(
        "Aquest navegador no ofereix Web MIDI. Pots utilitzar el teclat virtual o el simulador.",
      );
      return;
    }
    try {
      const a = await navigator.requestMIDIAccess({ sysex: false });
      const first = readInputs(a)[0];
      if (a === access && first) selectDevice(first.id);
      else {
        choice.current = first?.id ?? "@auto";
        setAccess(a);
      }
      if (!first)
        setError(
          "Cap entrada MIDI disponible. Connecta el piano i activa’n la sortida MIDI.",
        );
    } catch (e) {
      setError(
        e instanceof DOMException &&
          ["SecurityError", "NotAllowedError"].includes(e.name)
          ? "El navegador ha denegat el permís MIDI. Revisa els permisos del lloc."
          : "No s’ha pogut accedir al sistema MIDI.",
      );
    }
  }, [access, selectDevice, sound]);
  useEffect(() => {
    if (!access) return;
    const refresh = () => {
      const ports = readInputs(access);
      setInputs(
        ports.map((i) => ({ id: i.id, name: i.name || "Entrada MIDI" })),
      );
      if (choice.current === "sim" || choice.current === "") return;
      const next = ports.find((i) => i.id === choice.current) || ports[0];
      if (next && active.current !== next) selectDevice(next.id);
      if (!next && active.current) {
        const last = choice.current;
        selectDevice("");
        choice.current = last;
        setError(
          "S’ha desconnectat el piano. Pots continuar amb el teclat virtual.",
        );
      }
    };
    refresh();
    access.addEventListener("statechange", refresh);
    return () => {
      access.removeEventListener("statechange", refresh);
    };
  }, [access, selectDevice]);
  const press = useCallback(
    (n: number, source = "virtual", v = 96) => {
      engine.on(source, n, v);
      sound.on(source + "/" + n, n, v);
    },
    [engine, sound],
  );
  const release = useCallback(
    (n: number, source = "virtual") => {
      engine.off(source, n);
      sound.off(source + "/" + n);
    },
    [engine, sound],
  );
  const simulate = useCallback(
    (data: number[]) => {
      if (choice.current === "sim") engine.message("sim", data);
    },
    [engine],
  );
  useEffect(() => {
    const held = new Map<string, number>();
    const down = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        (e.target instanceof Element &&
          e.target.closest("input,textarea,select,[contenteditable=true]"))
      )
        return;
      const offset = KEY_CODES.indexOf(e.code);
      if (offset < 0) return;
      e.preventDefault();
      const n = keyboardBase + offset;
      held.set(e.code, n);
      press(n, "computer/" + e.code);
    };
    const up = (e: KeyboardEvent) => {
      const n = held.get(e.code);
      if (n !== undefined) {
        held.delete(e.code);
        release(n, "computer/" + e.code);
      }
    };
    const clear = () => {
      held.forEach((n, code) => release(n, "computer/" + code));
      held.clear();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, [keyboardBase, press, release]);
  useEffect(
    () => () => {
      if (active.current) {
        active.current.onmidimessage = null;
        void active.current.close().catch(() => undefined);
      }
      sound.dispose();
    },
    [sound],
  );
  return {
    ...notes,
    inputs,
    device,
    connected: !!device,
    error,
    connect,
    selectDevice,
    simulate,
    press,
    release,
    play: sound.play,
    tick: sound.tick,
    success: sound.success,
    unlock: sound.unlock,
    keyboardBase,
    setKeyboardBase,
  };
}
export type Instrument = ReturnType<typeof useInstrument>;
