**🌐 English · [Español](README.es.md)**

# 02 · Restricted Area

> A forgotten staging server left in the open — find what was never meant to be public.

| | |
|---|---|
| **Tactic** | Initial Access (TA0001) |
| **Technique** | T1190 — Exploit Public-Facing Application |
| **Difficulty** | Easy |
| **Points** | 30 |
| **Author** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Scenario

The web service from the previous challenge turns out to be a forgotten staging/test environment — temporarily exposed and never properly isolated from the outside world. Inside, there are undocumented routes, inconsistently applied access controls, and resources that were never intended to be reachable from the internet.

Your goal: determine what is still live, what leaked, and how far you can get.

---

## What you're given

A running nginx web server (Dockerfile + static site). The landing page (`/`) shows a generic maintenance message:

```
Servicio temporalmente no disponible
Este servidor se encuentra actualmente en mantenimiento programado.
La indexación automática está deshabilitada en este servidor.
```

Autoindex is disabled (`autoindex off` in `nginx.conf`), and `/admin/` returns 403. Everything looks locked down — but looks can be deceiving.

---

## Recon

### Step 1 — Read robots.txt

`robots.txt` is traditionally a hint to search engines about what *not* to index. Attackers read it for exactly the same reason: it lists paths the server owner wanted to hide.

```
GET /robots.txt
```

The file contains `Disallow: /` (block everything), but if you read past that, there is a large commented section that is far more interesting:

```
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
...
# tmp_A = Zmxh
# tmp_B = Z3sw
# tmp_C = cDNO
# tmp_D = X1ct
# tmp_E = M2J9
#
# unir(tmp_A..tmp_E) -> token_final
```

Concatenating `tmp_A` through `tmp_E` in order gives: `ZmxhZ3swcDNOX1ctM2J9`

That is a base64 string. Decoding it:

```bash
echo "ZmxhZ3swcDNOX1ctM2J9" | base64 -d
# flag{0p3N_W-3b}
```

This is the flag from challenge 01. The staging server leaked it right inside its own `robots.txt`. The embedded comment even quotes the lesson: *"Ofuscación ≠ seguridad"* — obfuscation is not security.

### Step 2 — Directory/path enumeration

The visible surface is minimal, but staging servers frequently have undocumented paths. Use a fuzzer to discover them:

```bash
ffuf -u http://TARGET/FUZZ -w /usr/share/seclists/Discovery/Web-Content/common.txt -mc 200,301,302
# or
gobuster dir -u http://TARGET -w /usr/share/wordlists/dirb/common.txt
```

Discovered paths (also visible in the file layout):

| Path | What it is |
|---|---|
| `/portal/` | Internal portal with an access gate |
| `/status/` | Status endpoint — reports "OK", all services nominal |
| `/decoys/` | Leftover debug files |
| `/downloads/` | Backup archive |

The `/decoys/notes.txt` file summarises the whole situation in one line:

```
TODO: remove legacy routes before production.
```

And `/decoys/admin.html` is a dead end — just a static 403 page.

---

## Step-by-step solution

### Step 3 — Bypass the portal's client-side access control

Navigate to `/portal/`. The page presents an input labelled "Clave de verificación" (verification key) and a lock button. It tells you:

> Para continuar, debes demostrar que has obtenido el hallazgo anterior. Pista: deriva la clave de verificación a partir del contenido dentro de `{ }` del resultado del anterior reto, pero invertido.

Translation: take the content between `{` and `}` from the previous flag and reverse it.

Previous flag: `flag{0p3N_W-3b}` → inner part: `0p3N_W-3b` → reversed: **`b3-W_N3p0`**

Before typing anything, open your browser's DevTools and read the JavaScript source (`/portal/app.js`). The entire "access control" is there:

```js
async function sha256(text) {
  const enc = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", enc);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

const EXPECTED_HASH = "d2277b5d3ed881a5aa5331699ddac64bb5c3907e59da673b01fe3615c016c0e7";

btn.addEventListener("click", async () => {
  const h = await sha256(value);
  if (h === EXPECTED_HASH) {
    hiddenArea.classList.remove("hidden");   // ← shows the download link
  } else {
    hiddenArea.classList.add("hidden");
  }
});
```

This check runs entirely in your browser. There are two ways to bypass it:

**Option A — Supply the correct key.**
The SHA-256 of `b3-W_N3p0` is exactly `d2277b5d3...c016c0e7`. Type `b3-W_N3p0` into the input field and click Unlock. The hidden area appears with the link to `backup.zip`.

**Option B — Bypass outright via the console.**
Because the check is client-side, you can skip it entirely:

```js
// In the browser console:
document.getElementById("hiddenArea").classList.remove("hidden");
```

Or just request the file directly — there is no server-side guard:

```bash
curl -O http://TARGET/downloads/backup.zip
```

This is the core lesson: **client-side checks are not access controls.** Any user can read the JavaScript, modify the DOM, or simply request the protected resource directly. The server never verifies anything.

