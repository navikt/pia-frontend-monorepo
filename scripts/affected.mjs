import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const apps = ["fia-arbeidsgiver-frontend", "lydia-radgiver-frontend", "min-ia"];

export function affected(files) {
  const selected = new Set();
  for (const file of files) {
    // TODO (rød sone): sammenlign løst avhengighetsgraf per app for pnpm-lock.yaml.
    // Inntil teamet har implementert og forklart algoritmen: test alle.
    const app = apps.find((name) =>
      file.startsWith(`apps/${name}/`) ||
      file === `.github/workflows/${name}.yaml` ||
      file === `.github/workflows/${name}.yml`
    );
    if (!app) return apps;
    selected.add(app);
  }
  return apps.filter((app) => selected.has(app));
}

if (process.argv[1] && process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv[2];
  const head = process.argv[3];
  if (!base || !head || !/^[a-f0-9]{40}$/.test(base) || !/^[a-f0-9]{40}$/.test(head)) {
    console.error("Manglende eller ugyldig Git-revisjon");
    process.exit(1);
  }
  try {
    // Ved første push til en ny branch: ta bare med endringene som er gjort på branchen.
    const from = base === "0".repeat(40)
      ? execFileSync("git", ["merge-base", "origin/main", head], { encoding: "utf8" }).trim()
      : base;
    // En flytting mellom apper må telle som sletting i den gamle og tillegg i den nye.
    const diff = execFileSync("git", ["diff", "--no-renames", "--name-only", "-z", from, head], { encoding: "utf8" });
    console.log(JSON.stringify(affected(diff.split("\0").filter(Boolean))));
  } catch {
    // Manglende base skal aldri føre til at en test hoppes over.
    console.log(JSON.stringify(apps));
  }
}
