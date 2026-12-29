// Typed accessor over the vendored enum spec. The JSON is the single source
// of the protocol/type names; this module exposes it as frozen Sets/values for
// fast, immutable lookups by the validators.

// The JSON is bundled (inlined) by tsup/esbuild at build time, so there is no
// runtime JSON module load to worry about across ESM/CJS targets.
import spec from './aigentflow-spec.json';

/** The AIgentFlow version whose flow schema this validator tracks. */
export const SPEC_VERSION: string = spec.specVersion;

/** Current supported `input_schema.version`. */
export const INPUT_SCHEMA_VERSION: number = spec.inputSchemaVersion;

/** Known executor URI schemes. Unknown schemes are warned, not rejected. */
export const EXECUTOR_SCHEMES: ReadonlySet<string> = new Set(spec.executorSchemes);

/** Valid data types for query params, array items, and response expectations. */
export const DATA_TYPES: ReadonlySet<string> = new Set(spec.dataTypes);

/** Valid `error_strategy.action` values. */
export const ERROR_STRATEGY_ACTIONS: ReadonlySet<string> = new Set(spec.errorStrategyActions);

/** Valid `error_strategy.retry_on` error categories. */
export const RETRY_ON_CATEGORIES: ReadonlySet<string> = new Set(spec.retryOnCategories);

/**
 * `next` targets the reference's SAVE door accepts without a step of that name:
 * `null` and `orchestrator`. `end` is not one of them — `validateNextLogic`
 * (parser.go) looks `end` up as a step and refuses the flow when none exists.
 */
export const NEXT_MARKERS: ReadonlySet<string> = new Set(spec.nextMarkers);

/**
 * Targets the reachability and cycle walks treat as "control leaves the graph".
 *
 * Since AIgentFlow v2.760.0 this holds the same values as {@link NEXT_MARKERS}:
 * no reference walk treats `end` as a terminal any more, so a real step named
 * `end` is reachable and a cycle through it is a cycle. Until then this set was
 * WIDER (it carried `end`), and a step named `end` that only `end` routed to was
 * reported `unreachable_step`. The two stay separate spec keys so a future
 * split is a one-value change.
 */
export const REACHABILITY_TERMINAL_MARKERS: ReadonlySet<string> = new Set(
  spec.reachabilityTerminalMarkers,
);

/** Valid `next.parallel.resolution` values. */
export const PARALLEL_RESOLUTIONS: ReadonlySet<string> = new Set(spec.parallelResolutions);

/** Valid `for_each.resolution` values. */
export const FOR_EACH_RESOLUTIONS: ReadonlySet<string> = new Set(spec.forEachResolutions);

/** Hard cap for `loop.max_iterations`. */
export const LOOP_MAX_ITERATIONS_LIMIT: number = spec.loopMaxIterationsLimit;

/**
 * The ONE executor-URL shape, mirrored verbatim from `URL_PATTERN_REGEX` in
 * `aigentflow/aigentflow.domain.executorregistry.go`.
 *
 * AIgentFlow has exactly one executor-URL parser (`ParseExecutorURLString`), and
 * since v2.598.0 (DC-FORGE-30) its own static validation applies it at authoring
 * time — so `openai:///gpt-4` is refused at save instead of failing at dispatch.
 * Note how much stricter it is than a generic URI: the authority segment is
 * required and non-empty, and neither authority nor path may contain a dot.
 */
export const EXECUTOR_URL_PATTERN: RegExp = new RegExp(spec.executorUrlPattern);

/** Opening delimiter of a Go-template action; a URL containing one is rendered before dispatch. */
export const TEMPLATE_ACTION_OPEN: string = spec.templateActionOpen;

/** Credential binding source prefix (`stored/{provider}/{name}`). */
export const CREDENTIAL_REFERENCE_PREFIX: string = spec.credentialReferencePrefix;

