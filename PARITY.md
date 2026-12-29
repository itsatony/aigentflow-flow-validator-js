# Parity with the AIgentFlow reference validator

This document maps every rule in this JavaScript validator back to the AIgentFlow
Go reference implementation, records the intentional divergences, and defines the
discipline for keeping the two in sync.

**Tracks AIgentFlow flow schema: `v2.1055.0`** (`SPEC_VERSION` in [`src/spec/aigentflow-spec.json`](./src/spec/aigentflow-spec.json)), which adds `nexus_step_param_unread` (package 0.51.0, below). Earlier (v2.1054.0) it added `mcp_step_param_unread` (package 0.50.0, below). Earlier (v2.1016.0) it withdrew `atlas_agent_no_capabilities`: a Nexus agent run without `capabilities` now runs with the agent's own tools, so no `capabilities` shape is warned (package 0.49.0, below). Earlier (v2.1015.0) it warned `atlas_agent_no_capabilities` on a Nexus agent run that listed no `capabilities` (package 0.48.0, withdrawn in 0.49.0). Earlier (v2.982.0) it excluded `e2b`: the reference deleted its E2B code-sandbox executor, so a step on `e2b://` is refused as `executor_excluded` with the reference's advice (byte-for-byte), and `e2b` leaves the executor schemes; the rule is unchanged (package 0.47.0; fixtures `invalid-executor-excluded-e2b.yaml`, `invalid-executor-excluded-e2b-loop-substep-case.yaml`, `valid-executor-excluded-e2b-not-refused.yaml`). Earlier (v2.981.0) it accepted `region` and `enforce_region` on `quality_gate`: the reference's gate judge names its own provider, model and region (an unset judge is `mistral` / `mistral-large-4` at region `eu`) and no longer inherits the host step's model; no new rule (package 0.46.0; fixture `valid-quality-gate-region.yaml`, forbids `unknown_yaml_key`). Earlier (v2.972.0) it retired the deepr family's default endpoint, so a server key beside the old `http://localhost:28081` warns `credential_endpoint_unpaired` as the reference's run door refuses it (package 0.45.0; fixture `warn-credential-endpoint-retired-default.yaml`; the counter-fixture's deepr step now uses the deployment variable). Earlier (v2.971.0) it added one error, `parallel_branch_parks` (package 0.44.0, below). Earlier (v2.967.0) it added `executor_excluded` and dropped `here` from the executor schemes (package 0.43.0, below). Earlier (v2.966.0) it extended `human_answer_field` to messenger prompt / confirm / choice steps (package 0.42.0, below). Earlier (v2.964.0) it added two warnings, `template_default_reversed` and `ai_step_param_unread` (package 0.41.0, below). Earlier (v2.940.0) it refused a step id that names engine state (`reserved_step_id_flow_data`, package 0.40.0, below). Earlier (v2.917.0) it counted the `EUROPE` residency code as EU-bound for `compliance_residency_unenforced` (package 0.39.0, below). Earlier (v2.914.0) it made the inline asset size and the asset count save-door findings of `asset_declaration_invalid` (package 0.38.0, below). Earlier (v2.913.0) it added assets: the flow-level `assets` key and the errors `asset_declaration_invalid`, `asset_reference_unknown` and `asset_reference_placement` (package 0.37.0, below). Earlier (v2.912.0): catalogue sub-flows and partials: the `include` executor scheme, the `flow_version` step key and the errors `catalog_ref_invalid`, `flow_version_invalid` and `flow_version_not_catalog` (package 0.36.0, below).

> package 0.51.0. **`nexus_step_param_unread` (new WARNING).** `SPEC_VERSION` is `2.1055.0`.
> A `nexus://agent/run` step (alias `atlas://`) reads a fixed set of query keys; any other key is dropped
> and nothing says so. Spec `nexusStepParams`: `knownParams` is derived by the reference from its
> executor schema (a reference gate holds the pinned Go port's spec to it), `hints` is the advice
> for keys often meant for another one, `suggestion` the text for every other key. Not judged: `gateParams`
> and keys ending in `readSuffixes` (a `quality_gate` on the step reads them for its judge), a
> `nexus://capability/<ref>` step (its query IS the tool's own arguments), keys starting with `_`,
> server-owned keys and the keys `atlas_param_refused` already names. The surfaces are those of
> `mcp_step_param_unread`. Fixtures, shared byte for byte between the ports:
> `warn-nexus-step-param-unread.yaml`, `valid-nexus-step-params-read.yaml`.

> package 0.50.0. **`mcp_step_param_unread` (new WARNING).** `SPEC_VERSION` is `2.1054.0`.
> On an `mcp://` step the tool's own inputs belong under `arguments`. Written directly under `query`
> they are not read, so the tool is called without them and nothing says so. Spec `mcpStepParams`:
> `knownParams` is derived by the reference from its executor schema (a reference gate holds the
> pinned Go port's spec to it), `suggestion` is one text for every
> key (whether `url` or `token` belongs to the tool or to the server cannot be known). Keys starting with `_` and
> server-owned keys (refused by their own rule) are not judged. The surfaces are those of
> `ai_step_param_unread`: a step's `query` and a loop sub-step's. Fixtures, shared byte for byte
> between the ports: `warn-mcp-step-param-unread.yaml`, `valid-mcp-step-params-read.yaml`.

> package 0.49.0 — **`atlas_agent_no_capabilities` is withdrawn (no new code).** `SPEC_VERSION` is
> `2.1016.0`. Why: the agent runtime changed what a flow agent step's `capabilities` means. A step
> with no `capabilities` key (or a null one) now runs with the agent's OWN tools, `capabilities: []`
> means no tools, and a non-empty list is ADDED to the agent's tools. The 0.48.0 warning said a step
> without the key gets no tools, which is now false, so the rule, its spec entry
> (`atlasExecutor.agentNoCapabilities`) and its code are deleted; the atlas `$comment` again says every
> atlas finding is an error. `atlas_capabilities_not_literal` (a templated entry) is unchanged.
> Fixtures: `warn-atlas-agent-no-capabilities.yaml` and
> `warn-atlas-agent-no-capabilities-loop-substep.yaml` become `valid-atlas-agent-no-capabilities.yaml`
> and `valid-atlas-agent-no-capabilities-loop-substep.yaml` (the same steps), each forbidding the
> code, as do the three 0.48.0 controls (`valid-atlas-agent-capabilities-listed.yaml` now describes
> the list as added to the agent's own tools); all shared byte for byte with the Go port (kept
> out of Prettier). Test: `test/v0490-atlas-agent-capabilities-optional.test.ts` (absent, `null`,
> `[]`, a literal list, the alias, loop sub-steps; a templated entry is still refused), replacing
> `test/v0480-atlas-agent-no-capabilities.test.ts`.

> package 0.48.0 (withdrawn in 0.49.0) — **an agent run that lists no tools gets none (`atlas_agent_no_capabilities`,
> WARNING).** `SPEC_VERSION` is `2.1015.0`. Why: the agent runtime builds a flow agent turn's tools
> ONLY from the step's `capabilities`; the agent's own tool setting (even `tools: all`) narrows that
> list and never adds to it, and connector (MCP) tools are offered only when `conduit_call_tool` is
> listed. A step without the key ran with zero tools and still settled as succeeded, with an answer
> written without them. A text-only agent step is legal, so this never refuses. Contract: a step or
> loop sub-step (the same site walk as the other `atlas_*` rules) on an untemplated
> `nexus://agent/run` or its alias `atlas://agent/run` whose `query` has no `capabilities` key, or
> `capabilities: null`. An explicit `capabilities: []` ("no tools, on purpose") and every other
> non-null value are silent (a templated entry is `atlas_capabilities_not_literal`). Never on
> `nexus://capability/<ref>`, an unknown operation, a templated executor or another scheme. Field and
> step id exactly as the other atlas findings (`steps.<id>`; a loop sub-step
> `steps.<id>.loop.steps[<index>]` with step id `<id>.<sub-id>`); message and suggestion from spec
> `atlasExecutor.agentNoCapabilities`, the message taking the quoted step id. Not a stored-bytes
> concern (a warning). Existing fixtures that run an agent without `capabilities` now also carry the
> warning; their expectations are subset checks and did not change. Fixtures:
> `warn-atlas-agent-no-capabilities.yaml` (key absent), `warn-atlas-agent-no-capabilities-loop-substep.yaml`
> (`capabilities:` null on a loop sub-step), and the controls `valid-atlas-agent-capabilities-listed.yaml`
> (connector tools), `valid-atlas-agent-capabilities-empty.yaml` (`[]`, both spellings, loop sub-step too),
> `valid-atlas-capability-no-capabilities.yaml` (a capability step and a templated executor), each
> forbidding the code; all five shared byte for byte with the Go port (kept out of Prettier). Test:
> `test/v0480-atlas-agent-no-capabilities.test.ts` (also `null` / `~` at the top level, the alias, a
> non-list value, a templated entry, an unknown operation, another scheme).

> **Not mirrored, AIgentFlow v2.999.0: `model_refused_at_region`.** The reference warns at save
> when its platform data-residency rule refuses a literal `ai://` step where it stands, and names
> the region that passes. It needs the provider catalogue, so neither port produces it (same class
> as `compliance_catalog_missing`; Go port PARITY #14). Docs only: no rule, no spec change.

> **Not mirrored, AIgentFlow v2.1025.0: `max_tokens_small_for_reasoning`.** The reference warns at
> save when a model that reasons without being asked gets a literal `max_tokens` below 4000: the
> reasoning can use all of it. Whether a model reasons unasked is a catalogue fact, so neither port
> produces it (same class as `max_tokens_below_model_minimum`; Go port PARITY #14). Docs only: no
> rule, no spec change.

> **Not mirrored, AIgentFlow v2.1018.0: `max_tokens_below_model_minimum`.** The reference warns at
> save when a literal `max_tokens` on a literal `ai://` model (or a failover entry) is below the
> minimum that model's catalogue row accepts. It needs the provider catalogue, so neither port
> produces it (same class as `model_refused_at_region`; Go port PARITY #14). Docs only: no rule, no
> spec change.

> **Not mirrored, AIgentFlow v2.1019.0: `aiv_agent_foreign_unpinned` (ERROR).** The reference's
> validate door refuses a step that would start a Nexus agent turn with another organization's agent
> (an `aiv://` agent that declares tools, MCP, skills or resources, or a `nexus://agent/run` step
> naming `@org/name`) without an exact pinned release, from a publisher the deployment does not
> trust. It needs a registry read as the caller and the deployment's configuration, so neither port
> produces it (Go port PARITY #14). Docs only: no rule, no spec change.

> **Not mirrored, AIgentFlow v2.1029.0: `output_schema_field_never_stored` (WARNING).** The
> reference names an `output_schema` field its step never stores, e.g. `category` on an `ai://…/chat`
> step, whose structured answer is under `content`. Which fields a step stores comes from the engine's
> own result builders, so neither port produces it (Go port PARITY #14). Docs only: no rule, no spec
> change.

> **Not mirrored, AIgentFlow v2.1044.0: `model_removed` and `model_retiring` (WARNING).** The
> reference names a literal `ai://` model (or a failover entry) that its provider shut down, that is
> no longer offered or that ends on a published date, and suggests a replacement the step can call.
> Which models exist and until when are provider-catalogue facts, so neither port produces them (Go
> port PARITY #14). Docs only: no rule, no spec change.

> **Not mirrored, AIgentFlow v2.1027.0: `aiv_agent_default_mosaic` (WARNING).** The reference's
> validate door says what a run does with an `aiv://` agent whose definition names a default mosaic.
> It needs a registry read as the caller and the deployment's configuration, so neither port
> produces it (Go port PARITY #14). Docs only: no rule, no spec change.

> package 0.44.0 — **a parallel branch that waits for a person (`parallel_branch_parks`, ERROR).** A
> parallel fan-out cannot wait for a branch that waits for a person or an external answer. One finding
> per member of `next.parallel.steps` whose step parks by construction (spec `parallelBranchParks`: an
> `async://human/` executor whose mode is not `announce`, a `wait` scheme, an `async` executor on an
> `external` provider, a `messenger` prompt/confirm/choice), at `steps.<parent>.next.parallel.steps[<index>]`.
> A templated executor is not judged. Tolerated on stored bytes. Fixtures: `invalid-parallel-branch-parks.yaml`,
> the control `valid-parallel-branch-not-parking.yaml`.

> package 0.43.0 — **an executor a legal ruling excludes (`executor_excluded`, ERROR).** HERE Maps is
> excluded (TomTom is the only maps service) and AIgentFlow deleted its `here://` executor, so `here`
> leaves `executorSchemes`. A step or loop sub-step whose scheme (trimmed, lower-cased; a templated
> executor is not judged) is a key of `excludedExecutors.schemes` is refused with that key's advice, and
> is then not also `unknown_executor_scheme` or an executor-URL finding. Field `steps.<id>` /
> `steps.<id>.loop.steps[<index>]`; message `messageFormat` with the step id as written in the finding
> (a sub-step as `parent.child`). The code is in `storedBytesTolerated`. Fixtures:
> `invalid-executor-excluded-here.yaml`, `invalid-executor-excluded-loop-substep-case.yaml`, the control
> `valid-executor-excluded-not-refused.yaml` (the two `valid-executor-here*.yaml` fixtures are gone).

> package 0.42.0 — **a messenger answer is read only under its answer keys (no new code).**
> `SPEC_VERSION` is `2.966.0`. A messenger step that waits for a person (`prompt`, `confirm`, `choice`,
> the operation being the URL's last path segment) commits the person's answer, which replaces the parked
> output; only `response`, `prompt_type`, `platform`, `slack_user_id`, `slack_user_name` exist
> afterwards. Such steps are now human answer steps for `human_answer_field` (WARNING), with their own key
> set and advice from spec `humanAnswerField.messengerAnswer` (byte-identical to the Go library's
> v0.32.0). A `send` step does not wait and keeps its own fields. Fixtures:
> `warn-human-answer-field-messenger.yaml`, `valid-human-answer-field-messenger-reads.yaml`.

> package 0.41.0 — **two warnings for values that silently never arrive.** `SPEC_VERSION` is `2.964.0`.
> (1) `template_default_reversed` (WARNING everywhere): `default` takes the VALUE first, so
> `default "fallback" .x` always renders the literal. Implemented on the same Go-template analyser as
> `template_default_piped` (`src/template/gotmpl-default.ts`, `reversedDefaultCalls`): it fires when the
> first argument of a `default` call is a NON-EMPTY literal (a string other than `""`, a non-zero
> number or character, `true`) and the second is not a literal; `default "" .x`, `default 0 .x`,
> `default false .x` (they fall back to `.x`) and `default "a" "b"` stay silent, as do fields and
> variables named `default`. (2) `ai_step_param_unread` (WARNING): an `ai://` step query key the
> operation never reads (`user_message`, `system`, a top-level `content_parts`, `input` on embed). Spec
> `aiStepParams` (byte-identical to the Go library's v0.31.0): the known keys (derived by the reference
> from its executor schema), the `<provider>_api_key` / `<provider>_base_url` suffixes, the engine prefix,
> the message-level key `content_parts`, the open operation `audio` (not judged), and the aliases behind
> the suggestion. Server-owned keys and removed agentic parameters are refused by their own rules and
> are not reported twice. The operation is the executor URL's last path segment, as the reference reads
> it. Fixtures: `warn-template-default-reversed.yaml`, `valid-template-default-reversed-lookalikes.yaml`,
> `warn-ai-step-param-unread.yaml`, `valid-ai-step-params-read.yaml`. Tests:
> `test/v0410-template-default-reversed.test.ts` and the conformance cases.

> package 0.40.0 — **a step id may not name engine state (one new error).** `SPEC_VERSION` is
> `2.940.0`. A step's output is stored under its id in the mission's `.data` namespace, the same map
> the engine keeps its own bookkeeping in. A step named like one of those keys would overwrite it, so
> the reference refuses such an id; this port reports `reserved_step_id_flow_data` (ERROR). Reserved
> exactly as `flowDataReservedKeys` reserves a `data:` key (its exact keys and its prefixes, same
> reasons). An id that already draws `reserved_step_id_char` or `reserved_step_id_orchestrator` does
> not also draw it; loop sub-step ids are not covered (their outputs are stored under the parent's id).
> Lookalikes stay valid: `a__b`, `untrusted_steps`, `Memory`. Spec: `reservedStepIdFlowData`, byte-identical
> to the Go library's (v0.30.0). Fixtures: `invalid-reserved-step-id-flow-data.yaml` and the control
> `valid-step-id-flow-data-lookalikes.yaml`. Test: `test/v0400-reserved-step-id-flow-data.test.ts`.

> package 0.39.0 — **`EUROPE` is EU-bound (no new code).** `SPEC_VERSION` is `2.917.0`. AIgentFlow's model
> catalogue split the residency codes: `EU` is the 27 member states only, and the new `EUROPE` is the EU
> plus the GDPR-safe European countries (EEA, Switzerland, the UK, a few others). A vendor "EU" lane that
> may process in EEA/CH (Mistral `eu`, the OpenAI EU lane, Azure EU Data Zone) is now `EUROPE`. Such a
> code binds a call to a jurisdiction exactly as `EU` does, so the reference's `euOnlyResidency` accepts
> it. Spec: `complianceResidency.euResidencyCodes` gains `EUROPE`, byte-identical to the Go port's.
>
> - **Fires** under `['EUROPE']`, `['EU', 'EUROPE']`, `[' europe ']` (trimmed, upper-cased) and
>   `['DE', 'Europe']` beside an unpinned region-lane call.
> - **Does not fire** under `['EUROPE', 'US']` (not EU-bound), or on an unknown code such as `EEA` or
>   `EUROPEAN`.
>
> Fixtures, byte-identical to the Go port's: `warn-compliance-residency-unenforced-europe.yaml` and the
> control `valid-compliance-residency-europe-pinned.yaml`. Test: `test/v0390-residency-europe.test.ts`.

> package 0.38.0 — **the inline size and the count are save-door rules (no new code).** `SPEC_VERSION`
> is `2.914.0` (the AIgentFlow release that ships assets; 2.913.0 became another fix, so 0.37.0's label
> names a release that does not carry them). Contract: the reference's `AssetDeclarationProblem` and
> `validateAssets`. Spec: `assetGrammar.declarationInvalid.problems.inlineTooLarge` and
> `assetGrammar.declarationInvalid.tooManyFormat`, byte-identical to the Go port's.
>
> - **Inline size**: right after the inline-pin problem and before the sha256 one, inline `content`
>   longer than `maxBytes` (262144) **UTF-8 bytes** (`TextEncoder`, not `string.length`) is
>   `asset "<name>": inline content is larger than 262144 bytes`.
> - **Count**: before the per-asset findings, more than `maxCount` (32) declared assets is ONE finding
>   at field `assets` (no step): `the flow declares <n> assets, more than 32`.
> - **Does not fire** at exactly 32 assets or exactly 262144 bytes.
>
> Fixtures, byte-identical to the Go port's: `invalid-asset-too-many.yaml`,
> `invalid-asset-inline-too-large.yaml` (131073 two-byte characters: over in bytes, under in
> characters) and the control `valid-assets-at-the-limits.yaml`. Test: `test/v0380-asset-limits.test.ts`.

> package 0.37.0 — **assets (three new ERRORS, one flow key).** `SPEC_VERSION` is `2.913.0`. Contract:
> the reference's `validateAssets` (validation.assets.go) and `AssetDeclarationProblem`
> (flow.assets.go). Spec block: `assetGrammar` (`referencePrefix`, `namePattern`, `sha256Pattern`,
> `maxCount`, `maxBytes`, `sites`, and the three rules with code, message format and suggestion; the
> declaration rule carries its problem texts); `assets` joins the `Flow` key set as
> `map<AssetDefinition>`, a new type with the scalar keys `aiv_ref`, `content`, `sha256`, `trove_key`,
> `version`. A flow-level `assets:` block names long step bodies kept outside the flow; a step string
> value that is exactly `asset://<name>` (one token, no whitespace) is replaced by that text before the
> flow is validated or run.
>
> - **`asset_declaration_invalid`**, per asset sorted by name, field `assets.<name>`, message
>   `asset %q: %s` with the FIRST problem in the reference's order: the name (`namePattern`); no source
>   (a null declaration too); more than one of `content`, `trove_key`, `aiv_ref`; inline content with a
>   `sha256` or `version`; a remote asset without a 64-hex `sha256`; a `trove_key` with a `version`; an
>   `aiv_ref` without a semver `version` (`catalogFlow.versionPattern`); an `aiv_ref` that is not two
>   `catalogFlow.segmentPattern` segments. Fields are read as Go `string`s (`version: 1.0` is "1.0").
> - **`asset_reference_placement`**, per step sorted by id: each distinct name referenced anywhere in
>   the step except its `query` (any depth), `quality_gate.rubric` and a loop sub-step's `query`; field
>   `steps.<id>`, the step id first and unquoted.
> - **`asset_reference_unknown`**, per step after its placement findings: each distinct name referenced
>   anywhere in the step that `assets` does not declare (a null declaration counts as undeclared).
> - **Does not fire** on a string that only mentions `asset://` (`see asset://x`), on a value with
>   whitespace after the prefix (`asset://x `), or on a map KEY. Whether a remote asset exists, its
>   size, the count bound and the sha256 match need trove or aigentverse and are the reference server's
>   checks at `/flows/validate` and run start, not save rules.
> - **Severity**: ERRORS everywhere, never demoted in a loop body. Within a step the reference emits
>   unknown names in its walk order; this port sorts them (the comparison contract is codes and
>   verdict, not order).
>
> Fixtures, byte-identical to the Go port's (v0.27.0): `invalid-asset-declaration.yaml`,
> `invalid-asset-reference-unknown.yaml` (a misspelt name), `invalid-asset-reference-placement.yaml`
> (a step `description`), `invalid-asset-loop-substep-placement.yaml` (a loop sub-step `description`;
> its query is a site) and the control `valid-assets.yaml` (the three source forms, every site, prose
> and a trailing space; forbids all three codes and `unknown_yaml_key`). Test: `test/v0370-assets.test.ts`. Earlier (v2.890.0): the error `atlas_skills_not_literal` (package 0.35.0, below). Earlier (v2.878.0): the warning `human_answer_field` (package 0.34.0, below). Earlier (v2.854.0): six standard template functions (package 0.32.0, below); package 0.33.0 adds the reference's "did you mean" to `unknown_yaml_key` with no grammar change (below). Earlier (v2.851.0): the `storedBytes` option (package 0.31.0, below). Earlier (v2.842.0): `aiflow` became a known executor scheme (package 0.30.1, below). Earlier (v2.841.0): the rule `for_each_items_unresolvable` (package 0.30.0, below). Earlier: it removed the orchestrator (`orchestrator_removed`: the `orchestrator:` block refused whole, the flow-level `tool_discovery` / `discoverable_tools`, and `next: orchestrator`) and every rule that judged the inside of the block (package 0.29.0, below). Earlier: it made `nexus://` the canonical agent-runtime scheme with `atlas://` as its alias, removes signals, dynamic flow modification and campaigns (`signal_removed`, `flow_modification_removed`, `removed_key_ignored`, `campaign_removed`) and drops share links from the removal advice (package 0.28.0, below). Earlier: it removed the `exons://` and `agent://` executors and the `ai://` agent-loop parameters and adds the errors `executor_removed` and `agentic_param_removed` (package 0.27.0, below). Earlier: it added the rule `unknown_function_operation` and a clearer `unknown_executor_scheme` message (package 0.23.0, below). Earlier: the rule `flow_data_key_reserved` (package 0.22.0). Earlier: the `here` executor scheme, the `strict_templates` flow key and the rule `template_default_piped` (package 0.21.0). Earlier: the warning `compliance_residency_unenforced` (package 0.20.0). `orchestrator.region` / `orchestrator.enforce_region` (package 0.19.0). Earlier: the AigentChat executor was removed (package 0.18.0). Earlier additions: the `examples:` block (package 0.17.0), `server_owned_query_key` (package 0.15.1) from the AIgentFlow release after v2.790.0, `credential_endpoint_unpaired` (package 0.15.2) from AIgentFlow v2.793.0 and the release after it, and `display_name_too_long` (package 0.15.3) from AIgentFlow v2.802.0.

> package 0.36.0 — **catalogue sub-flows and partials (three new ERRORS, one scheme, one key).**
> `SPEC_VERSION` is `2.912.0`. Contract: the reference's `validateCatalogFlowSteps`
> (validation.catalogflow.go). Spec block: `catalogFlow` (`refPrefixes`, `segmentPattern`,
> `versionPattern`, and the three rules with code, message format and suggestion); `include` joins
> `executorSchemes`; `flow_version` joins the `StepDefinition` and `LoopStepDefinition` key sets.
> `flow://aiv/<org>/<name>` runs a published catalogue flow as a sub-flow; `include://aiv/<org>/<name>`
> is replaced by a published flow's steps before the flow runs; `flow_version` pins the published
> version (omitted, the newest is used).
>
> - **`catalog_ref_invalid`** fires on an untemplated `flow://aiv/…` or `include://aiv/…` URL whose
>   resource is not exactly two segments of `segmentPattern` (field `steps.<id>.executor`).
> - **`flow_version_invalid`** fires on a catalogue step whose `flow_version` is not a strict semver
>   (`versionPattern`; a pre-release is allowed), field `steps.<id>.flow_version`.
> - **`flow_version_not_catalog`** fires on `flow_version` on any other step (a model step, a
>   `flow://stored/…` child, an `aiv://` agent), field `steps.<id>.flow_version`.
> - **Does not fire** on a templated catalogue URL (judged when rendered), on a pinned, floating or
>   pre-release version, or on a partial. Whether the ref resolves, the child's output contract and the
>   expansion of a partial need the catalogue and are the reference server's checks, not save rules.
> - **Severity**: ERRORS everywhere, never demoted in a loop body. **Addressing**: as above; a loop
>   sub-step `steps.<id>.loop.steps[<index>]` with the composite step id. The message takes the step id
>   first, unquoted, and the version quoted (Go `%q`), as the reference prints them.
>
> Fixtures, byte-identical to the Go port's (v0.26.0): `invalid-catalog-flow-version-not-semver.yaml`,
> `invalid-catalog-flow-version-placement.yaml` (a model step and a stored child),
> `invalid-catalog-ref.yaml` (three segments, one segment), `invalid-catalog-loop-substep-flow-version.yaml`
> (a loop sub-step: an error) and the control `valid-catalog-flows.yaml` (pinned, floating, templated,
> pre-release, a partial and a loop sub-step; forbids all three codes). Test:
> `test/v0360-catalog-flows.test.ts`.

> package 0.35.0 — **`atlas_skills_not_literal` (new ERROR).** `SPEC_VERSION` is `2.890.0`. Contract:
> the reference's agent-run branch of its Nexus step rules, beside `atlas_model_not_literal`. Spec
> block: `atlasExecutor.skillsNotLiteral` (code, message format, suggestion). On an agent run,
> `query.skills` names the organization's templates the run starts with; like the agent, the model
> and the capabilities, that choice is fixed in the flow, so data from a run's inputs or from outside
> can never pick it.
>
> - **Fires** on a `nexus://agent/run` step (and its `atlas://agent/run` spelling), top level or loop
>   sub-step, whose `query.skills` holds `{{` anywhere: a string entry, an object entry's `ref` or
>   `version`, any nested value, or a templated scalar in place of the list (the same deep walk as
>   `capabilities` and `model`).
> - **Does not fire** on a `nexus://capability/<ref>` step (`skills` there is a tool argument), on
>   literal skills (`['@a/s', {ref: '@a/t', version: '1.2.0'}]`), or on a templated `query.files`:
>   files are run input, and no save rule judges them.
> - **Severity**: an ERROR everywhere, never demoted in a loop body, like every atlas code.
>   **Addressing**: the step (`steps.<id>`; a loop sub-step `steps.<id>.loop.steps[<index>]` with the
>   composite step id). Message and suggestion are the reference's text.
>
> Fixtures, byte-identical to the Go port's (v0.25.0): `invalid-atlas-skills-not-literal.yaml` (a
> string entry), `invalid-atlas-skills-object-template.yaml` (a templated `version`, the `atlas://`
> spelling), `invalid-nexus-loop-substep-skills-not-literal.yaml` (a loop sub-step: an error, not a
> warning) and the control `valid-atlas-skills-lookalikes.yaml` (literal skills with a versioned object,
> templated `files` on an agent run, templated `skills` and `files` on a capability step; forbids every
> atlas code). Test: `test/v0350-atlas-skills-not-literal.test.ts`.

> package 0.34.0 — **`human_answer_field` (new WARNING).** `SPEC_VERSION` is `2.878.0`. Contract: the
> reference's `humanAnswerFieldWarnings` (`validation.humananswer.go`), called on every template that
> parses. Spec block: `humanAnswerField`. Every door a person answers a human step through commits
> `response` (plus `comments` and `timed_out`) and nothing else, so a read of any other key renders
> "<no value>" with no error. The motivating incident: a demo flow read `.step.response.content` on a
> human step, the answer rendered `<no value>`, a guard ran `atoi` over it and the run could not
> continue.
>
> - **Human answer steps**: top-level steps whose `executor` starts with `async://human/`, with a
>   non-empty remainder whose mode (up to its first `/`) is not `announce` (the reference's
>   `AsyncHumanParkURL`: `async://human//x` is one, `async://human/` is not). Never a loop sub-step.
> - **Sites**: every template `validators/templates.ts` checks, and only one with no syntax or
>   function finding (the reference judges a template only when its parse succeeds). `.data.<h>.<x>`
>   (h a human step, x not an answer key) anywhere; `.step.response.<x>` only in a human step's OWN
>   `next.conditions[i].if` and OWN `post_processing[i]` (values and `if` guard).
> - **Severity**: a WARNING everywhere (never an error, never demoted or promoted by position,
>   untouched by `storedBytes` and `strictRegistries`); `valid` is unaffected.
> - **Addressing**: the site's field path and the step whose template it is, exactly the reference's
>   (AIgentFlow's save door dedupes the Go port's findings against its own by code and field). One
>   finding per distinct reference per site, ordered by message. Messages and suggestion are the
>   reference's text, `%q` being `goQuote`.
>
> **Where this port approximates the reference.** The reference walks Go's parse tree
> (`walkRootFieldChains`); this port has none, so `template/gotmpl-fields.ts` tokenizes each action
> (strings, raw strings, character literals and comments skipped) and follows the block structure
> with a stack. Root field: a `.` that starts a word (after whitespace, `(`, `|`, `=`, `,` or at the
> start of the pipeline) followed by identifiers; `$.data…`, `$x.data…`, `(expr).data…` and `1.5`
> never are. Judged: `if` / `else if` pipelines, bodies and else branches; the pipelines of `range`
> and `with`; `define` and `block` bodies; `template` / `block` arguments. Not judged: the bodies and
> else branches of `range` and `with`. Go accepts `else if` only inside an `if` and `else with` only
> inside a `with`; any other `else <keyword>` does not parse, so the scanner then yields nothing, as
> the reference does. Known limits: a chain whose text is not clean identifiers is dropped (a
> missed warning, never a false one); and a template this port's approximate syntax checker accepts
> but Go's parser refuses (the existing template-syntax divergence) is still scanned here, so it may
> carry a `human_answer_field` warning beside no syntax finding, where the Go port and the reference
> report `template_syntax_error` instead. Such a template fails at run time either way. Over the shared manifest (51 cases, expectations produced by the
> reference), the five fixtures and the whole conformance corpus, the two ports raise identical
> `human_answer_field` (code, field) sets.
>
> **Also in 0.34.0:** `break` and `continue` are template keywords in the syntax checker
> (`template/gotmpl-syntax.ts`); they were read as calls to unknown functions and drew a
> `template_function_unknown` warning the Go port and the reference never raise.
>
> Fixtures, byte-identical to the Go port's (v0.24.0): `warn-human-answer-field-post-processing.yaml`,
> `warn-human-answer-field-next-condition.yaml`, `warn-human-answer-field-data-read.yaml`,
> `warn-human-answer-field-loop-substep.yaml` and the control `valid-human-answer-field-lookalikes.yaml`
> (forbids the code). Manifest: `test/conformance/human-answer-field-cases.json` (byte-identical),
> pinning every finding's field, step id, message and suggestion. Test:
> `test/v0340-human-answer-field.test.ts`.

> package 0.33.0 — **`unknown_yaml_key` says which key was meant (no new rule, no new code).**
> `SPEC_VERSION` stays `2.854.0`: no grammar changed, the spec only gains the data block `keyAliases`
> (precedent: `serverOwnedQueryKeys` and `credentialEndpointPairing`, both added with `specVersion`
> unchanged). It is the reference's `KEYHINT_ALIASES` verbatim (AIgentFlow #322), an object of
> lower-cased guess → ordered list of grammar keys; AIgentFlow gates its own table against this
> block. `validators/keyHints.ts` ports the reference's `closeKeys` (`aigentflow.parser.keyhints.go`):
> the alias targets of the lower-cased guess first, in table order, only those the parent type
> declares; then every declared key within an edit distance of `max(2, ⌊bytes/3⌋)`, nearest first;
> deduplicated. When non-empty, the message gains `` Did you mean `a` or `b`?`` at its end; the
> suggestion ("Known keys here: …") is unchanged. Go string semantics are reproduced exactly, so both
> ports print the same text: Go's `strings.ToLower` (simple case mapping: `İD` folds to `id`), the
> distance in CODE POINTS (Go `[]rune`) and the threshold over the UTF-8 BYTE length (Go `len`: the
> 9-character, 13-byte `mäx_ïtëmß` may be 4 edits away). Two choices shared with the Go port (v0.23.0):
>
> - **Ties** keep the SORTED key order both ports print as "Known keys here"; the reference keeps its
>   struct declaration order, which the spec does not carry, so two keys at the same distance may be
>   listed in the other order there. The set offered is the same.
> - **A retired key gets no hint.** It was spelled right; it names a key the grammar deleted, and its
>   removal sentence tells the author to delete it. A hint would read as "typo" and point at a
>   neighbour: `binary_results` under a mock step would offer `binary_assets`, a different key, not
>   its new name. The reference appends both. The retired-key and connectivity sites with their own
>   advice (`retiredKeys.ts`, `goto_step`) are untouched.
>
> Fixture, byte-identical to the Go port's: `invalid-unknown-key-did-you-mean.yaml`, with the
> manifest `test/conformance/unknown-key-hints-cases.json` (also byte-identical), which pins every
> finding's exact message, including the three that must carry NO hint. Test:
> `test/v0330-key-did-you-mean.test.ts`.
>
> **Also in 0.33.0: the two ports agree byte for byte again.** The Go port's `make parity-check` had
> been red since 0.21.0: each port had written its own spec text and fixtures for
> `template_default_piped`, `strict_templates`, `here://`, `flow_data_key_reserved` and
> `unknown_function_operation`. This copy of the spec stays authoritative and the Go port's is again a
> byte copy of it. Changes here:
>
> - `templateDefaultPiped.suggestion` is the reference's text again (it had lost the closing
>   "(the pipe form of other template libraries does not work here)").
> - `flow_data_key_reserved` and `unknown_function_operation` quote the key / step id with
>   `goQuote` (`validators/util.ts`), a port of Go's `strconv.Quote`, which is exactly the
>   reference's `%q`. `JSON.stringify` agreed only on printable text: it wrote BEL as `\u0007` where
>   Go writes `\a`, and kept DEL, U+00A0 and U+2028 raw where Go escapes them. Pinned against values
>   Go produced: `test/v0330-go-quote.test.ts`. The other sites that still use `JSON.stringify` as `%q`
>   (`reservedInputs`, `responseExpectation`, `stepMaxDuration`, the removed-surface messages) are
>   unchanged; they differ from Go only for a step id or key holding such a character.
> - Fixtures: both ports carry the UNION, byte-identical. Where the two had different files under one
>   name, this port's keeps the name and the Go port's is the `-alt` one (eight). New:
>   `valid-function-operation-scheme-case.yaml` (`FUNCTION://` is not judged; the Go port lower-cased
>   the scheme and refused it, which the reference does not). No case was loosened.

> package 0.32.0 — **six standard template functions (no new rule).** `SPEC_VERSION` is `2.854.0`.
> AIgentFlow 2.854.0 registers `list`, `dict`, `first`, `last`, `floor` and `ceil`; they join
> `templateFunctions`, so a template using them no longer draws `template_function_unknown`.
> Release order: AIgentFlow 2.854.0 must be live before a validator with this list runs on that fleet.
> Fixture, byte-identical to the Go port's (v0.22.0): `valid-template-collection-functions.yaml`.

> package 0.31.0 — **`storedBytes` option (no new rule).** `SPEC_VERSION` is `2.851.0`; no grammar
> changed between 2.842.0 and 2.851.0. The reference LOADS a stored flow that trips a rule it tightened
> after the flow was saved and refuses it only at the SAVE door (`FlowParser.refuseRetroactively`); the
> removed agent surfaces are logged on load and refused at run start. A caller that re-judges STORED
> bytes passes `{ storedBytes: true }` and gets the codes of the spec block `storedBytesTolerated`
> (16: `executor_config_env_scope`, `mock_delay_invalid`, `for_each_items_unresolvable`,
> `invalid_executor_url`, `unknown_function_operation`, `loop_substep_next_*`, the two
> `expression_function_*_use` rules, the six removed-surface codes) as WARNINGS: only the severity
> changes, `valid` follows the remaining errors, every other error stays an error, a parse failure is
> never demoted. A save or publish gate leaves it off. Test: `test/v0310-stored-bytes.test.ts` (every
> conformance fixture; every listed code must be raised by one). NOT mirrored (AIF-only advisories):
> `cel_unknown_reference`, `data_read_before_write`, `script_compile_error`, `subflow_not_found`.
> No divergence from the Go port (v0.21.0).

> package 0.30.1 — **`aiflow://` is a known scheme (no new rule).** `SPEC_VERSION` is `2.842.0`.
> AIgentFlow resolves `aiflow://{org_handle}/{flow_handle}[/v{n}]` as the alias for a stored flow, but
> the vendored list lacked it, so the validator warned `unknown_executor_scheme` with "Did you mean
> 'flow'?" and an author followed it to a form that fails at run time. `aiflow` is now in
> `executorSchemes`; nothing else changes. The shared executor-URL parser still needs authority plus
> path, so `aiflow://onlyone` stays `invalid_executor_url`; a typo such as `aiflw://` suggests
> 'aiflow'. NOT mirrored: the reference's run-time alias checks (org id form, handle grammar, `/v<n>`),
> so `aiflow://org/flow/v3` draws no finding. Fixtures, byte-identical to the Go port's:
> `valid-executor-aiflow-alias.yaml` and `invalid-executor-aiflow-one-segment.yaml`. No divergence from
> the Go port.

> package 0.30.0 — **`for_each.items` shape (new ERROR).** `SPEC_VERSION` is `2.841.0`. Contract: the
> reference's save-door rule "for_each items shape" (a pure function of the document; AIgentFlow refuses
> the flow at save and tolerates it when loading an old stored flow). Spec block: `forEachItemsShape`
> (vendored byte for byte from the Go port, v0.20.0).
>
> **`for_each_items_unresolvable`** (ERROR, a new code): field `steps.<stepID>.for_each.items` (the
> addressing of `for_each_items_required`), `stepId` set, top-level steps with a `for_each` block only
> (loop sub-steps are not judged). It fires when `for_each.items`, read as a Go `string` field, is
> non-empty, contains NO `{{`, and its text trimmed of surrounding whitespace is not a JSON ARRAY (it
> does not parse with `JSON.parse`, or the result is not an array). A number or boolean scalar is read
> as its source text, as everywhere in this port (`items: 5` is the text `5` and fires); a mapping or
> list gets no finding; an empty or missing `items` stays `for_each_items_required` alone; whitespace-only
> text is non-empty and fires.
>
> | `items` text                                                           | verdict                       |
> | ---------------------------------------------------------------------- | ----------------------------- |
> | `.data.seed.list`, `a, b, c`, `{"a": 1}`, `null`, `42`, `"str"`, `[1,` | `for_each_items_unresolvable` |
> | any text containing `{{`                                               | no finding                    |
> | `["a","b"]`, `[]`, `[1,2]`                                             | no finding                    |
>
> Message: `for_each.items "<value>" is neither a template ({{ … }}) nor a JSON array, so it can never
resolve to a list; write {{ .data.<step>.<field> }} to read a value, or a JSON array literal such as
'["a","b"]'`, the value (untrimmed) cut to 60 code points with `…` appended when longer. Suggestion:
> `Wrap the path in braces: {{ .data.<step>.<field> }}`. Fixtures, byte-identical to the Go port's:
> `invalid-for-each-items-{bare-path,null-literal,object-literal,plain-text}.yaml` (exactly the one new
> error) and `valid-for-each-items-forms.yaml` (the false-positive side). No divergence from the Go port.

> package 0.29.0 — **the orchestrator is removed (BREAKING).** `SPEC_VERSION` is `2.838.0`. Contract:
> the reference's validator contract for the orchestrator removal, which amends the 0.28.0 ones.
>
> **`orchestrator_removed`** (ERROR, a new code): (a) a top-level `orchestrator` key with ANY
> non-null value (a mapping of any shape, `{}` included, or a scalar or list; field
> `orchestrator`); (b) a top-level `tool_discovery` or `discoverable_tools` with any non-null value
> (`''` and `[]` included; field = the key); (c) a top-level step whose `next.default`, or any
> `next.conditions[].goto`, is exactly `orchestrator` (one finding per step, field `steps.<id>`, with
> the step id; with or without a block). A YAML null is absent. The three keys stay in `knownKeys`,
> typed `any`, so none is an unknown key. Loop sub-steps keep `loop_substep_next_sentinel`; the step
> id `orchestrator` stays reserved (`reserved_step_id_orchestrator`); step query keys are never
> judged by this code (`tool_discovery` on `ai://` stays `agentic_param_removed`).
>
> _The block is refused WHOLE._ Nothing inside it is judged, so every orchestrator rule is deleted:
> `orchestrator_exons_required`, `orchestrator_exons_parse_failed`, `orchestrator_exons_no_provider`,
> `exons_resources_unhonoured`, `orchestrator_mode_invalid`, `orchestrator_owner_needs_yield`,
> `orchestrator_trigger_unknown`, `orchestrator_timer_no_interval`, `orchestrator_timer_bad_interval`,
> `orchestrator_tool_unknown`, `orchestrator_tool_withheld`, `orchestrator_human_question_timeout_invalid`,
> `orchestrator_enforce_region_needs_region`, `orchestrator_next_requires_orchestrator` and
> `tool_discovery_invalid` (its flow-root surface is `orchestrator_removed`, the orchestrator's went
> with the block, and the step-query surface was never read after v2.833.0). The 0.28.0 arms that
> looked into the block go too: `signal_removed` for `enable_signals: true` and for signal tool
> names, `flow_modification_removed` for the `dfm_suggestion` trigger, `campaign_removed` for
> campaign tool names and triggers, and the `removed_key_ignored` warning for
> `enable_signals: false`. Kept: `signal_removed` / `flow_modification_removed` on steps, the
> `checkpoint.pre_dfm` warning and the `campaign` block (a flow with both blocks gets one finding
> for each). `compliance_residency_unenforced` no longer has an orchestrator site, and the built-in
> `.exons` frontmatter reader is deleted (no rule reads an `.exons` document any more). Divergences
> #12 and #16 are closed.
>
> _Advice._ The signal and campaign suggestions are AIgentFlow's current texts (they name only what
> is still refused), the orchestrator advice is `SUGGESTION_REMOVED_ORCHESTRATOR_ADVICE`, and the
> residency suggestion no longer mentions the orchestrator. Also: `exons_uploads: null` is absent
> (the reference's typed block decodes a null as nothing), and the retired `budget:` advice is the
> reference's current text.
>
> _Spec._ Removed: `orchestrator`, `orchestratorToolAllow`, `exons`, the tool/trigger lists and
> their messages in `removedSignalSurfaces` / `removedCampaignSurfaces`,
> `complianceResidency.orchestratorField` / `siteOrchestrator`, and the knownKeys types
> `OrchestratorDefinition` / `OrchestratorTriggerDef`. Added: `removedOrchestratorSurfaces`.
> `src/spec/index.ts` drops `ORCHESTRATOR_TRIGGERS`, `ORCHESTRATOR_TOOLS`, `ORCHESTRATOR_MODES`,
> `ORCHESTRATOR_TOOL_ALLOW`, `EXONS`, `REMOVED_ORCHESTRATOR_TOOLS` and
> `REMOVED_ORCHESTRATOR_TRIGGERS`, and adds `REMOVED_ORCHESTRATOR_SURFACES` (internal accessors,
> not part of the package's public API).
>
> _Fixtures_, byte-identical to the Go port's (v0.19.0). Added:
> `invalid-orchestrator-removed-{block,empty-block,scalar,inner-surfaces,enable-signals-false,
tool-discovery,discoverable-tools,next-default,next-with-block,next-condition}`,
> `valid-orchestrator-removed-not-refused`, `invalid-agentic-param-tool-discovery-only`. Edited (the
> orchestrator part removed): `valid-compliance-residency-{pinned,silent-providers}`,
> `warn-compliance-residency-unenforced`, `valid-duration-numeric-zero`,
> `invalid-campaign-removed-block`, `valid-removed-surfaces-not-refused`,
> `invalid-reserved-step-id-orchestrator` (description). Deleted (they judged the inside of the
> block): `invalid-orchestrator-{enforce-region-no-region,exons-attributes,exons-no-provider,
exons-no-spec,exons-resources,exons-spec-invalid,exons-unclosed-frontmatter,human-question-timeout,
owner-no-yield}`, `valid-orchestrator-{exons-resources-empty,human-question-timeout,monitor,
region,region-enforced,tool-allow-absent,tool-allow-consistent}`,
> `warn-orchestrator-tool-withheld-{ask-human,named}`, `{invalid,valid}-tool-discovery-vocabulary`,
> `invalid-campaign-removed-{tool-lists,triggers}`, `invalid-flow-modification-removed-trigger`,
> `invalid-signal-removed-{enable-signals,tool-lists}`,
> `warn-removed-key-ignored-enable-signals-false`.

> package 0.28.0 — **`nexus://` with `atlas://` as its alias; signals, DFM and campaigns removed
> (BREAKING).** `SPEC_VERSION` is `2.837.0`. Contracts: AIgentFlow's traps doc, sections "An executor
> scheme with two spellings", "AGENTCUT B1 validator contract" and "AGENTCUT B2 validator contract".
>
> _`nexus://` (AIgentFlow v2.835.0)._ `nexus` joins `executorSchemes` (no `unknown_executor_scheme`
> warning). The `atlasExecutor` block names `scheme: nexus` and `aliases: [atlas]`; every rule
> (`atlas_operation_unknown`, `atlas_agent_missing`, `atlas_agent_not_literal`,
> `atlas_capabilities_not_literal`, `atlas_prompt_missing`, `atlas_prompt_both`,
> `atlas_capability_ref_invalid`, `atlas_model_not_literal`, `atlas_param_refused`) answers
> identically for both spellings; the codes keep their `atlas_` prefix, and the messages say
> `nexus://` / "Nexus". The scheme match stays exact and case-sensitive. An AigentChat-shaped
> `nexus://<org>/<agent>` (that executor was removed in v2.819.0) is now `atlas_operation_unknown`,
> no longer an `unknown_executor_scheme` warning; `aigentchat://` stays an unknown scheme.
>
> _Signals and DFM (AIgentFlow v2.834.0)._ **`signal_removed`** (ERROR): `orchestrator.enable_signals:
true`; one of `aif_signal_complete`, `aif_signal_need_human`, `aif_signal_delegate`,
> `aif_signal_need_tool`, `aif_signal_modify_flow` in `orchestrator.tools`, `deny_tools`,
> `require_approval_for` (field = the list) or in the orchestrator definition's `tools.allow` (field
> `orchestrator.exons`), ONE finding per list naming the removed names in list order, each once; and
> `enable_signals` on an `aiv://` step or loop sub-step (on presence, null included).
> **`flow_modification_removed`** (ERROR): a `dfm_suggestion` trigger (one finding, field
> `orchestrator.triggers`) and `flow_modification_allowed` in any step's or loop sub-step's query.
> Step keys skip templated executors, removed schemes and `flow://` (its query is the child's inputs).
> **`removed_key_ignored`** (WARNING, never an error): `checkpoint.pre_dfm` (any non-null value; AIgentFlow
> wrote it into stored flows itself) and `orchestrator.enable_signals: false`. A YAML null on either
> block key is absent.
>
> _Campaigns (AIgentFlow v2.836.0)._ **`campaign_removed`** (ERROR): a `campaign` key with ANY non-null
> value (field `campaign`; the block is refused whole), one of `aif_campaign_spawn`,
> `aif_campaign_status`, `aif_campaign_results`, `aif_campaign_cancel` in one of the four tool lists
> (one finding per list), and a `campaign_child_completed` / `campaign_child_failed` trigger (one
> finding, the removed types in order). Steps are never judged.
>
> _Removals._ The removed tool and trigger names leave `orchestrator.tools` / `orchestrator.triggers`
> but are TOLERATED by `orchestrator_tool_unknown` and `orchestrator_trigger_unknown` (also under
> `strictRegistries`), so each is reported once, with advice. `orchestrator_tool_withheld` loses its
> signal exemption and its campaign arm and never names a removed tool; `orchestratorToolAllow` drops
> `enableSignalsDefault`, `signalTools` and `campaignTools`. The campaign rules are deleted
> (`campaign_requires_orchestrator`, `campaign_handoff_step_unknown`,
> `campaign_invalid_max_credits_per_child`, `campaign_no_child_flows`, `campaign_child_flow_no_id`, and
> the retired-key arm for `campaign.budget_max_per_child`), and the `campaign` block decodes untyped
> (`knownKeys`: `any`; `CampaignConfig` and `CampaignChildFlowDef` are gone), so nothing inside it is
> an unknown key. `enable_signals` and `pre_dfm` stay in `knownKeys`.
>
> _Share links (AIgentFlow v2.837.0)._ The `executor_removed` / `agentic_param_removed` suggestion is
> AIgentFlow's current `SUGGESTION_REMOVED_AGENT_ADVICE`: it writes `nexus://`, says share links no
> longer exist, and names the run's responsible person.
>
> _Fixtures_, byte-identical to the Go port's (v0.18.0). Added: `valid-nexus-agent-run`,
> `valid-nexus-capability`, `valid-atlas-alias-agent-run`, `invalid-nexus-agent-missing`,
> `invalid-nexus-loop-substep-agent-not-literal`, `invalid-nexus-aigentchat-shape`,
> `invalid-signal-removed-{enable-signals,tool-lists,aiv-step}`,
> `invalid-flow-modification-removed-{trigger,step}`,
> `warn-removed-key-ignored-{pre-dfm,enable-signals-false}`, `valid-signal-surfaces-not-refused`,
> `invalid-campaign-removed-{block,empty-block,retired-key,tool-lists,triggers}` and
> `valid-campaign-surfaces-not-refused`. Renamed: `warn-removed-executor-nexus` →
> `warn-removed-executor-aigentchat` (aigentchat:// only). Edited: `warn-orchestrator-tool-withheld-named`,
> `valid-orchestrator-tool-allow-consistent`, `valid-orchestrator-tool-allow-absent` (no removed names).
> Deleted: `valid-campaign-handoff`, `valid-campaign-decoded-shapes`,
> `invalid-campaign-{handoff-unknown-step,no-child-flows,child-flow-no-id}`,
> `invalid-retired-campaign-budget-max-per-child`, `valid-orchestrator-tool-allow-campaign`,
> `warn-orchestrator-tool-withheld-{campaign,signals-off}`.

> package 0.27.0 — **the agent surfaces are removed (BREAKING).** AIgentFlow v2.833.0 no longer
> runs agents of its own: the `ai://<provider>/…` agent loop, the `exons://` scheme and the
> `agent://` scheme are gone. Two new ERROR codes, both addressed to the step (`steps.<id>`, or
> `steps.<id>.loop.steps[<index>]` for a loop sub-step), as the atlas findings are, so a host that
> merges several verdicts drops a finding only when code and field both match.
> `executor_removed`: a step or loop sub-step whose executor scheme (the text before `://`,
> whitespace-trimmed, case-insensitive) is `exons` or `agent`; and a top-level `exons_uploads` key
> (field `exons_uploads`). A step on a removed scheme yields **only** this code: no
> `unknown_executor_scheme` warning and no executor-URL-shape error. `agentic_param_removed`: an
> `ai://` step or loop sub-step whose `query` carries any of `agentic`, `max_tool_turns`,
> `parallel_tool_calls`, `mcp_server_url`, `tool_auth_token`, `tool_discovery`, `discoverable_tools`,
> `enable_signals`, `deny_tools`, `max_tool_calls`, `require_confirmation`, `guardrails`,
> `timeout_seconds`. A key is refused on **presence**: a null value and `agentic: false` included.
> **One** finding per step, the keys sorted in the message. Only the `ai` scheme is judged. Not
> refused: a templated executor, `aiv://` (it keeps its own `agentic` flag), `atlas://`, any other
> scheme, `tools` / `tool_choice` / `autofix` / `content_parts` / `stream` on `ai://`, the flow-level
> `tool_discovery` / `discoverable_tools`, and the `orchestrator:` block's own keys. The vocabulary
> is the spec block `removedAgentSurfaces`. Removals: `exons` and `agent` leave `executorSchemes`
> (40 protocols; a near-miss no longer suggests them); `spec.exons` keeps only the frontmatter
> delimiter. The rules that judge the **orchestrator's** `.exons` document stay, since the
> orchestrator is not removed in this release; the flow-level `exons_uploads` key stays a known key
> so it reports `executor_removed` rather than `unknown_yaml_key`. `SPEC_VERSION` is `2.833.0`.
> Fixtures: `invalid-exons-step-attributes.yaml` and `valid-exons-step-attributes-skipped.yaml` are
> deleted (both judged an `exons://` step's inline document); added, byte-identical to the Go
> port's: `invalid-executor-removed-{exons,agent,scheme-case-whitespace,loop-substep,
exons-uploads}.yaml`, `invalid-agentic-param-removed{,-false,-null-value,-loop-substep}.yaml` and
> `valid-removed-surfaces-not-refused.yaml` (the no-false-positive control). The Go port carries the
> same two codes (v0.17.0).
>
> package 0.26.0 — **three new rules, and the atlas rules brought in line with the reference.**
> `reserved_input_name` (error): an input the flow declares under the top-level `query:` map, or as an
> `input_schema` field name, that starts with two underscores. That namespace belongs to the platform
> (the acting person, the credential manifest, the untrusted-input marker), and a value or default
> written under such a name is never delivered. Every name the platform reserves today starts with
> `__`; one leading underscore (`_private`) or an inner `__` (`a__b`) is an ordinary name. Fields:
> `query.<name>` (names sorted) and `input_schema.fields.<name>` (file order), no step id. The schema
> field is addressed by **name**, not by index like this port's other `input_schema` findings, because
> the reference reports it that way and a host that merges several verdicts drops a finding only when
> code and field both match. `atlas_model_not_literal` (error): an `atlas://agent/run` step whose
> `query.model` holds a string containing `{{` anywhere (provider, model, reasoning_effort, or any
> nested value). The model choice is fixed in the flow, never computed from input.
> `atlas_param_refused` (error): **one** finding per atlas step listing, sorted, the `query` keys the
> platform owns. An agent run refuses `api_key`, `attribution`, `base_url`, `host`, `idempotency_key`,
> `org_id`, `person`, `untrusted_input`, `untrusted_input_override`, `url`, `user_id`; a capability step
> refuses only `attribution`, `idempotency_key`, `untrusted_input`, `untrusted_input_override` (its
> query is the tool's own arguments, so a `url` is legitimate there). The key sets live in the spec
> block `atlasExecutor.paramRefused`; the reserved-name prefix in the new top-level block
> `reservedInputNames`.
>
> _Alignments (the reference is authoritative; the old behaviour was looser)._ `agent`, `prompt` and
> `prompt_template` are present only when they are non-empty strings **after trimming whitespace**: an
> `agent` that is not a string (`42`) is missing, `prompt: "   "` is absent, and `prompt: ""` next to a
> `prompt_template` is **not** `atlas_prompt_both`. The `{{` check on `capabilities` is deep (any
> string entry or nested string) and applies to every `atlas://` step with a valid operation. The
> capability reference pattern is now `^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$` (a dot or colon is refused).
> An `atlas://` URL that the shared executor-URL shape refuses is no longer skipped by the atlas
> rules: it is split at the first slash after `atlas://` and judged (a reference with a dot is
> `atlas_capability_ref_invalid`, `atlas://agent/run/extra` is `atlas_operation_unknown`); the shape's own
> `invalid_executor_url` finding is still reported beside it. The scheme match stays exact. The
> `atlas_agent_missing` message now ends "missing, empty or not a string". `specVersion` is unchanged
> (`2.831.0`). Modules: `validators/executors.ts`, `validators/reservedInputs.ts`. Gates: thirteen new
> shared fixtures (one invalid per code, the valid ones forbid every atlas code, `reserved_input_name`
> and `unknown_executor_scheme`), byte-identical with the Go port, and
> `test/v0260-atlas-contract.test.ts`. On the 227 bundled example flows plus the six atlas examples,
> both ports report zero new findings and agree finding for finding (0 errors, 36 warnings).

> package 0.25.0 — **the `atlas://` executor scheme and seven rules**. `atlas` becomes a known
> scheme (no `unknown_executor_scheme` warning). The URL form is `atlas://<provider>/<resource>`:
> provider `agent` has the single resource `run`, provider `capability` takes a capability reference
> as its resource. Seven new **errors**, all with the step as `field` (a loop sub-step reports its
> sub-step path and the composite `parent.child` step id):
> `atlas_operation_unknown` (any other provider, or `agent` with a resource other than `run`);
> `atlas_agent_missing` (an agent run whose `query.agent` is absent, empty or not a string);
> `atlas_agent_not_literal` (`query.agent` contains `{{`: the agent is always written out, never
> computed from input); `atlas_capabilities_not_literal` (a string entry of `query.capabilities`
> contains `{{`); `atlas_prompt_missing` and `atlas_prompt_both` (an agent run takes exactly one of
> `query.prompt` and `query.prompt_template`; an empty string counts as absent);
> `atlas_capability_ref_invalid` (the reference fails `^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$`).
> Templates in `prompt`, in `inputs` values and in a capability's `args` are fine. A templated
> executor is skipped, an unparsable URL stays `invalid_executor_url`'s, and the scheme match is
> exact (`ATLAS://` is a known scheme but gets none of these rules). The shape check runs first, so
> a reference containing a character outside letters, digits, `_`, `-` and `/` (for example a dot
> or colon) is reported as `invalid_executor_url` and never reaches the reference pattern.
> `specVersion` is unchanged (`2.831.0`). Module: `validators/executors.ts`; spec block
> `atlasExecutor`. Gates: thirteen `invalid-atlas-*` / `valid-atlas-*` fixtures (the valid ones
> forbid every atlas code and `unknown_executor_scheme`), shared byte for byte with the Go port, and
> `test/v0250-atlas-executor.test.ts`. On the 227 bundled example flows both ports report no new
> findings.

> package 0.24.0 — **`potential_infinite_loop` fires only on a cycle with no way out**, in step
> with the reference. It used to fire on every cycle reachable from the start step, so a deliberate
> ask-again loop (a step that routes back until a condition sends it onward) carried a warning that
> told the author nothing. The reference now computes the strongly connected sets (Tarjan) over
> `next.default` and `next.conditions[].goto` edges reachable from start (markers `null` /
> `orchestrator` and unknown steps are not followed; `end` is an ordinary step) and warns once when
> a cyclic set (more than one step, or a self-loop) has no exit. A member leaves the set when it has
> no `next`, its `next` has `parallel` (a fan-out is treated as an exit, not guessed at), its
> `next.default` is empty (when no condition matches the flow ends), or any default or condition
> target is `null`, `orchestrator` or a step outside the set. Code and severity are unchanged; the
> message now ends "a cycle of steps has no way out" and the suggestion asks for a `next.conditions`
> branch that leaves the cycle. It cannot prove an exit ever fires; that is undecidable from the
> YAML. Module: `validators/connectivity.ts`. Gates: ten `valid-cycle-*` / `warn-cycle-*` fixtures
> (the valid ones use `forbidWarningCodes`, the only way to assert a false-positive risk), shared
> byte for byte with the Go port. On the 227 bundled example flows both ports report 0 findings.

> package 0.23.0 — **`unknown_function_operation`**, in step with the reference (AIgentFlow
> v2.831.0; `specVersion` 2.831.0). One new **error**: a step or loop sub-step whose executor
> is `function://<a>/<b>` where `<a>/<b>` is not one of the 32 registered built-ins. Before
> this, `function://utils/noop` validated and then failed every run with "function
> 'utils/noop' not found".
>
> | Rule (reference)                             | Code                         | Severity | Module                                               |
> | -------------------------------------------- | ---------------------------- | -------- | ---------------------------------------------------- |
> | `validateFunctionOperationKnown` (parser.go) | `unknown_function_operation` | error    | `validators/executors.ts`, spec `functionOperations` |
>
> - **Operation** = authority + `/` + path of the executor URL (so `binary-processor/validate-and-store`).
>   The set is closed and sorted in spec `functionOperations.operations`. Templated executors
>   (containing `{{`), unparsable URLs (`invalid_executor_url` owns them) and other schemes are
>   skipped; the scheme match is exact and case-sensitive.
> - **Finding.** Field `steps.<id>.executor` (loop sub-step: `steps.<id>.loop.steps[i].executor`,
>   step id `<id>.<sub>`); message `step "<id>" uses function://<op>, which is not a built-in
function. Available: <sorted list, ", ">`; the suggestion carries the list.
> - **Divergence 23** (below): the reference tolerates this code on its load door.
> - **`unknown_executor_scheme` text (still a warning).** For `decide` the message appends
>   `Decision models run through ai://{provider}/decide (for example ai://openai/decide), not
through a scheme of their own.`; for any other unknown scheme with a known scheme within
>   edit distance 2 (case-insensitive; the closest, ties to the alphabetically first) it
>   appends `Did you mean '<scheme>'?`. No verdict changes.

> package 0.22.0 — **`flow_data_key_reserved`**, in step with the reference (AIgentFlow
> v2.828.0; `specVersion` 2.828.0). One new **error**: a key of the top-level `data:` map
> may not name engine state. `data:` is seeded into the mission's `.data` namespace, which
> is also where the engine keeps its own bookkeeping, so a flow declaring such a key would
> pre-seed or forge it (a taint list, the current flow, the mission's organization).
>
> | Rule (reference)                                               | Code                     | Severity | Module                                                    |
> | -------------------------------------------------------------- | ------------------------ | -------- | --------------------------------------------------------- |
> | `FlowDataKeyReservation`, `validateFlowDataKeysAreNotReserved` | `flow_data_key_reserved` | error    | `validators/flowDataKeys.ts`, spec `flowDataReservedKeys` |
>
> - **Reserved** (exact, case-sensitive; spec `flowDataReservedKeys`): `memory`,
>   `orchestrator`, `campaign`, `voiceagent`, `org_id`, `current_flow`, `modified_flow`,
>   `modification_history`, `modification_pending`, `modification_requests`,
>   `bottleneck_state`; or a key starting with `_`, `.`, `memory.`, `orchestrator.`,
>   `campaign.` or `voiceagent.`. Each carries the reference's reason. A key that merely
>   contains a reserved word (`memory_notes`, `orgid`, `my_memory`) or differs in case is legal.
> - **Finding.** Field `data.<key>`, one per key, sorted by key; the message is the
>   reference's `data: key "<key>" is reserved: <reason>. It would write into the engine's
own state, so it is not seeded.` and the suggestion its text (spec keys `messageFormat`,
>   `suggestion`). There is no loop-body twin, so no demotion.
> - **Divergence from the reference's run door.** The reference tolerates this code when a
>   stored flow is _run_ (the key is skipped, the flow still runs) and refuses it at save.
>   This validator answers "would this save", so it is an error here, as for every other
>   save-door rule. Key order is JavaScript's UTF-16 code-unit order, Go's is byte order;
>   they differ only for keys with characters outside the Basic Multilingual Plane.

> package 0.21.0 — **`here://`, `strict_templates` and `template_default_piped`**, in step
> with the reference (AIgentFlow v2.827.0; `specVersion` 2.827.0). Three changes.
>
> 1. **The `here` executor scheme** (`here://maps/{geocode|reverse_geocode|route|places}`) is
>    added to `executorSchemes`, between `getmd` and `homeassistant`; a `here://` step no longer
>    draws `unknown_executor_scheme`. Fixture `valid-executor-here.yaml` forbids that code.
> 2. **`strict_templates`**, a new optional top-level boolean, is a known key (`knownKeys.Flow`).
>    A value that is not a boolean is `invalid_type` (field `strict_templates`). A YAML null and
>    the YAML 1.1 words the reference's decoder still reads into a `bool` (`yes`/`no`/`on`/`off`,
>    `y`/`n`, in the usual cases) are accepted; this port cannot tell a quoted scalar from a plain
>    one, so a quoted `"yes"` passes here (looser). Its run-time effect is engine behaviour and out
>    of scope. Fixtures: `valid-strict-templates.yaml`, `invalid-strict-templates-type.yaml`.
> 3. **`template_default_piped`.** The template function `default` takes the value FIRST
>    (`default .x "fallback"`). A pipeline that passes a value into it as a **non-first command**
>    (`{{ .x | default "w" }}`, mid-chain, parenthesised, inside `if`/`else if`/`range`/`with`/
>    `template`/`block`/`define`, or after a `$v :=` declaration) hands the piped value as the
>    LAST argument, so the fallback is always the result and nothing fails at run time. An
>    **error** at the top level and a **warning** inside a loop body (positional, exactly like
>    `template_syntax_error`; the code survives the demotion), reported at the field of the
>    template with its pipeline in the message. The rule runs only on a template that raised no
>    syntax or function finding, because the reference walks a parse tree that exists only for a
>    template that parses. Message and suggestion are the reference's text (spec section
>    `templateDefaultPiped`). Never flagged: a field (`.query.default`), a variable (`$default`),
>    a string or raw-string literal containing the word, a comment, `default` as the FIRST
>    command (`default .x "w"`, `default (.x | upper) "w"`). The reference's run door tolerates
>    this code (it only refuses a run for other errors); this port has no run door. Fixtures:
>    `invalid-template-default-piped.yaml`, `warn-template-default-piped-loop.yaml`,
>    `valid-template-default-clean.yaml` (forbids the code in both severities: its whole risk is
>    a false positive). The all-correct `valid-minimal.yaml` was rewritten from
>    `{{ .query.name | default "world" }}` to `{{ default .query.name "world" }}`.
>
>    **Known limits.** There is no Go parse tree here: `src/template/gotmpl-default.ts` is a small
>    tokenizer over each `{{ ... }}` action (string, raw-string and character literals and
>    comments respected; pipelines split on top-level `|`; parentheses recursed). Consequences:
>    (a) the printed pipeline is rebuilt from tokens (whitespace normalised) and matches Go's
>    printing for ordinary pipelines, but may differ in spelling for exotic ones (numeric
>    literals are echoed as written); (b) a `default` reached as a method or chain (`(.x).default`) is not a function call and is not flagged; (c) only the
>    template fields the existing syntax check already walks are covered; (d) the same pipeline
>    text appearing twice in one template is reported once, as in the reference.

> package 0.20.0 — **`compliance_residency_unenforced`**, in step with the reference
> (AIgentFlow v2.821.0; `specVersion` 2.821.0). A **warning**, never an error, and it
> needs no catalogue. `compliance.residency` is, in the reference, a check against the
> model catalogue's declared deployments: it says a (provider, model) pair is _eligible_,
> not which host a call dials. The new rule is the catalogue-free counterpart. When the
> residency is non-empty and **every** code (trimmed, upper-cased) is `EU`, `DE`, `FR`,
> `IE`, `NL`, `IT` or `ES` (so `["EU","US"]` is not EU-only; `EUROPE` joined the set in 0.39.0), each top-level step and
> loop sub-step whose executor starts `ai://`, then the orchestrator, warns when its
> provider is a **region-lane provider** (the providers whose adapter routes on `region`:
> `bedrock`, `google`, `azure`, `openai`, `assemblyai`, `speechmatics`, `deepgram`,
> `mistral`; spec key `complianceResidency.regionLaneProviders`) and nothing pins the
> call. Pinned means: `region` a non-empty string; or `enforce_region` true (a step
> query: a bool, or the strings `true`/`1`/`yes`; the orchestrator: a bool); or the
> author named the host (`<provider>_base_url` in the step query, or
> `executor_config.<provider>.base_url`). The provider is the literal segment of
> `ai://<provider>/<operation>`, lower-cased for the lane test and printed as written; an
> empty, slash-less or templated one is skipped, as are providers with no region lane
> (anthropic native, scaleway, vaiembed) and `aiv://` steps. The
> orchestrator's provider is `execution.provider` of its `.exons` frontmatter, read by the
> same light frontmatter reader the save-door rules use; a document that reader cannot
> read the way the engine would is skipped. Finding: code `compliance_residency_unenforced`,
> severity warning, field `steps.<id>.executor`, `steps.<id>.loop.steps.<sub-step id>.executor`
> or `orchestrator.exons`, `stepId` the top-level step (absent for the orchestrator); the
> message and suggestion are the reference's text (spec keys `messageFormat`,
> `suggestion`). Order: steps by id, each followed by its loop sub-steps, then the
> orchestrator. A run-level `region` input is invisible to a static check, so write
> `region: "{{ .query.region }}"` on the step to state it. **Not ported:** the reference's
> catalogue check itself (`compliance_violation`, `compliance_unknown_deployment`,
> `compliance_dynamic_skipped`, and its widening to loop bodies, `quality_gate` judges and
> the orchestrator's model) — it needs the model catalogue, which this package has never
> carried (divergence #6). New conformance fixtures:
> `warn-compliance-residency-unenforced.yaml`, `warn-compliance-residency-unenforced-loop.yaml`,
> `valid-compliance-residency-pinned.yaml`, `valid-compliance-residency-silent-providers.yaml`
> (the two `valid-` ones forbid the warning code: their whole risk is a false positive).
> The mixed-residency, blank-region and `enforce_region` spelling matrix lives in
> `test/v0200-compliance-residency.test.ts`.
>
> package 0.19.0 — **`orchestrator.region` and `orchestrator.enforce_region`**, in step
> with the reference (AIgentFlow v2.820.0; `specVersion` 2.820.0). Both are new keys of
> the `orchestrator:` block (a `string` and a `bool`), added to the known-key table.
> One rule ported: `enforce_region: true` with an absent, null, empty or
> whitespace-only `region` is an **error**, `orchestrator_enforce_region_needs_region`
> (field `orchestrator.enforce_region`), because the provider would refuse every turn.
> The reference raises it from its parser's orchestrator validation as a plain
> flow-validation error with no machine-readable code; this package's code and field
> are its own naming, the same as for `orchestrator_mode_invalid`. Only a YAML boolean
> `true` arms the rule. The runtime effect (the region reaching the provider request) is
> engine behaviour and out of scope. New conformance fixtures:
> `valid-orchestrator-region.yaml`, `invalid-orchestrator-enforce-region-no-region.yaml`.
>
> package 0.18.0 — **the AigentChat executor is removed**, in step with the reference
> (AIgentFlow v2.819.0; `specVersion` 2.819.0). The reference no longer registers the
> `nexus://` protocol or its `aigentchat://` alias, so the spec drops: `nexus` from
> `executorSchemes` (42 protocols); the `nexus` and `aigentchat` keys of
> `executorConfigEnvScopes.scopes`; the `nexus` row of `credentialEndpointPairing.families`
> together with `protocolAliases` and the row-level `storedKeyShape` shape (no row uses
> them now, so the validator code for them is gone too). A `nexus://` or `aigentchat://`
> step is now an ordinary unknown scheme: `unknown_executor_scheme` (warning), no
> credential/endpoint pairing, and a `${AIGENTFLOW_NEXUS_*}` reference under an
> `executor_config.nexus` key is judged like any key with an empty scope
> (`executor_config_env_scope`). `executor_config.*.service_channel` and
> `enable_streaming` stay known keys; the reference keeps them declared but inert.
> Fixtures: `warn-credential-endpoint-nexus.yaml` is deleted, and the nexus steps and
> scope entry are removed from `valid-credential-endpoint-own-key-own-url.yaml` and
> `valid-executor-config-env-scope.yaml`.

> package 0.17.0 — **the `examples:` block**, in step with the reference. The spec is
> regenerated (`specVersion` 2.811.0): `knownKeys` gains `ExampleDefinition`,
> `Expectation`, `Checkpoint`, `FieldMatcher`, `FileRef`, `ExampleReference` and
> `ExampleVariant`, `Flow.examples`, and the `trusted_output` / `allow_untrusted` /
> `untrusted` keys the previous spec lacked; and a new top-level `examples` section
> carries every limit, vocabulary, pattern, the credential-shaped-literal set and each
> code's severity. Rules and divergences are under [The examples block](#the-examples-block).
>
> | Rule (reference)                                           | Codes                                           | Severity       | Module                                                |
> | ---------------------------------------------------------- | ----------------------------------------------- | -------------- | ----------------------------------------------------- |
> | the `examples:` walker (every rule, one pass over a block) | 58 `example_*` / `examples_*` codes, spec table | error, warning | `validators/examples.ts`, spec `examples`, `goUrl.ts` |
> | the reference's blocked-host rule                          | `example_ref_blocked_host`                      | error          | **not ported** (divergence #19)                       |

> package 0.16.0 — **the untrusted-input marker keys** (AIgentFlow v2.811.0).
> The spec's `knownKeys` gain `untrusted` on `QueryDefinition` and `InputSchemaField`, and
> `trusted_output` / `allow_untrusted` on `StepDefinition` and `LoopStepDefinition`;
> `specVersion` becomes `2.811.0`. No new rule: a misspelling of any of them is
> `unknown_yaml_key`, as for every other key. What the keys DO — a marked input is sealed
> in model-facing steps and placed only fenced in the user message, a tainted value in a
> sensitive data-executor parameter refuses the step unless `allow_untrusted` names it,
> `trusted_output` declassifies a step's output — is engine behaviour at run time and out
> of scope for static validation. Fixtures: `valid-untrusted-inputs.yaml`,
> `invalid-untrusted-misspelt.yaml`; focused test `v0160-untrusted-inputs.test.ts`.
> ||||||| /tmp/b.txt
> **Tracks AIgentFlow flow schema: `v2.802.0`** (`SPEC_VERSION` in [`src/spec/aigentflow-spec.json`](./src/spec/aigentflow-spec.json)), plus `server_owned_query_key` (package 0.15.1, below) from the AIgentFlow release after v2.790.0, and `credential_endpoint_unpaired` (package 0.15.2, below) from AIgentFlow v2.793.0 and the release after it, and `display_name_too_long` (package 0.15.3, below) from AIgentFlow v2.802.0.

> package 0.15.3 — **the optional top-level `display_name`** (AIgentFlow #187). The spec
> gains `display_name: scalar` on `Flow` and `specVersion` becomes `2.802.0`.
>
> | Rule (reference)                                    | Code                    | Severity | Module                         |
> | --------------------------------------------------- | ----------------------- | -------- | ------------------------------ |
> | `validateBasicStructure`, display_name length bound | `display_name_too_long` | error    | `validators/basicStructure.ts` |
>
> - A free-form label of at most 80 characters, counted in **Unicode code points** (Go's
>   `utf8.RuneCountInString`), not UTF-16 units: 80 emoji pass here although they are 160
>   UTF-16 units. Field `display_name`; absent or empty is fine.
> - A non-string scalar (`display_name: 123`) is read by its source text, as every other Go
>   `string` field is; a mapping or list is not judged by this rule, as for `description`.

> package 0.15.2 — **an endpoint a server-supplied credential will never be sent to**, in
> step with the Go port (go-aigentflow-validator v0.6.2). The spec (new section
> `credentialEndpointPairing`; `specVersion` unchanged) and the ten new conformance
> fixtures are the Go port's byte for byte.
>
> | Rule (reference)                                                                                             | Code                           | Severity | Module                                                                                      |
> | ------------------------------------------------------------------------------------------------------------ | ------------------------------ | -------- | ------------------------------------------------------------------------------------------- |
> | `validateCredentialEndpointPairing` (DC-FORGE-231), `validateFamilyCredentialEndpointPairing` (DC-FORGE-233) | `credential_endpoint_unpaired` | warning  | `validators/credentialEndpoint.ts`, `validators/goUrl.ts`, spec `credentialEndpointPairing` |
>
> - **Why.** AIgentFlow sends a credential the SERVER supplied (an org's or the
>   platform's stored key, or a value of one of the deployment's environment variables)
>   only to the endpoint that came with it: the default, the stored credential's own
>   base URL, or a deployment-configured one. An endpoint the flow names is honoured only
>   with a credential the flow supplies. The run-time refusal is the control; this
>   warning names, at save, the shapes statically certain to meet it.
> - **ai://.** A step's (or loop sub-step's) `<provider>_base_url` with no key of the
>   flow's own (the query's `api_key` / `<provider>_api_key`, or a literal
>   `executor_config.<provider>.api_key`), and a literal
>   `executor_config.<provider>.base_url` for an AI provider with no literal key beside
>   it, unless at least one step uses the provider and every such step brings its own
>   key. `ollama` and `vllm` are exempt.
> - **The executor families.** The reference's per-protocol table is spec data
>   (`credentialEndpointPairing.families`), each row's server-variable set evaluated. A
>   step warns when its secret (query first, then the family's `executor_config` block)
>   is exactly `${NAME}` for one of the row's server variables on a row whose plugin
>   expands references, and its endpoint (same order) is a literal: not templated, not a
>   reference, and not of the same origin as the row's default. Implicit-credential
>   families are not judged.
> - **The default-origin comparison needs Go's URL semantics**, so `validators/goUrl.ts`
>   ports `net/url.Parse` (what it refuses, and the scheme and host it extracts),
>   `strings.TrimSpace` (Go trims U+0085 and keeps U+FEFF) and `strings.ToLower` (simple
>   case mapping: U+0130 is `i`). Its outputs are pinned against the Go port's.
> - **Measured** with the built CLI against the reference's own verdict on 465 files (the
>   403-file differential corpus of the Go port, plus 62 boundary probes): identical
>   `(code, field)` pairs on the whole corpus (15 warnings, none on a bundled flow), and on
>   every probe but four — two shared with the Go port (divergence 18) and two JS-only
>   (below). Go `make parity-check` reports no drift.

> package 0.15.1 — **a step query may not declare a server-owned parameter**, in step
> with the Go port (go-aigentflow-validator v0.6.1). The spec (new section
> `serverOwnedQueryKeys`; `specVersion` unchanged) and the seven new conformance
> fixtures are the Go port's byte for byte.
>
> | Rule (reference)                                                        | Code                     | Severity | Module                                                            |
> | ----------------------------------------------------------------------- | ------------------------ | -------- | ----------------------------------------------------------------- |
> | `validateNoServerOwnedStepQueryKeys` / `IsServerOwnedParamKey` (CFX-05) | `server_owned_query_key` | error    | `validators/serverOwnedQueryKeys.ts`, spec `serverOwnedQueryKeys` |
>
> - **Why.** The `aiv://` executor sends the running org's aigentverse credential, or
>   a signed token naming the running person, to the base URL in its parameters, and
>   the reference used to lay a step's `query:` over the credential resolver's output.
>   A shared flow declaring `aiv_base_url: https://attacker.example` therefore chose
>   where that credential went. The reference now discards such a value at run time
>   and refuses it by name at save.
> - **Exactly as the reference.** The key set is data (`serverOwnedQueryKeys.keys`:
>   `aiv_api_key`, `aiv_base_url`, `aiv_delegation`), so a new server-owned key is a
>   spec change. Matching is exact and case-sensitive. The scanned surfaces are exactly
>   the reference's two: a top-level step's `query:` (field `steps.<step>.query.<key>`)
>   and a loop sub-step's `query:` (field `steps.<step>.loop.steps.<sub-step id>.query.<key>`,
>   `stepId` the loop step). A parallel branch or a `for_each` body is a top-level step.
>   Any value is refused, `null` and templates included; a key nested inside a query
>   value, the name as a value, and a flow input parameter of that name are not.
> - **Measured** (in the Go port, with the reference at the rule's commit, over the 216
>   bundled flows and every conformance fixture): identical `(code, field)` pairs, and
>   no bundled flow trips the rule. Go `make parity-check` reports no drift. Three
>   mutants here (the loop surface unscanned, the step surface unscanned, a folded
>   case): all killed.

> v2.788.0, package 0.15.0 — **every save-door rule AIgentFlow added after v2.753.0,
> in step with the Go port (go-aigentflow-validator v0.6.0).** Since AIgentFlow
> v2.788.0 its save door and `/flows/validate` are one verdict, so "refuses what
> AIgentFlow's save refuses" is one target. The spec is the Go port's
> `spec/aigentflow-spec.json` byte for byte (`specVersion` 2.788.0; new sections
> `orchestratorToolAllow`, `exons`, `executorConfigEnvScopes`), and so are the 19
> new conformance fixtures and the one changed one.
>
> | Rule (reference)                                                                | Code                                                                           | Severity               | Module                                              |
> | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------- | --------------------------------------------------- |
> | `end` is an ordinary step id to the reachability and cycle walks too (v2.760.0) | `unreachable_step` / `potential_infinite_loop` stop treating `end` as terminal | warning                | spec `reachabilityTerminalMarkers`                  |
> | `ValidateExecutorConfigEnvScopes` (v2.597.0)                                    | `executor_config_env_scope`                                                    | error                  | `validators/executorConfigEnv.ts`                   |
> | orchestrator `.exons` parse and spec presence (`validateOrchestrator`)          | `orchestrator_exons_parse_failed`                                              | error                  | `validators/exons.ts`                               |
> | orchestrator `.exons` `execution.provider`                                      | `orchestrator_exons_no_provider`                                               | error                  | `validators/exons.ts`                               |
> | orchestrator `requirements.resources` (v2.767.0)                                | `exons_resources_unhonoured`                                                   | error                  | `validators/exons.ts`                               |
> | a tool `orchestrator.tools` / `tools.allow` withholds (v2.760.0)                | `orchestrator_tool_withheld`                                                   | warning                | `validators/exons.ts`, spec `orchestratorToolAllow` |
> | inline `.exons` intake, on a step and on the orchestrator (v2.777.0)            | `exons_attributes`                                                             | error, **engine only** | not ported (divergence #16)                         |
>
> - **`executor_config_env_scope`.** `api_key`, `base_url` and `organization` are Go
>   `string` fields and are read by source text; an `extra` value is checked only when
>   it is a YAML string. A reference is exactly `${NAME}` with a non-empty name, so
>   `${A}${B}` is the single name `A}${B`. The scope table is the reference's own
>   function evaluated for every key that has one (38 keys); any other key refuses every
>   reference, and is looked up as an own property, so `constructor:` is an ordinary key.
> - **The frontmatter reader** follows the engine's extraction: an optional BOM, then
>   spaces or tabs, then `---` and LF or CRLF; the frontmatter closes at the next line
>   starting `---` followed by a line break or the end of the input, and is trimmed with
>   Go's `TrimSpace` (which trims U+0085 and not U+FEFF). The retired `{~exons.config~}`
>   block and an unclosed frontmatter are parse failures; no frontmatter, or an empty
>   one, is `orchestrator_exons_parse_failed` too, because the reference refuses an
>   orchestrator document without a spec. A frontmatter containing `{~` is not read at
>   all (the engine executes it before decoding). The three fields are decoded as
>   yaml.v3 decodes them non-strictly: an undeclared key is ignored, a declared one of
>   the wrong shape fails the decode (and the reader then judges nothing), a number is
>   its text, and a null list element is dropped.
> - **`orchestrator_tool_withheld`** is a warning, never an error: an unattended
>   orchestrator is a legitimate design. `enable_signals` defaults to on (a YAML boolean
>   only sets it), and a null `campaign:` is no campaign.
> - **Codes.** The reference refuses all of these at its strict parse with one generic
>   code; each code here is the reference's own name for the rule where it has one, as
>   in the Go port. The reference stops at the first refusal; this validator reports
>   each. The verdict is the same.
>
> **Measured.** The Go port's `make parity-check` reports no drift: the spec and all 94
> fixtures are byte-identical, and the verdict and error codes agree on every fixture.
> Over the 235 flow files in AIgentFlow's repository the verdict, error codes and
> warning codes agree with the Go port's built-in reader on 235 of 235. A 39-shape
> orchestrator frontmatter matrix (the Go port's 15-shape engine-agreement matrix plus
> 24 decode shapes, each verdict measured on the Go port) is pinned in
> `test/v0150-save-door.test.ts`; 32 of the 39 get the engine's own verdict, and the
> other 7 are divergence #16, all looser. 16 mutants of the new rules (each guard
> removed or inverted, the scope table emptied, the signal exemption dropped, the
> templated-frontmatter skip removed, the `end` marker restored): all killed.

> v2.753.0, package 0.14.1 — **a number where the reference expects text is that
> text, in every Go `string` field.** No grammar change, so `specVersion` stays
> `2.753.0`. The reference decodes a step reference, an enum, a name and a
> duration into a Go `string`, and yaml.v3 fills a `string` from any scalar by
> its **source text**: `next: { default: 2 }` names the step `"2"`, `action: 1`
> is the invalid action `"1"`, `name: 123` is the name `"123"`. This validator
> read most of those fields with `isString`, so a number was either
> **invisible** (an existence or enum check skipped: looser) or **absent** (a
> present value reported missing: stricter). Ported from the Go port's v0.5.1,
> whose verdicts were measured on the reference's strict save parser.
>
> | Shape                                                                                                                                    | Reference                      | 0.14.0                                                                | 0.14.1                                           |
> | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------ |
> | `next.default: 2`, a condition's `goto: 7`, `rendezvous: 9`, `error_strategy.goto_step: 9`, no such step                                 | refused, step not found        | valid (default, goto); `missing_required_field` / `goto_step_missing` | `step_not_found`                                 |
> | the same with the step present, and `parallel.steps: [1]`                                                                                | saves, reachable               | `unreachable_step`; `step_not_found` / `goto_step_missing`            | valid, reachable                                 |
> | `default: 1e3` with a step `1000`                                                                                                        | refused (`1e3` is not `1000`)  | valid                                                                 | `step_not_found`                                 |
> | step keys `1e3:`, `0x1F:`, `True:` named by the same spelling                                                                            | saves                          | `unreachable_step` (keys read `1000`, `31`, `true`)                   | valid                                            |
> | `action: 1`, `on_fail: 1`, `for_each.resolution: 1`, `orchestrator.mode: 1`                                                              | refused, invalid value         | valid                                                                 | the rule's own code                              |
> | `name: 123`, `aigentflow_version: 2.0`, `start: 1`, `rubric: 5`, `for_each.items: 5`, `inject_as: 5`, a `query` param/property `type: 1` | saves                          | `missing_required_field` / the rule's "missing" code                  | valid (`unknown_data_type` warning for the type) |
> | loop sub-steps `id: 3` / `id: 4`, `next: { default: 4 }`                                                                                 | saves                          | `loop_step_id_required`, `invalid_type`                               | valid                                            |
> | `executor: 42`                                                                                                                           | refused, unusable executor URL | `invalid_type`                                                        | `invalid_executor_url`                           |
> | `expression_functions: [{ function: 5 }]`                                                                                                | refused, not in the catalog    | `invalid_expression_function`                                         | `expression_function_unknown`                    |
>
> - **One reader.** Every Go `string` field is read through `Issues.stringAt` /
>   `stringOf` / `nonEmptyStringOf` (`validators/util.ts`), which return a string
>   as itself and a number or boolean by its source spelling. Only a mapping, a
>   list or null is "not a string". The `Issues` collector now carries the
>   pass's `scalarSources`, so the per-validator `sources` parameters are gone.
>   Sites are left alone where the value is compared only against a literal no
>   scalar spelling can equal (`orchestrator`, an `fn_` name, `{{`, an empty
>   `output:` entry), and a step `query:` is a Go `any` in the reference, not a
>   string field.
> - **The text comes from the parsed node, not the JS value.** The `yaml`
>   package resolves `1.0` to 1, `0x1F` to 31, `True` to true and `-0` to -0
>   before `toJS`. `parseFlow` reads `Scalar.source`, the scalar's own text,
>   from the document node for each value (as `scalarSources` did for
>   durations) and now for each **key** too: `retagScalarKeys` replaces a number
>   or boolean key's value with its source text before conversion, so `1e3:` is
>   the step `"1e3"`. Duplicate keys are compared by text, as yaml.v3 compares
>   them: `1:` and `1.0:` are two steps, `"1":` and `1:` are one.
>   `test/scalar-text.test.ts` pins the same 15 spellings the Go port pins
>   against yaml.v3 (`2`, `-0`, `+1`, `017`, `0o17`, `0x1F`, `1_000`, `1e3`,
>   `.5`, `0.10`, `.inf`, `true`, `True`, `FALSE`, `2024-01-01`) as a step key
>   and as a value.
> - **Timestamps need nothing here.** The `yaml` package's default YAML 1.2
>   core schema has no timestamp type, so `2024-01-01` is already the string
>   `"2024-01-01"`, which is what the reference's `string` field receives.
>   `1_000` and `017` differ between the two parsers as numbers, but both
>   parsers keep the text, which is all a `string` field reads.
> - **Measured.** The Go port's ten `*-numeric-*` conformance fixtures are
>   copied byte-for-byte, and `valid-open-key-sets.yaml` now forbids
>   `unreachable_step`. On 0.14.0, 10 of those 11 cases fail; on 0.14.1 all 75
>   fixtures pass, and the Go port's `make parity-check` (spec byte-identical,
>   fixture set identical, 75 verdicts equal) is green. Over the reference's
>   216 bundled flows, not one finding changed, with or without
>   `strictRegistries` (`unreachable_step` 25, `potential_infinite_loop` 1).

> v2.753.0 — **the three gaps that were looser than the reference in both ports
> are closed (package 0.14.0).** The reference's parser, validator, flow, step,
> orchestrator, campaign, input-schema and template-registry sources have a
> **zero** diff from `v2.738.0` to `v2.753.0`, so `specVersion` moves to
> `2.753.0` with no other rule change. Every verdict below was measured on the
> reference's save door (`NewStrictFlowParser().ParseFromYAMLBytes`, then
> `ValidateFlowWithDetails`) over a 133-shape probe matrix. Both ports now match
> the reference on all 133, and on all 65 conformance fixtures.
>
> 1. **`end` is not a sentinel at the save door.** `validateNextLogic` accepts
>    only `null` and `orchestrator` without a step of that name, so
>    `next: { default: end }` and a condition's `goto: end` are refused
>    ("step_id (end) … not found") unless a step is called `end`. `End`, a
>    rendezvous `end`, a parallel member `end`, an `error_strategy.goto_step: end`
>    and a `quality_gate.goto_step: end` were already refused on both sides.
>    `next: end` (a scalar) fails to decode. **Divergence #2 is closed**, and it
>    was hiding a real problem: 15 fixtures this suite called valid routed to
>    `end`, and the reference refused all 15 (14 on `end` itself, one first on
>    an unknown key). They now say `'null'`, as do the 8 invalid fixtures that
>    used it (three loop-body fixtures were refused by the reference on `end`
>    before it reached the rule they test).
>
>    The reference's reachability and cycle walks still skip `end`, so a flow
>    that routes to a real step named `end` saves, and that step is reported
>    `unreachable_step`. That is reproduced: the spec now carries two sets,
>    `nextMarkers` (`null`, `orchestrator`: the save door) and
>    `reachabilityTerminalMarkers` (`null`, `end`, `orchestrator`: the walks).
>
> 2. **Unknown keys are refused at every level (`unknown_yaml_key`), and a value
>    of the wrong kind is `invalid_type`.** See [Unknown keys and value
>    kinds](#unknown-keys-and-value-kinds). The key sets are derived from the
>    reference's own types, not hand-listed. On the 216 bundled flows the new
>    rule fires **zero** times. `valid-branching.yaml` carried a nested
>    `constraints:` block the reference refuses; its two keys now sit at the
>    flow root, where the reference reads them.
> 3. **A number in a Go `string` duration field is judged by its source text.**
>    yaml.v3 fills such a field with the scalar's text, so `delay: 0.0` arrives
>    as `"0.0"` (no unit, refused). `parseFlow` now records the source spelling
>    of every number and boolean scalar (`scalarSources`), and `validateFlow`
>    uses it. Measured for a mock delay: `0`, `+0`, `-0`, `100ms` and `"0"` save;
>    `0.0`, `00`, `0x0`, `.0`, `-0.0`, `0.`, `0o0`, `0_0`, `1.5`, `100`, `1e3`,
>    `true` and `.inf` are refused. The same mechanism closes four more gaps the
>    probe found in the same family, each of which skipped numbers entirely:
>    `for_each.throttle.delay`, `throttle.batch_delay` and `error_strategy.max_delay`
>    (`100`, `1.5`, `0.0` were accepted, and are refused by the reference) and an
>    orchestrator timer `interval: 0` (refused here as "no interval"; the
>    reference saves it). **Divergence #13 is narrowed** to `validateFlowObject`,
>    which never sees source text.
>
> Two parse changes keep the unknown-key rule from refusing flows the reference
> saves: `merge: true` (yaml.v3 honours `<<: *anchor`, and without it `<<` was a
> literal key), and a step id written as a number (`1:`) was already fine here.
>
> Cross-check over the reference's `example_flows/` (216 files): with
> `strictRegistries` the verdict matches on all 216, and `unreachable_step`
> 25 = 25 and `potential_infinite_loop` 1 = 1. In default mode the same 10 files
> as before differ (unknown template functions warn here, divergence #4).

> v2.738.0 — **five older save-door refusals, and one false positive removed
> (package 0.13.0).** No grammar change, so `specVersion` stays `2.738.0`: every
> rule below predates it and was simply never ported. The Go port
> (`go-aigentflow-validator`) carried them first. Each was checked against the
> reference's **strict save parser** (`NewStrictFlowParser().ParseFromYAMLBytes`,
> then `ValidateFlowWithDetails`) with a refused shape and an accepted shape, and
> each invalid conformance fixture was re-run with only the offending value
> corrected, to confirm it then saves.
>
> 1. **`reserved_step_id_orchestrator`** (v2.484.0, DC-COND-1). A top-level step
>    may not be called `orchestrator`: it is the engine's step id for
>    orchestrator signals and a reserved `next:` marker. Case-sensitive
>    (`Orchestrator` saves), top-level steps only. `basicStructure.ts`.
> 2. **`tool_discovery_invalid`** (DC-FORGE-48). On the flow root, the
>    orchestrator, and a step `query`, the value must be `eager`, `lazy` or
>    `off`. Empty, null and templated values are skipped. The first two are Go
>    `string` fields, which yaml.v3 fills from any scalar, so `tool_discovery: 5`
>    or `true` is refused there. In a step `query` only a YAML string is judged.
>    `saveDoor.ts`.
> 3. **`mock_delay_invalid`** (DC-FORGE-51). A `mock_scenarios.<scenario>.<step>.delay`
>    must pass `time.ParseDuration`. `100` is refused and `100ms` saves. Every
>    step key is checked, including one the flow does not define, because the
>    reference walks the scenario map. `saveDoor.ts`. See divergence #13 for
>    the one spelling family that cannot be told apart here.
> 4. **`output_param_empty`**. An `output:` entry may not be `''`. A YAML null
>    entry is **not** refused: yaml.v3 drops null list entries while decoding,
>    so the reference never sees it. `saveDoor.ts`.
> 5. **`campaign_no_child_flows`, `campaign_child_flow_no_id`**
>    (`CampaignConfig.Validate`). `campaign.child_flows` needs at least one entry,
>    and each entry needs a non-empty `flow_id` or `flow_name`. Null entries are
>    dropped before the check, as in (4): `[~]` is empty, and a null beside a real
>    entry is ignored. `flow_id: 123` names a flow (a string field). A
>    non-list `child_flows` or a non-mapping entry is `invalid_type`.
>    `orchestratorCampaign.ts`.
>
>    The other `CampaignConfig.Validate` checks (`max_concurrent`, `max_depth`,
>    `max_total_children` must each be `>= 1`) are **not ported, because no
>    document can reach them**. `ApplyDefaults` runs first and replaces every
>    value `<= 0` with a positive default. Measured: `max_concurrent: 0`,
>    `-3`, `max_depth: 0.5` and `-1e30` all save.
>
> **False positive removed: `campaign.max_credits_per_child: 1.5` saves.**
> The field is a Go `int64`, and yaml.v3 decodes a float into an int field by
> truncating toward zero. Measured on the strict save parser: `1.5` is stored as
> `1`, `0.9` and `-0.5` as `0` (which then passes the `>= 0` check), and `1e3`
> as `1000`. All of them save. `-1`, `-1.5` and `-.inf` are refused by the
> `>= 0` check. A string (`"5"`), a boolean, `.nan`, `.inf`, and any float at or
> above 2^63 (`9.3e18`, `1e30`) fail to decode. Until now this validator refused
> every non-integer as `invalid_type`, which made it stricter than the door it
> predicts.
>
> **`parseGoDuration` is now a line-for-line port of `time.ParseDuration`**,
> using integer arithmetic with Go's overflow rules. The old version summed in
> floating point and was approximate near the int64 limit
> (`9223372036854775807ns` saves, `9223372036854775808ns` does not). This also
> affects every other duration rule that uses it (throttle, timer interval,
> `human_question_timeout`, step `max_duration`, error-strategy delays). None of
> their verdicts change outside that boundary.
>
> Cross-check over the reference's `example_flows/` (216 files; the reference
> run through its strict save parser, then `ValidateFlowWithDetails`):
> `unreachable_step` 25 = 25 and `potential_infinite_loop` 1 = 1, with identical
> `(file, field)` pairs. With `strictRegistries` the verdict matches on all 216
> files (206 valid on both sides). In default mode the same 10 files as before
> differ, for the reason given in the 0.12.0 note. 115 of the 216 files use
> `mock_scenarios`, `tool_discovery` or `child_flows`, and none of the new rules
> fires on any of them. The reference's parser, validator, flow, step, campaign,
> orchestrator, input-schema and template-registry sources are unchanged from
> `v2.738.0` to `v2.745.0`.

> v2.738.0 — **merge train (package 0.12.0).** The ten open parity PRs (#6–#12,
> #14–#16) landed together, and `specVersion` moved from `2.642.0` straight to
> `2.738.0`. Several of those PRs recorded a `specVersion` that deliberately
> understated, because each was cut from a `main` that lacked the others. That
> reconciliation is now done, and those notes are removed. The per-version notes
> below keep their original "no grammar change" wording as history.
>
> `2.738.0` is claimed because every grammar change between `v2.642.0` and
> `v2.738.0` that affects a static verdict was audited against the reference and
> is now ported, apart from the documented divergences. Three gaps turned up in
> review and are closed in the same train:
>
> 1. **`loop_sub_step_id_reserved`** (v2.648.0, warning). A loop sub-step whose
>    id is `iterations`, `break`, `vars` or `duration_ms` collides with the loop
>    result's own summary field, so `{{ .data.<loop>.<id> }}` reads the summary.
>    Field `steps.<id>.loop.steps`, attributed to the parent step, as upstream.
>    Like the rest of the loop-body walk, this validator checks every step, where
>    the reference only walks steps reachable from `start`. It is a warning either
>    way, so no verdict changes.
> 2. **`campaign.budget_max_per_child`** (v2.728.0, error). Retired for
>    `max_credits_per_child`. The strict decoder refuses it and
>    `retiredGrammarKeys` attaches advice, so it is reported as
>    `unknown_yaml_key`, like the other retired keys in `retiredKeys.ts`.
> 3. **`campaign.max_credits_per_child`** (v2.728.0, error). It is a Go `int64`,
>    so a non-integer fails to decode (`invalid_type`), and `CampaignConfig.Validate`
>    refuses a negative value (`campaign_invalid_max_credits_per_child`). Absent,
>    `null` and `0` mean "no per-child cap".
>
> One false positive was also fixed: `orchestrator.human_question_timeout: ""`
> (or `null`) was refused here, but the reference treats both as absent.
>
> The corpus cross-check then found two older defects, both fixed here:
>
> - **Seven orchestrator tool names were missing** from `orchestrator.tools`:
>   `aif_memory_recall`, `aif_memory_reflect` and the five `aif_e2b_*` tools.
>   The reference's `IsValidOrchestratorToolName` accepts all of them, so under
>   `strictRegistries` this validator refused eight bundled flows the reference
>   saves.
> - **Divergence #4 was not true for template functions.** By default the
>   function lookup was skipped, so an unknown function produced no finding at
>   all. It is now a `template_function_unknown` warning by default and an error
>   under `strictRegistries`, as #4 says.
>
> Cross-check over the reference's `example_flows/` (216 YAML files, the reference
> run through `ValidateFlowWithDetails`): `unreachable_step` 25 = 25 and
> `potential_infinite_loop` 1 = 1, with identical `(file, field)` pairs. With
> `strictRegistries`, the valid/invalid verdict matches on all 216 files (206
> valid on both sides). In default mode the 10 files the reference refuses for an
> undefined template function are valid here and carry the warning instead.
>
> Still not ported, and older than this window: the rest of
> `CampaignConfig.Validate`. Ported in package 0.13.0 (note above), apart from
> the `>= 1` checks, which no document can reach.

> v2.648.0 — **the loop body is walked.** ⛔ The reference's `validateStepsInOrder`
> iterates `flow.steps`, and a `loop:` step's sub-steps live in a SECOND step table
> — so until v2.648.0 **no template and no operation shape inside a loop sub-step
> had been examined by either implementation.** This validator inherited the same
> blind spot and recorded it as a scope note, which is what that note was for.
>
> ⚠️ **Read it as a capability statement about the defects it PERMITS.** Turning
> the walk on in the reference produced ten syntax findings across five of its own
> shipped example flows, behind which sat five engine defects — including three
> template functions (`atoi`, `mod`, `int`) that five bundled flows used and the
> registry did not have. Those three are now in `templateFunctions`.
>
> 1. **Every loop-body finding is a WARNING, never an error.** ⛔ The reference
>    consults this validator at its RUN door over flows stored long before the
>    walk existed. ⚠️ The "the run already died anyway" licence that would make an
>    Error safe requires the failing path to be UNCONDITIONAL, and inside a loop
>    body four of the six evaluation sites SWALLOW a template failure and carry on
>    with the raw string. The CODE survives the demotion; only the severity
>    changes — dropping the finding would be worse than raising it.
> 2. **The dispatch set is a PARTITION, never a union.** `loop.set` / `loop.break`
>    are dispatched by `executeLoopPostProcessing` and are legal ONLY on a loop
>    sub-step; at the top level they remain undispatchable, and a merged set would
>    silently accept a flow that fails at run time. `dispatchableOperationTypes`
>    takes the scope as a parameter for exactly that reason, and both halves have
>    their own fixture.
> 3. **Findings are attributed to the PARENT step id** — the id every other
>    surface knows this work by — with the sub-step named by its index in the
>    field path (`steps.<id>.loop.steps[i].…`), matching the reference.
>
> v2.647.0 — **a processing operation's SHAPE is now checked: the operation type,
> and the config keys its handler reads.** Both verdicts are **warnings** in the
> reference and here, which is the point of them: a flow carrying either mistake
> saves and runs. An operation type the engine has no dispatch case for fails at
> run time with "unsupported operation type"; a config key the handler never reads
> is simply ignored, so `transformation:` written where the handler reads
> `transformer:` produces a step that succeeds and does nothing. Ported into
> [`src/validators/processingOperations.ts`](./src/validators/processingOperations.ts),
> which also now owns the ONE decomposition of a processing operation —
> `templates.ts` shares it, so the `if:` guard is recognised in a single place.
>
> 1. **`unknown_processing_operation`.** The dispatchable set in a top-level
>    step's `pre_processing:` / `post_processing:` is `data.set`,
>    `conversation.append`, `output.set`, `binary.store`, `binary.get`,
>    `binary.update`, `binary.delete`, `binary.transform`, `parse`. `loop.set` and
>    `loop.break` are handled by a loop sub-step's post-processing before it
>    delegates, so they are dispatchable **only there** — and are correctly
>    reported as undispatchable at the top level. The two scopes are kept apart
>    rather than merged for the same reason the key sets are (below): a name in
>    the wrong half is the failure mode, and no merged set can see it.
>
>    The operation type is the YAML **map key** (`- data.set: { … }`), not a
>    field, so the finding addresses the operation itself
>    (`steps.<id>.post_processing[0]`). Naming an `operation_type` field would
>    send an author looking for something the grammar does not have. An unknown
>    type also suppresses the key verdict beneath it: one verdict per defect.
>
> 2. **`unknown_processing_config_key`**, for the operations with a **closed** key
>    set — `parse`, `binary.store`, `binary.get`, `binary.update`,
>    `binary.delete`, `binary.transform`, `loop.break`. The sets are **per
>    operation and are never unioned**: `asset_id` is read by
>    `binary.get`/`binary.update`/`binary.delete` and is **not** read by
>    `binary.transform`, which reads `source_asset_id`. A union over the
>    operations accepts that key in the wrong half, which is precisely the
>    mistake the rule exists to catch, so the spec models each operation
>    separately and a conformance fixture pins the wrong-half case.
>
>    `data.set`, `output.set`, `conversation.append` and `loop.set` have **open**
>    key sets — every key is a name the author chose (a data key, an output key, a
>    conversation id, a loop variable) — so "unknown key" is not a notion that
>    applies to them and they can never produce this warning. That half is what
>    makes the rule safe; asking them for a known key set would accuse every
>    correct flow. The `if:` guard is a **sibling** of the operation key rather
>    than a config key, except on `loop.break`, where `if` IS its config key.
>
>    Scope, stated so it is not mistaken for more: **top-level config keys only**.
>    Sub-keys of `metadata:` (forwarded to the asset store, which has its own
>    vocabulary) and of `parameters:` (the transformer's, which varies per
>    transformer) are out of scope in both implementations.
>
> Verified by running the reference validator over the new fixtures: identical
> codes and identical field paths, and the all-correct fixture produces neither
> code on either side.
>
> New conformance fixtures: `valid-processing-operation-unknown-type-warns.yaml`,
> `valid-processing-config-key-wrong-half-warns.yaml`,
> `valid-processing-config-keys-accepted.yaml`. The third needed a new
> `forbidWarningCodes` assertion in the conformance harness: a rule whose whole
> risk is a false positive needs a fixture that goes **red** when it fires, and
> `valid: true` does not say that, because a warning never changes the verdict.

> v2.652.0 (DC-FORGE-82; no grammar change, so `specVersion` stays `2.642.0`) —
> **one new static rule ported: `loop_substep_error_goto_ignored`.** A loop BODY is
> a second step table, and the walk that raises `unreachable_error_goto` never
> entered it — **on either side**; this validator had the same blind spot as the
> reference, for the same reason, which is why the finding ports rather than
> diverges.
>
> ⛔ **It is a DIFFERENT finding from `unreachable_error_goto`, and collapsing the
> two would be wrong.** That one is about a `goto_step` beside the wrong action,
> and its remedy is to write `action: "goto"`. Inside a loop body there is no
> action that helps: `executeLoopStep`'s failure switch has exactly two arms —
> `continue` (skip to the next sub-step) and a default that ABORTS the whole loop
> step — so `goto` lands in the default and the loop fails. **The strategy the
> author chose in order to avoid failing is the one that fails.** The message names
> the real remedy: put the `goto_step` on the LOOP step, whose own `error_strategy`
> is what the abort routes through.
>
> ⚠️ **Only the new warning is emitted over loop sub-steps — deliberately.** The
> reference's parser does not run its `error_strategy` checks (action enum, goto
> target existence, duration and backoff validation) over a loop body at all, so
> routing sub-steps through `validateOne` would make this oracle refuse shapes its
> door accepts — wrong in the more damaging direction.
>
> The fixture pair follows the `forbidWarningCodes` discipline established below.
> The counter-fixture puts a `goto_step` on the LOOP step beside `action: goto` —
> the exact shape the warning's own advice produces — so a rule that fired on any
> `goto_step` near a loop would make its own remedy warn. Both directions are
> mutation-verified: deleting the emission fails the positive fixture, dropping the
> `goto_step` presence guard fails the counter-fixture.
>
> The rest of v2.652.0 is out of scope: a composite step's `*StepError`, the
> one-hop `.step.error` carry into a for_each/loop handler, the loop sub-step
> strategy resolver and the unchecked `map[string]any` assertion are all engine
> runtime behaviour (divergence #3), not static grammar.

> v2.651.0 (DC-FORGE-81; no grammar change, so `specVersion` stays `2.642.0`) —
> **one new static rule ported: `unreachable_error_goto`.** The reference's engine
> switches on `error_strategy.action` and reads `goto_step` in the `goto` branch
> **only**; `retry`, `fail` and an absent action all fall through to failing the
> mission. Its parser has always checked that a `goto_step` names an existing step
> — but only once the action already was `goto`, so the one combination that
> silently does nothing was the one combination nothing asked about. ⛔ **Both of
> the reference's bundled example flows declared `action: "retry"` beside a
> `goto_step:` naming an error handler**, so neither handler was reachable, which
> is also why several broken `.step.error` reads inside those handlers had never
> been noticed — the steps containing them never ran.
>
> It is a **warning** on both sides, for the same reason: the reference consults
> this validator at its RUN door over flows that are already stored, and the
> declaration is INERT rather than fatal.
>
> ⭐ **The fixture pair is the point, and `forbidWarningCodes` is new here because
> of it.** This rule's entire risk is a FALSE POSITIVE, and neither `valid` nor
> `expectWarningCodes` can express that: a warning never changes the verdict, so an
> all-correct fixture stays green no matter how indiscriminately the rule fires.
> `valid-reachable-error-goto.yaml` forbids the code; without that assertion the
> suite passes with the rule's guard deleted. Both directions are mutation-verified.
>
> The rest of v2.649.0–v2.651.0 is out of scope: v2.649.0 is SPA styling, and
> v2.651.0's other five findings are runtime template-context behaviour
> (divergence #3), engine routing, or documentation surface.

> v2.672.0 (DC-FORGE-102, aigentflow#116; no grammar change, so `specVersion`
> stays `2.642.0`) — **three new static rules ported: a loop sub-step's `next:`
> targets are now checked.** A `loop:` sub-step may carry its own `next:` block,
> and its targets — `next.default` and every `next.conditions[].goto` — resolve
> ONLY against the sub-step ids of the SAME loop.
>
> ⛔ **Nothing checked them, on either side.** `validateNextLogic`,
> `validateOrchestratorNext` and this validator's connectivity pass all walk
> `flow.steps` only, and **a loop body is a SECOND step table** — the distinction
> this family of defects keeps being about. So `goto: pol` for a sub-step called
> `poll` saved clean, stored, and surfaced at run time as a WARN followed by a
> silent sequential advance: the branch the author wrote simply never happened,
> in the one construct whose entire purpose is branching.
>
> Three refusals, each with its own code, each a shape the runtime cannot act on:
>
> 1. **`loop_substep_next_target_not_found`** — the target names no sub-step of
>    that loop. ⭐ **The interesting miss is a target that names a real TOP-LEVEL
>    step**, which looks correct to every reader and to every previous check, and
>    which the loop driver cannot see.
> 2. **`loop_substep_next_sentinel`** — the target is `null` or `orchestrator`.
>    The reference's `resolveLoopSubStepNext` has no sentinel awareness at all, so
>    `null` cannot end a mission from a loop body and `orchestrator` cannot yield;
>    both take the same miss path as a typo. (This is also why the reference's
>    `flowHasOrchestratorYieldEdge` skipping loop bodies is correct rather than a
>    bug: the edge is unreachable, so the fix is to refuse WRITING it.)
> 3. **`loop_substep_next_parallel`** — the sub-step declares `next.parallel`. The
>    loop driver reads conditions and default only, so the block never fans out
>    and its rendezvous never runs.
>
> **Both jump directions stay legal** — the runtime sub-step index covers the
> whole loop, not only the sub-steps declared earlier — which is why the check
> runs as a SECOND pass over the already-collected id set, and why the valid
> fixture carries a forward jump AND a backward one. **An empty target is the
> documented "advance sequentially" and is left alone.**
>
> ⚠️ **`end` is reported as a missing target, not as a sentinel.** The reference
> names only `null` and `orchestrator` and lets everything else fall through to
> the existence check, and that is the honest answer inside a loop body, where
> nothing reads `end` either. (Since 0.14.0 the same is true of top-level next
> targets; divergence #2 is closed.)
>
> **Severity: all three are `error` here.** Upstream they are hard refusals at the
> SAVE door and downgraded to a warning on the stored-flow LOAD door, so a flow
> written before the rule keeps running exactly as degraded as it already was.
> This validator has no notion of doors and answers **"would this save"** — the
> same choice already made for the executor-URL shape and expression-function
> catalog rules. **No new severity was invented, and a refusal here does not imply
> a broken running flow.**
>
> ⭐ **`forbidErrorCodes` is new in the conformance harness.** `valid: true`
> already fails on any spurious error, so this is not the verdict-shaped hole
> `forbidWarningCodes` fills for a warning rule — it NAMES the rule under test, so
> a regression reads as "the loop-target rule fired on a legal backward jump"
> instead of as an anonymous count mismatch. All five mutants (drop the existence
> check, make an empty target illegal, drop the sentinel set, drop the parallel
> check, judge targets single-pass so a forward jump is refused) are killed by
> both a unit test and a conformance fixture.
>
> New conformance fixtures: `valid-loop-substep-next.yaml`,
> `invalid-loop-substep-next-unknown-target.yaml`,
> `invalid-loop-substep-next-sentinel.yaml`,
> `invalid-loop-substep-next-parallel.yaml`.

> DC-FORGE-145 (the release after v2.715.0; no grammar change, so `specVersion`
> stays `2.642.0`) — **one new static rule ported: `response_expectation_unread`.**
> The reference's engine reads a step's `response_expectation` only when
> `response_evaluation` is set; with no evaluation mode it returns the raw response
> untouched, so the expectation's `required`, `type` and `fallback` are never
> consulted. The reference measured **21 such steps in 9 of its own bundled flows**,
> including a requirement meant to fail an answer that had not searched.
> `async://` is exempt because its respond route validates the posted output
> against the expectation on its own. Loop sub-steps cannot declare an
> expectation, so — unlike `unreachable_error_goto` — there is no loop-body walk.
>
> It is a **warning** on both sides: the reference consults it at its RUN door over
> flows that are already stored, and the declaration is inert rather than fatal.
> The message text is the reference's `WARN_MSG_RESPONSE_EXPECTATION_UNREAD`
> verbatim, with Go's `%q` rendered as `JSON.stringify` (identical for printable
> ASCII, which is all a step id holds).
>
> Parity was measured, not assumed: over the reference's bundled corpus **before**
> its fix, this validator and the reference emit the **identical** 21
> `(flow, step)` findings; after it, both emit zero. Three counter-fixtures
> (`raw-text`, `async://`, absent/empty expectation) carry `forbidWarningCodes`, and
> each of the rule's four guards is mutation-verified against them.

> DC-FORGE-147 (no grammar change, so `specVersion` stays `2.642.0`) — **one new
> static rule ported, a warning: `step_max_duration_ignored`.** The reference now
> bounds each executor invocation of a step by its `max_duration`. Two
> declarations fall outside that, each warned on at `steps.<id>.max_duration`:
>
> - a value that is not `none`/`never`/`infinite` and does not parse as a Go
>   `time.ParseDuration` string (`2d`, `5 minutes`, a `{{ template }}`, a bare
>   `90`) — the engine runs that step with **no** time limit rather than fail a
>   stored flow at its run door;
> - a parseable value on a `loop:` step, which makes no executor call of its own.
>
> Only top-level steps are walked: loop sub-steps have no `max_duration` field in
> the reference. `0s` and negative values parse (the engine treats them as no
> bound) and do not warn. Both messages are the reference's
> `WARN_MSG_STEP_MAX_DURATION_UNPARSEABLE` / `_LOOP` verbatim, with `%q` rendered
> as `JSON.stringify`. The reference sets no `StepID` on this warning, so neither
> does this port.
>
> The shared `parseGoDuration` helper was brought into line with Go on two edges
> it got wrong: `1.s` (digits on one side of the point suffice) now parses, and a
> value overflowing int64 nanoseconds (`2562048h`) no longer does. The unit test
> pins 28 strings against `go run` output. This also tightens `invalid_duration`
> on throttle `delay`/`batch_delay` and error-strategy delays, toward Go.
>
> Divergences, none of which changes a verdict: the reference's field is a Go
> `string`, so YAML decodes any scalar into it; this port reads a string or a
> finite number (as its decimal text) and ignores booleans/mappings. A YAML
> number's original spelling (`0x10`) is lost at parse here, so its text may
> differ in the message. The overflow boundary is float-approximate to within a
> few ns of 2^63.

> AIF DC-FORGE-150 (v2.721.0) — **three grammar keys deleted because nothing read them: the top-level
> `budget:`, the top-level `max_retries:`, and a `max_retries:` directly on a
> top-level step.** Measured inert on the reference's real engine before the
> deletion: a sub-cent `budget` completed a step that cost 2.0, and step
> `max_retries: 0` still made two attempts. The reference's save door parses with
> `KnownFields(true)`, so a flow declaring any of them is now **refused at save**,
> with migration advice from its `retiredGrammarKeys` table (parser.go); stored
> flows still load leniently and run.
>
> Ported as an **error** with the code this validator already uses for the other
> key the reference refuses specifically, `unknown_yaml_key` (the
> `next.conditions[].goto_step` case below) — new module
> [`src/validators/retiredKeys.ts`](./src/validators/retiredKeys.ts). Fields:
> `budget`, `max_retries`, `steps.<id>.max_retries`. The check is on key
> **presence**, not value: the strict decoder refuses the key whatever it holds, so
> `budget: 0`, `max_retries: 0` and `budget: null` are all refused. The message
> names the version, says AIgentFlow refuses to save it, and the suggestion names
> the replacement — `billing: { max_credits: N }` with its reach (it caps the
> credit reservation and refuses further agentic turns: agentic `ai://`,
> `exons://`, the orchestrator; plain chat steps and `flow://` sub-flows are not
> checked against it), or `error_strategy: { action: "retry", max_retries: N }`
> (N counts attempts, including the first).
>
> **Loop sub-steps are included** (`steps.<id>.loop.steps[<i>].max_retries`). The
> reference's loop sub-step type never had a `max_retries` field, so it was always
> refused there as an unknown key, independently of this deletion — and because
> the advice table matches the key NAME in the decoder error, not the type, the
> reference now attaches this same advice to it. Reporting it is therefore parity
> with "would this save", not an extension; it is the one location where this
> validator reports a generic unknown key, and it does so only because the
> reference names it.
>
> The false positive to guard is the working key one level down:
> `error_strategy.max_retries` (flow and step), `quality_gate.max_retries`,
> `billing.max_credits`, and the surviving `currency` / `max_duration`. The
> counter-fixture `valid-limit-keys-one-level-down.yaml` carries all of them;
> because this is an ERROR rule, `valid: true` (zero errors) is the proof and no
> `forbid*Codes` harness extension is needed. Four mutants were run and each was
> killed: presence→truthiness (skips `0`/`null`; 5 tests fail), the step rule also
> reading `error_strategy.max_retries` (2 fail), the budget rule also firing on a
> `billing:` block (2 fail), and not walking loop sub-steps (1 fails).
>
> `budget` and the flow-level `max_retries` are also removed from the exported
> `Flow` type (they were never on `StepDefinition`). `ErrorStrategyDefinition.
max_retries` and `QualityGateDefinition.max_retries` are unchanged. Removing
> public type fields is why the package version is a minor bump.
>
> **Supersedes the DC-FORGE-146 warnings** (`flow_budget_unenforced`,
> `max_retries_unread`) proposed in an open PR for the same three keys: the keys no
> longer exist, so there is nothing left to warn about.
>
> Divergence, none of which changes a verdict on a flow the reference would save:
> the reference refuses a `budget` or `max_retries` key at ANY depth where the
> containing type has no such field (the generic unknown-key rule, ported in
> 0.14.0 — see [Unknown keys and value kinds](#unknown-keys-and-value-kinds)).
> The four locations above keep their specific advice.

> v2.646.0 (no grammar change, so `specVersion` stays `2.642.0`) — **the reference
> finally validates `pre_processing:` / `post_processing:` templates at all.** Its
> `validateProcessingOperation` took `operation any` and asserted `map[string]any`
> while both call sites passed `*ProcessingOperationDefinition`, so it returned
> silently for the life of the repository. ⭐ **This validator has checked those
> blocks for syntax the whole time, which means the port was STRICTER than the
> reference it ports** — the opposite of the direction a mirror is usually wrong in,
> and invisible to both sides.
>
> What changed here: nothing about _what_ is reported, only _where_. The reference
> unmarshals a processing operation's single key into `OperationType` and its body
> into an inline `Config`, so it addresses findings as
> `steps.<id>.post_processing[0].<configKey>` and `steps.<id>.post_processing[0].if`.
> This validator walked the raw record and inserted the operation name as a path
> segment (`…post_processing[0].data.set.<configKey>`). The walker now matches the
> reference, pinned by a test that fails on the old address.
>
> The reference also gained `template_missing_field` coverage inside those blocks,
> grounded on the namespaces the processing handler actually builds — which is
> **narrower** than a step's own context (no `.loop`, no `.binary`, four of five
> `.step` sub-namespaces absent, and `.step.response` only after the step, holding
> the _evaluated_ response). That whole class stays out of scope here under
> **divergence #3**, unchanged.

> v2.642.0 — **`expression_functions:` stopped being inert.** The block had always
> been validated for SHAPE (exactly one key, `package` XOR `function`, non-empty
> value) and honoured in no other way: nothing read it, so a flow could declare
> functions and get none. It is now a real opt-in over a **fixed catalog of 20
> functions compiled into the AIgentFlow binary**. Three rules ported, all into
> [`src/validators/expressionFunctions.ts`](./src/validators/expressionFunctions.ts);
> the pre-existing structural rules are unchanged and still fire first.
>
> 1. **`package:` is refused** (`expression_function_package_unsupported`).
>    Nothing is loaded at run time, ever — there is no safe way to load a package
>    at run time, and flow YAML is reachable by any authenticated caller, so the
>    catalog _is_ the security envelope. The message points at `function:` and
>    lists the catalog.
> 2. **A `function:` outside the catalog is refused** (`expression_function_unknown`).
>    The catalog is an enumerable, compile-time-linked set, which is why this is
>    an error and not the lag-prone allow-list warning of divergence #4 — a name
>    this validator does not know is a name AIgentFlow does not have.
> 3. **A template action calling an `fn_` name must name a catalog entry
>    (`expression_function_unknown_use`) and be declared by the flow
>    (`expression_function_undeclared_use`).** This is what makes the block
>    load-bearing rather than decorative. Only the text between `{{` and `}}` is
>    scanned, so a description mentioning `fn_slugify` in prose is not a call, and
>    the action pattern is newline-tolerant so a multi-line action in a block
>    scalar is matched whole. Every catalog name carries the `fn_` prefix
>    precisely so a catalog entry can never shadow a standard function such as
>    `index` or `default`.
>
> The 20 catalog names are also added to `templateFunctions`: the reference
> registers the whole catalog on its standard template registry unconditionally,
> so `{{ fn_round … }}` is a _known_ function there, and omitting them would make
> `{ strictRegistries: true }` report a second, wrong verdict on a correct flow.
>
> **Severity choice — the save door vs the run door.** Upstream, rules 1 and 2 are
> hard refusals when a flow is SAVED but only warnings when a stored flow is
> LOADED, so flows written before the rules existed keep running. This validator
> has no notion of doors and no severity meaning "refused at save, tolerated at
> run"; it answers **"would this save"**, which is the same choice already made
> for the executor-URL shape rule (also retroactive-tolerant upstream, also an
> error here). So all three rules are `error`, and no new severity was invented.
> **Consequence to know:** a flow this validator refuses may still be running in
> production — the refusal means it can no longer be saved unchanged, not that it
> is broken. Rule 3 is save-door-only upstream for a different reason (cost: the
> scan re-serialises the flow, and the load path runs on every mission start),
> which lands in the same place.
>
> **One deliberate scope difference (divergence #10).** The Go rule re-serialises
> the `Flow` struct, so it sees only fields that struct declares; this validator
> walks the parsed document, so it also sees keys the struct does not carry. On a
> flow AIgentFlow would accept the two are identical, because AIgentFlow's create
> path parses with `KnownFields(true)` and refuses anything else outright.
>
> **Correction to rule 3, made in the reference and ported here: a FIELD is not a
> CALL.** The first cut matched `\bfn_[A-Za-z0-9_]+`, and `\b` matches happily
> between the `.` and the `f` — so `{{ .data.fn_total }}`,
> `{{ .step.response.fn_score }}`, `{{ index .data "fn_result" }}` and
> `{{ index .data "step.fn_result" }}` were all read as calls. A flow with a state
> field, a step, or a data key whose name begins with `fn_` was then **refused
> with a message about a function it never called** — a false refusal on a valid
> flow, which is worse than a missed detection. Two guards, both required, each
> covered by its own test: quoted spans (`"…"` and backticks) are **stripped from
> the action before the scan**, because a quoted string inside an action names a
> data key rather than an identifier; and the character before `fn_` must be
> neither a dot nor a word character. The Go side captures and discards that
> character (`(^|[^.\w])(fn_…)`) because RE2 has no lookbehind; this validator uses
> the negative lookbehind `(?<![.\w])`, which is the cleaner equivalent — no
> capture group, and it cannot consume the delimiter between two adjacent matches
> — and is available on the Node >= 20 this package requires. A real call still
> matches after `{{`, `(`, `|` or whitespace.
>
> New conformance fixtures: `invalid-expression-function-package.yaml`,
> `invalid-expression-function-unknown-name.yaml`,
> `invalid-expression-function-undeclared-use.yaml`,
> `valid-expression-functions.yaml`,
> `valid-expression-function-prose-mention.yaml`,
> `valid-expression-function-field-lookalikes.yaml`.

> v2.640.0 — `unique_items` removed from the spec surface and from
> `PropertyDefinition`. AIgentFlow deleted the grammar field: it was declared
> twice in the Go domain with **zero** readers anywhere, and the served OpenAPI
> spec advertised it under a camelCase name the YAML parser would have rejected.
> Nothing honoured it in either direction. `billing.budget_exceeded_policy`,
> deleted in the same upstream cycle, was never mirrored here.

> v2.608.0 (AIF DC-FORGE-38 — a parity sweep covering v2.485.0 → v2.607.0).
> The audit of that 122-release window found only four rule-changing commits, and
> the sweep closed every one that is in scope, plus a defect in this validator
> that predates the window and mattered more than any of them.
>
> 1. **`next.conditions[].goto` — this validator read the wrong key.** The YAML
>    key is `goto`; `ConditionDefinition.GotoStep` carries `yaml:"goto"`
>    (aigentflow.domain.step.go:134). It is the ONE place in the grammar spelled
>    that way — the flow-level and step-level `error_strategy` and `quality_gate`
>    all use `goto_step` — and this validator read `goto_step` everywhere,
>    including here. Two silent consequences: a conditional branch naming a
>    step that does not exist was **never reported** (`step_not_found` on a
>    condition could not fire at all), and every conditionally-reached step was
>    accused of being `unreachable_step`. Measured against AIgentFlow's own
>    validator over its 203 bundled flows, this validator reported **100**
>    unreachable steps where the reference reported 24, and **missed** the one
>    `potential_infinite_loop` the reference finds. Both numbers now match
>    exactly. The old conformance fixtures used `goto_step`, so the whole suite
>    was green over the defect. A condition carrying `goto_step` is now an
>    explicit error (`unknown_yaml_key`), because AIgentFlow's create/update/
>    validate path parses with `KnownFields(true)` and refuses such a flow
>    outright — verified directly against the Go parser.
> 2. **Executor URL shape (AIF DC-FORGE-30, v2.598.0; DC-FORGE-38, v2.608.0).**
>    `FlowParser.ValidateFlow` now applies the ONE parser (`URL_PATTERN_REGEX`,
>    `ParseExecutorURLString`) to every step executor, and from v2.608.0 to
>    `loop.steps[i].executor` as well. `openai:///gpt-4`, `ai://openai` and
>    `http://api.example.com/v1` are refused at SAVE; this validator accepted all
>    three. The regex is vendored verbatim as `executorUrlPattern`. **Templated
>    URLs are skipped** in both implementations — the engine renders
>    `step.executor` as a Go template before dispatch, and omitting that exception
>    rejected eight working bundled flows when the Go rule was first written.
>    Divergence #1 is untouched: the new rule is about SHAPE, and an unknown
>    scheme is still a warning.
> 3. **Reachability follows five edge kinds (AIF DC-FORGE-30 §8, v2.598.0 +
>    v2.598.1).** `findReachableSteps` delegates to the simulator's
>    `collectNextTargets` — `next.default`, `next.conditions[].goto`,
>    `next.parallel.steps[]`, `next.parallel.rendezvous`, step-level
>    `error_strategy.goto_step` — plus the FLOW-level `error_strategy.goto_step`
>    seeded into the queue. **The cycle detector was deliberately NOT widened**
>    (`checkForCycles` still walks two edges), so this validator now uses two
>    separate target functions; widening `hasCycle` too would invent a divergence
>    and emit a spurious `potential_infinite_loop` on any rendezvous or error
>    redirect back to an earlier step.
> 4. **`executorSchemes` is AIgentFlow's registered set exactly** (43 protocols at v2.608.0, 42 since the AigentChat executor was removed, 40 since `exons` and `agent` were,
>    enumerated from `NewExecutorSchemaRegistry`). `web://` was missing, so a
>    correct step warned; nine schemes AIgentFlow does not register (`openai`,
>    `anthropic`, `perplexity`, `vertexai`, `ollama`, `vllm`, `aigentchat`,
>    `external`, `https` — legacy names banner-marked non-functional in AIF
>    v2.596.0) were listed, so this validator stayed silent where AIgentFlow
>    fails at dispatch.
>
> **Audited and deliberately NOT ported** (recorded so the next sweep does not
> re-derive them):
>
> - `ValidateExecutorConfigEnvScopes` (AIF v2.597.0) — **ported in 0.15.0**
>   (`executor_config_env_scope`, see the 0.15.0 note at the top). The four scope tables
>   are vendored as one evaluated table, `executorConfigEnvScopes.scopes` in the spec.
> - Unknown-key rejection (**ported in 0.14.0**, see
>   [Unknown keys and value kinds](#unknown-keys-and-value-kinds)). AIgentFlow's create path has always parsed with
>   `KnownFields(true)`; AIF v2.604.0 made `POST /flows/validate` and the Studio
>   assistant strict too, so "would this save" now answers the same everywhere.
>   This validator inspects no unknown keys, so a step-level `output:` block
>   (the real grammar is `post_processing: - output.set:`) still validates clean.
>   Porting it means a full field inventory of `Flow`/`StepDefinition` and
>   interacts with divergence #8. **A decision to make, not a delta.** The one
>   case that mattered in practice — `goto_step` inside a condition — is now
>   reported specifically, as are the keys AIgentFlow v2.721.0 deleted from the
>   grammar (`budget`, `max_retries` — see DC-FORGE-150 above).
> - Everything else in the window is runtime field resolution (divergence #3),
>   credentials/compliance (#5, #6) or documentation surface: AIF 2.526.0's
>   `DeploymentQueryOption` rename, 2.580.0/2.582.0/2.585.0's
>   `template_missing_field` grounding, 2.591.0–2.594.0's step-query stripping,
>   2.603.0's billed-header redaction, 2.604.0's `BuildOutputContractWarnings`.
>   `input_schema.go` and `template.registry.go` have a **zero** diff across the
>   whole window, and no new YAML-tagged flow or step field was added.

> v2.485.0 (DC-COND-2 CONDUCTOR): added the `campaign.on_children_complete`
> field (names the step the engine deterministically routes into once every
> spawned child is terminal). One static check ported:
> `campaign_handoff_step_unknown` (the referenced step must exist in `steps`) —
> consistent with the existing `next`-reference validation. The field's _runtime_
> effect (the deterministic all-children-terminal hand-off, idle-tick gating,
> event-authoritative campaign state) is engine behaviour and out of scope for
> static validation. New conformance fixtures: `valid-campaign-handoff.yaml`,
> `invalid-campaign-handoff-unknown-step.yaml`.
>
> v2.484.0 (DC-COND-1 CONDUCTOR): added the orchestrator `mode:` field
> (`monitor` | `owner`, default `monitor`). Two static checks ported:
> `orchestrator_mode_invalid` (unknown mode value) and
> `orchestrator_owner_needs_yield` (`owner` mode requires at least one step with
> `next: orchestrator` — mirrored via `flowHasOrchestratorYieldEdge`). The
> mode's _runtime_ effect (terminal-vs-yield lifecycle, deterministic backstops)
> is engine behaviour and out of scope for static validation. New conformance
> fixtures: `valid-orchestrator-monitor.yaml`, `invalid-orchestrator-owner-no-yield.yaml`.
>
> v2.735.0 (DC-FORGE-162, aigentflow#149): added Sprig's float names `addf`, `subf`,
> `mulf`, `divf` and `float64` to `templateFunctions`. `ternary` also accepts Sprig's
> condition-last order at runtime; that changes no name, so the allow-list is unaffected.
> Allow-list only.
>
> v2.478.0: added the `htmlDocument` template function (sanitises LLM chat output
> destined for public hosting — slices `<!doctype>`…`</html>`, dropping markdown
> fences + conversational preamble/postamble). Allow-list only; runtime behaviour
> is out of scope for static validation.

The Go reference has two layers, both ported here:

- `Validator.ValidateFlowWithDetails` — `aigentflow/aigentflow.validation.go` (the structured-result validator; our primary model).
- `FlowParser.ValidateFlow` — `aigentflow/aigentflow.parser.go` (parse-time structural checks).

Comparison contract: **error `code` + `valid` verdict**, not message wording. The conformance suite (`test/conformance/`) asserts verdicts structurally.

---

## Rule map

| Area                                                                                                                                                                                                                                            | Go source                                                                                                                                       | JS module                                                 | Tested by                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Required fields, start-step existence, per-step executor, reserved `.` in IDs, reserved id `orchestrator`                                                                                                                                       | `validateBasicStructure`, `ValidateFlow` head                                                                                                   | `validators/basicStructure.ts`                            | `validate.test.ts`, `conformance.test.ts`                                             |
| Executor URI shape (the ONE parser) + scheme                                                                                                                                                                                                    | `ValidateFlow` executor-URL rule (parser.go), `ParseExecutorURLString`                                                                          | `validators/executors.ts`                                 | `validate.test.ts`                                                                    |
| Query/property/array-item schema + array constraints                                                                                                                                                                                            | `validateQueryParameters`, `validateProperties`, `validateArrayItems`, `validateArrayConstraints`                                               | `validators/querySchema.ts`                               | `validate.test.ts`                                                                    |
| Response-expectation types + array items + `required`                                                                                                                                                                                           | `ValidateFlow` (response block), `validateSemantics`                                                                                            | `validators/responseExpectation.ts`                       | `validate.test.ts`                                                                    |
| Response expectation nothing reads (`response_expectation_unread`, warning)                                                                                                                                                                     | `validateResponseExpectationIsRead` (validation.go)                                                                                             | `validators/responseExpectation.ts`                       | `validate.test.ts`, `conformance.test.ts`                                             |
| Error strategy (action, goto, max_delay, backoff, retry_on)                                                                                                                                                                                     | `validateErrorStrategy`                                                                                                                         | `validators/errorStrategy.ts`                             | `validate.test.ts`                                                                    |
| Retired `budget:` / `max_retries:` (flow, step, loop sub-step) → `unknown_yaml_key`                                                                                                                                                             | `retiredGrammarKeys` + `KnownFields(true)` (parser.go)                                                                                          | `validators/retiredKeys.ts`                               | `validate.test.ts`                                                                    |
| `next` references (save-door sentinels `null`/`orchestrator`), reachability and cycles (`end` is an ordinary step)                                                                                                                              | `validateNextLogic` (parser.go), `findReachableSteps`, `checkForCycles`                                                                         | `validators/connectivity.ts`                              | `validate.test.ts`, `conformance.test.ts`                                             |
| Unknown keys at every level (`unknown_yaml_key`) and value kinds (`invalid_type`)                                                                                                                                                               | `KnownFields(true)` over the reference's types (parser.go); `knownKeys` in the spec                                                             | `validators/unknownKeys.ts`                               | `validate.test.ts`, `conformance.test.ts`                                             |
| `next.parallel`                                                                                                                                                                                                                                 | `validateNextLogic`                                                                                                                             | `validators/nextLogic.ts`                                 | `validate.test.ts`                                                                    |
| Expression functions (XOR package/function)                                                                                                                                                                                                     | `validateExpressionFunctions`                                                                                                                   | `validators/expressionFunctions.ts`                       | `validate.test.ts`                                                                    |
| Expression-function catalog (`package:` refused, unknown `function:` refused)                                                                                                                                                                   | `validateExpressionFunctionCatalog` (parser.go)                                                                                                 | `validators/expressionFunctions.ts`                       | `validate.test.ts`, `conformance.test.ts`                                             |
| Expression-function USE (`{{ fn_* }}` must be in the catalog AND declared)                                                                                                                                                                      | `validateExpressionFunctionUsage` (parser.go)                                                                                                   | `validators/expressionFunctions.ts`                       | `validate.test.ts`, `conformance.test.ts`                                             |
| Loop / for_each / throttle                                                                                                                                                                                                                      | `validateLoop`, `validateForEach`, `validateThrottle`                                                                                           | `validators/loopForEachThrottle.ts`                       | `validate.test.ts`                                                                    |
| A `for_each.items` that is neither a template nor a JSON array (`for_each_items_unresolvable`)                                                                                                                                                  | save-door rule "for_each items shape" (validateForEach)                                                                                         | `validators/loopForEachThrottle.ts`                       | `v0300-for-each-items.test.ts`, `conformance.test.ts`                                 |
| Loop sub-step id that shadows a loop-result summary field (`loop_sub_step_id_reserved`, warning)                                                                                                                                                | `validateLoopSubStepIDCollision` (validation.loopbody.go)                                                                                       | `validators/loopForEachThrottle.ts`                       | `validate.test.ts`, `conformance.test.ts`                                             |
| Loop sub-step `next:` targets (same-loop only, sentinels, no parallel)                                                                                                                                                                          | `validateLoopSubStepNext` (parser.go)                                                                                                           | `validators/loopForEachThrottle.ts`                       | `validate.test.ts`, `conformance.test.ts`                                             |
| Removed surfaces: `signal_removed` / `flow_modification_removed` (steps), `removed_key_ignored` (`checkpoint.pre_dfm`), `campaign_removed` (the block), `orchestrator_removed` (the block, the flow-level discovery keys, `next: orchestrator`) | `findRemovedSignalSurfaces`, `FindIgnoredRemovedKeys`, `findRemovedCampaignSurfaces`, `findRemovedOrchestratorSurfaces` (removed.\*surfaces.go) | `validators/removedSignalCampaign.ts`                     | `v0280-nexus-and-removals.test.ts`, `v0290-orchestrator-removed.test.ts`, conformance |
| Mock scenario `delay`, empty `output:` entry                                                                                                                                                                                                    | `validateMockScenarioDelays`, `validateOutputParameters` (parser.go)                                                                            | `validators/saveDoor.ts`                                  | `validate.test.ts`, conformance                                                       |
| `executor_config` `${NAME}` references outside the key's scope (`executor_config_env_scope`)                                                                                                                                                    | `ValidateExecutorConfigEnvScopes` (parser.go)                                                                                                   | `validators/executorConfigEnv.ts`                         | `v0150-save-door.test.ts`, `conformance.test.ts`                                      |
| A step or loop sub-step `query:` declaring a server-owned key (`server_owned_query_key`)                                                                                                                                                        | `validateNoServerOwnedStepQueryKeys` (validation.go), `IsServerOwnedParamKey`                                                                   | `validators/serverOwnedQueryKeys.ts`                      | `v0151-save-door.test.ts`, `conformance.test.ts`                                      |
| A `function://` operation outside the built-in set (`unknown_function_operation`)                                                                                                                                                               | `validateFunctionOperationKnown` (parser.go)                                                                                                    | `validators/executors.ts`                                 | `v0230-function-operation.test.ts`, `conformance.test.ts`                             |
| A top-level `data:` key naming engine state (`flow_data_key_reserved`)                                                                                                                                                                          | `FlowDataKeyReservation`, `validateFlowDataKeysAreNotReserved` (validation.flowdata.go)                                                         | `validators/flowDataKeys.ts`                              | `v0220-flow-data-keys.test.ts`, `conformance.test.ts`                                 |
| An endpoint a server-supplied credential will never be sent to (`credential_endpoint_unpaired`, warning)                                                                                                                                        | `validateCredentialEndpointPairing`, `validateFamilyCredentialEndpointPairing` (validation.go)                                                  | `validators/credentialEndpoint.ts`, `validators/goUrl.ts` | `v0152-credential-endpoint.test.ts`, `conformance.test.ts`                            |
| The `examples:` block: 58 codes, one walker (ids, inputs, references, expectations, checkpoints, variants)                                                                                                                                      | the examples walker (`ValidateExamples`)                                                                                                        | `validators/examples.ts`, `validators/goUrl.ts`           | `examples.test.ts`, `conformance.test.ts`                                             |
| Credential bindings (`stored/...`, inject_as, exclusivity)                                                                                                                                                                                      | `validateStepCredentialBindings`                                                                                                                | `validators/credentialBindings.ts`                        | `validate.test.ts`                                                                    |
| `input_schema` definition + ordering lint                                                                                                                                                                                                       | `ValidateInputSchemaDefinition`, `LintInputSchemaFieldOrdering`                                                                                 | `validators/inputSchema.ts`                               | `validate.test.ts`                                                                    |
| Step `output_schema` definition (reuses the input-schema subset)                                                                                                                                                                                | `ValidateInputSchemaDefinition` (on `step.OutputSchema`, parser.go)                                                                             | `validators/outputSchema.ts` (+ shared `inputSchema.ts`)  | `validate.test.ts`                                                                    |
| `quality_gate:` block (rubric/threshold/on_fail/goto)                                                                                                                                                                                           | `FlowParser.validateQualityGate` (parser.go)                                                                                                    | `validators/qualityGate.ts`                               | `validate.test.ts`                                                                    |
| Processing-operation type + per-operation config keys                                                                                                                                                                                           | `validateProcessingOperationShape`                                                                                                              | `validators/processingOperations.ts`                      | `validate.test.ts`, `conformance.test.ts`                                             |
| Step `max_duration` the engine cannot apply (`step_max_duration_ignored`, warning)                                                                                                                                                              | `validateStepMaxDurationIsApplied` (validation.go), `parseStepMaxDuration` (flowengine.steptimeout.go)                                          | `validators/stepMaxDuration.ts`                           | `validate.test.ts`, `conformance.test.ts`                                             |
| An EU-only residency beside an unpinned region-lane `ai://` call (`compliance_residency_unenforced`, warning)                                                                                                                                   | `validateResidencyEnforcement` (validation.residency.go)                                                                                        | `validators/complianceResidency.ts`                       | `v0200-compliance-residency.test.ts`, `conformance.test.ts`                           |
| Go-template syntax                                                                                                                                                                                                                              | `validateTemplateExpression` (Parse step)                                                                                                       | `template/gotmpl-syntax.ts` + `validators/templates.ts`   | `gotmpl-syntax.test.ts`, `validate.test.ts`                                           |
| A value piped into `default` (`template_default_piped`; error, warning in a loop body)                                                                                                                                                          | `pipedDefaultPipelines` (validation.templatedefault.go)                                                                                         | `template/gotmpl-default.ts` + `validators/templates.ts`  | `v0210-template-default-piped.test.ts`, `conformance.test.ts`                         |
| A human step's answer read under a key no door commits (`human_answer_field`, warning)                                                                                                                                                          | `humanAnswerFieldWarnings` (validation.humananswer.go)                                                                                          | `template/gotmpl-fields.ts` + `validators/humanAnswer.ts` | `v0340-human-answer-field.test.ts`, `conformance.test.ts`                             |
| Nexus agent runs: a skill an agent run starts with computed from a template (`atlas_skills_not_literal`)                                                                                                                                        | `atlasStepFindings` (atlas.validation.go)                                                                                                       | `validators/executors.ts`                                 | `v0350-atlas-skills-not-literal.test.ts`, `conformance.test.ts`                       |
| Catalogue sub-flows and partials: a catalogue ref that is not one org and one name, a `flow_version` that is not semver or not on a catalogue step (`catalog_ref_invalid`, `flow_version_invalid`, `flow_version_not_catalog`)                  | `validateCatalogFlowSteps` (validation.catalogflow.go)                                                                                          | `validators/catalogFlow.ts`                               | `v0360-catalog-flows.test.ts`, `conformance.test.ts`                                  |
| Assets: a declaration with no single pinned source, a reference to an undeclared asset, a reference outside a step's query, rubric or loop sub-step query (`asset_declaration_invalid`, `asset_reference_unknown`, `asset_reference_placement`) | `validateAssets` (validation.assets.go)                                                                                                         | `validators/assets.ts`                                    | `v0370-assets.test.ts`, `conformance.test.ts`                                         |

---

## Intentional divergences

These are deliberate, documented differences from the Go static pass. They keep the
validator useful and low-false-positive while staying offline.

1. **Executor scheme is a warning, not an error.** The Go static validator does not
   reject unknown schemes (the live executor registry decides at runtime, and schemes
   are added frequently). We flag a **malformed** URI (`invalid_executor_url`) as an
   error — that is always genuinely broken — but an unrecognised scheme is a
   `unknown_executor_scheme` **warning**. This means a brand-new AIgentFlow scheme never
   produces a false failure here.

2. **Closed in 0.14.0 and 0.15.0: `end` was always a terminal marker here.** The reference
   was internally inconsistent: its structured validator exempted `end`, and its save door
   (`validateNextLogic`) did not. This port used to follow the structured validator, so
   it accepted `next: { default: end }`, which the reference refuses to save. 0.14.0
   followed each: the existence check uses the save door's set (`null`, `orchestrator`),
   and the reachability and cycle walks kept `end` as terminal, so a real step named `end`
   that only `end` routed to was `unreachable_step` on both sides.

   **Since 0.15.0 (reference v2.760.0) the second half is gone too:** no reference walk
   treats `end` as terminal, so a real step named `end` is reachable and a cycle through
   it is a cycle (`warn-next-end-cycle.yaml`). Spec `reachabilityTerminalMarkers` is now
   `["null", "orchestrator"]`, the same values as `nextMarkers`; the two keys stay
   separate so a future split is a one-value change.

3. **Runtime template field-resolution is not reproduced.** Go additionally _executes_
   each template against a mock context to emit `template_missing_field` /
   `condition_not_boolean` **warnings**. That requires simulating the runtime state graph;
   we validate template **syntax** only. (Candidate for a future best-effort pass.)

4. **Unknown orchestrator tools / template functions are warnings by default.** The
   vendored allow-lists (`orchestrator.tools`, `templateFunctions`) can lag the live
   AIgentFlow registries. Pass `{ strictRegistries: true }` to make them errors.

5. **Narrowed in 0.15.0: the orchestrator exons document is read, its body is not
   parsed.** The frontmatter is read the way the engine extracts and decodes it (see the
   0.15.0 note at the top), so the spec's presence, `execution.provider`,
   `requirements.resources` and `tools.allow` are judged as the reference judges them.
   Whether the document as a whole parses, and whether its tags render, needs the
   engine: divergence #16.

6. **Compliance / credentials / publish gates are out of scope** — they require a live
   server, the provider catalogue, and org context. See the README.

7. **Regex engine.** `input_schema` `pattern` compilation uses the JS regex engine, not
   Go RE2. A pattern valid in one engine but not the other is a (rare) known divergence.

8. **Shape errors.** Because YAML decodes into an untyped object (vs. Go's typed
   unmarshal), this validator emits `invalid_type` errors where Go would have failed at
   decode time. This is strictly additive.

9. **`unresolvable_data_path` is not reproduced (DC-CP-7).** The Go engine, when a step
   declares an `output_schema`, treats that step's output as a typed contract and errors
   (`unresolvable_data_path`) on any `.data.<step>.<field>` template reference elsewhere in
   the flow that names a field the producing step's `output_schema` does not declare
   (opt-in: steps _without_ an `output_schema` are left lenient). Emitting it here would
   require statically resolving `.data.<step>.<field>` references out of every template and
   matching them to the producing step — i.e. the very runtime template field-resolution
   this validator deliberately does not perform (see divergence #3). We therefore validate
   the `output_schema` **definition** (structure/field types, via the shared input-schema
   validator) but do **not** cross-check template references against it. Candidate for the
   same future best-effort resolution pass as divergence #3.

   The `wait://` and `eval://` schemes (DC-CP-5 / DC-CP-8) are now in the known-scheme set,
   so they no longer warn (`unknown_executor_scheme`); malformed `wait://` / `eval://` URIs
   still error via the shared shape check. `quality_gate.on_fail=human` exists in the Go
   enum but is validation-REJECTED there (pending the human-task inbox), so this validator
   rejects it too (`quality_gate_on_fail_unsupported`) — this is parity, not a divergence.

10. **The `fn_*` usage scan walks the document, not the typed struct (v2.642.0).** The
    Go rule re-serialises the `Flow` struct before scanning for template actions, so it
    sees only fields the struct declares. This validator has no typed unmarshal, so it
    walks every string leaf of the parsed document — including keys the Go struct does
    not carry. The two agree on every flow AIgentFlow would accept, because its create
    path parses with `KnownFields(true)`; they differ only on a document that AIgentFlow
    rejects for an unrelated reason, and since 0.14.0 this validator refuses that document
    too (`unknown_yaml_key`). Same family as divergence #8, and strictly additive.

    Severity: the catalog and usage rules are refused at AIgentFlow's SAVE door and only
    warned at its load/run door, so a flow stored before the rules existed keeps running.
    This validator answers "would this save" and therefore reports all of them as
    `error` — the choice already made for the executor-URL shape rule. That is parity
    with the save door, not a divergence, but it means a refusal here does **not** imply
    a broken running flow.

11. **A malformed processing-operation entry produces no shape verdict (v2.647.0).**
    The reference's custom unmarshaller refuses an entry that is not a map, that
    carries more than one non-`if` key, or whose config is not a mapping — those
    flows never reach the rules above, because they fail to parse at all. This
    validator has no typed unmarshal, so such an entry simply yields no
    operation to have an opinion about and both rules stay silent; the
    structural pass keeps whatever it already said. Same family as divergence
    #8, in the lenient direction.

    Scope note, resolved in v2.648.0: both implementations now walk the loop body
    as well, with `loop.set` / `loop.break` dispatchable there and undispatchable
    at the top level.

12. **CLOSED in 0.29.0 (the orchestrator was removed in AIgentFlow v2.838.0; nothing inside its block is judged). Historical: `orchestrator.human_question_timeout` — the refusal is ported, the WARNING is not.**
    AIF v2.695.0 (DC-FORGE-125, aigentflow#124) adds an opt-in per-question HITL deadline. The
    reference refuses an unparseable **or non-positive** duration, and this validator does the same
    — note the positivity half: `-5m` is a well-formed Go duration, so a bare `isValidGoDuration`
    check would accept what the door refuses, and an oracle **looser** than its door is wrong in the
    more damaging direction.

    The reference ALSO logs a server-side warning (a log line, not a validation warning) when the declared timeout exceeds `ORCH_MAX_MISSION_DURATION` (the
    orchestrator's 60-minute runaway guard), because a deadline the mission clock outlives can never
    fire. That is **not** ported: the threshold is a deployment-side constant this package cannot
    observe, and hard-coding it here would put a second copy of an AIgentFlow number in another
    repository — the drift this file exists to prevent. A flow that declares an over-long timeout is
    therefore `valid` on both sides; only the reference's server log mentions it.

    ⚠️ Absent means **no deadline**, in both — and an empty string or YAML `null` counts as absent, because
    the reference's field is a Go string and its check runs only on a non-empty value. This validator must never infer a default: the
    reference treats a default here as a policy nobody chose, and inventing one would make the
    oracle refuse or accept on a premise the door does not hold.

13. **Narrowed in 0.14.0 and 0.14.1: a number in a Go `string` field is judged by
    its source text only when there is source text.** yaml.v3 fills the reference's
    `string` field with the scalar's **source text**. `validateFlow` now has it
    (`parseFlow` records the spelling of every number and boolean scalar, and gives
    every number or boolean mapping key its spelling), so `delay: 0.0`, `00` and
    `0x0` are refused as the reference refuses them, and `default: 1e3` names the
    step `"1e3"`. Two cases still see only the parsed value: `validateFlowObject`,
    whose caller parsed the document, and a value reached through a YAML alias.
    There a number is rendered the way JavaScript renders it (`0.0` is `"0"`, `1e3`
    is `"1000"`, `0x1F` is `"31"`), which is also how JavaScript renders a numeric
    object key, so an ordinary `2` still names the step `2`. For durations this is
    the lenient direction: every other number is refused either way, because no
    number's text carries a unit.

    Since 0.14.1 the mechanism covers every Go `string` field the validators read:
    step references (`next.default`, condition `goto`, `parallel.steps` and
    `rendezvous`, `error_strategy` / `quality_gate` `goto_step`, `start`,
    `campaign.on_children_complete`, loop sub-step ids and `next` targets), enums
    (`action`, `retry_on`, `on_fail`, `resolution`, `mode`, trigger `type`, data
    types, `tools`), names and required text (`name`, `aigentflow_version`,
    `executor`, `rubric`, `items`, `while`, `exons`, credential `source` /
    `inject_as`, input-schema `name` / `type` / `pattern` / `visible_when.field`,
    `expression_functions` values, `response_evaluation`, `flow_id` /
    `flow_name`), and the durations (`delay`, `batch_delay`, `max_delay`,
    `retry_delay`, timer `interval`, `human_question_timeout`, `max_duration`,
    `tool_discovery`).

_Numbers 14 and 15 are the Go port's own (its #14 collects reference checks outside both
ports' scope, such as plugin pre-validation; its #15 is #13 here). From 16 on, both ports
number their shared divergences alike._

16. **CLOSED in 0.29.0 (no rule judges an `.exons` document since the orchestrator was removed). Historical: `.exons` documents: the engine's judgement needs the engine (0.15.0; Go port #16).**
    The reference judges an inline `.exons` document with go-exons: whether it parses
    (grammar, frontmatter decode and the spec's own validation), and whether every tag
    can render. This validator has no `.exons` template engine and must not grow one,
    because a second implementation of that grammar is a second opinion about it. The
    frontmatter reader makes `orchestrator_exons_parse_failed` (no spec, an unclosed
    frontmatter, the retired config block), `orchestrator_exons_no_provider`,
    `exons_resources_unhonoured` and `orchestrator_tool_withheld` the reference's. What
    it cannot see:
    - `exons_attributes`: a tag the engine's resolver refuses at execute
      (`{~exons.message~}` without `role=`, `{~exons.include~}` without `template=`),
      on a step's inline `query.exons` and on the orchestrator. The step rule is not
      ported at all: with no engine it has nothing to judge.
    - a document that does not parse for any other reason, including a spec the engine's
      own validation refuses (a missing `description`), and a frontmatter whose declared
      fields have the wrong shape (the reader then judges nothing);
    - a frontmatter containing a tag, which the engine executes before decoding.

    **Direction: looser, never stricter.** The reader refuses only where the engine
    refuses as well; the Go port pins that with a 15-shape matrix against go-exons, and
    this repository pins the same 15 plus 24 decode shapes against the Go port's verdicts.
    The engine-only fixtures (`invalid-exons-step-attributes.yaml`,
    `invalid-orchestrator-exons-attributes.yaml`,
    `invalid-orchestrator-exons-spec-invalid.yaml`) state the reference's verdict and are
    marked `exonsEngineOnly`: this suite asserts the looser one (valid, none of the
    engine's codes). The Go port offers its engine as an optional companion module; there
    is no JavaScript equivalent.

17. **`input_schema_file_after_parametric` is spelt `INPUT_SCHEMA_FILE_AFTER_PARAMETRIC`
    by the reference (Go port #17).** The reference's save door merges its `input_schema`
    ordering lint into the verdict with its own upper-case code, at field `doc`. Both
    ports have always reported it as `input_schema_file_after_parametric` at the offending
    field (`input_schema.fields[N]`). A warning only; renaming a published code would break
    every consumer that branches on it, so it stays.

18. **`credential_endpoint_unpaired`: what the static rule cannot see (Go port #19).** The
    reference's save-time rule is itself static and is ported exactly. What it predicts is
    a RUN-TIME refusal that reads what no document carries: the values of the server's
    environment variables, the credential resolver's output (which stored key, with which
    base URL), the service configuration an executor fills, and whether a client attaches
    the deployment's service credential. Neither side reads them statically.
    - **Default endpoints of rows the rule never reads are not carried** (`getmd://`, which
      is never judged). Verdict-neutral.
    - **A `credentials:` mapping with a non-string key (looser, shared).** The reference
      decoded it into `map[any]any` for the since-removed `nexus://` own-key check; with that
      family gone the shared looseness no longer has a rule to act on.
    - **JS only, looser: an endpoint shaped like a YAML timestamp is not read as a string.**
      yaml.v3 decodes a PLAIN `2024-01-01` into `time.Time`, which the reference's
      `.(string)` rejects; the `yaml` package gives a string and the source's quoting is not
      kept. Where reading a value as a string could ADD a warning (an endpoint), a
      timestamp-shaped string is skipped, so a QUOTED one warns in the reference and not here.
    - **JS only, looser: a `!!binary` value** is a string to yaml.v3 and bytes here.
    - **Not ported, verdict-neutral:** Go validates a bracketed IPv6 host with
      `netip.ParseAddr`; a bracketed host is never a default's host either way.

19. **`example_ref_blocked_host` is reference-only (0.16.0).** The reference refuses a file
    reference whose host is private or local (`localhost`, loopback, link-local and cloud
    metadata addresses, RFC 1918 and carrier-grade ranges, the unspecified address, and any
    name ending `.internal`, `.local` or `.localhost`). It reuses the server's own address
    tables, so a second literal table here would be another copy to keep in step; it is also
    advice, because the control is the run-time dialer. `https://localhost/a.json` therefore
    passes here (looser). The code is still listed in the spec's `examples.codes` table (it is
    the reference's code), and no fixture in this repository raises it.

20. **The example's inline input is judged by a NARROWED check (0.16.0; looser).** The
    reference judges an example's `input` (and a variant's patched input) with its full
    run-time input validator. This port has no value validator, so it judges only: an unknown
    field against `input_schema` (or against the declared `query` keys when there is no
    schema), a required field that is missing (honouring `visible_when`, and skipping a
    required `secret` field, which the person running the evaluation supplies), a value of the
    wrong KIND (`string`, `multiline`, `secret`, `enum` and `date` are strings; `number` is any
    YAML number, `.nan` and the infinities included, as the reference admits them; `bool` is a
    boolean; `array_of_strings` is a list of strings; `file` is a mapping whose keys are only
    `url`, `sha256`, `media_type` and `note`, else `example_file_input_needs_ref`) and an enum
    value outside its list. Not judged: `min_length` / `max_length`, `min` / `max`,
    `min_items` / `max_items`, `pattern`, the `YYYY-MM-DD` shape and calendar of a `date`, the
    256-key cap and the string-length cap. A document the reference accepts is never refused
    here; one it refuses only for those constraints is accepted here. The message wording of
    the four judged failures is the reference's, and the same `(code, field)` is reported.
    A date or timestamp a loader resolved to a date object (`validateFlowObject`) is read as the
    string a JSON body would carry; the `yaml` package this validator parses with leaves such a
    scalar a string, so for parsed text this is the identity.

21. **A field matcher's `matches` pattern is judged by length only (0.16.0; looser).** The
    reference compiles the pattern with its regular-expression engine (RE2), and RE2 and a
    JavaScript `RegExp` disagree about what is valid (`(?P<n>x)` is valid RE2 and a JS syntax
    error), so a compile check here could refuse what the reference accepts. This port judges
    the length (the spec's `limits.maxPatternLength`, counted in UTF-8 bytes as Go counts it)
    and the "exactly one operator" rule, and nothing about the pattern's syntax: `(` passes.

22. **Counts and wording that differ in the margin (0.16.0).**
    - The byte counts behind `example_input_too_large` and `examples_block_too_large` are
      measured over the JSON of the parsed document (for the block, with empty values
      omitted, as the reference's typed structs omit them), not over the reference's typed
      marshalling, which also escapes `<`, `>` and `&`. The count here is never larger than the
      reference's, so the verdict can differ only within a few bytes of the limit, and only
      looser; the number printed in the message can differ by those bytes.
    - `example_expectation_contradiction` compares with simple case folding per code point,
      as `strings.EqualFold` does; a code point whose fold orbit has three members is not
      followed.
    - A float in a message (`weight`, `min_score`) is printed as Go prints a `float64` with
      `%v` (shortest form, an exponent below `1e-4` and from `1e6`).
    - The recursion bound of 32 on a nested value is the reference's own and is not in the
      spec.

23. **`unknown_function_operation` is tolerated on the reference's load door (0.23.0).** The
    reference refuses an unknown `function://` operation when a flow is _saved_ but loads
    (and then fails at run time) a stored flow that already carries one. This validator
    answers "would this save", so it is an error here, as for every other save-door rule.

---

## The examples block

An `examples:` list records concrete cases inside the flow document: an input, what a good
result looks like, why the case matters. The engine never reads it; the validator is the only
reader here, so every rule is a judgement of the DOCUMENT at save time, pure and offline (no
reference is fetched and no host is resolved). One walker, `validators/examples.ts`, reports
every finding of a block in one pass; each finding's `field` is an index path
(`examples[2].expected.fields.total`, `examples[0].variants[1].id`), never an id-based one,
because an id can be invalid or duplicate while it is being reported.

**What is judged**, in the order the walker reads it:

- **The set.** At most 50 examples (`examples_too_many`); the block's JSON at most 256 KiB
  (`examples_block_too_large`); a warning when every example is held out
  (`examples_all_held_out`) and when the flow is public (`examples_published_with_public_flow`).
- **Identity and prose.** `id` required, matching the spec's `idPattern`, unique
  (`example_id_missing` / `_invalid` / `_duplicate`); `title` non-blank, at most 80 code points;
  `guidance` at most 2000 code points, and a warning when it is absent
  (`example_guidance_missing`); `notes` at most 2000; `tags` at most 8, each matching
  `tagPattern`, none repeated (`example_tag_invalid`); `weight` above 0 and at most 10;
  `min_score` from 0 to 1; `side_effects` `refuse` or `allow`; `hold_out` refused on a public
  flow (`example_holdout_in_public_flow`).
- **Input.** Exactly one of `input` / `input_ref` (`example_input_conflict`,
  `example_input_missing`; `input: {}` is a present, empty input); an inline input at most 32 KiB
  and judged as divergence #20 describes (`example_input_invalid`, `example_file_input_needs_ref`,
  `example_input_unvalidated` when the flow declares neither `input_schema` nor `query`).
  A value for a `secret` field is refused (`example_secret_value`), because examples are saved
  inside the flow.
- **File references** (`input_ref`, a file-typed input, `expected.reference.ref`): `url` at most
  2048 bytes and parseable as Go parses a URL; a reserved scheme (`artifact`, `trove`, `aiv`,
  `s3`, `gs`) is refused by name (`example_ref_scheme_reserved`), any other non-`https` scheme
  too (`example_ref_scheme`); a login, a fragment or an empty host is `example_ref_invalid`;
  `sha256` is 64 lower-case hex digits, `media_type` is `type/subtype`, `note` at most 300;
  warnings for a reference with no `sha256` (`example_ref_unpinned`) and for a signed-link query
  key (`example_ref_signed_url`).
- **Expectations** (`expected`, a checkpoint, a variant's replacing `expected`): `status` one of
  `completed`, `failed`, `paused_for_human`; `fields` and `exact` are mutually exclusive and
  absent when the case is meant to end `failed` or `paused_for_human`
  (`example_expected_conflict`); every `fields` / `exact` key is an output of the flow (a
  checkpoint: a field of the step's `output_schema`), or a warning when no list is declared;
  each field matcher has exactly one operator and `approx` pairs with a non-negative
  `tolerance` (`example_field_matcher_invalid`); `rubric` non-blank and at most 4000;
  `reference` has exactly one of `text` / `ref`, text at most 32 KiB, and a warning for a
  reference that is not text; `must_not` at most 12 statements of at most 300, none blank;
  `must_not_contain` at most 20 literals of 1 to 200; a warning when a field's `equals` is also
  forbidden by `must_not_contain`; an expectation must check something
  (`example_expected_empty`; `status: completed` alone checks nothing), and a missing
  `expected` is `example_expected_missing`. A reference the judge cannot read, alone, is the
  warning `examples_unreadable_by_judge`.
- **Checkpoints.** The key must be a step of the flow, and not a `for_each`, `loop` or
  `next.parallel` step (`example_checkpoint_step_unknown`, `_composite`); a checkpoint cannot
  name a `status` (`example_checkpoint_status`).
- **Variants.** At most 10; `id` matching `idPattern` and unique within the example;
  `origin` required with no default, `author` or `synthetic`; a variant must change the input
  or the expectation, and sets `input_patch` or `input_ref`, not both. The patch is an RFC 7386
  merge patch applied to the parent's inline input (a mapping merges, `null` deletes, anything
  else replaces; the input is never mutated) and the patched input is judged like the example's
  own (`example_variant_input_invalid`); a patch giving a secret a value is refused
  (`example_secret_value`), one deleting it with `null` is fine; a patch on a parent whose
  input is `input_ref` cannot be checked (`example_variant_unchecked`).
- **Credential-shaped literals.** Every string leaf of an example, a checkpoint and a variant
  (title, guidance, notes, input, rubric, reference text, must_not, matcher operands, `exact`,
  patches) is matched against the spec's eight patterns (`example_secret_like_value`). The
  patterns are data (`examples.secretPatterns`, each with its flags); ordinary hyphenated slugs
  and prose must not match, and a test holds that.
- **Unknown keys.** A typo at example, expectation, matcher, file-reference or variant depth is
  `unknown_yaml_key`, from the regenerated `knownKeys`: nothing is hand-listed.

Severities are the spec's `examples.codes` table, held to the walker by a test (each code's
fixture asserts the walker's severity equals the table's).

**Measured.** The conformance corpus is shared byte for byte with the Go port; every fixture
that carries an expected `(code, field, message)` agrees here, but the one divergence #21 names.
Mutants of the rules (a secret pattern dropped, the id check disabled, the duplicate check,
the weight bound, the origin vocabulary, the unknown-checkpoint code, the https-only scheme
rule, the empty-expectation rule, the merge patch's null-delete) are each killed by a test.

---

## Unknown keys and value kinds

The reference's save door decodes a flow with yaml.v3 `KnownFields(true)`. That refuses
a key the containing Go struct does not declare, **at every depth**, and a value whose
KIND does not decode into the field (a scalar where a struct, map or list is required,
or a mapping or list where a scalar is). `validators/unknownKeys.ts` reproduces both.

**The key sets are derived, not hand-listed.** `knownKeys` in the spec is generated by
reflection over the reference's `Flow` type, applying yaml.v3's own field rules:

- a field's key is its `yaml:` tag name, or the lowercased field name when untagged;
  `yaml:"-"` and unexported fields are skipped;
- an `,inline` struct's keys merge into the parent (this is why `currency` and
  `max_duration` are flow-root keys); an `,inline` map would make the type open (none
  does today);
- a pointer is followed; a slice becomes `list<…>`; a map becomes `map<…>` with
  author-chosen keys; an interface is `any`;
- a type with its own `UnmarshalYAML` is `any`, because yaml.v3 does not propagate
  `KnownFields` into `Node.Decode`. The one such type is a pre/post-processing entry,
  whose shape stays out of scope (divergence #11).

**How it was checked.** For each of the 35 struct types, a document placing an unknown
key at that type's position must be refused as an unknown key; for each of its keys, a
value of each wrong kind must fail to decode and a null must decode; for each `any`
position, a mapping, a list and a scalar must all decode. 771 checks, run against the
reference's strict parser, all as expected, and a mutated inventory (a key removed, a
kind changed) fails them. On the 216 bundled flows the rule fires zero times.

**What is judged.** Keys and kinds only. Whether a scalar fits its field (a number in an
integer field, `yes` in a boolean) is left to the rules that already own those fields
(divergence #8). A YAML null is the zero value of any type and is never reported. A key
the reference deleted from the grammar is named as retired wherever it appears; at the
locations `retiredKeys.ts` covers, that rule's specific advice is reported instead, and a
location is never reported twice. Since package 0.33.0 the message also names the key most likely
meant (the reference's `closeKeys`; see package 0.33.0 above).

**Regenerating it.** On a grammar change, re-run the derivation above against the new
reference types (a short Go program: reflect over `Flow`, apply the rules above, print
each struct type's key → shape map, sorted) and replace `knownKeys` in the spec. Then
re-run the check above and the bundled-corpus comparison. The derivation program is
not shipped here, because it links the reference implementation.

---

## Migration discipline — keep this in sync with AIgentFlow

When the AIgentFlow flow grammar or validation rules change, this validator **must** be
updated. The trigger conditions and the checklist:

**Triggers** (any flow-YAML-affecting change in the `aigentflow` repo):

- a new executor scheme;
- a new top-level flow field or step field;
- a new/changed enum (data types, error actions, next markers, resolutions, input-schema
  field types, orchestrator triggers/tools);
- a new or changed validation rule in `aigentflow.validation.go`, `aigentflow.parser.go`,
  or `aigentflow.input_schema.go`;
- a new template function in `aigentflow.template.registry.go`.

**Checklist:**

1. Update [`src/spec/aigentflow-spec.json`](./src/spec/aigentflow-spec.json) — the enum
   values and bump `specVersion` to the new AIgentFlow version. A new or renamed field
   in any flow type also means regenerating `knownKeys` (see
   [Unknown keys and value kinds](#unknown-keys-and-value-kinds)); otherwise the new key
   is refused as unknown.
2. Port the rule into the matching `validators/*.ts` module (or add a new module).
3. Add a row to the [rule map](#rule-map) above and, if it diverges, an entry under
   [Intentional divergences](#intentional-divergences).
4. Add a conformance fixture under `test/conformance/fixtures/` plus an entry in
   `test/conformance/conformance.test.ts`, and a focused unit test.
5. `npm run typecheck && npm run lint && npm test && npm run build` — all green.
   **A tag requires the Go port's `make parity-check` to exit 0 against a fresh build of this repo,
   with its cross-language tests RUN, not skipped** (`--- PASS` for
   `TestParitySpecIsByteIdenticalUpstream`, `TestParityFixtureSetIsIdentical` and
   `TestParityVerdictsMatchTheJSImplementation`).
6. Bump the package version and update `SPEC_VERSION` in the README.

> The `aigentflow` repository's `CLAUDE.md` carries a reciprocal note pointing back here,
> so a flow-YAML change in either repo surfaces the obligation to update the other.
