import type { R1CSInfo } from "@/lib/types";
import { cx, fmtInt } from "@/lib/format";

export function ConstraintTable({
  r1cs,
  className,
}: {
  r1cs: R1CSInfo;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "overflow-x-auto rounded-2xl border border-line bg-card",
        className,
      )}
    >
      <table className="w-full min-w-220 border-collapse text-left text-xs">
        <caption className="sr-only">
          Evaluacion de las {r1cs.constraints} restricciones R1CS del circuito
        </caption>
        <thead>
          <tr className="border-b border-line bg-paper-deep/70 text-[10px] font-bold uppercase tracking-widest text-ink-soft">
            <th className="px-3 py-2.5">#</th>
            <th className="px-3 py-2.5">Restriccion (A · z) * (B · z) − (C · z) = 0</th>
            <th className="px-3 py-2.5 text-right">A · z</th>
            <th className="px-3 py-2.5 text-right">B · z</th>
            <th className="px-3 py-2.5 text-right">C · z</th>
            <th className="px-3 py-2.5 text-right">A·z·B·z − C·z</th>
            <th className="px-3 py-2.5 text-center">Estado</th>
          </tr>
        </thead>
        <tbody>
          {r1cs.rows.map((row, index) => (
            <tr
              key={`${row.name}-${index}`}
              className={cx(
                "border-b border-line/70 align-top last:border-b-0",
                !row.satisfied && "bg-bad-soft/55",
              )}
            >
              <td className="px-3 py-2.5 font-mono text-[11px] text-muted">
                {String(index + 1).padStart(2, "0")}
              </td>
              <td className="max-w-90 px-3 py-2.5">
                <p
                  className={cx(
                    "font-mono text-[11.5px] font-semibold",
                    row.satisfied ? "text-ink" : "text-bad",
                  )}
                >
                  {row.name}
                </p>
                <p className="mt-0.5 wrap-break-word font-mono text-[10.5px] leading-relaxed text-ink-soft">
                  ({row.A_expr}) · ({row.B_expr}) − ({row.C_expr})
                </p>
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
                {fmtInt(row.A_value)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
                {fmtInt(row.B_value)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-[11px] text-ink-soft">
                {fmtInt(row.C_value)}
              </td>
              <td
                className={cx(
                  "px-3 py-2.5 text-right font-mono text-[11px] font-semibold",
                  row.satisfied ? "text-ink" : "text-bad",
                )}
              >
                {fmtInt(row.difference)}
              </td>
              <td className="px-3 py-2.5 text-center">
                <span
                  className={cx(
                    "inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                    row.satisfied
                      ? "bg-ok-soft text-ok"
                      : "bg-bad text-white",
                  )}
                >
                  {row.satisfied ? "OK" : "FALLA"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
