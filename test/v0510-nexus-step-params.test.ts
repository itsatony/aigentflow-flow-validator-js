// 0.51.0 — `nexus_step_param_unread` names every surface and gives the right advice.
// Mirrors validate_v0410_test.go in go-aigentflow-validator.

import { describe, expect, it } from 'vitest';
import { validateFlow } from '../src/index.js';

const flow = `aigentflow_version: '2.0.0'
name: t
version: '1.0.0'
start: a
steps:
  a:
    executor: nexus://agent/run
    query: {agent: '@a/b', prompt: x, tools: [y], api_token: z, mistral_api_key: k, replay_scenario: r}
    next: {default: b}
  b:
    executor: atlas://agent/run
    query: {agent: '@a/b', prompt: x, provider: p}
    next: {default: l}
  l:
    loop:
      while: 'false'
      max_iterations: 2
      steps:
        - {id: in, executor: 'nexus://agent/run', query: {agent: '@a/b', prompt: x, message: m}}
    next: {default: null}
`;

describe('nexus_step_param_unread', () => {
  it('names each unread key once, with advice that fits it', () => {
    const got = validateFlow(flow).warnings.filter((w) => w.code === 'nexus_step_param_unread');
    const want: [string, string][] = [
      ['steps.a.query.api_token', 'A credential never does'],
      ['steps.a.query.tools', '`capabilities`'],
      ['steps.b.query.provider', 'inside `model`'],
      ['in.query.message', 'write it as `prompt`'],
    ];
    expect(got).toHaveLength(want.length);
    want.forEach(([field, advice], i) => {
      expect(got[i]?.field.endsWith(field)).toBe(true);
      expect(got[i]?.suggestion).toContain(advice);
    });
  });
});
