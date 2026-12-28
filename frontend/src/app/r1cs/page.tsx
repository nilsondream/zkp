"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import type { PreviewResult, R1CSInspectResult, R1CSInfo } from "@/lib/types";
import {
  DEFAULT_FORM,
  PRESETS,
  parseTicketForm,
  type TicketFormState,
} from "@/lib/ticket";
import { cx, fmtInt } from "@/lib/format";
import { TicketFormFields } from "@/components/TicketFormFields";
import { ConstraintTable } from "@/components/ConstraintTable";
import {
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
  CircuitIcon,
  EyeIcon,
  EyeOffIcon,
  HashIcon,
  LockIcon,
} from "@/components/Icons";

const ASSIGNMENT_GROUPS: Array<{
  key: "constant" | "public" | "private" | "auxiliary";
  label: string;
  hint: string;
  tone: string;
}> = [
  {
    key: "constant",
    label: "Constante",
    hint: "Señal fija igual a 1",
    tone: "bg-paper-deep text-ink-soft",
  },
  {
    key: "public",
    label: "Públicas",
    hint: "Entrada conocida por el verificador",
    tone: "bg-andes-soft text-andes-dark",
  },
  {
    key: "private",
    label: "Privada · witness",
    hint: "Solo la conoce el titular",
    tone: "bg-terra-soft text-terra-dark",
  },
  {
    key: "auxiliary",
    label: "Auxiliares",
    hint: "Productos parciales del rango",
    tone: "bg-gold-soft text-warn",
  },
];

