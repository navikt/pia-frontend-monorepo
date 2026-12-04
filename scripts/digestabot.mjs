import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const repository = "navikt/pia-frontend-monorepo";
const root = `/repos/${repository}`;
const sha = /^[a-f0-9]{40}$/;
const bot = "github-actions[bot]";
export const apps = ["fia-arbeidsgiver-frontend", "lydia-radgiver-frontend", "min-ia"];
const keys = ["fia", "lydia", "min_ia"];

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function prNumber(value) {
  check(/^[1-9][0-9]*$/.test(String(value)) && Number.isSafeInteger(Number(value)), "Invalid PR number");
  return Number(value);
}

export function validatePR(pr, merged = false) {
  check(pr.user?.login === bot && pr.head?.ref === "update-digests" &&
    pr.head?.repo?.full_name === repository && pr.base?.repo?.full_name === repository &&
    pr.base?.ref === "main" && !pr.draft, "Not an eligible Digestabot PR");
  check(sha.test(pr.head.sha) && sha.test(pr.base.sha), "Invalid PR revision");
  check(merged ? pr.merged && pr.state === "closed" && pr.merged_by?.login === bot :
    pr.state === "open" && !pr.merged, merged ? "PR was not merged by the bot" : "PR is not open");
}

export function validateDockerfile(before, after) {
  const from = /^FROM (europe-north1-docker\.pkg\.dev\/cgr-nav\/pull-through\/nav\.no\/node:[a-zA-Z0-9._-]+)@sha256:([a-f0-9]{64})( AS [a-zA-Z0-9_-]+)?$/m;
  const old = before.match(from);
  const next = after.match(from);
  check(old && next && old.index === 0 && next.index === 0 && old[2] !== next[2],
    "Expected a changed Chainguard FROM digest");
  check(before.replace(from, "FROM $1@sha256:DIGEST$3") === after.replace(from, "FROM $1@sha256:DIGEST$3"),
    "Changes other than the FROM digest");
}

export function deploymentTargets(selected, flags) {
  const dev = [];
  const prod = [];
  for (const app of selected) {
    const index = apps.indexOf(app);
    check(index !== -1, "Unknown app");
    const target = { app, application: app, image_key: keys[index] };
    if (app === "min-ia") {
      dev.push({ ...target, cluster: "dev-gcp", resource: "apps/min-ia/.nais/dev.yaml", vars: "" },
        { ...target, application: "min-ia-mock", cluster: "dev-gcp", resource: "apps/min-ia/.nais/ekstern-dev.yaml", vars: "" });
      if (flags[index] === "true") {
        prod.push({ ...target, cluster: "prod-gcp", resource: "apps/min-ia/.nais/prod.yaml", vars: "" });
      }
    } else {
      const resource = `apps/${app}/.nais/nais.yaml`;
      dev.push({ ...target, resource, cluster: "dev-gcp", vars: `apps/${app}/.nais/dev.yaml` });
      if (flags[index] === "true") {
        prod.push({ ...target, resource, cluster: "prod-gcp", vars: `apps/${app}/.nais/prod.yaml` });
      }
    }
  }
  return { dev, prod };
}

export class Digestabot {
  constructor(api) {
    this.api = api;
  }

  async pull(number) {
    return this.api("GET", `${root}/pulls/${prNumber(number)}`);
  }

  async inspectDiff(base, head, count, direct = false) {
    check(sha.test(base) && sha.test(head), "Invalid diff revisions");
    check(Number.isInteger(count) && count >= 1 && count <= apps.length, "Unexpected changed file count");
    const compare = await this.api("GET", `${root}/compare/${base}...${head}`);
    const from = compare.merge_base_commit?.sha;
    check(sha.test(from) && (!direct || from === base), "Invalid diff merge base");
    // The compare API includes up to 300 files. An eligible diff has at most three.
    const files = compare.files;
    check(Array.isArray(files) && files.length === count &&
      new Set(files.map((file) => file.filename)).size === count, "Incomplete diff");
    for (const ref of [from, head]) {
      const tree = await this.api("GET", `${root}/git/trees/${ref}?recursive=1`);
      check(tree.truncated === false && Array.isArray(tree.tree), "Incomplete Git tree");
      for (const file of files) {
        check(tree.tree.some((entry) => entry.path === file.filename &&
          entry.type === "blob" && entry.mode === "100644"), "Dockerfile must remain a regular non-executable file");
      }
    }
    const selected = [];
    for (const file of files) {
      const app = apps.find((name) => file.filename === `apps/${name}/Dockerfile`);
      check(app && file.status === "modified" && !file.previous_filename &&
        file.additions === 1 && file.deletions === 1, "Unexpected file change");
      const contents = [];
      for (const ref of [from, head]) {
        const data = await this.api("GET", `${root}/contents/${file.filename}?ref=${ref}`);
        check(data.type === "file" && data.encoding === "base64" &&
          Number.isInteger(data.size) && data.size < 65536 && typeof data.content === "string", "Invalid Dockerfile content");
        const bytes = Buffer.from(data.content, "base64");
        const text = bytes.toString("utf8");
        check(bytes.length === data.size && Buffer.from(text).equals(bytes), "Incomplete Dockerfile content");
        contents.push(text);
      }
      validateDockerfile(...contents);
      selected.push(app);
    }
    return apps.filter((app) => selected.includes(app));
  }

  async validate(number) {
    if (!number) {
      const matches = await this.api("GET", `${root}/pulls?state=open&head=navikt:update-digests&base=main&per_page=100`);
      check(Array.isArray(matches) && matches.length <= 1, "Ambiguous Digestabot PR");
      if (!matches.length) return null;
      number = matches[0].number;
    }
    const pr = await this.pull(number);
    validatePR(pr);
    const selected = await this.inspectDiff(pr.base.sha, pr.head.sha, pr.changed_files);
    return { pr_number: pr.number, head: pr.head.sha, apps: selected };
  }

