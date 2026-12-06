// `next.parallel` structure.
//
// Default/condition reference checks live in connectivity.ts (they pair with
// reachability). This module covers the parser-only addition: the
// `validateNextLogic` parallel block. (`next: orchestrator` names the hand-over
// AIgentFlow removed in v2.838.0 and is `orchestrator_removed`; see
// removedSignalCampaign.ts.)

import type { Flow, NextLogicDefinition, ParallelDefinition } from '../types.js';
import {
  EXECUTOR_URL_PATTERN,
  PARALLEL_BRANCH_PARKS,
  TEMPLATE_ACTION_OPEN,
} from '../spec/index.js';
import { Issues, isRecord } from './util.js';

/**
 * Mirrors the reference's `executorParksByConstruction`: the executors that
 * always wait for a person or an external answer.
 */
export function executorParksByConstruction(executor: string): boolean {
  const cfg = PARALLEL_BRANCH_PARKS;
  if (executor.startsWith(cfg.humanPrefix)) {
    const rest = executor.slice(cfg.humanPrefix.length);
    if (rest === '') return false;
    const mode = rest.split('/')[0] ?? '';
    return !cfg.humanNonParkingModes.has(mode);
  }
  const m = EXECUTOR_URL_PATTERN.exec(executor);
  if (m === null) return false;
  const scheme = m[1] ?? '';
  const provider = m[2] ?? '';
  const resource = m[3] ?? '';
  if (cfg.parkingSchemes.has(scheme)) return true;
  if (scheme === cfg.asyncScheme) return cfg.asyncParkingProviders.has(provider);
  if (scheme === cfg.messengerScheme) {
    return cfg.messengerParkingOperations.has(resource.split('/')[0] ?? '');
  }
  return false;
}

/** Fills the spec's two `%q` placeholders the way Go's %q quotes a plain id. */
function fillParks(member: string, parent: string): string {
  const args = [JSON.stringify(member), JSON.stringify(parent)];
  let i = 0;
  return PARALLEL_BRANCH_PARKS.messageFormat.replace(/%q/g, () => args[i++] ?? '');
}

const NEXT_NULL = 'null';

export function validateNextLogic(flow: Flow, issues: Issues): void {
  const steps = flow.steps;
  if (!isRecord(steps)) return;
  const available = new Set(Object.keys(steps));

  for (const [stepID, step] of Object.entries(steps)) {
    if (!isRecord(step)) continue;
    const next = step.next;
    if (!isRecord(next)) continue;
    const n = next as NextLogicDefinition;

    // Parallel block.
    if (isRecord(n.parallel)) {
      const par = n.parallel as ParallelDefinition;
      const base = `steps.${stepID}.next.parallel`;

      // Go `string` fields: `rendezvous: 9` names the step "9".
      const rendezvous = issues.stringOf(par, 'rendezvous', base);
      if (rendezvous === null || rendezvous === '') {
        issues.error({
          field: `${base}.rendezvous`,
          message: 'parallel block requires a rendezvous step',
          code: 'missing_required_field',
          stepId: stepID,
        });
      } else if (rendezvous !== NEXT_NULL && !available.has(rendezvous)) {
        issues.error({
          field: `${base}.rendezvous`,
          message: `Referenced rendezvous step '${rendezvous}' does not exist`,
          code: 'step_not_found',
          stepId: stepID,
        });
      }

      if (!Array.isArray(par.steps) || par.steps.length === 0) {
        issues.error({
          field: `${base}.steps`,
          message: 'parallel block requires at least one step',
          code: 'missing_required_field',
          stepId: stepID,
        });
      } else {
        par.steps.forEach((ps: unknown, i: number) => {
          const member = issues.stringAt(ps, `${base}.steps[${i}]`);
          if (member !== null && available.has(member)) {
            const branch = steps[member];
            const executor = isRecord(branch) ? branch.executor : undefined;
            if (
              typeof executor === 'string' &&
              executor !== '' &&
              !executor.includes(TEMPLATE_ACTION_OPEN) &&
              executorParksByConstruction(executor)
            ) {
              issues.error({
                field: `${base}.steps[${i}]`,
                message: fillParks(member, stepID),
                code: PARALLEL_BRANCH_PARKS.code,
                stepId: stepID,
                suggestion: PARALLEL_BRANCH_PARKS.suggestion,
              });
            }
          }
          if (member === null || !available.has(member)) {
            issues.error({
              field: `${base}.steps[${i}]`,
              message: `Referenced parallel step '${member ?? String(ps)}' does not exist`,
              code: 'step_not_found',
              stepId: stepID,
            });
          }
        });
      }
    }
  }
}
