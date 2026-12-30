import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const assets = new URL("../../../public/assets/science-games/color-lab/", import.meta.url);

function startLab(cache = new Map<string, string>()) {
  const frames = new Map<number, (timestamp: number) => void>();
  let notifyResize = () => {};
  let nextFrame = 0, width = 300, height = 150;
  const scene = { draws: 0, resets: 0, painted: false };
  const context = { setTransform() {} };
  const canvas = {
    getContext: () => context,
    get width() { return width; },
    set width(value) { width = value; scene.resets++; scene.painted = false; },
    get height() { return height; },
    set height(value) { height = value; scene.resets++; scene.painted = false; },
  };
  function element() {
    const listeners = new Map<string, () => unknown>();
    const children: Array<{ click(): void; focus(): void }> = [];
    return {
      children, get firstElementChild() { return children[0]; },
      append(child: typeof children[number]) { children.push(child); },
      addEventListener(type: string, fn: (e: {detail: number}) => unknown) { listeners.set(type, () => fn({ detail: 0 })); },
      click() { return listeners.get("click")?.(); }, focus() {}, select() {}, setAttribute() {}, removeAttribute() {},
      querySelector: () => ({}), dataset: {}, textContent: "", innerHTML: "", value: "", hidden: false, disabled: false,
      style: { setProperty() {} }, classList: { toggle() {}, remove() {} },
    };
  }
  const arena = { clientWidth: 368, clientHeight: 457 };
  const nodes = new Map<string, ReturnType<typeof element>>();
  const node = (id: string) => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id)!;
  };
  let copied = "";
  const globals = {
    document: {
      ...element(), hidden: false, createElement: element,
      getElementById: (id: string) => id === "arena" ? arena : id === "scene" ? canvas : node(id),
    },
    sessionStorage: {
      getItem: (key: string) => cache.get(key) ?? null,
      setItem: (key: string, value: string) => cache.set(key, value),
      removeItem: (key: string) => cache.delete(key),
    },
    navigator: { clipboard: { writeText: async (text: string) => { copied = text; } } },
    clearTimeout() {}, setTimeout() {}, structuredClone,
    PaintLab: {
      backdrop() { scene.draws++; scene.painted = true; }, cup() {}, stream() {}, sparkle() {},
    },
    ResizeObserver: class {
      constructor(callback: () => void) { notifyResize = callback; }
      observe() {}
    },
    requestAnimationFrame: (callback: (timestamp: number) => void) => {
      frames.set(++nextFrame, callback);
      return nextFrame;
    },
    cancelAnimationFrame: (id: number) => frames.delete(id),
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    performance: { now: () => 100 },
    devicePixelRatio: 3,
  };
  const model = readFileSync(new URL("model.js", assets), "utf8");
  const lab = readFileSync(new URL("lab.js", assets), "utf8");
  runInNewContext(`${model}\n${lab}`, globals);
  return {
    arena, canvas, frames, globals, scene, node,
    get copied() { return copied; },
    fill(cup: number, pigment: number) {
      node("cups").children[cup].click();
      node("swatches").children[pigment].click();
    },
    pour(from: number, to: number) {
      node("cups").children[from].click();
      node("cups").children[to].click();
      this.flushFrame(3100);
    },
    resize: () => notifyResize(),
    flushFrame(time = 116) {
      for (const [id, callback] of [...frames]) {
        frames.delete(id);
        callback(time);
      }
    },
  };
}

describe("Color Lab canvas resize", () => {
  it("does not reset or redraw the painted canvas for a same-size notification", () => {
    const lab = startLab();
    lab.flushFrame();
    const before = { ...lab.scene };
    expect(before.painted).toBe(true);
    lab.resize();
    expect(lab.scene).toEqual(before);
    expect(lab.frames.size).toBe(0);
  });

  it("paints the resized backing buffer before returning to the browser", () => {
    const lab = startLab();
    lab.arena.clientWidth = 396;
    lab.resize();
    expect(lab.canvas.width).toBe(990);
    expect(lab.canvas.height).toBe(1143);
    expect(lab.scene.painted).toBe(true);
    expect(lab.frames.size).toBe(0);
  });

  it("handles a pixel-ratio change at the same CSS size without a blank frame", () => {
    const lab = startLab();
    lab.globals.devicePixelRatio = 2;
    lab.resize();
    expect(lab.canvas.width).toBe(736);
    expect(lab.canvas.height).toBe(914);
    expect(lab.scene.painted).toBe(true);
  });
});

