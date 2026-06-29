**🌐 English · [Español](README.es.md)**

# 06 · Obfuscated runtime

> A file that lies about being a PNG hides a cached chunk of bytecode — and that bytecode validates keys with logic, not luck.

| | |
|---|---|
| **Tactic** | Defense Evasion (TA0005) |
| **Technique** | T1027 — Obfuscated Files or Information |
| **Difficulty** | Medium |
| **Points** | 75 |
| **Author** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Scenario

An offline forensic audit recovers an evidence package from a legacy system. The export was produced on a machine with no network connectivity, using old "offline validation" logic. One file in the package claims to be a screenshot — `evidence.png` — but no image viewer will open it.

The original documentation is gone. The notes left behind say the system relied on **cached runtime artifacts** and warns against purging them "to keep legacy compatibility." The validator rejects every key you throw at it and just prints `Incorrecto.`

Your job: figure out **what it really validates**, then make it reveal the flag.

The challenge name — *Obfuscated runtime* — and the eventual flag (`Logic over Luck`) are the whole hint. You are not meant to guess or brute force a key. You are meant to **read the compiled logic and understand it**.

---

## What you're given

A single file:

```text
./challenge/evidence.png
```

That is it. No source, no README inside the challenge, no key.

---

## Recon

### 1. The extension is a lie — check the magic bytes

Never trust a file extension. The first thing any analyst does is ask the file *what it actually is* by looking at its header (its "magic bytes"), not its name:

```bash
file challenge/evidence.png
```

```text
challenge/evidence.png: Zip archive data, at least v1.0 to extract, compression method=store
```

A real PNG starts with the bytes `89 50 4E 47` (`\x89PNG`). This file does not — it starts with `PK\x03\x04`, the signature of a **ZIP archive**. The `.png` extension is pure misdirection. This is textbook **T1027 (Obfuscated Files or Information)**: hide a container behind a harmless-looking extension so casual inspection (and naive tooling) skips over it.

### 2. Extract it and walk the *entire* tree — including dotfiles

Treat it as the archive it is. Any of `unzip`, `7z`, or Python's `zipfile` works:

```bash
mkdir loot && cd loot
unzip ../challenge/evidence.png
```

Now the critical step: list **every** file, including hidden directories. Forensic artifacts love to hide in dot-directories (`.cache`) and Python's `__pycache__`. A plain `ls` or a file-manager with "show hidden" turned off would miss them:

```bash
find . -type f | sort
```

```text
./offline_audit/README.txt
./offline_audit/config/config.ini
./offline_audit/docs/notes.txt
./offline_audit/legacy_backup/.cache/__pycache__/access_check.pyc
./offline_audit/legacy_backup/legacy_check.sh
./offline_audit/logs/auth.log
./offline_audit/logs/debug.log
./offline_audit/logs/system.log
./offline_audit/screenshots/login.png
```

Most of this is **decoy / flavor** designed to waste your time:

- `README.txt`, `docs/notes.txt`, `config/config.ini` — Spanish-language "audit" prose. `config.ini` even brags `hashing = disabled` and `purge_on_exit = false` (a nudge that something was *cached* and *not* deleted).
- `logs/*.log` — long, repetitive log files (`auth.log`, `debug.log` with hundreds of `Iteración NNN` lines). Pure noise.
- `legacy_check.sh` — a fake validator. Read it and it *always* exits with `Validación fallida`. It never checks anything real. A trap to make you think the bash script is the target.
- `screenshots/login.png` — a throwaway.

The real prize is the file hiding three directories deep, inside a hidden `.cache` folder, inside `__pycache__`:

```text
offline_audit/legacy_backup/.cache/__pycache__/access_check.pyc
```

A **`.pyc` file is compiled Python bytecode** — the cached output Python writes so it does not have to recompile `access_check.py` every run. The source `.py` was removed, but the compiled cache remained (exactly what the notes warned about). And compiled bytecode is **not** secure: it can be read and decompiled.

---

## Step-by-step solution

### 3. Identify the bytecode version

Look at the first 4 bytes of the `.pyc` — they are the **magic number** that pins the exact Python version:

```bash
xxd offline_audit/legacy_backup/.cache/__pycache__/access_check.pyc | head -2
```

```text
00000000: 550d 0d0a 0000 0000 6a0b 8169 3206 0000  U.......j..i2...
00000010: e300 0000 0000 0000 0000 0000 0000 0000  ................
```

The magic `55 0d 0d 0a` corresponds to **Python 3.11**. This matters: if your local interpreter is a *different* version (e.g. 3.12, whose magic is `cb 0d 0d 0a`), the standard library `marshal` module will refuse to load the code object:

