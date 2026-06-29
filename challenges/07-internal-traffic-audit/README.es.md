**🌐 [English](README.md) · Español**

# 07 · Auditoría de tráfico interno

> Un tráfico HTTP de apariencia normal oculta un canal de exfiltración — analiza el tráfico, decodifica el payload y extrae la flag.

| | |
|---|---|
| **Táctica** | Exfiltration (TA0010) |
| **Técnica** | T1041 — Exfiltration Over C2 Channel |
| **Dificultad** | Fácil |
| **Puntos** | 40 |
| **Autora** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Escenario

Durante una auditoría interna rutinaria, una analista de seguridad captura tráfico HTTP en la red local. El tráfico parece ordinario: una página web, una hoja de estilos, un archivo JavaScript y un par de peticiones POST. Nada sospechoso a simple vista — salvo un endpoint que no debería existir.

Tu tarea es encontrar el canal de exfiltración oculto, entender cómo se ofuscaron los datos y recuperar el payload original.

---

## Qué se te entrega

```
challenge/
└── internal_capture.pcapng   # ~6.6 KB captura de Wireshark (solo tráfico HTTP)
```

---

## Reconocimiento

Antes de abrir una interfaz gráfica, un rápido barrido con `strings` te muestra qué objetos HTTP se esconden en la captura:

```bash
strings challenge/internal_capture.pcapng
```

Verás cuatro intercambios HTTP bien diferenciados:

| Petición | Notas |
|---|---|
| `GET /` | Devuelve `<html><body>Internal Portal</body></html>` — ruido |
| `GET /style.css` | Devuelve una regla CSS mínima — ruido |
| `GET /script.js` | Devuelve un objeto de configuración JavaScript — **interesante** |
| `POST /upload` | El cuerpo parece base64, pero decodifica a una cadena de estado sin importancia |
| `POST /backup` | El cuerpo es un blob con aspecto base64 — **el canal de exfil** |

Dos cosas llaman la atención: un archivo JavaScript que incluye una clave, y un POST a `/backup` que envía datos codificados. Todo lo demás es tráfico de cobertura.

---

## Solución paso a paso

### Paso 1 — Abre la captura en Wireshark y filtra HTTP

```
http
```

Verás cinco pares de petición/respuesta HTTP. La mayoría de las herramientas también permiten consultarlo desde el terminal:

```bash
tshark -r challenge/internal_capture.pcapng -Y http
```

### Paso 2 — Sigue el flujo TCP de `GET /script.js`

Haz clic derecho sobre el paquete `GET /script.js` → **Follow → TCP Stream**.

El cuerpo de la respuesta del servidor es:

```javascript
// internal backup configuration
const sync_config = {
  mode: "xor",
  key: "key",
  charset: "utf-8",
  encoding: "base64"
};
console.log("sync ready");
```

Este objeto de configuración es la piedra Rosetta. Nos indica exactamente cómo se codificó el payload de exfiltración:

1. El texto plano fue cifrado con XOR usando la clave `"key"`.
2. El resultado fue codificado en Base64.
3. El juego de caracteres utilizado es UTF-8.

Incluir la clave dentro de una configuración JavaScript servida por HTTP es un error crítico — la clave nunca debería salir del sistema que la necesita.

### Paso 3 — Sigue el flujo TCP de `POST /backup`

Haz clic derecho sobre el paquete `POST /backup` → **Follow → TCP Stream**.

La petición completa es la siguiente:

```http
POST /backup HTTP/1.1
Host: 127.0.0.1:8080
Accept: */*
User-Agent: BackupService/1.2
Content-Length: 53
Content-Type: application/x-www-form-urlencoded

DQkYDB5IBVJKGToXXwkmHxdNDQMQCDoVWFESNAFKH1YaHzpKDxg=
```

El cuerpo — `DQkYDB5IBVJKGToXXwkmHxdNDQMQCDoVWFESNAFKH1YaHzpKDxg=` — es el texto cifrado. El servidor lo confirma:

```
SYNC_OK
encoding=base64
transform=xor
key_format=utf-8
```

El propio acuse de recibo del servidor confirma el pipeline, lo que hace que la atribución sea indiscutible.

### Paso 4 — Decodificación: Base64 → XOR → flag

Ya tenemos todo lo necesario: el payload en Base64 y la clave `"key"`.

```python
import base64

payload_b64 = "DQkYDB5IBVJKGToXXwkmHxdNDQMQCDoVWFESNAFKH1YaHzpKDxg="
key         = "key"

# 1. Decodificar el texto cifrado en Base64
ciphertext = base64.b64decode(payload_b64)

# 2. Aplicar XOR a cada byte con la clave repetida
key_bytes  = key.encode("utf-8")
plaintext  = bytes(b ^ key_bytes[i % len(key_bytes)] for i, b in enumerate(ciphertext))

# 3. Interpretar como UTF-8
print(plaintext.decode("utf-8"))
```

Al ejecutarlo se obtiene:

```
flag{1n73r_n4l_tr4ffic_l34k_d3t3ct_3d}
```

Vamos a verificar manualmente el primer byte para asegurarnos de que el resultado es correcto. El primer byte decodificado en Base64 es `0x0D`. El primer carácter de `"key"` es `k` = `0x6B`. XOR: `0x0D ^ 0x6B = 0x66`, que corresponde a `f` — el primer carácter de la flag. Correcto.

---

## Flag

```
flag{1n73r_n4l_tr4ffic_l34k_d3t3ct_3d}
```

---

## Lección defensiva

Este reto demuestra un patrón de exfiltración del mundo real (MITRE ATT&CK T1041):

- **Base64 + XOR es ofuscación, no cifrado.** A simple vista parece ruido, pero es completamente reversible sin ningún secreto. Cualquier analista con el pcap y treinta segundos de Python obtiene el texto plano.
- **La clave estaba incluida en la respuesta JavaScript.** Aunque el XOR fuera más robusto, incrustar la clave en código servido públicamente anula cualquier beneficio de seguridad. Las claves deben permanecer en el lado del servidor o intercambiarse mediante un protocolo adecuado.
- **El endpoint de exfiltración se llamaba `/backup`.** Los atacantes suelen elegir nombres de endpoint verosímiles. La monitorización debe alertar sobre destinos POST inesperados, no solo sobre URLs obviamente sospechosas.
- **El filtrado de salida y el DLP detectan esto.** Un firewall con inspección de contenido o un sistema de prevención de pérdida de datos que inspeccione los cuerpos HTTP salientes marcaría como sospechosos los payloads codificados en base64 provenientes de un endpoint que no tiene ningún motivo para enviarlos.
- **Registra y alerta sobre cadenas `User-Agent` inusuales.** Las peticiones de exfiltración usaban `BackupService/1.2` — un agente no navegador que realiza POSTs a un servidor interno en intervalos irregulares merece ser investigado.

---

## Herramientas

| Herramienta | Uso |
|---|---|
| [Wireshark](https://www.wireshark.org/) | Abrir `.pcapng`, aplicar el filtro `http`, seguir flujos TCP |
| `tshark` | Alternativa por línea de comandos; `tshark -r file.pcapng -Y http` |
| `strings` | Barrido inicial rápido para encontrar artefactos legibles |
| Python `base64` + XOR | Decodificar el payload (solo stdlib, sin dependencias) |
| [CyberChef](https://gchq.github.io/CyberChef/) | Decodificación alternativa en GUI: *From Base64* → *XOR* (`key`, UTF-8) |