  async merge(number, expectedHead, expectedApps) {
    check(sha.test(expectedHead) && Array.isArray(expectedApps) && expectedApps.length > 0 &&
      expectedApps.every((app) => apps.includes(app)), "Invalid expected revision or apps");
    const pr = await this.pull(number);
    validatePR(pr);
    check(pr.head.sha === expectedHead, "PR head changed; revalidation is required");
    const selected = await this.inspectDiff(pr.base.sha, pr.head.sha, pr.changed_files);
    assert.deepEqual(selected, expectedApps, "PR diff changed since validation");
    const result = await this.api("PUT", `${root}/pulls/${pr.number}/merge`,
      { sha: expectedHead, merge_method: "merge" });
    check(result.merged === true && sha.test(result.sha), "GitHub refused the SHA-bound merge");
    return { pr_number: pr.number, merge_sha: result.sha, merged: "true" };
  }

  async deployment(number, flags = []) {
    const pr = await this.pull(number);
    validatePR(pr, true);
    check(sha.test(pr.merge_commit_sha), "Missing merge revision");
    const merge = await this.api("GET", `${root}/commits/${pr.merge_commit_sha}`);
    check(merge.parents?.length === 2 && merge.parents[1].sha === pr.head.sha &&
      sha.test(merge.parents[0].sha), "Expected a merge commit containing the PR head");
    const selected = await this.inspectDiff(merge.parents[0].sha, pr.merge_commit_sha, pr.changed_files, true);
    const current = await this.api("GET", `${root}/commits/main`);
    check(sha.test(current.sha), "Invalid main revision");
    const compare = await this.api("GET", `${root}/compare/${pr.merge_commit_sha}...${current.sha}`);
    check(["identical", "ahead"].includes(compare.status) && compare.merge_base_commit?.sha === pr.merge_commit_sha,
      "Merge is not an ancestor of current main");
    const targets = deploymentTargets(selected, flags);
    return {
      pr_number: pr.number, merge_sha: pr.merge_commit_sha, head: current.sha, apps: selected,
      fia: String(selected.includes(apps[0])), lydia: String(selected.includes(apps[1])),
      min_ia: String(selected.includes(apps[2])), dev_targets: targets.dev, prod_targets: targets.prod,
    };
  }

  async guard(expectedHead, checkout) {
    check(sha.test(expectedHead), "Invalid deploy revision");
    check(checkout === expectedHead, "Deploy checkout mismatch");
    const current = await this.api("GET", `${root}/commits/main`);
    check(current.sha === expectedHead, "Main advanced. Run Deploy Digestabot images on main with the same PR number to rebuild current main.");
  }
}

export function githubAPI(token) {
  check(Boolean(token), "Missing GitHub token");
  return async (method, path, body) => {
    check(path.startsWith(`${root}/`), "Unexpected GitHub API path");
    const response = await fetch(`https://api.github.com${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      ...(body && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(30000),
    });
    check(response.ok, `GitHub API ${method} failed (${response.status})`);
    return response.json();
  };
}

async function main(command) {
  const env = process.env;
  check(env.GITHUB_REPOSITORY === repository && env.GITHUB_REF === "refs/heads/main", "Run only in the expected repository on main");
  const client = new Digestabot(githubAPI(env.GH_TOKEN));
  let result;
  if (command === "validate") {
    result = await client.validate(env.PR_NUMBER);
    if (!result) {
      console.log("No open Digestabot PR; nothing to merge.");
      result = { apps: [] };
    }
  } else if (command === "merge") {
    result = await client.merge(env.PR_NUMBER, env.EXPECTED_HEAD, JSON.parse(env.EXPECTED_APPS));
  } else if (command === "deployment") {
    result = await client.deployment(env.PR_NUMBER, [
      env.ENABLE_PROD_DEPLOY_FIA_ARBEIDSGIVER_FRONTEND, env.ENABLE_PROD_DEPLOY_LYDIA_RADGIVER_FRONTEND,
      env.ENABLE_PROD_DEPLOY_MIN_IA,
    ]);
  } else if (command === "guard") {
    await client.guard(env.EXPECTED_HEAD, execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim());
    if (env.GITHUB_STEP_SUMMARY) {
      appendFileSync(env.GITHUB_STEP_SUMMARY, `Checked deployment revision: ${env.EXPECTED_HEAD}\n\n` +
        "Nais deployment metadata records the workflow-start revision, not this checkout revision.\n");
    }
    return;
  } else {
    throw new Error("Unknown Digestabot command");
  }
  if (command === "deployment") {
    result.matrix = result.apps.map((app) => ({ app, image_key: keys[apps.indexOf(app)] }));
  }
  for (const [key, value] of Object.entries(result)) {
    appendFileSync(env.GITHUB_OUTPUT, `${key}=${typeof value === "object" ? JSON.stringify(value) : value}\n`);
  }
  if (env.GITHUB_STEP_SUMMARY) {
    let summary = result.pr_number ? `PR ${result.pr_number}\n` : "No open Digestabot PR.\n";
    if (result.head) summary += `\nSelected revision: ${result.head}\n`;
    if (result.merge_sha) summary += `\nMerged revision: ${result.merge_sha}\n`;
    if (result.apps) summary += `\nApps: ${result.apps.join(", ")}\n`;
    if (result.prod_targets?.length) {
      summary += "\nProduction deployment is enabled. Existing prod-gcp protection applies. This workflow adds no approval step.\n";
    }
    appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv[2]).catch((error) => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
