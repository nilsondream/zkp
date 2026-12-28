"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Algorithm, BatchResult, BatchRowResult } from "@/lib/types";
import { cx, downloadText, fmtInt, fmtPercent } from "@/lib/format";
import {
  Badge,
  btnGhost,
  btnPrimary,
  btnSecondary,
  Callout,
  Card,
  CheckDot,
  Container,
  EducationalWarning,
  Eyebrow,
  PageIntro,
  Spinner,
  StatCard,
  inputClass,
  labelClass,
} from "@/components/ui";
import {
  CheckIcon,
  DownloadIcon,
  PlayIcon,
  TerminalIcon,
  XIcon,
} from "@/components/Icons";

interface BatchExample {
  field: number;
  count: number;
  instances: Record<string, unknown>[];
}

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_INSTANCES = 2000;

export default function LotePage() {
  const [n, setN] = useState("20");
  const [seed, setSeed] = useState("42");
  const [invalidRatio, setInvalidRatio] = useState("0.35");
  const [example, setExample] = useState<BatchExample | null>(null);
  const [exampleLoading, setExampleLoading] = useState(false);
  const [exampleError, setExampleError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [algorithm, setAlgorithm] = useState<Algorithm>("r1cs");
  const [compare, setCompare] = useState(true);
  const [withSimulation, setWithSimulation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchResult | null>(null);
  const [onlyProblems, setOnlyProblems] = useState(false);

  const fetchExample = async (): Promise<BatchExample | null> => {
    setExampleLoading(true);
    setExampleError(null);
    try {
      const params = new URLSearchParams({
        n: String(Math.max(1, Math.min(200, Number(n) || 20))),
        seed: String(Math.max(0, Number(seed) || 0)),
        invalid_ratio: String(Math.max(0, Math.min(1, Number(invalidRatio) || 0))),
      });
      const data = await api<BatchExample>(`/batch/example?${params.toString()}`);
      setExample(data);
      return data;
    } catch (err) {
      setExampleError(errorMessage(err));
      return null;
    } finally {
      setExampleLoading(false);
    }
  };

  const downloadExample = async () => {
    const data = example ?? (await fetchExample());
    if (!data) return;
    downloadText(
      `lote_ejemplo_n${data.count}.json`,
      JSON.stringify(data, null, 2),
      "application/json",
    );
  };

  const validateBlob = async (source: Blob, name: string) => {
    if (source.size > MAX_BYTES) {
      setError("El archivo supera el límite de 5 MB.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", source, name);
      body.append("algorithm", algorithm);
      body.append("with_simulation", String(withSimulation));
      body.append("compare", String(compare));
      const data = await api<BatchResult>("/batch/validate", {
        method: "POST",
        body,
      });
      setResult(data);
      setOnlyProblems(false);
    } catch (err) {
      setResult(null);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const validateExampleDirectly = async () => {
    const data = example ?? (await fetchExample());
    if (!data) return;
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    setFile(null);
    await validateBlob(blob, `lote_ejemplo_n${data.count}.json`);
  };

  const onFileChange = (selected: File | null) => {
    setFile(selected);
    setResult(null);
    setError(null);
    if (selected && selected.size > MAX_BYTES) {
      setError("El archivo supera el límite de 5 MB permitido por la API.");
    }
  };

  const summary = result?.summary ?? null;
  const rows = result?.results ?? [];
  const problemRows = rows.filter(
    (row) => !row.correct || row.algorithms_agree === false,
  );
  const visibleRows = onlyProblems ? problemRows : rows;

  return (
    <>
      <PageIntro
        eyebrow="Validación por lote"
        title={
          <>
            Cientos de boletos, <span className="text-andes">un solo archivo</span>
          </>
        }
        description="Sube un JSON con instancias etiquetadas como válidas o inválidas y la API ejecuta el pipeline completo sobre cada una. Es el mismo formato que usan los experimentos E1–E4; el límite es de 5 MB y 2 000 instancias por solicitud."
      />

      <Container className="py-8 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)]">
          <div className="space-y-4">
            <Card className="p-5">
              <Eyebrow>1 · Archivo de entrada</Eyebrow>
              <h2 className="mt-1 font-display text-2xl text-ink">
                Sube tu lote JSON
              </h2>
              <label
                htmlFor="batch-file"
                className={cx(
                  "mt-4 flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition",
                  file
                    ? "border-andes bg-andes-soft/35"
                    : "border-line-strong bg-paper/60 hover:border-andes/60 hover:bg-andes-soft/20",
                )}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-card text-andes-dark shadow-card">
                  <TerminalIcon className="h-5 w-5" />
                </span>
                <span className="mt-3 text-sm font-bold text-ink">
                  {file ? file.name : "Haz clic para elegir un archivo .json"}
                </span>
                <span className="mt-1 text-[11.5px] text-ink-soft">
                  {file
                    ? `${fmtInt(file.size)} bytes · ${file.type || "application/json"}`
                    : "También puedes generar y descargar el ejemplo de la derecha"}
                </span>
                <input
                  id="batch-file"
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
                />
              </label>

              <div className="mt-4 space-y-3">
                <div>
                  <p className={labelClass}>Algoritmo</p>
                  <div className="flex rounded-xl border border-line-strong bg-paper p-1" role="group" aria-label="Algoritmo del lote">
                    {(["r1cs", "directo"] as Algorithm[]).map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={algorithm === value}
                        onClick={() => setAlgorithm(value)}
                        className={cx(
                          "flex-1 rounded-lg px-3 py-2 text-xs font-bold transition",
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

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-paper/60 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={compare}
                    onChange={(event) => setCompare(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0d6b62]"
                  />
                  <span>
                    <span className="block text-xs font-bold text-ink">
                      Comparar directo vs. R1CS en cada instancia
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-ink-soft">
                      Añade `algorithms_agree` por fila. Recomendado para
                      verificar equivalencia.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-paper/60 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={withSimulation}
                    onChange={(event) => setWithSimulation(event.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0d6b62]"
                  />
                  <span>
                    <span className="block text-xs font-bold text-ink">
                      Incluir simulador HVZK
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-ink-soft">
                      Desactivado por defecto: no cambia la decisión y añade
                      costo por instancia.
                    </span>
                  </span>
                </label>
              </div>

              {error ? (
                <Callout tone="bad" className="mt-4" title="No se pudo procesar el lote">
                  {error}
                </Callout>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={!file || loading}
                  onClick={() => {
                    if (file) void validateBlob(file, file.name);
                  }}
                >
                  {loading ? (
                    <>
                      <Spinner /> Procesando lote…
                    </>
                  ) : (
                    <>
                      <PlayIcon className="h-4 w-4" /> Validar archivo
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() => {
                    setFile(null);
                    setResult(null);
                    setError(null);
                  }}
                  disabled={loading}
                >
                  Limpiar
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-muted">
                El archivo se envía solo al backend local (
                <code className="font-mono">POST /api/batch/validate</code>) y
                no se almacena.
              </p>
            </Card>

            <Card className="p-5">
              <Eyebrow tone="terra">Generador de ejemplo</Eyebrow>
              <h2 className="mt-1 font-display text-2xl text-ink">
                Dataset reproducible
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                Genera un lote con semilla fija, descárgalo para inspeccionarlo
                o valídalo directamente contra la API.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div>
                  <label className={labelClass} htmlFor="batch-n">
                    Instancias
                  </label>
                  <input
                    id="batch-n"
                    className={inputClass}
                    type="number"
                    min={1}
                    max={200}
                    value={n}
                    onChange={(event) => setN(event.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="batch-seed">
                    Semilla
                  </label>
                  <input
                    id="batch-seed"
                    className={inputClass}
                    type="number"
                    min={0}
                    value={seed}
                    onChange={(event) => setSeed(event.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="batch-ratio">
                    % inválidos
                  </label>
                  <input
                    id="batch-ratio"
                    className={inputClass}
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={invalidRatio}
                    onChange={(event) => setInvalidRatio(event.target.value)}
                  />
                </div>
              </div>
              {exampleError ? (
                <Callout tone="bad" className="mt-3">
                  {exampleError}
                </Callout>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() => void downloadExample()}
                  disabled={exampleLoading}
                >
                  {exampleLoading ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    <DownloadIcon className="h-4 w-4" />
                  )}
                  Descargar JSON
                </button>
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() => void validateExampleDirectly()}
                  disabled={exampleLoading || loading}
                >
                  {loading ? (
                    <Spinner className="h-4 w-4" />
                  ) : (
                    <PlayIcon className="h-4 w-4" />
                  )}
                  Validar ejemplo
                </button>
              </div>
              {example ? (
                <p className="mt-2 text-[11px] text-ink-soft">
                  Último ejemplo generado:{" "}
                  <strong className="text-ink">{example.count}</strong>{" "}
                  instancias · campo {fmtInt(example.field)}.
                </p>
              ) : null}
            </Card>
          </div>

          <div className="min-w-0 space-y-5">
            {summary && result ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Eyebrow>2 · Resultado del lote</Eyebrow>
                    <h2 className="mt-1 font-display text-2xl text-ink">
                      {fmtInt(summary.total)} instancias procesadas
                    </h2>
                  </div>
                  <Badge
                    tone={
                      summary.mismatches === 0 &&
                      (summary.algorithms_agreement === null ||
                        summary.algorithms_agreement === summary.total)
                        ? "ok"
                        : "bad"
                    }
                  >
                    {summary.mismatches === 0 &&
                    (summary.algorithms_agreement === null ||
                      summary.algorithms_agreement === summary.total)
                      ? "Lote consistente"
                      : "Revisar discrepancias"}
                  </Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Aciertos vs. etiqueta"
                    value={`${fmtInt(summary.correct)} / ${fmtInt(summary.total)}`}
                    hint={fmtPercent(summary.correct_rate)}
                    tone={summary.mismatches === 0 ? "ok" : "bad"}
                  />
                  <StatCard
                    label="Aceptados"
                    value={fmtInt(summary.accepted)}
                    hint={`${fmtInt(summary.expected_valid)} válidos esperados`}
                    tone="ok"
                  />
                  <StatCard
                    label="Rechazados"
                    value={fmtInt(summary.rejected)}
                    hint={`${fmtInt(summary.expected_invalid)} inválidos esperados`}
                    tone="terra"
                  />
                  <StatCard
                    label="Equivalencia de algoritmos"
                    value={
                      summary.algorithms_agreement === null
                        ? "—"
                        : `${fmtInt(summary.algorithms_agreement)} / ${fmtInt(summary.total)}`
                    }
                    hint={
                      summary.compare
                        ? fmtPercent(summary.algorithms_agreement_rate)
                        : "comparación desactivada"
                    }
                    tone={
                      summary.algorithms_agreement === summary.total
                        ? "andes"
                        : summary.compare
                          ? "bad"
                          : "default"
                    }
                  />
                </div>

                {summary.mismatches > 0 ? (
                  <Callout tone="bad" title="Hay decisiones distintas a la etiqueta">
                    {summary.mismatches} instancia(s) no coinciden con su
                    etiqueta esperada. Revisa las filas marcadas en la tabla.
                  </Callout>
                ) : (
                  <Callout tone="ok" title="Todas las decisiones coinciden con la etiqueta">
                    El pipeline acepta las instancias etiquetadas como{" "}
                    <code className="font-mono">valida</code> y rechaza el
                    resto
                    {summary.compare && summary.algorithms_agreement === summary.total
                      ? ", y los algoritmos directo y R1CS coinciden en todas."
                      : "."}
                  </Callout>
                )}

                <Card className="overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-paper/60 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-soft">
                        Detalle por instancia
                      </p>
                      <Badge tone="neutral">{fmtInt(rows.length)} filas</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOnlyProblems((value) => !value)}
                        aria-pressed={onlyProblems}
                        className={cx(
                          "rounded-full border px-3 py-1 text-[11px] font-bold transition",
                          onlyProblems
                            ? "border-bad bg-bad text-white"
                            : "border-line-strong bg-card text-ink-soft hover:border-bad/50",
                        )}
                      >
                        Solo problemas ({problemRows.length})
                      </button>
                    </div>
                  </div>
                  <div className="max-h-[540px] overflow-auto">
                    <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                      <caption className="sr-only">
                        Resultado de validación por instancia del lote
                      </caption>
                      <thead className="sticky top-0 z-10 bg-paper-deep text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                        <tr className="border-b border-line">
                          <th className="px-3 py-2.5">#</th>
                          <th className="px-3 py-2.5">Etiqueta</th>
                          <th className="px-3 py-2.5">Esperado</th>
                          <th className="px-3 py-2.5">Obtenido</th>
                          <th className="px-3 py-2.5 text-center">Circuito</th>
                          <th className="px-3 py-2.5 text-center">Prueba</th>
                          <th className="px-3 py-2.5 text-right">Tamaño</th>
                          <th className="px-3 py-2.5 text-center">Correcto</th>
                          {summary.compare ? (
                            <th className="px-3 py-2.5 text-center">Directo = R1CS</th>
                          ) : null}
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.map((row) => (
                          <BatchTableRow
                            key={row.index}
                            row={row}
                            compare={summary.compare}
                            algorithm={summary.algorithm}
                          />
                        ))}
                        {visibleRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={summary.compare ? 9 : 8}
                              className="px-4 py-10 text-center text-sm text-ink-soft"
                            >
                              {onlyProblems
                                ? "No hay problemas en este lote: todas las filas son correctas."
                                : "El lote no contiene instancias."}
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                  {rows.length > 500 && !onlyProblems ? (
                    <p className="border-t border-line bg-paper/60 px-4 py-2 text-[11px] text-muted">
                      El lote es grande ({fmtInt(rows.length)} filas): la tabla
                      usa desplazamiento virtual del navegador y puede tardar en
                      renderizar. Usa «Solo problemas» para filtrar.
                    </p>
                  ) : null}
                </Card>
              </>
            ) : (
              <Card className="paper-grid px-6 py-10">
                <div className="mx-auto max-w-xl">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-andes-soft text-andes-dark">
                    <TerminalIcon className="h-6 w-6" />
                  </span>
                  <h2 className="mt-4 font-display text-2xl text-ink">
                    Formato del lote
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    La API acepta una lista de instancias o un objeto con la
                    clave <code className="font-mono">instances</code>. Cada
                    instancia debe incluir <code className="font-mono">label</code>,{" "}
                    <code className="font-mono">public</code> y{" "}
                    <code className="font-mono">witness.secret</code>.
                  </p>
                  <pre className="mt-4 overflow-x-auto rounded-2xl border border-line bg-[#141c26] px-4 py-4 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
{`{
  "field": 2147483647,
  "count": 2,
  "instances": [
    {
      "label": "valida",
      "public": {
        "ticket_id": 20260081,
        "attraction_code": 1,
        "issue_day": 280,
        "validity_days": 10,
        "public_tag": 141897517,
        "public_key": 1178774112
      },
      "witness": { "secret": 73129 },
      "context": "CUSCO|ticket=20260081|attraction=1|day=280"
    }
  ]
}`}
                  </pre>
                  <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-ink-soft">
                    <li>
                      <strong className="text-ink">Etiqueta esperada:</strong>{" "}
                      solo <code className="font-mono">valida</code> significa
                      ACEPTAR; cualquier otra etiqueta (por ejemplo{" "}
                      <code className="font-mono">secreto_incorrecto</code>) se
                      espera RECHAZAR.
                    </li>
                    <li>
                      <strong className="text-ink">Límites:</strong> 5 MB por
                      archivo y {fmtInt(MAX_INSTANCES)} instancias como máximo.
                      Un JSON inválido o fuera de formato devuelve HTTP 400.
                    </li>
                    <li>
                      <strong className="text-ink">Witness:</strong> el secreto
                      es necesario para que el backend simulado actúe como
                      prover; no se incluye en la respuesta.
                    </li>
                  </ul>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={btnPrimary}
                      onClick={() => void validateExampleDirectly()}
                      disabled={exampleLoading || loading}
                    >
                      {loading ? (
                        <Spinner className="h-4 w-4" />
                      ) : (
                        <PlayIcon className="h-4 w-4" />
                      )}
                      Probar con el ejemplo (20 instancias)
                    </button>
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => void downloadExample()}
                      disabled={exampleLoading}
                    >
                      <DownloadIcon className="h-4 w-4" /> Descargar ejemplo
                    </button>
                  </div>
                  {exampleError ? (
                    <Callout tone="bad" className="mt-3">
                      {exampleError}
                    </Callout>
                  ) : null}
                </div>
              </Card>
            )}

            <EducationalWarning />
          </div>
        </div>
      </Container>
    </>
  );
}

function BatchTableRow({
  row,
  compare,
  algorithm,
}: {
  row: BatchRowResult;
  compare: boolean;
  algorithm: string;
}) {
  const algorithmOk = algorithm === "r1cs" ? row.r1cs : row.directo;
  return (
    <tr
      className={cx(
        "border-b border-line/65 last:border-b-0",
        (!row.correct || row.algorithms_agree === false) && "bg-bad-soft/45",
      )}
    >
      <td className="px-3 py-2 font-mono text-[11px] text-muted">{row.index}</td>
      <td className="px-3 py-2 font-mono text-[11px] text-ink-soft">{row.label}</td>
      <td className="px-3 py-2 text-[11px] font-semibold text-ink-soft">{row.expected}</td>
      <td className="px-3 py-2">
        <span
          className={cx(
            "inline-block rounded-md px-1.5 py-0.5 text-[10.5px] font-bold",
            row.accepted ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad",
          )}
        >
          {row.decision}
        </span>
      </td>
      <td className="px-3 py-2 text-center">
        <CheckDot ok={row.circuit_ok} className="h-4 w-4" />
      </td>
      <td className="px-3 py-2 text-center">
        <CheckDot ok={row.proof_ok} className="h-4 w-4" />
      </td>
      <td className="px-3 py-2 text-right font-mono text-[11px] text-ink-soft">
        {row.proof_size} B
      </td>
      <td className="px-3 py-2 text-center">
        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold">
          {row.correct ? (
            <CheckIcon className="h-3.5 w-3.5 text-ok" />
          ) : (
            <XIcon className="h-3.5 w-3.5 text-bad" />
          )}
          <span className={row.correct ? "text-ok" : "text-bad"}>
            {row.correct ? "Sí" : "No"}
          </span>
        </span>
      </td>
      {compare ? (
        <td className="px-3 py-2 text-center">
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold">
            <CheckDot ok={Boolean(row.algorithms_agree)} className="h-4 w-4" />
            {row.algorithms_agree === false ? (
              <span className="text-bad">No</span>
            ) : (
              <span className="font-mono text-ink-soft">
                {String(algorithm)}: {algorithmOk ? "sí" : "no"}
              </span>
            )}
          </span>
        </td>
      ) : null}
    </tr>
  );
}
