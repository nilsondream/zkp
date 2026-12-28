import Link from "next/link";
import { Container, btnPrimary, btnSecondary } from "@/components/ui";
import { TicketIcon } from "@/components/Icons";

export default function NotFound() {
  return (
    <Container className="py-20">
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-line-strong bg-card/70 px-6 py-12 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-andes-soft text-andes-dark">
          <TicketIcon className="h-7 w-7" />
        </span>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-terra-dark">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-4xl leading-tight text-ink">
          Este boleto no existe
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          La página que buscas no forma parte del laboratorio. Puedes volver al
          inicio o ir directamente a la validación interactiva.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/" className={btnPrimary}>
            Volver al inicio
          </Link>
          <Link href="/validar" className={btnSecondary}>
            Ir a validar
          </Link>
        </div>
      </div>
    </Container>
  );
}