/** input_schema constants and limits. */
export const INPUT_SCHEMA = {
  types: new Set(spec.inputSchema.types) as ReadonlySet<string>,
  stringTypes: new Set(spec.inputSchema.stringTypes) as ReadonlySet<string>,
  parametricTypes: new Set(spec.inputSchema.parametricTypes) as ReadonlySet<string>,
  fieldNamePattern: new RegExp(spec.inputSchema.fieldNamePattern),
  datePattern: new RegExp(spec.inputSchema.datePattern),
  maxPatternLength: spec.inputSchema.maxPatternLength,
  maxConstraintValue: spec.inputSchema.maxConstraintValue,
  maxInputKeyCount: spec.inputSchema.maxInputKeyCount,
  maxStringInputLength: spec.inputSchema.maxStringInputLength,
} as const;

/** Recognised Go template function names (Go builtins + AIgentFlow registry). */
export const TEMPLATE_FUNCTIONS: ReadonlySet<string> = new Set(spec.templateFunctions);

/** Canonical `eval://judge` URL invoked by the quality_gate machinery. */
export const EVAL_JUDGE_URL: string = spec.evalJudgeUrl;

/** `quality_gate:` step-block constants and limits (DC-CP-8). */
export const QUALITY_GATE = {
  /** Accepted `on_fail` actions. */
  onFailActions: new Set(spec.qualityGate.onFailActions) as ReadonlySet<string>,
  /**
   * `on_fail` values that exist in the Go enum but are currently
   * validation-REJECTED (e.g. `human`, pending the human-task inbox).
   */
  onFailRejected: new Set(spec.qualityGate.onFailRejected) as ReadonlySet<string>,
  thresholdMin: spec.qualityGate.thresholdMin,
  thresholdMax: spec.qualityGate.thresholdMax,
} as const;

/**
 * The fixed `expression_functions:` catalog (DC-FORGE-72).
 *
 * The catalog is compiled into the AIgentFlow binary — nothing is loaded at run
 * time, ever — so it is an enumerable set, and a `function:` outside it is an
 * error rather than a lag-prone allow-list warning (contrast divergence #4).
 * Every entry carries {@link EXPRESSION_FUNCTION_NAME_PREFIX} so a catalog entry
 * can never shadow a standard template function such as `index` or `default`.
 */
export const EXPRESSION_FUNCTION_CATALOG: ReadonlySet<string> = new Set(
  spec.expressionFunctions.catalog,
);

/** Mandatory namespace prefix carried by every catalog entry. */
export const EXPRESSION_FUNCTION_NAME_PREFIX: string = spec.expressionFunctions.namePrefix;

/**
 * Pre/post-processing operation dispatch set and per-operation config keys.
 *
 * Two things are modelled here and neither may be flattened into the other:
 *
 * - **Scope.** The standard handler (every top-level step's pre/post-processing)
 *   dispatches {@link PROCESSING_OPERATIONS.standardTypes}. A loop sub-step's
 *   post-processing handles `loop.set` / `loop.break` itself before delegating,
 *   so those two are legal only there. Keeping them apart is the point: a name
 *   in the wrong half is exactly the mistake a merged set cannot see.
 * - **Key sets are PER OPERATION, never a union.** `asset_id` is read by
 *   `binary.get`/`binary.update`/`binary.delete` and is NOT read by
 *   `binary.transform`, which reads `source_asset_id`. A union-based check would
 *   pass the wrong-half key, which is the defect class this rule exists for.
 *
 * `openKeyTypes` are the operations whose config keys are chosen by the AUTHOR
 * (`data.set` writes every key into `.data`, `output.set` into `.output`,
 * `conversation.append` treats every key as a conversation id, `loop.set` as a
 * loop variable), so "unknown key" is not a notion that applies to them at all.
 *
 * Scope note: only TOP-LEVEL config keys are modelled. Sub-keys of `metadata:`
 * (the asset store's vocabulary) and `parameters:` (the transformer's) are not.
 */
export const PROCESSING_OPERATIONS = {
  /** The optional guard key, a sibling of the operation key rather than a config key. */
  guardKey: spec.processingOperations.guardKey,
  /** Operation types the standard (top-level step) handler dispatches. */
  standardTypes: new Set(spec.processingOperations.standardTypes) as ReadonlySet<string>,
  /** Operation types dispatchable ONLY in a loop sub-step's post_processing. */
  loopSubStepTypes: new Set(spec.processingOperations.loopSubStepTypes) as ReadonlySet<string>,
  /** Operations whose config keys are author-chosen; they have no unknown-key notion. */
  openKeyTypes: new Set(spec.processingOperations.openKeyTypes) as ReadonlySet<string>,
  /** Per-operation top-level config keys, for the operations with a CLOSED key set. */
  closedConfigKeys: spec.processingOperations.closedConfigKeys as Readonly<
    Record<string, readonly string[]>
  >,
} as const;

