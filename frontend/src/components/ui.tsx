import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ChevronDownIcon, ShieldCheckIcon } from "./Icons";
import { cx } from "@/lib/format";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-andes px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-andes-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-andes disabled:cursor-not-allowed disabled:opacity-55";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-andes hover:text-andes focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-andes disabled:cursor-not-allowed disabled:opacity-55";

export const btnGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-paper-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-50";

export const inputClass =
  "w-full rounded-xl border border-line-strong bg-card px-3 py-2 text-sm text-ink shadow-[inset_0_1px_0_rgba(27,36,48,0.03)] outline-none transition placeholder:text-muted/70 focus:border-andes focus:ring-2 focus:ring-andes/20 disabled:cursor-not-allowed disabled:bg-paper-deep/60 disabled:text-muted";

export const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft";

export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>
      {children}
    </div>
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "rounded-2xl border border-line bg-card shadow-card",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Eyebrow({
  children,
  tone = "andes",
}: {
  children: ReactNode;
  tone?: "andes" | "terra" | "muted";
}) {
  const color =
    tone === "terra"
      ? "text-terra-dark"
      : tone === "muted"
        ? "text-muted"
        : "text-andes";
  return (
    <p
      className={cx(
        "flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em]",
        color,
      )}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={cx(
        align === "center" && "mx-auto max-w-2xl text-center",
        "space-y-3",
        className,
      )}
    >
      {eyebrow ? (
        <div className={align === "center" ? "flex justify-center" : undefined}>
          <Eyebrow>{eyebrow}</Eyebrow>
        </div>
      ) : null}
      <h2 className="font-display text-3xl leading-tight text-ink sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="text-[15px] leading-relaxed text-ink-soft">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Container className="border-b border-line pb-5">
      <div className="max-w-3xl space-y-2">
        {eyebrow ? (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-andes">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="text-sm leading-relaxed text-ink-soft">
            {description}
          </p>
        ) : null}
        {children}
      </div>
    </Container>
  );
}

export type BadgeTone = "ok" | "bad" | "warn" | "neutral" | "andes" | "terra";

const badgeTones: Record<BadgeTone, string> = {
  ok: "border-ok/30 bg-ok-soft text-ok",
  bad: "border-bad/30 bg-bad-soft text-bad",
  warn: "border-warn/30 bg-warn-soft text-warn",
  neutral: "border-line-strong bg-paper-deep text-ink-soft",
  andes: "border-andes/30 bg-andes-soft text-andes",
  terra: "border-terra/30 bg-terra-soft text-terra",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em]",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "ok" | "bad" | "andes" | "terra";
  className?: string;
}) {
  const valueTone =
    tone === "ok"
      ? "text-ok"
      : tone === "bad"
        ? "text-bad"
        : tone === "andes"
          ? "text-andes-dark"
          : tone === "terra"
            ? "text-terra-dark"
            : "text-ink";
  return (
    <div
      className={cx(
        "rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card",
        className,
      )}
    >
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
        {label}
      </p>
      <p
        className={cx(
          "mt-1 font-display text-2xl leading-tight sm:text-[26px]",
          valueTone,
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-ink-soft">{hint}</p> : null}
    </div>
  );
}

export function Callout({
  tone = "warn",
  title,
  children,
  className,
}: {
  tone?: "warn" | "bad" | "ok" | "info";
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    warn: "border-warn/25 bg-warn-soft text-warn",
    bad: "border-bad/25 bg-bad-soft text-bad",
    ok: "border-ok/25 bg-ok-soft text-ok",
    info: "border-andes/20 bg-andes-soft/70 text-andes-dark",
  }[tone];
  const Icon =
    tone === "ok" ? CheckIcon : tone === "info" ? ShieldCheckIcon : AlertIcon;
  return (
    <div
      className={cx(
        "flex gap-3 rounded-2xl border px-4 py-3.5 text-sm leading-relaxed",
        styles,
        className,
      )}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">
        {title ? <p className="font-bold">{title}</p> : null}
        <div className={cx(title ? "mt-0.5" : null, "text-ink/85 [&_strong]:font-semibold")}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cx("h-4 w-4 animate-spin", className)}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        opacity="0.2"
      />
      <path
        d="M21 12a9 9 0 00-9-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <code
      className={cx(
        "rounded-md border border-line bg-paper-deep/70 px-1.5 py-0.5 font-mono text-[0.86em] text-ink",
        className,
      )}
    >
      {children}
    </code>
  );
}

export function Disclosure({
  title,
  summary,
  children,
  defaultOpen = false,
  className,
}: {
  title: ReactNode;
  summary?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  return (
    <details
      open={defaultOpen}
      className={cx(
        "group rounded-2xl border border-line bg-card shadow-card",
        className,
      )}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition hover:bg-paper-deep/50 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-display text-lg leading-tight text-ink">
            {title}
          </span>
          {summary ? (
            <span className="mt-0.5 block text-xs text-ink-soft">{summary}</span>
          ) : null}
        </span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-ink-soft transition group-open:rotate-180">
          <ChevronDownIcon className="h-4 w-4" />
        </span>
      </summary>
      <div className="border-t border-line px-4 py-4">{children}</div>
    </details>
  );
}

export function CheckDot({ ok, className }: { ok: boolean; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
        ok ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad",
        className,
      )}
      aria-label={ok ? "Cumple" : "No cumple"}
    >
      {ok ? <CheckIcon className="h-3.5 w-3.5" /> : <span className="text-xs font-bold">×</span>}
    </span>
  );
}
