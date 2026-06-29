**🌐 English · [Español](README.es.md)**

# 08 · Crossed traces

> A field technician's recovered files look like noise — until you notice the naming convention hidden in plain sight.

| | |
|---|---|
| **Tactic** | Reconnaissance (TA0043) |
| **Technique** | T1592 — Gather Victim Host Information |
| **Difficulty** | Medium |
| **Points** | 65 |
| **Author** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Scenario

Your team recovered a device that belonged to an external technician who did off-site work.
The contents look like a messy collection of trail photos, personal notes, and routine paperwork — nothing obviously sensitive.
But inconsistencies keep surfacing: names that don't quite match, a hidden folder, a locked archive.
Someone left a trail. Follow it.

---

## What you're given

`./challenge/field_material.zip` — a single outer archive (no password) containing:

```
field_material/
├── README.txt                  ← context for the recovered package
├── notes.txt                   ← personal notes from the technician
├── archive_media.zip           ← password-protected inner archive
├── .cache/                     ← hidden directory
│   ├── route.tmp               ← cache fragment with normalization rules
│   └── staging.log             ← session log
├── docs/
│   ├── work_order_17-10.pdf    ← routine work order (PDF)
│   ├── incident_snip.txt       ← closed incident report
│   └── timesheet_external.csv  ← technician timesheet
├── junk/                       ← empty decoy folder
└── trail_dump/                 ← field photos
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

## Recon

### README.txt

The package context file tells you to treat all files as a whole — relevant information is distributed across multiple artifacts, not concentrated in one place:

```text
NOTA FINAL
----------
Este paquete debe analizarse como un todo.
La información relevante no se encuentra concentrada en un único archivo.
```

### notes.txt

The technician's personal notes are the first real hint that there is a system at play:

```text
Seguir una convención conocida aclara más que buscar algo nuevo.

Hay detalles que pasan desapercibidos si solo se mira por encima.
A veces basta con revisar el mismo archivo con más atención.

En varios casos, el texto explica más que la imagen.
El nombre correcto suele ser más útil que lo que se ve a simple vista.
```

Translation: *"Following a known convention clarifies more than looking for something new. [...] The correct name tends to be more useful than what you see at first glance."*

This is an explicit nudge: there is a naming convention in use, and the **formal/correct name** matters more than appearances.

### .cache/route.tmp (hidden file)

This is the key document. Running `ls -a` (or `Get-ChildItem -Force` on Windows) reveals the hidden `.cache/` directory. Inside:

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

This is the normalization ruleset. Any password or key in this challenge is derived from a **formal scientific name**, transformed by:

1. Order: Genus → Species → Subspecies
2. Lowercase everything
3. Remove all spaces and punctuation
4. Exact match required

---

## Step-by-step solution

### Step 1 — Unzip the outer archive

```bash
unzip field_material.zip
```

Read `README.txt` and `notes.txt`. Then explicitly list hidden files:

```bash
ls -a field_material/
# reveals .cache/
cat field_material/.cache/route.tmp
```

You now know the password derivation rule: formal trinomial scientific name, normalized.

### Step 2 — Find the plant with a full trinomial

Browse `trail_dump/`. The filenames reference signs (`cartel_`) for several plants:

| File | Plant (Spanish) | Scientific name |
|---|---|---|
| `IMG_6123_cartel_fresno.png` | Fresno (Ash) | *Fraxinus angustifolia* — binomial only |
| `IMG_6125_cartel_sauce.png` | Sauce (Willow) | *Salix atrocinerea* — binomial only |
| `IMG_6126_cartel_cornicabra.jpg` | Cornicabra (Terebinth) | *Pistacia terebinthus* — binomial only |
| `IMG_6132_cartel_encina.jpg` | **Encina (Holm oak)** | ***Quercus ilex* subsp. *ballota*** — **trinomial** |

Only the **Encina** has a subspecies, giving a full trinomial: **Quercus ilex subsp. ballota**.

Apply the normalization rule from `route.tmp`:

```
FORMAT=GENUS>SPECIES>SUBSPECIES
NORMALIZE=LOWER;NO_SPACES;NO_PUNCT

