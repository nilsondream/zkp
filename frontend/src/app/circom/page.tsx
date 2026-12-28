"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, errorMessage } from "@/lib/api";
import type { CircomStatus, CircomVerifyResult } from "@/lib/types";
import { cx, fmtBytes, fmtInt, fmtMs } from "@/lib/format";
import {
  Badge,
  btnPrimary,
  btnSecondary,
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
  CodeIcon,
  PlayIcon,
  RefreshIcon,
  ShieldCheckIcon,
  TerminalIcon,
  XIcon,
} from "@/components/Icons";

export default function CircomPage() {
  const [status, setStatus] = useState<CircomStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<CircomVerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const loadStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api<CircomStatus>("/circom/status");
      setStatus(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api<CircomStatus>("/circom/status")
      .then((data) => {
        if (active) {
          setStatus(data);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const verify = async () => {
    setVerifying(true);
    setVerifyError(null);
    try {
      const data = await api<CircomVerifyResult>("/circom/verify", {
        method: "POST",
      });
      setVerifyResult(data);
    } catch (err) {
      setVerifyResult(null);
      setVerifyError(errorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  const tools = status?.tools;
  const artifacts = status?.artifacts ?? [];
  const required = artifacts.filter((artifact) => artifact.required);
  const availableRequired = required.filter((artifact) => artifact.exists).length;
  const canVerify = Boolean(
    status?.available && status.tools.snarkjs && !verifying,
  );

  return (
    <>
      <PageIntro
        eyebrow="Circom + Groth16"
        title={
          <>
            La misma regla, también como{" "}
            <span className="text-andes">zk-SNARK</span>
          </>
        }
        description="El circuito ticket.circom replica la etiqueta lineal y la restricción de rango de 1..10 días sobre BN254. Los artefactos se compilaron con Circom y se probaron con Groth16 mediante snarkjs; aquí puedes inspeccionarlos y lanzar la verificación real desde el backend."
      >
        <div className="flex flex-wrap gap-2 pt-2">
          <Link href="/modelo" className={btnSecondary}>
            Ver correspondencia con el modelo
          </Link>
          <Link href="/benchmark" className={btnSecondary}>
            Ir a experimentos
          </Link>
        </div>
      </PageIntro>

      <Container className="py-8 sm:py-10">
        {error ? (
          <Callout tone="bad" title="No se pudo consultar el estado de Circom">
            {error}
            <div className="mt-2">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => void loadStatus()}
              >
                <RefreshIcon className="h-4 w-4" /> Reintentar
              </button>
            </div>
          </Callout>
        ) : null}

        {loading && !status ? (
          <Card className="flex items-center justify-center gap-2 px-6 py-14 text-sm text-ink-soft">
            <Spinner className="h-4 w-4" /> Leyendo artefactos de Circom…
          </Card>
        ) : null}

        {status ? (
          <>
            <div className="grid items-stretch gap-4 lg:grid-cols-[0.95fr_1.05fr]">
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Eyebrow>Circuito compilado</Eyebrow>
                    <h2 className="mt-1 font-display text-2xl leading-tight text-ink">
                      Estado de los artefactos
                    </h2>
                  </div>
                  <Badge tone={status.available ? "ok" : "warn"}>
                    {status.available
                      ? "Listo para verificar"
                      : "Artefactos incompletos"}
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-line bg-paper/70 px-3 py-2.5 text-center">
                    <p className="font-display text-3xl leading-none text-andes-dark">
                      {availableRequired}
                      <span className="text-lg text-muted">
                        /{required.length}
                      </span>
                    </p>
                    <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      requeridos presentes
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-paper/70 px-3 py-2.5 text-center">
                    <p className="font-display text-3xl leading-none text-ink">
                      {artifacts.length}
                    </p>
                    <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      artefactos listados
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-paper/70 px-3 py-2.5 text-center">
                    <p className="font-display text-3xl leading-none text-terra-dark">
                      {status.circuit_lines}
                    </p>
                    <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-wide text-muted">
                      líneas de ticket.circom
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                    Herramientas detectadas en el servidor
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {[
                      ["node", "Node.js", tools?.node],
                      ["snarkjs", "snarkjs", tools?.snarkjs],
                      ["circom", "compilador circom", tools?.circom],
                    ].map(([id, label, ok]) => (
                      <div
                        key={String(id)}
                        className="flex items-center gap-2 rounded-xl border border-line bg-paper/60 px-3 py-2"
                      >
                        <CheckDot ok={Boolean(ok)} className="h-4 w-4" />
                        <div>
                          <p className="font-mono text-[11px] font-semibold text-ink">
                            {label}
                          </p>
                          <p className="text-[10px] text-muted">
                            {ok ? "disponible" : "no encontrado en PATH"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-ink-soft">
                  Los artefactos viven en{" "}
                  <code className="font-mono">backend/circom/build/</code>. La
                  compilación es reproducible con{" "}
                  <code className="font-mono">build.ps1</code> (Windows) o{" "}
                  <code className="font-mono">build.sh</code> (Linux/macOS) y
                  no requiere servicios externos.
                </p>
              </Card>

              <Card className="flex flex-col p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Eyebrow tone="terra">Verificación Groth16</Eyebrow>
                    <h2 className="mt-1 font-display text-2xl leading-tight text-ink">
                      Ejecutar snarkjs en el servidor
                    </h2>
                  </div>
                  <Badge tone="neutral">subprocess</Badge>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  La API ejecuta el comando real de verificación sobre{" "}
                  <code className="font-mono">verification_key.json</code>,{" "}
                  <code className="font-mono">public.json</code> y{" "}
                  <code className="font-mono">proof.json</code> con un tiempo
                  máximo de 60 segundos, y devuelve código de salida y salida
                  limpia de colores ANSI.
                </p>
                <div className="mt-3 rounded-xl border border-line bg-[#141c26] px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
                  <span className="text-[#7fd1c8]">$</span> {status.verify_command}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={() => void verify()}
                    disabled={!canVerify}
                  >
                    {verifying ? (
                      <>
                        <Spinner /> Verificando…
                      </>
                    ) : (
                      <>
                        <PlayIcon className="h-4 w-4" /> Verificar con snarkjs
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className={btnSecondary}
                    onClick={() => {
                      setVerifyResult(null);
                      setVerifyError(null);
                      void loadStatus();
                    }}
                    disabled={loading || verifying}
                  >
                    <RefreshIcon className={cx("h-4 w-4", loading && "animate-spin")} />
                    Recargar estado
                  </button>
                  {!status.tools.snarkjs ? (
                    <span className="text-[11px] font-semibold text-warn">
                      snarkjs no está disponible en este entorno.
                    </span>
                  ) : !status.available ? (
                    <span className="text-[11px] font-semibold text-warn">
                      Faltan artefactos requeridos.
                    </span>
                  ) : null}
                </div>

                {verifyError ? (
                  <Callout tone="bad" className="mt-4" title="Error al invocar la API">
                    {verifyError}
                  </Callout>
                ) : null}

                {verifyResult ? (
                  <div
                    className={cx(
                      "mt-4 rounded-2xl border px-4 py-3.5",
                      verifyResult.ok
                        ? "border-ok/30 bg-ok-soft/45"
                        : "border-bad/30 bg-bad-soft/45",
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={cx(
                            "flex h-8 w-8 items-center justify-center rounded-full text-white",
                            verifyResult.ok ? "bg-ok" : "bg-bad",
                          )}
                        >
                          {verifyResult.ok ? (
                            <CheckIcon className="h-4 w-4" />
                          ) : (
                            <XIcon className="h-4 w-4" />
                          )}
                        </span>
                        <div>
                          <p
                            className={cx(
                              "font-display text-lg leading-tight",
                              verifyResult.ok ? "text-ok" : "text-bad",
                            )}
                          >
                            {verifyResult.ok
                              ? "Prueba Groth16 válida"
                              : "La verificación no fue satisfactoria"}
                          </p>
                          <p className="text-[11px] text-ink-soft">
                            salida del proceso · {fmtMs(verifyResult.elapsed_ms)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={verifyResult.exit_code === 0 ? "ok" : "bad"}>
                          exit {verifyResult.exit_code ?? "—"}
                        </Badge>
                        {verifyResult.proof_size_bytes !== null ? (
                          <Badge tone="neutral">
                            proof {fmtBytes(verifyResult.proof_size_bytes)}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                    <pre className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-[#141c26] px-3 py-2.5 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
{verifyResult.output || "(sin salida)"}
                    </pre>
                    <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
                      Comando ejecutado:{" "}
                      <code className="font-mono">{verifyResult.command}</code>
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-paper/55 px-4 py-4 text-xs leading-relaxed text-ink-soft">
                    Aún no se ha lanzado la verificación en esta sesión. El
                    resultado mostrará la salida de <code className="font-mono">snarkjs groth16 verify</code>{" "}
                    y si la prueba coincide con las señales públicas del
                    ejemplo.
                  </div>
                )}

                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                  <StatCard
                    label="Prueba Groth16"
                    value={
                      status.proof_size_bytes !== null
                        ? fmtBytes(status.proof_size_bytes)
                        : "—"
                    }
                    hint="archivo proof.json"
                    tone="terra"
                  />
                  <StatCard
                    label="Prueba Schnorr"
                    value="12 B"
                    hint="tres enteros uint32"
                    tone="andes"
                  />
                  <StatCard
                    label="Señales públicas"
                    value={status.public_signals.length}
                    hint="ticket, atractivo, día, vigencia, tag"
                  />
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-ink-soft">
                  Groth16 produce una prueba constante pero mucho más grande
                  que el transcript Schnorr educativo; además requiere una
                  ceremonia de confianza para generar la clave de prueba.
                </p>
              </Card>
            </div>

            <section className="mt-10">
              <SectionHeading
                eyebrow="Artefactos"
                title="Qué genera la cadena Circom → snarkjs"
                description="Cada archivo tiene un rol en el flujo: el circuito se compila a R1CS y WASM, se genera el witness, se crea la clave de prueba y finalmente se produce y verifica la prueba Groth16."
              />
              <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                    <caption className="sr-only">
                      Artefactos Circom y Groth16 presentes en el backend
                    </caption>
                    <thead className="bg-paper-deep text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                      <tr className="border-b border-line">
                        <th className="px-4 py-2.5">Archivo</th>
                        <th className="px-4 py-2.5">Descripción</th>
                        <th className="px-4 py-2.5 text-center">Requerido</th>
                        <th className="px-4 py-2.5 text-center">Estado</th>
                        <th className="px-4 py-2.5 text-right">Tamaño</th>
                      </tr>
                    </thead>
                    <tbody>
                      {artifacts.map((artifact) => (
                        <tr
                          key={artifact.name}
                          className="border-b border-line/65 last:border-b-0"
                        >
                          <td className="px-4 py-2.5 font-mono text-[11.5px] font-semibold text-ink">
                            {artifact.name}
                          </td>
                          <td className="px-4 py-2.5 text-ink-soft">
                            {artifact.description}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {artifact.required ? (
                              <Badge tone="andes">Sí</Badge>
                            ) : (
                              <Badge tone="neutral">Opcional</Badge>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <span className="inline-flex items-center gap-1.5">
                              <CheckDot ok={artifact.exists} className="h-4 w-4" />
                              <span
                                className={cx(
                                  "text-[11px] font-bold",
                                  artifact.exists ? "text-ok" : "text-warn",
                                )}
                              >
                                {artifact.exists ? "Presente" : "Ausente"}
                              </span>
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-[11px] text-ink-soft">
                            {artifact.exists ? fmtBytes(artifact.size_bytes) : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section className="mt-10 grid gap-4 lg:grid-cols-2">
              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line bg-paper/65 px-4 py-3">
                  <CodeIcon className="h-4 w-4 text-andes" />
                  <p className="font-display text-lg text-ink">
                    ticket.circom
                  </p>
                  <Badge tone="neutral" className="ml-auto">
                    {status.circuit_lines} líneas
                  </Badge>
                </div>
                <pre className="max-h-[430px] overflow-auto bg-[#141c26] px-4 py-4 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
{status.circuit_source}
                </pre>
              </Card>

              <div className="space-y-4">
                <Card className="overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-line bg-paper/65 px-4 py-3">
                    <ShieldCheckIcon className="h-4 w-4 text-andes" />
                    <p className="font-display text-lg text-ink">
                      Clave de verificación y señales públicas
                    </p>
                  </div>
                  <div className="space-y-3 px-4 py-4">
                    {status.verification_key ? (
                      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                        <div className="rounded-xl border border-line bg-paper/60 px-3 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                            Protocolo
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] font-semibold text-ink">
                            {String(status.verification_key.protocol ?? "—")}
                          </p>
                        </div>
                        <div className="rounded-xl border border-line bg-paper/60 px-3 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                            Curva
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] font-semibold text-ink">
                            {String(status.verification_key.curve ?? "—")}
                          </p>
                        </div>
                        <div className="rounded-xl border border-line bg-paper/60 px-3 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                            nPublic
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] font-semibold text-ink">
                            {String(status.verification_key.nPublic ?? "—")}
                          </p>
                        </div>
                        <div className="rounded-xl border border-line bg-paper/60 px-3 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                            Puntos IC
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] font-semibold text-ink">
                            {String(status.verification_key.IC_length ?? "—")}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-ink-soft">
                        verification_key.json aún no está disponible.
                      </p>
                    )}

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                        public.json · orden de las {status.public_signals.length} señales públicas
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {["ticketId", "attractionCode", "issueDay", "validityDays", "publicTag"].map(
                          (name, index) => (
                            <span
                              key={name}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2 py-1 font-mono text-[11px] text-ink"
                            >
                              <span className="text-[9.5px] font-bold text-muted">
                                {index}
                              </span>
                              {name}
                              <span className="text-muted">=</span>
                              <span className="font-semibold text-andes-dark">
                                {status.public_signals[index] ?? "—"}
                              </span>
                            </span>
                          ),
                        )}
                      </div>
                    </div>
                  </div>
                </Card>

                <Card className="overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-line bg-paper/65 px-4 py-3">
                    <TerminalIcon className="h-4 w-4 text-terra" />
                    <p className="font-display text-lg text-ink">
                      proof.json
                    </p>
                    {status.proof_size_bytes !== null ? (
                      <Badge tone="terra" className="ml-auto">
                        {fmtInt(status.proof_size_bytes)} bytes
                      </Badge>
                    ) : null}
                  </div>
                  <pre className="max-h-[280px] overflow-auto bg-[#141c26] px-4 py-4 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
{status.proof
  ? JSON.stringify(status.proof, null, 2)
  : "// proof.json no disponible"}
                  </pre>
                </Card>

                <Card className="p-4">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                    Reconstruir los artefactos
                  </p>
                  <div className="mt-2 rounded-xl border border-line bg-[#141c26] px-3.5 py-3 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
                    {status.build_instructions.map((line) => (
                      <p key={line}>
                        <span className="text-[#7fd1c8]">$</span> {line}
                      </p>
                    ))}
                  </div>
                </Card>
              </div>
            </section>

            <Callout tone="info" className="mt-8" title="Qué demuestra y qué no demuestra esta integración">
              <p>
                <strong className="text-ink">Sí:</strong> el mismo predicado
                (etiqueta lineal + vigencia 1..10) puede expresarse en Circom
                y demostrarse con un zk-SNARK real verificado por snarkjs. La
                prueba Groth16 no revela el secreto.
              </p>
              <p className="mt-1">
                <strong className="text-ink">No:</strong> la ceremonia de
                claves es local y de un solo participante; no hay verificador
                desplegado en cadena ni pruebas de producción. La prueba
                Groth16 de este ejemplo no está ligada al protocolo Schnorr ni
                al contexto del boleto: son dos demostraciones paralelas del
                mismo circuito.
              </p>
            </Callout>

            <EducationalWarning className="mt-4" />
          </>
        ) : null}
      </Container>
    </>
  );
}
