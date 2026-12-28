"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { BenchmarkResponse, E2SummaryRow, E4SummaryRow } from "@/lib/types";
import {
  cx,
  downloadText,
  fmtBytes,
  fmtInt,
  fmtMs,
  fmtNumber,
  fmtPercent,
  fmtUs,
  rowsToCsv,
} from "@/lib/format";
import {
  Badge,
  btnPrimary,
  btnSecondary,
  Callout,
  Card,
  Container,
  EducationalWarning,
  Eyebrow,
  PageIntro,
  SectionHeading,
  Spinner,
  StatCard,
  inputClass,
  labelClass,
} from "@/components/ui";
import { BarChart, LineChart, type LineSeries } from "@/components/Charts";
import {
  CheckIcon,
  DownloadIcon,
  PlayIcon,
  RefreshIcon,
  ShieldCheckIcon,
} from "@/components/Icons";

const ANDES = "#0d6b62";
const TERRA = "#bd5631";
const GOLD = "#c39135";

function fmtAxisMs(value: number): string {
  if (value >= 100) return value.toFixed(0);
  if (value >= 1) return value.toFixed(1);
  if (value >= 0.01) return value.toFixed(3);
  return value.toFixed(4);
}

function fmtRatePercent(value: number): string {
  return `${Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1)}%`;
}

function parseSizes(raw: string): number[] | string {
  const parts = raw
    .split(/[,\s;]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return "Indica al menos un tamaño de lote.";
  if (parts.length > 8) return "La API acepta como máximo 8 tamaños distintos.";
  const sizes: number[] = [];
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return `Tamaño inválido: «${part}». Usa enteros separados por comas.`;
    const value = Number(part);
    if (!Number.isInteger(value) || value < 1 || value > 5000) {
      return `Cada tamaño debe estar entre 1 y 5000 (recibido: ${part}).`;
    }
    if (!sizes.includes(value)) sizes.push(value);
  }
  return sizes;
}

