import { CheckIcon, XIcon } from "./Icons";
import { cx } from "@/lib/format";

export interface PipelineStepsProps {
  circuitOk: boolean;
  proofOk: boolean;
  simulatedOk: boolean;
  accepted: boolean;
  proofGenerated: boolean;
  simulatedGenerated: boolean;
  withSimulation: boolean;
  algorithm: string;
  failedRows?: string[];
  proofSize?: number;
  compact?: boolean;
}

type State = "ok" | "bad" | "muted";

const stateStyles: Record<State, { card: string; dot: string; text: string }> = {
  ok: {
    card: "border-ok/30 bg-ok-soft/45",
    dot: "bg-ok text-white",
    text: "text-ok",
  },
  bad: {
    card: "border-bad/30 bg-bad-soft/45",
    dot: "bg-bad text-white",
    text: "text-bad",
  },
  muted: {
    card: "border-line bg-paper-deep/45",
    dot: "bg-line-strong text-ink-soft",
    text: "text-muted",
  },
};

export function PipelineSteps({
  circuitOk,
  proofOk,
  simulatedOk,
  accepted,
  proofGenerated,
  simulatedGenerated,
  withSimulation,
  algorithm,
  failedRows = [],
  proofSize = 0,
  compact = false,
}: PipelineStepsProps) {
  const proofState: State = !proofGenerated ? "muted" : proofOk ? "ok" : "bad";
  const simState: State = !simulatedGenerated
    ? "muted"
    : simulatedOk
      ? "ok"
      : "bad";

  const steps: Array<{
    n: number;
    title: string;
    status: string;
    detail: string;
    state: State;
  }> = [
    {
      n: 1,
      title: "Circuito aritmetico",
      status: circuitOk ? "Valido" : "Invalido",
      detail: circuitOk
        ? algorithm === "r1cs"
          ? "13 restricciones satisfechas"
          : "Evaluacion directa O(1)"
        : failedRows.length
          ? `Falla: ${failedRows.join(", ")}`
          : "No satisface las restricciones",
      state: circuitOk ? "ok" : "bad",
    },
    {
      n: 2,
      title: "Prueba Schnorr",
      status: !proofGenerated ? "No generada" : proofOk ? "Verifica" : "No verifica",
      detail: !proofGenerated
        ? "El circuito invalido detiene el flujo"
        : `Fiat–Shamir · ${proofSize} bytes`,
      state: proofState,
    },
    {
      n: 3,
      title: "Simulador HVZK",
      status: !simulatedGenerated
        ? withSimulation
          ? "No generado"
          : "Omitido"
        : simulatedOk
          ? "Transcript aceptado"
          : "No aceptado",
      detail: !simulatedGenerated
        ? withSimulation
          ? "Sin circuito valido no hay simulacion"
          : "Simulacion desactivada"
        : "Evidencia pedagogica: sin secreto",
      state: simState,
    },
    {
      n: 4,
      title: "Decision del control",
      status: accepted ? "ACEPTAR" : "RECHAZAR",
      detail: accepted
        ? "Circuito valido + prueba valida"
        : "Basta un fallo para rechazar",
      state: accepted ? "ok" : "bad",
    },
  ];

  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step) => {
        const style = stateStyles[step.state];
        return (
          <li
            key={step.n}
            className={cx("rounded-2xl border px-3.5 py-3", style.card)}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cx(
                  "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold",
                  style.dot,
                )}
              >
                {step.n}
              </span>
              {step.state === "ok" ? (
                <CheckIcon className="h-4 w-4 text-ok" />
              ) : step.state === "bad" ? (
                <XIcon className="h-4 w-4 text-bad" />
              ) : (
                <span className="h-0.5 w-3 rounded bg-line-strong" />
              )}
            </div>
            <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-soft">
              {step.title}
            </p>
            <p
              className={cx(
                "mt-0.5 font-display leading-tight",
                compact ? "text-lg" : "text-xl",
                style.text,
              )}
            >
              {step.status}
            </p>
            <p className="mt-1 text-xs leading-snug text-ink-soft">
              {step.detail}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
