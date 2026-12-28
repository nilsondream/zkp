"use client";

import type { InputMode, TicketFormState } from "@/lib/ticket";
import type { Algorithm, PreviewResult } from "@/lib/types";
import { cx, fmtInt } from "@/lib/format";
import { CheckDot, inputClass, labelClass, Spinner } from "./ui";

export interface TicketFormFieldsProps {
  form: TicketFormState;
  onChange: (patch: Partial<TicketFormState>) => void;
  preview?: PreviewResult | null;
  previewError?: string | null;
  previewLoading?: boolean;
  showOptions?: boolean;
}

const MODES: Array<{ id: InputMode; label: string; hint: string }> = [
  {
    id: "coherente",
    label: "Boleto coherente",
    hint: "Se deriva el tag y la clave a partir del secreto.",
  },
  {
    id: "recibido",
    label: "Boleto recibido",
    hint: "Tú entregas el tag público que trae el boleto.",
  },
];

export function TicketFormFields({
  form,
  onChange,
  preview,
  previewError,
  previewLoading = false,
  showOptions = true,
}: TicketFormFieldsProps) {
  const received = form.mode === "recibido";

  const changeMode = (mode: InputMode) => {
    if (mode === "recibido" && form.mode !== "recibido" && preview) {
      onChange({
        mode,
        public_tag: form.public_tag || String(preview.public.public_tag),
        public_key: form.public_key || String(preview.public.public_key),
      });
      return;
    }
    onChange({ mode });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className={labelClass}>Modo de entrada</p>
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Modo de entrada">
          {MODES.map((mode) => {
            const active = form.mode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => changeMode(mode.id)}
                aria-pressed={active}
                className={cx(
                  "rounded-xl border px-3.5 py-2.5 text-left transition",
                  active
                    ? "border-andes bg-andes-soft/70 shadow-sm"
                    : "border-line-strong bg-card hover:border-andes/50",
                )}
              >
                <span
                  className={cx(
                    "block text-sm font-bold",
                    active ? "text-andes-dark" : "text-ink",
                  )}
                >
                  {mode.label}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-soft">
                  {mode.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className={labelClass} htmlFor="secret">
            Secreto del titular · witness
          </label>
          <input
            id="secret"
            className={inputClass}
            type="number"
            inputMode="numeric"
            min={1}
            max={2000000}
            value={form.secret}
            onChange={(event) => onChange({ secret: event.target.value })}
          />
          <p className="mt-1 text-[11px] leading-snug text-muted">
            No se envía al verificador ni se persiste en la interfaz.
          </p>
        </div>

        <div>
          <label className={labelClass} htmlFor="ticket_id">
            Boleto N.º
          </label>
          <input
            id="ticket_id"
            className={inputClass}
            type="number"
            inputMode="numeric"
            min={1}
            max={99999999}
            value={form.ticket_id}
            onChange={(event) => onChange({ ticket_id: event.target.value })}
          />
          <p className="mt-1 text-[11px] text-muted">Dato público · 1..99 999 999</p>
        </div>

        <div>
          <label className={labelClass} htmlFor="attraction_code">
            Atractivo turístico
          </label>
          <input
            id="attraction_code"
            className={inputClass}
            type="number"
            inputMode="numeric"
            min={1}
            max={99}
            value={form.attraction_code}
            onChange={(event) => onChange({ attraction_code: event.target.value })}
          />
          <p className="mt-1 text-[11px] text-muted">Código público · 1..99</p>
        </div>

        <div>
          <label className={labelClass} htmlFor="issue_day">
            Día de emisión
          </label>
          <input
            id="issue_day"
            className={inputClass}
            type="number"
            inputMode="numeric"
            min={1}
            max={365}
            value={form.issue_day}
            onChange={(event) => onChange({ issue_day: event.target.value })}
          />
          <p className="mt-1 text-[11px] text-muted">Día del año · 1..365</p>
        </div>

        <div>
          <label className={labelClass} htmlFor="validity_days">
            Vigencia en días
          </label>
          <input
            id="validity_days"
            className={cx(
              inputClass,
              form.validity_days.trim() !== "" &&
                Number(form.validity_days) >= 1 &&
                Number(form.validity_days) <= 10
                ? undefined
                : "border-warn",
            )}
            type="number"
            inputMode="numeric"
            min={0}
            max={20}
            value={form.validity_days}
            onChange={(event) => onChange({ validity_days: event.target.value })}
          />
          <p className="mt-1 text-[11px] text-muted">
            El circuito solo acepta 1..10 días.
          </p>
        </div>

        <div className="hidden lg:block" aria-hidden="true" />
      </div>

      <div className="rounded-2xl border border-line bg-paper/70 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
            {received
              ? "Datos públicos declarados en el boleto recibido"
              : "Datos públicos derivados del secreto"}
          </p>
          <span className="rounded-full border border-line-strong bg-card px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">
            {received ? "Entrada manual" : "Derivación automática"}
          </span>
        </div>

        <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="public_tag">
              Tag público · etiqueta
            </label>
            <input
              id="public_tag"
              className={cx(inputClass, !received && "disabled:bg-paper-deep/80")}
              type="number"
              inputMode="numeric"
              placeholder={
                preview && !received
                  ? String(preview.public.public_tag)
                  : "Se deriva del secreto"
              }
              value={received ? form.public_tag : ""}
              disabled={!received}
              onChange={(event) => onChange({ public_tag: event.target.value })}
            />
            <p className="mt-1 text-[11px] leading-snug text-muted">
              {received
                ? "Etiqueta que el boleto afirma tener; aquí puedes alterarla."
                : "En modo coherente no se ingresa: se calcula como combinación lineal."}
            </p>
          </div>

          <div>
            <label className={labelClass} htmlFor="public_key">
              Clave pública · h = g^secreto mod p
            </label>
            <input
              id="public_key"
              className={cx(inputClass, !received && "disabled:bg-paper-deep/80")}
              type="number"
              inputMode="numeric"
              placeholder={
                received
                  ? "Vacío = derivar del secreto"
                  : preview
                    ? String(preview.public.public_key)
                    : "Se deriva del secreto"
              }
              value={received ? form.public_key : ""}
              disabled={!received}
              onChange={(event) => onChange({ public_key: event.target.value })}
            />
            <p className="mt-1 text-[11px] leading-snug text-muted">
              {received
                ? "Déjala vacía para derivarla del secreto, o escríbela para simular una clave ajena."
                : "El verificador solo ve h; nunca el secreto."}
            </p>
          </div>
        </div>
      </div>

      <div
        className={cx(
          "rounded-2xl border px-3.5 py-3",
          preview?.public
            ? "border-andes/20 bg-andes-soft/35"
            : "border-line bg-paper/60",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-andes-dark">
            Vista previa de lo que verá el verificador
          </p>
          {previewLoading ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted">
              <Spinner className="h-3.5 w-3.5" /> Calculando…
            </span>
          ) : preview?.public ? (
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold">
              <CheckDot ok={preview.validity_in_range} className="h-4 w-4" />
              <span
                className={
                  preview.validity_in_range ? "text-ok" : "text-bad"
                }
              >
                {preview.validity_in_range
                  ? "Vigencia dentro de 1..10"
                  : "Vigencia fuera de rango"}
              </span>
            </span>
          ) : null}
        </div>

        {previewError ? (
          <p className="mt-2 text-xs leading-relaxed text-bad">{previewError}</p>
        ) : preview?.public ? (
          <div className="mt-2.5 grid gap-x-5 gap-y-2 sm:grid-cols-2">
            <PreviewItem
              label="Tag público"
              value={fmtInt(preview.public.public_tag)}
              hint={preview.derived_tag ? "derivado del secreto" : "declarado"}
            />
            <PreviewItem
              label="Clave pública h"
              value={fmtInt(preview.public.public_key)}
              hint={
                preview.derived_public_key
                  ? "derivada del secreto"
                  : "declarada en el boleto"
              }
            />
            <div className="sm:col-span-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                Contexto Fiat–Shamir
              </p>
              <p className="mt-0.5 break-all font-mono text-[11.5px] text-ink">
                {preview.context}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-ink-soft">
            Completa los campos para calcular la etiqueta, la clave pública y el
            contexto que se usarán.
          </p>
        )}
      </div>

      {showOptions ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-card px-3.5 py-3">
            <p className={labelClass}>Algoritmo de validación</p>
            <div className="flex gap-2" role="group" aria-label="Algoritmo">
              {(["r1cs", "directo"] as Algorithm[]).map((algorithm) => (
                <button
                  key={algorithm}
                  type="button"
                  aria-pressed={form.algorithm === algorithm}
                  onClick={() => onChange({ algorithm })}
                  className={cx(
                    "flex-1 rounded-lg border px-3 py-2 text-xs font-bold transition",
                    form.algorithm === algorithm
                      ? "border-andes bg-andes text-white"
                      : "border-line-strong bg-paper text-ink-soft hover:border-andes/50",
                  )}
                >
                  {algorithm === "r1cs" ? "R1CS (13 restricciones)" : "Directo (O(1))"}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-snug text-muted">
              Ambos deben coincidir; la interfaz compara los dos en cada
              validación.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-card px-3.5 py-3">
            <p className={labelClass}>Simulador HVZK</p>
            <button
              type="button"
              role="switch"
              aria-checked={form.with_simulation}
              onClick={() => onChange({ with_simulation: !form.with_simulation })}
              className="mt-0.5 flex w-full items-center justify-between gap-3 rounded-lg border border-line-strong bg-paper px-3 py-2 text-left transition hover:border-andes/50"
            >
              <span>
                <span className="block text-xs font-bold text-ink">
                  {form.with_simulation ? "Simulación activada" : "Simulación desactivada"}
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-soft">
                  Genera un transcript HVZK sin conocer el secreto, como evidencia
                  pedagógica.
                </span>
              </span>
              <span
                className={cx(
                  "relative h-5 w-9 shrink-0 rounded-full transition",
                  form.with_simulation ? "bg-andes" : "bg-line-strong",
                )}
              >
                <span
                  className={cx(
                    "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
                    form.with_simulation ? "left-[18px]" : "left-0.5",
                  )}
                />
              </span>
            </button>
            <p className="mt-2 text-[11px] leading-snug text-muted">
              Un transcript simulado satisface la ecuación pero no el reto
              Fiat–Shamir; por eso no sirve como prueba real.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PreviewItem({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className="mt-0.5 break-all font-mono text-sm font-semibold text-ink">
        {value}
      </p>
      <p className="text-[10.5px] text-ink-soft">{hint}</p>
    </div>
  );
}
