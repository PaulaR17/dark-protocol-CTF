**🌐 [English](README.md) · Español**

# 03 · Incident media

> Una unidad recuperada parece un volcado de instantáneas de CCTV — pero una imagen oculta mucho más que una vista de la calle.

| | |
|---|---|
| **Táctica** | Collection (TA0009) |
| **Técnica** | T1027 — Obfuscated Files or Information |
| **Dificultad** | Medio |
| **Puntos** | 50 |
| **Autora** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Escenario

Tras un incidente de seguridad, los investigadores recuperaron un dispositivo de almacenamiento externo de una estación de trabajo sospechosa. El dispositivo contiene lo que parece ser una colección de fotografías de vigilancia ordinarias — tomas exteriores de edificios, zonas de acceso, áreas comunes. Nada sospechoso a primera vista.

Tu misión: analizar el material, detectar las anomalías y recuperar las pruebas ocultas de acceso no autorizado.

---

## Qué se te entrega

El directorio `./challenge/` contiene ocho archivos de imagen:

```
acceso_restringido.jpg         ~  170 KB
calle_exterior_edificio1.bmp   ~   35 MB   ← anomalously large
calle_externa_edificio2.png    ~  1.6 MB
camara_exterior.jpg            ~  742 KB
entorno_rural_acceso.jpeg      ~  432 KB
exterior.jpeg                  ~   87 KB
vista_general_entorno.jpeg     ~  267 KB
zona_comun_planta.jpg          ~   63 KB
```

Todos los archivos se presentan como fotografías de vigilancia. Uno de ellos pesa más de **35 MB** — aproximadamente 20 veces más que cualquiera de los otros.

---

## Reconocimiento

### Paso 1 — triaje por tamaño de archivo

Lo primero que hay que hacer con cualquier volcado de medios es comprobar los tamaños:

```bash
ls -lh ./challenge/
```

La salida señala de inmediato `calle_exterior_edificio1.bmp` con ~35 MB. Una fotografía exterior estándar en formato BMP para esta resolución debería ocupar unos pocos megabytes como máximo. El tamaño excesivo es una señal clara de que se ha incrustado información en su interior.

### Paso 2 — verificar los tipos de archivo

```bash
file ./challenge/*
```

`file` lee los bytes mágicos de cada archivo e informa del formato real independientemente de la extensión. Esto confirma que el BMP es un bitmap válido y que ninguno de los demás está mal etiquetado — no hay un acceso directo fácil por un simple truco de extensión. La anomalía reside únicamente en el contenido oculto dentro del bitmap.

### Paso 3 — pensar en esteganografía

La combinación de (a) un formato de imagen válido, (b) un tamaño de archivo inesperadamente grande y (c) un escenario sobre pruebas ocultas apunta directamente a la **esteganografía** — ocultar datos dentro de un archivo portador. La herramienta más habitual para esteganografía en BMP/JPEG en contextos CTF es **steghide**.

`steghide` requiere una contraseña. Aún no la tenemos, así que hay que encontrarla.

---

## Solución paso a paso

### Fase 1 — encontrar la contraseña de steghide mediante OSINT

Fíjate en la segunda imagen de escena callejera: `calle_externa_edificio2.png`. Ábrela y realiza una **búsqueda inversa de imágenes** con Google Lens (o TinEye / Bing Visual Search):