/**
 * The top-level config keys an operation reads, and whether that set is CLOSED.
 *
 * A `false` second element means there is no basis for a verdict about a key —
 * either the operation chooses its own key names, or the type is not
 * dispatchable at all. Callers must check the flag rather than the array length.
 */
export function processingOperationConfigKeys(operationType: string): [readonly string[], boolean] {
  if (PROCESSING_OPERATIONS.openKeyTypes.has(operationType)) return [[], false];
  const keys = PROCESSING_OPERATIONS.closedConfigKeys[operationType];
  return keys === undefined ? [[], false] : [keys, true];
}

/**
 * The key set the reference's strict save parser enforces at every level of a
 * flow document, derived from its own types (see the `$comment` in the JSON).
 * `types[T]` maps each key a struct type declares to the SHAPE of its value.
 */
export const KNOWN_KEYS = spec.knownKeys as {
  readonly root: string;
  readonly types: Readonly<Record<string, Readonly<Record<string, string>>>>;
};

/**
 * The reference's `KEYHINT_ALIASES` (AIgentFlow #322): a key authors commonly
 * guess, lower-cased, mapped IN ORDER to the grammar keys it may have meant.
 * Edit distance cannot find `key` -> `name` or `params` -> `query`; this table
 * can. A target is offered only where the unknown key's parent declares it.
 * A `Map`, so a guess such as `constructor` never reads an `Object` prototype
 * member.
 */
export const KEY_ALIASES: ReadonlyMap<string, readonly string[]> = new Map(
  Object.entries(spec.keyAliases as Record<string, string[]>),
);

/**
 * The agent surfaces AIgentFlow removed (AIgentFlow v2.833.0): the `exons://`
 * and `agent://` executors, the flow-level `exons_uploads` key, and the
 * `ai://` parameters that configured its own agent loop. `executor_removed` and
 * `agentic_param_removed` are both errors, addressed to the step.
 */
const removed = spec.removedAgentSurfaces;
export const REMOVED_AGENT_SURFACES = {
  schemes: new Set<string>(removed.removedSchemes),
  paramScheme: removed.paramScheme,
  aiParams: new Set<string>(removed.aiParams),
  flowKeys: removed.flowKeys as readonly string[],
  executorRemovedCode: removed.executorRemovedCode,
  agenticParamRemovedCode: removed.agenticParamRemovedCode,
  schemeMessageFormat: removed.schemeMessageFormat,
  paramsMessageFormat: removed.paramsMessageFormat,
  flowKeyMessageFormat: removed.flowKeyMessageFormat,
  suggestion: removed.suggestion,
} as const;

/**
 * Executors a legal ruling excludes (AIgentFlow v2.967.0): `executor_excluded`,
 * an error on the step, with the replacement advice of its scheme.
 */
const excluded = spec.excludedExecutors;
export const EXCLUDED_EXECUTORS = {
  code: excluded.code,
  messageFormat: excluded.messageFormat,
  schemes: new Map<string, string>(Object.entries(excluded.schemes as Record<string, string>)),
} as const;

/**
 * A parallel branch that parks by construction (AIgentFlow v2.971.0):
 * `parallel_branch_parks`, an error addressed to the parent's member slot.
 */
const pbp = spec.parallelBranchParks;
export const PARALLEL_BRANCH_PARKS = {
  code: pbp.code as string,
  messageFormat: pbp.messageFormat as string,
  suggestion: pbp.suggestion as string,
  humanPrefix: pbp.humanPrefix as string,
  humanNonParkingModes: new Set<string>(pbp.humanNonParkingModes as string[]),
  parkingSchemes: new Set<string>(pbp.parkingSchemes as string[]),
  asyncScheme: pbp.asyncScheme as string,
  asyncParkingProviders: new Set<string>(pbp.asyncParkingProviders as string[]),
  messengerScheme: pbp.messengerScheme as string,
  messengerParkingOperations: new Set<string>(pbp.messengerParkingOperations as string[]),
} as const;

