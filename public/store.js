// Saved discoveries, XP, levels and badges.
// XP is always calculated from the saved list, so the numbers can never be fake.
const KEY = 'dexverse.discoveries';
const XP_PER_LEVEL = 300;

export const BADGES = [
  { id: 'first', icon: 'scan', name: 'First Scan', text: 'Save your first discovery', goal: 1, count: (list) => list.length },
  { id: 'green', module: 'eco', icon: 'eco', name: 'Green Explorer', text: 'Save 3 EcoDex items', goal: 3, count: inModule('eco') },
  { id: 'civic', module: 'civic', icon: 'civic', name: 'Civic Hero', text: 'Save 3 city issues', goal: 3, count: inModule('civic') },
  { id: 'plant', module: 'plant', icon: 'plant', name: 'Plant Friend', text: 'Save 3 plants', goal: 3, count: inModule('plant') },
  { id: 'food', module: 'food', icon: 'food', name: 'Food Saver', text: 'Save 3 food items', goal: 3, count: inModule('food') },
  { id: 'learn', module: 'learn', icon: 'learn', name: 'Knowledge Seeker', text: 'Save 3 daily objects', goal: 3, count: inModule('learn') },
  { id: 'master', icon: 'trophy', name: 'Dex Master', text: 'Save from all 5 modules', goal: 5, count: (list) => new Set(list.map((d) => d.module)).size },
];

function inModule(id) {
  return (list) => list.filter((d) => d.module === id).length;
}

/** 50 XP for a new object, 10 XP for a repeat, +25 the first time you use a module. */
export function xpOf(list) {
  const objects = new Set();
  const modules = new Set();
  let xp = 0;
  for (const d of list) {
    const object = `${d.module}:${d.name.trim().toLowerCase()}`;
    xp += objects.has(object) ? 10 : 50;
    if (!modules.has(d.module)) xp += 25;
    objects.add(object);
    modules.add(d.module);
  }
  return xp;
}

export function progressOf(list) {
  const xp = xpOf(list);
  return {
    xp,
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    inLevel: xp % XP_PER_LEVEL,
    perLevel: XP_PER_LEVEL,
    badges: BADGES.map(({ count, ...badge }) => {
      const done = Math.min(count(list), badge.goal);
      return { ...badge, done, earned: done >= badge.goal };
    }),
  };
}

/** Oldest first. Returns [] if nothing is saved or the data is damaged. */
export function loadDiscoveries(storage = localStorage) {
  try {
    const list = JSON.parse(storage.getItem(KEY));
    return Array.isArray(list) ? list.filter((d) => d && d.id && d.name && d.module) : [];
  } catch {
    return [];
  }
}

/** Throws if the browser storage is full. */
export function saveDiscoveries(list, storage = localStorage) {
  storage.setItem(KEY, JSON.stringify(list));
}
