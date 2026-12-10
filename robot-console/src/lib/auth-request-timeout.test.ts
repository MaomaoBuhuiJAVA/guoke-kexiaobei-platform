import { afterEach, describe, expect, it, vi } from "vitest";
import { withAuthRequestTimeout } from "./auth-request-timeout";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("auth request timeout", () => {
  it("starts the request without AbortSignal.timeout and clears the timer after success", async () => {
    vi.useFakeTimers();
    vi.spyOn(AbortSignal, "timeout").mockImplementation(() => {
      throw new TypeError("AbortSignal.timeout is not a function");
    });
    const request = vi.fn(async (signal: AbortSignal) => {
      expect(signal.aborted).toBe(false);
      return "registered";
    });

    await expect(withAuthRequestTimeout(request)).resolves.toBe("registered");
    expect(request).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("aborts a pending request after 20 seconds", async () => {
    vi.useFakeTimers();
    const onAbort = vi.fn();
    const pending = withAuthRequestTimeout((signal) => new Promise<void>((resolve) => {
      signal.addEventListener("abort", () => { onAbort(); resolve(); }, { once: true });
    }));

    await vi.advanceTimersByTimeAsync(19_999);
    expect(onAbort).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(onAbort).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("preserves request failures and clears the timer", async () => {
    vi.useFakeTimers();
    const failure = new TypeError("Failed to fetch");
    await expect(withAuthRequestTimeout(async () => { throw failure; })).rejects.toBe(failure);
    expect(vi.getTimerCount()).toBe(0);
  });
});