Quercus ilex subsp. ballota
→ quercus + ilex + ballota
→ quercusilexballota
```

### Step 3 — Unlock archive_media.zip

```bash
unzip -P quercusilexballota archive_media.zip
```

This extracts `archive_stage/` containing:

```
archive_stage/
├── IMG_6120_sendero.jpg       ← the stego carrier
├── IMG_6128_cartel_aliso.png  ← red herring
├── IMG_6129_roturaagua.jpg    ← red herring
└── readme_fragment.txt        ← next clue
```

### Step 4 — Read readme_fragment.txt

```text
Para evitar errores posteriores,
se decidió usar siempre el nombre del recorrido
tal y como aparece en la documentación oficial.

Sin abreviaturas.
Sin interpretaciones.
El nombre completo.
```

Translation: *"The route name exactly as it appears in the official documentation. No abbreviations. No interpretations. The full name."*

This points back to the `docs/` folder — specifically the PDF work order.

### Step 5 — Extract PDF metadata

The **visible text** of `docs/work_order_17-10.pdf` is a generic closed work order. It says nothing about the route name. The route name is in the **metadata**:

```bash
exiftool docs/work_order_17-10.pdf
```

Key metadata fields:

```
Title   : Field review SE_MOLINOS
Subject : Senda Ecologica de los Molinos
Author  : External Operations
Producer: Navalagamella field unit
```

The `Subject` field gives the official route name: **Senda Ecológica de los Molinos**.

> Why metadata? Because PDF authoring tools (LibreOffice, Word, wkhtmltopdf) automatically embed the document title, author, and subject in the file header — fields that are completely invisible when you just open and read the PDF.

If `exiftool` is unavailable, use `pdfinfo` (poppler) or Python:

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

### Step 6 — Derive the steghide password

Apply the same normalization rules to the route name (note: it is not a trinomial, so just lowercase + strip spaces/punct):

```
Senda Ecológica de los Molinos
→ senda + de + los + molinos    (strip accents, lowercase, no spaces)
→ sendadelosmolinos
```

> The `.cache/route.tmp` segment marker `SE_MOLINOS` is also a hint — "SE" abbreviates "Senda Ecológica" and "MOLINOS" is the key word.

### Step 7 — Extract the hidden data with steghide

```bash
steghide extract -sf archive_stage/IMG_6120_sendero.jpg -p sendadelosmolinos
```

Output:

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

## Defensive takeaway

This challenge demonstrates how **heterogeneous artifacts reconstruct a story** when correlated:

- **PDF metadata leaks operational details** — the `Subject`, `Author`, `Producer`, and `Title` fields in `work_order_17-10.pdf` expose the route name, the producing unit, and the technician's department. Strip metadata with `exiftool -all= file.pdf` before sharing any document externally.

- **Naming conventions are OSINT gold** — the `.cache/route.tmp` normalization ruleset is exactly the kind of internal convention an analyst can exploit. Consistent internal naming schemes (acronyms, format rules) become fingerprints.

- **Hidden directories are not security** — `.cache/` is only hidden from casual directory listings. Any attacker who runs `ls -a` or checks for dotfiles finds it immediately. Do not rely on hidden files for confidentiality.

- **Steganography in ordinary-looking images** is deniable and hard to detect without knowing which tool and key to use, but the key itself was derivable from correlated metadata. The defense is to strip EXIF/metadata from all shared images and to avoid meaningful naming schemes that serve as breadcrumbs.

- **OSINT correlation**: none of the individual files is compromising in isolation. The flag only becomes reachable by connecting four separate artifacts (notes → cache → trail photo → PDF metadata → stego image). This mirrors real-world intelligence gathering — always review leaked material as a corpus, not as isolated files.

---

## Tools used

| Tool | Purpose |
|---|---|
| `unzip` | Extract outer and inner archives |
| `ls -a` / `Get-ChildItem -Force` | Reveal hidden `.cache/` directory |
| `exiftool` / `pdfinfo` / `pypdf` | Read PDF metadata |
| Botanical OSINT | Identify *Quercus ilex* subsp. *ballota* (holm oak trinomial) |
| `steghide` | Extract hidden data from JPEG |
