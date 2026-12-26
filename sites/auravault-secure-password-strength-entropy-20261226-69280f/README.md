# AuraVault: Secure Password Strength & Entropy Analyzer

AuraVault is a privacy-first, client-side password entropy calculator, offline brute-force attack simulator, and secure passphrase generator designed for security enthusiasts, developers, and privacy-conscious users.

## Features
- **Client-Side Security:** Zero network requests or telemetry. All calculations and cryptographic generations run locally in your browser.
- **Bit Entropy & Crack Time Estimation:** Instantly calculates Shannon entropy and estimates offline GPU brute-force recovery times.
- **Secure Passphrase & Password Generator:** Generate high-entropy diceware passphrases or customizable random character strings using `window.crypto.getRandomValues`.
- **Real-time Checklist & Hardening Advice:** Provides clear feedback on character sets, length requirements, and common patterns.

## Local Run Instructions
1. Download or clone the repository.
2. Open `index.html` directly in any modern web browser.

## Technologies
- Vanilla HTML5, CSS3, and JavaScript (ES6+).
- No frameworks, build steps, or external dependencies.
