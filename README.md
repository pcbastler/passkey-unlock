# Passkey Unlock

Static page that turns a passkey approval on a phone into a short code for an
offline device: five symbols or eight digits. It runs on GitHub Pages without a build step or a backend.

The page is not tied to a project. Project, device and display name come from
the QR code; a new project needs no change to the code.

## Hosting

1. Push this repository to GitHub as a public repository with the branch `main`.
2. Under *Settings > Pages*, deploy from the branch `main`, folder `/ (root)`.

The page is served at `https://<owner>.github.io/<repository>/`, or at
`https://<owner>.github.io/` if the repository is named `<owner>.github.io`.

Passkeys are bound to `<owner>.github.io`:

- Renaming or deleting the owner account makes every passkey unusable.
- Every other Pages site of the same owner can request these passkeys.

## QR codes

The device puts its parameters into the URL fragment, which browsers do not send
to the server.

| Purpose | URL |
| --- | --- |
| Enroll | `<page>#project=<project>&device=<device>&name=<name>&key=<key>` |
| Unlock | `<page>#project=<project>&device=<device>&challenge=<challenge>&format=<format>` |

| Parameter | Format |
| --- | --- |
| `project`, `device` | 1-32 characters `a-z`, `0-9`, `-`; no `-` at either end |
| `name` | 1-40 characters, URL-encoded |
| `key` | 32 random bytes, base64url without padding |
| `challenge` | at least 16 random bytes, base64url without padding |
| `format` | `emoji` or `digits`; optional, default `emoji` |

## Enrollment

1. The page creates a passkey named `<name> (<project>)`.
2. It encrypts `key` with a secret derived from that passkey.
3. It shows the result and links to GitHub with the new file
   `devices/<project>/<device>.json` filled in. Commit it to `main`.

The device can be unlocked once GitHub Pages has published the commit. To enroll
a device again, delete its file first.

The device files are public. They contain the display name, the credential id and
the encrypted key.

## Code

    mac    = HMAC-SHA256(key, challenge)
    emoji  = mac[i] mod 32, for i = 0..4
    digits = uint64_be(mac[0..7]) mod 10^8, padded to 8 digits

Each emoji index selects a symbol from `src/unlock-code.js`. The order of
that list is part of the protocol and must be identical on the device.

Test vector:

| Field | Value |
| --- | --- |
| `key` | `AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8` |
| `challenge` | `AAECAwQFBgcICQoLDA0ODw` |
| `mac[0..7]` | `d8 b9 9f 27 09 a3 ca 74` |
| Emoji indices | `24 25 31 7 9` |
| Emoji | ⚡ ⛄ ⚽ 🐙 🐝 |
| Digits | `98175604` |

An emoji code has 25 bits, a digit code about 26.6 bits. The device must limit failed attempts and accept each
challenge only once.

## Key encryption

| Step | Value |
| --- | --- |
| Passkey secret | WebAuthn PRF, input `passkey-unlock/v1/prf` |
| Encryption key | HKDF-SHA256, empty salt, info `passkey-unlock/v1/key-encryption` |
| Cipher | AES-256-GCM, 12-byte random IV, additional data `<project>/<device>` |

The browser and the passkey provider must support the WebAuthn PRF extension.

## Development

    npm test
    python3 -m http.server --bind localhost 8000

There are no dependencies to install.
