# Frontend - Boleto Cusco ZK

Interfaz web educativa del proyecto del Grupo 8 (Algoritmos Avanzados, UNSAAC).
Next.js 16 (App Router), React 19, TypeScript y Tailwind CSS 4. No contiene
lógica criptográfica: presenta y llama a la API FastAPI del backend.

## Identidad visual

Boleto turístico de Cusco (papel crema, franjaandina, sello de acceso,
código de barras) combinado con paneles técnicos claros. Todos los gráficos
del benchmark son SVG propios; no se instalaron librerías de UI ni de charting.

## Páginas

| Ruta | Contenido |
|---|---|
| `/` | Inicio: flujo, ecuaciones, cifras reales y accesos |
| `/validar` | Laboratorio: modos coherente/recibido, presets, pipeline, transcripts y R1CS |
| `/casos` | Los 5 casos adversos ejecutados contra la API y detalle por caso |
| `/r1cs` | Inspector de las 13 restricciones y de las 17 señales |
| `/modelo` | Reglas, señales, restricciones, Schnorr, Circom y limitaciones |
| `/lote` | Carga de JSON, ejemplo reproducible y resultados por instancia |
| `/benchmark` | Línea base E1–E4, gráficos, tabla y ejecución en vivo + descarga CSV |
| `/circom` | Artefactos Circom/Groth16, código, clave y verificación con snarkjs |
| `/acerca` | Alcance, arquitectura, API, ejecución y manejo del secreto |

## Configuración

`next.config.ts` define un rewrite para evitar CORS:

```
/api/backend/:path*  ->  ${BACKEND_URL}/api/:path*
```

`BACKEND_URL` es una variable de entorno opcional; por defecto
`http://127.0.0.1:8000`. El backend debe estar activo antes de usar las páginas
que consumen datos.

## Desarrollo

```powershell
pnpm install
pnpm dev
# http://localhost:3000  (requiere backend en http://127.0.0.1:8000)
```

Desde `zkp/` se recomienda usar `run-dev.ps1`, que levanta ambos servidores.

## Producción local

```powershell
pnpm build
pnpm start
```

O bien `zkp/run-prod.ps1`, que compila y arranca backend y frontend juntos.

## Verificación

```powershell
pnpm lint    # ESLint, sin errores ni advertencias
pnpm build   # TypeScript + compilación de producción
```

La interfaz se verificó con `pnpm build` y con peticiones HTTP reales a las
páginas y a la API a través del rewrite. No se usa `next/font/google` ni
recursos remotos, por lo que funciona sin conexión a Internet una vez
instaladas las dependencias.

## Nota sobre el witness

La prueba Schnorr de `/api/tickets/validate` no contiene el secreto (son solo
`u`, `c`, `z`). Como el prototipo simula prover y verificador en el mismo
backend, las respuestas de validación e inspección sí incluyen la traza R1CS
didáctica (`r1cs.rows` y `r1cs.assignment`, donde aparece `secret`), que es lo
que permite estudiar las filas en la interfaz. El backend no registra ni
persiste el secreto ni los cuerpos de las peticiones. El inspector R1CS muestra
la señal `secret` enmascarada hasta pulsar «Mostrar witness».
En este prototipo el prover y el verificador se simulan en el backend local,
por lo que el secreto viaja en la solicitud para construir el witness, pero no
se registra ni se persiste.
