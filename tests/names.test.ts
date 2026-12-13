import assert from "node:assert/strict";
import { test } from "node:test";
import { capitalizeName } from "../frontend/src/names.ts";

test("a typed name reads as a name: first letter of each word is a capital", () => {
  assert.equal(capitalizeName("bắp"), "Bắp");
  assert.equal(capitalizeName("  mì   tôm "), "Mì Tôm");
  assert.equal(capitalizeName("mary-jane"), "Mary-Jane");
  assert.equal(capitalizeName("đậu"), "Đậu");
  assert.equal(capitalizeName("élodie"), "Élodie");
});

test("the rest of the name stays as typed", () => {
  assert.equal(capitalizeName("McFly"), "McFly");
  assert.equal(capitalizeName("d'Artagnan"), "D'Artagnan");
  assert.equal(capitalizeName("Bắp"), "Bắp");
  // A decomposed "ắ" (as some keyboards send it) becomes one NFC letter first.
  assert.equal(capitalizeName("ba\u0306\u0301p"), "Bắp");
});
