import assert from "node:assert/strict";
import { test } from "node:test";
import { apps, Digestabot, githubAPI, validateDockerfile, validatePR } from "./digestabot.mjs";

const root = "/repos/navikt/pia-frontend-monorepo";
const base = "a".repeat(40);
const head = "b".repeat(40);
const merge = "c".repeat(40);
const latest = "d".repeat(40);
const before = `FROM europe-north1-docker.pkg.dev/cgr-nav/pull-through/nav.no/node:26-slim@sha256:${"a".repeat(64)}\nWORKDIR /app\n`;
const after = before.replace("a".repeat(64), "b".repeat(64));
const pr = {
  number: 30, user: { login: "github-actions[bot]" }, state: "open", draft: false,
  head: { ref: "update-digests", sha: head, repo: { full_name: "navikt/pia-frontend-monorepo" } },
  base: { ref: "main", sha: base, repo: { full_name: "navikt/pia-frontend-monorepo" } }, changed_files: 1,
};

function fixture(selected = [apps[0]]) {
  const calls = [];
  const currentPR = { ...structuredClone(pr), changed_files: selected.length };
  const files = selected.map((app) => ({
    filename: `apps/${app}/Dockerfile`, status: "modified", additions: 1, deletions: 1,
  }));
  const tree = { truncated: false, tree: files.map((file) => ({ path: file.filename, mode: "100644", type: "blob" })) };
  const commit = { parents: [{ sha: base }, { sha: head }] };
  const ancestry = { status: "ahead", merge_base_commit: { sha: merge } };
  const diff = { merge_base_commit: { sha: base }, files };
  const contents = { before, after };
  const api = async (method, path, body) => {
    calls.push({ method, path, body });
    if (method === "PUT") {
      assert.equal(path, `${root}/pulls/30/merge`);
      assert.deepEqual(body, { sha: head, merge_method: "merge" });
      Object.assign(currentPR, { merged: true, state: "closed", merge_commit_sha: merge,
        merged_by: { login: "github-actions[bot]" } });
      return { merged: true, sha: merge };
    }
    if (method === "POST") {
      assert(apps.some((app) => path === `${root}/actions/workflows/${app}.yaml/dispatches`));
      assert.deepEqual(body, { ref: "main" });
      return;
    }
    if (path === `${root}/pulls/30`) return structuredClone(currentPR);
    if (path.startsWith(`${root}/pulls?`)) return [currentPR];
    if (path === `${root}/commits/${merge}`) return commit;
    if (path === `${root}/compare/${merge}...main`) return ancestry;
    if (path.startsWith(`${root}/compare/`)) return diff;
    if (path.includes("/git/trees/")) return tree;
    if (path.includes("/contents/")) {
      const content = path.endsWith(`ref=${base}`) ? contents.before : contents.after;
      return { type: "file", encoding: "base64", size: Buffer.byteLength(content),
        content: Buffer.from(content).toString("base64") };
    }
    throw new Error(`Unexpected mock request: ${method} ${path}`);
  };
  return { client: new Digestabot(api), api, calls, pr: currentPR, files, tree, commit, ancestry, diff, contents };
}

test("only the FROM digest may change, preserving registry, tag, alias and the rest of the file", () => {
  validateDockerfile(before, after);
  validateDockerfile(before.replace("\n", " AS runner\n"), after.replace("\n", " AS runner\n"));
  for (const invalid of [before, after.replace("26-slim", "27-slim"), after.replace("WORKDIR", "RUN echo bad\nWORKDIR"),
    after.replace("europe-north1-docker.pkg.dev", "other.example"), after.replace("FROM ", "from "),
    after.replace("\n", " AS unexpected\n"), after.replace("\n", "\r\n")]) {
    assert.throws(() => validateDockerfile(before, invalid));
  }
});

test("reject other authors, forks, branches, drafts and manual merges", () => {
  validatePR(pr);
  for (const invalid of [{ ...pr, user: { login: "dependabot[bot]" } }, { ...pr, draft: true },
    { ...pr, head: { ...pr.head, ref: "other" } },
    { ...pr, head: { ...pr.head, repo: { full_name: "someone/fork" } } },
    { ...pr, base: { ...pr.base, ref: "other" } }, { ...pr, state: "closed" }]) {
    assert.throws(() => validatePR(invalid));
  }
  assert.throws(() => validatePR({ ...pr, merged: true, state: "closed", merged_by: { login: "maintainer" } }, true));
});

