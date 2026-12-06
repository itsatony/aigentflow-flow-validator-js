// 0.44.0 — `parallel_branch_parks`: a parallel branch that waits for a person or
// an external answer is refused at save, addressed to the parent's member slot.
// Mirrors validate_v0340_test.go in go-aigentflow-validator.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateFlow } from '../src/index.js';
import { PARALLEL_BRANCH_PARKS } from '../src/spec/index.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'conformance', 'fixtures');
const read = (f: string): string => readFileSync(join(dir, f), 'utf8');

describe('parallel_branch_parks', () => {
  it('refuses every parking branch with the reference message', () => {
    const got = validateFlow(read('invalid-parallel-branch-parks.yaml')).errors.filter(
      (e) => e.code === 'parallel_branch_parks',
    );
    const want = [
      ['steps.fan.next.parallel.steps[1]', 'approve'],
      ['steps.fan.next.parallel.steps[2]', 'confirm'],
      ['steps.fan.next.parallel.steps[3]', 'pause'],
      ['steps.fan.next.parallel.steps[4]', 'callback'],
    ];
    expect(got.map((e) => e.field)).toEqual(want.map((w) => w[0]));
    want.forEach(([, member], i) => {
      expect(got[i]?.stepId).toBe('fan');
      expect(got[i]?.message).toBe(
        `step "${member}" waits for a person or an external answer, but it runs as a parallel branch of "fan"; a parallel fan-out cannot wait for it`,
      );
      expect(got[i]?.suggestion).toBe(PARALLEL_BRANCH_PARKS.suggestion);
    });
  });

  it('keeps a stored flow loadable', () => {
    const res = validateFlow(read('invalid-parallel-branch-parks.yaml'), { storedBytes: true });
    expect(res.errors.map((e) => e.code)).not.toContain('parallel_branch_parks');
  });
});
