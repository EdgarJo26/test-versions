#!/usr/bin/env node
/**
 * AI PR Version Evaluator using GitHub Models (models.github.ai).
 *
 * Versioning policy: M.F.H (Manual . Features . Hotfix)
 *  - M (major): Manual only for now. AI detects and alerts on possible breaking /
 *               Back<->Front contract incompatibilities, and respects manual
 *               `version:major` labels without overwriting them.
 *  - F (minor): New features or backward-compatible functional changes.
 *  - H (patch): Bug fixes / hotfixes.
 *  - none:      Non-functional changes only (docs, tests, CI, formatting).
 */

import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  BUMP_META,
  bumpVersion,
  inferFallbackBump,
  readVersionFile,
} from "./bump-version.mjs";

export const COMMENT_MARKER = "<!-- ai-version-evaluator -->";

export const VERSION_LABELS = [
  {
    name: "version:major",
    color: "d73a4a",
    description:
      "MAJOR (Manual) - Cambio incompatible / breaking change Back<->Front (M.0.0)",
  },
  {
    name: "version:minor",
    color: "0e8a16",
    description:
      "MINOR (Features) - Nueva funcionalidad o cambio funcional compatible (m.F.0)",
  },
  {
    name: "version:patch",
    color: "fbca04",
    description: "PATCH (Hotfix) - Corrección de errores o hotfix (m.f.H)",
  },
  {
    name: "version:none",
    color: "cfd3d7",
    description:
      "Sin incremento de versión (solo docs, tests, CI o formato sin impacto)",
  },
];

const IGNORED_DIFF_PATTERNS = [
  /(^|\/)pnpm-lock\.yaml$/i,
  /(^|\/)package-lock\.json$/i,
  /(^|\/)yarn\.lock$/i,
  /(^|\/)composer\.lock$/i,
  /(^|\/)dist\//i,
  /\.snap$/i,
  /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|eot|pdf|zip)$/i,
];

const MAX_DIFF_CHARS = 24000;
const MAX_PATCH_PER_FILE = 3000;

/**
 * Build a compact, token-safe diff summary from GitHub's PR files list.
 */
export function buildFilteredDiff(files = []) {
  const included = [];
  const omitted = [];
  let totalChars = 0;

  for (const file of files) {
    const filename = file.filename || "";
    if (IGNORED_DIFF_PATTERNS.some((re) => re.test(filename))) {
      omitted.push(filename);
      continue;
    }

    const header = `--- ${filename} (${file.status}, +${file.additions}/-${file.deletions}) ---`;
    const rawPatch = file.patch || "(sin diff textual disponible)";
    const patch =
      rawPatch.length > MAX_PATCH_PER_FILE
        ? `${rawPatch.slice(0, MAX_PATCH_PER_FILE)}\n... [truncado]`
        : rawPatch;

    const block = `${header}\n${patch}\n`;
    if (totalChars + block.length > MAX_DIFF_CHARS) {
      included.push(
        `${header}\n... [omitido por límite de tamaño del prompt]\n`,
      );
      continue;
    }

    included.push(block);
    totalChars += block.length;
  }

  return {
    diffText: included.join("\n"),
    omittedFiles: omitted,
    changedFileNames: files.map((f) => f.filename),
  };
}

/**
 * Detect if the PR manually modifies the "version" field inside the version file.
 */