```text
ValueError: bad marshal data (unknown type code)
```

That is not corruption — it is a version mismatch. You have three options:

1. **Use a matching Python 3.11** to load it natively, or
2. **Decompile with [`pycdc`](https://github.com/zrax/pycdc)** (a standalone C++ decompiler that does not care which Python you run), or
3. **Read the code object cross-version with [`xdis`](https://pypi.org/project/xdis/)** (`pip install xdis`), which parses `.pyc` files from other versions.

> If `pycdc` is available, `pycdc access_check.pyc` gives you readable (if ugly) Python in one shot — that is the fastest route. Below we use `xdis` because it works regardless of the local interpreter and lets us dump the constants directly, which is all we truly need.

### 4. Pull out the constants and function structure

The constants embedded in a code object are the keys to the kingdom. Load the module and walk every nested code object:

```python
from xdis import load_module

path = "offline_audit/legacy_backup/.cache/__pycache__/access_check.pyc"
res = load_module(path)
co  = res[3]  # the top-level code object

def walk(c, depth=0):
    pad = "  " * depth
    print(f"{pad}CODE <{c.co_name}> args={c.co_argcount} vars={c.co_varnames}")
    print(f"{pad}  names: {c.co_names}")
    for k in c.co_consts:
        if hasattr(k, "co_name"):
            walk(k, depth + 1)
        else:
            print(f"{pad}  const: {type(k).__name__} {k!r}")

walk(co)
```

The output reveals the three secrets up top and the four helper functions:

```text
const: int 24                              # LEN
const: int 633633064                       # TARGET_CRC
const: str 'W3uE2bqVtWCyweB6zV1xwiEC5VO5'  # FLAG_B64

CODE <rol8>  vars=('x','r')           consts: 7, 8, 255
CODE <transform> vars=('data','state','out','i','b','t')  consts: 195, 7, 255
CODE <keystream_from> vars=('transformed','n','seed','table','ks','i','k')
     consts: 11, 255, [18,167,92,225,63,144,43,214,68,25,254,7,184,99,205,33], 16, 3, 8
CODE <decrypt_flag> vars=('transformed','cipher','ks','plain')
CODE <main> vars=('s','data','tr','crc')   consts: 4294967295, ...
```

So the three program constants are:

| Constant | Value | Meaning |
|---|---|---|
| `LEN` | `24` | Required key length (in bytes) |
| `TARGET_CRC` | `633633064` (`0x25C47928`) | The value the validation must match |
| `FLAG_B64` | `W3uE2bqVtWCyweB6zV1xwiEC5VO5` | Base64 of the **encrypted** flag |

### 5. Read the validation flow (`main`)

Disassembling `main` (the `co_names` list — `stdin`, `readline`, `encode`, `transform`, `zlib`, `crc32`, `TARGET_CRC`, `decrypt_flag` — already tells the story) shows the control flow:

```python
def main():
    sys.stdout.write("Introduce la llave de acceso:\n> ")
    sys.stdout.flush()
    s = sys.stdin.readline().rstrip("\n")
    if not s:
        print("Llave invalida, sigue intentandolo.")
        return
    data = s.encode("utf-8")
    tr   = transform(data)                       # <-- input is transformed FIRST
    crc  = zlib.crc32(tr) & 0xFFFFFFFF           # 4294967295 == 0xFFFFFFFF
    if crc == TARGET_CRC:
        print(decrypt_flag(tr))                  # correct -> derive & print the flag
    else:
        print("Incorrecto.")
```

The logic is now plain:

1. Read the key, require a non-empty line.
2. **Transform** the key bytes (it does *not* compare your raw input).
3. Compute `crc32(transform(key)) & 0xFFFFFFFF`.
4. If that equals `TARGET_CRC`, decrypt and print the flag.

(There is also a `len(key) == LEN` check in the original source; the comparison `crc == TARGET_CRC` is the gate that actually unlocks the flag.)

### 6. Reconstruct `rol8` and `transform`

`rol8` is a classic **8-bit rotate-left**. Its constants `7, 8, 255` and the shift/or pattern give:

```python
def rol8(x, r):
    r &= 7                                   # 7  -> keep rotation in 0..7
    return ((x << r) | (x >> (8 - r))) & 255 # 8 and 255 -> wrap to one byte
```

`transform` keeps a running `state` (seeded with `195` = `0xC3`) that mutates every iteration, mixing in the byte value and the index, then rotates:

```python
def transform(data):
    state = 195                              # 0xC3
    out   = bytearray(len(data))
    for i, b in enumerate(data):
        state  = (state ^ b ^ (i + 7)) & 255 # state depends on this byte + position
        t      = b ^ state
        out[i] = rol8(t, i)                  # rotate by the index
    return bytes(out)
```

> **A subtle, beautiful detail.** Substitute the state update into `t`:
> `t = b ^ state = b ^ (state_prev ^ b ^ (i+7)) = state_prev ^ (i+7)`.
> The byte `b` **cancels out**! Each output byte therefore depends only on the *previous* state, i.e. on bytes `0 .. i-1`. Consequences worth understanding (this is the "logic"):
> - `out[0]` is **constant** for every possible key (`rol8(195 ^ 7, 0) = 196`).
> - The **last** key byte (index 23) never reaches any output — it is a *don't-care* byte. At least 256 different 24-byte keys produce the identical `tr` and identical CRC.
>
> You only learn this by reading the transform. It is exactly why "logic" beats "luck" here.

### 7. Reconstruct `keystream_from` and `decrypt_flag`

`decrypt_flag` base64-decodes `FLAG_B64`, builds a keystream from the transformed key, and XORs:

```python
def decrypt_flag(transformed):
    cipher = base64.b64decode(FLAG_B64.encode())
    ks     = keystream_from(transformed, len(cipher))
    plain  = bytes(c ^ k for c, k in zip(cipher, ks))
    return plain.decode("utf-8")
```

The keystream is seeded from the **byte-sum** of the transformed block and stretched with a fixed 16-byte table plus per-index mixing and a rotate:

```python
def keystream_from(transformed, n):
    seed  = (sum(transformed) * 11) & 255            # consts: 11, 255
    table = [18,167,92,225,63,144,43,214,68,25,254,7,184,99,205,33]
    ks = bytearray(n)
    for i in range(n):
        k = (seed ^ table[i % 16]) & 255             # 16-entry table
        k = (k + i * 3) & 255                        # consts: 3, 255
        ks[i] = rol8(k, i % 8)                       # const: 8
    return bytes(ks)
```

Decoding `FLAG_B64` confirms the design: it is **21 bytes**, exactly `len("flag{L0g1c_0v3r_LuCk}")`. So the flag is a one-time-pad-style XOR of a 21-byte ciphertext with a 21-byte keystream:

```python
import base64
cipher = base64.b64decode("W3uE2bqVtWCyweB6zV1xwiEC5VO5")
print(len(cipher))            # 21
print(cipher.hex())           # 5b7b84d9ba95b560b2c1e07acd5d71c22102e553b9
```

### 8. The "Logic over Luck" trap — why a CRC collision is *not* enough

It is tempting to chase a key that simply makes `crc32(transform(key)) == TARGET_CRC`. **Do not.** Two reasons, and understanding both is the lesson of this challenge:

**(a) Brute force is hopeless.** A 24-character key against a 32-bit CRC means a random hit has probability ≈ `1 / 2^32`. A quick demonstration — millions of random printable keys, zero matches:

```python
import zlib, random, string, time
charset = (string.ascii_letters + string.digits + "_-{}!?@#").encode()
t0, tries = time.time(), 0
while time.time() - t0 < 90:
    key = bytes(random.choice(charset) for _ in range(24)); tries += 1
    if (zlib.crc32(transform(key)) & 0xFFFFFFFF) == 633633064:
        print("hit", key); break
print(tries, "tries, no hit")   # ~6.8 million tries, nothing
```

**(b) Even a *valid* collision can print garbage.** CRC32 is only an integrity checksum, so collisions exist and can be *forged* with linear algebra over GF(2). But the flag does **not** come from the CRC — it comes from `decrypt_flag`, whose keystream `seed = (sum(tr) * 11) & 255`. A key chosen only to match the CRC produces some arbitrary `tr` with the *wrong* byte-sum, so `decrypt_flag` returns nonsense:

```python
# A forged 24-byte key that DOES satisfy crc32(transform(key)) == TARGET_CRC ...
# ... but whose sum(tr) % 256 != 237, so:
decrypt_flag(transform(forged_key))  # -> b'\xc1\x1f\xefJ\x86q...'  (garbage, not a flag)
```

That is the entire point of the title: passing the checksum by **luck** is not the same as satisfying the underlying **logic**.

### 9. Solve it with logic

Because the keystream depends only on `seed`, and the flag is `cipher XOR keystream`, you can recover the answer **without ever finding a key**. Compute the true keystream as `cipher XOR flag_template`, or — more directly — find the one `seed` that makes the plaintext printable. Working backward (`rol8` inverts to `ror8`) shows every byte agrees on a single value:

```python
def ror8(x, r):
    r &= 7
    return ((x >> r) | (x << (8 - r))) & 255

true_ks = bytes(c ^ f for c, f in zip(cipher, b"flag{L0g1c_0v3r_LuCk}"))
for i, ks in enumerate(true_ks):
    k    = ror8(ks, i % 8)
    base = (k - i * 3) & 255
    seed = base ^ [18,167,92,225,63,144,43,214,68,25,254,7,184,99,205,33][i % 16]
    print(i, seed)        # prints 47 on EVERY line -> seed is uniquely 47
```

Every index yields **`seed = 47`**. Since `seed = (sum(tr) * 11) & 255` and `11` is invertible mod 256, this means `sum(tr) % 256 == 237`. Feed `seed = 47` straight into the decryption:

```python
def keystream_from(seed, n):
    table = [18,167,92,225,63,144,43,214,68,25,254,7,184,99,205,33]
    ks = bytearray(n)
    for i in range(n):
        k = (seed ^ table[i % 16]) & 255
        k = (k + i * 3) & 255
        ks[i] = rol8(k, i % 8)
    return bytes(ks)

ks    = keystream_from(47, len(cipher))
plain = bytes(c ^ k for c, k in zip(cipher, ks))
print(plain.decode())     # flag{L0g1c_0v3r_LuCk}
```

### 10. Confirm against the real program

To prove the reconstruction end-to-end you can build a key that satisfies **both** constraints — `crc32(transform(key)) == TARGET_CRC` **and** `sum(tr) % 256 == 237` (so `seed == 47`). Exploiting the don't-care last byte and the linearity of CRC32, one such 24-byte key reproduces the gate and decrypts correctly:

```python
key = bytes.fromhex("cc090a0b0c0d0e0f1011121314151617181938eb594a4d41")
tr  = transform(key)
assert (zlib.crc32(tr) & 0xFFFFFFFF) == 633633064   # passes the CRC gate
assert sum(tr) % 256 == 237                          # -> seed 47
print(decrypt_flag(tr))                              # flag{L0g1c_0v3r_LuCk}
```

> Note on actually *typing* a key into the live `.pyc`: `main` reads the key as a UTF-8 string, so a runnable key must be 24 bytes that are also a valid 24-byte UTF-8 string (i.e. printable ASCII). High bytes like `0xCC` expand to 2 bytes under UTF-8 and break the `len == 24` check. The clean, version-independent way to defeat this challenge is the **logic solve** in step 9 — you derive the flag from `FLAG_B64` and the recovered `seed` without depending on the runtime at all.

---

## Flag

```text
flag{L0g1c_0v3r_LuCk}
```

---

## Defensive takeaway

- **Identify files by content, not by extension.** `evidence.png` was a ZIP. Magic-byte / extension mismatch is a classic evasion (**T1027**); always run `file` (or check headers) before trusting a name. Automated pipelines that key off extensions are easy to slip past.
- **Enumerate hidden paths.** The real artifact lived in `legacy_backup/.cache/__pycache__/`. Forensic and detection tooling must traverse dotfiles, `__pycache__`, and other "cache" directories — attackers and stale systems hide things exactly there. `find -type f` beats a file browser with hidden files off.
- **Compiled bytecode is not a secret store.** A `.pyc` is trivially decompiled (`pycdc`) or read cross-version (`xdis`), and its constants (`LEN`, `TARGET_CRC`, `FLAG_B64`, lookup tables) are right there in the clear. Never put secrets or trusted validation logic in client-distributed bytecode — anything shipped to the user is recoverable.
- **CRC32 is an integrity checksum, not a validator.** It is fast, *linear*, collision-prone, and forgeable. Using it to "authenticate" a key is broken by design: collisions exist, and the value can be engineered. Use a real keyed primitive (HMAC) if you need authentication, and never rely on a checksum to protect a secret.
- **Understand the algorithm — don't brute force blindly.** The flag literally spells out the lesson: *Logic over Luck*. Reading the transform reveals a cancelling state, a constant first byte, a don't-care last byte, and a `seed` that fully determines the keystream — turning an impossible `2^32` search into a one-line derivation.

---

## Tools used

| Tool | Purpose |
|---|---|
| `file` | Detect the real type behind the `.png` extension (it is a ZIP) |
| `unzip` / `7z` / Python `zipfile` | Extract the container |
| `find` | Enumerate the full tree, including hidden `.cache` / `__pycache__` |
| `xxd` | Read the `.pyc` magic bytes to identify the Python version (3.11) |
| [`pycdc`](https://github.com/zrax/pycdc) | Decompile the `.pyc` to readable Python (version-independent) |
| [`xdis`](https://pypi.org/project/xdis/) | Load the code object cross-version; dump constants and disassembly |
| Python (`marshal`, `dis`, `zlib.crc32`, `base64`) | Inspect bytecode, reconstruct the logic, and decrypt the flag |
