import assert from "node:assert/strict";
import { test } from "node:test";
import { affected, apps } from "./affected.mjs";

test("endring i én app kjører bare denne", () => {
  assert.deepEqual(affected(["apps/min-ia/src/page.tsx"]), ["min-ia"]);
  assert.deepEqual(affected(["apps/lydia-radgiver-frontend/server/app.ts"]), ["lydia-radgiver-frontend"]);
});

test("app-spesifikke workflows velger bare sin app", () => {
  for (const app of apps) {
    for (const extension of ["yaml", "yml"]) {
      assert.deepEqual(affected([`.github/workflows/${app}.${extension}`]), [app]);
    }
  }
});

test("workflow-endringer kombineres med andre app-endringer uten duplikater", () => {
  assert.deepEqual(affected([
    ".github/workflows/min-ia.yaml",
    "apps/min-ia/package.json",
    ".github/workflows/fia-arbeidsgiver-frontend.yaml",
  ]), ["fia-arbeidsgiver-frontend", "min-ia"]);
});

test("felles og ukjente workflows velger alle apper", () => {
  for (const workflow of ["shared.yaml", "min-ia-extra.yaml"]) {
    assert.deepEqual(affected([
      ".github/workflows/min-ia.yaml",
      `.github/workflows/${workflow}`,
    ]), apps);
  }
  assert.deepEqual(affected([
    ".github/workflows/min-ia.yaml",
    "pnpm-workspace.yaml",
  ]), apps);
});

test("flere apper kjører begge, ukjent fellesfil kjører alle", () => {
  assert.deepEqual(affected(["apps/min-ia/package.json", "apps/fia-arbeidsgiver-frontend/src/a.ts"]), [apps[0], apps[2]]);
  assert.deepEqual(affected(["apps/fia-arbeidsgiver-frontend/src/flyttet.ts", "apps/min-ia/src/flyttet.ts"]), [apps[0], apps[2]]);
  assert.deepEqual(affected(["pnpm-workspace.yaml"]), apps);
  assert.deepEqual(affected(["apps/unknown/a.ts"]), apps);
});

test("lockfilendring kjører alle til grafbasert deteksjon er skrevet av teamet", () => {
  assert.deepEqual(affected(["pnpm-lock.yaml"]), apps);
});

test.todo("rød sone: bare berørte apper testes ved endring i en importers løste avhengigheter");
test.todo("rød sone: transitive endringer velger hver app som bruker den endrede pakken");
test.todo("rød sone: feil eller ukjent format på lockfil velger alle apper");
