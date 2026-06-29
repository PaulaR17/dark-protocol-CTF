**🌐 [English](README.md) · Español**

# 04 · Perfiles infiltrados

> Un volcado de credenciales lleno de señuelos — encuentra la cuenta correcta, rompe su hash con una wordlist personalizada y desbloquea el archivo.

| | |
|---|---|
| **Táctica** | Acceso a credenciales (TA0006) |
| **Técnica** | T1110.002 — Brute Force: Password Cracking |
| **Dificultad** | Fácil |
| **Puntos** | 40 |
| **Autora** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

## Escenario

Se ha detectado actividad sospechosa en torno a un técnico de infraestructura. Los registros internos son inconsistentes: cuentas duplicadas, referencias que no aparecen en la documentación oficial y entradas antiguas de copias de seguridad que deberían haberse eliminado. Se ha recuperado un volcado de credenciales (`shadow.txt`), pero contiene una mezcla de cuentas reales y señuelos deliberados. En algún lugar de ahí hay un hash que merece la pena romper.

## Qué se te entrega

```
./challenge/
├── cmp1.jpeg          # Imágenes simuladas de redes sociales del técnico
├── cmp2.jpeg
├── cmp3.jpeg
├── cmp4.jpeg
├── cmp5.jpeg
├── perfiles_trabajadores.txt   # Registro interno de perfiles de trabajadores
├── shadow.txt                  # Volcado de credenciales (formatos mixtos, muchos señuelos)
└── protegido.zip               # Archivo protegido con contraseña que contiene la flag
```

## Reconocimiento

**Paso 1 — Lee los perfiles de trabajadores.**

`perfiles_trabajadores.txt` lista todas las cuentas del sistema. La mayoría son rutinarias, pero algunas destacan de inmediato:

```
usuario: carlos.m
nombre_completo: Carlos Martínez
departamento: Redes
rol: Técnico de infraestructura
observaciones: Contacto con proveedores de hardware. Responsable de red interna y backups nocturnos.
```

Es la única persona con acceso a nivel de infraestructura y responsabilidad sobre las copias de seguridad internas — el tipo de acceso que hace que una credencial sea valiosa. El archivo también contiene varias entradas sospechosas que giran en torno a la misma identidad:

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

El apodo **turko** aparece aquí — guárdalo en memoria.

**Paso 2 — Estudia las imágenes.**

`cmp1.jpeg` hasta `cmp5.jpeg` son capturas simuladas de la presencia pública del técnico en redes sociales. Contienen referencias personales: el nombre de una mascota (**Turko**), años y frases cortas. Este es el material en bruto para un ataque de contraseña dirigido. Recopila todo: nombres, fechas, apodos, nombres de mascotas y números significativos.

**Paso 3 — Inspecciona el volcado de hashes.**

`shadow.txt` mezcla entradas reales al estilo shadow (SHA-512 con `$6$`) y una única entrada en un formato muy diferente:

```
carlos.m:8e82b66aba95efb4f34df2e9bf4c5660
```

Se trata de un hash **MD5** simple — sin sal, sin rondas. Todas las demás cuentas crackeables usan SHA-512 con sal robusta. La anomalía es la señal: `carlos.m` es el objetivo.

Las demás entradas relacionadas con Carlos (`carlitos`, `carlos.m.old`, `.carlos_backup`, `turko_carlos`) tienen cuentas bloqueadas (`!`) o hashes SHA-512 con campos de sal de aspecto falso — señuelos deliberados para perder tiempo con el hash equivocado.

## Solución paso a paso

### 1. Identifica el hash objetivo

Extrae la línea relevante de `shadow.txt`:

```
carlos.m:8e82b66aba95efb4f34df2e9bf4c5660
```

Tipo de hash: MD5 (modo hashcat `-m 0`, formato john `--format=raw-md5`).

### 2. Construye una wordlist personalizada con CUPP

Las wordlists genéricas como `rockyou.txt` no romperán una contraseña construida a partir de datos personales. La herramienta adecuada es **CUPP** (Common User Passwords Profiler), que genera una lista dirigida a partir de la información OSINT que recopilaste en los pasos 1 y 2.

```bash
pip install cupp        # o: git clone https://github.com/Mebus/cupp
cupp -i
```

CUPP hará una serie de preguntas. Introduce lo que las imágenes y el perfil revelan — nombre de la mascota **Turko**, años relevantes, apodos, etc. CUPP combina estos datos con sustituciones comunes (mayúsculas, números añadidos, leet-speak) y genera una wordlist `carlos.txt` (o el nombre que elijas).

Datos OSINT clave que introducir:
- Nombre: `Carlos`
- Apodo: `turko`
- Nombre de la mascota: `Turko`
- Año/número significativo: `21` (y cualquier otro año visible en las imágenes)

### 3. Rompe el hash

**Opción A — hashcat**

```bash
hashcat -m 0 shadow.txt custom.txt
```

`-m 0` selecciona MD5 sin sal. hashcat comparará cada candidato de tu wordlist contra el hash.

**Opción B — John the Ripper**

```bash
john --format=raw-md5 --wordlist=custom.txt shadow.txt
john --show --format=raw-md5 shadow.txt
```

Cualquiera de las dos herramientas recuperará la contraseña en texto claro: **`turko21`**

La contraseña es exactamente el tipo de combinación que CUPP está diseñado para generar: nombre de mascota + número corto, con una variante en minúsculas. Ningún diccionario del mundo la tiene pregenerada — pero una wordlist basada en el perfil la produce en segundos.

### 4. Extrae el archivo

```bash
unzip -P turko21 protegido.zip
```

Esto extrae `flag.txt`. Verificado: el comando se ejecuta correctamente y el archivo contiene la flag.

```
flag{0s1nt_tuRk0_tr4ck3d}
```

## Flag

```
flag{0s1nt_tuRk0_tr4ck3d}
```

## Lección defensiva

Este reto demuestra una cadena completa de OSINT hasta credencial comprometida:

1. **La información personal en redes sociales alimenta el cracking de contraseñas.** El nombre de una mascota y un año se combinan en una contraseña crackeable en minutos cuando un atacante usa CUPP. Evita usar cualquier información personal identificable en las contraseñas.
2. **MD5 sin sal está criptográficamente roto para el almacenamiento de contraseñas.** Un hash de contraseña moderno debe usar un algoritmo lento y con sal (bcrypt, Argon2, scrypt). Fíjate en cómo todas las demás cuentas de `shadow.txt` usan SHA-512 con muchas rondas — `carlos.m` era el eslabón más débil precisamente porque usaba el esquema más débil.
3. **Los volcados de credenciales obsoletos son un pasivo.** La presencia de variantes `.old`, `_backup` y cuentas heredadas en el mismo volcado amplía la superficie de ataque y filtra la estructura organizativa. Elimina las credenciales caducadas y audita tus volcados.
4. **El MFA cierra la brecha.** Aunque se consiga romper una contraseña, un segundo factor impide el acceso inmediato. Exige MFA en todas las cuentas con acceso a infraestructura.

## Herramientas

| Herramienta | Uso |
|------|---------|
| [CUPP](https://github.com/Mebus/cupp) | Construir una wordlist dirigida a partir de datos de perfil OSINT |
| [hashcat](https://hashcat.net/hashcat/) | Romper el hash MD5 (`-m 0`) |
| [John the Ripper](https://www.openwall.com/john/) | Cracker alternativo de hashes (`--format=raw-md5`) |
| `unzip` | Extraer el archivo protegido con contraseña |
| OSINT manual | Analizar imágenes y perfiles para recopilar datos personales |
