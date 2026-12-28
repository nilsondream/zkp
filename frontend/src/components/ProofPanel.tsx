import type { ReactNode } from "react";
import type { ProofData } from "@/lib/types";
import { cx, fmtInt } from "@/lib/format";
import { CheckDot } from "./ui";

export interface ProofPanelProps {
  proof: ProofData | null;
  title?: string;
  subtitle?: string;
  emptyText?: string;
  note?: ReactNode;
  className?: string;
  tone?: "real" | "simulated" | "tampered" | "context";
}

function CheckRow({
  ok,
  label,
  formula,
  extra,
}: {
  ok: boolean;
  label: string;
  formula: string;
  extra?: ReactNode;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <CheckDot ok={ok} className="mt-0.5" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-ink">{label}</p>
        <p className="break-words font-mono text-[11px] leading-relaxed text-ink-soft">
          {formula}
        </p>
        {extra ? <div className="mt-0.5 text-[11px] text-ink-soft">{extra}</div> : null}
      </div>
    </li>
  );
}

export function ProofPanel({
  proof,
  title = "Prueba Schnorr (Fiat–Shamir)",
  subtitle,
  emptyText = "No se genero prueba.",
  note,
  className,
  tone = "real",
}: ProofPanelProps) {
  if (!proof) {
    return (
      <div
        className={cx(
          "rounded-2xl border border-dashed border-line-strong bg-paper-deep/45 px-4 py-5 text-sm text-ink-soft",
          className,
        )}
      >
        <p className="font-semibold text-ink">{title}</p>
        <p className="mt-1">{emptyText}</p>
      </div>
    );
  }

  const badgeTone =
    tone === "simulated"
      ? "bg-gold-soft text-warn border-gold/30"
      : tone === "real"
        ? "bg-andes-soft text-andes-dark border-andes/25"
        : "bg-warn-soft text-warn border-warn/25";

  const showChecks = proof.challenge_ok !== undefined || proof.equation_ok !== undefined;

  return (
    <div
      className={cx(
        "rounded-2xl border border-line bg-card px-4 py-4 shadow-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-lg leading-tight text-ink">{title}</p>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-ink-soft">{subtitle}</p>
          ) : null}
        </div>
        <span
          className={cx(
            "rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold",
            badgeTone,
          )}
        >
          (u, c, z) · {proof.size_bytes} B
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-paper/70 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            u · compromiso
          </p>
          <p className="mt-1 break-all font-mono text-xs font-semibold text-ink">
            {fmtInt(proof.commitment)}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-paper/70 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            c · reto
          </p>
          <p className="mt-1 break-all font-mono text-xs font-semibold text-ink">
            {fmtInt(proof.challenge)}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-paper/70 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
            z · respuesta
          </p>
          <p className="mt-1 break-all font-mono text-xs font-semibold text-ink">
            {fmtInt(proof.response)}
          </p>
        </div>
      </div>

      {showChecks ? (
        <ul className="mt-4 space-y-2.5">
          <CheckRow
            ok={Boolean(proof.challenge_ok)}
            label="Reto Fiat–Shamir"
            formula="c = H(u ‖ h ‖ context) mod Q"
            extra={
              proof.challenge_ok === false && proof.expected_challenge !== undefined ? (
                <span>
                  reto esperado{" "}
                  <span className="font-mono">{fmtInt(proof.expected_challenge)}</span>{" "}
                  ≠ recibido <span className="font-mono">{fmtInt(proof.challenge)}</span>
                </span>
              ) : (
                <span>el reto recibido coincide con el hash del transcript.</span>
              )
            }
          />
          <CheckRow
            ok={Boolean(proof.equation_ok)}
            label="Ecuacion de verificacion"
            formula="g^z ≡ u · h^c (mod p)"
            extra={
              proof.g_pow_z !== undefined && proof.u_h_pow_c !== undefined ? (
                <span className="font-mono text-[11px]">
                  g^z = {fmtInt(proof.g_pow_z)} · u·h^c = {fmtInt(proof.u_h_pow_c)}
                </span>
              ) : undefined
            }
          />
          <CheckRow
            ok={Boolean(proof.verify_ok)}
            label="verify(h, context, prueba)"
            formula="comprueba reto + ecuacion; false implica rechazo"
          />
        </ul>
      ) : null}

      {note ? (
        <div className="mt-3 rounded-xl border border-line bg-paper-deep/45 px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
          {note}
        </div>
      ) : null}
    </div>
  );
}