/**
 * Signals and dynamic flow modification, removed in AIgentFlow v2.834.0:
 * `signal_removed`, `flow_modification_removed` (errors, on steps) and
 * `removed_key_ignored` (a warning, for `checkpoint.pre_dfm`). The arms that
 * looked inside the orchestrator block went with it in v2.838.0.
 */
const signal = spec.removedSignalSurfaces;
export const REMOVED_SIGNAL_SURFACES = {
  signalRemovedCode: signal.signalRemovedCode,
  flowModificationRemovedCode: signal.flowModificationRemovedCode,
  removedKeyIgnoredCode: signal.removedKeyIgnoredCode,
  stepKey: signal.stepKey,
  stepKeyScheme: signal.stepKeyScheme,
  flowModificationStepKey: signal.flowModificationStepKey,
  stepSkipSchemes: new Set<string>(signal.stepSkipSchemes),
  stepKeyMessageFormat: signal.stepKeyMessageFormat,
  flowModificationStepMessageFormat: signal.flowModificationStepMessageFormat,
  ignoredKeyMessageFormat: signal.ignoredKeyMessageFormat,
  ignoredKeySuggestion: signal.ignoredKeySuggestion,
  suggestion: signal.suggestion,
} as const;

/** Campaigns, removed in AIgentFlow v2.836.0: `campaign_removed`, the block only. */
const campaign = spec.removedCampaignSurfaces;
export const REMOVED_CAMPAIGN_SURFACES = {
  code: campaign.code,
  flowKey: campaign.flowKey,
  blockMessage: campaign.blockMessage,
  suggestion: campaign.suggestion,
} as const;

/**
 * The orchestrator, removed in AIgentFlow v2.838.0: `orchestrator_removed` for
 * the block (refused whole, nothing inside it judged), the flow-level discovery
 * keys, and a step whose `next` names the removed hand-over.
 */
const orchestrator = spec.removedOrchestratorSurfaces;
export const REMOVED_ORCHESTRATOR_SURFACES = {
  code: orchestrator.code,
  blockKey: orchestrator.blockKey,
  discoveryKeys: orchestrator.discoveryKeys as readonly string[],
  nextMarker: orchestrator.nextMarker,
  blockMessage: orchestrator.blockMessage,
  flowKeyMessageFormat: orchestrator.flowKeyMessageFormat,
  nextMessageFormat: orchestrator.nextMessageFormat,
  suggestion: orchestrator.suggestion,
} as const;

/**
 * `executor_config` may expand only the environment variables of the key it is
 * written under (AIgentFlow v2.597.0, `executor_config_env_scope`). `scopes` is
 * the reference's own scope function evaluated for every key that has one; a
 * key absent from it has an EMPTY scope and refuses every reference.
 */
export const EXECUTOR_CONFIG_ENV_SCOPES = {
  referencePrefix: spec.executorConfigEnvScopes.referencePrefix,
  referenceSuffix: spec.executorConfigEnvScopes.referenceSuffix,
  fields: spec.executorConfigEnvScopes.fields as readonly string[],
  extraKey: spec.executorConfigEnvScopes.extraKey,
  scopes: spec.executorConfigEnvScopes.scopes as Readonly<Record<string, readonly string[]>>,
} as const;

/**
 * Executor parameters only the server's credential resolver may set (AIgentFlow
 * CFX-05, `server_owned_query_key`). A step's or loop sub-step's `query:` that
 * declares one is refused. `keys` is matched exactly and case-sensitively; the
 * two formats are the reference's field paths, `%s` filled in order.
 */
export const SERVER_OWNED_QUERY_KEYS = {
  keys: spec.serverOwnedQueryKeys.keys as readonly string[],
  stepFieldFormat: spec.serverOwnedQueryKeys.stepFieldFormat,
  loopStepFieldFormat: spec.serverOwnedQueryKeys.loopStepFieldFormat,
} as const;