export function detectManualVersionEdit(files = [], versionFileRel = "package.json") {
  const normalizedTarget = versionFileRel.replace(/^\.\//, "");
  const match = files.find((f) => f.filename === normalizedTarget);
  if (!match || !match.patch) return false;
  return /^[+-]\s*"version"\s*:/m.test(match.patch);
}

/**
 * Construct system + user messages for GitHub Models.
 */
export function buildPromptMessages({
  repoType = "frontend",
  baseBranch = "main",
  currentVersion,
  prTitle,
  prBody,
  branch,
  commits = [],
  diffText = "",
  omittedFiles = [],
}) {
  const contractFocus =
    repoType === "backend"
      ? "rutas/endpoints (routes/), validaciones (Requests/), respuestas JSON (Resources/Controllers), migraciones destructivas, autenticación y permisos"
      : "servicios/clientes HTTP (axios/API), payloads y tipos de request/response, manejo de sesión/localStorage/caché, rutas y dependencias de nuevos endpoints del backend";

  const systemPrompt = `Eres un ingeniero DevOps experto en versionado semántico para el equipo de Begento.
El proyecto usa el esquema M.F.H (Manual.Features.Hotfix) sobre la rama ${baseBranch}:
- M (major): INCREMENTO MANUAL por ahora. NUNCA devuelvas "bump": "major". Si detectas un posible breaking change o incompatibilidad entre Back y Front, marca "possible_major": true y explica el riesgo en "breaking_reason", eligiendo "minor" o "patch" en "bump" como valor seguro provisional.
- F (minor): Nuevas funcionalidades, nuevos módulos/vistas/componentes, nuevas capacidades o cambios funcionales retrocompatibles.
- H (patch): Correcciones de bugs, hotfixes, ajustes visuales menores, correcciones de validaciones, parches de seguridad o mejoras de rendimiento.
- none: Exclusivamente cambios sin impacto funcional en producción (solo documentación, tests unitarios/e2e, workflows de CI, configuración de linters o formato).

Pon especial atención a cambios de contrato Back <-> Front en: ${contractFocus}.

Responde ÚNICAMENTE con un objeto JSON válido con exactamente esta estructura:
{
  "bump": "minor" | "patch" | "none",
  "possible_major": boolean,
  "api_contract_impact": boolean,
  "summary": "Resumen breve en español (máx 2 frases) de qué hace el PR",
  "reason": "Justificación clara en español de por qué corresponde ese incremento",
  "breaking_reason": "Explicación del riesgo de incompatibilidad Back<->Front si possible_major o api_contract_impact es true; cadena vacía si no aplica",
  "highlights": ["Lista corta de 1 a 4 cambios clave en español"]
}`;

  const MAX_COMMITS = 50;
  const shownCommits = commits.slice(0, MAX_COMMITS);
  const extraCommitsNote =
    commits.length > MAX_COMMITS
      ? `\n- ... y ${commits.length - MAX_COMMITS} commits más`
      : "";
  const commitList =
    shownCommits.length > 0
      ? `${shownCommits.map((c) => `- ${c}`).join("\n")}${extraCommitsNote}`
      : "(sin commits)";

  const userPrompt = `Analiza este Pull Request (versión actual: ${currentVersion}):

Título del PR: ${prTitle || "(sin título)"}
Rama origen: ${branch || "(desconocida)"}
Descripción del PR:
${(prBody || "(sin descripción)").slice(0, 3000)}

Commits:
${commitList}

Archivos omitidos del diff (lockfiles/binarios): ${omittedFiles.length > 0 ? omittedFiles.join(", ") : "ninguno"}

Diff de archivos modificados:
${diffText || "(sin cambios)"}`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
}

/**
 * Safely parse and normalize the JSON returned by the LLM.
 */
export function normalizeEvaluation(rawContent) {
  let text = String(rawContent || "").trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    text = fenced[1].trim();
  }

  const parsed = JSON.parse(text);
  const rawBump = String(parsed.bump || "patch").toLowerCase().trim();

  // Enforce manual-only policy for MAJOR
  const requestedMajor = rawBump === "major";
  const bump =
    rawBump === "minor" || rawBump === "patch" || rawBump === "none"
      ? rawBump
      : requestedMajor
        ? "minor"
        : "patch";

  return {
    bump,
    possibleMajor: Boolean(parsed.possible_major) || requestedMajor,
    apiContractImpact: Boolean(parsed.api_contract_impact),
    summary: String(parsed.summary || "").trim(),
    reason: String(parsed.reason || "").trim(),
    breakingReason: String(parsed.breaking_reason || "").trim(),
    highlights: Array.isArray(parsed.highlights)
      ? parsed.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 5)
      : [],
  };
}

