export async function withAuthRequestTimeout<T>(request: (signal: AbortSignal) => Promise<T>): Promise<T> {
  // Older mobile browsers support AbortController but not AbortSignal.timeout().
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    return await request(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}
