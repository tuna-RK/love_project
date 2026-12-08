import fs from "node:fs";
import path from "node:path";

const SECURITY_ESLINT_RULES = new Set([
  "no-eval",
  "no-implied-eval",
  "no-new-func",
  "no-script-url",
]);

export const DEFAULT_BUILTIN_RULES = [
  {
    id: "builtin/hardcoded-secret",
    severity: "critical",
    category: "security",
    regex:
      /(AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/,
    message: "秘密鍵またはAPIトークンの可能性がある文字列がコードに含まれています。",
  },
  {
    id: "builtin/hardcoded-credential",
    severity: "critical",
    category: "security",
    regex:
      /\b(?:password|passwd|api_?key|secret_?key|jwt_?secret|access_?token)\s*[:=]\s*["'`](?!(\$\{|\s*$|changeme|example|dummy|test|your_|xxx|<))[^"'`]{8,}["'`]/i,
    message: "認証情報・APIキー・シークレットのハードコードが疑われる記述があります。",
  },
  {
    id: "builtin/sql-injection",
    severity: "critical",
    category: "security",
    regex:
      /(?:SELECT|INSERT|UPDATE|DELETE)\b[^\n]*(?:\$\{[^}]+\}|["']\s*\+\s*[A-Za-z_$])/i,
    message: "文字列結合によるSQL組み立てが検出されました（SQLインジェクションのリスクがあります）。",
  },
  {
    id: "builtin/plaintext-password",
    severity: "critical",
    category: "security",
    regex:
      /\b(?:password|passwd)\s*===?\s*[A-Za-z0-9_$.]+\.(?:password|passwd)\b|\b[A-Za-z0-9_$.]+\.(?:password|passwd)\s*===?\s*(?:password|passwd)\b/i,
    message: "パスワードの平文比較が検出されました（ハッシュ化＋安全な比較関数を使用してください）。",
  },
  {
    id: "builtin/dangerous-eval",
    severity: "critical",
    category: "security",
    regex: /\b(?:eval|Function)\s*\(|\.\s*innerHTML\s*=/,
    message: "コードインジェクションやXSSの原因になりうる危険なAPI（eval / new Function / innerHTML）が使用されています。",
  },
  {
    id: "builtin/merge-conflict-marker",
    severity: "error",
    category: "deathmarch",
    regex: /^(<{7}\s|={7}$|>{7}\s)/,
    message: "未解決のGitマージコンフリクトマーカーが残っています。",
  },
  {
    id: "builtin/debugger-statement",
    severity: "error",
    category: "general",
    regex: /^\s*debugger\s*;?\s*$/,
    message: "デバッグ用の `debugger` 文が残っています。",
  },
  {
    id: "builtin/empty-catch",
    severity: "error",
    category: "deathmarch",
    regex: /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/,
    message: "空の `catch` ブロックで例外が握りつぶされています。",
  },
  {
    id: "builtin/console-log",
    severity: "warning",
    category: "general",
    regex: /\bconsole\.log\s*\(/,
    message: "デバッグ用の `console.log` が残っています（意図した出力か確認してください）。",
  },
  {
    id: "builtin/todo-fixme",
    severity: "warning",
    category: "deadline",
    regex: /\/\/\s*(?:TODO|FIXME|HACK)\b|#\s*(?:TODO|FIXME|HACK)\b/i,
    message: "未解決の `TODO` / `FIXME` / `HACK` コメントが追加されています。",
  },
  {
    id: "builtin/any-type",
    severity: "warning",
    category: "deathmarch",
    regex: /(?::\s*any\b|\bas\s+any\b)/,
    fileFilter: (file) => /\.tsx?$/i.test(file),
    message: "TypeScript の `any` 型が使用されています。より具体的な型を検討してください。",
  },
  {
    id: "builtin/deep-relative-import",
    severity: "warning",
    category: "dependency",
    regex: /(?:import\s+[^\n]*from\s+|require\s*\()\s*["'](?:\.\.\/){3,}/,
    message: "深い相対パス参照（`../../../` 以上）が検出されました。モジュール境界や依存関係の整理を検討してください。",
  },
];

const TEST_OR_DOC_PATH_PATTERNS = [
  /(^|\/)(tests?|__tests__|specs?)\//i,
  /\.(test|spec)\.[a-z0-9]+$/i,
  /\.md$/i,
];

const CLI_SCRIPT_PATH_PATTERNS = [/^scripts\//i, /^bin\//i];

const SELF_IGNORED_FILES = new Set([
  "scripts/lib/lint_analyzer.mjs",
  "scripts/lib/prompt_builder.mjs",
  "scripts/lib/story_engine.mjs",
]);

const CODE_FILE_EXT_PATTERN =
  /\.(?:[cm]?[jt]sx?|py|rb|go|rs|java|kt|php|cs|cpp|c|h|sh|yml|yaml|json)$/i;

export function parseAddedLinesFromDiff(rawDiff) {
  const entries = [];
  let currentFile = null;
  let currentLine = 0;

  for (const line of (rawDiff || "").split("\n")) {
    if (line.startsWith("+++ b/")) {
      currentFile = line.slice(6).trim();
      continue;
    }
    if (line.startsWith("+++ /dev/null")) {
      currentFile = null;
      continue;
    }
    const hunkMatch = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunkMatch) {
      currentLine = Number.parseInt(hunkMatch[1], 10);
      continue;
    }
    if (!currentFile) continue;

    if (line.startsWith("+") && !line.startsWith("+++")) {
      entries.push({
        file: currentFile,
        line: currentLine,
        text: line.slice(1),
      });
      currentLine += 1;
    } else if (!line.startsWith("-")) {
      currentLine += 1;
    }
  }

  return entries;
}

export function runBuiltinChecks(rawDiff, { extraRules = [] } = {}) {
  const addedLines = parseAddedLinesFromDiff(rawDiff);
  const rules = [...DEFAULT_BUILTIN_RULES, ...extraRules];
  const findings = [];

  for (const entry of addedLines) {
    if (!CODE_FILE_EXT_PATTERN.test(entry.file)) continue;
    if (SELF_IGNORED_FILES.has(entry.file)) continue;

    const isTestOrDoc = TEST_OR_DOC_PATH_PATTERNS.some((p) => p.test(entry.file));
    const isCliScript = CLI_SCRIPT_PATH_PATTERNS.some((p) => p.test(entry.file));

    for (const rule of rules) {
      if (
        isTestOrDoc &&
        rule.id !== "builtin/hardcoded-secret" &&
        rule.id !== "builtin/merge-conflict-marker"
      ) {
        continue;
      }
      if (isCliScript && rule.id === "builtin/console-log") {
        continue;
      }
      if (typeof rule.fileFilter === "function" && !rule.fileFilter(entry.file)) {
        continue;
      }
      const regex =
        rule.regex instanceof RegExp ? rule.regex : new RegExp(rule.regex);
      if (regex.test(entry.text)) {
        findings.push({
          source: "builtin",
          severity: rule.severity || "warning",
          category: rule.category || "general",
          ruleId: rule.id,
          file: entry.file,
          line: entry.line,
          message: rule.message,
        });
      }
    }

    const trimmed = entry.text.trim();
    const isStringOrCommentLine =
      /^["'`]/.test(trimmed) || /^\/\//.test(trimmed) || /^\*/.test(trimmed);
    if (!isTestOrDoc && !isStringOrCommentLine && entry.text.length > 160) {
      findings.push({
        source: "builtin",
        severity: "warning",
        category: "general",
        ruleId: "builtin/long-line",
        file: entry.file,
        line: entry.line,
        message: `1行が ${entry.text.length} 文字あり可読性が低下しています（目安: 160文字以内）。`,
      });
    }
  }

  return findings;
}

function toRepoRelativePath(absOrRelPath, cwd) {
  if (!absOrRelPath) return "unknown";
  if (!path.isAbsolute(absOrRelPath)) {
    return absOrRelPath.split(path.sep).join("/");
  }
  return path.relative(cwd, absOrRelPath).split(path.sep).join("/");
}

export function parseEslintReport(
  reportJson,
  { cwd = process.cwd(), changedFiles = null } = {}
) {
  if (!Array.isArray(reportJson)) return [];
  const changedSet = changedFiles
    ? new Set(changedFiles.map((f) => f.path || f))
    : null;
  const findings = [];

  for (const fileResult of reportJson) {
    const relPath = toRepoRelativePath(fileResult.filePath, cwd);
    if (changedSet && changedSet.size > 0 && !changedSet.has(relPath)) {
      continue;
    }

    for (const msg of fileResult.messages || []) {
      const ruleId = msg.ruleId || "eslint/syntax";
      let severity = msg.severity >= 2 ? "error" : "warning";
      let category = "general";

      if (
        SECURITY_ESLINT_RULES.has(ruleId) ||
        ruleId.startsWith("security/") ||
        ruleId.includes("no-secrets")
      ) {
        severity = "critical";
        category = "security";
      } else if (
        ruleId.includes("no-explicit-any") ||
        ruleId === "no-empty"
      ) {
        category = "deathmarch";
      } else if (ruleId === "no-warning-comments") {
        category = "deadline";
      } else if (ruleId === "import/no-cycle") {
        category = "dependency";
      }

      findings.push({
        source: "eslint",
        severity,
        category,
        ruleId,
        file: relPath,
        line: msg.line || 1,
        message: msg.message || "ESLint violation",
      });
    }
  }

  return findings;
}

export function parseRuffReport(
  reportJson,
  { cwd = process.cwd(), changedFiles = null } = {}
) {
  if (!Array.isArray(reportJson)) return [];
  const changedSet = changedFiles
    ? new Set(changedFiles.map((f) => f.path || f))
    : null;
  const findings = [];

  for (const item of reportJson) {
    const relPath = toRepoRelativePath(item.filename, cwd);
    if (changedSet && changedSet.size > 0 && !changedSet.has(relPath)) {
      continue;
    }

    const code = item.code || "ruff/lint";
    let severity = "warning";
    let category = "general";
    if (code.startsWith("S")) {
      severity = "critical";
      category = "security";
    } else if (code.startsWith("E9") || code.startsWith("F") || code === "B006") {
      severity = "error";
    }

    findings.push({
      source: "ruff",
      severity,
      category,
      ruleId: `ruff/${code}`,
      file: relPath,
      line: item.location?.row || 1,
      message: item.message || `Ruff violation (${code})`,
    });
  }

  return findings;
}

export function parseBiomeReport(
  reportJson,
  { cwd = process.cwd(), changedFiles = null } = {}
) {
  const diagnostics = Array.isArray(reportJson?.diagnostics)
    ? reportJson.diagnostics
    : [];
  const changedSet = changedFiles
    ? new Set(changedFiles.map((f) => f.path || f))
    : null;
  const findings = [];

  for (const diag of diagnostics) {
    const rawPath = diag.location?.path?.file || diag.location?.path || "";
    const relPath = toRepoRelativePath(rawPath, cwd);
    if (changedSet && changedSet.size > 0 && !changedSet.has(relPath)) {
      continue;
    }

    const ruleId = diag.category || "biome/lint";
    let severity = diag.severity === "error" || diag.severity === "fatal" ? "error" : "warning";
    let category = "general";
    if (ruleId.includes("security") || ruleId.includes("noDangerouslySetInnerHtml")) {
      severity = "critical";
      category = "security";
    } else if (ruleId.includes("noExplicitAny")) {
      category = "deathmarch";
    }

    findings.push({
      source: "biome",
      severity,
      category,
      ruleId,
      file: relPath,
      line: diag.location?.span?.[0] || 1,
      message: diag.description || diag.message || "Biome diagnostic",
    });
  }

  return findings;
}

// Extensible adapter registry so new linters can be registered without modifying core logic
const LINT_ADAPTERS = new Map([
  ["eslint", parseEslintReport],
  ["ruff", parseRuffReport],
  ["biome", parseBiomeReport],
]);

export function registerLintAdapter(name, parserFn) {
  if (!name || typeof parserFn !== "function") {
    throw new Error("Lint adapter requires a name and parser function.");
  }
  LINT_ADAPTERS.set(name, parserFn);
}

export function getRegisteredLintAdapters() {
  return Array.from(LINT_ADAPTERS.keys());
}

export function analyzeLint({
  rawDiff = "",
  eslintReportPath = "",
  reports = {},
  changedFiles = null,
  extraRules = [],
  cwd = process.cwd(),
} = {}) {
  const reportPaths = {
    ...(eslintReportPath ? { eslint: eslintReportPath } : {}),
    ...reports,
  };

  const externalFindings = [];
  const activeAdapters = [];

  for (const [adapterName, reportPath] of Object.entries(reportPaths)) {
    if (!reportPath || !fs.existsSync(reportPath)) continue;
    const parser = LINT_ADAPTERS.get(adapterName);
    if (!parser) {
      console.warn(`No lint adapter registered for "${adapterName}".`);
      continue;
    }
    try {
      const content = fs.readFileSync(reportPath, "utf8");
      const parsed = JSON.parse(content);
      const items = parser(parsed, { cwd, changedFiles });
      externalFindings.push(...items);
      activeAdapters.push(adapterName);
    } catch (err) {
      console.warn(
        `Failed to parse ${adapterName} report at ${reportPath}: ${err.message}`
      );
    }
  }

  const builtinFindings = runBuiltinChecks(rawDiff, { extraRules });

  const seen = new Set();
  const eslintLineRules = new Set(
    externalFindings.map((f) => `${f.file}:${f.line}:${f.ruleId}`)
  );
  const combined = [];

  for (const finding of [...externalFindings, ...builtinFindings]) {
    if (
      finding.source === "builtin" &&
      ((finding.ruleId === "builtin/console-log" &&
        eslintLineRules.has(`${finding.file}:${finding.line}:no-console`)) ||
        (finding.ruleId === "builtin/debugger-statement" &&
          eslintLineRules.has(`${finding.file}:${finding.line}:no-debugger`)) ||
        (finding.ruleId === "builtin/dangerous-eval" &&
          eslintLineRules.has(`${finding.file}:${finding.line}:no-eval`)))
    ) {
      continue;
    }

    const key = `${finding.file}:${finding.line}:${finding.ruleId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(finding);
  }

  const severityOrder = { critical: 0, error: 1, warning: 2 };
  combined.sort(
    (a, b) =>
      (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9) ||
      a.file.localeCompare(b.file) ||
      a.line - b.line
  );

  const counts = {
    critical: combined.filter((f) => f.severity === "critical").length,
    error: combined.filter((f) => f.severity === "error").length,
    warning: combined.filter((f) => f.severity === "warning").length,
  };

  const changedFileCount = Array.isArray(changedFiles) ? changedFiles.length : 0;
  const distinctDirs = new Set(
    (changedFiles || []).map((f) => path.dirname(f.path || f))
  );

  const signals = {
    hasSecurityIncident: combined.some(
      (f) => f.severity === "critical" || f.category === "security"
    ),
    hasAnyOrEmptyCatch: combined.some(
      (f) =>
        f.ruleId === "builtin/any-type" ||
        f.ruleId === "builtin/empty-catch" ||
        f.ruleId === "builtin/merge-conflict-marker" ||
        f.category === "deathmarch"
    ),
    hasDependencyTangle:
      combined.some(
        (f) =>
          f.ruleId === "builtin/deep-relative-import" ||
          f.category === "dependency" ||
          f.ruleId === "import/no-cycle"
      ) ||
      (changedFileCount >= 5 && distinctDirs.size >= 4 && counts.warning >= 2),
    hasTodoComment: combined.some(
      (f) => f.ruleId === "builtin/todo-fixme" || f.category === "deadline"
    ),
  };

  const sourceLabel =
    activeAdapters.length > 0
      ? `${activeAdapters.join("+")}+builtin`
      : "builtin";

  return {
    source: sourceLabel,
    activeAdapters,
    hasEslintReport: activeAdapters.includes("eslint"),
    hasExternalLinter: activeAdapters.length > 0,
    counts,
    signals,
    totalFindings: combined.length,
    findings: combined,
  };
}