/**
 * `flow_data_key_reserved`: top-level `data:` keys that name engine state. `exact`
 * maps a name to its reason; `prefixes` are checked in order, first match wins.
 * `messageFormat` takes the quoted key then the reason; `fieldFormat` the key.
 */
export const FLOW_DATA_RESERVED_KEYS = {
  code: spec.flowDataReservedKeys.code,
  fieldFormat: spec.flowDataReservedKeys.fieldFormat,
  messageFormat: spec.flowDataReservedKeys.messageFormat,
  suggestion: spec.flowDataReservedKeys.suggestion,
  exact: spec.flowDataReservedKeys.exact as Readonly<Record<string, string>>,
  prefixes: spec.flowDataReservedKeys.prefixes as readonly {
    readonly prefix: string;
    readonly reason: string;
  }[],
} as const;

/**
 * `reserved_step_id_flow_data`: a top-level step id that names engine state,
 * reserved exactly as FLOW_DATA_RESERVED_KEYS reserves a `data:` key (a step's
 * output is stored under its id in `.data`). `messageFormat` takes the quoted id
 * then the reason.
 */
export const RESERVED_STEP_ID_FLOW_DATA = {
  code: spec.reservedStepIdFlowData.code,
  messageFormat: spec.reservedStepIdFlowData.messageFormat,
  suggestion: spec.reservedStepIdFlowData.suggestion,
} as const;

/** One row of the reference's per-protocol credential/endpoint family table. */
export interface CredentialEndpointFamily {
  readonly protocol: string;
  readonly configKeys: readonly string[];
  readonly secretParams: readonly string[];
  readonly endpointParams: readonly string[];
  readonly defaultEndpoints: readonly string[];
  readonly configApiKeyParam: string;
  readonly configBaseUrlParam: string;
  readonly implicitServerCredential: boolean;
  readonly expandsServerEnvReferences: boolean;
  /** The family's server-variable set, evaluated from the reference's scope tables. */
  readonly serverEnv: readonly string[];
}

/**
 * The data of `credential_endpoint_unpaired` (AIgentFlow DC-FORGE-231 and
 * DC-FORGE-233): the ai:// provider rule's names and sets, the per-protocol
 * family table, the default ports, and the reference's field formats (`%s`
 * filled in order). A new family is a change to this data only.
 */
export const CREDENTIAL_ENDPOINT_PAIRING = {
  stepFieldFormat: spec.credentialEndpointPairing.stepFieldFormat,
  loopStepFieldFormat: spec.credentialEndpointPairing.loopStepFieldFormat,
  executorConfigBaseUrlFieldFormat: spec.credentialEndpointPairing.executorConfigBaseUrlFieldFormat,
  executorConfigKeyFieldFormat: spec.credentialEndpointPairing.executorConfigKeyFieldFormat,
  executorConfigExtraFieldFormat: spec.credentialEndpointPairing.executorConfigExtraFieldFormat,
  executorConfigApiKeyField: spec.credentialEndpointPairing.executorConfigApiKeyField,
  executorConfigBaseUrlField: spec.credentialEndpointPairing.executorConfigBaseUrlField,
  protocolSeparator: spec.credentialEndpointPairing.protocolSeparator,
  defaultPorts: spec.credentialEndpointPairing.defaultPorts as Readonly<Record<string, string>>,
  ai: {
    protocol: spec.credentialEndpointPairing.ai.protocol,
    genericKeyParam: spec.credentialEndpointPairing.ai.genericKeyParam,
    providerKeyParamSuffix: spec.credentialEndpointPairing.ai.providerKeyParamSuffix,
    providerBaseUrlParamSuffix: spec.credentialEndpointPairing.ai.providerBaseUrlParamSuffix,
    keylessProviders: spec.credentialEndpointPairing.ai.keylessProviders as readonly string[],
    executorConfigProviders: spec.credentialEndpointPairing.ai
      .executorConfigProviders as readonly string[],
  },
  familyKeySeparator: spec.credentialEndpointPairing.familyKeySeparator,
  families: spec.credentialEndpointPairing.families as Readonly<
    Record<string, CredentialEndpointFamily>
  >,
} as const;

