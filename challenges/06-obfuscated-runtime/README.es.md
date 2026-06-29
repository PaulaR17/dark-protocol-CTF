**🌐 [English](README.md) · Español**

# 06 · Obfuscated runtime

> Un archivo que miente diciendo ser un PNG oculta un fragmento de bytecode en caché — y ese bytecode valida las claves con lógica, no con suerte.

| | |
|---|---|
| **Táctica** | Defense Evasion (TA0005) |
| **Técnica** | T1027 — Obfuscated Files or Information |
| **Dificultad** | Medio |
| **Puntos** | 75 |
| **Autora** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Escenario

Una auditoría forense sin conexión recupera un paquete de evidencias de un sistema heredado. La exportación se generó en una máquina sin conectividad de red, usando una lógica antigua de "validación offline". Uno de los archivos del paquete dice ser una captura de pantalla — `evidence.png` — pero ningún visor de imágenes puede abrirlo.

La documentación original ha desaparecido. Las notas que quedaron atrás dicen que el sistema dependía de **artefactos de runtime en caché** y avisan de que no se deben purgar "para mantener la compatibilidad con sistemas heredados." El validador rechaza cada clave que pruebas y solo imprime `Incorrecto.`

Tu misión: averiguar **qué valida realmente**, y luego hacer que revele la flag.

El nombre del reto — *Obfuscated runtime* — y la flag final (`Logic over Luck`) son toda la pista. No se espera que adivines ni que apliques fuerza bruta para encontrar la clave. Se espera que **leas la lógica compilada y la entiendas**.

---

## Qué se te entrega

Un único archivo:

```text
./challenge/evidence.png
```

Eso es todo. Sin código fuente, sin README dentro del reto, sin clave.

---

## Reconocimiento

### 1. La extensión miente — comprueba los magic bytes

Nunca confíes en una extensión de archivo. Lo primero que hace cualquier analista es preguntarle al archivo *qué es realmente* mirando su cabecera (sus "magic bytes"), no su nombre:

```bash
file challenge/evidence.png
```

```text
challenge/evidence.png: Zip archive data, at least v1.0 to extract, compression method=store
```

Un PNG de verdad empieza con los bytes `89 50 4E 47` (`\x89PNG`). Este archivo no — empieza con `PK\x03\x04`, la firma de un **archivo ZIP**. La extensión `.png` es pura desorientación. Esto es el ejemplo clásico de **T1027 (Obfuscated Files or Information)**: ocultar un contenedor tras una extensión de aspecto inocuo para que la inspección casual (y las herramientas ingenuas) lo ignoren.

### 2. Extráelo y recorre el árbol *completo* — incluyendo dotfiles

Trátalo como el archivo comprimido que es. Cualquiera de `unzip`, `7z` o el módulo Python `zipfile` sirve:

```bash
mkdir loot && cd loot
unzip ../challenge/evidence.png
```

Ahora el paso crítico: lista **todos** los archivos, incluidos los directorios ocultos. Los artefactos forenses adoran ocultarse en directorios con punto (`.cache`) y en los `__pycache__` de Python. Un `ls` normal o un gestor de archivos con "mostrar ocultos" desactivado los pasaría por alto:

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

La mayor parte de esto es **ruido / decorado** diseñado para hacerte perder el tiempo:

- `README.txt`, `docs/notes.txt`, `config/config.ini` — texto en español sobre la "auditoría". `config.ini` incluso presume de `hashing = disabled` y `purge_on_exit = false` (una pista de que algo fue *cacheado* y *no* eliminado).
- `logs/*.log` — ficheros de log largos y repetitivos (`auth.log`, `debug.log` con cientos de líneas `Iteración NNN`). Ruido puro.
- `legacy_check.sh` — un validador falso. Léelo y siempre termina con `Validación fallida`. Nunca comprueba nada real. Una trampa para hacerte creer que el script bash es el objetivo.
- `screenshots/login.png` — un descarte.

El verdadero tesoro es el archivo escondido tres directorios en profundidad, dentro de una carpeta oculta `.cache`, dentro de `__pycache__`:

```text
offline_audit/legacy_backup/.cache/__pycache__/access_check.pyc
```

Un **archivo `.pyc` es bytecode Python compilado** — la salida en caché que Python escribe para no tener que recompilar `access_check.py` en cada ejecución. El archivo fuente `.py` fue eliminado, pero la caché compilada quedó (exactamente lo que advertían las notas). Y el bytecode compilado **no** es seguro: puede leerse y descompilarse.

---

## Solución paso a paso

### 3. Identifica la versión del bytecode

Mira los primeros 4 bytes del `.pyc` — son el **número mágico** que identifica la versión exacta de Python:

```bash
xxd offline_audit/legacy_backup/.cache/__pycache__/access_check.pyc | head -2
```