1. Ve a [images.google.com](https://images.google.com) y haz clic en el icono de la cámara.
2. Sube `./challenge/calle_externa_edificio2.png`.
3. Google Lens identifica la ubicación como **El Farró, Barcelona**.

El nombre del barrio es la contraseña: **`elfarro`**

> **¿Por qué OSINT aquí?** La contraseña no está almacenada en ningún lugar de los archivos que puedes leer — se deriva del conocimiento del mundo real sobre la imagen. Esto refleja el arte del oficio real de un atacante: secretos compartidos que solo tienen sentido si conoces el contexto físico.

### Fase 2 — extraer el archivo oculto

Con la contraseña en mano, ejecuta steghide contra el BMP de gran tamaño:

```bash
steghide extract -sf ./challenge/calle_exterior_edificio1.bmp -p elfarro
```

Esto extrae un **archivo ZIP protegido por contraseña** incrustado (p. ej., `datos_acceso.zip`).

### Fase 3 — descifrar la contraseña del ZIP

El ZIP está cifrado. Usa `zip2john` para convertir su hash de contraseña a un formato que las herramientas de cracking entiendan y, a continuación, aplica fuerza bruta con el diccionario `rockyou.txt`:

```bash
zip2john datos_acceso.zip > zip_hash.txt
john --wordlist=/usr/share/wordlists/rockyou.txt zip_hash.txt
```

O con hashcat (modo 17225 / 13600 según el tipo de cifrado del ZIP):

```bash
hashcat -m 17225 zip_hash.txt /usr/share/wordlists/rockyou.txt
```

La contraseña encontrada es: **`artexterno`**

```bash
unzip -P artexterno datos_acceso.zip
```

### Fase 4 — analizar las imágenes extraídas

Dentro del ZIP encontrarás más imágenes. El portador interesante es **`control_acceso`** (otra imagen). Para extraer su contenido oculto necesitas una segunda contraseña de steghide.

Inspecciona los metadatos EXIF de `viaje_exterior.png` (también encontrado dentro del ZIP):

```bash
exiftool viaje_exterior.png
```

Busca los campos de **coordenadas GPS**:

```
GPS Latitude  : XX° XX' XX.XX" N
GPS Longitude : XX° XX' XX.XX" W
```

Introduce esas coordenadas en Google Maps. El nombre de la ubicación a la que corresponden es la contraseña de steghide para `control_acceso`.

### Fase 5 — extraer la flag

```bash
steghide extract -sf control_acceso -p <gps-derived-passphrase>
```

Esto produce **`flag.txt`**.

```bash
cat flag.txt
```

---

## Flag

```
flag{St3g0_Acc3s5_Gr4nt3d}
```

---

## Lección defensiva

Este reto encadena varias técnicas del mundo real que los defensores deben comprender:

| Acción del atacante | Detección / mitigación |
|---|---|
| Incrustar datos en una imagen mediante esteganografía (T1027) | Monitorizar el tráfico saliente en busca de archivos de imagen inusualmente grandes; usar herramientas de estegoanálisis (StegExpose, stegdetect) en pipelines de DLP |
| Usar una contraseña derivada de OSINT público | Ningún control puramente técnico lo impide — es importante ser consciente de que los metadatos públicos pueden convertirse en material clave |
| Ocultar un archivo cifrado dentro de una imagen portadora | Detección de anomalías por tamaño de archivo; inspección de contenido en el perímetro |
| Filtrar coordenadas GPS en metadatos EXIF | **Elimina siempre el EXIF/metadatos antes de publicar o compartir imágenes** (`exiftool -all= photo.jpg`); esto aplica tanto a defensores como a usuarios en general |
| Usar una contraseña ZIP de uso común | Imponer contraseñas robustas; considerar el cifrado ZIP AES-256 y la gestión de claves en lugar de protección solo por contraseña |

La lección principal: **los medios aparentemente inocuos pueden transportar datos exfiltrados**. Las anomalías de tamaño y tipo de archivo son indicadores de detección baratos y de alta fiabilidad — añádelos a tus listas de comprobación de triaje.

---

## Herramientas

| Herramienta | Propósito |
|---|---|
| `ls` / `file` | Triaje inicial — tamaños y tipos de archivo reales |
| [Google Lens](https://lens.google.com) | Búsqueda inversa de imágenes → contraseña por OSINT |
| `steghide` | Incrustar/extraer datos de portadores BMP/JPEG |
| `exiftool` | Leer metadatos EXIF/GPS de imágenes |
| `zip2john` | Convertir el hash del ZIP para su cracking |
| `john` / `hashcat` | Ataque de diccionario contra la contraseña del ZIP usando `rockyou.txt` |
| `unzip` | Descomprimir el archivo descifrado |
