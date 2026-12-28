export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function fmtInt(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return Math.round(value).toLocaleString("es-PE");
}

export function fmtMs(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  if (value >= 100) return `${value.toFixed(1)} ms`;
  if (value >= 1) return `${value.toFixed(2)} ms`;
  if (value >= 0.01) return `${value.toFixed(3)} ms`;
  return `${value.toFixed(4)} ms`;
}

export function fmtUs(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  if (value >= 1000) return `${value.toFixed(1)} ms`;
  return `${value.toFixed(2)} µs`;
}

export function fmtBytes(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(2)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} kB`;
  return `${fmtInt(value)} B`;
}

export function fmtPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `${(value * 100).toFixed(1)} %`;
}

export function fmtNumber(
  value: number | string | null | undefined,
  digits?: number,
): string {
  if (value === null || value === undefined || value === "") return "—";
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) return String(value);
  if (digits !== undefined) return numeric.toFixed(digits);
  if (Number.isInteger(numeric)) return fmtInt(numeric);
  if (Math.abs(numeric) >= 1) return numeric.toFixed(2);
  if (Math.abs(numeric) >= 0.01) return numeric.toFixed(3);
  return numeric.toFixed(4);
}

export function downloadText(
  filename: string,
  content: string,
  type = "text/plain;charset=utf-8",
): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function rowsToCsv(
  rows: Record<string, unknown>[],
  fields: string[],
): string {
  const escape = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    if (/[",\n\r]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  };
  const lines = [fields.map(escape).join(",")];
  for (const row of rows) {
    lines.push(fields.map((field) => escape(row[field])).join(","));
  }
  return lines.join("\r\n");
}

export function truncateMiddle(value: string, max = 34): string {
  if (value.length <= max) return value;
  const head = Math.ceil((max - 1) / 2);
  const tail = Math.floor((max - 1) / 2);
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function rangeLabel(days: number): string {
  if (days >= 1 && days <= 10) return "vigencia valida";
  return "fuera de rango";
}

export function attractionTitle(code: number): string {
  return `Atractivo turistico N.º ${code}`;
}
