**🌐 [English](README.md) · Español**

<div align="center">

# 🛰️ Dark Protocol — CTF

**Un Capture The Flag para principiantes, diseñado y organizado para el club [H4cknet](https://github.com/PaulaR17).**

9 retos progresivos · 8 tácticas MITRE ATT&CK · una historia de incidente conectada.

![Challenges](https://img.shields.io/badge/challenges-9-8a2be2)
![Total points](https://img.shields.io/badge/total%20points-470-9932cc)
![Participants](https://img.shields.io/badge/participants-16-6a5acd)
![MITRE ATT&CK](https://img.shields.io/badge/MITRE%20ATT%26CK-8%20tactics-b22222)
![Level](https://img.shields.io/badge/level-beginner-2e8b57)
![Writeups](https://img.shields.io/badge/writeups-English-informational)

</div>

---

## Sobre el proyecto

**Dark Protocol** es una competición Capture The Flag que diseñé y desplegué para personas que se están iniciando en
la ciberseguridad. Se celebró en el evento **SciTechDay** con **16 participantes**, dentro del club **H4cknet**.

En lugar de nueve puzzles inconexos, los retos siguen un único hilo argumental: la auditoría de seguridad de una empresa
ficticia, **Synarchy**, cuya brecha resulta ser no un exploit espectacular sino *una cadena de pequeñas y corrientes
malas prácticas* — un servidor de staging expuesto, una copia de seguridad olvidada, un secreto reutilizado, un token
dejado atrás. El reto final ata todos los cabos.

Este repositorio es el **material de la autora** del evento. Por cada reto encontrarás:

- 📁 el **código fuente completo y reproducible** (`challenge/`) — configuraciones Docker, aplicaciones web, binarios, capturas y enunciados;
- 📝 un **writeup detallado en inglés** (`README.md`) — reconocimiento, solución paso a paso, la flag y una conclusión defensiva.

> ⚠️ **Aviso de spoilers:** la competición ha concluido, por lo que estos writeups contienen **soluciones completas y flags**.
> Si quieres *jugar* primero, ve a [Juégalo tú mismo](#juégalo-tú-mismo) y evita los writeups hasta que hayas terminado.

---

## Los retos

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

### Resumen

| # | Reto | Táctica (MITRE) | Técnica | Dificultad | Puntos |
|--:|------|-----------------|---------|:----------:|-------:|
| 01 | [Open Doors](challenges/01-open-doors/) | Discovery `TA0007` | T1046 — Network Service Discovery | Fácil | 30 |
| 02 | [Restricted Area](challenges/02-restricted-area/) | Initial Access `TA0001` | T1190 — Exploit Public-Facing Application | Fácil | 30 |
| 03 | [Incident media](challenges/03-incident-media/) | Collection `TA0009` | T1027 — Obfuscated Files or Information | Medio | 50 |
| 04 | [Infiltrated profiles](challenges/04-infiltrated-profiles/) | Credential Access `TA0006` | T1110.002 — Password Cracking | Fácil | 40 |
| 05 | [Maintenance token](challenges/05-maintenance-token/) | Credential Access `TA0006` | T1552 — Unsecured Credentials | Medio | 65 |
| 06 | [Obfuscated runtime](challenges/06-obfuscated-runtime/) | Defense Evasion `TA0005` | T1027 — Obfuscated Files or Information | Medio | 75 |
| 07 | [Internal traffic audit](challenges/07-internal-traffic-audit/) | Exfiltration `TA0010` | T1041 — Exfiltration Over C2 Channel | Fácil | 40 |
| 08 | [Crossed traces](challenges/08-crossed-traces/) | Reconnaissance `TA0043` | T1592 — Gather Victim Host Information | Medio | 65 |
| 09 | [Final Audit: Chained failure](challenges/09-final-audit-chained-failure/) | Impact `TA0040` | T1550 — Use Alternate Authentication Material | Medio | 75 |
| | | | | **Total** | **470** |

---

## Cobertura MITRE ATT&CK

Los retos se mapearon intencionadamente a lo largo de la kill chain para que completar el CTF implique tocar **8 tácticas
distintas**, desde el reconocimiento inicial hasta el impacto final:

`Reconnaissance` → `Initial Access` → `Discovery` → `Credential Access` → `Defense Evasion` → `Collection` → `Exfiltration` → `Impact`

El reto final (**09 · Final Audit**) reutiliza deliberadamente habilidades de retos anteriores — exposición de staging (#02),
abuso de JWT (#05), reconstrucción de tráfico (#07), esteganografía (#03/#08) e ingeniería inversa de bytecode (#06) — para
mostrar cómo debilidades aisladas se combinan en un compromiso total.

## Lo que practicarás

- **Enumeración y reconocimiento** — escaneo de puertos, `robots.txt`, fuzzing de directorios (`ffuf`/`gobuster`), rutas sin enlazar
- **Seguridad web** — bypass de control de acceso en el lado cliente, copias de seguridad expuestas, forja de JWT (HS256)
- **Cracking de contraseñas** — `john`, `hashcat`, listas de palabras personalizadas basadas en OSINT (`cupp`), archivos protegidos
- **Criptografía y codificación** — Base64, XOR, hashing, validación basada en CRC32
- **Esteganografía y forense** — `steghide`, metadatos EXIF/GPS, metadatos PDF, análisis de tipos de archivo/magic bytes
- **Análisis de tráfico** — Wireshark, *Follow TCP Stream*, reconstrucción de payloads fragmentados
- **Ingeniería inversa ligera** — descompilación de Java, análisis de bytecode `.pyc` de Python

## Estructura del repositorio

```
dark-protocol-CTF/
├── README.md                  ← estás aquí
├── challenges/
│   ├── 01-open-doors/
│   │   ├── README.md          ← el writeup (solución + flag)
│   │   ├── cover.jpg
│   │   └── challenge/         ← código fuente reproducible / enunciado
│   ├── 02-restricted-area/
│   │   └── ...
│   └── 09-final-audit-chained-failure/
└── LICENSE
```

---

## Juégalo tú mismo

¿Quieres resolver los retos antes de leer las respuestas? Cada reto incluye todo lo necesario en su carpeta `challenge/`.
Lee **solo** el escenario del reto al inicio de cada writeup y detente antes de *Solución paso a paso*.

**Retos web** (`01`, `02`, `05`, `09`) incluyen un `Dockerfile` / código fuente de la app. Por ejemplo:

```bash
cd challenges/01-open-doors/challenge
docker build -t dp-open-doors .
docker run --rm -p 8080:80 dp-open-doors
# luego abre http://localhost:8080
```

> El puerto y la imagen base varían por reto — revisa el `Dockerfile` (p. ej., `05-maintenance-token` ejecuta un servidor Node en
> `:3000`, `09` es una app Flask). El writeup indica los puertos relevantes.

**Retos offline** (`03`, `04`, `06`, `07`, `08`) son simplemente archivos — ábrelos directamente desde `challenge/`:

```bash
cd challenges/07-internal-traffic-audit/challenge
wireshark internal_capture.pcapng        # o: tshark -r internal_capture.pcapng -Y http
```

Caja de herramientas recomendada: `nmap`, `ffuf`/`gobuster`, `curl`, Wireshark, `steghide`, `exiftool`, `john`/`hashcat`,
`cupp`, una herramienta JWT (`jwt.io` / PyJWT), un descompilador de Java (`jadx`) y un descompilador de `.pyc` de Python (`pycdc`).

---

## Evento y premios

Dark Protocol se celebró como una competición en directo; los premios se entregaron en el **SciTechDay (18 de febrero)**:

| Posición | Premio |
|----------|--------|
| 🥇 1.º | Flipper Zero — Starter Full Set (placa WiFi, funda de silicona, tarjeta de memoria) |
| 🥈 2.º | USB Rubber Ducky |
| 🥉 3.º | Deauther Watch (ESP8266/ESP32) |

---

## Autora

**Paula Romero** — [GitHub @PaulaR17](https://github.com/PaulaR17) · [paular17.github.io](https://paular17.github.io)

Diseño de los retos, infraestructura y writeups por mí. Creado para el club H4cknet para ayudar a los principiantes a aprender
seguridad ofensiva de forma práctica — y a comprender las lecciones defensivas detrás de cada técnica.

## Licencia y aviso

- **Writeups y documentación:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Código y artefactos de los retos:** [MIT](LICENSE)

Todos los escenarios, empresas (p. ej. «Synarchy»), personas y datos son **ficticios** y han sido creados con fines educativos.
El material está pensado únicamente para el aprendizaje y la práctica autorizada. No uses estas técnicas contra sistemas que no
sean tuyos o para los que no tengas permiso explícito de prueba.