/**
 * The data of `compliance_residency_unenforced` (AIgentFlow v2.821.0): the
 * EU-only residency codes, the region-lane providers, the parameter names and
 * the reference's site, field and message formats.
 */
export const COMPLIANCE_RESIDENCY = {
  code: spec.complianceResidency.code,
  euResidencyCodes: spec.complianceResidency.euResidencyCodes as readonly string[],
  regionLaneProviders: spec.complianceResidency.regionLaneProviders as readonly string[],
  aiProtocol: spec.complianceResidency.aiProtocol,
  protocolSeparator: spec.complianceResidency.protocolSeparator,
  regionParam: spec.complianceResidency.regionParam,
  enforceRegionParam: spec.complianceResidency.enforceRegionParam,
  baseUrlParamSuffix: spec.complianceResidency.baseUrlParamSuffix,
  enforceRegionTrueStrings: spec.complianceResidency.enforceRegionTrueStrings as readonly string[],
  stepFieldFormat: spec.complianceResidency.stepFieldFormat,
  loopStepFieldFormat: spec.complianceResidency.loopStepFieldFormat,
  siteStepFormat: spec.complianceResidency.siteStepFormat,
  siteLoopStepFormat: spec.complianceResidency.siteLoopStepFormat,
  messageFormat: spec.complianceResidency.messageFormat,
  suggestion: spec.complianceResidency.suggestion,
} as const;

/** One credential-shaped literal the `examples:` block refuses. */
export interface ExampleSecretPattern {
  readonly name: string;
  readonly expr: string;
  readonly flags: string;
}

/**
 * The data of the `examples:` rules: limits, closed vocabularies, the id / tag /
 * sha256 / media-type patterns, the reserved reference schemes, the
 * credential-shaped-literal set and each code's severity. Every number and
 * pattern the rules use is read from here, never typed into the module.
 */
export const EXAMPLES = {
  limits: spec.examples.limits,
  idPattern: new RegExp(spec.examples.idPattern),
  tagPattern: new RegExp(spec.examples.tagPattern),
  sha256Pattern: new RegExp(spec.examples.sha256Pattern),
  mediaTypePattern: new RegExp(spec.examples.mediaTypePattern),
  // The reference writes this pattern case-insensitively (`(?i)`); the spec
  // carries the bare expression, so the flag is applied here.
  signedUrlQueryKeyPattern: new RegExp(spec.examples.signedUrlQueryKeyPattern, 'i'),
  origins: new Set<string>(spec.examples.origins),
  sideEffects: new Set<string>(spec.examples.sideEffects),
  statuses: new Set<string>(spec.examples.statuses),
  reservedRefSchemes: new Set<string>(spec.examples.reservedRefSchemes),
  secretPatterns: (spec.examples.secretPatterns as readonly ExampleSecretPattern[]).map((p) => ({
    name: p.name,
    re: new RegExp(p.expr, p.flags),
  })),
  codes: spec.examples.codes as Readonly<Record<string, 'error' | 'warning'>>,
} as const;

/** The piped-`default` rule: code, function name, message and suggestion. */
export const TEMPLATE_DEFAULT_PIPED = {
  code: spec.templateDefaultPiped.code,
  function: spec.templateDefaultPiped.function,
  messageFormat: spec.templateDefaultPiped.messageFormat,
  suggestion: spec.templateDefaultPiped.suggestion,
};

/** The reversed-call `default` rule (warning; AIgentFlow v2.964.0). */
export const TEMPLATE_DEFAULT_REVERSED = {
  code: spec.templateDefaultReversed.code,
  function: spec.templateDefaultReversed.function,
  messageFormat: spec.templateDefaultReversed.messageFormat,
  suggestion: spec.templateDefaultReversed.suggestion,
};

/**
 * `ai_step_param_unread` (warning; AIgentFlow v2.964.0): the query keys an ai:// step's
 * operation reads, derived by the reference from its executor schema.
 */
