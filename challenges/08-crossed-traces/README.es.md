**🌐 [English](README.md) · Español**

# 08 · Rastros cruzados

> Los archivos recuperados de un técnico de campo parecen ruido — hasta que te fijas en la convención de nombres oculta a plena vista.

| | |
|---|---|
| **Táctica** | Reconocimiento (TA0043) |
| **Técnica** | T1592 — Gather Victim Host Information |
| **Dificultad** | Medio |
| **Puntos** | 65 |
| **Autora** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Escenario

Tu equipo ha recuperado un dispositivo que pertenecía a un técnico externo que realizaba trabajo de campo.
El contenido parece una colección desordenada de fotos de senderos, notas personales y papeleo rutinario — nada obviamente sensible.
Pero las inconsistencias no dejan de aparecer: nombres que no encajan del todo, una carpeta oculta, un archivo protegido con contraseña.
Alguien dejó un rastro. Síguelo.

---

## Qué se te entrega

`./challenge/field_material.zip` — un único archivo externo (sin contraseña) que contiene:

```
field_material/
├── README.txt                  ← contexto del paquete recuperado
├── notes.txt                   ← notas personales del técnico
├── archive_media.zip           ← archivo interno protegido con contraseña
├── .cache/                     ← directorio oculto
│   ├── route.tmp               ← fragmento de caché con reglas de normalización
│   └── staging.log             ← registro de sesión
├── docs/
│   ├── work_order_17-10.pdf    ← orden de trabajo rutinaria (PDF)
│   ├── incident_snip.txt       ← informe de incidencia cerrada
│   └── timesheet_external.csv  ← hoja de horas del técnico
├── junk/                       ← carpeta señuelo vacía
└── trail_dump/                 ← fotos de campo
    ├── IMG_6121_ruta.jpg
    ├── IMG_6122_vistas.jpg
    ├── IMG_6123_cartel_fresno.png
    ├── IMG_6124_vistas.jpg
    ├── IMG_6125_cartel_sauce.png
    ├── IMG_6126_cartel_cornicabra.jpg
    ├── IMG_6127_ruta.jpg
    ├── IMG_6130_rio.jpg
    └── IMG_6132_cartel_encina.jpg
```

---

## Reconocimiento

### README.txt

El archivo de contexto del paquete te indica que trates todos los archivos como un conjunto — la información relevante está distribuida entre varios artefactos, no concentrada en uno solo:

```text
NOTA FINAL
----------
Este paquete debe analizarse como un todo.
La información relevante no se encuentra concentrada en un único archivo.
```

### notes.txt

Las notas personales del técnico son la primera pista real de que hay un sistema en juego:

```text
Seguir una convención conocida aclara más que buscar algo nuevo.

Hay detalles que pasan desapercibidos si solo se mira por encima.
A veces basta con revisar el mismo archivo con más atención.

En varios casos, el texto explica más que la imagen.
El nombre correcto suele ser más útil que lo que se ve a simple vista.
```

Es una indicación explícita: hay una convención de nombres en uso, y el **nombre formal/correcto** importa más que las apariencias.

### .cache/route.tmp (archivo oculto)

Este es el documento clave. Ejecutando `ls -a` (o `Get-ChildItem -Force` en Windows) se revela el directorio oculto `.cache/`. Dentro:

```text
# cache fragment — do not archive
# ref: CT-EXT-17 / segment map

SEGMENT=SE_MOLINOS
RULESET=STANDARD_ORDER
TOKEN_SOURCE=FORMAL_NAME

FORMAT=GENUS>SPECIES>SUBSPECIES
NORMALIZE=LOWER;NO_SPACES;NO_PUNCT
VERIFY=EXACT_MATCH
```

Este es el conjunto de reglas de normalización. Cualquier contraseña o clave en este reto se deriva de un **nombre científico formal**, transformado mediante:

1. Orden: Género → Especie → Subespecie
2. Todo en minúsculas
3. Eliminar todos los espacios y signos de puntuación
4. Se requiere coincidencia exacta

---

## Solución paso a paso

### Paso 1 — Descomprimir el archivo externo

```bash
unzip field_material.zip
```

Lee `README.txt` y `notes.txt`. Luego lista explícitamente los archivos ocultos:

```bash
ls -a field_material/
# revela .cache/
cat field_material/.cache/route.tmp
```

Ya conoces la regla de derivación de contraseña: nombre científico trinomial formal, normalizado.

### Paso 2 — Encontrar la planta con trinomial completo

Explora `trail_dump/`. Los nombres de archivo hacen referencia a carteles (`cartel_`) de varias plantas:

| Archivo | Planta | Nombre científico |
|---|---|---|
| `IMG_6123_cartel_fresno.png` | Fresno | *Fraxinus angustifolia* — solo binomial |
| `IMG_6125_cartel_sauce.png` | Sauce | *Salix atrocinerea* — solo binomial |
| `IMG_6126_cartel_cornicabra.jpg` | Cornicabra | *Pistacia terebinthus* — solo binomial |
| `IMG_6132_cartel_encina.jpg` | **Encina** | ***Quercus ilex* subsp. *ballota*** — **trinomial** |

Solo la **Encina** tiene subespecie, lo que da un trinomial completo: **Quercus ilex subsp. ballota**.

Aplica la regla de normalización de `route.tmp`:

```
FORMAT=GENUS>SPECIES>SUBSPECIES
NORMALIZE=LOWER;NO_SPACES;NO_PUNCT

Quercus ilex subsp. ballota
→ quercus + ilex + ballota
→ quercusilexballota
```

### Paso 3 — Desbloquear archive_media.zip

```bash
unzip -P quercusilexballota archive_media.zip
```

Esto extrae `archive_stage/`, que contiene:

```
archive_stage/
├── IMG_6120_sendero.jpg       ← el portador esteganográfico
├── IMG_6128_cartel_aliso.png  ← pista falsa
├── IMG_6129_roturaagua.jpg    ← pista falsa
└── readme_fragment.txt        ← siguiente pista
```

### Paso 4 — Leer readme_fragment.txt

```text
Para evitar errores posteriores,
se decidió usar siempre el nombre del recorrido
tal y como aparece en la documentación oficial.

Sin abreviaturas.
Sin interpretaciones.
El nombre completo.
```

Esto apunta de vuelta a la carpeta `docs/` — concretamente al PDF de la orden de trabajo.

### Paso 5 — Extraer metadatos del PDF

El **texto visible** de `docs/work_order_17-10.pdf` es una orden de trabajo cerrada genérica. No dice nada sobre el nombre del recorrido. El nombre del recorrido está en los **metadatos**:

```bash
exiftool docs/work_order_17-10.pdf
```

Campos de metadatos clave:

```
Title   : Field review SE_MOLINOS
Subject : Senda Ecologica de los Molinos
Author  : External Operations
Producer: Navalagamella field unit
```

El campo `Subject` da el nombre oficial del recorrido: **Senda Ecológica de los Molinos**.

> ¿Por qué los metadatos? Porque las herramientas de autoría de PDF (LibreOffice, Word, wkhtmltopdf) incrustan automáticamente el título, el autor y el asunto del documento en la cabecera del archivo — campos completamente invisibles cuando simplemente abres y lees el PDF.

Si `exiftool` no está disponible, usa `pdfinfo` (poppler) o Python:

```bash
# pdfinfo (poppler-utils)
pdfinfo docs/work_order_17-10.pdf

# Python
python3 -c "
from pypdf import PdfReader
meta = PdfReader('docs/work_order_17-10.pdf').metadata
for k, v in meta.items(): print(k, v)
"
```

### Paso 6 — Derivar la contraseña de steghide

Aplica las mismas reglas de normalización al nombre del recorrido (nota: no es un trinomial, así que simplemente minúsculas + eliminar espacios/puntuación):

```
Senda Ecológica de los Molinos
→ senda + de + los + molinos    (eliminar tildes, minúsculas, sin espacios)
→ sendadelosmolinos
```

> El marcador de segmento `SE_MOLINOS` en `.cache/route.tmp` también es una pista — "SE" abrevia "Senda Ecológica" y "MOLINOS" es la palabra clave.

### Paso 7 — Extraer los datos ocultos con steghide

```bash
steghide extract -sf archive_stage/IMG_6120_sendero.jpg -p sendadelosmolinos
```

Salida:

```
wrote extracted data to "flag.txt".
```

```bash
cat flag.txt
```

---

## Flag

```
flag{Cr0ssed_Tr4c3s_R3v34l3d}
```

---

## Lección defensiva

Este reto demuestra cómo **artefactos heterogéneos reconstruyen una historia** cuando se correlacionan:

- **Los metadatos de los PDF filtran detalles operativos** — los campos `Subject`, `Author`, `Producer` y `Title` de `work_order_17-10.pdf` exponen el nombre del recorrido, la unidad productora y el departamento del técnico. Elimina los metadatos con `exiftool -all= file.pdf` antes de compartir cualquier documento externamente.

- **Las convenciones de nombres son oro para el OSINT** — el conjunto de reglas de normalización de `.cache/route.tmp` es exactamente el tipo de convención interna que un analista puede explotar. Los esquemas de nomenclatura interna consistentes (acrónimos, reglas de formato) se convierten en huellas identificativas.

- **Los directorios ocultos no son seguridad** — `.cache/` solo está oculto de los listados de directorio superficiales. Cualquier atacante que ejecute `ls -a` o busque dotfiles lo encuentra de inmediato. No confíes en archivos ocultos para mantener la confidencialidad.

- **La esteganografía en imágenes de apariencia ordinaria** es negable y difícil de detectar sin saber qué herramienta y clave usar, pero la clave en sí misma era derivable a partir de metadatos correlacionados. La defensa consiste en eliminar los datos EXIF/metadatos de todas las imágenes compartidas y evitar esquemas de nomenclatura con significado que sirvan de migas de pan.

- **Correlación OSINT**: ninguno de los archivos individuales es comprometedor de forma aislada. La flag solo es alcanzable conectando cuatro artefactos separados (notas → caché → foto de sendero → metadatos PDF → imagen esteganográfica). Esto refleja la recopilación de inteligencia en el mundo real — analiza siempre el material filtrado como un corpus, no como archivos aislados.

---

## Herramientas

| Herramienta | Función |
|---|---|
| `unzip` | Extraer los archivos externo e interno |
| `ls -a` / `Get-ChildItem -Force` | Revelar el directorio oculto `.cache/` |
| `exiftool` / `pdfinfo` / `pypdf` | Leer metadatos del PDF |
| OSINT botánico | Identificar *Quercus ilex* subsp. *ballota* (trinomial de la encina) |
| `steghide` | Extraer datos ocultos de la imagen JPEG |