test("an existing Digestabot PR is found when the action has no PR output", async () => {
  const f = fixture();
  assert.deepEqual(await f.client.validate(), { pr_number: 30, head, apps: [apps[0]] });
  assert.equal(f.calls[0].path, `${root}/pulls?state=open&head=navikt:update-digests&base=main&per_page=100`);
  const none = new Digestabot(async () => []);
  assert.equal(await none.validate(), null);
  const ambiguous = new Digestabot(async () => [pr, pr]);
  await assert.rejects(ambiguous.validate(), /Ambiguous/);
});

test("reject malformed PR input before making an API request", async () => {
  const f = fixture();
  for (const value of ["1;echo bad", "../30", "-1", "0", "999999999999999999999"]) {
    await assert.rejects(f.client.validate(value), /Invalid PR number/);
  }
  assert.equal(f.calls.length, 0);
});

test("check the complete immutable diff and both Git trees", async () => {
  const f = fixture();
  await f.client.validate("30");
  assert(f.calls.some((call) => call.path.includes(`/compare/${base}...${head}`)));
  f.pr.changed_files = 4;
  await assert.rejects(f.client.validate("30"), /file count/);
  f.pr.changed_files = 2;
  await assert.rejects(f.client.validate("30"), /Incomplete diff/);
  f.pr.changed_files = 1;
  f.tree.truncated = true;
  await assert.rejects(f.client.validate("30"), /Incomplete Git tree/);
  f.tree.truncated = false;
  for (const mode of ["100755", "120000"]) {
    f.tree.tree[0].mode = mode;
    await assert.rejects(f.client.validate("30"), /regular non-executable/);
  }
});

test("unexpected, renamed and development Dockerfiles cannot pass validation", async () => {
  for (const change of [{ filename: "package.json" }, { filename: `apps/${apps[0]}/Dockerfile.dev` },
    { previous_filename: "other" }, { status: "added" }, { additions: 2 }]) {
    const f = fixture();
    Object.assign(f.files[0], change);
    f.tree.tree[0].path = f.files[0].filename;
    await assert.rejects(f.client.validate("30"), /Unexpected file change/);
  }
});

test("incomplete or altered full Dockerfile content prevents merge", async () => {
  const f = fixture();
  f.contents.after += "RUN unexpected\n";
  await assert.rejects(f.client.merge(30, head, [apps[0]]), /other than/);
  assert.equal(f.calls.some((call) => call.method === "PUT"), false);
  f.client.api = async (method, path, body) => {
    const data = await f.api(method, path, body);
    return path.includes("/contents/") ? { ...data, size: data.size + 1 } : data;
  };
  await assert.rejects(f.client.validate(30), /Incomplete Dockerfile content/);
});

test("invalid validation outputs cannot authorize merge", async () => {
  for (const [expectedHead, expectedApps] of [
    ["main", [apps[0]]], [head, []], [head, ["unknown"]], [head, null],
  ]) {
    const f = fixture();
    await assert.rejects(f.client.merge(30, expectedHead, expectedApps), /Invalid expected revision or apps/);
    assert.equal(f.calls.length, 0);
  }
});

test("a new PR head or a changed app selection after validation cannot be merged", async () => {
  const f = fixture();
  f.pr.head.sha = latest;
  await assert.rejects(f.client.merge(30, head, [apps[0]]), /PR head changed/);
  f.pr.head.sha = head;
  await assert.rejects(f.client.merge(30, head, [apps[1]]), /diff changed/);
  assert.equal(f.calls.some((call) => call.method === "PUT"), false);
});

test("a validated digest PR can merge without app CI, bound to the exact head", async () => {
  const f = fixture();
  assert.deepEqual(await f.client.merge(30, head, [apps[0]]),
    { pr_number: 30, merge_sha: merge, merged: "true" });
  await assert.rejects(f.client.merge(30, head, [apps[0]]), /not open/);
  assert.equal(f.calls.filter((call) => call.method === "PUT").length, 1);
});