/**
 * Build the sticky Markdown comment posted on the PR.
 */
export function buildPrComment({
  baseBranch = "main",
  currentVersion,
  effectiveBump,
  aiResult,
  manualMajorActive,
  manualVersionEdited = false,
  versionFile = "package.json",
  usedFallback,
  modelName,
}) {
  const proposedVersion = bumpVersion(currentVersion, effectiveBump);
  const meta = BUMP_META[effectiveBump] || BUMP_META.patch;

  const versionDisplay =
    effectiveBump === "none"
      ? `\`${currentVersion}\` *(sin cambios)*`
      : `\`${currentVersion}\` → **\`${proposedVersion}\`**`;

  const sourceText = usedFallback
    ? "Heurística Conventional Commits *(fallback)*"
    : `GitHub Models (\`${modelName}\`)`;

  const lines = [
    COMMENT_MARKER,
    "## 🤖 Evaluación automática de versión (`M.F.H`)",
    "",
    "| Campo | Valor |",
    "| :--- | :--- |",
    `| **Esquema** | \`Manual . Features . Hotfix\` |`,
    `| **Versión propuesta** | ${versionDisplay} |`,
    `| **Incremento aplicado** | \`${meta.label}\` — **${meta.display}** |`,
    `| **Evaluado por** | ${sourceText} |`,
    "",
  ];

  if (manualVersionEdited) {
    lines.push(
      "> [!CAUTION]",
      `> 🛑 **Edición manual detectada en \`${versionFile}\`**: Este PR modifica manualmente el campo \`"version"\`. Revierte ese cambio antes de hacer merge para evitar un doble incremento de versión al ejecutarse el workflow de release.`,
      "",
    );
  }

  if (manualMajorActive) {
    lines.push(
      "> [!IMPORTANT]",
      "> 🔒 **Override manual activo (`version:major`)**: Se respetó la etiqueta `version:major` asignada manualmente. La evaluación automática no la sobrescribirá.",
      "",
    );
  } else if (aiResult.possibleMajor || aiResult.apiContractImpact) {
    lines.push(
      "> [!WARNING]",
      "> ⚠️ **Posible impacto de compatibilidad Back ↔ Front / Breaking Change detectado**",
      `> ${aiResult.breakingReason || "Se detectaron cambios que podrían afectar el contrato entre Backend y Frontend."}`,
      ">",
      "> El incremento **MAJOR (Manual)** no se aplica automáticamente. Si confirmas que este PR rompe compatibilidad con la versión anterior, cambia la etiqueta del PR a **`version:major`** antes de hacer merge.",
      "",
    );
  }

  if (aiResult.summary) {
    lines.push(`**Resumen:** ${aiResult.summary}`, "");
  }

  if (aiResult.reason) {
    lines.push(`**Justificación:** ${aiResult.reason}`, "");
  }

  if (aiResult.highlights && aiResult.highlights.length > 0) {
    lines.push("**Cambios relevantes:**");
    for (const item of aiResult.highlights) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }

  lines.push(
    "<details>",
    "<summary>⚙️ Cómo cambiar la decisión antes de hacer merge</summary>",
    "",
    `El bump de versión se ejecuta automáticamente al hacer **merge a \`${baseBranch}\`** usando la etiqueta final del PR:`,
    "- `version:major` → **Manual (`M.0.0`)**: Cambios grandes incompatibles entre Back y Front (solo asignación manual).",
    "- `version:minor` → **Features (`m.F.0`)**: Nuevas funciones o cambios funcionales compatibles.",
    "- `version:patch` → **Hotfix (`m.f.H`)**: Correcciones y hotfixes.",
    "- `version:none` → **Sin incremento**: Solo docs, tests o CI.",
    "",
    "Para anular la sugerencia de la IA, simplemente reemplaza la etiqueta `version:*` del PR antes de hacer merge. *(Nota: si empujas nuevos commits tras cambiar manualmente `minor`/`patch`/`none`, el evaluador volverá a ejecutarse; `version:major` nunca se sobrescribe.)*",
    "</details>",
  );

  return lines.join("\n");
}

