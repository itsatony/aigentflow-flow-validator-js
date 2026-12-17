// 0.48.0 — `atlas_agent_no_capabilities` (WARNING). Nexus builds a flow agent
// turn's tools only from the step's `capabilities`; the agent's own tool setting
// narrows that list and never adds to it, so an agent-run step without the key
// runs with no tools and still succeeds. Absence (or null) warns; `[]` and any
// other value are silent. The flow stays valid either way.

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
const CODE = 'atlas_agent_no_capabilities';
const MESSAGE =
  'step "only" runs a Nexus agent and lists no `capabilities`, so the agent gets NO tools in this run: a flow step gets only the tools it lists, and the agent\'s own tool setting (even `tools: all`) narrows that list, it never adds to it. The run still completes, with an answer written without tools';
const SUGGESTION =
  'Under query, add the tools the agent needs, literally: capabilities: ["conduit_call_tool", "conduit_list_tools"] for the person\'s connected services (MCP connectors such as Microsoft 365 mail), or Nexus tool refs such as ["retrievr_search"]; write capabilities: [] for an agent that needs no tools';

const findings = (y: string) => validateFlow(y).warnings.filter((w) => w.code === CODE);

describe('atlas_agent_no_capabilities', () => {
  it('warns on an agent run with no capabilities key, addressed to the step, with the reference text', () => {
    const r = validateFlow(flow('nexus://agent/run', AGENT));
    expect(r.valid).toBe(true);
    const found = r.warnings.filter((w) => w.code === CODE);
    expect(found).toHaveLength(1);
    expect(found[0]!.severity).toBe('warning');
    expect(found[0]!.field).toBe('steps.only');
    expect(found[0]!.stepId).toBe('only');
    expect(found[0]!.message).toBe(MESSAGE);
    expect(found[0]!.suggestion).toBe(SUGGESTION);
    expect(r.errors.some((e) => e.code === CODE)).toBe(false);
  });

  it.each([
    ['capabilities: null', 'nexus://agent/run', `${AGENT}      capabilities: null\n`],
    ['capabilities: ~', 'nexus://agent/run', `${AGENT}      capabilities: ~\n`],
    ['the alias atlas://', 'atlas://agent/run', AGENT],
  ])('warns on %s', (_name, executor, query) => {
    expect(findings(flow(executor, query))).toHaveLength(1);
  });

  it.each([
    ['an empty list', `${AGENT}      capabilities: []\n`],
    ['connector tools', `${AGENT}      capabilities: [conduit_call_tool, conduit_list_tools]\n`],
    ['a Nexus tool ref', `${AGENT}      capabilities: [retrievr_search]\n`],
    ['a non-list value', `${AGENT}      capabilities: web_search\n`],
  ])('is silent on %s', (_name, query) => {
    expect(findings(flow('nexus://agent/run', query))).toHaveLength(0);
  });

  it('leaves a templated entry to atlas_capabilities_not_literal', () => {
    const r = validateFlow(
      flow('nexus://agent/run', `${AGENT}      capabilities: ['{{ .query.tool }}']\n`),
    );
    expect(r.errors.map((e) => e.code)).toContain('atlas_capabilities_not_literal');
    expect(r.warnings.filter((w) => w.code === CODE)).toHaveLength(0);
  });

  it.each([
    ['a capability step', 'nexus://capability/web_search', '      q: hello\n'],
    ['an unknown operation', 'nexus://agent/stop', AGENT],
    ['a templated executor', "'{{ .query.executor }}'", AGENT],
    ['another scheme', 'http://example.com/x', '      method: GET\n'],
  ])('never fires on %s', (_name, executor, query) => {
    expect(findings(flow(executor, query))).toHaveLength(0);
  });

  it('warns on a loop sub-step, addressed like the other atlas findings', () => {
    const found = findings(loopFlow("            agent: '@a/b'\n            prompt: hi"));
    expect(found).toHaveLength(1);
    expect(found[0]!.field).toBe('steps.spin.loop.steps[0]');
    expect(found[0]!.stepId).toBe('spin.run');
    expect(found[0]!.message.startsWith('step "spin.run" runs a Nexus agent')).toBe(true);
  });

  it('is silent on a loop sub-step that lists capabilities: []', () => {
    expect(
      findings(
        loopFlow("            agent: '@a/b'\n            prompt: hi\n            capabilities: []"),
      ),
    ).toHaveLength(0);
  });
});
