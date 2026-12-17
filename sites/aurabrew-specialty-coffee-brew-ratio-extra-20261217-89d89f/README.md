# AuraBrew: Specialty Coffee Brew Ratio & Extraction Laboratory

AuraBrew is a precision specialty coffee extraction, brew ratio, and mineral water profiling laboratory designed for roasters, baristas, and home coffee enthusiasts. Built with vanilla HTML5, CSS3, and modern JavaScript, it runs completely client-side with zero external dependencies or network requests.

## Features

- **Multi-Method Brew Calculations**: Preset profiles for V60 Pour Over, Chemex, French Press, AeroPress, Espresso, and custom ratios.
- **Flexible Input Modes**: Calculate based on coffee dose, target water weight, or approximate cup counts with automatic imperial/metric conversions.
- **Extraction Yield (EY) Analyzer**: Compute extraction percentage using measured TDS (Total Dissolved Solids) and beverage weight, with visual feedback for under, optimal, or over-extracted brews.
- **Interactive Pour Schedule Stopwatch**: Step-by-step timed pouring guides with visual countdown clock and interval highlights.
- **Recipe Library & Local Storage**: Save custom coffee recipes, track notes, and backup/restore via JSON export and import.

## Local Execution

Simply download or clone the repository and open `index.html` in any modern web browser.

```bash
# Example local run with python
python3 -m http.server 8080
```

Navigate to `http://localhost:8080` in your browser.

## Privacy & Architecture

100% local-first. No cookies, no third-party tracking, no external API calls or font CDNs. All recipes and state persist securely in browser `localStorage`.
