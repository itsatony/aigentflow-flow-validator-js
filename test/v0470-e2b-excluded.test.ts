// 0.47.0 — `executor_excluded` for e2b://: E2B code sandboxes are no longer
// offered; a step on them is refused with the reference's message, field and
// advice, and a stored flow keeps loading. Mirrors validate_v0370_test.go in
// go-aigentflow-validator.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateFlow } from '../src/index.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'conformance', 'fixtures');
const read = (f: string): string => readFileSync(join(dir, f), 'utf8');

describe('executor_excluded for e2b', () => {
  it.each([
    [
      'invalid-executor-excluded-e2b.yaml',
      'steps.run',
      'step "run" uses e2b://, which this platform may no longer call',
    ],
    [
      'invalid-executor-excluded-e2b-loop-substep-case.yaml',
      'steps.l.loop.steps[0]',
      'step "l.exec" uses e2b://, which this platform may no longer call',
    ],
  ])('%s', (file, field, message) => {
    const found = validateFlow(read(file)).errors.filter((e) => e.code === 'executor_excluded');
    expect(found).toHaveLength(1);
    expect(found[0]?.field).toBe(field);
    expect(found[0]?.message).toBe(message);
    expect(found[0]?.suggestion).toContain('nexus://agent/run');
    expect(found[0]?.suggestion).toContain('script://run/starlark');
  });

  it('keeps a stored flow loadable (a warning on stored bytes)', () => {
    const res = validateFlow(read('invalid-executor-excluded-e2b.yaml'), { storedBytes: true });
    expect(res.errors.map((e) => e.code)).not.toContain('executor_excluded');
    expect(res.warnings.map((w) => w.code)).toContain('executor_excluded');
  });
});
