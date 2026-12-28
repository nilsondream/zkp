export type Algorithm = "directo" | "r1cs";

export interface TicketPublic {
  ticket_id: number;
  attraction_code: number;
  issue_day: number;
  validity_days: number;
  public_tag: number;
  public_key: number;
}

export interface TicketPayload {
  secret: number;
  ticket_id: number;
  attraction_code: number;
  issue_day: number;
  validity_days: number;
  public_tag?: number | null;
  public_key?: number | null;
  algorithm: Algorithm;
  with_simulation: boolean;
}

export interface PreviewResult {
  public: TicketPublic;
  context: string;
  derived_tag: boolean;
  derived_public_key: boolean;
  validity_in_range: boolean;
}

export interface ProofData {
  commitment: number;
  challenge: number;
  response: number;
  size_bytes: number;
  g_pow_z?: number;
  u_h_pow_c?: number;
  equation_ok?: boolean;
  expected_challenge?: number;
  challenge_ok?: boolean;
  verify_ok?: boolean;
}

export interface R1CSRow {
  name: string;
  A: Record<string, number>;
  B: Record<string, number>;
  C: Record<string, number>;
  A_expr: string;
  B_expr: string;
  C_expr: string;
  A_value: number;
  B_value: number;
  C_value: number;
  lhs: number;
  rhs: number;
  difference: number;
  satisfied: boolean;
}

export interface R1CSInfo {
  constraints: number;
  nonzeros: number;
  signals: number;
  satisfied: boolean;
  rows: R1CSRow[];
  assignment: Record<string, number>;
  signal_groups: {
    constant: string[];
    public: string[];
    private: string[];
    auxiliary: string[];
  };
  field: number;
  failed_rows: string[];
}

export interface AlgorithmComparison {
  circuit_ok: boolean;
  time_ms: number;
}

export interface ValidationResult {
  algorithm: Algorithm;
  with_simulation: boolean;
  public: TicketPublic;
  context: string;
  label: string;
  circuit_ok: boolean;
  proof_ok: boolean;
  simulated_ok: boolean;
  accepted: boolean;
  decision: "ACEPTAR" | "RECHAZAR";
  proof_size: number;
  proof: ProofData | null;
  simulated: ProofData | null;
  comparison: Record<Algorithm, AlgorithmComparison>;
  r1cs: R1CSInfo;
  validity_in_range: boolean;
  timings_ms: { validation: number };
  reason: string;
  witness_hidden: boolean;
  educational_warning: string;
}

export interface R1CSInspectResult {
  public: TicketPublic;
  context: string;
  valid_direct: boolean;
  valid_r1cs: boolean;
  r1cs: R1CSInfo;
  witness_hidden: boolean;
}

export interface CaseDef {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  attacker: string;
  expected: "ACEPTAR" | "RECHAZAR";
  expected_accepted: boolean;
  tone: "ok" | "bad" | string;
  explanation: string;
}

export interface CaseResult {
  case: CaseDef;
  algorithm: Algorithm;
  with_simulation: boolean;
  public: TicketPublic;
  context: string;
  context_original: string;
  label: string;
  circuit_ok: boolean;
  proof_ok: boolean;
  simulated_ok: boolean;
  accepted: boolean;
  decision: "ACEPTAR" | "RECHAZAR";
  expected: "ACEPTAR" | "RECHAZAR";
  expected_accepted: boolean;
  passed: boolean;
  proof_size: number;
  proof: ProofData | null;
  simulated: ProofData | null;
  comparison: Record<Algorithm, AlgorithmComparison>;
  r1cs: R1CSInfo;
  failed_constraints: string[];
  reason: string;
  note: string;
  validity_in_range: boolean;
  witness_hidden: boolean;
}

export interface E2SummaryRow {
  n: number;
  algorithm: string;
  repetitions: number;
  mean_ms: number;
  median_ms: number;
  stdev_ms: number;
  min_ms: number;
  max_ms: number;
  per_ticket_us: number;
  mean_memory_kb: number;
}

export interface E3Summary {
  count: number;
  mean_ms: number;
  median_ms: number;
  stdev_ms: number;
  min_ms: number;
  max_ms: number;
  proof_bytes: number;
}

export interface E4SummaryRow {
  experiment: string;
  algorithm: string;
  exitos: number;
  total: number;
  tasa_exito: number;
  nota: string;
}

export interface BenchmarkSummary {
  e1: {
    exitos: number;
    total: number;
    tasa_exito: number;
    nota: string;
  } | null;
  e2: E2SummaryRow[];
  e3: E3Summary;
  e4: E4SummaryRow[];
}

export interface BenchmarkResponse {
  source: string;
  available: boolean;
  rows: Record<string, unknown>[];
  summary: BenchmarkSummary;
  fields: string[];
  params?: {
    sizes: number[];
    repetitions: number;
    seed: number;
  };
  elapsed_ms?: number;
}

export interface CircomArtifact {
  name: string;
  description: string;
  required: boolean;
  exists: boolean;
  size_bytes: number;
}

export interface CircomStatus {
  available: boolean;
  artifacts: CircomArtifact[];
  tools: { node: boolean; snarkjs: boolean; circom: boolean };
  proof: Record<string, unknown> | null;
  public_signals: string[];
  verification_key: {
    protocol?: string;
    curve?: string;
    nPublic?: number;
    IC_length?: number;
  } | null;
  circuit_source: string;
  circuit_lines: number;
  proof_size_bytes: number | null;
  verify_command: string;
  build_instructions: string[];
}

export interface CircomVerifyResult {
  ok: boolean;
  available: boolean;
  exit_code: number | null;
  output: string;
  elapsed_ms: number;
  command: string;
  proof_size_bytes: number | null;
}

export interface BatchSummary {
  total: number;
  accepted: number;
  rejected: number;
  expected_valid: number;
  expected_invalid: number;
  correct: number;
  correct_rate: number;
  mismatches: number;
  algorithm: string;
  with_simulation: boolean;
  compare: boolean;
  algorithms_agreement: number | null;
  algorithms_agreement_rate: number | null;
}

export interface BatchRowResult {
  index: number;
  label: string;
  expected: "ACEPTAR" | "RECHAZAR";
  accepted: boolean;
  decision: "ACEPTAR" | "RECHAZAR";
  correct: boolean;
  circuit_ok: boolean;
  proof_ok: boolean;
  proof_size: number;
  directo?: boolean;
  r1cs?: boolean;
  algorithms_agree?: boolean;
}

export interface BatchResult {
  summary: BatchSummary;
  results: BatchRowResult[];
  total: number;
}
