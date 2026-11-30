# Resultados de pruebas · 0.1.1

Fecha: 29 de noviembre de 2026. Entorno: macOS, Node 26.10.0, Obsidian 1.15.1, Logos Premium 55.0. El mínimo 1.8.0 del manifiesto es una declaración de compatibilidad de APIs; esa versión antigua no se ejecutó.

## Automatizadas

El registro reproducible está en `evidence/tests.txt`. Se ejecutan con `npm test`; la compilación estricta con TypeScript y esbuild se ejecuta con `npm run build`.

**Resultado definitivo: 413 pruebas aprobadas, 0 fallos.** La compilación TypeScript y esbuild también pasó.

Se comprueban:

- 132 casos de nombres completos: los 66 libros en español y los 66 en inglés, con identidad esperada del libro.
- Más de 120 abreviaciones españolas e inglesas, incluidos prefijos numéricos y romanos.
- Capítulos completos, rangos de capítulos/versículos y rangos entre capítulos; acentos compuestos/descompuestos, espacios, guiones y puntuación.
- Límites de capítulo y versículo de los 66 libros, rangos invertidos, referencias incompletas y continuaciones no admitidas. Regresión específica: `2 Juan 1:14` no se reduce al evangelio `Juan 1:14`.
- Configuración de idiomas y versiones; identificadores personalizados inválidos; enlaces directos y web; caso particular de 3 Juan en RVR60.
- Markdown protegido, construcciones sin cerrar, selección dentro de código, HTML, YAML, wikienlaces, matemáticas, enlaces existentes y repetición.
- El mismo filtro automático que registra el plugin, usando EditorState y el historial **reales de CodeMirror 6**, incluidos deshacer y rehacer.
- Comandos manuales con un adaptador de la API Editor de Obsidian respaldado por CodeMirror. Esto es una prueba automatizada de la lógica del adaptador, no una instancia automatizada de Obsidian.
- 500 entradas pseudoaleatorias con semilla fija y conservación del texto/idempotencia; una nota mixta de 63 000 caracteres con 1 000 referencias; límite explícito de tamaño.

Las comprobaciones de rendimiento son observaciones locales, sin un umbral que prometa velocidad en otros dispositivos. El registro incluye tiempo de procesamiento. No se presenta el historial de CM6 como sustituto de la prueba real descrita a continuación.

## HTTP, sin sesión de usuario

`evidence/http-link-checks.json` registra 72 consultas: 66 identificadores de libros, tres referencias genéricas (capítulo/rango/pasaje), dos recursos y un recurso inexistente como control. No contiene cookies ni credenciales.

Los 66 enlaces cortos redirigieron a los libros correspondientes en Biblia.com; los genéricos `logosref/Bible...` también se acortaron. Los enlaces `logosres` dirigieron a `app.logos.com/refly` conservando URI de recurso y pasaje. Una consulta siguiendo ESV llegó al flujo de autenticación. Esto no verifica renderizado web autenticado ni propiedad de recursos. El recurso inexistente redirigió igual: no se usa HTTP 301 como prueba de validez de un recurso.

## Pruebas reales en Obsidian

Se creó una bóveda aislada llamada `test-vault` en la carpeta de trabajo. Solo se instalaron allí los archivos compilados del plugin; no se instaló en la bóveda habitual del usuario. Las acciones se realizaron con la interfaz real, y los resultados se comprobaron mediante el texto accesible, capturas de la pantalla y el archivo Markdown guardado.