export const AI_STEP_PARAMS = {
  code: spec.aiStepParams.code,
  scheme: spec.aiStepParams.scheme,
  openOperations: new Set<string>(spec.aiStepParams.openOperations),
  knownParams: new Set<string>(spec.aiStepParams.knownParams),
  messageLevelParams: spec.aiStepParams.messageLevelParams as Readonly<Record<string, string>>,
  readSuffixes: spec.aiStepParams.readSuffixes as readonly string[],
  enginePrefix: spec.aiStepParams.enginePrefix,
  aliases: spec.aiStepParams.aliases as Readonly<Record<string, string>>,
  operationAliases: spec.aiStepParams.operationAliases as Readonly<
    Record<string, Readonly<Record<string, string>>>
  >,
  messageFormat: spec.aiStepParams.messageFormat,
  aliasSuggestionFormat: spec.aiStepParams.aliasSuggestionFormat,
  genericSuggestion: spec.aiStepParams.genericSuggestion,
};

/**
 * `nexus_step_param_unread` (warning; AIgentFlow v2.1055.0): the query keys a
 * nexus://agent/run step reads, derived by the reference from its executor schema.
 */
export const NEXUS_STEP_PARAMS = {
  code: spec.nexusStepParams.code,
  knownParams: new Set<string>(spec.nexusStepParams.knownParams),
  gateParams: new Set<string>(spec.nexusStepParams.gateParams),
  readSuffixes: spec.nexusStepParams.readSuffixes as readonly string[],
  hints: new Map<string, string>(Object.entries(spec.nexusStepParams.hints)),
  enginePrefix: spec.nexusStepParams.enginePrefix,
  messageFormat: spec.nexusStepParams.messageFormat,
  suggestion: spec.nexusStepParams.suggestion,
};

/**
 * `mcp_step_param_unread` (warning; AIgentFlow v2.1054.0): the query keys an mcp:// step
 * reads, derived by the reference from its executor schema.
 */
export const MCP_STEP_PARAMS = {
  code: spec.mcpStepParams.code,
  scheme: spec.mcpStepParams.scheme,
  knownParams: new Set<string>(spec.mcpStepParams.knownParams),
  enginePrefix: spec.mcpStepParams.enginePrefix,
  messageFormat: spec.mcpStepParams.messageFormat,
  suggestion: spec.mcpStepParams.suggestion,
};

/**
 * `human_answer_field` (warning): the key set every human answer door commits, the
 * executor prefix and non-parking modes that make a top-level step a human answer
 * step, and the message / suggestion formats (`%q` is a Go-quoted string).
 */
export const HUMAN_ANSWER_FIELD = {
  code: spec.humanAnswerField.code,
  executorPrefix: spec.humanAnswerField.executorPrefix,
  nonParkingModes: new Set<string>(spec.humanAnswerField.nonParkingModes),
  answerKeys: new Set<string>(spec.humanAnswerField.answerKeys),
  dataMessageFormat: spec.humanAnswerField.dataMessageFormat,
  stepMessageFormat: spec.humanAnswerField.stepMessageFormat,
  suggestionFormat: spec.humanAnswerField.suggestionFormat,
  /** Messenger prompt / confirm / choice steps are answer steps too (spec 2.966.0). */
  messengerAnswer: {
    scheme: spec.humanAnswerField.messengerAnswer.scheme,
    operations: new Set<string>(spec.humanAnswerField.messengerAnswer.operations),
    answerKeys: new Set<string>(spec.humanAnswerField.messengerAnswer.answerKeys),
    suggestionFormat: spec.humanAnswerField.messengerAnswer.suggestionFormat,
  },
} as const;

/**
 * `unknown_function_operation`: the closed set of built-in `function://` operations
 * (authority + "/" + path, sorted). `messageFormat` takes the quoted step id, the
 * operation, then the comma-joined list; `suggestionFormat` takes the list.
 */
export const FUNCTION_OPERATIONS = {
  code: spec.functionOperations.code,
  scheme: spec.functionOperations.scheme,
  messageFormat: spec.functionOperations.messageFormat,
  suggestionFormat: spec.functionOperations.suggestionFormat,
  operations: new Set<string>(spec.functionOperations.operations),
  sorted: spec.functionOperations.operations as readonly string[],
} as const;

