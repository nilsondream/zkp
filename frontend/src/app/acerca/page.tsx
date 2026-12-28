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
} from "@/components/ui";
import {
  BookIcon,
  CircuitIcon,
  CodeIcon,
  FlaskIcon,
  LayersIcon,
  LockIcon,
  ShieldCheckIcon,
  TerminalIcon,
} from "@/components/Icons";

const ENDPOINTS = [
  ["GET", "/api/health", "Estado del servicio, campo y algoritmos disponibles."],
  ["GET", "/api/demo", "Instancia demo sin el secreto (solo datos públicos y contexto)."],
  ["POST", "/api/tickets/preview", "Deriva tag, clave pública y contexto según el modo de entrada."],
  ["POST", "/api/tickets/validate", "Circuito → prueba Schnorr → decisión, con simulador HVZK opcional."],
  ["POST", "/api/r1cs/inspect", "Construye el R1CS, evalúa las 13 filas y devuelve la asignación."],
  ["GET", "/api/cases", "Catálogo de los cinco casos adversos."],
  ["POST", "/api/cases/run-all", "Ejecuta los cinco casos y devuelve veredictos y evidencia."],
  ["POST", "/api/cases/{case_id}", "Ejecuta un caso adverso individual."],
  ["GET", "/api/benchmark/baseline", "Resumen del CSV experimental incluido en el repositorio."],
  ["POST", "/api/benchmark/run", "Re-ejecuta E1–E4 en vivo con tamaños, repeticiones y semilla."],
  ["GET", "/api/circom/status", "Estado de artefactos, herramientas, prueba y clave de verificación."],
  ["POST", "/api/circom/verify", "Ejecuta snarkjs groth16 verify sobre los artefactos locales."],
  ["GET", "/api/batch/example", "Genera un lote JSON reproducible."],
  ["POST", "/api/batch/validate", "Valida por lote un archivo JSON (multipart, máx. 5 MB / 2 000 instancias)."],
];

const PAGES = [
  ["/", "Inicio", "Resumen del flujo, ecuaciones y accesos al laboratorio."],
  ["/validar", "Validación", "Formulario interactivo con presets, vista previa, pipeline y evidencia."],
  ["/casos", "Casos adversos", "Los cinco casos ejecutados en vivo, con detalle del caso seleccionado."],
  ["/r1cs", "Inspector R1CS", "Matriz evaluada, asignación de señales y witness enmascarado."],
  ["/modelo", "Modelo", "Reglas, señales, 13 restricciones, Schnorr, Circom y limitaciones."],
  ["/lote", "Lote", "Carga de JSON, ejemplo descargable y resumen por instancia."],
  ["/benchmark", "Experimentos", "Línea base y ejecución en vivo de E1–E4 con gráficos SVG."],
  ["/circom", "Circom", "Artefactos Groth16, código fuente y verificación con snarkjs."],
  ["/acerca", "Acerca", "Esta página: alcance, arquitectura, API y honestidad académica."],
];