### Step 4 — Download and inspect backup.zip

```bash
curl -O http://TARGET/downloads/backup.zip
unzip -l backup.zip
```

Contents:

```
Archive:  backup.zip
  Length      Date    Time    Name
---------  ---------- -----   ----
     1374  2026-01-29 18:11   archive.id
     2914  2026-01-29 18:23   checksum.log
    27862  2026-01-29 18:12   NOTAS_INTERNAS.docx
      750  2026-01-29 14:08   policy.txt
---------                     -------
    32900                     4 files
```

The `policy.txt` file explains in plain text why insecure mechanisms are still in place:

> Por motivos de compatibilidad y legacy, algunos sistemas continúan utilizando mecanismos antiguos para validación y control de integridad.

The interesting file is `checksum.log`.

### Step 5 — Decode the payload in checksum.log

`checksum.log` is a verbose integrity-verification log from an automated backup process. Most of it is noise — but buried inside are four labelled lines:

```
L2: zMgNjQgNWYgNTcgMzMgNjIgN
L0: NjYgNmMgNjEgNjcgN2IgNTIgMzM
L3: WYgNDEgNjMgMzMgNzMgMzUgN2QgMGE=
L1: gNzMgNzQgNzIgMzEgNjMgNzQgM
```

The log itself tells you what to do:

```
# Pista (legacy): ordenar por sufijo numérico ascendente -> L0,L1,L2,L3
# Pista (legacy): decodificar base64 -> salida "ascii-hex con espacios"
# Pista (legacy): interpretar pares hex -> texto final
```

**Step A — sort by suffix, concatenate:**

```
L0 + L1 + L2 + L3 =
NjYgNmMgNjEgNjcgN2IgNTIgMzMgNzMgNzQgNzIgMzEgNjMgNzQgMzMgNjQgNWYgNTcgMzMgNjIgNWYgNDEgNjMgMzMgNzMgMzUgN2QgMGE=
```

**Step B — base64 decode:**

```bash
echo "NjYgNmMgNjEgNjcgN2IgNTIgMzMgNzMgNzQgNzIgMzEgNjMgNzQgMzMgNjQgNWYgNTcgMzMgNjIgNWYgNDEgNjMgMzMgNzMgMzUgN2QgMGE=" | base64 -d
# 66 6c 61 67 7b 52 33 73 74 72 31 63 74 33 64 5f 57 33 62 5f 41 63 33 73 35 7d 0a
```

**Step C — interpret each pair as an ASCII hex code:**

```python
hex_pairs = "66 6c 61 67 7b 52 33 73 74 72 31 63 74 33 64 5f 57 33 62 5f 41 63 33 73 35 7d 0a".split()
print(''.join(chr(int(h, 16)) for h in hex_pairs))
```

Output:

```
flag{R3str1ct3d_W3b_Ac3s5}
```

Or in one shell pipeline:

```bash
python3 -c "
import base64
L0='NjYgNmMgNjEgNjcgN2IgNTIgMzM'
L1='gNzMgNzQgNzIgMzEgNjMgNzQgM'
L2='zMgNjQgNWYgNTcgMzMgNjIgN'
L3='WYgNDEgNjMgMzMgNzMgMzUgN2QgMGE='
hex_str = base64.b64decode(L0+L1+L2+L3).decode()
print(''.join(chr(int(h,16)) for h in hex_str.split()))
"
```

---

## Flag

```
flag{R3str1ct3d_W3b_Ac3s5}
```

---

## Defensive takeaway

| Vulnerability | Fix |
|---|---|
| Client-side access control | All access decisions must happen on the server. JavaScript in the browser is fully readable and modifiable by the user — it is not a security boundary. |
| Staging environment exposed to the internet | Staging servers must be network-isolated (VPN, internal network, IP allowlist) or fully decommissioned. Temporary exposure becomes permanent exposure. |
| Sensitive data in robots.txt | `robots.txt` is public by design. Never list confidential paths, embed encoded secrets, or leave debug comments in it. |
| Backup archive reachable via HTTP | Backups must never be placed inside the web root. Store them in a location that is not served by the web server, ideally off-host and encrypted. |
| Secrets encoded rather than absent | Encoded ≠ encrypted ≠ safe. `base64` is trivially reversible. Multi-step encoding (base64 → hex → text) adds confusion, not security. The data in `checksum.log` and `robots.txt` shows this clearly. |

---

## Tools used

| Tool | Purpose |
|---|---|
| `ffuf` / `gobuster` | Directory and path enumeration to find `/portal/`, `/status/`, `/decoys/`, `/downloads/` |
| Browser DevTools | Read and analyse `/portal/app.js`; manipulate the DOM to bypass the client-side check |
| `curl` | Download `backup.zip` directly, bypassing the portal entirely |
| `unzip` | Inspect and extract the archive |
| `base64` | Decode the obfuscated fragments in `robots.txt` and `checksum.log` |
| `python3` | Parse the hex-encoded payload in `checksum.log` and recover the flag |
