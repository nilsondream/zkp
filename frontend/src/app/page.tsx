"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Fingerprint,
  FlaskConical,
  KeyRound,
  Play,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Card, Container, btnPrimary, btnSecondary } from "@/components/ui";
import { cx } from "@/lib/format";

type ScenarioId = "valid" | "bad_secret" | "bad_range";

const SCENARIOS: Record<
  ScenarioId,
  {
    label: string;
    validityDays: number;
    secretOk: boolean;
    r1csOk: boolean;
    schnorrOk: boolean;
    reason: string;
  }
> = {
  valid: {
    label: "Boleto válido (10 días)",
    validityDays: 10,
    secretOk: true,
    r1csOk: true,
    schnorrOk: true,
    reason: "Circuito R1CS satisfecho (13/13) y prueba Schnorr válida. Acceso concedido sin revelar x.",
  },
  bad_secret: {
    label: "Secreto incorrecto",
    validityDays: 10,
    secretOk: false,
    r1csOk: false,
    schnorrOk: false,
    reason: "El tag público no coincide con el secreto x. El circuito R1CS falla en la etiqueta lineal.",
  },
  bad_range: {
    label: "Vigencia fuera de rango (15 días)",
    validityDays: 15,
    secretOk: true,
    r1csOk: false,
    schnorrOk: false,
    reason: "La vigencia (15 días) supera el máximo permitido (1–10 días). Falla la restricción de rango.",
  },
};

const STEPS = [
  {
    id: 0,
    icon: KeyRound,
    title: "1. Secreto y Witness",
    detail: "El titular usa su secreto x (privado) y los datos del boleto para armar el witness.",
  },
  {
    id: 1,
    icon: Cpu,
    title: "2. Circuito R1CS",
    detail: "13 restricciones verifican la etiqueta lineal y que la vigencia esté entre 1 y 10 días.",
  },
  {
    id: 2,
    icon: Fingerprint,
    title: "3. Prueba Schnorr",
    detail: "Si el circuito pasa, se genera (u, c, z) en 12 bytes con Fiat–Shamir sin exponer x.",
  },
  {
    id: 3,
    icon: ShieldCheck,
    title: "4. Verificación",
    detail: "El verificador comprueba g^z = u·h^c usando solo datos públicos y la prueba.",
  },
];

export default function HomePage() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("valid");
  const [activeStep, setActiveStep] = useState<number>(3);

  const scenario = SCENARIOS[scenarioId];
  const passed = scenario.r1csOk && scenario.schnorrOk;

  return (
    <Container className="space-y-8">
      <header className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Validación privada de boletos (ZKP)
          </h1>
          <p className="max-w-xl text-sm text-ink-soft">
            Demostración interactiva: prueba que un boleto del Cusco es auténtico
            y vigente sin revelar el secreto del titular.
          </p>
        </div>
        <div className="flex shrink-0 gap-2.5">
          <Link href="/validar" className={btnPrimary}>
            Validador completo
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setScenarioId(id);
                  setActiveStep(3);
                }}
                className={cx(
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition",
                  scenarioId === id
                    ? "border-andes bg-andes-soft text-andes"
                    : "border-line bg-card text-ink-soft hover:border-line-strong hover:text-ink",
                )}
              >
                {SCENARIOS[id].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveStep((prev) => (prev + 1) % STEPS.length)}
            className={btnSecondary}
          >
            <Play className="h-3.5 w-3.5" />
            Siguiente paso
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isCurrent = activeStep === step.id;
            const isDone = activeStep >= step.id;
            const stepFailed =
              (step.id === 1 && !scenario.r1csOk && isDone) ||
              (step.id >= 2 && !passed && isDone);

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className="text-left"
              >
                <Card
                  className={cx(
                    "h-full p-4 transition",
                    isCurrent && "border-andes ring-1 ring-andes/30",
                    stepFailed && isCurrent && "border-bad ring-1 ring-bad/30",
                  )}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div
                      className={cx(
                        "flex h-8 w-8 items-center justify-center rounded-lg",
                        stepFailed
                          ? "bg-bad-soft text-bad"
                          : isDone
                            ? "bg-andes-soft text-andes"
                            : "bg-paper-deep text-muted",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    {isDone ? (
                      stepFailed ? (
                        <XCircle className="h-4 w-4 text-bad" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-ok" />
                      )
                    ) : null}
                  </div>
                  <h2 className="text-sm font-semibold text-ink">
                    {step.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {step.detail}
                  </p>
                </Card>
              </button>
            );
          })}
        </div>

        <Card
          className={cx(
            "flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center",
            passed ? "border-ok/30 bg-ok-soft/40" : "border-bad/30 bg-bad-soft/40",
          )}
        >
          <div className="flex items-start gap-3">
            {passed ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ok" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-bad" />
            )}
            <div>
              <p className="text-sm font-semibold text-ink">
                {passed ? "Boleto aceptado" : "Boleto rechazado"}
              </p>
              <p className="text-xs text-ink-soft">{scenario.reason}</p>
            </div>
          </div>
          <span className="shrink-0 font-mono text-xs text-muted">
            Vigencia: {scenario.validityDays}d · Prueba: 12 bytes
          </span>
        </Card>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link href="/casos" className="group block">
          <Card className="p-4 transition hover:border-andes/40">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink group-hover:text-andes">
              <FlaskConical className="h-4 w-4 text-andes" />
              Casos adversos
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              Prueba 5 ataques reales contra la API.
            </p>
          </Card>
        </Link>

        <Link href="/r1cs" className="group block">
          <Card className="p-4 transition hover:border-andes/40">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink group-hover:text-andes">
              <Cpu className="h-4 w-4 text-andes" />
              Inspector R1CS
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              Revisa las 13 restricciones fila por fila.
            </p>
          </Card>
        </Link>

        <Link href="/benchmark" className="group block">
          <Card className="p-4 transition hover:border-andes/40">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-ink group-hover:text-andes">
              <Activity className="h-4 w-4 text-andes" />
              Experimentos E1–E4
            </div>
            <p className="mt-1 text-xs text-ink-soft">
              Tiempos, equivalencia y detección.
            </p>
          </Card>
        </Link>
      </section>
    </Container>
  );
}
