# Bible to Logos · 0.1.1

Plugin para Obsidian que convierte referencias bíblicas en enlaces Markdown a Logos conservando exactamente el texto escrito. Español activado inicialmente; inglés opcional. Reconoce los 66 libros protestantes, valida capítulos y versículos y admite rangos dentro de un capítulo o entre capítulos.

## Autoría y desarrollo

Desarrollado por **David con la colaboración de Codex (OpenAI)**. Codex colaboró en la investigación, el diseño, la implementación, las pruebas automatizadas y las comprobaciones de integración documentadas. La autoría del proyecto corresponde a David; las licencias y atribuciones de terceros se conservan.

Repositorio: [davidmarinm/bible-to-logos-obsidian](https://github.com/davidmarinm/bible-to-logos-obsidian).

## Instalación manual

1. Descomprime `bible-to-logos-0.1.1.zip`. Obtendrás una carpeta `bible-to-logos`.
2. En Obsidian abre la carpeta de tu bóveda. Puedes encontrarla con **Gestionar bóvedas**; en macOS, `Cmd+Shift+.` en Finder muestra archivos ocultos.
3. Copia la carpeta completa dentro de `.obsidian/plugins/`. Deben quedar **directamente** estos archivos: `.obsidian/plugins/bible-to-logos/main.js` y `.obsidian/plugins/bible-to-logos/manifest.json`. No dupliques la carpeta al descomprimir.
4. Reinicia Obsidian o recarga los complementos desde **Ajustes → Complementos comunitarios**.
5. Si confías en el código entregado, permite complementos comunitarios y activa **Bible to Logos**.
6. Abre **Ajustes → Bible to Logos**. Empieza con una nota de prueba.

No necesitas Node, npm ni compilar para instalar. `styles.css` no es necesario: se usa la interfaz nativa de Obsidian. No está publicado en el catálogo comunitario. Compatibilidad declarada desde Obsidian 1.8.0; comprobada realmente en macOS con Obsidian **1.15.1**. Móvil no probado.

## Uso

Escribe `Juan 3:16` y pulsa **Enter**. Se convierte en:

```markdown
[Juan 3:16](logosref:Bible.Jn3.16)
```

También convierten los cierres `!`, `?`, `)` y `。`. Un espacio, una pausa, escribir un número o pegar texto **no** disparan la conversión. Se enlaza la referencia o secuencia inmediatamente anterior al cierre, en la línea actual. Esto permite seguir escribiendo `:16` o `-4:2` sin que el plugin convierta antes el capítulo.

El punto y coma `;`, el punto normal `.` y la coma `,` no son disparadores: pueden formar parte de una referencia o lista. Si terminas una frase con punto, pulsa Enter o usa el comando. El comando manual sí admite una referencia al final de la nota sin cierre.

En la paleta (`Cmd+P` / `Ctrl+P`):

- **Bible to Logos: Convertir referencias de la selección**: convierte referencias completas dentro de la selección principal.
- **Bible to Logos: Convertir referencias de la nota actual**: convierte toda la nota abierta.

El contexto completo se analiza incluso al convertir una selección: seleccionar texto dentro de un bloque de código no elimina su protección. Los comandos funcionan aunque desactives la conversión automática. Las modificaciones se realizan mediante transacciones del editor y admiten deshacer/rehacer. Repetir un comando no anida enlaces.

### Varios pasajes del mismo libro

Escribe `2 Reyes 24:10-16; 25:8-12` y pulsa Enter. Se conserva la separación y se generan enlaces independientes para los dos pasajes:

```markdown
[2 Reyes 24:10-16](logosref:Bible.2Ki24.10-16); [25:8-12](logosref:Bible.2Ki25.8-12)
```

El segundo tramo hereda el libro y la versión del primero. Se admite también la coma: `2 Reyes 24:10-16, 25:8-12`. También admite más tramos con capítulo y versículo explícitos, por ejemplo `Juan 3:16; 4:1-2; 5:3`. La coma y el punto y coma no convierten anticipadamente el primer tramo. Si un tramo tiene un capítulo, versículo o rango inválido, la secuencia completa se deja sin convertir. Cada enlace abre su propio pasaje; no se promete abrir varios rangos disjuntos con un solo clic. No se hereda contexto desde enlaces ya existentes ni a través de saltos de línea. Después de una coma puedes omitir el capítulo: `Juan 3:16,18-20` significa Juan 3:16 y Juan 3:18-20. Si el tramo anterior cruza capítulos, se hereda su capítulo final. Después de `;` sigue siendo obligatorio indicar capítulo y versículo (`; 4:1`, no `; 17`). `Juan 3,16` no se interpreta como capítulo 3, versículo 16: utiliza `3:16` o `3.16`.

```markdown
[Juan 3:16](logosref:Bible.Jn3.16),[18-20](logosref:Bible.Jn3.18-20)
```

Para actualizar desde 0.1.0: desactiva el plugin, sustituye `main.js` y `manifest.json` por los de 0.1.1, conserva tu `data.json` de ajustes y reinicia Obsidian.

## Configuración

| Opción | Comportamiento inicial |
|---|---|
| Conversión automática | Activada; espera un cierre claro |
| Reconocer español / inglés | Español activado, inglés desactivado |
| Idioma de abreviaciones compartidas | Español; decide la versión cuando ambos idiomas reconocen, por ejemplo, `Gen` o `Job` |
| Permitir capítulos con libro abreviado | Desactivado: `Salmos 23` sí, `Sal 23` no; `Jn 3:16` sí |
| Versión para español | Biblia preferida en Logos; opcional RVR60 o recurso personalizado |
| Versión para inglés | Biblia preferida en Logos; opcional ESV o recurso personalizado |
| Abrir recursos directamente en Logos | Desactivado para versiones concretas: se generan enlaces web `ref.ly`; al activarlo, `logosres:` |

Los cambios se guardan en la configuración de **este plugin**. No se reescriben enlaces ya creados al cambiar de versión. La conversión y el reconocimiento no hacen llamadas de red ni envían notas a servicios externos; al abrir un enlace web intervienen Logos y el navegador.

### Biblia preferida y versiones concretas

La opción **Biblia preferida** genera `logosref:` y abre la Biblia que tengas priorizada en Logos de escritorio. No elige automáticamente una Biblia española o inglesa: si quieres biblias distintas por idioma, configura recursos concretos.

Se eligió el protocolo directo después de comprobar que los enlaces genéricos `https://ref.ly/Re2.1` y `https://ref.ly/logosref/Bible.Re2.1` redirigían a **Biblia.com** el 29-11-2026. No se usa ese destino como predeterminado para prometer una apertura en Logos. Los protocolos directos requieren Logos instalado y registrado como manejador. Obsidian puede pedir **Open Link** antes de abrirlo.

Con RVR60 seleccionada y apertura directa desactivada:

```markdown
[Apocalipsis 2.1](https://ref.ly/logosres/rvr60?ref=Bible.Re2.1)
```

Con ESV seleccionada para inglés:

```markdown
[John 3:16](https://ref.ly/logosres/esv?ref=BibleESV.Jn3.16)
```

Con apertura directa activada:

```markdown
[Juan 3:16](logosres:rvr60;ref=Bible.Jn3.16)
```

Los enlaces web a recursos pasan por `app.logos.com`; la sesión, el navegador y el dispositivo determinan la apertura posterior. Un redireccionamiento HTTP correcto **no** demuestra que tengas el recurso. En la prueba real, RVR60 abrió el pasaje; ESV mostró una ficha de adquisición. No se garantiza sustitución por otra versión si falta acceso.

### Recursos personalizados

En Logos abre tu Biblia en un pasaje y utiliza **Compartir → Copiar enlace**. Busca un enlace como `https://ref.ly/logosres/esv?ref=BibleESV.Jn3.16`:

- Identificador del recurso: `esv`.
- Mapa de versículos: `BibleESV`, el prefijo antes del punto de `ref=`.

Copia los identificadores de tu enlace, no los deduzcas del nombre comercial. Solo se admiten identificadores de recurso alfanuméricos con punto, guion o guion bajo, y mapas `Bible` con sufijo alfanumérico. Esta versión no importa enlaces con IDs `LLS:` ni mapas numéricos `bible+...`: obtén el formato de escritorio anterior o usa una opción integrada. No se comprueba la licencia del recurso desde Obsidian. Si la configuración personalizada no es válida, el comando lo informa y la conversión automática queda pendiente.

## Formatos y ejemplos

Estos destinos usan la opción inicial **Biblia preferida**:

| Entrada | Destino |
|---|---|
| `Juan 3:16` / `Juan 3.16` / `Jn. 3:16` | `logosref:Bible.Jn3.16` |
| `Génesis 1:1-5` | `logosref:Bible.Ge1.1-5` |
| `Salmos 23` | `logosref:Bible.Ps23` |
| `1 Corintios 13:4-7` | `logosref:Bible.1Co13.4-7` |
| `Apocalipsis 2:1-3:5` | `logosref:Bible.Re2.1-3.5` |
| `Juan 3-4` | `logosref:Bible.Jn3-4` |

Admite mayúsculas y minúsculas, acentos compuestos o descompuestos, espacios normales/no separables/tabulaciones, punto opcional en abreviaciones, prefijos arábigos y romanos (`1 Samuel`, `II Sam.`, `iii jn`) y algunas variantes ordinales verificadas (`1º Samuel`, `1. Corintios`). Requiere un espacio entre **libro y capítulo**. Puede no haber espacio entre el prefijo y el libro (`1Samuel 1:1`). El texto visible conserva acentos, espacios, abreviación y puntuación originales.

Consulta [libros y abreviaciones probadas](docs/REFERENCIAS.md), [investigación y decisiones](docs/DISENO-Y-FUENTES.md), [resultados y prueba adicional](docs/PRUEBAS.md).

## Protecciones y límites

- Omite enlaces e imágenes Markdown, etiquetas entre corchetes, wikienlaces, bloques y fragmentos de código, frontmatter YAML, comentarios HTML/Obsidian, HTML, matemáticas, URLs y líneas de campos `clave:: valor`.
- Las construcciones incompletas se protegen de forma conservadora; un corchete, backtick, comentario o etiqueta HTML sin cerrar puede dejar el resto de la nota sin convertir. Termina la construcción y vuelve a ejecutar el comando.
- No admite referencias aisladas sin libro (`3:16`), sufijos `a/b`, `ss.`/`ff`, rangos entre libros ni libros deuterocanónicos. Sí admite listas con comas y cadenas con punto y coma ancladas en un libro explícito, como `Juan 3:16,18; 4:1`. No enlaza parcialmente una continuación numérica inválida.
- Libros de un capítulo: escribe `Judas 1:5`. `Judas 1` es el capítulo completo; `Judas 5` no se interpreta como versículo 5.
- Usa numeración protestante estándar de estilo ESV; para RVR60 aplica el límite de 14 versículos en 3 Juan. La Biblia preferida y los recursos personalizados pueden tener otra numeración. No hay selección de sistemas completos de versificación en esta primera versión.
- Excluye abreviaciones aisladas de una sola letra; las numeradas como `1 S` sí se admiten. Las abreviaciones ambiguas `is`, `am`, `he`, `so`, `la`, `es` se rechazan en minúsculas incluso con versículo. Puedes escribirlas con inicial mayúscula o usar el nombre completo. Nombres como `Job`, `Juan` o `Amós` pueden ser nombres personales: no hay comprensión semántica de la frase.
- La conversión automática solo atiende una inserción de un carácter y un cursor vacío. Autocorrecciones, IME, selecciones, múltiples cursores, pegar y ciertos Enter con autoindentación/listas pueden requerir el comando manual. No se convierten notas en segundo plano ni vista de lectura.
- Límite por nota: 500 000 caracteres. En notas mayores el automático no interviene y el comando explica el límite.
- Probado en macOS; no se afirma compatibilidad comprobada con Windows, Android o iOS. Para móvil, elige un recurso concreto y enlaces `ref.ly`, y realiza la comprobación descrita en PRUEBAS.md.

## Desarrollo

Requiere Node 20 o superior. Descomprime una copia fuera de la bóveda para desarrollar. Dentro de esa carpeta:

```sh
npm ci
npm run build
npm test
```

`src/data.json` se entrega ya generado. Para regenerarlo desde la dependencia fijada:

```sh
npm run generate-data
npm run build
npm test
```

`main.js` es el artefacto CommonJS que carga Obsidian. Las APIs de Obsidian, CodeMirror y `@lezer/common` se mantienen externas para usar las instancias del anfitrión. No se incluye `node_modules` en el paquete.

Licencia del plugin: MIT. Se conservan las licencias de los datos y del analizador Markdown en [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