export default function R1csPage() {
  const [form, setForm] = useState<TicketFormState>(DEFAULT_FORM);
  const [previewState, setPreview] = useState<PreviewResult | null>(null);
  const [previewErrorState, setPreviewError] = useState<string | null>(null);
  const [previewLoadingState, setPreviewLoading] = useState(false);
  const [result, setResult] = useState<R1CSInspectResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWitness, setShowWitness] = useState(false);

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

  const inspect = async () => {
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await api<R1CSInspectResult>("/r1cs/inspect", {
        method: "POST",
        body: JSON.stringify(parsed.payload),
      });
      setResult(data);
      setShowWitness(false);
    } catch (err) {
      setResult(null);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const r1cs = result?.r1cs ?? null;

  return (
    <>
      <PageIntro
        eyebrow="Inspector R1CS"
        title={
          <>
            Mira el circuito <span className="text-andes">por dentro</span>
          </>
        }
        description="El sistema R1CS tiene 13 restricciones y 17 señales. Aquí puedes construir la asignación del witness, evaluar cada fila (A·z)·(B·z) = C·z y comprobar por qué una vigencia fuera de 1..10 hace fallar exactamente a range_check."
      />

      <Container className="py-8 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <Card className="p-5 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2">
              <div>
                <Eyebrow>Entrada</Eyebrow>
                <h2 className="mt-1 font-display text-2xl leading-tight text-ink">
                  Instancia a inspeccionar
                </h2>
              </div>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  setForm(DEFAULT_FORM);
                  setResult(null);
                  setError(null);
                }}
              >
                Restablecer
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.hint}
                  onClick={() => {
                    setForm((current) => preset.apply(current));
                    setResult(null);
                    setError(null);
                    setShowWitness(false);
                  }}
                  className={cx(
                    "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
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

            <form
              className="mt-5"
              onSubmit={(event) => {
                event.preventDefault();
                void inspect();
              }}
            >
              <TicketFormFields
                form={form}
                onChange={updateForm}
                preview={preview}
                previewError={previewError}
                previewLoading={previewLoading}
                showOptions={false}
              />
              {error ? (
                <Callout tone="bad" className="mt-4" title="No se pudo inspeccionar">
                  {error}
                </Callout>
              ) : null}
              <button
                type="submit"
                className={cx(btnPrimary, "mt-5 w-full")}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Spinner /> Construyendo y evaluando…
                  </>
                ) : (
                  <>
                    <CircuitIcon className="h-4 w-4" /> Construir R1CS y evaluar
                  </>
                )}
              </button>
            </form>
          </Card>

          <div className="min-w-0 space-y-6">
            {result && r1cs ? (
              <>
                <div className="grid gap-3 sm:grid-cols-4">
                  <StatCard
                    label="Restricciones"
                    value={r1cs.constraints}
                    hint="filas A·B = C"
                    tone="andes"
                  />
                  <StatCard
                    label="No nulos"
                    value={r1cs.nonzeros}
                    hint="coeficientes en A, B y C"
                  />
                  <StatCard
                    label="Señales"
                    value={r1cs.signals}
                    hint="1 + 5 públicas + witness + 10 aux."
                  />
                  <StatCard
                    label="Estado"
                    value={r1cs.satisfied ? "Válido" : "Inválido"}
                    hint={
                      r1cs.satisfied
                        ? "13 / 13 satisfechas"
                        : `${r1cs.failed_rows.length} fila(s) fallan`
                    }
                    tone={r1cs.satisfied ? "ok" : "bad"}
                  />
                </div>

                <div
                  className={cx(
                    "rounded-2xl border px-4 py-3.5 text-sm leading-relaxed",
                    r1cs.satisfied
                      ? "border-ok/25 bg-ok-soft/45 text-ink"
                      : "border-bad/25 bg-bad-soft/45 text-ink",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <CheckDot ok={r1cs.satisfied} className="mt-0.5" />
                    <div>
                      <p className="font-bold">
                        {r1cs.satisfied
                          ? "Todas las restricciones se satisfacen"
                          : `Filas incumplidas: ${r1cs.failed_rows.join(", ")}`}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                        {r1cs.satisfied
                          ? "Existe una asignación válida del witness: el circuito acepta la instancia. La decisión final también exige que la prueba Schnorr verifique."
                          : "No existe forma de satisfacer simultáneamente todas las filas con el witness presentado; el pipeline se detiene antes de generar la prueba."}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <SectionHeading
                    eyebrow="Matriz evaluada"
                    title="Las 13 restricciones, fila por fila"
                    description="Cada fila muestra las combinaciones lineales A·z, B·z y C·z, el producto (A·z)·(B·z) y la diferencia con C·z módulo p. Una fila se satisface si la diferencia es 0."
                  />
                  <ConstraintTable r1cs={r1cs} className="mt-4" />
                </div>

                <div>
                  <SectionHeading
                    eyebrow="Asignación"
                    title="17 señales del witness"
                    description="La asignación completa permite reproducir a mano cualquier fila. El backend local construye esta traza con el witness que envías y no la persiste; la interfaz oculta la señal secret hasta que pulsas «Mostrar witness»."
                  />
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3">
                    <div className="flex items-center gap-2 text-xs text-ink-soft">
                      <LockIcon className="h-4 w-4 text-andes" />
                      Witness {showWitness ? "visible solo en tu pantalla" : "enmascarado"}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowWitness((value) => !value)}
                      aria-pressed={showWitness}
                      className={btnGhost}
                    >
                      {showWitness ? (
                        <EyeOffIcon className="h-4 w-4" />
                      ) : (
                        <EyeIcon className="h-4 w-4" />
                      )}
                      {showWitness ? "Ocultar secreto" : "Mostrar witness"}
                    </button>
                  </div>
                  <AssignmentTable r1cs={r1cs} showWitness={showWitness} />
                </div>
              </>
            ) : (
              <Card className="paper-grid px-6 py-12 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-andes-soft text-andes-dark">
                  <HashIcon className="h-6 w-6" />
                </span>
                <h2 className="mt-4 font-display text-2xl text-ink">
                  Construye el sistema R1CS de una instancia
                </h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-soft">
                  Pulsa <strong className="text-ink">Construir R1CS y evaluar</strong>{" "}
                  para ver las 13 filas, los 52 coeficientes no nulos y la
                  asignación de las 17 señales. Prueba con «Vigencia 11 días»
                  para ver fallar solo a range_check.
                </p>
                <div className="mx-auto mt-6 grid max-w-xl gap-2 text-left text-xs text-ink-soft sm:grid-cols-3">
                  <div className="rounded-xl border border-line bg-card px-3 py-2.5">
                    <p className="font-bold text-ink">Etiqueta</p>
                    <p className="mt-0.5 font-mono text-[10.5px]">ticket_tag (lineal)</p>
                  </div>
                  <div className="rounded-xl border border-line bg-card px-3 py-2.5">
                    <p className="font-bold text-ink">Rango</p>
                    <p className="mt-0.5 font-mono text-[10.5px]">
                      11 filas: init, pasos y check
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-card px-3 py-2.5">
                    <p className="font-bold text-ink">Auxiliares</p>
                    <p className="mt-0.5 font-mono text-[10.5px]">range_1 … range_10</p>
                  </div>
                </div>
                <p className="mt-6 text-xs text-muted">
                  ¿Buscas la explicación conceptual?{" "}
                  <Link
                    href="/modelo"
                    className="font-semibold text-andes underline decoration-andes/30 underline-offset-2"
                  >
                    Ver modelo y correspondencia
                  </Link>
                </p>
              </Card>
            )}

            <EducationalWarning />
          </div>
        </div>
      </Container>
    </>
  );
}

