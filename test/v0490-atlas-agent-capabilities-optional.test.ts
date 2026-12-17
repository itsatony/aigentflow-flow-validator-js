// 0.49.0 — `atlas_agent_no_capabilities` is gone. Nexus now gives a flow agent
// step the agent's OWN tools when the step has no `capabilities` key,
// `capabilities: []` means "no tools" and a non-empty list adds to the agent's
// tools. No `capabilities` shape is wrong, so none of them warns. A templated
// entry is still refused as `atlas_capabilities_not_literal`.

import { describe, expect, it } from 'vitest';
import { validateFlow } from '../src/index.js';

const flow = (executor: string, query: string): string => `aigentflow_version: "2.0.0"
name: test-flow
version: 1.0.0
start: only
steps:
  only:
    executor: ${executor}
    query:
${query}`;

const loopFlow = (query: string): string => `aigentflow_version: "2.0.0"
name: test-flow
version: 1.0.0
start: spin
steps:
  spin:
    loop:
      while: '{{ lt .loop.index 2 }}'
      max_iterations: 2
      steps:
        - id: run
          executor: nexus://agent/run
          query:
${query}
    next:
      default: 'null'
`;

const AGENT = "      agent: '@a/b'\n      prompt: hi\n";
const SUB_AGENT = "            agent: '@a/b'\n            prompt: hi";
const GONE = 'atlas_agent_no_capabilities';

const codes = (y: string): string[] => {
  const r = validateFlow(y);
  return [...r.errors, ...r.warnings].map((f) => f.code);
};

describe('an agent run may list capabilities or not (0.49.0)', () => {
  it.each([
    ['no capabilities key', 'nexus://agent/run', AGENT],
    ['capabilities: null', 'nexus://agent/run', `${AGENT}      capabilities: null\n`],
    ['capabilities: []', 'nexus://agent/run', `${AGENT}      capabilities: []\n`],
    [
      'a literal list',
      'nexus://agent/run',
      `${AGENT}      capabilities: [conduit_call_tool, web_search]\n`,
    ],
    ['the alias atlas:// with no key', 'atlas://agent/run', AGENT],
  ])('is valid and silent with %s', (_name, executor, query) => {
    const r = validateFlow(flow(executor, query));
    expect(r.valid).toBe(true);
    expect(r.errors).toEqual([]);
    expect(r.warnings.filter((w) => w.code.startsWith('atlas_'))).toEqual([]);
    expect(codes(flow(executor, query))).not.toContain(GONE);
  });

  it.each([
    ['no capabilities key', SUB_AGENT],
    ['capabilities: []', `${SUB_AGENT}\n            capabilities: []`],
    ['a literal list', `${SUB_AGENT}\n            capabilities: [web_search]`],
  ])('is silent on a loop sub-step with %s', (_name, query) => {
    const r = validateFlow(loopFlow(query));
    expect(r.valid).toBe(true);
    expect(codes(loopFlow(query))).not.toContain(GONE);
  });

  it('still refuses a templated entry as atlas_capabilities_not_literal', () => {
    const y = flow('nexus://agent/run', `${AGENT}      capabilities: ['{{ .query.tool }}']\n`);
    const r = validateFlow(y);
    expect(r.valid).toBe(false);
    expect(r.errors.map((e) => e.code)).toContain('atlas_capabilities_not_literal');
    expect(codes(y)).not.toContain(GONE);
  });
});
