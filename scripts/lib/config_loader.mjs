import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_INITIAL_AFFECTION,
  DEFAULT_SCORING_RULES,
} from "./affection_engine.mjs";
import { SEASON_LENGTH } from "./story_engine.mjs";

export const DEFAULT_CONFIG = {
  seasonLength: SEASON_LENGTH,
  initialAffection: DEFAULT_INITIAL_AFFECTION,
  scoringRules: { ...DEFAULT_SCORING_RULES },
  extraLintRules: [],
  llm: {
    provider: "openai",
    model: "gpt-4.1-mini",
    baseUrl: "",
  },
};

export function loadLoveSimConfig({
  cwd = process.cwd(),
  configPath = "love-sim.config.json",
} = {}) {
  const fullPath = path.isAbsolute(configPath)
    ? configPath
    : path.join(cwd, configPath);

  if (!fs.existsSync(fullPath)) {
    return {
      ...DEFAULT_CONFIG,
      scoringRules: { ...DEFAULT_SCORING_RULES },
      llm: { ...DEFAULT_CONFIG.llm },
      loadedFrom: null,
    };
  }

  try {
    const raw = fs.readFileSync(fullPath, "utf8");
    const userCfg = JSON.parse(raw);

    return {
      seasonLength:
        typeof userCfg.seasonLength === "number" && userCfg.seasonLength >= 1
          ? Math.floor(userCfg.seasonLength)
          : DEFAULT_CONFIG.seasonLength,
      initialAffection:
        typeof userCfg.initialAffection === "number"
          ? Math.max(0, Math.min(100, userCfg.initialAffection))
          : DEFAULT_CONFIG.initialAffection,
      scoringRules: {
        ...DEFAULT_SCORING_RULES,
        ...(userCfg.scoringRules && typeof userCfg.scoringRules === "object"
          ? userCfg.scoringRules
          : {}),
      },
      extraLintRules: Array.isArray(userCfg.extraLintRules)
        ? userCfg.extraLintRules.filter((r) => r && r.id && r.regex && r.message)
        : [],
      llm: {
        ...DEFAULT_CONFIG.llm,
        ...(userCfg.llm && typeof userCfg.llm === "object" ? userCfg.llm : {}),
      },
      loadedFrom: fullPath,
    };
  } catch (err) {
    console.warn(
      `Failed to parse config at ${fullPath}, using defaults: ${err.message}`
    );
    return {
      ...DEFAULT_CONFIG,
      scoringRules: { ...DEFAULT_SCORING_RULES },
      llm: { ...DEFAULT_CONFIG.llm },
      loadedFrom: null,
    };
  }
}
