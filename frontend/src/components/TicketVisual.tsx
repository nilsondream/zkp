import type { TicketPublic } from "@/lib/types";
import { attractionTitle, cx, fmtInt, truncateMiddle } from "@/lib/format";
import { LockIcon } from "./Icons";

export interface TicketVisualProps {
  publicData: Partial<TicketPublic> | null;
  context?: string | null;
  accepted?: boolean | null;
  derivedTag?: boolean;
  derivedKey?: boolean;
  className?: string;
  footerNote?: string;
}

export function TicketVisual({
  publicData,
  context,
  accepted,
  derivedTag,
  derivedKey,
  className,
  footerNote,
}: TicketVisualProps) {
  const pub = publicData ?? {};
  const hasTag = typeof pub.public_tag === "number";
  const hasKey = typeof pub.public_key === "number";
  const validity = pub.validity_days;
  const validityOk =
    typeof validity === "number" && validity >= 1 && validity <= 10;

  const bandClass =
    accepted === false
      ? "bg-bad"
      : accepted === true
        ? "bg-andes-dark"
        : "bg-andes";

  const stamp =
    accepted === true
      ? { text: ["ACCESO", "AUTORIZADO"], cls: "border-ok text-ok" }
      : accepted === false
        ? { text: ["ACCESO", "DENEGADO"], cls: "border-bad text-bad" }
        : { text: ["VISTA", "PREVIA"], cls: "border-line-strong text-ink-soft" };

  return (
    <div className={cx("rounded-2xl shadow-float", className)}>
      <div
        className={cx(
          "relative overflow-hidden rounded-t-2xl border border-b-0 border-line-strong px-5 py-4 text-white",
          bandClass,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/75">
              Boleto turistico · Cusco, Peru
            </p>
            <p className="mt-1 font-display text-xl font-semibold tracking-tight">
              {typeof pub.attraction_code === "number"
                ? attractionTitle(pub.attraction_code)
                : "Atractivo turistico"}
            </p>
          </div>
          <div className="shrink-0 rounded-lg border border-white/35 bg-white/10 px-2.5 py-1.5 text-right">
            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/75">
              Prueba ZK
            </p>
            <p className="font-mono text-xs font-semibold">12 bytes</p>
          </div>
        </div>
      </div>

      <div className="border-x border-line-strong bg-card px-5 py-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
              Boleto N.º
            </p>
            <p className="mt-0.5 break-all font-mono text-sm font-semibold text-ink">
              {typeof pub.ticket_id === "number" ? fmtInt(pub.ticket_id) : "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
              Atractivo
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
              {typeof pub.attraction_code === "number"
                ? `N.º ${pub.attraction_code}`
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
              Dia de emision
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
              {typeof pub.issue_day === "number"
                ? `Dia ${pub.issue_day}`
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
              Vigencia
            </p>
            <p
              className={cx(
                "mt-0.5 font-mono text-sm font-semibold",
                typeof validity === "number" && !validityOk
                  ? "text-bad"
                  : "text-ink",
              )}
            >
              {typeof validity === "number" ? `${validity} dias` : "—"}
              {typeof validity === "number" && !validityOk ? (
                <span className="ml-1 font-sans text-[10px] font-bold uppercase">
                  fuera de rango
                </span>
              ) : null}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-line bg-paper/70 px-3.5 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Datos publicos que acompanan la prueba
          </p>
          <div className="mt-2 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="text-xs font-semibold text-ink-soft">
                Tag publico{" "}
                <span className="font-normal text-muted">
                  (etiqueta del boleto)
                </span>
              </span>
              <span className="break-all font-mono text-xs text-ink">
                {hasTag ? fmtInt(pub.public_tag) : "se calcula al validar"}
              </span>
            </div>
            {derivedTag ? (
              <p className="text-[11px] text-muted">
                Derivado del secreto en modo boleto coherente.
              </p>
            ) : null}
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="text-xs font-semibold text-ink-soft">
                Clave publica{" "}
                <span className="font-normal text-muted">h = g^secret mod p</span>
              </span>
              <span className="break-all font-mono text-xs text-ink">
                {hasKey ? fmtInt(pub.public_key) : "se calcula al validar"}
              </span>
            </div>
            {derivedKey && hasKey ? (
              <p className="text-[11px] text-muted">
                Derivada del secreto del titular.
              </p>
            ) : null}
            <div>
              <span className="text-xs font-semibold text-ink-soft">
                Contexto
              </span>
              <p
                className="mt-0.5 break-all font-mono text-[11px] leading-relaxed text-ink-soft"
                title={context ?? undefined}
              >
                {context
                  ? context
                  : "CUSCO|ticket=…|attraction=…|day=…"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-line-strong bg-paper-deep/55 px-3.5 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-paper">
            <LockIcon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink">
              Secreto del titular · witness
            </p>
            <p className="text-xs text-ink-soft">
              <span className="font-mono tracking-[0.2em]">••••••••••</span>{" "}
              nunca se muestra al verificador
            </p>
          </div>
        </div>
      </div>

      <div className="ticket-cut flex h-6 items-center border-x border-line-strong bg-card">
        <div className="w-full border-t border-dashed border-line-strong" />
      </div>

      <div className="rounded-b-2xl border border-t-0 border-line-strong bg-card px-5 py-3.5">
        <div className="flex items-center gap-4">
          <div
            className="barcode h-8 w-28 shrink-0 text-ink/80 sm:w-36"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-[10px] uppercase tracking-wider text-muted">
              {context ? truncateMiddle(context, 42) : "CUSCO · ZK · GRUPO 8"}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-soft">
              {footerNote ?? "Prototipo educativo · sin validez real"}
            </p>
          </div>
          <div
            className={cx(
              "-rotate-3 rounded-lg border-2 px-2.5 py-1 text-center font-display text-[11px] font-bold uppercase leading-tight tracking-[0.12em] opacity-90",
              stamp.cls,
            )}
          >
            {stamp.text.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
