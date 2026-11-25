import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runBuild } from "./build-min-ia.mjs";

const configPath = (root) => join(root, "apps", "min-ia", "sandbox.env.local");

async function withProjectRoot(run) {
  const projectRoot = mkdtempSync(join(tmpdir(), "build-min-ia-"));
  mkdirSync(join(projectRoot, "apps", "min-ia"), { recursive: true });
  try {
    await run(projectRoot);
  } finally {
    rmSync(projectRoot, { recursive: true, force: true });
  }
}

function writeConfig(projectRoot, contents) {
  writeFileSync(configPath(projectRoot), contents);
}

function successfulChild(code = 0) {
  const child = new EventEmitter();
  queueMicrotask(() => child.emit("exit", code, null));
  return child;
}

test("utenfor cplt bygges uten å lese sandboxkonfigurasjonen", async () => {
  await withProjectRoot(async (projectRoot) => {
    let invocation;
    const env = { KEEP_ME: "yes" };
    const code = await runBuild({
      projectRoot,
      env,
      spawnChild: (...args) => {
        invocation = args;
        return successfulChild();
      },
    });

    assert.equal(code, 0);
    assert.deepEqual(invocation, [
      "pnpm",
      ["--filter", "min-ia", "build"],
      { cwd: projectRoot, env, stdio: "inherit" },
    ]);
  });
});

test("i cplt overstyrer bare de tillatte variablene fra sandboxkonfigurasjonen", async () => {
  await withProjectRoot(async (projectRoot) => {
    writeConfig(
      projectRoot,
      "DECORATOR_ENV=dev\nDECORATOR_BREADCRUMB_THIS_PAGE_URL=https://example.test/side\n",
    );
    let invocation;
    const env = {
      __CPLT_WRAPPED: "",
      DECORATOR_ENV: "old",
      DECORATOR_BREADCRUMB_THIS_PAGE_URL: "https://example.test/old",
      KEEP_ME: "yes",
    };
    await runBuild({
      projectRoot,
      env,
      spawnChild: (...args) => {
        invocation = args;
        return successfulChild();
      },
    });

    assert.equal(invocation[2].env.DECORATOR_ENV, "dev");
    assert.equal(invocation[2].env.DECORATOR_BREADCRUMB_THIS_PAGE_URL, "https://example.test/side");
    assert.equal(invocation[2].env.KEEP_ME, "yes");
    assert.equal(invocation[2].env.__CPLT_WRAPPED, "");
  });
});

test("avviser nøkler utenfor den eksakte allowlisten før byggstart", async () => {
  await withProjectRoot(async (projectRoot) => {
    writeConfig(
      projectRoot,
      "DECORATOR_ENV=dev\nDECORATOR_BREADCRUMB_THIS_PAGE_URL=https://example.test/side\nOTHER=value\n",
    );
    let started = false;
    await assert.rejects(
      runBuild({
        projectRoot,
        env: { __CPLT_WRAPPED: "1" },
        spawnChild: () => {
          started = true;
          return successfulChild();
        },
      }),
      /ikke tillatt nøkkel/,
    );
    assert.equal(started, false);
  });
});

test("avviser manglende eller tomme påkrevde verdier før byggstart", async () => {
  await withProjectRoot(async (projectRoot) => {
    for (const contents of [
      "DECORATOR_ENV=dev\n",
      "DECORATOR_ENV= \nDECORATOR_BREADCRUMB_THIS_PAGE_URL=https://example.test/side\n",
    ]) {
      writeConfig(projectRoot, contents);
      let started = false;
      await assert.rejects(
        runBuild({
          projectRoot,
          env: { __CPLT_WRAPPED: "1" },
          spawnChild: () => {
            started = true;
            return successfulChild();
          },
        }),
        /mangler påkrevde verdier/,
      );
      assert.equal(started, false);
    }
  });
});

test("viderefører barnets exitstatus", async () => {
  await withProjectRoot(async (projectRoot) => {
    assert.equal(
      await runBuild({
        projectRoot,
        env: {},
        spawnChild: () => successfulChild(7),
      }),
      7,
    );
  });
});

test("rapporterer oppstartsfeil fra barnet uten å lekke feilmeldingen", async () => {
  await withProjectRoot(async (projectRoot) => {
    const child = new EventEmitter();
    queueMicrotask(() => child.emit("error", new Error("sensitive child detail")));
    await assert.rejects(
      runBuild({ projectRoot, env: {}, spawnChild: () => child }),
      (error) => {
        assert.match(error.message, /Kunne ikke starte/);
        assert.doesNotMatch(error.message, /sensitive child detail/);
        return true;
      },
    );
  });
});
