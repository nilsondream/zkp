import Link from "next/link";
import {
  ArrowRightIcon,
  BookIcon,
  CircuitIcon,
  FingerprintIcon,
  FlaskIcon,
  ShieldCheckIcon,
  TicketIcon,
} from "@/components/Icons";
import {
  Card,
  Container,
  Eyebrow,
  btnPrimary,
  btnSecondary,
} from "@/components/ui";

const STEPS = [
  {
    n: "1",
    icon: TicketIcon,
    title: "Datos del boleto",
    detail:
      "El titular tiene un secreto (witness) y datos públicos: número, atractivo, día, vigencia, etiqueta y clave.",
  },
  {
    n: "2",
    icon: CircuitIcon,
    title: "Circuito R1CS",
    detail:
      "13 restricciones comprueban que la etiqueta corresponde al secreto y que la vigencia está entre 1 y 10 días.",
  },
  {
    n: "3",
    icon: FingerprintIcon,
    title: "Prueba Schnorr",
    detail:
      "Si el circuito se cumple, se genera una prueba de 12 bytes (u, c, z) que no revela el secreto.",
  },
  {
    n: "4",
    icon: ShieldCheckIcon,
    title: "Decisión",
    detail:
      "El verificador acepta o rechaza usando solo los datos públicos y la prueba. El secreto nunca sale del titular.",
  },
];

const ACCESS = [
  {
    href: "/validar",
    icon: ShieldCheckIcon,
    title: "Validar boleto",
    detail:
      "Elige un caso, pulsa Validar y observa el veredicto, la prueba y las restricciones.",
  },
  {
    href: "/casos",
    icon: FlaskIcon,
    title: "Casos adversos",
    detail:
      "Cinco intentos de fraude ejecutados en vivo contra la API real.",
  },
  {
    href: "/modelo",
    icon: BookIcon,
    title: "Cómo funciona",
    detail:
      "Reglas, señales, las 13 restricciones y el protocolo Schnorr explicados.",
  },
];

const EVIDENCE = [
  { href: "/lote", label: "Lote JSON" },
  { href: "/benchmark", label: "Experimentos E1–E4" },
  { href: "/circom", label: "Circom + Groth16" },
  { href: "/r1cs", label: "Inspector R1CS" },
  { href: "/acerca", label: "Acerca del proyecto" },
];

export default function HomePage() {
  return (
    <Container className="space-y-10 py-8 sm:py-10">
      <header className="max-w-3xl">
        <Eyebrow>Algoritmos Avanzados · Grupo 8 · UNSAAC</Eyebrow>
        <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
          Demuestra que un boleto es válido{" "}
          <span className="text-andes">sin revelar tu secreto</span>
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-soft">
          Demostración educativa de circuitos aritméticos y pruebas de
          conocimiento cero aplicada a boletos turísticos del Cusco. Todo lo que
          ves en la interfaz lo calcula la API local en el momento.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href="/validar" className={btnPrimary}>
            <ShieldCheckIcon className="h-4 w-4" />
            Probar un boleto
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <Link href="/casos" className={btnSecondary}>
            <FlaskIcon className="h-4 w-4" />
            Ver casos adversos
          </Link>
        </div>
      </header>

      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl text-ink">Cómo funciona</h2>
          <span className="text-xs text-muted">Cuatro pasos</span>
        </div>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <li key={step.n}>
                <Card className="h-full p-4">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-andes-soft text-andes">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-2xl font-semibold leading-none text-line-strong">
                      {step.n}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg leading-tight text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                    {step.detail}
                  </p>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <h2 className="font-display text-2xl text-ink">Recorre la demo</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {ACCESS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="group block">
                <Card className="h-full p-5 transition group-hover:border-andes/50 group-hover:shadow-float">
                  <p className="flex items-center justify-between gap-2 font-display text-lg font-semibold text-ink group-hover:text-andes">
                    <span className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-andes" />
                      {item.title}
                    </span>
                    <ArrowRightIcon className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-andes" />
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {item.detail}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
          Evidencia y respaldo
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EVIDENCE.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-andes/50 hover:text-andes"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </section>
    </Container>
  );
}
