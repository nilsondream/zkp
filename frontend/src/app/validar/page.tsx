"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import type {
  AlgorithmComparison,
  PreviewResult,
  ValidationResult,
} from "@/lib/types";
import {
  DEFAULT_FORM,
  PRESETS,
  parseTicketForm,
  type TicketFormState,
} from "@/lib/ticket";
import { cx, fmtInt, fmtMs } from "@/lib/format";
import { TicketFormFields } from "@/components/TicketFormFields";
import { TicketVisual } from "@/components/TicketVisual";
import { PipelineSteps } from "@/components/PipelineSteps";
import { ProofPanel } from "@/components/ProofPanel";
import { ConstraintTable } from "@/components/ConstraintTable";
import {
  Badge,
  btnGhost,
  btnPrimary,
  Callout,
  Card,
  CheckDot,
  Container,
  EducationalWarning,
  Eyebrow,
  PageIntro,
  SectionHeading,
  Spinner,
  StatCard,
} from "@/components/ui";
import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  PlayIcon,
  ShieldCheckIcon,
  XIcon,
} from "@/components/Icons";

export default function ValidarPage() {
  const [form, setForm] = useState<TicketFormState>(DEFAULT_FORM);
  const [previewState, setPreview] = useState<PreviewResult | null>(null);
  const [previewErrorState, setPreviewError] = useState<string | null>(null);
  const [previewLoadingState, setPreviewLoading] = useState(false);
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWitness, setShowWitness] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => parseTicketForm(form), [form]);
  const parsedKey = parsed.key;
  const preview = parsed.ok ? previewState : null;
  const previewError = parsed.ok ? previewErrorState : parsed.error;
  const previewLoading = parsed.ok ? previewLoadingState : false;

  useEffect(() => {
    if (!parsed.ok) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setPreviewLoading(true);
      setPreviewError(null);
      api<PreviewResult>("/tickets/preview", {
        method: "POST",
        body: JSON.stringify(parsed.payload),
        signal: controller.signal,
      })
        .then((data) => {
          if (controller.signal.aborted) return;
          setPreview(data);
          setPreviewError(null);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setPreview(null);
          setPreviewError(errorMessage(err));
        })
        .finally(() => {
          if (!controller.signal.aborted) setPreviewLoading(false);
        });
    }, 280);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedKey]);

  const updateForm = (patch: Partial<TicketFormState>) => {
    setForm((current) => ({ ...current, ...patch }));
    setResult(null);
    setError(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setForm((current) => preset.apply(current));
    setResult(null);
    setError(null);
    setShowWitness(false);
  };

  const validate = async () => {
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api<ValidationResult>("/tickets/validate", {
        method: "POST",
        body: JSON.stringify(parsed.payload),
      });
      setResult(data);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 80);
    } catch (err) {
      setResult(null);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const ticketPublic = preview?.public ?? {
    ticket_id: Number(form.ticket_id) || undefined,
    attraction_code: Number(form.attraction_code) || undefined,
    issue_day: Number(form.issue_day) || undefined,
    validity_days: Number(form.validity_days) || undefined,
    public_tag:
      form.mode === "recibido" && form.public_tag !== ""
        ? Number(form.public_tag)
        : undefined,
    public_key:
      form.mode === "recibido" && form.public_key !== ""
        ? Number(form.public_key)
        : undefined,
  };

  return (
    <>
      <Container>
        <div className="grid items-start gap-6 lg:grid-cols-5">
          <Card className="p-5 sm:p-6 lg:col-span-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void validate();
              }}
            >
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <Eyebrow>1 · Entrada</Eyebrow>
                  <h2 className="mt-1 font-display text-2xl leading-tight text-ink">
                    Datos del boleto
                  </h2>
                </div>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => applyPreset("valido")}
                >
                  Restablecer demo
                </button>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                  Presets de prueba
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.hint}
                      onClick={() => applyPreset(preset.id)}
                      className={cx(
                        "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition",
                        preset.tone === "ok"
                          ? "border-ok/30 bg-ok-soft/60 text-ok hover:border-ok"
                          : preset.tone === "warn"
                            ? "border-warn/30 bg-warn-soft/70 text-warn hover:border-warn"
                            : "border-bad/25 bg-bad-soft/50 text-bad hover:border-bad",
                      )}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="my-5 h-px bg-line" />

              <TicketFormFields
                form={form}
                onChange={updateForm}
                preview={preview}
                previewError={previewError}
                previewLoading={previewLoading}
                showOptions
              />

              {error ? (
                <Callout tone="bad" className="mt-4" title="No se pudo validar">
                  {error}
                </Callout>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className={cx(btnPrimary, "px-5")}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Spinner /> Ejecutando circuito y prueba…
                    </>
                  ) : (
                    <>
                      <PlayIcon className="h-4 w-4" /> Validar boleto
                    </>
                  )}
                </button>
                <p className="text-[11.5px] leading-snug text-muted">
                  El circuito se evalúa primero; solo si es válido se genera la
                  prueba Schnorr.
                </p>
              </div>
            </form>
          </Card>

          <aside className="space-y-3 lg:sticky lg:top-8 lg:col-span-2">
            <TicketVisual
              publicData={ticketPublic}
              context={preview?.context ?? null}
              accepted={result ? result.accepted : null}
              derivedTag={preview?.derived_tag ?? form.mode === "coherente"}
              derivedKey={
                preview?.derived_public_key ??
                (form.mode === "coherente" || form.public_key.trim() === "")
              }
            />
            <div className="rounded-xl border border-line bg-card px-3.5 py-3 text-[11.5px] leading-relaxed text-ink-soft shadow-card">
              <p className="flex items-center gap-1.5 font-bold text-ink">
                <LockIcon className="h-4 w-4 text-andes" /> El sello cambia con
                la decisión
              </p>
              <p className="mt-1">
                Antes de validar verás «Vista previa». Tras ejecutar, el boleto
                muestra «Acceso autorizado» o «Acceso denegado» según el
                resultado real de la API.
              </p>
            </div>
          </aside>
        </div>

        <div ref={resultRef} className="scroll-mt-24">
          {result ? (
            <section className="mt-10 space-y-6">
              <div
                className={cx(
                  "overflow-hidden rounded-3xl border shadow-card",
                  result.accepted
                    ? "border-ok/30 bg-ok-soft/50"
                    : "border-bad/30 bg-bad-soft/55",
                )}
              >
                <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex items-start gap-4">
                    <span
                      className={cx(
                        "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm",
                        result.accepted ? "bg-ok" : "bg-bad",
                      )}
                    >
                      {result.accepted ? (
                        <CheckIcon className="h-6 w-6" />
                      ) : (
                        <XIcon className="h-6 w-6" />
                      )}
                    </span>
                    <div>
                      <p
                        className={cx(
                          "text-[11px] font-bold uppercase tracking-[0.18em]",
                          result.accepted ? "text-ok" : "text-bad",
                        )}
                      >
                        2 · Decisión del verificador
                      </p>
                      <h2
                        className={cx(
                          "mt-0.5 font-display text-3xl leading-tight sm:text-4xl",
                          result.accepted ? "text-ok" : "text-bad",
                        )}
                      >
                        {result.decision === "ACEPTAR"
                          ? "ACEPTAR boleto"
                          : "RECHAZAR boleto"}
                      </h2>
                      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink/85">
                        {result.reason}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                    <Badge tone="andes">Algoritmo {result.algorithm}</Badge>
                    <Badge tone="neutral">
                      {fmtMs(result.timings_ms.validation)}
                    </Badge>
                    <Badge tone={result.proof_size > 0 ? "ok" : "neutral"}>
                      Prueba {result.proof_size} B
                    </Badge>
                  </div>
                </div>
                <div className="border-t border-line/70 bg-card/55 px-5 py-4 text-xs text-ink-soft sm:px-6">
                  <div className="flex flex-wrap gap-x-6 gap-y-1.5">
                    <span>
                      <strong className="text-ink">Circuito:</strong>{" "}
                      {result.circuit_ok ? "válido" : "inválido"}
                      {result.r1cs.failed_rows.length > 0
                        ? ` (${result.r1cs.failed_rows.join(", ")})`
                        : ""}
                    </span>
                    <span>
                      <strong className="text-ink">Prueba Schnorr:</strong>{" "}
                      {result.proof
                        ? result.proof_ok
                          ? "verifica"
                          : "no verifica"
                        : "no generada"}
                    </span>
                    <span>
                      <strong className="text-ink">Simulación HVZK:</strong>{" "}
                      {result.simulated
                        ? result.simulated_ok
                          ? "transcript aceptado"
                          : "no aceptado"
                        : result.with_simulation
                          ? "no generada"
                          : "desactivada"}
                    </span>
                    <span>
                      <strong className="text-ink">Etiqueta:</strong>{" "}
                      {result.label}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-3">
                  <Eyebrow>3 · Pipeline ejecutado</Eyebrow>
                  <h3 className="mt-1 font-display text-2xl text-ink">
                    Del circuito a la decisión
                  </h3>
                </div>
                <PipelineSteps
                  circuitOk={result.circuit_ok}
                  proofOk={result.proof_ok}
                  simulatedOk={result.simulated_ok}
                  accepted={result.accepted}
                  proofGenerated={Boolean(result.proof)}
                  simulatedGenerated={Boolean(result.simulated)}
                  withSimulation={result.with_simulation}
                  algorithm={result.algorithm}
                  failedRows={result.r1cs.failed_rows}
                  proofSize={result.proof_size}
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
                <div className="space-y-4">
                  <ProofPanel
                    proof={result.proof}
                    title="Prueba Schnorr real (Fiat–Shamir)"
                    subtitle="Generada por el prover a partir del witness y el contexto."
                    emptyText="El circuito rechazó la instancia, por lo que el pipeline no llegó a generar una prueba. Sin circuito válido no hay transcript que verificar."
                    note={
                      result.proof
                        ? result.proof.verify_ok
                          ? "Reto y ecuación de verificación correctos: la prueba convence al verificador sin revelar el secreto."
                          : "La prueba no convence al verificador. Observa qué comprobación falla: el reto Fiat–Shamir, la ecuación g^z ≡ u·h^c o ambas."
                        : undefined
                    }
                  />
                  {result.simulated ? (
                    <ProofPanel
                      proof={result.simulated}
                      title="Simulación HVZK (sin secreto)"
                      subtitle="Transcript generado por el simulador educativo sin usar el witness."
                      tone="simulated"
                      note="Por diseño, el simulador elige u y z y programa c = H(u‖h‖contexto) − … para que la ecuación se cumpla. Como el reto no es el hash real del transcript, falla Fiat–Shamir: es evidencia de la propiedad HVZK, no una prueba válida."
                    />
                  ) : result.with_simulation ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-paper-deep/45 px-4 py-4 text-xs leading-relaxed text-ink-soft">
                      <p className="font-display text-base font-semibold text-ink">
                        Simulación HVZK no generada
                      </p>
                      <p className="mt-1">
                        El simulador solo se ejecuta cuando el circuito es
                        válido, para poder comparar la prueba real con un
                        transcript simulado bajo las mismas condiciones.
                      </p>
                    </div>
                  ) : (
                    <Callout tone="info" title="Simulación HVZK desactivada">
                      Activa el interruptor «Simulador HVZK» para generar
                      también un transcript sin secreto y comparar sus
                      comprobaciones con la prueba real.
                    </Callout>
                  )}
                </div>

                <div className="space-y-4">
                  <Card className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                          Comparación de algoritmos
                        </p>
                        <p className="mt-0.5 font-display text-lg text-ink">
                          Directo vs. R1CS
                        </p>
                      </div>
                      <Badge
                        tone={
                          result.comparison.directo.circuit_ok ===
                          result.comparison.r1cs.circuit_ok
                            ? "ok"
                            : "bad"
                        }
                      >
                        {result.comparison.directo.circuit_ok ===
                        result.comparison.r1cs.circuit_ok
                          ? "Coinciden"
                          : "Discrepan"}
                      </Badge>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <ComparisonCard
                        name="Directo"
                        detail="Fórmula cerrada O(1)"
                        comparison={result.comparison.directo}
                      />
                      <ComparisonCard
                        name="R1CS"
                        detail="13 restricciones A·B = C"
                        comparison={result.comparison.r1cs}
                      />
                    </div>
                    <p className="mt-3 text-[11.5px] leading-relaxed text-ink-soft">
                      La equivalencia entre ambos algoritmos es el experimento
                      E1 del proyecto. En esta ejecución ambos respondieron{" "}
                      <strong className="text-ink">
                        {result.comparison.directo.circuit_ok
                          ? "válido"
                          : "inválido"}
                      </strong>
                      .
                    </p>
                  </Card>

                  <Card className="p-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheckIcon className="h-5 w-5 text-andes" />
                      <p className="font-display text-lg text-ink">
                        Privacidad: qué ve el verificador
                      </p>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <StatCard
                        label="Público"
                        value={result.r1cs.signal_groups.public.length}
                        hint="señales públicas"
                      />
                      <StatCard
                        label="Privado"
                        value={result.r1cs.signal_groups.private.length}
                        hint="señal witness"
                      />
                    </div>
                    <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink-soft">
                      <p>
                        <strong className="text-ink">Público:</strong> boleto,
                        atractivo, día de emisión, vigencia, tag y clave pública.
                        También la prueba (u, c, z) de 12 bytes.
                      </p>
                      <p>
                        <strong className="text-ink">Privado:</strong> el
                        secreto del titular. En el protocolo real el verificador
                        solo comprueba que existe un witness que satisface el
                        circuito y la prueba; nunca lo recibe. En este prototipo
                        el backend simula ambos roles y devuelve además la traza
                        R1CS didáctica (filas y asignación) para inspección; la
                        interfaz enmascara la señal <code className="font-mono">secret</code>{" "}
                        hasta pulsar el botón.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowWitness((value) => !value)}
                      className={cx(btnGhost, "mt-3")}
                      aria-pressed={showWitness}
                    >
                      {showWitness ? (
                        <EyeOffIcon className="h-4 w-4" />
                      ) : (
                        <EyeIcon className="h-4 w-4" />
                      )}
                      {showWitness ? "Ocultar witness local" : "Mostrar witness local"}
                    </button>
                    {showWitness ? (
                      <div className="mt-2 rounded-xl border border-warn/25 bg-warn-soft/60 px-3 py-2 font-mono text-xs text-ink">
                        secret = {form.secret || "—"}{" "}
                        <span className="font-sans text-[11px] text-warn">
                          (valor del formulario local; la interfaz no lo lee
                          de la respuesta)
                        </span>
                      </div>
                    ) : null}
                  </Card>
                </div>
              </div>

              <div>
                <SectionHeading
                  eyebrow="4 · Sistema R1CS"
                  title={
                    <>
                      {result.r1cs.constraints} restricciones,{" "}
                      {result.r1cs.nonzeros} coeficientes no nulos,{" "}
                      {result.r1cs.signals} señales
                    </>
                  }
                  description={
                    result.r1cs.satisfied
                      ? "Cada fila muestra la evaluación (A·z)·(B·z) − (C·z) con la asignación del witness. Todas las restricciones se cumplen."
                      : `Las restricciones ${result.r1cs.failed_rows.join(", ")} no se satisfacen con el witness presentado. Las filas fallidas quedan resaltadas.`
                  }
                />
                <ConstraintTable r1cs={result.r1cs} className="mt-4" />
                <p className="mt-2 text-[11.5px] text-muted">
                  ¿Quieres inspeccionar la asignación completa señal por señal?{" "}
                  <Link
                    href="/r1cs"
                    className="font-semibold text-andes underline decoration-andes/30 underline-offset-2 hover:text-andes-dark"
                  >
                    Abre el inspector R1CS
                  </Link>
                  .
                </p>
              </div>

              <EducationalWarning />
            </section>
          ) : (
            <section className="mt-10">
              <div className="paper-grid rounded-3xl border border-dashed border-line-strong bg-card/60 px-5 py-8 sm:px-8">
                <div className="mx-auto max-w-2xl text-center">
                  <Eyebrow tone="muted">2 · Resultado</Eyebrow>
                  <h2 className="mt-2 font-display text-2xl text-ink sm:text-3xl">
                    Aún no se ha ejecutado la validación
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    Elige un preset o edita los datos y pulsa{" "}
                    <strong className="text-ink">Validar boleto</strong>. La
                    respuesta mostrará la decisión, las cuatro etapas del
                    pipeline, los transcripts Schnorr, la comparación directo
                    vs. R1CS y la tabla de restricciones.
                  </p>
                  <div className="mx-auto mt-5 grid max-w-xl gap-2 text-left text-xs text-ink-soft sm:grid-cols-3">
                    <div className="rounded-xl border border-line bg-paper px-3 py-2.5">
                      <p className="font-bold text-ink">Circuito</p>
                      <p className="mt-0.5">13 restricciones R1CS</p>
                    </div>
                    <div className="rounded-xl border border-line bg-paper px-3 py-2.5">
                      <p className="font-bold text-ink">Prueba</p>
                      <p className="mt-0.5">Schnorr Fiat–Shamir · 12 B</p>
                    </div>
                    <div className="rounded-xl border border-line bg-paper px-3 py-2.5">
                      <p className="font-bold text-ink">Privacidad</p>
                      <p className="mt-0.5">El witness no entra en la prueba</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </Container>
    </>
  );
}

function ComparisonCard({
  name,
  detail,
  comparison,
}: {
  name: string;
  detail: string;
  comparison: AlgorithmComparison;
}) {
  return (
    <div
      className={cx(
        "rounded-xl border px-3.5 py-3",
        comparison.circuit_ok
          ? "border-ok/25 bg-ok-soft/45"
          : "border-bad/25 bg-bad-soft/50",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-ink">{name}</p>
        <CheckDot ok={comparison.circuit_ok} className="h-4 w-4" />
      </div>
      <p className="mt-0.5 text-[11px] text-ink-soft">{detail}</p>
      <p className="mt-2 font-mono text-xs font-semibold text-ink">
        {fmtInt(comparison.time_ms * 1000)} µs
      </p>
      <p
        className={cx(
          "text-[11px] font-bold uppercase tracking-wide",
          comparison.circuit_ok ? "text-ok" : "text-bad",
        )}
      >
        {comparison.circuit_ok ? "Válido" : "Inválido"}
      </p>
    </div>
  );
}
