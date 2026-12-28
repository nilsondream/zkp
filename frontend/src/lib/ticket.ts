import type { Algorithm, TicketPayload } from "./types";

export type InputMode = "coherente" | "recibido";

export interface TicketFormState {
  mode: InputMode;
  secret: string;
  ticket_id: string;
  attraction_code: string;
  issue_day: string;
  validity_days: string;
  public_tag: string;
  public_key: string;
  algorithm: Algorithm;
  with_simulation: boolean;
}

export const DEMO_TAG = 141897517;
export const DEMO_PUBLIC_KEY = 1178774112;
export const DEMO_SECRET = 73129;

export const DEFAULT_FORM: TicketFormState = {
  mode: "coherente",
  secret: String(DEMO_SECRET),
  ticket_id: "20260081",
  attraction_code: "1",
  issue_day: "280",
  validity_days: "10",
  public_tag: "",
  public_key: "",
  algorithm: "r1cs",
  with_simulation: true,
};

export interface Preset {
  id: string;
  label: string;
  hint: string;
  tone: "ok" | "bad" | "warn";
  apply: (form: TicketFormState) => TicketFormState;
}

export const PRESETS: Preset[] = [
  {
    id: "valido",
    label: "Boleto válido",
    hint: "Caso base: circuito y prueba correctos.",
    tone: "ok",
    apply: (form) => ({
      ...form,
      mode: "coherente",
      secret: "73129",
      ticket_id: "20260081",
      attraction_code: "1",
      issue_day: "280",
      validity_days: "10",
      public_tag: "",
      public_key: "",
      with_simulation: true,
    }),
  },
  {
    id: "secreto_alterado",
    label: "Secreto incorrecto",
    hint: "Presenta el tag y la clave originales con secreto +1.",
    tone: "bad",
    apply: (form) => ({
      ...form,
      mode: "recibido",
      secret: "73130",
      ticket_id: "20260081",
      attraction_code: "1",
      issue_day: "280",
      validity_days: "10",
      public_tag: String(DEMO_TAG),
      public_key: String(DEMO_PUBLIC_KEY),
      with_simulation: true,
    }),
  },
  {
    id: "vigencia_11",
    label: "Vigencia fuera de rango (11 días)",
    hint: "La etiqueta se recalcula, pero falla la restricción de rango (1..10).",
    tone: "bad",
    apply: (form) => ({
      ...form,
      mode: "coherente",
      secret: "73129",
      ticket_id: "20260081",
      attraction_code: "1",
      issue_day: "280",
      validity_days: "11",
      public_tag: "",
      public_key: "",
      with_simulation: true,
    }),
  },
  {
    id: "tag_alterado",
    label: "Etiqueta alterada",
    hint: "La etiqueta pública no corresponde al secreto presentado.",
    tone: "bad",
    apply: (form) => ({
      ...form,
      mode: "recibido",
      secret: "73129",
      ticket_id: "20260081",
      attraction_code: "1",
      issue_day: "280",
      validity_days: "10",
      public_tag: String(DEMO_TAG + 1),
      public_key: String(DEMO_PUBLIC_KEY),
      with_simulation: true,
    }),
  },
  {
    id: "clave_alterada",
    label: "Clave pública alterada",
    hint: "Circuito válido, pero la prueba Schnorr no verifica.",
    tone: "warn",
    apply: (form) => ({
      ...form,
      mode: "recibido",
      secret: "73129",
      ticket_id: "20260081",
      attraction_code: "1",
      issue_day: "280",
      validity_days: "10",
      public_tag: String(DEMO_TAG),
      public_key: String(DEMO_PUBLIC_KEY + 1),
      with_simulation: true,
    }),
  },
];

function toInteger(raw: string, field: string): number | string {
  const text = raw.trim();
  if (!text) return `El campo ${field} es obligatorio.`;
  if (!/^-?\d+$/.test(text)) return `El campo ${field} debe ser un número entero.`;
  const value = Number(text);
  if (!Number.isSafeInteger(value)) return `El campo ${field} está fuera de rango.`;
  return value;
}

export type ParsedForm =
  | { ok: true; payload: TicketPayload; key: string }
  | { ok: false; error: string; key: string };

/** Convierte el formulario en el cuerpo JSON que espera la API. */
export function parseTicketForm(form: TicketFormState): ParsedForm {
  const secret = toInteger(form.secret, "secreto");
  const ticketId = toInteger(form.ticket_id, "boleto");
  const attraction = toInteger(form.attraction_code, "atractivo");
  const issueDay = toInteger(form.issue_day, "día de emisión");
  const validity = toInteger(form.validity_days, "vigencia");

  const errors = [secret, ticketId, attraction, issueDay, validity].filter(
    (value): value is string => typeof value === "string",
  );
  if (errors.length > 0) {
    return { ok: false, error: errors.join(" "), key: "invalid:" + form.mode };
  }

  let publicTag: number | null = null;
  let publicKey: number | null = null;

  if (form.mode === "recibido") {
    const tag = toInteger(form.public_tag, "tag público");
    if (typeof tag === "string") {
      return {
        ok: false,
        error: tag,
        key: "invalid:" + form.public_tag + ":" + form.public_key,
      };
    }
    publicTag = tag;

    if (form.public_key.trim() !== "") {
      const key = toInteger(form.public_key, "clave pública");
      if (typeof key === "string") {
        return {
          ok: false,
          error: key,
          key: "invalid:" + form.public_tag + ":" + form.public_key,
        };
      }
      publicKey = key;
    }
  }

  const payload: TicketPayload = {
    secret: secret as number,
    ticket_id: ticketId as number,
    attraction_code: attraction as number,
    issue_day: issueDay as number,
    validity_days: validity as number,
    public_tag: publicTag,
    public_key: publicKey,
    algorithm: form.algorithm,
    with_simulation: form.with_simulation,
  };
  return { ok: true, payload, key: JSON.stringify(payload) };
}

export function describeConstraint(name: string): string {
  if (name === "ticket_tag") {
    return "La etiqueta pública debe ser igual a la combinación lineal del witness.";
  }
  if (name === "range_check") {
    return "El producto ∏(v − i) para i = 1..10 debe ser cero: la vigencia pertenece a 1..10.";
  }
  return "Restricción auxiliar de multiplicación o de cómputo del rango.";
}
