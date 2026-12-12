/** Wrap AMap-style callbacks so hung network requests cannot leave UI spinning forever. */
export function guardAmapCallback<Args extends unknown[]>(
  timeoutMs: number,
  callback: (...args: Args) => void,
  onTimeout?: () => void,
) {
  let settled = false;
  const timer = setTimeout(() => {
    if (!settled) {
      settled = true;
      onTimeout?.();
    }
  }, timeoutMs);
  return (...args: Args) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    callback(...args);
  };
}

export const AMAP_CALLBACK_TIMEOUT_MS = 10_000;
