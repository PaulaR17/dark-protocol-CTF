**🌐 English · [Español](README.es.md)**

# 04 · Infiltrated profiles

> A credential dump full of decoys — find the right account, crack its hash with a targeted wordlist, and unlock the archive.

| | |
|---|---|
| **Tactic** | Credential Access (TA0006) |
| **Technique** | T1110.002 — Brute Force: Password Cracking |
| **Difficulty** | Easy |
| **Points** | 40 |
| **Author** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

## Scenario

Suspicious activity has been detected around an infrastructure technician. Internal records are inconsistent: duplicate accounts, references that don't appear in official documentation, and old backup entries that should have been deleted. A credential dump (`shadow.txt`) has been recovered, but it contains a mix of real accounts and deliberate decoys. Somewhere in there is a hash worth cracking.

## What you're given

```
./challenge/
├── cmp1.jpeg          # Simulated social-media images of the technician
├── cmp2.jpeg
├── cmp3.jpeg
├── cmp4.jpeg
├── cmp5.jpeg
├── perfiles_trabajadores.txt   # Internal worker profile registry
├── shadow.txt                  # Credential dump (mixed formats, many decoys)
└── protegido.zip               # Password-protected archive containing the flag
```

## Recon

**Step 1 — Read the worker profiles.**

`perfiles_trabajadores.txt` lists every account on the system. Most are routine, but a few stand out immediately:

```
usuario: carlos.m
nombre_completo: Carlos Martínez
departamento: Redes
rol: Técnico de infraestructura
observaciones: Contacto con proveedores de hardware. Responsable de red interna y backups nocturnos.
```

He is the only person with infrastructure-level access and responsibility for internal backups — the kind of access that makes a credential valuable. The file also contains several suspicious entries that cluster around the same identity:

```
usuario: carlitos
nombre_completo: Carlos Martínez (antiguo formato)
observaciones: Cuenta obsoleta. No usar. Posible duplicado de carlos.m.

usuario: carlos.m.old
observaciones: Último acceso en 2023. Deshabilitado por el equipo de IT.

usuario: .carlos_backup
observaciones: No aparece en base de datos. Revisar coincidencias con 'carlos.m'.

usuario: turko_carlos
observaciones: Usuario alternativo detectado en logs duplicados.
```

The nickname **turko** appears here — file it away.

**Step 2 — Study the images.**

`cmp1.jpeg` through `cmp5.jpeg` are simulated snapshots from the technician's public social-media presence. They contain personal references: a pet name (**Turko**), years, and short phrases. This is the raw material for a targeted password attack. Gather everything: names, dates, nicknames, pet names, significant numbers.

**Step 3 — Inspect the hash dump.**

`shadow.txt` mixes real shadow-style entries (SHA-512 with `$6$`) and a single entry in a very different format:

```
carlos.m:8e82b66aba95efb4f34df2e9bf4c5660
```

That is a plain **MD5 hash** — no salt, no rounds. Every other crackable account uses heavily salted SHA-512. The anomaly is the signal: `carlos.m` is the target.

The other Carlos-adjacent entries (`carlitos`, `carlos.m.old`, `.carlos_backup`, `turko_carlos`) all have either locked accounts (`!`) or SHA-512 hashes with fake-looking salt fields — deliberate decoys to waste time on the wrong hash.

## Step-by-step solution

### 1. Identify the target hash

Pull the relevant line from `shadow.txt`:

```
carlos.m:8e82b66aba95efb4f34df2e9bf4c5660
```

Hash type: MD5 (hashcat mode `-m 0`, john format `--format=raw-md5`).

### 2. Build a custom wordlist with CUPP

Generic wordlists like `rockyou.txt` won't crack a password built from personal details. The right tool is **CUPP** (Common User Passwords Profiler), which generates a targeted list from OSINT you collected in steps 1 and 2.

```bash
pip install cupp        # or: git clone https://github.com/Mebus/cupp
cupp -i
```

CUPP will ask a series of questions. Feed it what the images and profile reveal — pet name **Turko**, relevant years, nicknames, etc. CUPP combines these with common substitutions (capital letters, numbers appended, leet-speak) and writes a `carlos.txt` (or whatever name you choose) wordlist.

Key OSINT facts to enter:
- First name: `Carlos`
- Nickname: `turko`
- Pet name: `Turko`
- Significant year/number: `21` (and any other years visible in the images)

### 3. Crack the hash

**Option A — hashcat**

```bash
hashcat -m 0 shadow.txt custom.txt
```

`-m 0` selects raw MD5. hashcat will scan every candidate in your wordlist against the hash.

**Option B — John the Ripper**

```bash
john --format=raw-md5 --wordlist=custom.txt shadow.txt
john --show --format=raw-md5 shadow.txt
```

Either tool will recover the plaintext password: **`turko21`**

The password is exactly the kind of combination CUPP is designed to generate: pet name + short number, with a lowercase-first variant. No dictionary in the world has it pre-built — but a profile-driven wordlist produces it in seconds.

### 4. Extract the archive

```bash
unzip -P turko21 protegido.zip
```

This extracts `flag.txt`. Verified: the command succeeds and the file contains the flag.

```
flag{0s1nt_tuRk0_tr4ck3d}
```

## Flag

```
flag{0s1nt_tuRk0_tr4ck3d}
```

## Defensive takeaway

This challenge demonstrates a complete OSINT-to-cracked-credential pipeline:

1. **Personal info on social media feeds password cracking.** A pet name and a year combine into a crackable password in minutes when an attacker uses CUPP. Avoid using any personally identifiable information in passwords.
2. **MD5 without a salt is cryptographically broken for password storage.** A modern password hash must use a slow, salted algorithm (bcrypt, Argon2, scrypt). Note how every other account in `shadow.txt` uses SHA-512 with many rounds — `carlos.m` was the weakest link precisely because it used the weakest scheme.
3. **Stale credential dumps are a liability.** The presence of `.old`, `_backup`, and legacy account variants in the same dump expands the attack surface and leaks organisational structure. Purge expired credentials and audit your dumps.
4. **MFA closes the gap.** Even if a password is cracked, a second factor prevents immediate access. Enforce MFA on all accounts with infrastructure access.

## Tools used

| Tool | Purpose |
|------|---------|
| [CUPP](https://github.com/Mebus/cupp) | Build a targeted wordlist from OSINT profile data |
| [hashcat](https://hashcat.net/hashcat/) | Crack the MD5 hash (`-m 0`) |
| [John the Ripper](https://www.openwall.com/john/) | Alternative hash cracker (`--format=raw-md5`) |
| `unzip` | Extract the password-protected archive |
| Manual OSINT | Analyse images and profile records to gather personal details |