test("GitHub refusal or an API error is visible and never reported as a successful merge", async () => {
  for (const fail of [async () => ({ merged: false }), async () => { throw new Error("API unavailable"); }]) {
    const f = fixture();
    f.client.api = (method, path, body) => method === "PUT" ? fail() : f.api(method, path, body);
    await assert.rejects(f.client.merge(30, head, [apps[0]]), /refused|API unavailable/);
  }
});

test("dispatch derives the app from the actual merge diff and requests its main workflow without merging", async () => {
  const f = fixture();
  await f.client.merge(30, head, [apps[0]]);
  f.calls.length = 0;
  const result = await f.client.dispatch("30");
  assert.equal(result.merge_sha, merge);
  assert.deepEqual(result.apps, [apps[0]]);
  assert.deepEqual(result.workflows, [`${apps[0]}.yaml`]);
  assert(f.calls.some((call) => call.path === `${root}/compare/${base}...${merge}`));
  assert.deepEqual(f.calls.filter((call) => call.method !== "GET"), [
    { method: "POST", path: `${root}/actions/workflows/${apps[0]}.yaml/dispatches`, body: { ref: "main" } },
  ]);
});

test("dispatch requests exactly the affected workflows when all apps change", async () => {
  const f = fixture(apps);
  await f.client.merge(30, head, apps);
  f.calls.length = 0;
  const result = await f.client.dispatch(30);
  assert.deepEqual(result.workflows, apps.map((app) => `${app}.yaml`));
  assert.deepEqual(f.calls.filter((call) => call.method === "POST").map((call) => call.path),
    apps.map((app) => `${root}/actions/workflows/${app}.yaml/dispatches`));
});

test("dispatch rejects unmerged PRs, squash merges, wrong parents and merges outside main", async () => {
  const f = fixture();
  await assert.rejects(f.client.dispatch(30), /not merged by the bot/);
  await f.client.merge(30, head, [apps[0]]);
  f.commit.parents = [{ sha: base }];
  await assert.rejects(f.client.dispatch(30), /merge commit/);
  f.commit.parents = [{ sha: base }, { sha: latest }];
  await assert.rejects(f.client.dispatch(30), /merge commit/);
  f.commit.parents = [{ sha: base }, { sha: head }];
  f.ancestry.status = "diverged";
  await assert.rejects(f.client.dispatch(30), /ancestor/);
  f.ancestry.status = "ahead";
  f.ancestry.merge_base_commit.sha = base;
  await assert.rejects(f.client.dispatch(30), /ancestor/);
  assert.equal(f.calls.some((call) => call.method === "POST"), false);
});

test("dispatch rejects unsafe merge resolution changes even when the original PR was digest-only", async () => {
  const f = fixture();
  await f.client.merge(30, head, [apps[0]]);
  f.contents.after += "RUN unsafe\n";
  await assert.rejects(f.client.dispatch(30), /other than/);
  f.contents.after = after;
  f.diff.merge_base_commit.sha = latest;
  await assert.rejects(f.client.dispatch(30), /merge base/);
  assert.equal(f.calls.some((call) => call.method === "POST"), false);
});

test("a failed workflow request fails dispatch even when an earlier app was requested", async () => {
  const f = fixture(apps);
  await f.client.merge(30, head, apps);
  f.calls.length = 0;
  const failed = `${root}/actions/workflows/${apps[1]}.yaml/dispatches`;
  f.client.api = (method, path, body) => {
    if (method === "POST" && path === failed) {
      f.calls.push({ method, path, body });
      throw new Error("Dispatch denied");
    }
    return f.api(method, path, body);
  };
  await assert.rejects(f.client.dispatch(30), /Dispatch denied/);
  assert.deepEqual(f.calls.filter((call) => call.method === "POST").map((call) => call.path), [
    `${root}/actions/workflows/${apps[0]}.yaml/dispatches`, failed,
  ]);
});

test("the API adapter accepts an empty dispatch response and surfaces HTTP errors", async (t) => {
  let status = 204;
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status }));
  const api = githubAPI("test-token");
  const path = `${root}/actions/workflows/${apps[0]}.yaml/dispatches`;
  await api("POST", path, { ref: "main" });
  status = 403;
  await assert.rejects(api("POST", path, { ref: "main" }), /GitHub API POST .*dispatches failed \(403\)/);
});
