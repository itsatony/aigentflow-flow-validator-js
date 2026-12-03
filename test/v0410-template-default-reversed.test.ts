import { describe, expect, it } from 'vitest';
import { reversedDefaultCalls } from '../src/template/gotmpl-default.js';

// template_default_reversed (AIgentFlow v2.964.0): `default "lit" .x` always renders the literal.
describe('reversedDefaultCalls', () => {
  it.each([
    '{{ default "fallback" .query.x }}',
    '{{ default 5 .data.n }}',
    '{{ default true .query.flag }}',
    '{{ $v := .query.x }}{{ default "x" $v }}',
    '{{ upper (default "x" .query.name) }}',
    '{{ if .query.a }}{{ default "x" .query.b }}{{ end }}',
    '{{ range .data.items }}{{ default "n/a" .title }}{{ end }}',
    '{{ default "x" (index .data "k") }}',
  ])('flags %s', (src) => {
    expect(reversedDefaultCalls(src)).toHaveLength(1);
  });

  it.each([
    '{{ default .query.x "fallback" }}',
    '{{ default .query.x .query.y }}',
    '{{ default "" .query.x }}',
    '{{ default 0 .data.n }}',
    '{{ default false .query.flag }}',
    '{{ default "a" "b" }}',
    '{{ .query.default }}',
    '{{ $default := .x }}{{ $default }}',
    '{{ .query.x | default "w" }}',
    'plain text with the word default "x" in it',
  ])('does not flag %s', (src) => {
    expect(reversedDefaultCalls(src)).toEqual([]);
  });
});
