"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Algorithm, CaseDef, CaseResult } from "@/lib/types";
import { cx, fmtInt } from "@/lib/format";
import { Container, PageIntro, Badge, Card, Callout, StatCard, Spinner, btnSecondary, CheckDot, Eyebrow, EducationalWarning, SectionHeading } from "@/components/ui";
import { TicketVisual } from "@/components/TicketVisual";
import { PipelineSteps } from "@/components/PipelineSteps";
import { ProofPanel } from "@/components/ProofPanel";
import { ConstraintTable } from "@/components/ConstraintTable";
import { CheckIcon, RefreshIcon, ShieldCheckIcon, XIcon } from "@/components/Icons";

interface RunAllResponse {
  count: number;
  results: CaseResult[];
}

export default function CasosPage() {
  const [catalog, setCatalog] = useState<CaseDef[]>([]);
  const [results, setResults] = useState<CaseResult[]>([]);
  const [algorithm, setAlgorithm] = useState<Algorithm>("r1cs");
  const [withSimulation, setWithSimulation] = useState(true);
  const [selectedId, setSelectedId] = useState("valido");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api<{ cases: CaseDef[] }>("/cases"),
      api<RunAllResponse>(
        `/cases/run-all?algorithm=${algorithm}&with_simulation=${withSimulation}`,
        { method: "POST" },
      ),
    ])
      .then(([catalogData, runData]) => {
        if (!active) return;
        setCatalog(catalogData.cases);
        setResults(runData.results);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [algorithm, withSimulation, runId]);

  const selected = results.find((item) => item.case.id === selectedId) ?? results[0] ?? null;
  const passed = results.filter((item) => item.passed).length;
  const accepted = results.filter((item) => item.accepted).length;
  const rejected = results.length - accepted;

  return (
    <>
      <PageIntro
        eyebrow="Casos adversos"
        title={
          <>
            Cinco intentos, <span className="text-andes">un solo veredicto correcto</span>
          </>
        }
        description="Cada caso se ejecuta contra la API real: la interfaz no conoce de antemano el resultado. Se comparan la decisión obtenida con la esperada según el modelo de amenazas del proyecto y se muestra exactamente qué comprobación falla."
      />

      <Container className="py-8 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                Algoritmo
              </p>
              <div className="flex rounded-xl border border-line-strong bg-card p-1" role="group" aria-label="Algoritmo">
                {(["r1cs", "directo"] as Algorithm[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      if (value === algorithm) return;
                      setLoading(true);
                      setError(null);
                      setAlgorithm(value);
                    }}
                    aria-pressed={algorithm === value}
                    className={cx(
                      "rounded-lg px-3 py-1.5 text-xs font-bold transition",
                      algorithm === value
                        ? "bg-andes text-white"
                        : "text-ink-soft hover:text-ink",
                    )}
                  >
                    {value === "r1cs" ? "R1CS" : "Directo"}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={withSimulation}
              onClick={() => {
                setLoading(true);
                setError(null);
                setWithSimulation((value) => !value);
              }}
              className="flex items-center gap-2 rounded-xl border border-line-strong bg-card px-3 py-2.5 text-xs font-semibold text-ink-soft transition hover:border-andes/50"
            >
              <span
                className={cx(
                  "relative h-5 w-9 rounded-full transition",
                  withSimulation ? "bg-andes" : "bg-line-strong",
                )}
              >
                <span
                  className={cx(
                    "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
                    withSimulation ? "left-[18px]" : "left-0.5",
                  )}
                />
              </span>
              Simulador HVZK {withSimulation ? "activado" : "desactivado"}
            </button>
          </div>
          <button
            type="button"
            className={btnSecondary}
            onClick={() => {
              setLoading(true);
              setError(null);
              setRunId((value) => value + 1);
            }}
            disabled={loading}
          >
            <RefreshIcon className={cx("h-4 w-4", loading && "animate-spin")} />
            Volver a ejecutar
          </button>
        </div>

        {error ? (
          <Callout tone="bad" title="No se pudieron ejecutar los casos" className="mt-5">
            {error}
          </Callout>
        ) : null}

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <StatCard
            label="Casos superados"
            value={loading && results.length === 0 ? "…" : `${passed} / ${results.length || catalog.length}`}
            hint="decisión obtenida = decisión esperada"
            tone={passed === results.length && results.length > 0 ? "ok" : "default"}
          />
          <StatCard
            label="Aceptados"
            value={loading && results.length === 0 ? "…" : fmtInt(accepted)}
            hint="solo el boleto auténtico"
            tone="andes"
          />
          <StatCard
            label="Rechazados"
            value={loading && results.length === 0 ? "…" : fmtInt(rejected)}
            hint="secreto, vigencia, prueba o contexto"
            tone="terra"
          />
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-2.5">
            {(catalog.length > 0 ? catalog : []).map((caseDef) => {
              const result = results.find((item) => item.case.id === caseDef.id);
              const active = selected?.case.id === caseDef.id;
              return (
                <button
                  key={caseDef.id}
                  type="button"
                  onClick={() => setSelectedId(caseDef.id)}
                  aria-pressed={active}
                  className={cx(
                    "w-full rounded-2xl border px-4 py-3.5 text-left transition",
                    active
                      ? "border-andes bg-card shadow-card ring-1 ring-andes/25"
                      : "border-line bg-card/65 hover:border-andes/40 hover:bg-card",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cx(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-base font-bold",
                        active ? "bg-andes text-white" : "bg-paper-deep text-ink-soft",
                      )}
                    >
                      {caseDef.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-lg leading-tight text-ink">
                          {caseDef.title}
                        </p>
                        {result ? (
                          <Badge tone={result.passed ? "ok" : "bad"}>
                            {result.passed ? "Detectado" : "Falso veredicto"}
                          </Badge>
                        ) : (
                          <Badge tone="neutral">Ejecutando…</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                        {caseDef.subtitle}
                      </p>
                      {result ? (
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-soft">
                          <span>
                            Esperado:{" "}
                            <strong
                              className={
                                caseDef.expected_accepted ? "text-ok" : "text-bad"
                              }
                            >
                              {caseDef.expected}
                            </strong>
                          </span>
                          <span>
                            Obtenido:{" "}
                            <strong
                              className={result.accepted ? "text-ok" : "text-bad"}
                            >
                              {result.decision}
                            </strong>
                          </span>
                          <span className="font-mono">
                            circuito {result.circuit_ok ? "OK" : "FALLA"}
                          </span>
                        </div>
                      ) : null}
                    </div>
                    {result ? (
                      result.accepted ? (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok">
                          <CheckIcon className="h-4 w-4" />
                        </span>
                      ) : (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-bad-soft text-bad">
                          <XIcon className="h-4 w-4" />
                        </span>
                      )
                    ) : (
                      <Spinner className="mt-1 h-4 w-4 text-muted" />
                    )}
                  </div>
                </button>
              );
            })}
            {!loading && catalog.length === 0 && !error ? (
              <Card className="p-6 text-sm text-ink-soft">No hay casos disponibles.</Card>
            ) : null}
          </div>

          <aside className="space-y-3 lg:sticky lg:top-20">
            {selected ? (
              <>
                <TicketVisual
                  publicData={selected.public}
                  context={selected.context}
                  accepted={selected.accepted}
                  derivedTag={false}
                  derivedKey={false}
                  footerNote={`Caso ${selected.case.number} · ${selected.case.title}`}
                />
                <div className="rounded-2xl border border-line bg-card px-4 py-3.5 text-xs leading-relaxed text-ink-soft shadow-card">
                  <p className="font-display text-base font-semibold text-ink">
                    Modelo de amenaza
                  </p>
                  <p className="mt-1">
                    <strong className="text-ink">Atacante:</strong>{" "}
                    {selected.case.attacker}
                  </p>
                  <p className="mt-1.5">
                    <strong className="text-ink">Qué se espera:</strong>{" "}
                    {selected.case.explanation}
                  </p>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-line-strong bg-card/60 px-4 py-8 text-center text-sm text-muted">
                Ejecutando los casos…
              </div>
            )}
          </aside>
        </div>

        {selected ? (
          <section className="mt-10 space-y-6">
            <div
              className={cx(
                "rounded-3xl border px-5 py-5 shadow-card sm:px-6",
                selected.passed
                  ? "border-ok/30 bg-ok-soft/40"
                  : "border-bad/30 bg-bad-soft/45",
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span
                    className={cx(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white",
                      selected.passed ? "bg-ok" : "bg-bad",
                    )}
                  >
                    {selected.passed ? (
                      <ShieldCheckIcon className="h-5 w-5" />
                    ) : (
                      <XIcon className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <Eyebrow tone={selected.passed ? "andes" : "terra"}>
                      Caso {selected.case.number} · {selected.case.title}
                    </Eyebrow>
                    <h2
                      className={cx(
                        "mt-1 font-display text-2xl leading-tight sm:text-3xl",
                        selected.passed ? "text-ok" : "text-bad",
                      )}
                    >
                      {selected.passed
                        ? `Resultado correcto: ${selected.decision}`
                        : `Resultado inesperado: ${selected.decision}`}
                    </h2>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink/85">
                      {selected.reason}
                    </p>
                    {selected.note ? (
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                        {selected.note}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={selected.circuit_ok ? "ok" : "bad"}>
                    Circuito {selected.circuit_ok ? "válido" : "inválido"}
                  </Badge>
                  <Badge tone={selected.proof_ok ? "ok" : "bad"}>
                    Prueba {selected.proof_ok ? "verifica" : "no verifica"}
                  </Badge>
                  <Badge tone="neutral">{selected.proof_size} B</Badge>
                </div>
              </div>
            </div>

            {selected.failed_constraints.length > 0 ? (
              <Callout tone="bad" title="Restricciones incumplidas">
                {selected.failed_constraints.map((name) => (
                  <span
                    key={name}
                    className="mr-1.5 inline-block rounded-md border border-bad/25 bg-card px-1.5 py-0.5 font-mono text-[11px]"
                  >
                    {name}
                  </span>
                ))}
              </Callout>
            ) : (
              <Callout tone="ok" title="Las 13 restricciones R1CS se satisfacen">
                El circuito acepta la instancia. Por eso el pipeline llega a la
                etapa de prueba Schnorr; si el veredicto es rechazar, el fallo
                está en la verificación de la prueba.
              </Callout>
            )}

            {selected.case.id === "contexto_alterado" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-line bg-card px-4 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    Contexto original (con el que se generó la prueba)
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-ink">
                    {selected.context_original}
                  </p>
                </div>
                <div className="rounded-2xl border border-bad/25 bg-bad-soft/40 px-4 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-bad">
                    Contexto alterado (con el que se verifica)
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-ink">
                    {selected.context}
                  </p>
                </div>
              </div>
            ) : null}

            <div>
              <Eyebrow>Pipeline del caso seleccionado</Eyebrow>
              <div className="mt-3">
                <PipelineSteps
                  circuitOk={selected.circuit_ok}
                  proofOk={selected.proof_ok}
                  simulatedOk={selected.simulated_ok}
                  accepted={selected.accepted}
                  proofGenerated={Boolean(selected.proof)}
                  simulatedGenerated={Boolean(selected.simulated)}
                  withSimulation={selected.with_simulation}
                  algorithm={selected.algorithm}
                  failedRows={selected.failed_constraints}
                  proofSize={selected.proof_size}
                />
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
              <div className="space-y-4">
                <ProofPanel
                  proof={selected.proof}
                  title={
                    selected.case.id === "prueba_alterada"
                      ? "Prueba alterada en tránsito (z + 1)"
                      : selected.case.id === "contexto_alterado"
                        ? "Prueba válida verificada con otro contexto"
                        : "Prueba Schnorr del caso"
                  }
                  subtitle={
                    selected.case.id === "prueba_alterada"
                      ? "La prueba se generó bien y luego se cambió la respuesta z."
                      : selected.case.id === "contexto_alterado"
                        ? "La misma prueba del caso válido se contrasta con un contexto distinto."
                        : "Transcript Fiat–Shamir asociado a la instancia del caso."
                  }
                  emptyText="El circuito rechazó la instancia, así que el pipeline se detuvo antes de generar una prueba Schnorr."
                  tone={selected.proof_ok ? "real" : "tampered"}
                />
                {selected.simulated ? (
                  <ProofPanel
                    proof={selected.simulated}
                    title="Simulación HVZK"
                    subtitle="Transcript sin secreto; falla Fiat–Shamir por diseño."
                    tone="simulated"
                  />
                ) : null}
              </div>
              <div className="space-y-4">
                <Card className="p-4">
                  <p className="font-display text-lg text-ink">
                    Comparación directo vs. R1CS
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(["directo", "r1cs"] as Algorithm[]).map((name) => {
                      const comp = selected.comparison[name];
                      return (
                        <div
                          key={name}
                          className={cx(
                            "rounded-xl border px-3 py-2.5",
                            comp.circuit_ok
                              ? "border-ok/25 bg-ok-soft/40"
                              : "border-bad/25 bg-bad-soft/45",
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-bold uppercase tracking-wide text-ink">
                              {name}
                            </p>
                            <CheckDot ok={comp.circuit_ok} className="h-4 w-4" />
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-ink-soft">
                            {comp.circuit_ok ? "válido" : "inválido"} ·{" "}
                            {fmtInt(comp.time_ms * 1000)} µs
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-[11.5px] leading-relaxed text-ink-soft">
                    Ambos evaluadores coinciden en los cinco casos. La prueba
                    Schnorr es independiente del algoritmo usado para validar el
                    circuito.
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="font-display text-lg text-ink">
                    Trazabilidad del caso
                  </p>
                  <dl className="mt-2 space-y-1.5 text-xs text-ink-soft">
                    <div className="flex justify-between gap-3">
                      <dt>Etiqueta</dt>
                      <dd className="font-mono text-ink">{selected.label}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Algoritmo</dt>
                      <dd className="font-mono text-ink">{selected.algorithm}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Vigencia en rango</dt>
                      <dd className="font-mono text-ink">
                        {selected.validity_in_range ? "sí" : "no"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Witness en la interfaz</dt>
                      <dd className="font-mono text-ink">
                        {selected.witness_hidden ? "enmascarado" : "visible"}
                      </dd>
                    </div>
                  </dl>
                </Card>
              </div>
            </div>

            <div>
              <SectionHeading
                eyebrow="R1CS del caso"
                title="Las 13 restricciones, evaluadas con el witness del caso"
                description={
                  selected.failed_constraints.length > 0
                    ? "Las filas resaltadas son las únicas que no se satisfacen. Observa que el resto del sistema sí puede cumplirse."
                    : "Todas las filas se satisfacen: el circuito acepta esta instancia aunque la prueba Schnorr luego falle."
                }
              />
              <ConstraintTable r1cs={selected.r1cs} className="mt-4" />
            </div>

            <EducationalWarning />
          </section>
        ) : null}
      </Container>
    </>
  );
}
