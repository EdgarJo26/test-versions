#!/usr/bin/env node
/**
 * Version bump utility for M.F.H (Manual . Features . Hotfix) versioning.
 *
 * Compatible with both Frontend (package.json) and Backend (version.json)
 * via the VERSION_FILE environment variable (defaults to "package.json").
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const VALID_BUMPS = new Set(["major", "minor", "patch", "none"]);

export const LABEL_TO_BUMP = {
  "version:major": "major",
  "version:minor": "minor",
  "version:patch": "patch",
  "version:none": "none",
};

export const BUMP_META = {
  major: {
    label: "version:major",
    display: "MAJOR (Manual)",
    changelogSection: "Breaking / Manual (MAJOR)",
  },
  minor: {
    label: "version:minor",
    display: "MINOR (Features)",
    changelogSection: "Features (MINOR)",
  },
  patch: {
    label: "version:patch",
    display: "PATCH (Hotfix)",
    changelogSection: "Hotfixes (PATCH)",
  },
  none: {
    label: "version:none",
    display: "NONE (Sin incremento)",
    changelogSection: "Sin cambio de versión",
  },
};

/**
 * Parse a SemVer M.F.H string into numeric components.
 */
export function parseVersion(versionStr) {
  const clean = String(versionStr || "").trim().replace(/^v/i, "");
  const match = clean.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) {
    throw new Error(
      `Versión inválida "${versionStr}". Se esperaba formato M.F.H (ej. 1.0.0).`,
    );
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

/**
 * Compute next version following M.F.H (Manual.Features.Hotfix).
 */
export function bumpVersion(currentVersion, bump) {
  if (!VALID_BUMPS.has(bump)) {
    throw new Error(`Tipo de incremento inválido: "${bump}".`);
  }
  const { major, minor, patch } = parseVersion(currentVersion);
  switch (bump) {
    case "major":
      return `${major + 1}.0.0`;
    case "minor":
      return `${major}.${minor + 1}.0`;
    case "patch":
      return `${major}.${minor}.${patch + 1}`;
    case "none":
    default:
      return `${major}.${minor}.${patch}`;
  }
}

/**
 * Determine bump level from an array of GitHub label names.
 * Priority: major > minor > patch > none.
 * Returns null if no version:* label is present.
 */
export function resolveBumpFromLabels(labelNames = []) {
  const normalized = new Set(
    labelNames.map((l) => String(l || "").trim().toLowerCase()),
  );
  if (normalized.has("version:major")) return "major";
  if (normalized.has("version:minor")) return "minor";
  if (normalized.has("version:patch")) return "patch";
  if (normalized.has("version:none")) return "none";
  return null;
}

/**
 * Conventional-commits heuristic fallback used if AI evaluation is unavailable
 * or if a PR was merged without any version:* label.
 *
 * NOTE: Because MAJOR is manual-only by policy, breaking markers return
 * possibleMajor=true while keeping bump at "minor" so humans confirm MAJOR.
 */
export function inferFallbackBump({
  title = "",
  branch = "",
  commits = [],
  files = [],
} = {}) {
  const messages = [title, ...commits].filter(Boolean);
  const lowerBranch = String(branch || "").toLowerCase();

  let possibleMajor = false;
  let hasFeat = false;
  let hasFix = false;

  for (const msg of messages) {
    const trimmed = String(msg).trim();
    if (/^[a-z]+(\([^)]+\))?!:/i.test(trimmed) || /BREAKING CHANGE/i.test(trimmed)) {
      possibleMajor = true;
    }
    if (/^feat(\([^)]+\))?!?:/i.test(trimmed)) {
      hasFeat = true;
    } else if (/^(fix|perf|revert)(\([^)]+\))?!?:/i.test(trimmed)) {
      hasFix = true;
    }
  }

  if (lowerBranch.includes("hotfix") || lowerBranch.startsWith("fix/")) {
    hasFix = true;
  } else if (lowerBranch.startsWith("feature/") || lowerBranch.startsWith("feat/")) {
    hasFeat = true;
  }

  const nonFunctionalOnly =
    files.length > 0 &&
    files.every((f) =>
      /^(docs\/|\.github\/|tests\/|e2e\/|.*\.md$|.*\.spec\.[jt]sx?$|.*\.test\.[jt]sx?$)/i.test(
        f,
      ),
    );

  const nonFunctionalCommitsOnly =
    files.length === 0 &&
    messages.length > 0 &&
    messages.every((m) =>
      /^(docs|test|ci|style)(\([^)]+\))?:/i.test(String(m).trim()),
    );

  if (hasFeat) {
    return {
      bump: "minor",
      possibleMajor,
      reason: "Detectado tipo feat/feature por heurística de Conventional Commits.",
    };
  }
  if (hasFix) {
    return {
      bump: "patch",
      possibleMajor,
      reason: "Detectado tipo fix/hotfix por heurística de Conventional Commits.",
    };
  }
  if ((nonFunctionalOnly || nonFunctionalCommitsOnly) && !possibleMajor) {
    return {
      bump: "none",
      possibleMajor: false,
      reason: "Solo se detectaron cambios de documentación, pruebas, CI o formato.",
    };
  }
  return {
    bump: "patch",
    possibleMajor,
    reason:
      "Cambios en código fuente sin prefijo feat explícito; asignado a PATCH (Hotfix) por defecto.",
  };
}

/**
 * Read current version from a JSON file (package.json or version.json).
 */