/**
 * Catalogue sub-flows and partials (AIgentFlow 2.912.0): `flow://aiv/<org>/<name>`
 * and `include://aiv/<org>/<name>`, and the `flow_version` step key.
 */
const catalog = spec.catalogFlow;
export const CATALOG_FLOW = {
  refPrefixes: catalog.refPrefixes as readonly string[],
  segmentPattern: new RegExp(catalog.segmentPattern),
  versionPattern: new RegExp(catalog.versionPattern),
  refInvalid: catalog.refInvalid,
  versionInvalid: catalog.versionInvalid,
  versionPlacement: catalog.versionPlacement,
} as const;

/**
 * Assets (AIgentFlow 2.913.0): the flow-level `assets:` block and `asset://<name>`
 * step values. The inline size and the count are save-door rules since 2.914.0.
 */
const assets = spec.assetGrammar;
export const ASSET_GRAMMAR = {
  referencePrefix: assets.referencePrefix,
  namePattern: new RegExp(assets.namePattern),
  sha256Pattern: new RegExp(assets.sha256Pattern),
  maxCount: assets.maxCount,
  maxBytes: assets.maxBytes,
  declarationInvalid: assets.declarationInvalid,
  placementOutside: assets.placementOutside,
  referenceUnknown: assets.referenceUnknown,
} as const;

/**
 * `atlas://` rules. Every message format takes the quoted step id first; the
 * operation and capability-ref messages take one more value.
 */
const atlas = spec.atlasExecutor;
export const ATLAS_EXECUTOR = {
  scheme: atlas.scheme,
  /** The canonical scheme (nexus) and its aliases (atlas): one set of rules. */
  schemes: new Set<string>([atlas.scheme, ...atlas.aliases]) as ReadonlySet<string>,
  providerAgent: atlas.providerAgent,
  providerCapability: atlas.providerCapability,
  agentResource: atlas.agentResource,
  capabilityRefPattern: new RegExp(atlas.capabilityRefPattern),
  operationUnknown: atlas.operationUnknown,
  agentMissing: atlas.agentMissing,
  agentNotLiteral: atlas.agentNotLiteral,
  capabilitiesNotLiteral: atlas.capabilitiesNotLiteral,
  promptMissing: atlas.promptMissing,
  promptBoth: atlas.promptBoth,
  capabilityRefInvalid: atlas.capabilityRefInvalid,
  modelNotLiteral: atlas.modelNotLiteral,
  skillsNotLiteral: atlas.skillsNotLiteral,
  paramRefused: {
    code: atlas.paramRefused.code,
    messageFormat: atlas.paramRefused.messageFormat,
    suggestion: atlas.paramRefused.suggestion,
    agentKeys: atlas.paramRefused.agentKeys as readonly string[],
    capabilityKeys: atlas.paramRefused.capabilityKeys as readonly string[],
  },
} as const;

/** `reserved_input_name`: an input declared in the platform's `__` namespace. */
export const RESERVED_INPUT_NAMES = {
  prefix: spec.reservedInputNames.prefix,
  code: spec.reservedInputNames.code,
  messageFormat: spec.reservedInputNames.messageFormat,
  suggestion: spec.reservedInputNames.suggestion,
  queryFieldFormat: spec.reservedInputNames.queryFieldFormat,
  schemaFieldFormat: spec.reservedInputNames.schemaFieldFormat,
} as const;

/** The `for_each.items` shape rule (`for_each_items_unresolvable`, AIgentFlow v2.841.0). */
export const FOR_EACH_ITEMS_SHAPE = {
  code: spec.forEachItemsShape.code,
  templateMarker: spec.forEachItemsShape.templateMarker,
  maxRunes: spec.forEachItemsShape.maxRunes,
  ellipsis: spec.forEachItemsShape.ellipsis,
  messageFormat: spec.forEachItemsShape.messageFormat,
  suggestion: spec.forEachItemsShape.suggestion,
} as const;

/** Codes AIgentFlow tolerates when LOADING a stored flow (`ValidateOptions.storedBytes`). */
export const STORED_BYTES_TOLERATED: ReadonlySet<string> = new Set(spec.storedBytesTolerated.codes);
