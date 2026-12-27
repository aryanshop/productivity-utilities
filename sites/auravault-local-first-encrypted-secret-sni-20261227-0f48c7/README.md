# AuraVault: Local-First Encrypted Secret & Snippet Safe

AuraVault is a client-side zero-knowledge encrypted vault and snippet management laboratory designed for developers, system administrators, and security-conscious professionals to securely store API keys, passwords, encrypted notes, and code snippets locally in the browser.

## Features

- **Zero-Knowledge Architecture**: All encryption and decryption happen locally in your browser using Web Crypto API (PBKDF2 key derivation with 100,000 iterations and AES-GCM 256-bit authenticated encryption).
- **No Server Communication**: Zero data is transmitted over the network. Your vault data resides solely in local storage.
- **Built-in Security Toolkit**: Generate cryptographically secure passwords with custom lengths instantly.
- **Encrypted Backup & Restore**: Easily export your encrypted vault as a `.json` file or restore from a previous backup.
- **Clipboard Auto-Clear**: Automatically wipes sensitive copied clipboard contents after 30 seconds for enhanced security.
- **Categorization & Tagging**: Organize secrets by Credentials, API Keys, Code Snippets, and Secure Notes with lightning-fast live search.

## Local Run Instructions

1. Download or clone the repository containing `index.html`, `style.css`, and `script.js`.
2. Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3. Set a master passphrase to initialize your secure local vault.

*Note: This is a fully static client-side application with no external dependencies or external APIs.*