describe("Color Lab tab notebook", () => {
  it("restores only completed mixes in the same tab, copying them in experiment order", () => {
    const cache = new Map<string, string>();
    const lab = startLab(cache);
    lab.fill(0, 0);
    lab.fill(1, 1);
    lab.pour(0, 1);
    lab.fill(2, 2);
    lab.fill(3, 1);
    lab.pour(2, 3);
    const restored = startLab(cache);
    expect(restored.node("used").textContent).toBe(2);
    expect(restored.node("logCount").textContent).toBe("02");
    expect(restored.node("records").innerHTML).toContain("橙色");
    expect(restored.node("records").innerHTML).toContain("绿色");
    expect(restored.node("undo").disabled).toBe(true);
    restored.node("copyNotes").click();
    expect(restored.copied).toContain("模拟");
    expect(restored.copied).toMatch(/2 号杯.*红色.*黄色.*橙色[\s\S]+4 号杯.*蓝色.*黄色.*绿色/);
    expect(startLab().node("used").textContent).toBe(0);
  });

  it("discards a partial animation and restores both original colors", () => {
    const cache = new Map<string, string>();
    const lab = startLab(cache);
    lab.fill(0, 0);
    lab.fill(1, 1);
    lab.node("cups").children[0].click();
    lab.node("cups").children[1].click();
    lab.flushFrame(880);
    const restored = startLab(cache);
    expect(restored.node("used").textContent).toBe(2);
    expect(restored.node("logCount").textContent).toBe("00");
    restored.pour(0, 1);
    expect(restored.node("records").innerHTML).toContain("橙色");
  });

  it("persists undo, removes the storage entry on reset and leaves no old notes after reload", () => {
    const cache = new Map<string, string>();
    const lab = startLab(cache);
    lab.fill(0, 0);
    lab.fill(1, 1);
    lab.pour(0, 1);
    lab.node("undo").click();
    const restored = startLab(cache);
    expect(restored.node("used").textContent).toBe(2);
    expect(restored.node("logCount").textContent).toBe("00");
    restored.node("reset").click();
    expect(cache.size).toBe(0);
    const fresh = startLab(cache);
    expect(fresh.node("used").textContent).toBe(0);
    expect(fresh.node("copyNotes").disabled).toBe(true);
    expect(fresh.node("undo").disabled).toBe(true);
  });

  it("rejects malformed, overfilled and non-numeric data without rendering cached text", () => {
    const cache = new Map<string, string>();
    startLab(cache).fill(0, 0);
    const [key, saved] = [...cache][0];
    const valid = JSON.parse(saved);
    for (const corrupted of [
      "{", '{"cups":[]}', JSON.stringify({...valid, records: [{ a: { name: "<bad>" } }]}),
      saved.replace("[38,", "[101,"), saved.replace("[38,", '["<bad>",'),
      saved.replace('"pos":null', '"pos":{"x":1.1,"y":0}'),
    ]) {
      cache.set(key, corrupted);
      const lab = startLab(cache);
      expect(lab.node("used").textContent).toBe(0);
      expect(lab.node("records").innerHTML).not.toContain("<bad>");
      expect(cache.size).toBe(0);
      lab.fill(1, 1);
      expect(lab.node("used").textContent).toBe(1);
    }
  });

  it("keeps mixing with storage blocked and offers a manual copy fallback", async () => {
    const blocked = new Map<string, string>();
    blocked.get = blocked.set = () => { throw new Error("Storage blocked"); };
    const lab = startLab(blocked);
    lab.fill(0, 0);
    lab.fill(1, 1);
    lab.pour(0, 1);
    lab.globals.navigator.clipboard.writeText = async () => { throw new Error("Clipboard blocked"); };
    await lab.node("copyNotes").click();
    expect(lab.node("manualNotes").hidden).toBe(false);
    expect(lab.node("manualNotes").value).toContain("红色");
    lab.node("reset").click();
    expect(lab.node("manualNotes").value).toBe("");
  });
});
