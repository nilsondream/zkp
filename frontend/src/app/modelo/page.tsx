import type { ReactNode } from "react";
import Link from "next/link";
import {
  Badge,
  Callout,
  Card,
  Container,
  EducationalWarning,
  Eyebrow,
  Mono,
  PageIntro,
  SectionHeading,
  StatCard,
  btnPrimary,
  btnSecondary,
} from "@/components/ui";
import { CircuitIcon, FingerprintIcon, LayersIcon, LockIcon, ShieldCheckIcon, TicketIcon } from "@/components/Icons";

const SIGNALS = [
  { name: "one", group: "Constante", role: "Señal fija igual a 1", type: "constante" },
  { name: "ticket_id", group: "Pública", role: "Número del boleto", type: "1..99 999 999" },
  { name: "attraction_code", group: "Pública", role: "Atractivo turístico", type: "1..99" },
  { name: "issue_day", group: "Pública", role: "Día del año de emisión", type: "1..365" },
  { name: "validity_days", group: "Pública", role: "Días de vigencia", type: "0..20 (el circuito exige 1..10)" },
  { name: "public_tag", group: "Pública", role: "Etiqueta algebraica del boleto", type: "0..p−1" },
  { name: "secret", group: "Privada", role: "Secreto del titular (witness)", type: "1..2 000 000" },
  { name: "range_1", group: "Auxiliar", role: "Primer factor (v − 1)", type: "calculada" },
  { name: "range_2 … range_9", group: "Auxiliar", role: "Productos parciales ∏(v − i)", type: "calculadas" },
  { name: "range_10", group: "Auxiliar", role: "Producto completo; debe ser 0", type: "calculada" },
];

const CONSTRAINTS = [
  {
    n: "01",
    name: "witness_identity",
    formula: "secret · 1 = secret",
    why: "Copia explícita del witness en la señal privada. Hace visible la asignación completa.",
  },
  {
    n: "02",
    name: "ticket_tag",
    formula: "1 · (secret + 7·ticket_id + 11·attraction_code + 13·issue_day + 17·validity_days) = public_tag",
    why: "Autenticidad: solo quien conoce el secreto puede producir la etiqueta pública del boleto.",
  },
  {
    n: "03",
    name: "range_init",
    formula: "(validity_days − 1) · 1 = range_1",
    why: "Inicia el producto de los diez factores del polinomio de rango.",
  },
  {
    n: "04–12",
    name: "range_step_2 … range_step_10",
    formula: "range_{k−1} · (validity_days − k) = range_k,  para k = 2..10",
    why: "Acumula el producto ∏_{i=1}^{10} (v − i) en diez pasos de grado 2.",
  },
  {
    n: "13",
    name: "range_check",
    formula: "range_10 · 1 = 0",
    why: "Como el campo es un dominio de integridad, el producto es cero si y solo si v ∈ {1,…,10}.",
  },
];

