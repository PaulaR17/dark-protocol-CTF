**🌐 English · [Español](README.es.md)**

<div align="center">

# 🛰️ Dark Protocol — CTF

**A beginner-friendly Capture The Flag, designed and run for the [H4cknet](https://github.com/PaulaR17) club.**

9 progressive challenges · 8 MITRE ATT&CK tactics · one connected incident story.

![Challenges](https://img.shields.io/badge/challenges-9-8a2be2)
![Total points](https://img.shields.io/badge/total%20points-470-9932cc)
![Participants](https://img.shields.io/badge/participants-16-6a5acd)
![MITRE ATT&CK](https://img.shields.io/badge/MITRE%20ATT%26CK-8%20tactics-b22222)
![Level](https://img.shields.io/badge/level-beginner-2e8b57)
![Writeups](https://img.shields.io/badge/writeups-English-informational)

</div>

---

## About

**Dark Protocol** is a Capture The Flag competition I designed and deployed for people getting started in
cybersecurity. It was run at the **SciTechDay** event with **16 participants**, as part of the **H4cknet** club.

Instead of nine disconnected puzzles, the challenges follow a single storyline: the security audit of a fictional
company, **Synarchy**, whose breach turns out not to be one dramatic exploit but *a chain of small, ordinary bad
practices* — an exposed staging server, a forgotten backup, a reused secret, a token left behind. The final
challenge ties the whole thread together.

This repository is the **author's companion** to the event. For every challenge you get:

- 📁 the **full, replayable source** (`challenge/`) — Docker setups, web apps, binaries, captures and handouts;
- 📝 a **detailed English writeup** (`README.md`) — recon, step-by-step solution, the flag, and a defensive takeaway.

> ⚠️ **Spoiler warning:** the competition has concluded, so these writeups contain **full solutions and flags**.
> If you want to *play* first, jump to [Play it yourself](#play-it-yourself) and avoid the writeups until you're done.

---

## The challenges

<table>
  <tr>
    <td align="center" width="33%"><a href="challenges/01-open-doors/"><img src="challenges/01-open-doors/cover.jpg" width="240"><br><b>01 · Open Doors</b></a><br><sub>Discovery · Easy · 30 pts</sub></td>
    <td align="center" width="33%"><a href="challenges/02-restricted-area/"><img src="challenges/02-restricted-area/cover.jpg" width="240"><br><b>02 · Restricted Area</b></a><br><sub>Initial Access · Easy · 30 pts</sub></td>
    <td align="center" width="33%"><a href="challenges/03-incident-media/"><img src="challenges/03-incident-media/cover.jpg" width="240"><br><b>03 · Incident media</b></a><br><sub>Collection · Medium · 50 pts</sub></td>
  </tr>
  <tr>
    <td align="center"><a href="challenges/04-infiltrated-profiles/"><img src="challenges/04-infiltrated-profiles/cover.jpg" width="240"><br><b>04 · Infiltrated profiles</b></a><br><sub>Credential Access · Easy · 40 pts</sub></td>
    <td align="center"><a href="challenges/05-maintenance-token/"><img src="challenges/05-maintenance-token/cover.jpg" width="240"><br><b>05 · Maintenance token</b></a><br><sub>Credential Access · Medium · 65 pts</sub></td>
    <td align="center"><a href="challenges/06-obfuscated-runtime/"><img src="challenges/06-obfuscated-runtime/cover.jpg" width="240"><br><b>06 · Obfuscated runtime</b></a><br><sub>Defense Evasion · Medium · 75 pts</sub></td>
  </tr>
  <tr>
    <td align="center"><a href="challenges/07-internal-traffic-audit/"><img src="challenges/07-internal-traffic-audit/cover.jpg" width="240"><br><b>07 · Internal traffic audit</b></a><br><sub>Exfiltration · Easy · 40 pts</sub></td>
    <td align="center"><a href="challenges/08-crossed-traces/"><img src="challenges/08-crossed-traces/cover.jpg" width="240"><br><b>08 · Crossed traces</b></a><br><sub>Reconnaissance · Medium · 65 pts</sub></td>
    <td align="center"><a href="challenges/09-final-audit-chained-failure/"><img src="challenges/09-final-audit-chained-failure/cover.jpg" width="240"><br><b>09 · Final Audit</b></a><br><sub>Impact · Medium · 75 pts</sub></td>
  </tr>
</table>

### Summary

| # | Challenge | Tactic (MITRE) | Technique | Difficulty | Points |
|--:|-----------|----------------|-----------|:----------:|-------:|
| 01 | [Open Doors](challenges/01-open-doors/) | Discovery `TA0007` | T1046 — Network Service Discovery | Easy | 30 |
| 02 | [Restricted Area](challenges/02-restricted-area/) | Initial Access `TA0001` | T1190 — Exploit Public-Facing Application | Easy | 30 |
| 03 | [Incident media](challenges/03-incident-media/) | Collection `TA0009` | T1027 — Obfuscated Files or Information | Medium | 50 |
| 04 | [Infiltrated profiles](challenges/04-infiltrated-profiles/) | Credential Access `TA0006` | T1110.002 — Password Cracking | Easy | 40 |
| 05 | [Maintenance token](challenges/05-maintenance-token/) | Credential Access `TA0006` | T1552 — Unsecured Credentials | Medium | 65 |
| 06 | [Obfuscated runtime](challenges/06-obfuscated-runtime/) | Defense Evasion `TA0005` | T1027 — Obfuscated Files or Information | Medium | 75 |
| 07 | [Internal traffic audit](challenges/07-internal-traffic-audit/) | Exfiltration `TA0010` | T1041 — Exfiltration Over C2 Channel | Easy | 40 |
| 08 | [Crossed traces](challenges/08-crossed-traces/) | Reconnaissance `TA0043` | T1592 — Gather Victim Host Information | Medium | 65 |
| 09 | [Final Audit: Chained failure](challenges/09-final-audit-chained-failure/) | Impact `TA0040` | T1550 — Use Alternate Authentication Material | Medium | 75 |
| | | | | **Total** | **470** |

---

## MITRE ATT&CK coverage

The challenges were intentionally mapped across the kill chain so that finishing the CTF means touching **8 different
tactics**, from first recon to final impact:

`Reconnaissance` → `Initial Access` → `Discovery` → `Credential Access` → `Defense Evasion` → `Collection` → `Exfiltration` → `Impact`

The capstone (**09 · Final Audit**) deliberately re-uses skills from earlier challenges — staging exposure (#02),
JWT abuse (#05), traffic reconstruction (#07), steganography (#03/#08) and bytecode reversing (#06) — to show how
isolated weaknesses combine into a full compromise.

## Skills you'll practice

- **Enumeration & recon** — port scanning, `robots.txt`, directory fuzzing (`ffuf`/`gobuster`), unlinked routes
- **Web security** — client-side access-control bypass, exposed backups, JWT forging (HS256)
- **Password cracking** — `john`, `hashcat`, OSINT-driven custom wordlists (`cupp`), protected archives
- **Cryptography & encoding** — Base64, XOR, hashing, CRC32-based validation
- **Steganography & forensics** — `steghide`, EXIF/GPS metadata, PDF metadata, file-type/magic-byte analysis
- **Traffic analysis** — Wireshark, *Follow TCP Stream*, reconstructing fragmented payloads
- **Light reverse engineering** — Java decompilation, Python `.pyc` bytecode analysis

## Repository layout

```
dark-protocol-CTF/
├── README.md                  ← you are here
├── challenges/
│   ├── 01-open-doors/
│   │   ├── README.md          ← the writeup (solution + flag)
│   │   ├── cover.jpg
│   │   └── challenge/         ← replayable source / handout
│   ├── 02-restricted-area/
│   │   └── ...
│   └── 09-final-audit-chained-failure/
└── LICENSE
```

---

## Play it yourself

Want to solve them before reading the answers? Each challenge ships with everything you need under its `challenge/`
folder. Read **only** the challenge scenario at the top of each writeup and stop before *Step-by-step solution*.

**Web challenges** (`01`, `02`, `05`, `09`) include a `Dockerfile` / app source. For example:

```bash
cd challenges/01-open-doors/challenge
docker build -t dp-open-doors .
docker run --rm -p 8080:80 dp-open-doors
# then browse http://localhost:8080
```

> Port and base image vary per challenge — check the `Dockerfile` (e.g. `05-maintenance-token` runs a Node server on
> `:3000`, `09` is a Flask app). The writeup notes the relevant ports.

**Offline challenges** (`03`, `04`, `06`, `07`, `08`) are just files — open them straight from `challenge/`:

```bash
cd challenges/07-internal-traffic-audit/challenge
wireshark internal_capture.pcapng        # or: tshark -r internal_capture.pcapng -Y http
```

Recommended toolbox: `nmap`, `ffuf`/`gobuster`, `curl`, Wireshark, `steghide`, `exiftool`, `john`/`hashcat`,
`cupp`, a JWT tool (`jwt.io` / PyJWT), a Java decompiler (`jadx`), and a Python `.pyc` decompiler (`pycdc`).

---

## Event & prizes

Dark Protocol was run as a live competition; prizes were awarded at **SciTechDay (18 February)**:

| Place | Prize |
|-------|-------|
| 🥇 1st | Flipper Zero — Starter Full Set (WiFi board, silicone case, memory card) |
| 🥈 2nd | USB Rubber Ducky |
| 🥉 3rd | Deauther Watch (ESP8266/ESP32) |

---

## Author

**Paula Romero** — [GitHub @PaulaR17](https://github.com/PaulaR17) · [paular17.github.io](https://paular17.github.io)

Challenge design, infrastructure, and writeups by me. Built for the H4cknet club to help beginners learn offensive
security hands-on — and to understand the defensive lessons behind each technique.

## License & disclaimer

- **Writeups & documentation:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Challenge code & artifacts:** [MIT](LICENSE)

All scenarios, companies (e.g. "Synarchy"), people and data are **fictional** and created for educational purposes.
The material is intended for learning and authorized practice only. Don't use these techniques against systems you
don't own or aren't explicitly permitted to test.
