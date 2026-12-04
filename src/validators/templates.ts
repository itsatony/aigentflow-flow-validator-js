// Template syntax validation across a step's templated fields.
//
// Mirrors `validateTemplates` / `validateStepTemplates` / `countTemplates`
// (validation.go): walk string leaves of `query`, `pre_processing`,
// `post_processing`, and `next.conditions[].if`; anything containing `{{` is
// run through the Go-template syntax checker. Runtime field-resolution
// warnings (the reference's execution pass) are intentionally NOT reproduced —
// see PARITY.md.

import type {
  Flow,
  NextCondition,
  NextLogicDefinition,
  StepDefinition,
  ValidateOptions,
} from '../types.js';
import {
  TEMPLATE_FUNCTIONS,
  TEMPLATE_DEFAULT_PIPED,
  TEMPLATE_DEFAULT_REVERSED,
} from '../spec/index.js';
import { checkGoTemplateSyntax } from '../template/gotmpl-syntax.js';
import { pipedDefaultPipelines, reversedDefaultCalls } from '../template/gotmpl-default.js';
import { type AnswerKind, checkHumanAnswerFields, humanAnswerSteps } from './humanAnswer.js';
import { Issues, isArray, isRecord, isString } from './util.js';
import {
  PROCESSING_OP_GUARD_KEY,
  processingOperationsOfStep,
  loopSubStepProcessingOperations,
  loopSubStepsOfStep,
  type ProcessingOperationRef,
  type LoopSubStepRef,
} from './processingOperations.js';

function isTemplate(value: string): boolean {
  return value.includes('{{');
}

/** Counter threaded through the walk for the summary statistics. */
interface TemplateStats {
  found: number;
  syntaxErrors: number;
}

/** The walk's state: the counters, plus the flow's human answer steps (humanAnswer.ts). */
interface TemplateWalk extends TemplateStats {
  readonly humanSteps: ReadonlyMap<string, AnswerKind>;
}

function checkTemplateString(
  value: string,
  field: string,
  stepID: string,
  issues: Issues,
  stats: TemplateWalk,
  opts: ValidateOptions,
  demote = false,
): void {
  if (!isTemplate(value)) return;
  stats.found += 1;
  const errors = checkGoTemplateSyntax(value, {
    knownFunctions: TEMPLATE_FUNCTIONS,
    // Always look up function names. PARITY.md divergence #4 promises a WARNING
    // for an unknown function by default and an error only under
    // strictRegistries; skipping the lookup entirely (as this did) said nothing
    // at all, while the reference refuses the flow.
    strictFunctions: true,
  });
  // DC-FORGE-78: a finding from inside a LOOP BODY is a warning, never an error.
  //
  // ⛔ The reference consults this validator at its RUN door
  // (FlowYAMLResolver.validateFlowWithQueryParams refuses the mission when the
  // result is invalid), over flows stored long before the loop body was walked
  // by anything. ⚠️ The "the run already died anyway" licence that would make an
  // Error safe requires the failing path to be UNCONDITIONAL, and inside a loop
  // body four of the six evaluation sites SWALLOW a template failure and carry
  // on with the raw string. So the walk warns, uniformly, and the CODE survives
  // the demotion — only the severity changes.
  const report = demote ? issues.warn.bind(issues) : issues.error.bind(issues);
  for (const err of errors) {
    if (err.isFunctionError) {
      const reportFunction = opts.strictRegistries === true ? report : issues.warn.bind(issues);
      reportFunction({
        field,
        message: `Template ${err.message}`,
        code: 'template_function_unknown',
        stepId: stepID,
        context: `Template: ${value}`,
      });
    } else {
      stats.syntaxErrors += 1;
      report({
        field,
        message: `Template syntax error: ${err.message}`,
        code: 'template_syntax_error',
        stepId: stepID,
        context: `Template: ${value}`,
        suggestion: 'Check Go template syntax: https://pkg.go.dev/text/template',
      });
    }
  }
  // The reference walks a parse tree, which exists only for a template that
  // parses: with any finding above there is nothing to walk, so say nothing.
  if (errors.length > 0) return;
  // A flow that RUNS with the wrong data is a save-time judgement: an error at
  // the top level, a warning in a loop body, exactly like the syntax error.
  for (const pipe of pipedDefaultPipelines(value)) {
    report({
      field,
      message: TEMPLATE_DEFAULT_PIPED.messageFormat.replace('%s', () => pipe),
      code: TEMPLATE_DEFAULT_PIPED.code,
      stepId: stepID,
      context: `Template: ${value}`,
      suggestion: TEMPLATE_DEFAULT_PIPED.suggestion,
    });
  }
  // A human answer read under a key no door commits: a WARNING wherever it is,
  // never an error and never demoted further (it is one already).
  checkHumanAnswerFields(value, field, stepID, stats.humanSteps, issues);
  // template_default_reversed (AIgentFlow v2.964.0): a WARNING wherever it is.
  for (const call of reversedDefaultCalls(value)) {
    issues.warn({
      field,
      message: TEMPLATE_DEFAULT_REVERSED.messageFormat.replace('%s', () => call),
      code: TEMPLATE_DEFAULT_REVERSED.code,
      stepId: stepID,
      suggestion: TEMPLATE_DEFAULT_REVERSED.suggestion,
    });
  }
}

