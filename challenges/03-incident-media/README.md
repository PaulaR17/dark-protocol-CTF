**🌐 English · [Español](README.es.md)**

# 03 · Incident media

> A recovered drive looks like a dump of CCTV snapshots — but one image is hiding far more than a street view.

| | |
|---|---|
| **Tactic** | Collection (TA0009) |
| **Technique** | T1027 — Obfuscated Files or Information |
| **Difficulty** | Medium |
| **Points** | 50 |
| **Author** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Scenario

After a security incident, investigators recovered an external storage device from a suspect workstation. The device contains what appears to be a collection of ordinary surveillance photographs — exterior shots of buildings, access zones, common areas. Nothing suspicious at first glance.

Your job: analyze the media, spot the anomalies, and recover the hidden evidence of unauthorized access.

---

## What you're given

The `./challenge/` directory contains eight image files:

```
acceso_restringido.jpg         ~  170 KB
calle_exterior_edificio1.bmp   ~   35 MB   ← anomalously large
calle_externa_edificio2.png    ~  1.6 MB
camara_exterior.jpg            ~  742 KB
entorno_rural_acceso.jpeg      ~  432 KB
exterior.jpeg                  ~   87 KB
vista_general_entorno.jpeg     ~  267 KB
zona_comun_planta.jpg          ~   63 KB
```

All files are presented as surveillance photographs. One of them weighs more than **35 MB** — roughly 20× heavier than any of the others.

---

## Recon

### Step 1 — triage by file size

The very first thing to do with any media dump is check sizes:

```bash
ls -lh ./challenge/
```

The output immediately flags `calle_exterior_edificio1.bmp` at ~35 MB. A standard exterior photograph in BMP format for this resolution should be a few megabytes at most. The extra bulk is a strong signal that data has been embedded inside.

### Step 2 — verify file types

```bash
file ./challenge/*
```

`file` reads the magic bytes of each file and reports the real format regardless of extension. This confirms the BMP is a valid bitmap and none of the others is mislabelled — no quick win from a simple extension trick. The anomaly is purely in the payload hidden inside the bitmap.

### Step 3 — think steganography

The combination of (a) a valid image format, (b) an unexpectedly large file size, and (c) a scenario about concealed evidence points squarely to **steganography** — hiding data inside a carrier file. The tool of choice for BMP/JPEG steganography in CTF contexts is **steghide**.

`steghide` requires a passphrase. We don't have one yet, so we need to find it.

---

## Step-by-step solution

### Stage 1 — find the steghide passphrase via OSINT

Look at the second street-scene image: `calle_externa_edificio2.png`. Open it and perform a **reverse image search** using Google Lens (or TinEye / Bing Visual Search):

1. Go to [images.google.com](https://images.google.com) and click the camera icon.
2. Upload `./challenge/calle_externa_edificio2.png`.
3. Google Lens identifies the location as **El Farró, Barcelona**.

The neighbourhood name is the passphrase: **`elfarro`**

> **Why OSINT here?** The passphrase is not stored anywhere in the files you can read — it is derived from real-world knowledge about the image. This mirrors real attacker tradecraft: shared secrets that only make sense if you know the physical context.

### Stage 2 — extract the hidden archive

With the passphrase in hand, run steghide against the large BMP:

```bash
steghide extract -sf ./challenge/calle_exterior_edificio1.bmp -p elfarro
```

This extracts an embedded **password-protected ZIP archive** (e.g., `datos_acceso.zip`).

### Stage 3 — crack the ZIP password

The ZIP is encrypted. Use `zip2john` to convert its password hash into a format that cracking tools understand, then brute-force it against the `rockyou.txt` wordlist:

```bash
zip2john datos_acceso.zip > zip_hash.txt
john --wordlist=/usr/share/wordlists/rockyou.txt zip_hash.txt
```

Or with hashcat (mode 17225 / 13600 depending on the ZIP encryption type):

```bash
hashcat -m 17225 zip_hash.txt /usr/share/wordlists/rockyou.txt
```

The password found is: **`artexterno`**

```bash
unzip -P artexterno datos_acceso.zip
```

### Stage 4 — analyse the extracted images

Inside the ZIP you will find more images. The interesting carrier is **`control_acceso`** (another image). To extract its hidden content you need a second steghide passphrase.

Inspect the EXIF metadata of `viaje_exterior.png` (also found inside the ZIP):

```bash
exiftool viaje_exterior.png
```

Look for the **GPS coordinates** fields:

```
GPS Latitude  : XX° XX' XX.XX" N
GPS Longitude : XX° XX' XX.XX" W
```

Plug those coordinates into Google Maps. The location name they resolve to is the steghide passphrase for `control_acceso`.

### Stage 5 — extract the flag

```bash
steghide extract -sf control_acceso -p <gps-derived-passphrase>
```

This produces **`flag.txt`**.

```bash
cat flag.txt
```

---

## Flag

```
flag{St3g0_Acc3s5_Gr4nt3d}
```

---

## Defensive takeaway

This challenge chains several real-world techniques that defenders need to understand:

| Attacker action | Detection / mitigation |
|---|---|
| Embed data in an image using steganography (T1027) | Monitor egress for unusually large image files; use steganalysis tools (StegExpose, stegdetect) in DLP pipelines |
| Use a passphrase derived from public OSINT | No purely technical control stops this — awareness that public metadata can become a key material matters |
| Hide an encrypted archive inside a carrier image | File-size anomaly detection; content inspection at the perimeter |
| Leak GPS coordinates in EXIF metadata | **Always strip EXIF/metadata before publishing or sharing images** (`exiftool -all= photo.jpg`); this applies to defenders and regular users alike |
| Use a common-word ZIP password | Enforce strong passwords; consider AES-256 ZIP encryption and key management instead of password-only protection |

The core lesson: **innocuous media can carry exfiltrated data**. File size and type anomalies are cheap, high-signal detection triggers — add them to your triage checklists.

---

## Tools used

| Tool | Purpose |
|---|---|
| `ls` / `file` | Initial triage — sizes and real file types |
| [Google Lens](https://lens.google.com) | Reverse image search → OSINT passphrase |
| `steghide` | Embed/extract data from BMP/JPEG carriers |
| `exiftool` | Read EXIF/GPS metadata from images |
| `zip2john` | Convert ZIP hash for cracking |
| `john` / `hashcat` | Dictionary attack against ZIP password using `rockyou.txt` |
| `unzip` | Decompress the cracked archive |
