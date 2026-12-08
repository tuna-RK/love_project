import fs from "node:fs";
import path from "node:path";

const SECURITY_ESLINT_RULES = new Set([
  "no-eval",
  "no-implied-eval",
  "no-new-func",
  "no-script-url",
]);

const BUILTIN_RULES = [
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

export function runBuiltinChecks(rawDiff) {
  const addedLines = parseAddedLinesFromDiff(rawDiff);
  const findings = [];

  for (const entry of addedLines) {
    if (!CODE_FILE_EXT_PATTERN.test(entry.file)) continue;
    if (SELF_IGNORED_FILES.has(entry.file)) continue;

    const isTestOrDoc = TEST_OR_DOC_PATH_PATTERNS.some((p) => p.test(entry.file));
    const isCliScript = CLI_SCRIPT_PATH_PATTERNS.some((p) => p.test(entry.file));

    for (const rule of BUILTIN_RULES) {
      // In tests/docs, only guard against real leaked secrets or unresolved merge conflict markers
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
      if (rule.id === "builtin/any-type" && !/\.tsx?$/i.test(entry.file)) {
        continue;
      }
      if (rule.regex.test(entry.text)) {
        findings.push({
          source: "builtin",
          severity: rule.severity,
          category: rule.category,
          ruleId: rule.id,
          file: entry.file,
          line: entry.line,
          message: rule.message,
        });
      }
    }

    // Long line warning (ignore string-heavy templates and tests/docs)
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
    const absPath = fileResult.filePath || "";
    const relPath = absPath
      ? path.relative(cwd, absPath).split(path.sep).join("/")
      : "unknown";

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

export function analyzeLint({
  rawDiff = "",
  eslintReportPath = "",
  changedFiles = null,
  cwd = process.cwd(),
} = {}) {
  let eslintFindings = [];
  let hasEslintReport = false;

  if (eslintReportPath && fs.existsSync(eslintReportPath)) {
    try {
      const content = fs.readFileSync(eslintReportPath, "utf8");
      const parsed = JSON.parse(content);
      eslintFindings = parseEslintReport(parsed, { cwd, changedFiles });
      hasEslintReport = true;
    } catch (err) {
      console.warn(
        `Failed to parse ESLint report at ${eslintReportPath}: ${err.message}`
      );
    }
  }

  const builtinFindings = runBuiltinChecks(rawDiff);

  const seen = new Set();
  const eslintLineRules = new Set(
    eslintFindings.map((f) => `${f.file}:${f.line}:${f.ruleId}`)
  );
  const combined = [];

  for (const finding of [...eslintFindings, ...builtinFindings]) {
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
      ) || (changedFileCount >= 5 && distinctDirs.size >= 4 && counts.warning >= 2),
    hasTodoComment: combined.some(
      (f) => f.ruleId === "builtin/todo-fixme" || f.category === "deadline"
    ),
  };

  return {
    source: hasEslintReport ? "eslint+builtin" : "builtin",
    hasEslintReport,
    counts,
    signals,
    totalFindings: combined.length,
    findings: combined,
  };
}
