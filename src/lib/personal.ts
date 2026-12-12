import { db, useLiveQuery } from '@/lib/db';

export interface PersonalPlace {
  id: string;
  favorite?: string;
  visited?: string;
  photo?: Blob;
}

// Per-device activity is kept out of both the shared clone and the push queue.
export function usePersonal() {
  return useLiveQuery(async () => {
    const places = await db.personal.toArray();
    return new Map(places.map((p) => [p.id, p]));
  }, []);
}

export async function savePersonal(id: string, patch: Partial<Omit<PersonalPlace, 'id'>>) {
  await db.transaction('rw', db.personal, async () => {
    const current = await db.personal.get(id);
    const next = { ...current, id, ...patch };
    if (next.favorite || next.visited || next.photo) await db.personal.put(next);
    else await db.personal.delete(id);
  });
}
