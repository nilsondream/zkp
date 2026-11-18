# Bitácora de aprendizaje autónomo — Entrega 2 (AG-C06.01)

**Grupo 8:** Jhon Nilson Roa Limachi (171571) y Jhon Anthony Lopez Barazorda.
**Periodo:** de la Entrega 1 a la Entrega 2 (semestre 2026-II).

La bitácora registra necesidades de aprendizaje identificadas, la actividad
independiente realizada, la fuente consultada, la evidencia verificable en el
repositorio y la aplicación concreta en el proyecto.

| # | Necesidad / brecha identificada | Actividad independiente | Fuente principal | Evidencia en el repositorio | Aplicación |
|---|---|---|---|---|---|
| B1 | La Entrega 1 solo tenía una representación simbólica de R1CS; faltaba evaluarla. | Estudio del formato $A\cdot B-C=0$ y ejercicios de evaluación de restricciones con diccionarios de coeficientes. | Documentación de Circom 2 sobre R1CS; apuntes de clase. | `circuit.py` (`build_r1cs`, `evaluate_r1cs`, `build_assignment`); `tests/test_r1cs.py`. | Segunda alternativa funcional y comparable. |
| B2 | No se sabía cómo expresar una comparación de rango dentro de un circuito aritmético. | Derivación y prueba del producto $\prod_{i=1}^{10}(v-i)=0$; validación para $v=0,1,10,11$. | Notas sobre dominios de integridad; material de circuitos. | Restricciones `range_init`, `range_step_2..10`, `range_check`. | Restricción de vigencia sin operadores de comparación. |
| B3 | Circom y snarkjs eran desconocidos para el grupo. | Instalación de Node.js/snarkjs y del binario de Circom 2.2.3; tutorial de compilación, witness y Groth16. | Documentación oficial de Circom y repositorio de snarkjs. | `circom/ticket.circom`, `circom/build.ps1`, `circom/build.sh`, `circom/build/`. | Circuito ZK real y prueba Groth16 verificada. |
| B4 | El prototipo no tenía datasets reproducibles ni medición de métricas. | Diseño de un generador con `random.Random(seed)`, medición con `perf_counter` y `tracemalloc`, y exportación CSV. | Documentación estándar de Python (`random`, `time`, `tracemalloc`, `csv`). | `instances.py`, `benchmark.py`, `resultados/experimentos.csv`. | Experimentos E1–E4 reproducibles. |
| B5 | Las pruebas cubrían solo cinco casos felices/adversos simples. | Ampliación a pruebas unitarias, de integración, aleatorias con 50 semillas y de artefactos Circom. | Documentación de `unittest`. | `tests/` (62 pruebas), incluyendo `test_randomized.py` e `test_integration.py`. | Cobertura de casos básicos, límite, adversos y de escala. |
| B6 | Faltaba una interfaz común para seleccionar algoritmos. | Diseño de CLI con subcomandos y un pipeline reutilizable. | Documentación de `argparse`; buenas prácticas de CLI. | `cli.py`, `pipeline.py`, `main.py --algoritmo`. | Integración y reutilización de módulos. |
| B7 | No se distinguía el costo de cada alternativa ni su relación con la teoría. | Análisis de complejidad y contraste con los tiempos medidos por tamaño de lote. | Apuntes de análisis de algoritmos; resultados propios. | `benchmark.py`, tabla de resultados del informe. | Interpretación crítica de resultados. |
| B8 | Riesgo de incompatibilidad entre el campo del prototipo y BN254. | Estudio de la aritmética modular y acotamiento de los datos generados para evitar reducción. | Documentación de Groth16/BN254; pruebas propias. | `instances.py` (cotas), prueba `test_input_is_compatible_with_python_field`. | Coincidencia entre circuito Python y Circom. |

## Necesidades futuras identificadas (Entrega 3)

1. Verificación de pruebas Groth16 desde un verificador propio en Python o
   desde un contrato/API, no solo con la CLI de `snarkjs`.
2. Estudio de un grupo de orden primo para Schnorr ($Q$ primo) y de la
   validación del generador.
3. Medición de tiempos sin el costo de arranque de Node.js (servicio
   persistente o `snarkjs` embebido).
4. Revisión de seguridad: la etiqueta lineal debe sustituirse por un
   compromiso tipo Pedersen o un hash dentro del circuito.
5. Ampliación del circuito a reglas reales por modalidad del BTC.

## Reflexión

El paso de la Entrega 1 a la Entrega 2 obligó a convertir una representación
decorativa de R1CS en un evaluador real y a aprender herramientas externas
(Circom, snarkjs, Node.js). La principal lección fue que la compatibilidad
entre campos finitos no es un detalle: condiciona el diseño de las instancias
y la validez de comparar dos implementaciones. También se comprobó que una
prueba ZK no sustituye la validación del circuito: ambas capas son necesarias
y se ejecutan en ese orden.
