// `ai_step_param_unread` (warning): an ai:// step query key that no operation reads.
//
// Port of the reference's `validateAIStepParams` (AIgentFlow v2.964.0). `user_message:`, a
// top-level `content_parts` and `system:` sent nothing to the model for a year while every
// validator answered "valid". The known key set is the spec's `aiStepParams.knownParams`, which
// the reference derives from its executor schema. A key is read when it is known, ends in one of
// `readSuffixes` (`<provider>_api_key`, `<provider>_base_url`), starts with `enginePrefix`, is a
// server-owned key or a removed agentic parameter (both refused by their own rules). A
// `messageLevelParams` key is read only inside a `messages[]` entry, so at the top of the query it
// is warned with its hint. The `openOperations` (`audio`: its transcription path passes unknown
// keys to the provider) are not judged. The operation is the executor URL's LAST path segment, as
// the reference reads it. A WARNING always; the same two surfaces as server_owned_query_key.

import type { Flow } from '../types.js';
import {
  AI_STEP_PARAMS,
  MCP_STEP_PARAMS,
  REMOVED_AGENT_SURFACES,
  SERVER_OWNED_QUERY_KEYS,
} from '../spec/index.js';
import { loopSubStepsOfStep } from './processingOperations.js';
import { Issues, isRecord } from './util.js';

const KEY_QUERY = 'query';
const KEY_EXECUTOR = 'executor';
const KEY_ID = 'id';
const SCHEME_SEPARATOR = '://';
const SERVER_OWNED: ReadonlySet<string> = new Set(SERVER_OWNED_QUERY_KEYS.keys);

// A Map, so a key such as `constructor` finds no inherited entry.
const MCP_ALIASES: ReadonlyMap<string, string> = new Map(Object.entries(MCP_STEP_PARAMS.aliases));

function formatField(format: string, ...args: string[]): string {
  let i = 0;
  return format.replace(/%s/g, () => args[i++] ?? '');
}

/** The reference's splitExecutorProtocolOperation: scheme, and the last path segment. */
function schemeOperation(executor: unknown): { scheme: string; operation: string } | undefined {
  if (typeof executor !== 'string') return undefined;
  const at = executor.indexOf(SCHEME_SEPARATOR);
  if (at <= 0) return undefined;
  const scheme = executor.slice(0, at);
  const rest = executor.slice(at + SCHEME_SEPARATOR.length);
  if (rest === '') return undefined;
  const segments = rest.split('/');
  if (segments.length < 2) return { scheme, operation: '' };
  return { scheme, operation: segments[segments.length - 1] as string };
}

function keyIsRead(key: string): boolean {
  if (
    AI_STEP_PARAMS.knownParams.has(key) ||
    SERVER_OWNED.has(key) ||
    REMOVED_AGENT_SURFACES.aiParams.has(key)
  ) {
    return true;
  }
  if (AI_STEP_PARAMS.enginePrefix !== '' && key.startsWith(AI_STEP_PARAMS.enginePrefix))
    return true;
  return AI_STEP_PARAMS.readSuffixes.some((suffix) => key.endsWith(suffix));
}

function judge(
  issues: Issues,
  stepID: string,
  executor: unknown,
  query: Record<string, unknown>,
  field: (key: string) => string,
): void {
  const parsed = schemeOperation(executor);
  if (!parsed || parsed.scheme !== AI_STEP_PARAMS.scheme || parsed.operation === '') return;
  const { operation } = parsed;
  if (AI_STEP_PARAMS.openOperations.has(operation)) return;
  for (const key of Object.keys(query).sort()) {
    let suggestion: string;
    const hint = AI_STEP_PARAMS.messageLevelParams[key];
    if (hint !== undefined) {
      suggestion = hint;
    } else if (keyIsRead(key)) {
      continue;
    } else {
      const meant =
        AI_STEP_PARAMS.operationAliases[operation]?.[key] ?? AI_STEP_PARAMS.aliases[key];
      suggestion =
        meant !== undefined
          ? AI_STEP_PARAMS.aliasSuggestionFormat.replace('%s', () => meant)
          : AI_STEP_PARAMS.genericSuggestion;
    }
    issues.warn({
      field: field(key),
      message: formatField(AI_STEP_PARAMS.messageFormat, key, operation),
      code: AI_STEP_PARAMS.code,
      stepId: stepID,
      suggestion,
    });
  }
}

/**
 * `mcp_step_param_unread` (warning; reference: `validateMCPStepParams`, AIgentFlow v2.1054.0): a
 * tool's own inputs belong under `arguments`; directly under `query` they never reach the tool.
 */
function judgeMCP(
  issues: Issues,
  stepID: string,
  executor: unknown,
  query: Record<string, unknown>,
  field: (key: string) => string,
): void {
  if (schemeOperation(executor)?.scheme !== MCP_STEP_PARAMS.scheme) return;
  for (const key of Object.keys(query).sort()) {
    if (
      MCP_STEP_PARAMS.knownParams.has(key) ||
      SERVER_OWNED.has(key) ||
      key.startsWith(MCP_STEP_PARAMS.enginePrefix)
    ) {
      continue;
    }
    const meant = MCP_ALIASES.get(key);
    issues.warn({
      field: field(key),
      message: formatField(MCP_STEP_PARAMS.messageFormat, key),
      code: MCP_STEP_PARAMS.code,
      stepId: stepID,
      suggestion:
        meant !== undefined
          ? formatField(MCP_STEP_PARAMS.aliasSuggestionFormat, meant)
          : formatField(MCP_STEP_PARAMS.argumentsSuggestionFormat, key),
    });
  }
}

export function validateAIStepParams(flow: Flow, issues: Issues): void {
  eachStepQuery(flow, issues, judge);
}

export function validateMCPStepParams(flow: Flow, issues: Issues): void {
  eachStepQuery(flow, issues, judgeMCP);
}

/** Runs one judge over every step's and loop sub-step's `query:`. */
function eachStepQuery(flow: Flow, issues: Issues, judgeStep: typeof judge): void {
  const steps = flow.steps;
  if (!isRecord(steps)) return;
  for (const stepID of Object.keys(steps).sort()) {
    const step = steps[stepID];
    if (!isRecord(step)) continue;
    const raw = step as Record<string, unknown>;
    const query = raw[KEY_QUERY];
    if (isRecord(query)) {
      judgeStep(issues, stepID, raw[KEY_EXECUTOR], query as Record<string, unknown>, (key) =>
        formatField(SERVER_OWNED_QUERY_KEYS.stepFieldFormat, stepID, key),
      );
    }
    for (const sub of loopSubStepsOfStep(stepID, step)) {
      const subQuery = sub.raw[KEY_QUERY];
      if (!isRecord(subQuery)) continue;
      const subID = issues.stringOf(sub.raw, KEY_ID, sub.basePath) ?? '';
      judgeStep(issues, stepID, sub.raw[KEY_EXECUTOR], subQuery as Record<string, unknown>, (key) =>
        formatField(SERVER_OWNED_QUERY_KEYS.loopStepFieldFormat, stepID, subID, key),
      );
    }
  }
}