async function githubRequest(apiPath, { method = "GET", body, token } = {}) {
  const url = apiPath.startsWith("http")
    ? apiPath
    : `https://api.github.com${apiPath}`;
  const res = await fetch(url, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const errText = await res.text();
    const error = new Error(`GitHub API ${method} ${apiPath} (${res.status}): ${errText}`);
    error.status = res.status;
    throw error;
  }

  if (res.status === 204) return null;
  return res.json();
}

async function fetchAllPages(basePath, token) {
  const results = [];
  for (let page = 1; page <= 5; page += 1) {
    const sep = basePath.includes("?") ? "&" : "?";
    const items = await githubRequest(
      `${basePath}${sep}per_page=100&page=${page}`,
      { token },
    );
    if (!Array.isArray(items) || items.length === 0) break;
    results.push(...items);
    if (items.length < 100) break;
  }
  return results;
}

async function ensureVersionLabels(owner, repo, token) {
  for (const label of VERSION_LABELS) {
    try {
      await githubRequest(`/repos/${owner}/${repo}/labels`, {
        method: "POST",
        body: label,
        token,
      });
    } catch (err) {
      // 422 means the label already exists
      if (err.status !== 422) {
        console.warn(`[ai-version] No se pudo asegurar label ${label.name}: ${err.message}`);
      }
    }
  }
}

async function callGitHubModels({ messages, model, token }) {
  const res = await fetch("https://models.github.ai/inference/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.1,
      max_tokens: 700,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub Models HTTP ${res.status}: ${body}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("GitHub Models devolvió una respuesta vacía.");
  }
  return normalizeEvaluation(content);
}

async function syncPrLabels({ owner, repo, prNumber, existingLabels, targetLabel, token }) {
  const versionLabelNames = new Set(VERSION_LABELS.map((l) => l.name.toLowerCase()));
  const currentNames = existingLabels.map((l) => l.name);
  const targetLower = targetLabel.toLowerCase();

  // Never overwrite manual version:major
  if (currentNames.some((n) => n.toLowerCase() === "version:major")) {
    return;
  }

  for (const name of currentNames) {
    const lower = name.toLowerCase();
    if (versionLabelNames.has(lower) && lower !== targetLower) {
      try {
        await githubRequest(
          `/repos/${owner}/${repo}/issues/${prNumber}/labels/${encodeURIComponent(name)}`,
          { method: "DELETE", token },
        );
      } catch (err) {
        if (err.status !== 404) {
          console.warn(`[ai-version] Error quitando label ${name}: ${err.message}`);
        }
      }
    }
  }

  if (!currentNames.some((n) => n.toLowerCase() === targetLower)) {
    await githubRequest(`/repos/${owner}/${repo}/issues/${prNumber}/labels`, {
      method: "POST",
      body: { labels: [targetLabel] },
      token,
    });
  }
}

