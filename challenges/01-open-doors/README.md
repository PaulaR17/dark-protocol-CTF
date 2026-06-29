**🌐 English · [Español](README.es.md)**

# 01 · Open Doors

> A forgotten maintenance server is reachable from the outside — and its `robots.txt` is hiding more than it should.

| | |
|---|---|
| **Tactic** | Discovery (TA0007) |
| **Technique** | T1046 — Network Service Discovery |
| **Difficulty** | Easy |
| **Points** | 30 |
| **Author** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Scenario

During a routine audit of the network perimeter, a security analyst notices an IP address responding on port 80 that does not appear in any official service inventory. The host serves what looks like a maintenance page and carries an internal label ("TEST ENVIRONMENT — INTERNAL"). No exploitation evidence is found, but its exposure alone is a concern. Your job: enumerate what is actually running and see what information is leaking from this forgotten asset.

---

## What you're given

A target IP address (provided by the challenge environment). The files that make up the service are available for inspection at:

```
./challenge/
├── Dockerfile
└── site/
    ├── index.html
    ├── robots.txt
    └── assets/
        ├── style.css
        └── logo.png
```

---

## Recon

### Step 1 — Find out what is running

Begin with a service version scan. Even when you already know the IP, `nmap -sV` is good practice: it confirms which port carries the web service and can reveal the server software version.

```bash
nmap -sV <target-ip>
```

Expected output (trimmed):

```text
PORT   STATE SERVICE VERSION
80/tcp open  http    nginx 1.x
```

Port 80 is open and serving HTTP. That is your entry point.

### Step 2 — Browse the site

Open `http://<target-ip>/` in a browser or fetch it with `curl`:

```bash
curl -s http://<target-ip>/
```

The page (`./challenge/site/index.html`) reads:

```
Servicio temporalmente no disponible
Este servidor se encuentra actualmente en mantenimiento programado.
La indexación automática está deshabilitada en este servidor.
```

Two things stand out:

1. The badge says **"INTERNO · ENTORNO DE PRUEBAS"** (INTERNAL · TEST ENVIRONMENT) — this host was never meant to be public.
2. The sentence **"automatic indexing is disabled"** is a direct hint. When a server says it does not want crawlers to index it, the configuration lives in one standard place: `/robots.txt`.

---

## Step-by-step solution

### Step 3 — Request `/robots.txt`

```bash
curl -s http://<target-ip>/robots.txt
```

The full response (`./challenge/site/robots.txt`):

```text
User-agent: *
Disallow: /

# ============================================================
# Sistema: Control Interno de Rastreadores
# Versión: 3.4.17-pruebas
# Modo: restringido
# ============================================================

# NOTA:
# Descubrimiento automático deshabilitado durante auditoría.
# Solo revisión manual.

# ----------------------------------
# Tabla de referencias (obsoleta)
# ----------------------------------
# idx:00 -> Zm
# idx:01 -> xh
# idx:02 -> Z3
# idx:03 -> sw
# idx:04 -> cD
# idx:05 -> NO
# idx:06 -> X1
# idx:07 -> ct
# idx:08 -> M2
# idx:09 -> J9
#
# El analizador legado espera concatenación
# en orden ascendente por índice.

# ----------------------------------
# Diagnósticos codificados
# ----------------------------------
# secuencia.b64 = Zm+xh+Z3+sw+cD+NO+X1+ct+M2+J9
# separador = "+"
# política-decodificación = RFC4648

# ----------------------------------
# Notas de mantenimiento
# ----------------------------------
# checksum: 5f2a9cdd
# snapshot: 2024-Q4
# estado: congelado
#
# Recordatorio:
# "Nunca guardes material sensible a simple vista."
# "Ofuscación ≠ seguridad."

# ----------------------------------
# Restos de depuración (ignorar)
# ----------------------------------
# tmp_A = Zmxh
# tmp_B = Z3sw
# tmp_C = cDNO
# tmp_D = X1ct
# tmp_E = M2J9
#
# unir(tmp_A..tmp_E) -> token_final

# ----------------------------------
# Fin del archivo
# ----------------------------------
```

There is a lot of commented-out "debug" and "legacy" noise here. This is intentional obfuscation — someone tried to hide sensitive data by splitting it up and burying it in comments. Let's reconstruct it.

### Step 4 — Reconstruct the token

The file gives you the same base64 string two ways. Pick whichever is clearest.

**Method A — Index table** (concatenate `idx:00` through `idx:09` in order):

| idx | chunk |
|-----|-------|
| 00 | `Zm` |
| 01 | `xh` |
| 02 | `Z3` |
| 03 | `sw` |
| 04 | `cD` |
| 05 | `NO` |
| 06 | `X1` |
| 07 | `ct` |
| 08 | `M2` |
| 09 | `J9` |

Joined: `ZmxhZ3swcDNOX1ctM2J9`

**Method B — Debug leftovers** (join `tmp_A` through `tmp_E`):

```
Zmxh + Z3sw + cDNO + X1ct + M2J9 = ZmxhZ3swcDNOX1ctM2J9
```

Both methods give the same token: `ZmxhZ3swcDNOX1ctM2J9`

### Step 5 — Decode the base64 token

```bash
echo ZmxhZ3swcDNOX1ctM2J9 | base64 -d
```

Or with Python if `base64` is not available:

```python
import base64
base64.b64decode("ZmxhZ3swcDNOX1ctM2J9").decode()
```

Output:

```text
flag{0p3N_W-3b}
```

---

## Flag

```
flag{0p3N_W-3b}
```

---

## Defensive takeaway

This challenge demonstrates several real-world security mistakes in one small scenario:

**`robots.txt` is not access control.**
The `Disallow: /` directive asks well-behaved crawlers to stay away. It does not prevent anyone from reading the file — or from visiting the paths it lists. In fact, `robots.txt` is publicly readable by design, so any path mentioned in it is effectively advertised to attackers. Never rely on it to protect sensitive content.

**Obfuscation is not encryption.**
Splitting a string into named chunks and scattering them across a config file is not security. The file even includes the comment *"Ofuscación ≠ seguridad"* ("Obfuscation ≠ security"). Base64 is an encoding, not encryption; anyone who can read the file can reassemble and decode it in seconds.

**Forgotten / staging hosts expand your attack surface.**
The maintenance page itself labels this host as an internal test environment. It should never have been reachable from the outside. Decommission hosts you no longer need, put staging environments behind a VPN or IP allowlist, and maintain an up-to-date inventory of all externally exposed services.

**Scan your own perimeter regularly.**
Running periodic `nmap` scans against your own IP ranges (or using an ASM tool) lets you catch forgotten services before attackers do.

---

## Tools used

| Tool | Purpose |
|------|---------|
| `nmap` | Port and service version discovery |
| Browser / `curl` | Browse the web service and retrieve `/robots.txt` |
| `base64` | Decode the obfuscated token |
