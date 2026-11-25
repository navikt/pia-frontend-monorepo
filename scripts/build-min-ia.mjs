import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sandboxConfigKeys = [
  "DECORATOR_ENV",
  "DECORATOR_BREADCRUMB_THIS_PAGE_URL",
];

export async function runBuild({
  projectRoot = root,
  env = process.env,
  spawnChild = spawn,
} = {}) {
  let childEnv = env;
  if (Object.hasOwn(env, "__CPLT_WRAPPED")) {
    let configText;
    try {
      configText = readFileSync(resolve(projectRoot, "apps/min-ia/sandbox.env.local"), "utf8");
    } catch {
      throw new Error("Kunne ikke lese sandboxkonfigurasjonen for min-ia.");
    }

    let config;
    try {
      config = parseEnv(configText);
    } catch {
      throw new Error("Kunne ikke tolke sandboxkonfigurasjonen for min-ia.");
    }

    if (Object.keys(config).some((key) => !sandboxConfigKeys.includes(key))) {
      throw new Error("Sandboxkonfigurasjonen inneholder en ikke tillatt nøkkel.");
    }
    if (sandboxConfigKeys.some((key) => !config[key]?.trim())) {
      throw new Error("Sandboxkonfigurasjonen mangler påkrevde verdier.");
    }
    childEnv = { ...env, ...config };
  }

  let child;
  try {
    child = spawnChild("pnpm", ["--filter", "min-ia", "build"], {
      cwd: projectRoot,
      env: childEnv,
      stdio: "inherit",
    });
  } catch {
    throw new Error("Kunne ikke starte min-ia-byggingen.");
  }

  return new Promise((resolveExit, reject) => {
    let settled = false;
    child.once("error", () => {
      if (settled) return;
      settled = true;
      reject(new Error("Kunne ikke starte min-ia-byggingen."));
    });
    child.once("exit", (code) => {
      if (settled) return;
      settled = true;
      if (code === null) {
        reject(new Error("Min-ia-byggingen avsluttet uten exitstatus."));
      } else {
        resolveExit(code);
      }
    });
  });
}

if (process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url)) {
  runBuild().then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      console.error(error.message);
      process.exitCode = 1;
    },
  );
}