export default function AcercaPage() {
  return (
    <>
      <PageIntro
        eyebrow="Acerca del prototipo"
        title={
          <>
            Un puente entre la teoría ZK y una{" "}
            <span className="text-andes">validación verificable</span>
          </>
        }
        description="Boleto Cusco ZK es el proyecto del Grupo 8 de Algoritmos Avanzados (UNSAAC, semestre 2026-II). Implementa un circuito aritmético sencillo, dos evaluadores equivalentes, una prueba Schnorr educativa, una integración real con Circom/Groth16 y esta interfaz web para explorarlos."
      />

      <Container className="py-8 sm:py-10">
        <div className="grid gap-3 sm:grid-cols-4">
          <StatCard label="Restricciones R1CS" value="13" hint="52 coeficientes no nulos" tone="andes" />
          <StatCard label="Pruebas automatizadas" value="88" hint="62 del núcleo + 26 de la API" tone="ok" />
          <StatCard label="Endpoints REST" value="14" hint="documentados en /docs" tone="terra" />
          <StatCard label="Páginas web" value="9" hint="todas consumen la API real" />
        </div>

        <section className="mt-12 grid gap-4 lg:grid-cols-2">
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="h-5 w-5 text-ok" />
              <h2 className="font-display text-2xl text-ink">Qué sí es</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ok" />
                Un prototipo funcional de circuitos aritméticos: la etiqueta
                lineal y la vigencia 1..10 se comprueban con 13 restricciones
                R1CS y con una evaluación directa equivalente.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ok" />
                Una prueba Schnorr con Fiat–Shamir ligada al contexto del
                boleto, más un simulador HVZK que muestra por qué la ecuación
                sola no basta.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ok" />
                Cinco casos adversos ejecutables, experimentos E1–E4
                reproducibles y una integración Circom + Groth16 verificada con
                snarkjs en local.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ok" />
                Una interfaz Next.js que solo presenta y llama a la API; toda
                la lógica algorítmica permanece en los módulos Python del
                backend.
              </li>
            </ul>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <LockIcon className="h-5 w-5 text-bad" />
              <h2 className="font-display text-2xl text-ink">Qué no es</h2>
            </div>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                No es un sistema para boletos reales: el grupo Schnorr es
                pequeño (p = 2³¹ − 1), Q no es primo y la etiqueta lineal no
                ofrece seguridad criptográfica real.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                No hay despliegue en producción, base de datos, cuentas de
                usuario, pagos ni cadena de bloques. La ceremonia Groth16 es
                local y de un participante.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                No modela identidad del titular, revocación de boletos,
                múltiples atractivos por boleto ni precios.
              </li>
              <li className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bad" />
                Prover y verificador se simulan en el mismo backend local: el
                secreto viaja en la solicitud para construir el witness y no se
                registra ni se persiste. La prueba Schnorr resultante no lo
                contiene; las respuestas incluyen además la traza R1CS didáctica
                para poder inspeccionarla en la interfaz.
              </li>
            </ul>
          </Card>
        </section>

        <section className="mt-12">
          <SectionHeading
            eyebrow="Arquitectura"
            title="Tres capas con una frontera estricta"
            description="El frontend no reimplementa ninguna operación criptográfica ni aritmética. Prueba de ello es que la API puede usarse por separado desde /docs o con curl y todos los resultados coinciden."
          />
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            <Card className="border-andes/30 p-5">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-andes-soft text-andes-dark">
                  <LayersIcon className="h-5 w-5" />
                </span>
                <Badge tone="andes">Capa 1</Badge>
              </div>
              <h3 className="mt-3 font-display text-xl text-ink">
                Frontend · Next.js 16
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                App Router, React 19 y Tailwind CSS 4. Las páginas de cliente
                consumen <Mono>/api/backend/*</Mono>; un rewrite de Next
                reenvía al backend en <Mono>127.0.0.1:8000</Mono> sin CORS.
                Los gráficos son SVG propios, sin librerías de charting.
              </p>
              <p className="mt-2 font-mono text-[11px] text-ink-soft">
                zkp/frontend/src/app/*
              </p>
            </Card>
            <Card className="border-terra/30 p-5">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-terra-soft text-terra-dark">
                  <TerminalIcon className="h-5 w-5" />
                </span>
                <Badge tone="terra">Capa 2</Badge>
              </div>
              <h3 className="mt-3 font-display text-xl text-ink">
                API · FastAPI + Pydantic
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                Adaptador HTTP sin lógica criptográfica propia. Valida
                entradas, serializa resultados, limita lotes a 5 MB y 2 000
                instancias, y ejecuta snarkjs mediante subprocess con timeout.
                Documentación interactiva en <Mono>/docs</Mono>.
              </p>
              <p className="mt-2 font-mono text-[11px] text-ink-soft">
                zkp/backend/api/&#123;app,services,schemas&#125;.py
              </p>
            </Card>
            <Card className="border-gold/40 p-5">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-soft text-warn">
                  <CircuitIcon className="h-5 w-5" />
                </span>
                <Badge tone="warn">Capa 3</Badge>
              </div>
              <h3 className="mt-3 font-display text-xl text-ink">
                Núcleo · Python sin dependencias
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                <Mono>circuit.py</Mono>, <Mono>instances.py</Mono>,{" "}
                <Mono>zk_schnorr.py</Mono>, <Mono>pipeline.py</Mono> y{" "}
                <Mono>benchmark.py</Mono>. Conserva la CLI original y sus
                pruebas; la API solo los importa.
              </p>
              <p className="mt-2 font-mono text-[11px] text-ink-soft">
                zkp/backend/*.py
              </p>
            </Card>
          </div>
          <div className="mt-3 rounded-2xl border border-line bg-card px-4 py-3.5 text-xs leading-relaxed text-ink-soft">
            <strong className="text-ink">Flujo de una validación:</strong>{" "}
            navegador → <Mono>POST /api/backend/tickets/validate</Mono> (Next
            rewrite) → <Mono>POST http://127.0.0.1:8000/api/tickets/validate</Mono>{" "}
            (FastAPI) → <Mono>pipeline.validate_instance</Mono> →{" "}
            <Mono>circuit.validate_with</Mono> → <Mono>zk_schnorr.prove</Mono> /{" "}
            <Mono>verify</Mono> → respuesta JSON. El frontend solo dibuja la
            respuesta.
          </div>
        </section>

        <section className="mt-12 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <Eyebrow>Ejecución local</Eyebrow>
            <h2 className="mt-1.5 font-display text-3xl leading-tight text-ink">
              Cómo se levanta el prototipo
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              La defensa está pensada para ejecutarse en local. Los scripts de
              la carpeta <Mono>zkp/</Mono> inician backend y frontend; también
              pueden lanzarse por separado.
            </p>
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-andes">
                  Desarrollo (turbopack + uvicorn --reload)
                </p>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-[#141c26] px-3.5 py-3 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
{`cd zkp
powershell -ExecutionPolicy Bypass -File .\\run-dev.ps1`}
                </pre>
              </div>
              <div className="rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-terra-dark">
                  Producción local (next build + next start)
                </p>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-[#141c26] px-3.5 py-3 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
{`cd zkp
powershell -ExecutionPolicy Bypass -File .\\run-prod.ps1`}
                </pre>
              </div>
              <div className="rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-soft">
                  Pruebas (núcleo + API + integración Circom)
                </p>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-[#141c26] px-3.5 py-3 font-mono text-[11px] leading-relaxed text-[#d8e2ea]">
{`cd zkp/backend
$env:RUN_CIRCOM="1"
python -m unittest discover -s tests -v`}
                </pre>
              </div>
            </div>
            <Callout tone="info" className="mt-4" title="Requisitos">
              Python 3.10+ con <Mono>requirements-api.txt</Mono> (FastAPI,
              Uvicorn, python-multipart, httpx) y Node.js con pnpm para el
              frontend. Circom y snarkjs solo son necesarios para reconstruir
              artefactos o verificar la prueba Groth16; el resto funciona sin
              ellos.
            </Callout>
          </div>

          <div>
            <Eyebrow tone="terra">Superficie de la API</Eyebrow>
            <h2 className="mt-1.5 font-display text-3xl leading-tight text-ink">
              14 endpoints, un solo contrato
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Todos devuelven JSON salvo la redirección de la raíz a{" "}
              <Mono>/docs</Mono>. Los errores de validación de esquema son HTTP
              422; los lotes mal formados devuelven HTTP 400; un caso
              inexistente devuelve HTTP 404.
            </p>
            <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-card">
              <div className="max-h-[490px] overflow-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                  <caption className="sr-only">Endpoints de la API FastAPI</caption>
                  <thead className="sticky top-0 z-10 bg-paper-deep text-[10px] font-bold uppercase tracking-[0.1em] text-ink-soft">
                    <tr className="border-b border-line">
                      <th className="px-3 py-2.5">Método</th>
                      <th className="px-3 py-2.5">Ruta</th>
                      <th className="px-3 py-2.5">Uso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ENDPOINTS.map(([method, route, description]) => (
                      <tr key={route + method} className="border-b border-line/65 last:border-b-0">
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-block rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              method === "GET"
                                ? "bg-andes-soft text-andes-dark"
                                : "bg-terra-soft text-terra-dark"
                            }`}
                          >
                            {method}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] font-semibold text-ink">
                          {route}
                        </td>
                        <td className="px-3 py-2.5 text-[11.5px] leading-snug text-ink-soft">
                          {description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-muted">
              Documentación generada automáticamente:{" "}
              <a
                href="http://127.0.0.1:8000/docs"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-andes underline decoration-andes/30 underline-offset-2"
              >
                http://127.0.0.1:8000/docs ↗
              </a>
            </p>
          </div>
        </section>

        <section className="mt-12">
          <SectionHeading
            eyebrow="Mapa de la interfaz"
            title="Nueve páginas, ninguna maqueta"
            description="Cada vista presenta resultados calculados por la API en el momento de la visita, salvo las explicaciones conceptuales de Modelo y Acerca."
          />
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PAGES.map(([href, title, description]) => (
              <Link
                key={href}
                href={href}
                className="group rounded-2xl border border-line bg-card p-4 shadow-card transition hover:-translate-y-0.5 hover:border-andes/45 hover:shadow-float"
              >
                <p className="flex items-center gap-2 font-display text-lg text-ink">
                  {title}
                  <span className="font-mono text-[10.5px] font-normal text-muted">
                    {href}
                  </span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  {description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <SectionHeading
            eyebrow="Evidencia y honestidad académica"
            title="Lo que se afirma está respaldado por código y ejecución"
            description="Este prototipo se construyó sin inventar resultados: los números de la interfaz provienen de la API y del CSV experimental versionado. Lo que no está implementado se declara como limitación."
          />
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <FlaskIcon className="h-5 w-5 text-andes" />
                <h3 className="font-display text-xl text-ink">
                  Verificación ejecutada
                </h3>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-soft">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-andes" />
                  <span>
                    <strong className="text-ink">Núcleo:</strong> 62 pruebas
                    unittest sobre circuito, R1CS, Schnorr, pipeline, instancias
                    y benchmark; incluye integración con Circom cuando{" "}
                    <Mono>RUN_CIRCOM=1</Mono>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-andes" />
                  <span>
                    <strong className="text-ink">API:</strong> 26 pruebas de
                    integración con TestClient: salud, demo, preview,
                    validación, casos, R1CS, benchmark, Circom y lotes. Total
                    de la suite: 88 pruebas.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-andes" />
                  <span>
                    <strong className="text-ink">Groth16:</strong> el circuito{" "}
                    <Mono>ticket.circom</Mono> compila con Circom 2.2.3,
                    snarkjs 0.7.6 y Node.js; <Mono>snarkjs groth16 verify</Mono>{" "}
                    devuelve OK sobre los artefactos incluidos.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-andes" />
                  <span>
                    <strong className="text-ink">Interfaz:</strong> compila con{" "}
                    <Mono>pnpm build</Mono> y consume la API a través del
                    rewrite; los endpoints se probaron con la suite y con
                    peticiones HTTP reales.
                  </span>
                </li>
              </ul>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <LockIcon className="h-5 w-5 text-terra" />
                <h3 className="font-display text-xl text-ink">
                  Manejo del secreto y de los datos
                </h3>
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-soft">
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terra" />
                  <span>
                    El backend no escribe logs de peticiones ni almacena el
                    secreto en disco. Cada solicitud se procesa en memoria.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terra" />
                  <span>
                    <Mono>/api/demo</Mono> nunca incluye el secreto. Las
                    respuestas de validación e inspección R1CS sí devuelven la
                    traza didáctica (la asignación incluye <Mono>secret</Mono>)
                    porque el backend simula prover y verificador y la interfaz
                    necesita mostrar las filas evaluadas. La interfaz enmascara
                    la señal hasta pulsar «Mostrar witness»; la prueba Schnorr
                    (u, c, z) no contiene el secreto.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terra" />
                  <span>
                    Los archivos de lote se leen en memoria con un tope de 5 MB
                    y no se guardan. No hay autenticación ni datos personales:
                    no uses información real en este prototipo.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-terra" />
                  <span>
                    El secreto de la instancia demo (73129) es público y sirve
                    solo para reproducir los ejemplos del informe y de las
                    pruebas.
                  </span>
                </li>
              </ul>
            </Card>
          </div>
          <Callout tone="warn" className="mt-4" title="Trazabilidad para el informe">
            <p>
              Las cifras de la línea base (E1 400/400; E3 media 0.0196 ms y
              prueba de 12 B; E4 4/4 y 100/100 por algoritmo) se obtuvieron de{" "}
              <Mono>resultados/experimentos.csv</Mono>. Las páginas de
              Benchmark y Casos permiten, además, re-ejecutar los experimentos
              y observar el mismo comportamiento en vivo. Cualquier diferencia
              numérica en tiempos corresponde al entorno de ejecución y se
              informa como tal.
            </p>
          </Callout>
        </section>

        <div className="mt-6 flex flex-wrap gap-2">
          <Badge tone="andes">
            <CodeIcon className="h-3.5 w-3.5" /> Next.js 16 · React 19 · Tailwind 4
          </Badge>
          <Badge tone="terra">FastAPI · Pydantic · Uvicorn</Badge>
          <Badge tone="neutral">Circom 2 · snarkjs 0.7 · Groth16</Badge>
          <Badge tone="ok">Python 3.12 · 88 pruebas OK</Badge>
        </div>
      </Container>
    </>
  );
}
