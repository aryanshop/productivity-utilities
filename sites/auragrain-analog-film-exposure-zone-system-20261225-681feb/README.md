# AuraGrain: Analog Film Exposure & Zone System Laboratory

## Overview
AuraGrain is a professional-grade analog film exposure calculator and Ansel Adams Zone System workstation designed for photographers, darkroom printers, and film enthusiasts. Built as a 100% client-side web application, it calculates reciprocal exposure adjustments, accounts for lens filter factors, computes complex reciprocity failure compensation curves for long exposures, and determines Zone System development expansions or contractions.

## Features
- **Film ISO Configuration:** Instant calculations across speeds from ISO 25 to ISO 3200.
- **Reciprocal Shutter & Aperture Balancing:** Adjust base metering parameters and instantly derive accurate optical values.
- **Filter Factor Compensation:** Automatically factor in optical density filters (Yellow, Orange, Red, Polarizers, ND filters).
- **Reciprocity Failure Curves:** Empirical compensation for long exposures on films like Ilford HP5+ and Kodak T-Max.
- **Ansel Adams Zone System Visualizer:** Interactive Zone scale (0 to X) allowing photographers to place shadows or highlights and calculate N+ / N- development push/pull times.
- **Local Storage Shoot Log:** Record and manage customized analog shot logs directly in browser storage.

## Local Run Instructions
1. Download or clone this repository.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Safari, Edge).
3. No server setup, external dependencies, or build tools required.

## Technical Architecture
- **Vanilla HTML5 & CSS3:** Responsive grid layout, sleek darkroom aesthetic, accessibility-focused UI.
- **Vanilla JavaScript (ES6+):** Pure logic for optical calculations, reciprocity algorithms, and LocalStorage persistence.
- **Privacy First:** All data stays entirely on your local device with zero tracking, external telemetry, or network requests.
