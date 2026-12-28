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
  Disclosure,
  PageIntro,
  Spinner,
  StatCard,
} from "@/components/ui";
import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  PlayIcon,
  RefreshIcon,
  ShieldCheckIcon,
  XIcon,
} from "@/components/Icons";

const PRESET_STYLES: Record<string, { dot: string; selected: string }> = {
  ok: {
    dot: "bg-ok",
    selected: "border-ok bg-ok-soft ring-1 ring-ok/30",
  },
  warn: {
    dot: "bg-warn",
    selected: "border-warn bg-warn-soft ring-1 ring-warn/30",
  },
  bad: {
    dot: "bg-bad",
    selected: "border-bad bg-bad-soft ring-1 ring-bad/30",
  },
};

export default function ValidarPage() {
  const [form, setForm] = useState<TicketFormState>(DEFAULT_FORM);
  const [activePreset, setActivePreset] = useState<string | null>("valido");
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
    setActivePreset(null);
    setResult(null);
    setError(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setForm((current) => preset.apply(current));
    setActivePreset(presetId);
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

  const validityNum = Number(form.validity_days);
  const validityOk =
    Number.isInteger(validityNum) && validityNum >= 1 && validityNum <= 10;

  return (
    <>
      <PageIntro
        eyebrow="Validación interactiva"
        title={
          <>
            Valida un boleto en{" "}
            <span className="text-andes">tres pasos</span>
          </>
        }
        description="Elige un caso, revisa los datos del boleto y pulsa Validar. La API ejecuta el circuito, genera la prueba Schnorr y devuelve la decisión. El secreto del titular nunca se muestra al verificador."
      />

      <Container className="py-8 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-5">
          <Card className="p-5 sm:p-6 lg:col-span-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void validate();
              }}
            >
              <div className="flex items-start gap-3">
                <StepNumber n={1} />
                <div>
                  <h2 className="font-display text-2xl leading-tight text-ink">
                    Elige un caso
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    Cada opción rellena el boleto con un escenario listo para
                    validar.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {PRESETS.map((preset) => {
                  const active = activePreset === preset.id;
                  const style = PRESET_STYLES[preset.tone];
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.hint}
                      onClick={() => applyPreset(preset.id)}
                      aria-pressed={active}
                      className={cx(
                        "rounded-xl border px-3.5 py-2.5 text-left transition",
                        active
                          ? style.selected
                          : "border-line bg-paper/60 hover:border-andes/40 hover:bg-card",
                      )}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-ink">
                        <span
                          className={cx("h-2 w-2 shrink-0 rounded-full", style.dot)}
                        />
                        {preset.label}
                      </span>
                      <span className="mt-1 block text-xs leading-snug text-ink-soft">
                        {preset.hint}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex items-start gap-3">
                <StepNumber n={2} />
                <div>
                  <h2 className="font-display text-2xl leading-tight text-ink">
                    Revisa los datos
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    Esto es lo que verá el verificador. El secreto queda oculto.
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 rounded-xl border border-line bg-paper/60 px-3.5 py-3 text-xs">
                <SummaryChip label="Boleto N.º" value={form.ticket_id || "—"} />
                <SummaryChip label="Atractivo" value={form.attraction_code || "—"} />
                <SummaryChip label="Día" value={form.issue_day || "—"} />
                <SummaryChip
                  label="Vigencia"
                  value={
                    form.validity_days ? `${form.validity_days} días` : "—"
                  }
                  tone={validityOk ? "default" : "bad"}
                />
                <SummaryChip label="Secreto" value="•••••• (privado)" />
              </div>

              <details className="mt-3 rounded-xl border border-line bg-card">
                <summary className="cursor-pointer list-none px-3.5 py-2.5 text-xs font-semibold text-ink-soft transition hover:text-ink [&::-webkit-details-marker]:hidden">
                  Editar datos del boleto u opciones avanzadas
                </summary>
                <div className="border-t border-line p-4">
                  <TicketFormFields
                    form={form}
                    onChange={updateForm}
                    preview={preview}
                    previewError={previewError}
                    previewLoading={previewLoading}
                    showOptions
                  />
                </div>
              </details>

              {error ? (
                <Callout tone="bad" className="mt-4" title="No se pudo validar">
                  {error}
                </Callout>
              ) : null}

              <div className="mt-6 flex items-start gap-3">
                <StepNumber n={3} />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-3">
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
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => applyPreset("valido")}
                      disabled={loading}
                    >
                      <RefreshIcon className="h-3.5 w-3.5" />
                      Restablecer demo
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-snug text-muted">
                    El circuito se evalúa primero; solo si es válido se genera
                    la prueba Schnorr.
                  </p>
                </div>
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
            <p className="px-1 text-xs leading-relaxed text-muted">
              El sello del boleto cambia con la decisión: primero muestra
              «Vista previa» y, al validar, «Acceso autorizado» o «Acceso
              denegado».
            </p>
          </aside>
        </div>

        <div ref={resultRef} className="scroll-mt-24">
          {result ? (
            <section className="mt-8 space-y-5">
              <div
                className={cx(
                  "overflow-hidden rounded-3xl border shadow-card",
                  result.accepted
                    ? "border-ok/30 bg-ok-soft/60"
                    : "border-bad/30 bg-bad-soft/60",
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
                        Decisión del verificador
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
                      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink">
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
              </div>

              <div>
                <h3 className="font-display text-2xl text-ink">
                  Del circuito a la decisión
                </h3>
                <div className="mt-3">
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
              </div>

              <div className="space-y-3">
                <Disclosure
                  title="Prueba Schnorr (u, c, z)"
                  summary={
                    result.proof
                      ? `${result.proof_size} bytes · ${result.proof_ok ? "verifica" : "no verifica"}`
                      : "No se generó porque el circuito rechazó la instancia"
                  }
                  defaultOpen
                >
                  <div className="space-y-3">
                    <ProofPanel
                      proof={result.proof}
                      title="Prueba Schnorr real (Fiat–Shamir)"
                      subtitle="Generada por el prover a partir del witness y el contexto."
                      emptyText="El circuito rechazó la instancia, por lo que no se generó una prueba. Sin circuito válido no hay transcript que verificar."
                      note={
                        result.proof
                          ? result.proof.verify_ok
                            ? "Reto y ecuación de verificación correctos: la prueba convence al verificador sin revelar el secreto."
                            : "La prueba no convence al verificador. Observa qué comprobación falla."
                          : undefined
                      }
                    />
                    {result.simulated ? (
                      <ProofPanel
                        proof={result.simulated}
                        title="Simulación HVZK (sin secreto)"
                        subtitle="Transcript generado por el simulador educativo sin usar el witness."
                        tone="simulated"
                        note="El simulador satisface la ecuación, pero no el reto Fiat–Shamir real: es evidencia de la propiedad HVZK, no una prueba válida."
                      />
                    ) : result.with_simulation ? (
                      <p className="rounded-xl border border-dashed border-line-strong bg-paper/60 px-4 py-3 text-xs leading-relaxed text-ink-soft">
                        <strong className="text-ink">
                          Simulación HVZK no generada:
                        </strong>{" "}
                        solo se ejecuta cuando el circuito es válido, para
                        comparar la prueba real con un transcript simulado.
                      </p>
                    ) : (
                      <Callout tone="info" title="Simulación HVZK desactivada">
                        Activa el interruptor «Simulador HVZK» en las opciones
                        avanzadas para comparar la prueba real con un
                        transcript generado sin secreto.
                      </Callout>
                    )}
                  </div>
                </Disclosure>

                <Disclosure
                  title="Las 13 restricciones R1CS"
                  summary={
                    result.r1cs.satisfied
                      ? `${result.r1cs.constraints} restricciones, todas se cumplen`
                      : `Fallan: ${result.r1cs.failed_rows.join(", ")}`
                  }
                >
                  <ConstraintTable r1cs={result.r1cs} />
                  <p className="mt-2 text-xs text-muted">
                    ¿Quieres ver la asignación completa señal por señal?{" "}
                    <Link
                      href="/r1cs"
                      className="font-semibold text-andes underline decoration-andes/30 underline-offset-2 hover:text-andes-dark"
                    >
                      Abre el inspector R1CS
                    </Link>
                    .
                  </p>
                </Disclosure>

                <Disclosure
                  title="Comparación de algoritmos y privacidad"
                  summary="Directo vs. R1CS · qué ve el verificador"
                >
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-line bg-paper/50 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-lg text-ink">
                          Directo vs. R1CS
                        </p>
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
                      <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                        Ambos evaluadores respondieron{" "}
                        <strong className="text-ink">
                          {result.comparison.directo.circuit_ok
                            ? "válido"
                            : "inválido"}
                        </strong>
                        . Es el experimento E1 del proyecto.
                      </p>
                    </div>

                    <div className="rounded-2xl border border-line bg-paper/50 p-4">
                      <div className="flex items-center gap-2">
                        <ShieldCheckIcon className="h-5 w-5 text-andes" />
                        <p className="font-display text-lg text-ink">
                          Qué ve el verificador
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
                          atractivo, día de emisión, vigencia, etiqueta, clave
                          pública y la prueba (u, c, z).
                        </p>
                        <p>
                          <strong className="text-ink">Privado:</strong> el
                          secreto del titular. El backend simula prover y
                          verificador y devuelve la traza R1CS para inspección;
                          la interfaz enmascara el secreto hasta pulsar el botón.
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
                        {showWitness
                          ? "Ocultar witness local"
                          : "Mostrar witness local"}
                      </button>
                      {showWitness ? (
                        <div className="mt-2 rounded-xl border border-warn/25 bg-warn-soft/60 px-3 py-2 font-mono text-xs text-ink">
                          secret = {form.secret || "—"}{" "}
                          <span className="font-sans text-[11px] text-warn">
                            (valor del formulario local)
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </Disclosure>
              </div>
            </section>
          ) : (
            <section className="mt-8">
              <div className="paper-grid rounded-3xl border border-dashed border-line-strong bg-card/70 px-5 py-7 text-center sm:px-8">
                <h2 className="font-display text-2xl text-ink">
                  El resultado aparecerá aquí
                </h2>
                <p className="mx-auto mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
                  Elige un caso y pulsa{" "}
                  <strong className="text-ink">Validar boleto</strong>. Verás el
                  veredicto, las cuatro etapas del pipeline y, si quieres, el
                  detalle técnico.
                </p>
                <div className="mx-auto mt-4 flex max-w-xl flex-wrap justify-center gap-2 text-xs text-ink-soft">
                  <span className="rounded-full border border-line bg-paper px-3 py-1">
                    Circuito · 13 restricciones
                  </span>
                  <span className="rounded-full border border-line bg-paper px-3 py-1">
                    Prueba Schnorr · 12 B
                  </span>
                  <span className="rounded-full border border-line bg-paper px-3 py-1">
                    El witness no entra en la prueba
                  </span>
                </div>
              </div>
            </section>
          )}
        </div>
      </Container>
    </>
  );
}

function StepNumber({ n }: { n: number }) {
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-andes text-xs font-bold text-white">
      {n}
    </span>
  );
}

function SummaryChip({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "bad";
}) {
  return (
    <span className="inline-flex items-baseline gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1.5">
      <span className="text-[11px] text-muted">{label}:</span>
      <span
        className={cx(
          "font-mono font-semibold",
          tone === "bad" ? "text-bad" : "text-ink",
        )}
      >
        {value}
      </span>
    </span>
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