function AssignmentTable({
  r1cs,
  showWitness,
}: {
  r1cs: R1CSInfo;
  showWitness: boolean;
}) {
  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-card">
      <div className="max-h-[520px] overflow-auto">
        <table className="w-full border-collapse text-left text-xs">
          <caption className="sr-only">
            Asignación de las 17 señales del sistema R1CS
          </caption>
          <thead className="sticky top-0 z-10 bg-paper-deep text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
            <tr className="border-b border-line">
              <th className="px-3 py-2.5">Grupo</th>
              <th className="px-3 py-2.5">Señal</th>
              <th className="px-3 py-2.5">Rol en el circuito</th>
              <th className="px-3 py-2.5 text-right">Valor en el campo</th>
            </tr>
          </thead>
          <tbody>
            {ASSIGNMENT_GROUPS.flatMap((group) => {
              const names = r1cs.signal_groups[group.key];
              return names.map((name, index) => {
                const masked = group.key === "private" && !showWitness;
                const raw = r1cs.assignment[name];
                return (
                  <tr
                    key={`${group.key}-${name}`}
                    className="border-b border-line/65 last:border-b-0"
                  >
                    <td className="px-3 py-2 align-top">
                      {index === 0 ? (
                        <span
                          className={cx(
                            "inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                            group.tone,
                          )}
                        >
                          {group.label}
                        </span>
                      ) : (
                        <span className="text-[10.5px] text-muted">↳</span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11.5px] font-semibold text-ink">
                      {name}
                    </td>
                    <td className="px-3 py-2 text-[11px] text-ink-soft">
                      {index === 0 ? group.hint : "misma categoría"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[11.5px]">
                      {masked ? (
                        <span className="inline-flex items-center gap-1.5 text-muted">
                          <LockIcon className="h-3.5 w-3.5" /> ••••••
                        </span>
                      ) : (
                        <span
                          className={cx(
                            "font-semibold",
                            group.key === "private" ? "text-terra-dark" : "text-ink",
                          )}
                        >
                          {raw === undefined ? "—" : fmtInt(raw)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/70 px-3 py-2.5 text-[11px] text-ink-soft">
        <span>
          {Object.keys(r1cs.assignment).length} señales en la asignación ·{" "}
          {r1cs.constraints} restricciones · {r1cs.nonzeros} no nulos
        </span>
        <span className="font-mono">p = {fmtInt(r1cs.field)}</span>
      </div>
    </div>
  );
}
