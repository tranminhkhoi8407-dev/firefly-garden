import assert from "node:assert/strict";
import { test } from "node:test";

const store = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  },
  window: new EventTarget(),
});

test("the grown-ups' checklist ticks each feature once and can be cleared", async () => {
  const { discoveredFeatures, markFeature, resetDiscovered } = await import("../frontend/src/discovery.ts");
  let events = 0;
  window.addEventListener("firefly-discovered", () => events++);

  assert.deepEqual(discoveredFeatures(), []);
  markFeature("listen");
  markFeature("talk");
  markFeature("listen");
  assert.deepEqual(discoveredFeatures(), ["listen", "talk"]);
  assert.equal(events, 2);

  store.set("firefly-discovered-v1", JSON.stringify(["talk", "made-up", 3]));
  assert.deepEqual(discoveredFeatures(), ["talk"]);
  store.set("firefly-discovered-v1", "not json");
  assert.deepEqual(discoveredFeatures(), []);

  markFeature("bedtime");
  resetDiscovered();
  assert.deepEqual(discoveredFeatures(), []);
});
