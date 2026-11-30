# Investigación y decisiones

Investigación y comprobaciones: 29 de noviembre de 2026. Esta documentación distingue lo que describen las fuentes de lo observado en la red y las aplicaciones.

## Editor e instalación

La [documentación oficial de extensiones de Obsidian](https://github.com/obsidianmd/obsidian-developer-docs/blob/main/en/Plugins/Editor/Editor%20extensions.md) identifica CodeMirror 6 como el editor actual y proporciona `registerEditorExtension`. El [plugin de ejemplo oficial](https://github.com/obsidianmd/obsidian-sample-plugin) sirve de referencia para manifiesto y empaquetado. Su [configuración de esbuild](https://github.com/obsidianmd/obsidian-sample-plugin/blob/master/esbuild.config.mjs) mantiene Obsidian, CodeMirror y Lezer comunes como externos.

Se usa `EditorState.transactionFilter`, registrado con `registerEditorExtension`. La documentación oficial está en [CodeMirror: transactionFilter](https://codemirror.net/docs/ref/#state.EditorState%5EtransactionFilter) y en las declaraciones de la versión instalada. La conversión se agrega como un cambio secuencial a la misma transacción del cierre; el cursor se mapea mediante CodeMirror y el historial conserva la operación. Se filtran eventos de usuario para evitar transformar operaciones de deshacer, pegar, soltar o composición. No hay temporizadores ni escritura directa a archivos de notas.

Los comandos usan la API pública `Editor.transaction`, con todas las sustituciones expresadas respecto al documento inicial. No acceden a propiedades internas como `editor.cm` ni reemplazan el texto entero con `setValue`. Se comprobó el funcionamiento real tanto en código fuente como en vista previa en vivo.

## Reconocimiento: alternativas evaluadas

1. **Lista propia de nombres y regex de números:** puede ser pequeña, pero exige mantener cientos de variantes, capítulos y versículos. Es fácil introducir abreviaciones inventadas, solapamientos entre libros o rangos inexistentes.
2. **Parser completo de OpenBible:** el proyecto [Bible Passage Reference Parser](https://github.com/openbibleinfo/Bible-Passage-Reference-Parser) mantiene datos de idiomas y validación. Su propio README advierte que el reconocimiento en prosa es agresivo; incluye gramáticas amplias, inferencias de contexto y ajustes de entradas incompletas que no son adecuados sin restricciones para reescribir notas.
3. **Datos mantenidos más gramática restringida:** opción elegida. La versión npm 4.0.0 se fija y solo se usa al generar datos. Se extraen las regex de libros españoles/ingleses y los límites de capítulos/versículos. El parser completo y las otras lenguas no se distribuyen. Se aplica una gramática numérica estricta y validación de ambos extremos, sin recortar versículos inválidos ni invertir rangos. Los datos concretos están incluidos en el repositorio y se pueden regenerar.

Fuentes primarias de las variantes: [datos españoles](https://github.com/openbibleinfo/Bible-Passage-Reference-Parser/blob/master/esm/lang/es.js), [datos ingleses](https://github.com/openbibleinfo/Bible-Passage-Reference-Parser/blob/master/esm/lang/en.js), y [proyecto de lenguas](https://github.com/openbibleinfo/Bible-Passage-Reference-Parser-Languages). Se prefirió la distribución fijada compatible del parser frente al conjunto independiente de más de 2 000 lenguas, porque solo se necesitan dos. No se afirma que las tablas incluyan cada abreviación regional posible.

Las regex originales contienen identificadores OSIS y algunas variantes muy amplias. Se excluyen abreviaciones de una letra y ciertos casos ambiguos en minúsculas; los capítulos con libro abreviado requieren opción explícita. Nombres ingleses completos que aparecen como OSIS en el conjunto español se atribuyen a inglés. Las coincidencias compartidas se resuelven con la preferencia configurada. Se normalizan los acentos con un mapa de offsets y los romanos en una copia de búsqueda; el texto original no se normaliza al escribir el enlace.

Para proteger Markdown se usa el [parser oficial Lezer Markdown](https://github.com/lezer-parser/markdown), más reglas conservadoras para extensiones de Obsidian e incompletos. Se incluyen solo el analizador y los datos necesarios; la compilación completa ronda 127 KiB. Usar una única regex para interpretar toda la sintaxis Markdown no resultaba suficientemente sólido.

## Enlaces de Logos

La [guía oficial de enlaces de Logos](https://support.logos.com/hc/en-us/articles/46165718176397-Logos-Links-Guide) describe enlaces a recursos y diferencias entre aplicaciones. La [ayuda para copiar enlaces](https://support.logos.com/hc/en-us/articles/360022299852-How-Do-I-Create-Links-to-Logos-Content) explica Compartir → Copiar enlace. La [lista oficial de abreviaciones](https://support.logos.com/hc/en-us/articles/360021229852-Which-Bible-book-abbreviations-work-in-Logos) y la [tabla del tipo Bible](https://community.logos.com/wiki/logos-user-wiki/to-sort/logos-4-com-api/com-api-bible-book-abbreviations/) sustentan la traducción explícita desde OSIS a identificadores Logos.

La [documentación comunitaria de protocolos](https://community.logos.com/wiki/logos-user-wiki/to-sort/table-of-contents/hyperlinks/) distingue `logosref:` para una referencia y `logosres:` para un recurso y su mapa. Es una fuente alojada por Logos, pero su autor es de la comunidad; su antigüedad se tuvo en cuenta. La documentación oficial da ejemplos `esv` y `BibleESV`; RVR60 se comprobó además en la aplicación real.

**Hallazgo que cambió el diseño:** la guía oficial reciente describe el enlace corto como utilizable en varias aplicaciones, mientras las consultas reales a los enlaces genéricos devolvieron `/Re2.1` y después Biblia.com. Incluso `BibleESV` en un enlace genérico se acortó. Por eso esta versión usa **`logosref:` para Biblia preferida**. No añade parámetros ficticios para forzar el comportamiento del servidor. Para recursos específicos conserva la forma oficial `https://ref.ly/logosres/{recurso}?ref={mapa}.{pasaje}` y ofrece `logosres:` como alternativa directa.

Los 66 identificadores se probaron con enlaces cortos por HTTP. Esto demuestra reconocimiento del libro por el servicio, **no** la apertura de los 66 pasajes en Logos. Se comprobó además la apertura desde Obsidian de un rango de Apocalipsis y de Juan 3:16 en RVR60. El rango fue recibido en el cuadro de referencia; la Biblia se posicionó en su inicio, sin prometer que se seleccione visualmente todo el rango.

El control HTTP con un recurso deliberadamente inexistente también redirigió. Por tanto un 301/302 no valida la existencia, licencia ni disponibilidad de un recurso. La apertura real de ESV mostró una ficha de adquisición: no se garantiza un recurso alternativo. Los enlaces web pueden pedir sesión; los directos usan el manejador del sistema. La apertura móvil y la representación del pasaje en una sesión web no se probaron.

## Separación de responsabilidades

- `recognizer.ts` y `data.json`: libros, sintaxis, límites, idioma y offsets.
- `links.ts`: tabla OSIS → Logos y destinos para recursos o Biblia preferida.
- `markdown.ts`: zonas protegidas.
- `converter.ts`: selección de cambios sin efectos secundarios.
- `editor.ts`: integración automática CM6.
- `manual.ts`: comandos con la API pública de Obsidian.
- `settings.ts` / `main.ts`: persistencia, comandos y pantalla de configuración.

La licencia de los datos de OpenBible y de Lezer es MIT y sus avisos se distribuyen. No se incluye texto de versiones bíblicas en el plugin.

## Pasajes separados por punto y coma

Se incorporó el formato solicitado `2 Reyes 24:10-16; 25:8-12`. Se mantiene el libro, idioma y recurso desde la referencia explícita hasta los segmentos siguientes de la misma línea. Después de un punto y coma, cada segmento heredado debe tener capítulo y versículo. Desde 0.1.1, la coma también separa capítulos/versículos explícitos y permite omitir el capítulo si existe un versículo previo: `Juan 3:16,18-20`. El capítulo omitido se hereda del extremo final del tramo previo. No se modificó la sintaxis de los enlaces: cada tramo conserva un destino individual probado. Se validan todos antes de proponer cambios.

Las fuentes anteriores documentan rangos continuos y un recurso/pasaje por destino. No se encontró y comprobó una sintaxis oficial que garantice la apertura de los dos rangos disjuntos en una única referencia Bible. No se afirma que sea imposible en todas las herramientas de Logos: esta versión genera un enlace por tramo, usando la sintaxis ya comprobada. El punto y coma queda fuera de los disparadores automáticos para que se pueda terminar la cadena. La apertura de ambos enlaces se comprobó en Logos de escritorio con RVR60.
