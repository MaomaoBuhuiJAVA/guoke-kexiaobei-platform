import {afterEach, expect, it, vi} from "vitest";
import {remember, wasShown} from "./registration-notice";

function denied(): never {
  throw new DOMException("Storage denied", "SecurityError");
}

afterEach(() => vi.unstubAllGlobals());

it("keeps the page usable when both storage and cookies are blocked", () => {
  vi.stubGlobal("window", {get localStorage() {return denied();}});
  vi.stubGlobal("document", Object.defineProperty({}, "cookie", {get: denied, set: denied}));
  expect(wasShown()).toBe(false);
  expect(() => remember()).not.toThrow();
});

it("still remembers the notice using cookies if local storage is blocked", () => {
  vi.stubGlobal("window", {get localStorage() {return denied();}});
  vi.stubGlobal("document", {cookie: "other=1"});
  expect(wasShown()).toBe(false);
  remember();
  expect(wasShown()).toBe(true);
});

it("can use local storage independently of cookie access", () => {
  const values = new Map<string, string>();
  vi.stubGlobal("window", {localStorage: {getItem: values.get.bind(values), setItem: values.set.bind(values)}});
  vi.stubGlobal("document", {get cookie() {return denied();}});
  expect(wasShown()).toBe(false);
  remember();
  expect(wasShown()).toBe(true);
});
