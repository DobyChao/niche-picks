import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

/** Delay browser-only forms until their saved values can be read without hydration mismatches. */
export function useMounted() {
  return useSyncExternalStore(subscribe, client, server);
}
