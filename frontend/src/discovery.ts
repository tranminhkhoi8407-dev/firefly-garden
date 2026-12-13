import { useEffect, useState } from "react";

/** Features listed in the grown-ups' "Explore Firefly Garden" checklist, in the order shown. */
export const CHILD_FEATURES = [
  "create",
  "friends",
  "listen",
  "talk",
  "explore",
  "theater",
  "vocab",
  "reflect",
  "language",
  "bedtime",
  "finish",
  "shelf",
] as const;
export const ADULT_FEATURES = ["poses", "voiceStudio"] as const;
export type FeatureId = (typeof CHILD_FEATURES)[number] | (typeof ADULT_FEATURES)[number];

const KEY = "firefly-discovered-v1";
const EVENT = "firefly-discovered";
const ALL = new Set<string>([...CHILD_FEATURES, ...ADULT_FEATURES]);

export function discoveredFeatures(): FeatureId[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(value) ? (value.filter((id) => ALL.has(id)) as FeatureId[]) : [];
  } catch {
    return [];
  }
}

function write(ids: FeatureId[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* The checklist simply stays unticked in restricted storage. */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Records that a feature was really used (called from the control itself, not from the checklist). */
export function markFeature(id: FeatureId) {
  const current = discoveredFeatures();
  if (!current.includes(id)) write([...current, id]);
}

export function resetDiscovered() {
  write([]);
}

export function useDiscovered(): FeatureId[] {
  const [ids, setIds] = useState<FeatureId[]>(discoveredFeatures);
  useEffect(() => {
    const update = () => setIds(discoveredFeatures());
    window.addEventListener(EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return ids;
}