/** Walk string leaves of an arbitrary value, mirroring walkObjectRecursive. */
function walkStrings(
  basePath: string,
  value: unknown,
  stepID: string,
  issues: Issues,
  stats: TemplateWalk,
  opts: ValidateOptions,
  check: boolean,
  demote = false,
): void {
  if (isString(value)) {
    if (check) {
      checkTemplateString(value, basePath, stepID, issues, stats, opts, demote);
    } else if (isTemplate(value)) {
      stats.found += 1;
    }
    return;
  }
  if (isArray(value)) {
    value.forEach((item, i) => {
      walkStrings(`${basePath}[${i}]`, item, stepID, issues, stats, opts, check, demote);
    });
    return;
  }
  if (isRecord(value)) {
    for (const [key, v] of Object.entries(value)) {
      walkStrings(`${basePath}.${key}`, v, stepID, issues, stats, opts, check, demote);
    }
  }
}

/**
 * Walk one processing operation, producing the field paths the REFERENCE produces.
 *
 * A processing operation is written as a single-key map — `- data.set: { … }` —
 * plus an optional `if:` guard. Go's `ProcessingOperationDefinition` unmarshals
 * that key into `OperationType` and its body into an INLINE `Config`, so the
 * reference reports `…post_processing[0].<configKey>` and `…post_processing[0].if`.
 * Walking the raw record instead inserts the operation name as a path segment
 * (`…post_processing[0].data.set.<configKey>`), which is the same finding under a
 * different address.
 *
 * The decomposition itself lives in `processingOperations.ts` and is shared with
 * the operation-shape rules, so the guard key is recognised in exactly one place.
 */
function walkProcessingOperation(
  ref: ProcessingOperationRef,
  issues: Issues,
  stats: TemplateWalk,
  opts: ValidateOptions,
): void {
  const demote = ref.scope === 'loopSubStep';
  if (!isRecord(ref.raw)) {
    walkStrings(ref.basePath, ref.raw, ref.stepId, issues, stats, opts, true, demote);
    return;
  }
  if (ref.guard !== undefined) {
    walkStrings(
      `${ref.basePath}.${PROCESSING_OP_GUARD_KEY}`,
      ref.guard,
      ref.stepId,
      issues,
      stats,
      opts,
      true,
      demote,
    );
  }
  for (const [, value] of ref.entries) {
    // The operation name is absorbed into OperationType; its body is inline.
    walkStrings(ref.basePath, value, ref.stepId, issues, stats, opts, true, demote);
  }
}

