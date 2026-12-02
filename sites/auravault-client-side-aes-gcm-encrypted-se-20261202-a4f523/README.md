# AuraVault: Client-Side AES-GCM Encrypted Secret & Note Vault

AuraVault is a high-security, privacy-first client-side encryption utility and secure note locker designed for managing sensitive credentials, API keys, private journal entries, and secure notes entirely within your browser.

## Features

- **Zero-Knowledge Architecture:** All notes and metadata are encrypted locally in your browser using native Web Crypto API standards (AES-GCM 256-bit encryption with PBKDF2 key derivation).
- **Master Passphrase Protection:** Your vault remains safely locked until unlocked with your custom master passphrase. Passwords never leave your device.
- **Self-Destruct Timers:** Set individual notes to automatically self-destruct and delete after 1, 5, 15, or 60 minutes.
- **Secure Password Generator:** Built-in generator with adjustable length and character sets to instantly insert secure passwords into your notes.
- **Tag Filtering & Instant Search:** Quickly filter notes by custom tags or search note titles and content.
- **Encrypted Vault Export & Import:** Backup your encrypted vault payload to a JSON file or restore it on another device.
- **100% Client-Side:** Zero external dependencies, zero network requests, and zero tracking.

## Local Run Instructions

1. Download or clone this repository.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Enter your master passphrase to initialize and unlock your secure local vault.

## License

This project is released under the MIT License.