```text
00000000: 550d 0d0a 0000 0000 6a0b 8169 3206 0000  U.......j..i2...
00000010: e300 0000 0000 0000 0000 0000 0000 0000  ................
```

El magic `55 0d 0d 0a` corresponde a **Python 3.11**. Esto importa: si tu intérprete local es de una versión *diferente* (por ejemplo, 3.12, cuyo magic es `cb 0d 0d 0a`), el módulo `marshal` de la biblioteca estándar se negará a cargar el objeto de código:

```text
ValueError: bad marshal data (unknown type code)
```

Eso no es corrupción — es un desajuste de versión. Tienes tres opciones:

1. **Usa Python 3.11 coincidente** para cargarlo de forma nativa, o
2. **Descompila con [`pycdc`](https://github.com/zrax/pycdc)** (un descompilador C++ independiente al que no le importa qué Python estés ejecutando), o
3. **Lee el objeto de código entre versiones con [`xdis`](https://pypi.org/project/xdis/)** (`pip install xdis`), que parsea archivos `.pyc` de otras versiones.

> Si tienes `pycdc` disponible, `pycdc access_check.pyc` te da Python legible (aunque algo feo) de un solo golpe — esa es la vía más rápida. A continuación usamos `xdis` porque funciona independientemente del intérprete local y nos permite volcar las constantes directamente, que es todo lo que realmente necesitamos.

### 4. Extrae las constantes y la estructura de funciones

Las constantes incrustadas en un objeto de código son la clave del reino. Carga el módulo y recorre cada objeto de código anidado:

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

La salida revela los tres secretos al principio y las cuatro funciones auxiliares:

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

Así, las tres constantes del programa son:

| Constante | Valor | Significado |
|---|---|---|
| `LEN` | `24` | Longitud requerida de la clave (en bytes) |
| `TARGET_CRC` | `633633064` (`0x25C47928`) | El valor que debe devolver la validación |
| `FLAG_B64` | `W3uE2bqVtWCyweB6zV1xwiEC5VO5` | Base64 de la flag **cifrada** |

### 5. Lee el flujo de validación (`main`)

Desensamblar `main` (la lista `co_names` — `stdin`, `readline`, `encode`, `transform`, `zlib`, `crc32`, `TARGET_CRC`, `decrypt_flag` — ya cuenta la historia) muestra el flujo de control:

```python
def main():
    sys.stdout.write("Introduce la llave de acceso:\n> ")
    sys.stdout.flush()
    s = sys.stdin.readline().rstrip("\n")
    if not s:
        print("Llave invalida, sigue intentandolo.")
        return
    data = s.encode("utf-8")
    tr   = transform(data)                       # <-- la entrada se transforma PRIMERO
    crc  = zlib.crc32(tr) & 0xFFFFFFFF           # 4294967295 == 0xFFFFFFFF
    if crc == TARGET_CRC:
        print(decrypt_flag(tr))                  # correcto -> deriva e imprime la flag
    else:
        print("Incorrecto.")
```

La lógica ahora es clara:

1. Lee la clave, requiere una línea no vacía.
2. **Transforma** los bytes de la clave (no compara tu entrada en crudo).
3. Calcula `crc32(transform(clave)) & 0xFFFFFFFF`.
4. Si es igual a `TARGET_CRC`, descifra e imprime la flag.

(También hay una comprobación `len(clave) == LEN` en el fuente original; la comparación `crc == TARGET_CRC` es la puerta que realmente desbloquea la flag.)

### 6. Reconstruye `rol8` y `transform`

`rol8` es una clásica **rotación de 8 bits a la izquierda**. Sus constantes `7, 8, 255` y el patrón de desplazamiento/or dan:

```python
def rol8(x, r):
    r &= 7                                   # 7  -> mantiene la rotación en 0..7
    return ((x << r) | (x >> (8 - r))) & 255 # 8 y 255 -> ajusta a un byte
```

`transform` mantiene un `state` acumulado (inicializado con `195` = `0xC3`) que muta en cada iteración, mezclando el valor del byte y el índice, y luego rotando:

```python
def transform(data):
    state = 195                              # 0xC3
    out   = bytearray(len(data))
    for i, b in enumerate(data):
        state  = (state ^ b ^ (i + 7)) & 255 # el estado depende de este byte + posición
        t      = b ^ state
        out[i] = rol8(t, i)                  # rotar por el índice
    return bytes(out)
```

> **Un detalle sutil y elegante.** Sustituye la actualización del estado en `t`:
> `t = b ^ state = b ^ (state_prev ^ b ^ (i+7)) = state_prev ^ (i+7)`.
> ¡El byte `b` **se cancela**! Por tanto, cada byte de salida depende únicamente del estado *anterior*, es decir, de los bytes `0 .. i-1`. Consecuencias que vale la pena entender (esta es la "lógica"):
> - `out[0]` es **constante** para cualquier clave posible (`rol8(195 ^ 7, 0) = 196`).
> - El **último** byte de la clave (índice 23) nunca llega a ninguna salida — es un byte *irrelevante*. Al menos 256 claves de 24 bytes distintas producen el mismo `tr` y el mismo CRC.
>
> Solo lo descubres leyendo la transformación. Es exactamente por qué la "lógica" supera a la "suerte" aquí.

### 7. Reconstruye `keystream_from` y `decrypt_flag`

`decrypt_flag` decodifica `FLAG_B64` en base64, construye un keystream a partir de la clave transformada y aplica XOR:

```python
def decrypt_flag(transformed):
    cipher = base64.b64decode(FLAG_B64.encode())
    ks     = keystream_from(transformed, len(cipher))
    plain  = bytes(c ^ k for c, k in zip(cipher, ks))
    return plain.decode("utf-8")
```

El keystream se siembra a partir de la **suma de bytes** del bloque transformado y se expande con una tabla fija de 16 bytes más mezcla por índice y una rotación:

```python
def keystream_from(transformed, n):
    seed  = (sum(transformed) * 11) & 255            # consts: 11, 255
    table = [18,167,92,225,63,144,43,214,68,25,254,7,184,99,205,33]
    ks = bytearray(n)
    for i in range(n):
        k = (seed ^ table[i % 16]) & 255             # tabla de 16 entradas
        k = (k + i * 3) & 255                        # consts: 3, 255
        ks[i] = rol8(k, i % 8)                       # const: 8
    return bytes(ks)
```

Decodificar `FLAG_B64` confirma el diseño: son **21 bytes**, exactamente `len("flag{L0g1c_0v3r_LuCk}")`. Así que la flag es un XOR estilo one-time-pad de un texto cifrado de 21 bytes con un keystream de 21 bytes:

```python
import base64
cipher = base64.b64decode("W3uE2bqVtWCyweB6zV1xwiEC5VO5")
print(len(cipher))            # 21
print(cipher.hex())           # 5b7b84d9ba95b560b2c1e07acd5d71c22102e553b9
```

### 8. La trampa de "Logic over Luck" — por qué una colisión de CRC *no* es suficiente

Es tentador buscar una clave que simplemente haga que `crc32(transform(clave)) == TARGET_CRC`. **No lo hagas.** Dos razones, y entender ambas es la lección de este reto:

**(a) La fuerza bruta es inútil.** Una clave de 24 caracteres contra un CRC de 32 bits significa que la probabilidad de acierto aleatorio es ≈ `1 / 2^32`. Una demostración rápida — millones de claves imprimibles aleatorias, cero coincidencias:

```python
import zlib, random, string, time
charset = (string.ascii_letters + string.digits + "_-{}!?@#").encode()
t0, tries = time.time(), 0
while time.time() - t0 < 90:
    key = bytes(random.choice(charset) for _ in range(24)); tries += 1
    if (zlib.crc32(transform(key)) & 0xFFFFFFFF) == 633633064:
        print("hit", key); break
print(tries, "tries, no hit")   # ~6,8 millones de intentos, nada
```

**(b) Incluso una *colisión válida* puede imprimir basura.** CRC32 es solo un checksum de integridad, así que existen colisiones y pueden *forjarse* con álgebra lineal sobre GF(2). Pero la flag **no** viene del CRC — viene de `decrypt_flag`, cuyo keystream `seed = (sum(tr) * 11) & 255`. Una clave elegida solo para coincidir con el CRC produce algún `tr` arbitrario con la *suma de bytes incorrecta*, así que `decrypt_flag` devuelve basura:

```python
# Una clave forjada de 24 bytes que SÍ satisface crc32(transform(clave)) == TARGET_CRC ...
# ... pero cuyo sum(tr) % 256 != 237, así que:
decrypt_flag(transform(forged_key))  # -> b'\xc1\x1f\xefJ\x86q...'  (basura, no una flag)
```

Ese es el sentido completo del título: pasar el checksum por **suerte** no es lo mismo que satisfacer la **lógica** subyacente.

### 9. Resuélvelo con lógica

Dado que el keystream depende únicamente de `seed`, y la flag es `cipher XOR keystream`, puedes recuperar la respuesta **sin encontrar nunca una clave**. Calcula el keystream verdadero como `cipher XOR flag_template`, o — más directamente — encuentra el único `seed` que hace que el texto plano sea imprimible. Trabajar hacia atrás (`rol8` se invierte como `ror8`) muestra que cada byte coincide en un único valor:

```python
def ror8(x, r):
    r &= 7
    return ((x >> r) | (x << (8 - r))) & 255

true_ks = bytes(c ^ f for c, f in zip(cipher, b"flag{L0g1c_0v3r_LuCk}"))
for i, ks in enumerate(true_ks):
    k    = ror8(ks, i % 8)
    base = (k - i * 3) & 255
    seed = base ^ [18,167,92,225,63,144,43,214,68,25,254,7,184,99,205,33][i % 16]
    print(i, seed)        # imprime 47 en CADA línea -> seed es únicamente 47
```

Cada índice devuelve **`seed = 47`**. Dado que `seed = (sum(tr) * 11) & 255` y `11` es invertible mod 256, esto significa que `sum(tr) % 256 == 237`. Alimenta `seed = 47` directamente al descifrado:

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

### 10. Confirma contra el programa real

Para demostrar la reconstrucción de principio a fin, puedes construir una clave que satisfaga **ambas** restricciones — `crc32(transform(clave)) == TARGET_CRC` **y** `sum(tr) % 256 == 237` (para que `seed == 47`). Explotando el byte irrelevante del final y la linealidad del CRC32, una de esas claves de 24 bytes reproduce la puerta y descifra correctamente:

```python
key = bytes.fromhex("cc090a0b0c0d0e0f1011121314151617181938eb594a4d41")
tr  = transform(key)
assert (zlib.crc32(tr) & 0xFFFFFFFF) == 633633064   # pasa la puerta CRC
assert sum(tr) % 256 == 237                          # -> seed 47
print(decrypt_flag(tr))                              # flag{L0g1c_0v3r_LuCk}
```

> Nota sobre *escribir* realmente una clave en el `.pyc` en ejecución: `main` lee la clave como una cadena UTF-8, así que una clave ejecutable debe ser 24 bytes que también sean una cadena UTF-8 válida de 24 bytes (es decir, ASCII imprimible). Los bytes altos como `0xCC` se expanden a 2 bytes en UTF-8 y rompen la comprobación `len == 24`. La forma limpia e independiente de la versión de superar este reto es la **solución por lógica** del paso 9 — derivas la flag a partir de `FLAG_B64` y el `seed` recuperado sin depender del runtime en absoluto.

---

## Flag

```text
flag{L0g1c_0v3r_LuCk}
```

---

## Lección defensiva

- **Identifica los archivos por su contenido, no por su extensión.** `evidence.png` era un ZIP. Un desajuste entre magic bytes y extensión es una evasión clásica (**T1027**); ejecuta siempre `file` (o comprueba las cabeceras) antes de confiar en un nombre. Los pipelines automatizados que se basan en extensiones son fáciles de engañar.
- **Enumera las rutas ocultas.** El artefacto real estaba en `legacy_backup/.cache/__pycache__/`. Las herramientas forenses y de detección deben recorrer dotfiles, `__pycache__` y otros directorios de "caché" — los atacantes y los sistemas obsoletos esconden cosas exactamente ahí. `find -type f` supera a un gestor de archivos con los archivos ocultos desactivados.
- **El bytecode compilado no es un almacén secreto.** Un `.pyc` se descompila trivialmente (`pycdc`) o se lee entre versiones (`xdis`), y sus constantes (`LEN`, `TARGET_CRC`, `FLAG_B64`, tablas de búsqueda) están ahí, en claro. Nunca pongas secretos ni lógica de validación de confianza en bytecode distribuido al cliente — todo lo que se envía al usuario es recuperable.
- **CRC32 es un checksum de integridad, no un validador.** Es rápido, *lineal*, propenso a colisiones y falsificable. Usarlo para "autenticar" una clave es un diseño roto: existen colisiones y el valor puede manipularse. Usa una primitiva con clave real (HMAC) si necesitas autenticación, y nunca confíes en un checksum para proteger un secreto.
- **Entiende el algoritmo — no apliques fuerza bruta a ciegas.** La flag deletrea literalmente la lección: *Logic over Luck*. Leer la transformación revela un estado que se cancela, un primer byte constante, un último byte irrelevante y un `seed` que determina completamente el keystream — convirtiendo una búsqueda imposible de `2^32` en una derivación de una línea.

---

## Herramientas

| Herramienta | Propósito |
|---|---|
| `file` | Detectar el tipo real tras la extensión `.png` (es un ZIP) |
| `unzip` / `7z` / Python `zipfile` | Extraer el contenedor |
| `find` | Enumerar el árbol completo, incluyendo `.cache` / `__pycache__` ocultos |
| `xxd` | Leer los magic bytes del `.pyc` para identificar la versión de Python (3.11) |
| [`pycdc`](https://github.com/zrax/pycdc) | Descompilar el `.pyc` a Python legible (independiente de la versión) |
| [`xdis`](https://pypi.org/project/xdis/) | Cargar el objeto de código entre versiones; volcar constantes y desensamblado |
| Python (`marshal`, `dis`, `zlib.crc32`, `base64`) | Inspeccionar el bytecode, reconstruir la lógica y descifrar la flag |