export default function ModeloPage() {
  return (
    <>
      <PageIntro
        eyebrow="Modelo y correspondencia"
        title={
          <>
            De la regla turística a la{" "}
            <span className="text-andes">restricción aritmética</span>
          </>
        }
        description="Esta página documenta el modelo completo: qué significa un boleto válido, qué señales existen, cómo se traduce cada regla a R1CS, cómo encaja Schnorr con Fiat–Shamir y qué simplificaciones usa el circuito Circom."
      >
        <div className="flex flex-wrap gap-2 pt-2">
          <Link href="/r1cs" className={btnPrimary}>
            <CircuitIcon className="h-4 w-4" /> Inspeccionar R1CS
          </Link>
          <Link href="/circom" className={btnSecondary}>
            Ver Circom + Groth16
          </Link>
        </div>
      </PageIntro>

      <Container className="py-10 sm:py-12">
        <div className="grid gap-3 sm:grid-cols-4">
          <StatCard label="Campo finito" value="2³¹ − 1" hint="primo de Mersenne · p = 2 147 483 647" tone="andes" />
          <StatCard label="Restricciones Python" value="13" hint="52 coeficientes no nulos" />
          <StatCard label="Señales" value="17" hint="1 constante + 5 públicas + 1 privada + 10 auxiliares" />
          <StatCard label="Prueba Schnorr" value="12 B" hint="tres enteros sin signo de 32 bits" tone="terra" />
        </div>

        <section className="mt-12">
          <SectionHeading
            eyebrow="Reglas de negocio"
            title="¿Cuándo es válido un boleto?"
            description="El control de acceso debe aceptar exactamente los boletos auténticos y vigentes, y rechazar cualquier otro, sin aprender el secreto del titular."
          />
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Card className="p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-andes-soft text-andes-dark">
                <TicketIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-display text-xl text-ink">R1 · Autenticidad</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                El boleto es auténtico si su etiqueta pública coincide con la
                combinación lineal del secreto y de los datos impresos:
              </p>
              <p className="mt-2 rounded-lg bg-paper px-2.5 py-2 font-mono text-[11.5px] leading-relaxed text-ink">
                public_tag = secret + 7·ticket_id + 11·attraction_code +
                13·issue_day + 17·validity_days (mod p)
              </p>
            </Card>
            <Card className="p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-terra-soft text-terra-dark">
                <LayersIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-display text-xl text-ink">R2 · Vigencia</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                La vigencia declarada debe ser un entero entre 1 y 10 días. Un
                boleto con 0, 11 o más días se rechaza aunque su etiqueta esté
                bien calculada.
              </p>
              <p className="mt-2 rounded-lg bg-paper px-2.5 py-2 font-mono text-[11.5px] leading-relaxed text-ink">
                1 ≤ validity_days ≤ 10 ⟺ ∏<sub>i=1</sub>
                <sup>10</sup>(validity_days − i) = 0
              </p>
            </Card>
            <Card className="p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-warn">
                <FingerprintIcon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-display text-xl text-ink">R3 · Conocimiento</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                El prover demuestra que conoce el secreto que abre la clave
                pública h = g<sup>secret</sup> mod p, sin revelarlo, mediante
                una prueba Schnorr ligada al contexto.
              </p>
              <p className="mt-2 rounded-lg bg-paper px-2.5 py-2 font-mono text-[11.5px] leading-relaxed text-ink">
                h = g<sup>x</sup> mod p · c = H(u ‖ h ‖ contexto) mod Q · g
                <sup>z</sup> = u · h<sup>c</sup> mod p
              </p>
            </Card>
          </div>
          <Callout tone="info" className="mt-4" title="Decisión final = R1 ∧ R2 ∧ R3">
            El circuito comprueba R1 y R2; solo si ambas se cumplen se genera
            la prueba Schnorr que acredita R3. El verificador acepta únicamente
            si el circuito es válido y la prueba verifica para la clave pública
            y el contexto recibidos. Basta un fallo para rechazar.
          </Callout>
        </section>

        <section className="mt-14">
          <SectionHeading
            eyebrow="Señales"
            title="17 señales en el sistema R1CS"
            description="La asignación z asigna un elemento del campo a cada señal. Las señales públicas las conoce el verificador; la privada solo el prover. public_key no es una señal del circuito: se usa después, en Schnorr."
          />
          <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-card">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead className="bg-paper-deep text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                <tr className="border-b border-line">
                  <th className="px-4 py-3">Señal</th>
                  <th className="px-4 py-3">Grupo</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Dominio / origen</th>
                </tr>
              </thead>
              <tbody>
                {SIGNALS.map((signal) => (
                  <tr key={signal.name} className="border-b border-line/70 last:border-b-0">
                    <td className="px-4 py-2.5 font-mono text-[11.5px] font-semibold text-ink">
                      {signal.name}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge
                        tone={
                          signal.group === "Pública"
                            ? "andes"
                            : signal.group === "Privada"
                              ? "terra"
                              : signal.group === "Auxiliar"
                                ? "warn"
                                : "neutral"
                        }
                      >
                        {signal.group}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-ink-soft">{signal.role}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-ink-soft">
                      {signal.type}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-14">
          <SectionHeading
            eyebrow="Sistema R1CS"
            title="Las 13 restricciones del modelo Python"
            description="Cada fila es una ecuación (A·z)·(B·z) = C·z sobre el campo p. El witness incluye secret y los productos parciales range_k, que se calculan determinísticamente a partir de validity_days."
          />
          <div className="mt-5 space-y-2.5">
            {CONSTRAINTS.map((row) => (
              <div
                key={row.n}
                className="grid gap-2 rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card sm:grid-cols-[64px_minmax(0,180px)_minmax(0,1fr)]"
              >
                <span className="font-display text-2xl leading-none text-line-strong">
                  {row.n}
                </span>
                <span className="font-mono text-[12px] font-bold text-andes-dark">
                  {row.name}
                </span>
                <div>
                  <p className="break-words font-mono text-[11.5px] leading-relaxed text-ink">
                    {row.formula}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {row.why}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <Callout tone="ok" className="mt-4" title="¿Por qué el producto se anula solo en 1..10?">
            En un campo finito no hay divisores de cero: un producto es 0 si y
            solo si alguno de sus factores es 0. Los factores son (v − 1),
            (v − 2), …, (v − 10). Para v = 10 se anula el último; para v = 11
            ningún factor es múltiplo de p (los factores son 1..10), así que
            range_10 ≠ 0 y <Mono>range_check</Mono> falla. Lo mismo ocurre con
            v = 0 o cualquier valor fuera del rango.
          </Callout>
        </section>

        <section className="mt-14 grid gap-6 lg:grid-cols-2">
          <div>
            <Eyebrow tone="terra">Protocolo Schnorr</Eyebrow>
            <h2 className="mt-1.5 font-display text-3xl leading-tight text-ink">
              Prueba de conocimiento del secreto
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Schnorr es el esquema clásico de conocimiento cero para demostrar
              conocimiento de un logaritmo discreto. La variante no interactiva
              sustituye el reto del verificador por un hash (transformación de
              Fiat–Shamir).
            </p>
            <div className="mt-4 space-y-2.5">
              <Step n="1" title="Parámetros públicos">
                p = 2³¹ − 1, g = 5, Q = p − 1. La clave pública es h = g
                <sup>x</sup> mod p y el contexto es{" "}
                <Mono>CUSCO|ticket=…|attraction=…|day=…</Mono>.
              </Step>
              <Step n="2" title="Compromiso">
                El prover elige r al azar y publica u = g<sup>r</sup> mod p.
              </Step>
              <Step n="3" title="Reto Fiat–Shamir">
                c = SHA-256(u ‖ h ‖ contexto) interpretado como entero, módulo
                Q.
              </Step>
              <Step n="4" title="Respuesta">
                z = r + c·x mod Q. La prueba es el triple (u, c, z).
              </Step>
              <Step n="5" title="Verificación">
                Se recalcula c′ = H(u ‖ h ‖ contexto) y se comprueba c′ = c y g
                <sup>z</sup> ≡ u · h<sup>c</sup> (mod p).
              </Step>
            </div>
            <Callout tone="warn" className="mt-4" title="Parámetros deliberadamente pequeños">
              Q = p − 1 no es primo y no se garantiza el orden del subgrupo
              generado por g = 5. Esto es aceptable solo como prototipo
              docente; un sistema real usaría un grupo de orden primo grande.
            </Callout>
          </div>

          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <ShieldCheckIcon className="h-5 w-5 text-andes" />
                <h3 className="font-display text-xl text-ink">
                  Simulador HVZK: la otra cara
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                La propiedad de honestidad verificadora de conocimiento cero
                (HVZK) dice que, sin conocer el secreto, se puede simular un
                transcript que un verificador aceptaría si el reto se fijara de
                antemano. El prototipo lo demuestra así:
              </p>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-ink-soft">
                <li>
                  El simulador elige z y c, y despeja{" "}
                  <Mono>u = g^z · (h^c)^(−1) mod p</Mono>.
                </li>
                <li>
                  El transcript (u, c, z) satisface la ecuación{" "}
                  <Mono>g^z = u·h^c</Mono>.
                </li>
                <li>
                  Pero c no es el hash de (u, h, contexto), así que{" "}
                  <Mono>verify</Mono> rechaza el transcript: no es una prueba
                  real.
                </li>
              </ol>
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                En la interfaz, el simulador se muestra al lado de la prueba
                real para comparar las tres comprobaciones: reto Fiat–Shamir,
                ecuación y verificación completa. En los casos «prueba alterada»
                y «contexto alterado» se ve el fallo simétrico.
              </p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <LockIcon className="h-5 w-5 text-terra" />
                <h3 className="font-display text-xl text-ink">
                  Correspondencia con Circom
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                <Mono>ticket.circom</Mono> replica la misma relación sobre el
                campo escalar de BN254: 5 entradas públicas, 1 privada y el
                mismo producto de rango. Al compilar, el optimizador de Circom
                reduce el sistema a 11 restricciones y 16 wires, frente a las 13
                filas explícitas del modelo Python.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-line bg-paper px-2 py-2.5">
                  <p className="font-display text-2xl text-andes-dark">5</p>
                  <p className="text-[10.5px] text-muted">entradas públicas</p>
                </div>
                <div className="rounded-xl border border-line bg-paper px-2 py-2.5">
                  <p className="font-display text-2xl text-terra-dark">1</p>
                  <p className="text-[10.5px] text-muted">entrada privada</p>
                </div>
                <div className="rounded-xl border border-line bg-paper px-2 py-2.5">
                  <p className="font-display text-2xl text-ink">11</p>
                  <p className="text-[10.5px] text-muted">restricciones compiladas</p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                La etiqueta y los datos están acotados para que{" "}
                <Mono>public_tag</Mono> nunca reduzca módulo p en Python, de modo
                que los enteros coinciden con la evaluación en BN254. El
                verificador Groth16 se ejecuta con <Mono>snarkjs</Mono> desde la
                API.
              </p>
              <Link
                href="/circom"
                className="mt-3 inline-flex text-xs font-bold text-andes transition hover:text-andes-dark"
              >
                Ver artefactos y verificar prueba →
              </Link>
            </Card>
          </div>
        </section>

        <section className="mt-14">
          <SectionHeading
            eyebrow="Complejidad"
            title="Qué cuesta cada operación"
            description="El circuito es pequeño a propósito; estas cotas permiten comparar la evaluación directa, el evaluador R1CS y la prueba Schnorr en los experimentos."
          />
          <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-card">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead className="bg-paper-deep text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                <tr className="border-b border-line">
                  <th className="px-4 py-3">Operación</th>
                  <th className="px-4 py-3">Tiempo</th>
                  <th className="px-4 py-3">Espacio</th>
                  <th className="px-4 py-3">Observación</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Etiqueta / validación directa", "O(1)", "O(1)", "Fórmula cerrada, sin construir filas"],
                  ["Construcción R1CS", "O(m)", "O(m)", "m = 13 restricciones"],
                  ["Evaluación R1CS", "O(m · k̄)", "O(m)", "k̄ ≈ 4 coeficientes no nulos por fila; 52 en total"],
                  ["Witness de rango", "O(10)", "O(10)", "10 productos parciales"],
                  ["Schnorr prove / verify", "O(log Q)", "O(1)", "Exponenciaciones modulares; Q ≈ 2³¹"],
                  ["Generación de dataset", "O(n)", "O(n)", "Reproducible con semilla"],
                ].map(([op, time, space, note]) => (
                  <tr key={op} className="border-b border-line/70 last:border-b-0">
                    <td className="px-4 py-2.5 font-semibold text-ink">{op}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-andes-dark">{time}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-ink-soft">{space}</td>
                    <td className="px-4 py-2.5 text-ink-soft">{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-14">
          <SectionHeading
            eyebrow="Limitaciones"
            title="Qué NO promete este modelo"
            description="Declararlas es parte del diseño: el prototipo sirve para aprender cómo se construye y verifica un circuito, no para desplegarse en taquillas reales."
          />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              ["Etiqueta lineal", "Un atacante con varias etiquetas podría plantear un sistema de ecuaciones para intentar recuperar el secreto. La etiqueta no es un hash."],
              ["Grupo Schnorr pequeño", "p = 2³¹ − 1 es vulnerable a logaritmo discreto por fuerza bruta o baby-step giant-step. Q = p − 1 tampoco es primo."],
              ["Ceremonia local", "La clave de prueba Groth16 se genera localmente sin ceremonia multi-partícipe; no hay seguridad de producción."],
              ["Sin identidad ni revocación", "El circuito no modela quién es el titular ni una lista de boletos revocados; solo autenticidad y vigencia."],
              ["Simulación en servidor", "En la interfaz web, prover y verificador se simulan en el mismo backend local: el secreto viaja en la solicitud para construir el witness, aunque no se registra ni se persiste. La prueba Schnorr no lo contiene; la traza R1CS didáctica se enmascara en la interfaz."],
              ["Solo Cusco / un atractivo por boleto", "El prototipo valida un boleto con un código de atractivo; no modela circuitos multi-atractivo ni precios."],
            ].map(([title, text]) => (
              <div key={title} className="rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card">
                <p className="text-sm font-bold text-ink">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{text}</p>
              </div>
            ))}
          </div>
          <EducationalWarning className="mt-5" />
        </section>
      </Container>
    </>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-card">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-andes text-xs font-bold text-white">
        {n}
      </span>
      <div>
        <p className="text-sm font-bold text-ink">{title}</p>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-soft">{children}</p>
      </div>
    </div>
  );
}