export function readVersionFile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw);
  if (!parsed.version) {
    throw new Error(`El archivo ${filePath} no contiene el campo "version".`);
  }
  parseVersion(parsed.version);
  return { raw, version: parsed.version };
}

/**
 * Update the "version" field in a JSON file while preserving existing formatting.
 */
export function updateVersionFile(filePath, newVersion) {
  parseVersion(newVersion);
  const { raw, version: oldVersion } = readVersionFile(filePath);

  const versionRegex = /^(\s*"version"\s*:\s*)"[^"]+"/m;
  if (!versionRegex.test(raw)) {
    throw new Error(`No se encontró la línea "version" en ${filePath}.`);
  }

  const updated = raw.replace(versionRegex, `$1"${newVersion}"`);
  fs.writeFileSync(filePath, updated, "utf8");
  return { oldVersion, newVersion };
}

/**
 * Prepend a release entry to CHANGELOG.md (creating the file if needed).
 */
export function updateChangelog(
  changelogPath,
  { newVersion, bump, title, prNumber, prUrl, author, summary },
) {
  const date = new Date().toISOString().slice(0, 10);
  const meta = BUMP_META[bump] || BUMP_META.patch;
  const prRef =
    prNumber && prUrl
      ? ` ([#${prNumber}](${prUrl}))`
      : prNumber
        ? ` (#${prNumber})`
        : "";
  const authorRef = author ? ` — @${author}` : "";
  const cleanTitle = (title || "Actualización de versión").trim();
  const cleanSummary = (summary || "").trim();

  const lines = [
    `## [${newVersion}] - ${date}`,
    "",
    `### ${meta.changelogSection}`,
    `- ${cleanTitle}${prRef}${authorRef}`,
  ];
  if (cleanSummary) {
    lines.push(`  - ${cleanSummary.replace(/\r?\n+/g, " ")}`);
  }
  lines.push("");

  const entry = `${lines.join("\n")}\n`;
  const header =
    "# Changelog\n\nHistorial de versiones gestionado automáticamente bajo el esquema **M.F.H** (`Manual.Features.Hotfix`).\n\n";

  if (!fs.existsSync(changelogPath)) {
    fs.writeFileSync(changelogPath, header + entry, "utf8");
    return;
  }

  const existing = fs.readFileSync(changelogPath, "utf8");
  if (existing.includes(`## [${newVersion}]`)) {
    return;
  }

  const firstReleaseIdx = existing.indexOf("\n## [");
  if (firstReleaseIdx !== -1) {
    const updated =
      existing.slice(0, firstReleaseIdx + 1) +
      entry +
      existing.slice(firstReleaseIdx + 1);
    fs.writeFileSync(changelogPath, updated, "utf8");
  } else {
    fs.writeFileSync(changelogPath, `${existing.trimEnd()}\n\n${entry}`, "utf8");
  }
}

function setOutput(name, value) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath) return;
  const str = String(value ?? "");
  if (str.includes("\n")) {
    const delimiter = `EOF_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    fs.appendFileSync(outputPath, `${name}<<${delimiter}\n${str}\n${delimiter}\n`);
  } else {
    fs.appendFileSync(outputPath, `${name}=${str}\n`);
  }
}

function main() {
  const versionFile = path.resolve(process.env.VERSION_FILE || "package.json");
  const changelogFile = path.resolve(process.env.CHANGELOG_FILE || "CHANGELOG.md");

  let bump = (process.env.BUMP_TYPE || "").trim().toLowerCase();

  if (!bump && process.env.PR_LABELS_JSON) {
    const labels = JSON.parse(process.env.PR_LABELS_JSON);
    bump = resolveBumpFromLabels(labels) || "";
  }

  if (!bump) {
    const fallback = inferFallbackBump({
      title: process.env.PR_TITLE || "",
      branch: process.env.PR_BRANCH || "",
    });
    bump = fallback.bump;
    console.log(
      `[bump-version] No se encontró etiqueta version:*. Usando heurística: ${bump} (${fallback.reason})`,
    );
  }

  if (!VALID_BUMPS.has(bump)) {
    throw new Error(`Tipo de bump no soportado: "${bump}".`);
  }

  const { version: oldVersion } = readVersionFile(versionFile);

  if (bump === "none") {
    console.log(
      `[bump-version] Etiqueta version:none detectada. La versión se mantiene en ${oldVersion}.`,
    );
    setOutput("changed", "false");
    setOutput("bump", "none");
    setOutput("old_version", oldVersion);
    setOutput("new_version", oldVersion);
    setOutput("tag", oldVersion);
    return;
  }

  const newVersion = bumpVersion(oldVersion, bump);
  updateVersionFile(versionFile, newVersion);
  updateChangelog(changelogFile, {
    newVersion,
    bump,
    title: process.env.PR_TITLE || process.env.MANUAL_REASON || `Release ${newVersion}`,
    prNumber: process.env.PR_NUMBER || "",
    prUrl: process.env.PR_URL || "",
    author: process.env.PR_AUTHOR || process.env.GITHUB_ACTOR || "",
    summary: process.env.RELEASE_SUMMARY || "",
  });

  console.log(
    `[bump-version] Versión actualizada (${BUMP_META[bump].display}): ${oldVersion} -> ${newVersion}`,
  );
  setOutput("changed", "true");
  setOutput("bump", bump);
  setOutput("old_version", oldVersion);
  setOutput("new_version", newVersion);
  setOutput("tag", newVersion);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main();
}
