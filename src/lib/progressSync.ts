import axiosClient from '../api/axiosClient';
import { progressStore, syncedStore, type ShowProgress } from './store';

/**
 * Keeps My Shows the same on all of a member's devices.
 * `updatedAt` is a version: it is only ever compared with the one both sides
 * last agreed on, so devices with different clocks still work together.
 */
type Remote = (ShowProgress & { removed?: false }) | { id: number; updatedAt: number; removed: true };
type Shows = Record<string, ShowProgress>;

const CHUNK = 20;
let running: Promise<void> | null = null;
let again = false;
let signingOut = false;

const union = (a: ShowProgress['watched'], b: ShowProgress['watched']) =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(season =>
    [season, [...new Set([...(a[season] ?? []), ...(b[season] ?? [])])].sort((x, y) => x - y)]));

/** Works out what this device should show and what the account is missing. */
export function mergeProgress(local: Shows, remote: Remote[], synced: Record<string, number>, now = Date.now()) {
  const shows: Shows = {};
  const push: Remote[] = [];
  const theirs = new Map(remote.map(r => [String(r.id), r]));
  for (const id of new Set([...Object.keys(local), ...theirs.keys()])) {
    const mine = local[id] as ShowProgress | undefined;
    const other = theirs.get(id);
    const changedHere = mine ? mine.updatedAt !== synced[id] : id in synced;
    const changedThere = !!other && other.updatedAt !== synced[id];

    if (mine && changedHere && other && !other.removed && changedThere) {
      // Both moved on: nobody loses an episode they ticked
      const both = { ...other, ...mine, watched: union(mine.watched, other.watched), updatedAt: now };
      shows[id] = both;
      push.push(both);
    } else if (changedHere && mine) {
      shows[id] = mine;
      push.push(mine);
    } else if (changedHere && !changedThere) {
      if (other && !other.removed) push.push({ id: Number(id), updatedAt: now, removed: true });
    } else if (other) {
      if (!other.removed) shows[id] = mine && !changedThere ? mine : other;
    } else if (mine) {
      // The account no longer knows it, so give it back rather than drop it
      shows[id] = mine;
      push.push(mine);
    }
  }
  return { shows, push };
}

async function run(userId: string) {
  const { data } = await axiosClient.get<{ shows: Remote[] }>('/user/progress');
  const last = syncedStore.get();
  // Someone else was signed in on this browser: their list is in their own account
  const theirs = last.owner !== '' && last.owner !== userId;
  const before = theirs ? {} : progressStore.get();
  const { shows, push } = mergeProgress(before, data.shows, theirs ? {} : last.versions);

  for (let i = 0; i < push.length; i += CHUNK) await axiosClient.put('/user/progress', { shows: push.slice(i, i + CHUNK) });

  // Ticked while the requests were running: keep that, the next round sends it
  const now = theirs ? {} : progressStore.get();
  const versions = Object.fromEntries(Object.values(shows).map(s => [s.id, s.updatedAt]));
  for (const id of new Set([...Object.keys(before), ...Object.keys(now)])) {
    if (now[id]?.updatedAt === before[id]?.updatedAt) continue;
    again = true;
    if (now[id]) shows[id] = now[id]; else delete shows[id];
  }
  // In this order a failed write can only cause a merge, never look like a removal
  progressStore.set(shows);
  syncedStore.set({ owner: userId, versions });
}

/** Runs one round at a time; a call during a round adds one more after it. */
export function syncProgress(userId: string): Promise<void> {
  if (running) { again = true; return running; }
  running = (async () => {
    let rounds = 0;
    do { again = false; await run(userId); } while (again && ++rounds < 5);
  })().finally(() => { running = null; });
  return running;
}

/** Syncs now, after each change, and when the member comes back to the tab. */
export function startSync(userId: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  signingOut = false;
  const go = () => { if (!stopped && !signingOut) syncProgress(userId).catch(err => console.warn('My Shows will sync later:', err.message)); };
  const isSaved = () => {
    const { owner, versions } = syncedStore.get();
    const shows = progressStore.get();
    return owner === userId && Object.keys(shows).length === Object.keys(versions).length && Object.values(shows).every(s => versions[s.id] === s.updatedAt);
  };
  const onChange = () => { clearTimeout(timer); timer = setTimeout(() => { if (!isSaved()) go(); }, 1000); };
  let seen = Date.now();
  const onVisible = () => {
    // Leaving the page would cancel the wait, so send at once
    if (document.visibilityState === 'hidden') { if (!isSaved()) { clearTimeout(timer); go(); } return; }
    if (Date.now() - seen > 30_000) { seen = Date.now(); go(); }
  };
  go();
  const unsubscribe = progressStore.subscribe(onChange);
  document.addEventListener('visibilitychange', onVisible);
  return () => { stopped = true; clearTimeout(timer); unsubscribe(); document.removeEventListener('visibilitychange', onVisible); };
}

/** On sign-out the list leaves this device, once it is safe in the account. */
export async function leaveProgress(userId: string) {
  try {
    await syncProgress(userId);
  } catch {
    return;
  }
  // Emptying the list here must not be taken for removing the shows
  signingOut = true;
  syncedStore.set({ owner: '', versions: {} });
  progressStore.set({});
}
