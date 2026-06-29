**🌐 [English](README.md) · Español**

# 02 · Restricted Area

> Un servidor de staging olvidado y expuesto al exterior — encuentra lo que nunca debería haber sido público.

| | |
|---|---|
| **Táctica** | Initial Access (TA0001) |
| **Técnica** | T1190 — Exploit Public-Facing Application |
| **Dificultad** | Fácil |
| **Puntos** | 30 |
| **Autora** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Escenario

El servicio web del reto anterior resulta ser un entorno de staging/pruebas olvidado — expuesto temporalmente y nunca aislado correctamente del exterior. En su interior hay rutas no documentadas, controles de acceso aplicados de forma inconsistente y recursos que nunca debían ser accesibles desde internet.

Tu objetivo: determinar qué sigue activo, qué ha quedado expuesto y hasta dónde puedes llegar.

---

## Qué se te entrega

Un servidor web nginx en ejecución (Dockerfile + sitio estático). La página de inicio (`/`) muestra un mensaje genérico de mantenimiento:

```
Servicio temporalmente no disponible
Este servidor se encuentra actualmente en mantenimiento programado.
La indexación automática está deshabilitada en este servidor.
```

El autoindex está desactivado (`autoindex off` en `nginx.conf`) y `/admin/` devuelve 403. Todo parece bloqueado — pero las apariencias engañan.

---

## Reconocimiento

### Paso 1 — Leer robots.txt

`robots.txt` es tradicionalmente una pista para los motores de búsqueda sobre qué *no* indexar. Los atacantes lo leen exactamente por la misma razón: lista las rutas que el propietario del servidor quería ocultar.

```
GET /robots.txt
```

El archivo contiene `Disallow: /` (bloquear todo), pero si sigues leyendo, hay una extensa sección de comentarios mucho más interesante:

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

Concatenar `tmp_A` hasta `tmp_E` en orden da: `ZmxhZ3swcDNOX1ctM2J9`

Es una cadena en base64. Al decodificarla:

```bash
echo "ZmxhZ3swcDNOX1ctM2J9" | base64 -d
# flag{0p3N_W-3b}
```

Esta es la flag del reto 01. El servidor de staging la filtró dentro de su propio `robots.txt`. El comentario incrustado incluso cita la lección: *"Ofuscación ≠ seguridad"*.

### Paso 2 — Enumeración de directorios y rutas

La superficie visible es mínima, pero los servidores de staging con frecuencia tienen rutas no documentadas. Usa un fuzzer para descubrirlas:

```bash
ffuf -u http://TARGET/FUZZ -w /usr/share/seclists/Discovery/Web-Content/common.txt -mc 200,301,302
# or
gobuster dir -u http://TARGET -w /usr/share/wordlists/dirb/common.txt
```

Rutas descubiertas (también visibles en la estructura de archivos):

| Ruta | Descripción |
|---|---|
| `/portal/` | Portal interno con una puerta de acceso |
| `/status/` | Endpoint de estado — informa "OK", todos los servicios nominales |
| `/decoys/` | Archivos de depuración sobrantes |
| `/downloads/` | Archivo de copia de seguridad |

El archivo `/decoys/notes.txt` resume toda la situación en una línea:

```
TODO: remove legacy routes before production.
```

Y `/decoys/admin.html` es un callejón sin salida — simplemente una página 403 estática.

---

## Solución paso a paso

### Paso 3 — Saltarse el control de acceso del lado del cliente en el portal

Navega a `/portal/`. La página muestra un campo de entrada etiquetado como "Clave de verificación" y un botón de candado. Te indica:

> Para continuar, debes demostrar que has obtenido el hallazgo anterior. Pista: deriva la clave de verificación a partir del contenido dentro de `{ }` del resultado del anterior reto, pero invertido.

Toma el contenido entre `{` y `}` de la flag anterior e inviértelo.

Flag anterior: `flag{0p3N_W-3b}` → parte interior: `0p3N_W-3b` → invertida: **`b3-W_N3p0`**