export default function BenchmarkPage() {
  const [data, setData] = useState<BenchmarkResponse | null>(null);
  const [loadingBase, setLoadingBase] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sizesInput, setSizesInput] = useState("10, 50, 100, 500, 1000");
  const [repetitionsInput, setRepetitionsInput] = useState("3");
  const [seedInput, setSeedInput] = useState("2026");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  const loadBaseline = async () => {
    setLoadingBase(true);
    setLoadError(null);
    try {
      const response = await api<BenchmarkResponse>("/benchmark/baseline");
      setData(response);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoadingBase(false);
    }
  };

  useEffect(() => {
    let active = true;
    api<BenchmarkResponse>("/benchmark/baseline")
      .then((response) => {
        if (active) {
          setData(response);
          setLoadError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) setLoadError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoadingBase(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runBenchmark = async () => {
    const sizes = parseSizes(sizesInput);
    if (typeof sizes === "string") {
      setRunError(sizes);
      return;
    }
    if (!/^\d+$/.test(repetitionsInput.trim())) {
      setRunError("Las repeticiones deben ser un entero entre 1 y 10.");
      return;
    }
    const repetitions = Number(repetitionsInput);
    if (repetitions < 1 || repetitions > 10) {
      setRunError("Las repeticiones deben estar entre 1 y 10.");
      return;
    }
    if (!/^\d+$/.test(seedInput.trim())) {
      setRunError("La semilla debe ser un entero no negativo.");
      return;
    }
    const seed = Number(seedInput);
    if (!Number.isSafeInteger(seed) || seed > 2147483647) {
      setRunError("La semilla debe estar entre 0 y 2 147 483 647.");
      return;
    }

    setRunning(true);
    setRunError(null);
    try {
      const response = await api<BenchmarkResponse>("/benchmark/run", {
        method: "POST",
        body: JSON.stringify({ sizes, repetitions, seed }),
      });
      setData(response);
    } catch (err) {
      setRunError(errorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const summary = data?.summary ?? null;
  const e1 = summary?.e1 ?? null;
  const e2 = summary?.e2 ?? [];
  const e3 = summary?.e3 ?? null;
  const e4 = summary?.e4 ?? [];

  const algorithms = Array.from(new Set(e2.map((row) => row.algorithm)));
  const colorFor = (algorithm: string) =>
    algorithm === "directo" ? ANDES : algorithm === "r1cs" ? TERRA : GOLD;

  const timeSeries: LineSeries[] = algorithms.map((algorithm) => ({
    name: algorithm === "directo" ? "Directo · O(1)" : "R1CS · 13 restricciones",
    color: colorFor(algorithm),
    points: e2
      .filter((row) => row.algorithm === algorithm)
      .map((row) => ({ x: row.n, y: row.mean_ms })),
  }));

  const memorySeries: LineSeries[] = algorithms.map((algorithm) => ({
    name: algorithm === "directo" ? "Directo" : "R1CS",
    color: colorFor(algorithm),
    points: e2
      .filter((row) => row.algorithm === algorithm)
      .map((row) => ({ x: row.n, y: row.mean_memory_kb })),
  }));

  const isLive = data?.source === "ejecucion_web";
  const e3Bars = e3
    ? [
        { label: "Media", values: [e3.mean_ms] },
        { label: "Mediana", values: [e3.median_ms] },
        { label: "Mínimo", values: [e3.min_ms] },
        { label: "Máximo", values: [e3.max_ms] },
      ]
    : [];

  const e4Bars = e4.map((row) => ({
    label: `${row.experiment === "E4_deteccion" ? "Detección" : "Aceptación"} · ${
      row.algorithm === "r1cs" ? "R1CS" : "directo"
    }`,
    values: [row.tasa_exito * 100],
  }));

  return (
    <>
      <PageIntro
        eyebrow="Experimentos E1–E4"
        title={
          <>
            Rendimiento y correctitud,{" "}
            <span className="text-andes">medidos</span>
          </>
        }
        description="La línea base proviene de resultados/experimentos.csv (5 repeticiones por tamaño, semilla 2026). También puedes re-ejecutar los cuatro experimentos en vivo desde esta página; los tiempos variarán según la máquina y la carga."
      />

      <Container className="py-8 sm:py-10">
        <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,430px)]">
          <Card className="flex flex-col justify-between p-5">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Eyebrow>Fuente de datos activa</Eyebrow>
                  <h2 className="mt-1 font-display text-2xl leading-tight text-ink">
                    {loadingBase && !data
                      ? "Cargando línea base…"
                      : isLive
                        ? "Ejecución en vivo"
                        : "Línea base del repositorio"}
                  </h2>
                </div>
                <Badge tone={isLive ? "terra" : "andes"}>
                  {isLive ? "En vivo" : "CSV incluido"}
                </Badge>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {isLive
                  ? "Estos resultados se acaban de calcular en el backend local con los parámetros indicados. No modifican el CSV del repositorio."
                  : "Resumen agregado de resultados/experimentos.csv: E1 sobre 400 instancias, E2 con 5 repeticiones por tamaño, E3 con 200 pruebas Schnorr y E4 con 4 casos adversos más 100 boletos válidos."}
              </p>

              {data?.params ? (
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  <span className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-ink-soft">
                    n = {data.params.sizes.join(", ")}
                  </span>
                  <span className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-ink-soft">
                    repeticiones = {data.params.repetitions}
                  </span>
                  <span className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-ink-soft">
                    semilla = {data.params.seed}
                  </span>
                  {data.elapsed_ms !== undefined ? (
                    <span className="rounded-full border border-line bg-paper px-2.5 py-1 font-mono text-ink-soft">
                      cálculo = {fmtMs(data.elapsed_ms)}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {data && !data.available ? (
                <Callout tone="warn" className="mt-4" title="CSV no disponible">
                  No se encontró resultados/experimentos.csv en el backend.
                  Ejecuta el benchmark en vivo para generar resultados.
                </Callout>
              ) : null}

              {loadError ? (
                <Callout tone="bad" className="mt-4" title="No se pudo cargar la línea base">
                  {loadError}
                </Callout>
              ) : null}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                className={btnSecondary}
                onClick={() => {
                  if (!data || data.rows.length === 0) return;
                  downloadText(
                    isLive ? "experimentos_en_vivo.csv" : "experimentos.csv",
                    rowsToCsv(data.rows, data.fields),
                    "text/csv;charset=utf-8",
                  );
                }}
                disabled={!data || data.rows.length === 0}
              >
                <DownloadIcon className="h-4 w-4" />
                Descargar CSV ({data ? fmtInt(data.rows.length) : 0} filas)
              </button>
              <button
                type="button"
                className={btnSecondary}
                onClick={() => void loadBaseline()}
                disabled={loadingBase || running}
              >
                <RefreshIcon className={cx("h-4 w-4", loadingBase && "animate-spin")} />
                Volver a la línea base
              </button>
              {data?.fields?.length ? (
                <span className="self-center text-[11px] text-muted">
                  {data.fields.length} columnas · {data.rows.length} filas
                </span>
              ) : null}
            </div>
          </Card>

          <Card className="p-5">
            <Eyebrow tone="terra">Ejecutar en vivo</Eyebrow>
            <h2 className="mt-1 font-display text-2xl leading-tight text-ink">
              Repite E1–E4 con tus parámetros
            </h2>
            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void runBenchmark();
              }}
            >
              <div>
                <label className={labelClass} htmlFor="bench-sizes">
                  Tamaños de lote (n) · máx. 8, cada uno 1..5000
                </label>
                <input
                  id="bench-sizes"
                  className={inputClass}
                  type="text"
                  value={sizesInput}
                  onChange={(event) => setSizesInput(event.target.value)}
                  placeholder="10, 50, 100, 500, 1000"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} htmlFor="bench-reps">
                    Repeticiones · 1..10
                  </label>
                  <input
                    id="bench-reps"
                    className={inputClass}
                    type="number"
                    min={1}
                    max={10}
                    value={repetitionsInput}
                    onChange={(event) => setRepetitionsInput(event.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="bench-seed">
                    Semilla
                  </label>
                  <input
                    id="bench-seed"
                    className={inputClass}
                    type="number"
                    min={0}
                    value={seedInput}
                    onChange={(event) => setSeedInput(event.target.value)}
                  />
                </div>
              </div>
              {runError ? (
                <Callout tone="bad" title="Parámetros inválidos">
                  {runError}
                </Callout>
              ) : null}
              <button
                type="submit"
                className={cx(btnPrimary, "w-full")}
                disabled={running}
              >
                {running ? (
                  <>
                    <Spinner /> Ejecutando experimentos…
                  </>
                ) : (
                  <>
                    <PlayIcon className="h-4 w-4" /> Ejecutar E1–E4
                  </>
                )}
              </button>
              <p className="text-[11px] leading-relaxed text-muted">
                E1 usa siempre 400 instancias y E4 usa 4 casos adversos + 100
                válidas; los tamaños y repeticiones afectan sobre todo a E2.
                Cada repetición de E3 hace 200 pruebas prove+verify.
              </p>
            </form>
          </Card>
        </div>

        {loadError && !data ? (
          <Card className="mt-6 px-6 py-10 text-center">
            <p className="text-sm text-ink-soft">
              No se pudo obtener la línea base. Verifica que el backend esté
              activo en el puerto 8000.
            </p>
            <button
              type="button"
              className={cx(btnPrimary, "mt-4")}
              onClick={() => void loadBaseline()}
            >
              <RefreshIcon className="h-4 w-4" /> Reintentar
            </button>
          </Card>
        ) : null}

        {loadingBase && !data ? (
          <Card className="mt-6 flex items-center justify-center gap-2 px-6 py-12 text-sm text-ink-soft">
            <Spinner className="h-4 w-4" /> Cargando resultados…
          </Card>
        ) : null}

        {data && summary ? (
          <div className="mt-10 space-y-12">
            <section>
              <SectionHeading
                eyebrow="E1 · Equivalencia"
                title="Directo y R1CS responden exactamente lo mismo"
                description="Sobre 400 instancias generadas con semilla (50 % válidas, 50 % manipuladas), cada algoritmo debe coincidir con la etiqueta esperada. Es la prueba empírica de que las dos implementaciones del circuito son equivalentes."
              />
              <div className="mt-5 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                <div
                  className={cx(
                    "rounded-3xl border px-5 py-5 shadow-card sm:px-6",
                    e1 && e1.exitos === e1.total
                      ? "border-ok/30 bg-ok-soft/45"
                      : "border-bad/30 bg-bad-soft/45",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <span
                        className={cx(
                          "flex h-12 w-12 items-center justify-center rounded-2xl text-white",
                          e1 && e1.exitos === e1.total ? "bg-ok" : "bg-bad",
                        )}
                      >
                        <CheckIcon className="h-6 w-6" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">
                          Coincidencias con el resultado esperado
                        </p>
                        <p className="font-display text-4xl leading-tight text-ink">
                          {e1 ? `${fmtInt(e1.exitos)} / ${fmtInt(e1.total)}` : "—"}
                        </p>
                      </div>
                    </div>
                    <Badge tone={e1 && e1.exitos === e1.total ? "ok" : "bad"}>
                      {e1 ? fmtPercent(e1.tasa_exito) : "—"} de acierto
                    </Badge>
                  </div>
                  <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-card/80">
                    <div
                      className={cx(
                        "h-full rounded-full",
                        e1 && e1.exitos === e1.total ? "bg-ok" : "bg-bad",
                      )}
                      style={{
                        width: `${Math.round((e1?.tasa_exito ?? 0) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                    {e1?.nota ?? "coincidencias con el resultado esperado"}.
                    Cada instancia se evalúa con{" "}
                    <strong className="text-ink">validate_direct</strong> y con{" "}
                    <strong className="text-ink">validate_r1cs</strong>; ambas
                    deben devolver el mismo booleano que la etiqueta.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <StatCard
                    label="Instancias E1"
                    value={e1 ? fmtInt(e1.total) : "—"}
                    hint="400 = 200 válidas + 200 inválidas"
                  />
                  <StatCard
                    label="Tasa de éxito"
                    value={e1 ? fmtPercent(e1.tasa_exito) : "—"}
                    hint="1.0 = equivalencia total"
                    tone={e1 && e1.tasa_exito === 1 ? "ok" : "bad"}
                  />
                  <StatCard
                    label="Algoritmos"
                    value="2"
                    hint="directo y R1CS"
                    tone="andes"
                  />
                  <StatCard
                    label="Semilla por defecto"
                    value="2026"
                    hint="reproducible en el CSV"
                    tone="terra"
                  />
                </div>
              </div>
            </section>

            <section>
              <SectionHeading
                eyebrow="E2 · Tiempo y memoria"
                title="Escalamiento por tamaño de lote"
                description="Cada punto es el tiempo medio de E2_tiempo sobre lotes de boletos válidos. Directo evalúa una fórmula cerrada; R1CS construye y recorre 13 filas por boleto, por lo que es órdenes de magnitud más costoso. El eje temporal usa escala logarítmica."
              />
              {e2.length > 0 ? (
                <div className="mt-5 grid gap-4 xl:grid-cols-2">
                  <Card className="p-4 sm:p-5">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="font-display text-lg text-ink">
                          Tiempo medio vs. n
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          {isLive
                            ? `Media de ${data.params?.repetitions ?? "—"} repeticiones · ejecución en vivo`
                            : "Media de 5 repeticiones · CSV base"}
                        </p>
                      </div>
                      <Badge tone="neutral">escala log</Badge>
                    </div>
                    <LineChart
                      series={timeSeries}
                      xLabel="Tamaño del lote (n)"
                      logY
                      height={300}
                      formatY={fmtAxisMs}
                      ariaLabel="Tiempo medio en milisegundos según tamaño del lote, directo frente a R1CS"
                    />
                  </Card>
                  <Card className="p-4 sm:p-5">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="font-display text-lg text-ink">
                          Memoria pico promedio
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          Tracemalloc por lote · kB
                        </p>
                      </div>
                      <Badge tone="neutral">escala lineal</Badge>
                    </div>
                    <LineChart
                      series={memorySeries}
                      xLabel="Tamaño del lote (n)"
                      height={300}
                      formatY={(value) => value.toFixed(1)}
                      ariaLabel="Memoria pico promedio en kilobytes según tamaño del lote"
                    />
                  </Card>
                </div>
              ) : (
                <Callout tone="warn" className="mt-5">
                  No hay filas E2 para mostrar con los parámetros actuales.
                </Callout>
              )}

              {e2.length > 0 ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-220 border-collapse text-left text-xs">
                      <caption className="sr-only">
                        Resumen E2 por tamaño de lote y algoritmo
                      </caption>
                      <thead className="bg-paper-deep text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft">
                        <tr className="border-b border-line">
                          <th className="px-3 py-2.5 text-right">n</th>
                          <th className="px-3 py-2.5">Algoritmo</th>
                          <th className="px-3 py-2.5 text-right">Rep.</th>
                          <th className="px-3 py-2.5 text-right">Media</th>
                          <th className="px-3 py-2.5 text-right">Mediana</th>
                          <th className="px-3 py-2.5 text-right">Desv. est.</th>
                          <th className="px-3 py-2.5 text-right">Mín.</th>
                          <th className="px-3 py-2.5 text-right">Máx.</th>
                          <th className="px-3 py-2.5 text-right">µs / boleto</th>
                          <th className="px-3 py-2.5 text-right">Memoria media</th>
                        </tr>
                      </thead>
                      <tbody>
                        {e2.map((row) => (
                          <E2TableRow key={`${row.n}-${row.algorithm}`} row={row} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="border-t border-line bg-paper/60 px-3 py-2.5 text-[11px] leading-relaxed text-ink-soft">
                    Lectura: R1CS ronda las decenas de microsegundos por boleto
                    en la línea base, mientras que la evaluación directa se
                    mantiene por debajo del microsegundo. La memoria de R1CS es
                    aproximadamente constante porque cada instancia se procesa
                    de forma secuencial.
                  </p>
                </div>
              ) : null}
            </section>

            <section>
              <SectionHeading
                eyebrow="E3 · Prueba Schnorr"
                title="Costo de demostrar y verificar conocimiento"
                description="E3 mide prove + verify sobre 200 instancias aleatorias con la semilla indicada. El transcript son tres enteros de 32 bits: 12 bytes, independientemente del tamaño del boleto."
              />
              {e3 ? (
                <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
                  <Card className="p-4 sm:p-5">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="font-display text-lg text-ink">
                          Tiempo por prueba (ms)
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          {e3.count} ejecuciones de prove+verify
                        </p>
                      </div>
                      <Badge tone="andes">Schnorr</Badge>
                    </div>
                    <BarChart
                      groups={e3Bars}
                      series={[{ name: "Tiempo (ms)", color: ANDES }]}
                      height={300}
                      formatValue={(value) => value.toFixed(3)}
                      xLabel="Estadístico sobre las ejecuciones"
                      ariaLabel="Tiempo medio, mediana, mínimo y máximo de prove más verify Schnorr en milisegundos"
                    />
                  </Card>
                  <div className="grid content-start gap-3 sm:grid-cols-2">
                    <StatCard
                      label="Media prove + verify"
                      value={fmtMs(e3.mean_ms)}
                      hint={`${fmtUs(e3.mean_ms * 1000)} por prueba`}
                      tone="andes"
                    />
                    <StatCard
                      label="Mediana"
                      value={fmtMs(e3.median_ms)}
                      hint={`desv. est. ${fmtMs(e3.stdev_ms)}`}
                    />
                    <StatCard
                      label="Rango observado"
                      value={`${fmtNumber(e3.min_ms, 4)} – ${fmtNumber(e3.max_ms, 4)} ms`}
                      hint="mínimo y máximo"
                      tone="terra"
                    />
                    <StatCard
                      label="Tamaño de la prueba"
                      value={fmtBytes(e3.proof_bytes)}
                      hint="3 enteros uint32 = 12 B"
                      tone="ok"
                    />
                    <div className="rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card sm:col-span-2">
                      <div className="flex items-start gap-2.5">
                        <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-andes" />
                        <p className="text-xs leading-relaxed text-ink-soft">
                          <strong className="text-ink">Por qué importa:</strong>{" "}
                          el costo de Schnorr es independiente del número de
                          restricciones del circuito y la prueba no crece con
                          los datos del boleto. En un sistema real se usaría un
                          grupo de orden primo grande; aquí el tamaño pequeño
                          hace que el tiempo sea de décimas de milisegundo.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <Callout tone="warn" className="mt-5">
                  No hay datos E3 disponibles.
                </Callout>
              )}
            </section>

            <section>
              <SectionHeading
                eyebrow="E4 · Detección y aceptación"
                title="Rechazar lo manipulado, aceptar lo auténtico"
                description="E4_deteccion evalúa cuatro manipulaciones (secreto incorrecto, vigencia 11, vigencia 0 y tag alterado); E4_aceptacion evalúa la instancia demo más 99 boletos válidos generados al azar. Cada algoritmo debe acertar en todas."
              />
              {e4.length > 0 ? (
                <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
                  <Card className="p-4 sm:p-5">
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="font-display text-lg text-ink">
                          Tasa de éxito (%)
                        </p>
                        <p className="text-[11px] text-ink-soft">
                          Detección de manipulados y aceptación de válidos
                        </p>
                      </div>
                    </div>
                    <BarChart
                      groups={e4Bars}
                      series={[{ name: "Tasa de éxito", color: TERRA }]}
                      height={300}
                      formatValue={fmtRatePercent}
                      xLabel="Experimento y algoritmo"
                      ariaLabel="Tasa de éxito de E4 en detección y aceptación para directo y R1CS"
                    />
                  </Card>
                  <div className="space-y-3">
                    {e4.map((row) => (
                      <E4Row key={`${row.experiment}-${row.algorithm}`} row={row} />
                    ))}
                  </div>
                </div>
              ) : (
                <Callout tone="warn" className="mt-5">
                  No hay datos E4 disponibles.
                </Callout>
              )}
            </section>

            <div className="rounded-2xl border border-line bg-paper-deep/45 px-4 py-3.5 text-[11.5px] leading-relaxed text-ink-soft">
              <strong className="text-ink">Nota metodológica:</strong> la línea
              base se generó con Python 3.12 en el entorno del proyecto y usa
              lotes de hasta 5 000 boletos sintéticos. Los tiempos incluyen la
              generación del dataset dentro de E2 según la implementación
              original de <code className="font-mono">benchmark.py</code>; las
              cifras en vivo no son comparables entre máquinas. El CSV completo
              está disponible con el botón de descarga.
            </div>

            <EducationalWarning />
          </div>
        ) : null}
      </Container>
    </>
  );
}

function E2TableRow({ row }: { row: E2SummaryRow }) {
  return (
    <tr className="border-b border-line/65 last:border-b-0">
      <td className="px-3 py-2.5 text-right font-mono text-[11.5px] font-semibold text-ink">
        {fmtInt(row.n)}
      </td>
      <td className="px-3 py-2.5">
        <span
          className={cx(
            "inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold",
            row.algorithm === "directo"
              ? "bg-andes-soft text-andes-dark"
              : "bg-terra-soft text-terra-dark",
          )}
        >
          {row.algorithm}
        </span>
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
        {row.repetitions}
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] font-semibold text-ink">
        {fmtMs(row.mean_ms)}
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
        {fmtMs(row.median_ms)}
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
        {fmtMs(row.stdev_ms)}
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
        {fmtMs(row.min_ms)}
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
        {fmtMs(row.max_ms)}
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
        {fmtNumber(row.per_ticket_us, 3)} µs
      </td>
      <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
        {fmtNumber(row.mean_memory_kb, 3)} kB
      </td>
    </tr>
  );
}

function E4Row({ row }: { row: E4SummaryRow }) {
  const detection = row.experiment === "E4_deteccion";
  const ok = row.exitos === row.total;
  return (
    <div
      className={cx(
        "flex items-center gap-3 rounded-2xl border px-4 py-3.5",
        ok ? "border-ok/25 bg-ok-soft/35" : "border-bad/25 bg-bad-soft/45",
      )}
    >
      <span
        className={cx(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white",
          ok ? "bg-ok" : "bg-bad",
        )}
      >
        {detection ? (
          <ShieldCheckIcon className="h-4 w-4" />
        ) : (
          <CheckIcon className="h-4 w-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-ink">
          {detection ? "Detección de manipulados" : "Aceptación de boletos válidos"}{" "}
          <span className="font-mono text-xs font-semibold text-ink-soft">
            · {row.algorithm}
          </span>
        </p>
        <p className="mt-0.5 text-[11.5px] text-ink-soft">{row.nota}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-display text-xl leading-none text-ink">
          {fmtInt(row.exitos)} / {fmtInt(row.total)}
        </p>
        <p
          className={cx(
            "mt-1 text-[11px] font-bold",
            ok ? "text-ok" : "text-bad",
          )}
        >
          {fmtPercent(row.tasa_exito)}
        </p>
      </div>
    </div>
  );
}
