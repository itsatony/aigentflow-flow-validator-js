// `human_answer_field` (warning): a human step's answer read under a key no
// answer door commits.
//
// Every door a person answers a human step through commits the same envelope:
// `response`, plus `comments` when they wrote one and `timed_out` when a
// default_response was applied. Nothing else. A flow that reads any other key
// gets "<no value>" with no error at all: a demo flow read
// `.step.response.content` on a human step, the answer rendered `<no value>`, a
// guard ran atoi over it and the run could not continue. Two sites are judged:
//
//   - `.data.<h>.<x>` in any step's template, where h is a human step, and
//   - `.step.response.<x>` in h's OWN `next:` conditions and `post_processing`,
//     the two places where `.step.response` is the answer.
//
// Reference: humanAnswerFieldWarnings (validation.humananswer.go). Scope and
// limits: PARITY.md, package 0.34.0.

import type { Flow } from '../types.js';
import { HUMAN_ANSWER_FIELD } from '../spec/index.js';
import { rootFieldChains } from '../template/gotmpl-fields.js';
import { type Issues, goQuote, isRecord, isString } from './util.js';

const DATA_ROOT = 'data';
const STEP_ROOT = 'step';
const RESPONSE_KEY = 'response';
/** A chain needs a root, a step (or `response`) and the key read. */
const MIN_CHAIN = 3;

/** What one answer step commits, and the finding's advice for it. */
export interface AnswerKind {
  readonly keys: ReadonlySet<string>;
  readonly suggestionFormat: string;
}

const HUMAN_KIND: AnswerKind = {
  keys: HUMAN_ANSWER_FIELD.answerKeys,
  suggestionFormat: HUMAN_ANSWER_FIELD.suggestionFormat,
};
const MESSENGER_KIND: AnswerKind = {
  keys: HUMAN_ANSWER_FIELD.messengerAnswer.answerKeys,
  suggestionFormat: HUMAN_ANSWER_FIELD.messengerAnswer.suggestionFormat,
};

/**
 * A messenger step that parks for a person's answer: the scheme, and an operation
 * (the URL's LAST path segment, as the reference reads it) in `operations`. Its
 * answer REPLACES the parked output (spec 2.966.0).
 */
function isMessengerAnswerStep(executor: string): boolean {
  const at = executor.indexOf('://');
  if (at <= 0) return false;
  const rest = executor.slice(at + 3);
  if (rest === '') return false;
  const segments = rest.split('/');
  if (segments.length < 2) return false;
  return (
    executor.slice(0, at) === HUMAN_ANSWER_FIELD.messengerAnswer.scheme &&
    HUMAN_ANSWER_FIELD.messengerAnswer.operations.has(segments[segments.length - 1] as string)
  );
}

/**
 * The top-level steps whose committed data is a person's answer, with what that
 * answer holds: an executor starting with the human prefix whose remainder is
 * non-empty and whose mode (the remainder's first `/` segment) parks, and a
 * messenger prompt / confirm / choice step. Loop sub-steps are never answer steps.
 */
export function humanAnswerSteps(flow: Flow): ReadonlyMap<string, AnswerKind> {
  const out = new Map<string, AnswerKind>();
  const steps = flow.steps;
  if (!isRecord(steps)) return out;
  for (const [id, raw] of Object.entries(steps)) {
    if (!isRecord(raw)) continue;
    const executor = raw.executor;
    if (!isString(executor)) continue;
    if (isMessengerAnswerStep(executor)) {
      out.set(id, MESSENGER_KIND);
      continue;
    }
    if (!executor.startsWith(HUMAN_ANSWER_FIELD.executorPrefix)) continue;
    const rest = executor.slice(HUMAN_ANSWER_FIELD.executorPrefix.length);
    if (rest === '') continue;
    const mode = rest.split('/')[0] as string;
    if (!HUMAN_ANSWER_FIELD.nonParkingModes.has(mode)) out.set(id, HUMAN_KIND);
  }
  return out;
}

/** Go's `fmt.Sprintf` for `%q` (a Go-quoted string) and `%s`, in order. */
function format(fmt: string, args: readonly string[]): string {
  let k = 0;
  return fmt.replace(/%[qs]/g, (verb) => {
    const arg = args[k++] ?? '';
    return verb === '%q' ? goQuote(arg) : arg;
  });
}

/**
 * Whether a template at `field` of top-level step `stepID` runs after that
 * step's answer: its `next:` conditions and its `post_processing`. Its query and
 * pre_processing run before the park; a loop sub-step's paths carry the parent's
 * id and a `.loop.` segment, so they never match.
 */
function isOwnStepResponseSite(field: string, stepID: string): boolean {
  const prefix = `steps.${stepID}.`;
  return (
    field.startsWith(`${prefix}next.conditions[`) || field.startsWith(`${prefix}post_processing[`)
  );
}

/**
 * Warns on every read of a human step's answer under a key no door commits in one
 * template string (`value`) at `field`, a template of step `stepID`. The caller
 * runs it only on a template that parsed.
 */
export function checkHumanAnswerFields(
  value: string,
  field: string,
  stepID: string,
  humanSteps: ReadonlyMap<string, AnswerKind>,
  issues: Issues,
): void {
  if (humanSteps.size === 0) return;
  const ownKind = humanSteps.get(stepID);
  const ownAnswerSite = ownKind !== undefined && isOwnStepResponseSite(field, stepID);
  const found = new Map<string, string>();
  const advice = new Map<string, string>();
  for (const chain of rootFieldChains(value)) {
    if (chain.length < MIN_CHAIN) continue;
    const [root, second, key] = chain as [string, string, string];
    const kind = root === DATA_ROOT ? humanSteps.get(second) : undefined;
    if (root === DATA_ROOT && kind !== undefined && !kind.keys.has(key)) {
      const message = format(HUMAN_ANSWER_FIELD.dataMessageFormat, [
        stepID,
        second,
        key,
        second,
        second,
        key,
      ]);
      found.set(message, `.${DATA_ROOT}.${second}.${RESPONSE_KEY}`);
      advice.set(message, kind.suggestionFormat);
    } else if (
      ownAnswerSite &&
      ownKind !== undefined &&
      root === STEP_ROOT &&
      second === RESPONSE_KEY &&
      !ownKind.keys.has(key)
    ) {
      const message = format(HUMAN_ANSWER_FIELD.stepMessageFormat, [stepID, key, key]);
      found.set(message, `.${STEP_ROOT}.${RESPONSE_KEY}.${RESPONSE_KEY}`);
      advice.set(message, ownKind.suggestionFormat);
    }
  }
  for (const message of [...found.keys()].sort()) {
    issues.warn({
      field,
      message,
      code: HUMAN_ANSWER_FIELD.code,
      stepId: stepID,
      suggestion: format(advice.get(message) as string, [found.get(message) as string]),
    });
  }
}
