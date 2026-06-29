**🌐 [English](README.md) · Español**

# 01 · Open Doors

> Un servidor de mantenimiento olvidado es accesible desde el exterior — y su `robots.txt` oculta más de lo que debería.

| | |
|---|---|
| **Táctica** | Discovery (TA0007) |
| **Técnica** | T1046 — Network Service Discovery |
| **Dificultad** | Fácil |
| **Puntos** | 30 |
| **Autora** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Escenario

Durante una auditoría rutinaria del perímetro de red, una analista de seguridad detecta una dirección IP que responde en el puerto 80 y que no aparece en ningún inventario oficial de servicios. El host sirve lo que parece una página de mantenimiento y lleva una etiqueta interna ("TEST ENVIRONMENT — INTERNAL"). No se encuentra evidencia de explotación, pero su exposición por sí sola ya es un problema. Tu misión: enumerar qué está ejecutándose realmente y ver qué información filtra este activo olvidado.

---

## Qué se te entrega

Una dirección IP objetivo (proporcionada por el entorno del reto). Los archivos que componen el servicio están disponibles para su inspección en:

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

## Reconocimiento

### Paso 1 — Averigua qué está ejecutándose

Empieza con un escaneo de versión de servicios. Incluso cuando ya conoces la IP, `nmap -sV` es una buena práctica: confirma qué puerto aloja el servicio web y puede revelar la versión del software del servidor.

```bash
nmap -sV <target-ip>
```

Salida esperada (recortada):

```text
PORT   STATE SERVICE VERSION
80/tcp open  http    nginx 1.x
```

El puerto 80 está abierto y sirve HTTP. Ese es tu punto de entrada.

### Paso 2 — Navega por el sitio

Abre `http://<target-ip>/` en un navegador o descárgalo con `curl`:

```bash
curl -s http://<target-ip>/
```

La página (`./challenge/site/index.html`) muestra:

```
Servicio temporalmente no disponible
Este servidor se encuentra actualmente en mantenimiento programado.
La indexación automática está deshabilitada en este servidor.
```

Dos cosas llaman la atención:

1. La etiqueta indica **"INTERNO · ENTORNO DE PRUEBAS"** — este host nunca estaba pensado para ser público.
2. La frase **"la indexación automática está deshabilitada"** es una pista directa. Cuando un servidor dice que no quiere que los rastreadores lo indexen, la configuración vive en un lugar estándar: `/robots.txt`.

---

## Solución paso a paso

### Paso 3 — Solicita `/robots.txt`

```bash
curl -s http://<target-ip>/robots.txt
```

La respuesta completa (`./challenge/site/robots.txt`):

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

Aquí hay mucho «ruido» comentado de «depuración» y «legacy». Es ofuscación intencionada — alguien intentó ocultar datos sensibles dividiéndolos y enterrándolos en comentarios. Vamos a reconstruirlos.

### Paso 4 — Reconstruye el token

El archivo te da la misma cadena en base64 de dos maneras. Elige la que te resulte más clara.

**Método A — Tabla de índices** (concatena `idx:00` hasta `idx:09` en orden):

| idx | fragmento |
|-----|-----------|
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

Unido: `ZmxhZ3swcDNOX1ctM2J9`

**Método B — Restos de depuración** (une `tmp_A` hasta `tmp_E`):

```
Zmxh + Z3sw + cDNO + X1ct + M2J9 = ZmxhZ3swcDNOX1ctM2J9
```

Ambos métodos dan el mismo token: `ZmxhZ3swcDNOX1ctM2J9`

### Paso 5 — Decodifica el token en base64

```bash
echo ZmxhZ3swcDNOX1ctM2J9 | base64 -d
```

O con Python si `base64` no está disponible:

```python
import base64
base64.b64decode("ZmxhZ3swcDNOX1ctM2J9").decode()
```

Salida:

```text
flag{0p3N_W-3b}
```

---

## Flag

```
flag{0p3N_W-3b}
```

---

## Lección defensiva

Este reto ilustra varios errores de seguridad del mundo real en un escenario pequeño:

**`robots.txt` no es un control de acceso.**
La directiva `Disallow: /` pide a los rastreadores bien comportados que se mantengan alejados. No impide que nadie lea el archivo — ni que visite las rutas que lista. De hecho, `robots.txt` es públicamente legible por diseño, por lo que cualquier ruta mencionada en él queda efectivamente anunciada a los atacantes. Nunca dependas de él para proteger contenido sensible.

**La ofuscación no es cifrado.**
Dividir una cadena en fragmentos con nombre y dispersarlos por un archivo de configuración no es seguridad. El propio archivo incluye el comentario *"Ofuscación ≠ seguridad"*. Base64 es una codificación, no un cifrado; cualquier persona que pueda leer el archivo puede reensamblarlo y decodificarlo en segundos.

**Los hosts olvidados o de staging amplían tu superficie de ataque.**
La propia página de mantenimiento etiqueta este host como un entorno de pruebas interno. Nunca debería haber sido accesible desde el exterior. Da de baja los hosts que ya no necesites, coloca los entornos de staging detrás de una VPN o una lista de IPs permitidas, y mantén un inventario actualizado de todos los servicios expuestos externamente.

**Escanea tu propio perímetro con regularidad.**
Ejecutar escaneos periódicos con `nmap` sobre tus propios rangos de IP (o usar una herramienta de ASM) te permite detectar servicios olvidados antes de que lo hagan los atacantes.

---

## Herramientas

| Herramienta | Uso |
|-------------|-----|
| `nmap` | Descubrimiento de puertos y versión de servicios |
| Navegador / `curl` | Navegar por el servicio web y recuperar `/robots.txt` |
| `base64` | Decodificar el token ofuscado |