| Acción | Resultado observado |
|---|---|
| Activar el plugin | Aparecieron sus ajustes y los dos comandos |
| Escribir `Juan 3:16` y Enter en modo fuente | Se creó el enlace Markdown, con texto original |
| Deshacer y rehacer automático | Volvió la referencia sin enlace; rehacer restauró el enlace |
| Desactivar automático y habilitar inglés | `John 3:16` más Enter permaneció como texto |
| Comando sobre toda la nota | Convirtió esa referencia inglesa y conservó los enlaces existentes |
| Recargar compilación con destinos corregidos | Apareció la nueva opción de recursos directos |
| Escribir `Apocalipsis 2:1-3:5` | Generó `logosref:Bible.Re2.1-3.5` |
| Cambiar español a RVR60 y activar apertura directa | `Juan 3:16` generó `logosres:rvr60;ref=Bible.Jn3.16` |
| Elegir ESV para inglés | `John 3:16` generó `logosres:esv;ref=BibleESV.Jn3.16` |
| Cambiar a vista previa en vivo y escribir `Salmos 23` + Enter | Archivo guardado: `[Salmos 23](logosres:rvr60;ref=Bible.Ps23)` |
| Seleccionar `Genesis 1:1` sin Enter y ejecutar comando de selección | Convirtió solo la selección, manteniendo el texto |
| Deshacer el comando manual | Recuperó `Genesis 1:1` sin enlace |

Las primeras líneas de la nota temporal conservaban enlaces del prototipo genérico que se descartó; no se distribuyen como ejemplos recomendados. Se revisó el texto original de los enlaces en modo fuente y su referencia visible en lectura.

## Pruebas reales de apertura en Logos

Desde la vista de lectura de Obsidian se abrieron los enlaces directos; Obsidian pidió confirmar la apertura de una aplicación externa, y se aceptó para cada enlace sin cambiar la preferencia global «Always open».

- **Biblia preferida:** el enlace de Apocalipsis mostró `Apocalipsis 2:1–3:5` en el cuadro de referencia de Logos. Se abrió la Biblia priorizada, Nueva Biblia de las Américas, posicionada en Apocalipsis 2:1. No se promete selección visual de todos los versículos del rango.
- **RVR60:** se abrió el panel «Reina Valera Revisada (1960)», con `Juan 3:16` en el cuadro de referencia y el texto del versículo 16 visible. Recurso `rvr60` y mapa genérico `Bible` comprobados para ese pasaje.
- **ESV:** se abrió una ficha de «English Standard Version (ESV)» con opción de adquisición. El recurso solicitado se identificó, pero no se obtuvo el texto del pasaje en esa cuenta. Este es el comportamiento real observado cuando el recurso no está disponible; no se afirma que ESV se leyera correctamente.

## Iteraciones

La primera batería tenía 18 fallos entre 266 casos: Psalms estaba marcado como Antiguo Testamento/apócrifos en la fuente y se filtró por error; faltaban adaptaciones para abreviaciones romanas; había problemas con un punto final, un límite de selección de la prueba y la atribución de `John` a inglés. Se corrigieron y volvieron a ejecutar.

Al ampliar las protecciones aparecieron seis regresiones entre 368 casos: código y destinos incompletos, HTML inline, definiciones de enlaces y el sufijo de una epístola inválida. Se protegieron las construcciones y se bloqueó el retroceso desde una epístola numerada al evangelio. Luego se añadieron acentos Unicode, validación específica RVR60 y romanos en minúsculas. Los resultados definitivos, incluidos fallos cero, están en el registro final.

La investigación de red también hizo descartar el enlace genérico web como destino predeterminado. Esta corrección fue recargada y probada en las aplicaciones reales.

## Ampliación: secuencias del mismo libro

Se comprobó en Obsidian la escritura en dos pasos: primero `2 Reyes 24:10-16;` (permaneció sin convertir) y después ` 25:8-12` más Enter. El archivo guardado contenía:

```markdown
[2 Reyes 24:10-16](logosres:rvr60;ref=Bible.2Ki24.10-16); [25:8-12](logosres:rvr60;ref=Bible.2Ki25.8-12)
```

En Logos se abrieron ambos enlaces: el primero mostró `2° Reyes 24:10–16` y el segundo `2° Reyes 25:8–12` en el cuadro de referencia, con el versículo inicial visible en RVR60. Las pruebas automatizadas comprueban también espacios y puntos alternativos, romanos, inglés, tres tramos, extremos inválidos, selección del segundo tramo, contexto protegido, idempotencia y deshacer de la conversión conjunta. Se añadió una regresión para no interpretar ordinales de salmos como nombre del libro.