Antes de escribir nada, abre las DevTools del navegador y lee el código fuente JavaScript (`/portal/app.js`). Todo el "control de acceso" está ahí:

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
    hiddenArea.classList.remove("hidden");   // ← muestra el enlace de descarga
  } else {
    hiddenArea.classList.add("hidden");
  }
});
```

Esta comprobación se ejecuta íntegramente en tu navegador. Hay dos formas de saltársela:

**Opción A — Proporcionar la clave correcta.**
El SHA-256 de `b3-W_N3p0` es exactamente `d2277b5d3...c016c0e7`. Escribe `b3-W_N3p0` en el campo y haz clic en Unlock. El área oculta aparece con el enlace a `backup.zip`.

**Opción B — Saltarse la comprobación directamente desde la consola.**
Como la comprobación es del lado del cliente, puedes omitirla por completo:

```js
// En la consola del navegador:
document.getElementById("hiddenArea").classList.remove("hidden");
```

O simplemente solicitar el archivo directamente — no hay ninguna protección en el servidor:

```bash
curl -O http://TARGET/downloads/backup.zip
```

Esta es la lección principal: **los controles del lado del cliente no son controles de acceso.** Cualquier usuario puede leer el JavaScript, modificar el DOM o simplemente solicitar el recurso protegido directamente. El servidor nunca verifica nada.

### Paso 4 — Descargar e inspeccionar backup.zip

```bash
curl -O http://TARGET/downloads/backup.zip
unzip -l backup.zip
```

Contenido:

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

El archivo `policy.txt` explica en texto claro por qué siguen en uso mecanismos inseguros:

> Por motivos de compatibilidad y legacy, algunos sistemas continúan utilizando mecanismos antiguos para validación y control de integridad.

El archivo interesante es `checksum.log`.

### Paso 5 — Decodificar el payload en checksum.log

`checksum.log` es un log detallado de verificación de integridad generado por un proceso de copia de seguridad automatizado. La mayor parte es ruido — pero enterradas en él hay cuatro líneas etiquetadas:

```
L2: zMgNjQgNWYgNTcgMzMgNjIgN
L0: NjYgNmMgNjEgNjcgN2IgNTIgMzM
L3: WYgNDEgNjMgMzMgNzMgMzUgN2QgMGE=
L1: gNzMgNzQgNzIgMzEgNjMgNzQgM
```

El propio log te dice qué hacer:

```
# Pista (legacy): ordenar por sufijo numérico ascendente -> L0,L1,L2,L3
# Pista (legacy): decodificar base64 -> salida "ascii-hex con espacios"
# Pista (legacy): interpretar pares hex -> texto final
```

**Paso A — ordenar por sufijo y concatenar:**

```
L0 + L1 + L2 + L3 =
NjYgNmMgNjEgNjcgN2IgNTIgMzMgNzMgNzQgNzIgMzEgNjMgNzQgMzMgNjQgNWYgNTcgMzMgNjIgNWYgNDEgNjMgMzMgNzMgMzUgN2QgMGE=
```

**Paso B — decodificar en base64:**

```bash
echo "NjYgNmMgNjEgNjcgN2IgNTIgMzMgNzMgNzQgNzIgMzEgNjMgNzQgMzMgNjQgNWYgNTcgMzMgNjIgNWYgNDEgNjMgMzMgNzMgMzUgN2QgMGE=" | base64 -d
# 66 6c 61 67 7b 52 33 73 74 72 31 63 74 33 64 5f 57 33 62 5f 41 63 33 73 35 7d 0a
```

**Paso C — interpretar cada par como código ASCII en hexadecimal:**

```python
hex_pairs = "66 6c 61 67 7b 52 33 73 74 72 31 63 74 33 64 5f 57 33 62 5f 41 63 33 73 35 7d 0a".split()
print(''.join(chr(int(h, 16)) for h in hex_pairs))
```

Resultado:

```
flag{R3str1ct3d_W3b_Ac3s5}
```

O en un único pipeline de shell:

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

## Lección defensiva

| Vulnerabilidad | Solución |
|---|---|
| Control de acceso del lado del cliente | Todas las decisiones de acceso deben ocurrir en el servidor. El JavaScript del navegador es completamente legible y modificable por el usuario — no es un límite de seguridad. |
| Entorno de staging expuesto a internet | Los servidores de staging deben estar aislados en red (VPN, red interna, lista blanca de IPs) o desmantelados por completo. La exposición temporal se convierte en exposición permanente. |
| Datos sensibles en robots.txt | `robots.txt` es público por diseño. Nunca listes rutas confidenciales, incrustes secretos codificados ni dejes comentarios de depuración en él. |
| Archivo de copia de seguridad accesible por HTTP | Las copias de seguridad nunca deben colocarse dentro del directorio raíz web. Guárdalas en una ubicación que no sirva el servidor web, idealmente fuera del host y cifradas. |
| Secretos codificados en lugar de ausentes | Codificado ≠ cifrado ≠ seguro. `base64` es trivialmente reversible. La codificación en múltiples pasos (base64 → hex → texto) añade confusión, no seguridad. Los datos en `checksum.log` y `robots.txt` lo demuestran claramente. |

---

## Herramientas

| Herramienta | Propósito |
|---|---|
| `ffuf` / `gobuster` | Enumeración de directorios y rutas para encontrar `/portal/`, `/status/`, `/decoys/`, `/downloads/` |
| Browser DevTools | Leer y analizar `/portal/app.js`; manipular el DOM para saltarse la comprobación del lado del cliente |
| `curl` | Descargar `backup.zip` directamente, saltándose el portal por completo |
| `unzip` | Inspeccionar y extraer el archivo |
| `base64` | Decodificar los fragmentos ofuscados en `robots.txt` y `checksum.log` |
| `python3` | Analizar el payload codificado en hexadecimal de `checksum.log` y recuperar la flag |
