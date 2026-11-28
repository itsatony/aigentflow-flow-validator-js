// 0.40.0: AIgentFlow v2.940.0 refuses a step id that names engine state,
// reserved exactly as a `data:` key is (a step's output lands under its id in
// `.data`).

import { describe, expect, it } from 'vitest';
import { validateFlow } from '../src/index.js';

const CODE = 'reserved_step_id_flow_data';

function flow(stepId: string): string {
  return `aigentflow_version: '2.0.0'
name: t
version: '1.0.0'
start: ${stepId}
steps:
  ${stepId}:
    executor: function://utils/log
    query:
      message: hi
    next:
      default: 'null'
`;
}

const findings = (y: string) => validateFlow(y).errors.filter((e) => e.code === CODE);

describe('reserved_step_id_flow_data', () => {
  it.each([
    '__untrusted_steps',
    '__anything',
    '_loop_context',
    '_x',
    'memory',
    'org_id',
    'current_flow',
    'campaign',
  ])('%s names engine state', (id) => {
    const f = findings(flow(id));
    expect(f).toHaveLength(1);
    expect(f[0]!.message).toContain(JSON.stringify(id));
  });
  it.each(['a__b', 'untrusted_steps', 'Memory', 'org', 'x_'])('%s names no engine state', (id) => {
    expect(findings(flow(id))).toHaveLength(0);
  });
  it('orchestrator draws its own rule only', () => {
    expect(findings(flow('orchestrator'))).toHaveLength(0);
  });
});
