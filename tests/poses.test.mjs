import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const sample = path.join(root, "samples/live/rabbit-white-7183966ba3-live");

test("an adult can turn a pose frame off and on, and the reader only gets frames still on", { timeout: 90_000 }, async (t) => {
  const output = await mkdtemp(path.join(os.tmpdir(), "firefly-poses-"));
  const folder = path.join(output, "rabbit-copy");
  await cp(sample, folder, { recursive: true });
  const id = JSON.parse(await readFile(path.join(folder, "result.json"), "utf-8")).id;
  const child = spawn(process.execPath, ["--import", "tsx", "server.ts"], {
    cwd: root,
    env: {
      ...process.env,
      PORT: "0",
      FIREFLY_CONFIG: path.join(root, "config/demo.json"),
      FIREFLY_JOURNEY_CONFIG: path.join(root, "config/demo-journey.json"),
      FIREFLY_OUTPUT: output,
      FIREFLY_ADMIN_TOKEN: "",
      OPENAI_API_KEY: "",
      GEMINI_API_KEY: "",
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
    child.once("exit", (code) => { clearTimeout(timeout); reject(new Error(`Server exited (${code}): ${logs}`)); });
  });
  const json = async (route, init) => {
    const response = await fetch(`${base}${route}`, init);
    return { status: response.status, body: await response.json() };
  };
  const put = (off) => json(`/api/books/${id}/poses`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ off }),
  });
  const pages = async () => Object.keys((await json(`/api/books/${id}`)).body.result.pose_frames).map(Number);

  assert.deepEqual(await pages(), [1, 3, 5, 8]);
  const review = (await json(`/api/books/${id}/poses`)).body;
  assert.deepEqual(review.off, []);
  assert.deepEqual(review.panels.map((panel) => panel.page), [1, 3, 5, 8]);
  assert.ok(review.panels.every((panel) => panel.file));

  const turnedOff = await put([5, 3, 5]);
  assert.equal(turnedOff.status, 200);
  assert.deepEqual(turnedOff.body.off, [3, 5]);
  assert.deepEqual(await pages(), [1, 8]);
  assert.equal((await json(`/api/books/sample-${id}`)).body.result.pose_frames["3"], "poses/page-03.png");

  assert.equal((await put([2])).status, 400);
  assert.equal((await put(["3"])).status, 400);
  assert.equal((await put("3")).status, 400);
  assert.deepEqual(await pages(), [1, 8]);

  assert.deepEqual((await put([])).body.off, []);
  assert.deepEqual(await pages(), [1, 3, 5, 8]);
});
