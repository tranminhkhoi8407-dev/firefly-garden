import assert from "node:assert/strict";
import { test } from "node:test";
import { presentationFor } from "../frontend/src/presentation.ts";
import { resolveSceneMode } from "../frontend/src/scenes.ts";
import { r2Story } from "../frontend/src/r2Story.ts";
import type { Book } from "../frontend/src/types.ts";

function book(id: string, mode = "demo") {
  return {
    id,
    result: { mode, main_id: "bobo", scan: { species: "dog", color: "brown" } },
    stories: {
      en: {
        main_id: "bobo",
        supporting_id: "pip",
        pages: Array.from(
          { length: 8 },
          (_, index) =>
            r2Story.en.pages.find((page) => page.number === index + 1) || {
              number: index + 1,
              segments: [],
            },
        ),
      },
    },
  } as unknown as Book;
}

test("newly created books always display their own character, even when authored story beats match", () => {
  const created = book("book-012345678901234567890123");
  assert.equal(presentationFor(created), null);
  assert.equal(resolveSceneMode(created, 4), "runtime-artifact");
  assert.equal(
    resolveSceneMode(book("festival-all-stars-demo-live", "live"), 1),
    "runtime-artifact",
  );
});
test("the preserved, explicitly registered demo still uses its authored scene", () => {
  const sample = book("sample-dog-brown-746a342ce5-demo");
  assert.equal(presentationFor(sample), "authored-ribbon-r2");
  assert.equal(resolveSceneMode(sample, 4), "bobo-full");
});