async function upsertPrComment({ owner, repo, prNumber, body, token }) {
  const comments = await fetchAllPages(
    `/repos/${owner}/${repo}/issues/${prNumber}/comments`,
    token,
  );
  const existing = comments.find(
    (c) => typeof c.body === "string" && c.body.includes(COMMENT_MARKER),
  );

  if (existing) {
    await githubRequest(`/repos/${owner}/${repo}/issues/comments/${existing.id}`, {
      method: "PATCH",
      body: { body },
      token,
    });
  } else {
    await githubRequest(`/repos/${owner}/${repo}/issues/${prNumber}/comments`, {
      method: "POST",
      body: { body },
      token,
    });
  }
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  const repository = process.env.GITHUB_REPOSITORY || "";
  const prNumber = process.env.PR_NUMBER;
  const model = process.env.AI_VERSION_MODEL || "openai/gpt-4.1-mini";
  const repoType = process.env.REPO_TYPE || "frontend";
  const versionFile = path.resolve(process.env.VERSION_FILE || "package.json");

  if (!token || !repository || !prNumber) {
    throw new Error(
      "Variables requeridas faltantes: GITHUB_TOKEN, GITHUB_REPOSITORY y PR_NUMBER.",
    );
  }

  const [owner, repo] = repository.split("/");
  const versionFileRel = process.env.VERSION_FILE || "package.json";

  await ensureVersionLabels(owner, repo, token);

  const [pr, commitsRaw, filesRaw] = await Promise.all([
    githubRequest(`/repos/${owner}/${repo}/pulls/${prNumber}`, { token }),
    fetchAllPages(`/repos/${owner}/${repo}/pulls/${prNumber}/commits`, token),
    fetchAllPages(`/repos/${owner}/${repo}/pulls/${prNumber}/files`, token),
  ]);

  // Read current version from the PR base branch (e.g. main) so stale feature branches
  // still show the accurate next version; fall back to local workspace file if needed.
  const baseBranch = pr.base?.ref || process.env.BASE_BRANCH || "main";
  const encodedVersionPath = versionFileRel
    .replace(/^\.\//, "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
  let currentVersion;
  try {
    const baseFile = await githubRequest(
      `/repos/${owner}/${repo}/contents/${encodedVersionPath}?ref=${encodeURIComponent(baseBranch)}`,
      { token },
    );
    const decoded = Buffer.from(baseFile.content, "base64").toString("utf8");
    const parsed = JSON.parse(decoded);
    currentVersion = parsed.version;
  } catch {
    currentVersion = readVersionFile(versionFile).version;
  }

  const commitMessages = commitsRaw
    .map((c) => c?.commit?.message?.split("\n")[0])
    .filter(Boolean);

  const { diffText, omittedFiles, changedFileNames } = buildFilteredDiff(filesRaw);
  const manualVersionEdited = detectManualVersionEdit(filesRaw, versionFileRel);

  const existingLabels = pr.labels || [];
  const manualMajorActive = existingLabels.some(
    (l) => l.name.toLowerCase() === "version:major",
  );

  let aiResult;
  let usedFallback = false;

  try {
    const messages = buildPromptMessages({
      repoType,
      baseBranch,
      currentVersion,
      prTitle: pr.title,
      prBody: pr.body,
      branch: pr.head?.ref,
      commits: commitMessages,
      diffText,
      omittedFiles,
    });

    aiResult = await callGitHubModels({ messages, model, token });
  } catch (err) {
    console.warn(
      `[ai-version] GitHub Models falló (${err.message}). Aplicando heurística fallback.`,
    );
    usedFallback = true;
    const fallback = inferFallbackBump({
      title: pr.title,
      branch: pr.head?.ref,
      commits: commitMessages,
      files: changedFileNames,
    });
    aiResult = {
      bump: fallback.bump,
      possibleMajor: fallback.possibleMajor,
      apiContractImpact: fallback.possibleMajor,
      summary: pr.title || "Evaluación por heurística de commits.",
      reason: fallback.reason,
      breakingReason: fallback.possibleMajor
        ? "Se detectó un indicador de BREAKING CHANGE en el título o commits."
        : "",
      highlights: [],
    };
  }

  const effectiveBump = manualMajorActive ? "major" : aiResult.bump;
  const targetLabel = BUMP_META[effectiveBump].label;

  await syncPrLabels({
    owner,
    repo,
    prNumber,
    existingLabels,
    targetLabel,
    token,
  });

  const commentBody = buildPrComment({
    baseBranch,
    currentVersion,
    effectiveBump,
    aiResult,
    manualMajorActive,
    manualVersionEdited,
    versionFile: versionFileRel,
    usedFallback,
    modelName: model,
  });

  await upsertPrComment({
    owner,
    repo,
    prNumber,
    body: commentBody,
    token,
  });

  console.log(
    `[ai-version] PR #${prNumber} evaluado: ${currentVersion} -> ${bumpVersion(currentVersion, effectiveBump)} (${targetLabel})`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main().catch((err) => {
    console.error("[ai-version] Error fatal:", err);
    process.exit(1);
  });
}
