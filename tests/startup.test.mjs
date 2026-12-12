import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

for (const mode of ["development", "production"]) {
  test(`${mode}: starts and serves a prepared book without API keys`, { timeout: 90_000 }, async (t) => {
    const output = await mkdtemp(path.join(os.tmpdir(), "firefly-startup-"));
    const child = spawn(process.execPath, ["--import", "tsx", mode === "production" ? "scripts/start.mjs" : "server.ts"], {
      cwd: root,
      env: {
        ...process.env,
        // The production launcher must override this even on Windows.
        NODE_ENV: "development",
        PORT: "0",
        FIREFLY_CONFIG: path.join(root, "config/demo.json"),
        FIREFLY_JOURNEY_CONFIG: path.join(root, "config/demo-journey.json"),
        FIREFLY_OUTPUT: output,
        FIREFLY_ADMIN_TOKEN: "",
        OPENAI_API_KEY: "",
        GEMINI_API_KEY: "",
        AZURE_SPEECH_KEY: "",
        ELEVENLABS_API_KEY: "",
        FIREFLY_PAID_API_PAUSED: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const exited = once(child, "exit");
    t.after(async () => {
      if (child.exitCode === null) child.kill();
      await exited;
      await rm(output, { recursive: true, force: true });
    });
    const base = await new Promise((resolve, reject) => {
      let logs = "";
      const timeout = setTimeout(() => reject(new Error(`Startup timed out: ${logs}`)), 20_000);
      const collect = (chunk) => {
        logs += chunk;
        const match = logs.match(/http:\/\/localhost:\d+/);
        if (match) {
          clearTimeout(timeout);
          resolve(match[0]);
        }
      };
      child.stdout.on("data", collect);
      child.stderr.on("data", collect);
      child.once("error", (error) => { clearTimeout(timeout); reject(error); });
      child.once("exit", (code) => { clearTimeout(timeout); reject(new Error(`Server exited (${code}): ${logs}`)); });
    });
    const get = async (route) => {
      const response = await fetch(`${base}${route}`);
      assert.equal(response.status, 200, route);
      return response;
    };
    const health = await (await get("/api/health")).json();
    assert.equal(health.ok, true);
    assert.equal(health.mode, "demo");
    assert.equal(health.openai_configured, false);
    assert.equal(health.gemini_configured, false);
    assert.equal(health.paid_api_paused, true);
    const blocked = await fetch(`${base}/api/tts/speak`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: "Do not synthesize" }),
    });
    assert.equal(blocked.status, 503);
    assert.equal((await blocked.json()).paid_api_paused, true);
    const html = await (await get("/")).text();
    assert.match(html, /id="root"/);
    assert.equal(html.includes("/src/main.tsx"), mode === "development");
    await get("/voice-studio.html");
    const readiness = await (await get("/api/demo/readiness")).json();
    const photo = readiness.photos.find((row) => row.photo_id === "dog-brown");
    assert.equal(photo?.status, "ready");
    const jobResponse = await fetch(`${base}/api/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photo_ids: [photo.photo_id] }),
    });
    assert.equal(jobResponse.status, 202);
    assert.equal((await jobResponse.json()).status, "complete");
    const book = await (await get(`/api/books/${photo.book_id}`)).json();
    assert.equal(Object.keys(book.stories).length, 4);
    const audio = await get(`${book.files_url}${book.audio.pages[0].file}`);
    assert.ok((await audio.arrayBuffer()).byteLength > 0);
    if (mode === "production") {
      const post = (route, body) => fetch(`${base}${route}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      assert.equal((await post("/api/journeys", { photo_id: "missing" })).status, 422);
      const capabilities = await (await get("/api/journeys/capabilities")).json();
      assert.equal(capabilities.mode, "demo");
      assert.equal(capabilities.paid_requests, 0);
      assert.equal((await (await get("/api/story-topics")).json()).length, 5);
      const input = { request_id: "a".repeat(24), photo_id: "dog-brown", child: { name: "Bông", age: 6 } };
      const response = await post("/api/journeys", input);
      assert.equal(response.status, 202);
      const created = await response.json();
      assert.equal((await (await post("/api/journeys", input)).json()).id, created.id);
      assert.equal((await post("/api/journeys", { ...input, photo_id: "cat-orange" })).status, 409);
      const waitFor = async (expected) => {
        for (let i = 0; i < 120; i++) {
          const current = await (await get(`/api/journeys/${created.id}`)).json();
          assert.notEqual(current.status, "failed", JSON.stringify(current));
          if (current.status === expected) return current;
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        assert.fail(`Journey never reached ${expected}`);
      };
      const named = await waitFor("awaiting_name");
      assert.ok(named.character_url);
      assert.equal(named.book_id, null);
      assert.equal((await post(`/api/journeys/${created.id}/continue`, { character_name: "<script>" })).status, 422);
      assert.equal((await post(`/api/journeys/${created.id}/continue`, { character_name: "Pip" })).status, 422);
      assert.equal((await post(`/api/journeys/${created.id}/continue`, { character_name: "Bắp", topic_id: "invented-topic" })).status, 422);
      assert.equal((await post(`/api/journeys/${created.id}/continue`, { character_name: "Bắp", topic_id: "perseverance" })).status, 202);
      const complete = await waitFor("complete");
      const personalBook = await (await get(`/api/books/${complete.book_id}`)).json();
      assert.equal(personalBook.result.personalization.character_name, "Bắp");
      assert.equal(personalBook.result.topic.id, "perseverance");
      assert.equal(personalBook.stories.en.pages.length, 8);
      assert.ok(JSON.stringify(personalBook.stories).includes("Bắp"));
      assert.equal(personalBook.world.characters.find((c) => c.id === "bobo").given_name, "Bắp");
      assert.equal((await get(personalBook.files_url + personalBook.audio.pages[0].file)).headers.get("Content-Type"), "audio/wav");
    }
  });
}
