**🌐 English · [Español](README.es.md)**

# 07 · Internal traffic audit

> Normal-looking HTTP hides an exfiltration channel — read the traffic, decode the payload, pull the flag.

| | |
|---|---|
| **Tactic** | Exfiltration (TA0010) |
| **Technique** | T1041 — Exfiltration Over C2 Channel |
| **Difficulty** | Easy |
| **Points** | 40 |
| **Author** | Paula Romero ([PaulaR17](https://github.com/PaulaR17)) |

![cover](./cover.jpg)

---

## Scenario

During a routine internal audit, a security analyst captures HTTP traffic on the local network. The traffic looks ordinary: a web page, a stylesheet, a JavaScript file, a couple of POST requests. Nothing suspicious at first glance — except one endpoint that should not exist.

Your job is to find the hidden exfiltration channel, understand how the data was obfuscated, and recover the original payload.

---

## What you're given

```
challenge/
└── internal_capture.pcapng   # ~6.6 KB Wireshark capture (HTTP traffic only)
```

---

## Recon

Before diving into a GUI, a fast `strings` sweep tells you what HTTP objects are hiding in the capture:

```bash
strings challenge/internal_capture.pcapng
```

You will see four distinct HTTP exchanges:

| Request | Notes |
|---|---|
| `GET /` | Returns `<html><body>Internal Portal</body></html>` — noise |
| `GET /style.css` | Returns a minimal CSS rule — noise |
| `GET /script.js` | Returns a JavaScript config object — **interesting** |
| `POST /upload` | Body is base64-looking, but decodes to a benign status string |
| `POST /backup` | Body is a base64-looking blob — **the exfil channel** |

Two things stand out: a JavaScript file that ships a key, and a POST to `/backup` that sends encoded data. Everything else is cover traffic.

---

## Step-by-step solution

### Step 1 — Open the capture in Wireshark and filter HTTP

```
http
```

You will see five HTTP request/response pairs. Most tools also let you view this in the terminal:

```bash
tshark -r challenge/internal_capture.pcapng -Y http
```

### Step 2 — Follow the TCP stream for `GET /script.js`

Right-click the `GET /script.js` packet → **Follow → TCP Stream**.

The server's response body is:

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

This config object is the Rosetta Stone. It tells us exactly how the exfil payload was encoded:

1. The plaintext was XOR-encrypted with the key `"key"`.
2. The result was Base64-encoded.
3. The charset used is UTF-8.

Shipping the key inside a JavaScript config served over HTTP is a critical mistake — the key should never leave the system that needs it.

### Step 3 — Follow the TCP stream for `POST /backup`

Right-click the `POST /backup` packet → **Follow → TCP Stream**.

The full request looks like:

```http
POST /backup HTTP/1.1
Host: 127.0.0.1:8080
Accept: */*
User-Agent: BackupService/1.2
Content-Length: 53
Content-Type: application/x-www-form-urlencoded

DQkYDB5IBVJKGToXXwkmHxdNDQMQCDoVWFESNAFKH1YaHzpKDxg=
```

The body — `DQkYDB5IBVJKGToXXwkmHxdNDQMQCDoVWFESNAFKH1YaHzpKDxg=` — is the ciphertext. The server acknowledges it:

```
SYNC_OK
encoding=base64
transform=xor
key_format=utf-8
```

The server's own acknowledgement confirms the pipeline, making this a slam-dunk attribution.

### Step 4 — Decode: Base64 → XOR → flag

We now have everything we need: the Base64 payload and the key `"key"`.

```python
import base64

payload_b64 = "DQkYDB5IBVJKGToXXwkmHxdNDQMQCDoVWFESNAFKH1YaHzpKDxg="
key         = "key"

# 1. Base64-decode the ciphertext
ciphertext = base64.b64decode(payload_b64)

# 2. XOR each byte with the repeating key
key_bytes  = key.encode("utf-8")
plaintext  = bytes(b ^ key_bytes[i % len(key_bytes)] for i, b in enumerate(ciphertext))

# 3. Interpret as UTF-8
print(plaintext.decode("utf-8"))
```

Running this produces:

```
flag{1n73r_n4l_tr4ffic_l34k_d3t3ct_3d}
```

Let's trace one byte manually to make sure we trust the result. The first Base64-decoded byte is `0x0D`. The first character of `"key"` is `k` = `0x6B`. XOR: `0x0D ^ 0x6B = 0x66`, which is `f` — the first character of the flag. Correct.

---

## Flag

```
flag{1n73r_n4l_tr4ffic_l34k_d3t3ct_3d}
```

---

## Defensive takeaway

This challenge demonstrates a real-world exfiltration pattern (MITRE ATT&CK T1041):

- **Base64 + XOR is obfuscation, not encryption.** It looks like noise to a quick glance, but it is fully reversible without a secret. Any analyst with the pcap and thirty seconds of Python has the plaintext.
- **The key was shipped inside the JavaScript response.** Even if the XOR were stronger, embedding the key in publicly served code defeats any security benefit. Keys must stay server-side or be exchanged via a proper protocol.
- **The exfil endpoint was named `/backup`.** Attackers often choose plausible-sounding endpoint names. Monitoring should alert on unexpected POST destinations, not just obviously suspicious URLs.
- **Egress filtering and DLP catch this.** A content-aware firewall or a Data Loss Prevention system inspecting outbound HTTP bodies would flag base64-encoded payloads from an endpoint that has no business posting them.
- **Log and alert on unusual `User-Agent` strings.** The exfil requests used `BackupService/1.2` — a non-browser agent making POSTs to an internal server at odd intervals is worth investigating.

---

## Tools used

| Tool | Purpose |
|---|---|
| [Wireshark](https://www.wireshark.org/) | Open `.pcapng`, apply `http` filter, follow TCP streams |
| `tshark` | Command-line alternative; `tshark -r file.pcapng -Y http` |
| `strings` | Quick initial sweep for readable artifacts |
| Python `base64` + XOR | Decode the payload (stdlib only, no dependencies) |
| [CyberChef](https://gchq.github.io/CyberChef/) | Alternative GUI decode: *From Base64* → *XOR* (`key`, UTF-8) |