/**
 * Walk one loop sub-step's own templates — `condition:`, `query:` and
 * `next.conditions[].if`. Its processing operations come through
 * walkProcessingOperation like any other, because the decomposition is shared.
 *
 * ⛔ None of this was reachable before DC-FORGE-78: the walk below iterates
 * `flow.steps`, and a loop body is a second step table.
 */
function walkLoopSubStep(
  sub: LoopSubStepRef,
  stepID: string,
  issues: Issues,
  stats: TemplateWalk,
  opts: ValidateOptions,
): void {
  const condition = sub.raw.condition;
  if (isString(condition) && condition !== '') {
    checkTemplateString(condition, `${sub.basePath}.condition`, stepID, issues, stats, opts, true);
  }
  if (sub.raw.query !== undefined) {
    walkStrings(`${sub.basePath}.query`, sub.raw.query, stepID, issues, stats, opts, true, true);
  }
  const next = sub.raw.next;
  if (isRecord(next) && isArray((next as NextLogicDefinition).conditions)) {
    (next as NextLogicDefinition).conditions!.forEach(
      (cond: NextCondition | unknown, i: number) => {
        if (!isRecord(cond)) return;
        const ifExpr = (cond as NextCondition).if;
        if (isString(ifExpr) && ifExpr !== '') {
          stats.found += 1;
          checkTemplateString(
            ifExpr,
            `${sub.basePath}.next.conditions[${i}].if`,
            stepID,
            issues,
            stats,
            opts,
            true,
          );
        }
      },
    );
  }
}

export function validateTemplates(
  flow: Flow,
  issues: Issues,
  opts: ValidateOptions,
): TemplateStats {
  const steps = flow.steps;
  if (!isRecord(steps)) return { found: 0, syntaxErrors: 0 };
  const stats: TemplateWalk = { found: 0, syntaxErrors: 0, humanSteps: humanAnswerSteps(flow) };

  for (const [stepID, rawStep] of Object.entries(steps)) {
    if (!isRecord(rawStep)) continue;
    const step = rawStep as StepDefinition;

    if (step.query !== undefined) {
      walkStrings(`steps.${stepID}.query`, step.query, stepID, issues, stats, opts, true);
    }
    for (const ref of processingOperationsOfStep(stepID, step)) {
      walkProcessingOperation(ref, issues, stats, opts);
    }
    for (const sub of loopSubStepsOfStep(stepID, step)) {
      walkLoopSubStep(sub, stepID, issues, stats, opts);
    }
    for (const ref of loopSubStepProcessingOperations(stepID, step)) {
      walkProcessingOperation(ref, issues, stats, opts);
    }
    // response_expectation templates are counted (matching countTemplates) but
    // not syntax-checked (matching validateStepTemplates).
    if (step.response_expectation !== undefined) {
      walkStrings(
        `steps.${stepID}.response_expectation`,
        step.response_expectation,
        stepID,
        issues,
        stats,
        opts,
        false,
      );
    }
    // next.conditions[].if expressions are syntax-checked (not counted).
    const next = step.next;
    if (isRecord(next) && isArray((next as NextLogicDefinition).conditions)) {
      (next as NextLogicDefinition).conditions!.forEach(
        (cond: NextCondition | unknown, i: number) => {
          if (!isRecord(cond)) return;
          const ifExpr = (cond as NextCondition).if;
          if (isString(ifExpr) && ifExpr !== '') {
            // Conditions are counted toward found so a syntax error there does
            // not push templatesValid above templatesFound.
            stats.found += 1;
            checkTemplateString(
              ifExpr,
              `steps.${stepID}.next.conditions[${i}].if`,
              stepID,
              issues,
              stats,
              opts,
            );
          }
        },
      );
    }
  }

  return { found: stats.found, syntaxErrors: stats.syntaxErrors };
}
