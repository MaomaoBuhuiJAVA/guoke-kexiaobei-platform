import { useSyncExternalStore } from "react";
import { parkGames } from "./park-catalog";

const savedKey = "guoke.playroom.v2.hearts";
const motionKey = "guoke.playroom.v2.move";
const change = "guoke:park-preference";
const memory = new Map<string, string>();

function subscribe(notify: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener?.("change", notify);
  window.addEventListener(change, notify);
  window.addEventListener("storage", notify);
  window.addEventListener("pageshow", notify);
  return () => {
    media.removeEventListener?.("change", notify);
    window.removeEventListener(change, notify);
    window.removeEventListener("storage", notify);
    window.removeEventListener("pageshow", notify);
  };
}

function read(key: string) {
  if (memory.has(key)) return memory.get(key) ?? null;
  try { return localStorage.getItem(key); } catch { return null; }
}

function save(key: string, value: unknown) {
  const json = JSON.stringify(value);
  try {
    localStorage.setItem(key, json);
    memory.delete(key);
  } catch { memory.set(key, json); }
  window.dispatchEvent(new Event(change));
  return !memory.has(key);
}

function motionEnabled() {
  const value = read(motionKey);
  if (value === "false" || value === "true") return value === "true";
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function readFavorites(raw: string | null) {
  const result = new Set<string>();
  try {
    const ids: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(ids)) for (const game of parkGames) if (ids.includes(game.id)) result.add(game.id);
  } catch { /* An unreadable list never blocks the game library. */ }
  return result;
}

export function deviceLevels() {
  const levels: Record<string, number> = {};
  let island: Record<number, number> = {};
  try { island = JSON.parse(read("guoke.scienceIsland.levels.v1") ?? "{}") ?? {}; } catch { /* Other games use separate records. */ }
  for (const game of parkGames) {
    if (game.collection === "classic") continue;
    if (game.collection === "island") {
      const number = island[game.number];
      if ([1, 2, 3].includes(number)) levels[game.id] = number;
    } else {
      const mask = Number(read("guoke." + game.collection + ".v1." + game.id));
      if (Number.isInteger(mask) && mask > 0 && mask <= 7) {
        levels[game.id] = (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
      }
    }
  }
  return JSON.stringify(levels);
}

export function useParkPreferences() {
  const motion = useSyncExternalStore(subscribe, motionEnabled, () => false);
  const raw = useSyncExternalStore(subscribe, () => read(savedKey), () => null);
  const levels = useSyncExternalStore(subscribe, deviceLevels, () => "{}");
  const favorites = readFavorites(raw);
  return {
    motion, favorites, levels: JSON.parse(levels) as Record<string, number>,
    toggleMotion: () => save(motionKey, !motion),
    toggleFavorite(id: string) {
      const current = readFavorites(read(savedKey));
      if (current.has(id)) current.delete(id); else current.add(id);
      return save(savedKey, [...current]);
    },
  };
}
