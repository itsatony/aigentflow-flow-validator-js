// 0.43.0 — `executor_excluded`: a step on an executor a legal ruling excludes
// (here://) is refused with the reference's message, field and replacement advice.
// Mirrors validate_v0330_test.go in go-aigentflow-validator.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateFlow } from '../src/index.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'conformance', 'fixtures');
const read = (f: string): string => readFileSync(join(dir, f), 'utf8');

describe('executor_excluded', () => {
  it.each([
    [
      'invalid-executor-excluded-here.yaml',
      'steps.locate',
      'step "locate" uses here://, which this platform may no longer call',
    ],
    [
      'invalid-executor-excluded-loop-substep-case.yaml',
      'steps.l.loop.steps[0]',
      'step "l.route" uses here://, which this platform may no longer call',
    ],
  ])('%s', (file, field, message) => {
    const found = validateFlow(read(file)).errors.filter((e) => e.code === 'executor_excluded');
    expect(found).toHaveLength(1);
    expect(found[0]?.field).toBe(field);
    expect(found[0]?.message).toBe(message);
    expect(found[0]?.suggestion).toContain('TomTom');
    expect(found[0]?.suggestion).toContain('nexus://capability');
  });

  it('keeps a stored flow loadable (a warning on stored bytes)', () => {
    const res = validateFlow(read('invalid-executor-excluded-here.yaml'), { storedBytes: true });
    expect(res.errors.map((e) => e.code)).not.toContain('executor_excluded');
    expect(res.warnings.map((w) => w.code)).toContain('executor_excluded');
  });

  it('does not judge a templated executor', () => {
    const src =
      "aigentflow_version: '2.0.0'\nname: t\nversion: '1.0.0'\nstart: s\nsteps:\n  s:\n    executor: '{{ .query.scheme }}://maps/geocode'\n    query:\n      q: Berlin\n    next:\n      default: 'null'\n";
    expect(validateFlow(src).errors.map((e) => e.code)).not.toContain('executor_excluded');
  });
});