El punto y coma dejó de disparar la conversión como consecuencia de esta ampliación; los cierres finales son Enter, `!`, `?`, `)` y `。`.

## Pendiente de verificación

- Apertura y selección de pasajes desde una sesión autenticada de Logos Web.
- Android/iOS, Windows y Linux, y versiones anteriores de Obsidian.
- ESV con una licencia que permita abrir el texto.
- Todos los extremos posibles de rango y versificación en la aplicación de Logos; los casos automatizados validan la estructura y los datos estándar, no toda combinación de recursos.
- Complementos de terceros que cambien el historial, los eventos del editor o la sintaxis Markdown.

## Comprobación adicional en tu instalación

1. Instala el plugin siguiendo el README y abre una nota vacía en modo edición. Escribe `Juan 3:16`, pulsa Enter: debe aparecer un enlace. Deshaz una vez: debe volver la referencia sin enlace. Rehaz: debe regresar el enlace.
2. Mantén **Biblia preferida** y abre el enlace en lectura o con Cmd/Ctrl+clic. Si Obsidian lo solicita, confirma **Open Link**. Debe abrir tu Biblia priorizada en Logos de escritorio en Juan 3:16.
3. Elige **RVR60** y deja desactivado **Abrir recursos directamente en Logos**. Escribe otra referencia y Enter: el destino debe empezar con `https://ref.ly/logosres/rvr60?ref=Bible.`. Al abrir, puede aparecer una página de Logos o una solicitud de sesión; comprueba el pasaje y el título del recurso. Si el navegador no salta a escritorio, usa la opción de apertura de Logos de esa página o activa los enlaces directos del plugin.
4. Activa inglés y elige una versión que poseas. Para una versión personalizada copia recurso y mapa de un enlace generado por Logos. `John 3:16` debe usar la opción inglesa. `Gen 1:1` usa el idioma compartido configurado.
5. En móvil, utiliza **un recurso concreto y enlaces ref.ly**, abre el enlace y comprueba la aplicación, recurso y pasaje. No se garantiza que `logosref:` o `logosres:` sean manejados por el móvil.
6. Escribe `2 Reyes 24:10-16; 25:8-12` y Enter: deben aparecer dos enlaces. Al abrir `25:8-12`, Logos debe mostrar **2 Reyes 25:8–12**, heredando el libro.
7. Pega el contenido de `examples/Prueba.md` en una nota de prueba y ejecuta el comando de nota completa. Deben convertirse solo las referencias de prosa admitidas; código y enlaces existentes deben conservarse.

Si algo falla, conserva la referencia exacta, el destino Markdown generado, el título/versión de Logos, el dispositivo y lo que muestra la pantalla. Esos datos permiten distinguir reconocimiento, sintaxis de enlace, licencia y apertura por el sistema operativo.

## Actualización 0.1.1: comas

Se probaron listas `Juan 3:16,17`, `Juan 3:16, 18`, rangos `Juan 3:16,18-20`, capítulos explícitos `2 Reyes 24:10-16, 25:8-12` y combinaciones `Juan 3:16; 4:2,5-7; 5:1`. Se comprueban herencia del capítulo, espacios/acentos, inglés, versión, extremos inválidos, Markdown protegido, selección, conservación de separadores, escritura carácter por carácter sin conversión prematura, y undo/redo de toda la lista. Tres antiguos casos de rechazo por comas se trasladaron a regresiones positivas con destinos verificados.

En la bóveda aislada real se recargó el código y se escribió primero `2 Reyes 24:10-16,`, que permaneció sin convertir; al completar ` 25:8-12` y pulsar Enter aparecieron ambos enlaces. También se convirtió `Juan 3:16,18-20`. Al abrir su segundo enlace, Logos mostró `Juan 3:18–20` en RVR60, con el versículo 18 visible. No se repitieron las comprobaciones de móvil o web: siguen pendientes.
