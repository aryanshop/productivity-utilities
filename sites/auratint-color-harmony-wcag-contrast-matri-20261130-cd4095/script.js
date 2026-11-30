document.addEventListener('DOMContentLoaded', () => {
    // State Management
    let currentBaseHex = '#3B82F6';
    let currentHarmony = 'complementary';
    let currentPalette = [];
    let savedPalettes = JSON.parse(localStorage.getItem('auratint_saved_palettes')) || [];

    // DOM Elements
    const baseColorPicker = document.getElementById('baseColorPicker');
    const baseColorHex = document.getElementById('baseColorHex');
    const harmonySelect = document.getElementById('harmonySelect');
    const paletteContainer = document.getElementById('paletteContainer');
    const savePaletteBtn = document.getElementById('savePaletteBtn');
    const matrixBgSelect = document.getElementById('matrixBgSelect');
    const matrixFgSelect = document.getElementById('matrixFgSelect');
    const contrastBanner = document.getElementById('contrastBanner');
    const contrastRatioValue = document.getElementById('contrastRatioValue');
    const contrastGrade = document.getElementById('contrastGrade');
    const contrastPreviewBox = document.getElementById('contrastPreviewBox');
    
    const wcagAaNormal = document.getElementById('wcagAaNormal');
    const wcagAaaNormal = document.getElementById('wcagAaaNormal');
    const wcagAaLarge = document.getElementById('wcagAaLarge');
    const wcagAaaLarge = document.getElementById('wcagAaaLarge');
    const wcagUi = document.getElementById('wcagUi');
    
    const simulationsGrid = document.getElementById('simulationsGrid');
    const cssOutputBox = document.getElementById('cssOutputBox');
    const copyCssBtn = document.getElementById('copyCssBtn');
    const savedPalettesContainer = document.getElementById('savedPalettesContainer');
    const savedCount = document.getElementById('savedCount');

    // Color Conversion Helpers
    function hexToRgb(hex) {
        let cleanHex = hex.replace('#', '');
        if (cleanHex.length === 3) {
            cleanHex = cleanHex.split('').map(c => c + c).join('');
        }
        const num = parseInt(cleanHex, 16);
        return {
            r: (num >> 16) & 255,
            g: (num >> 8) & 255,
            b: num & 255
        };
    }

    function rgbToHex(r, g, b) {
        return '#' + [r, g, b].map(x => {
            const hex = Math.round(Math.max(0, Math.min(255, x))).toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('').toUpperCase();
    }

    function rgbToHsl(r, g, b) {
        r /= 255;
        g /= 255;
        b /= 255;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0; // achromatic
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
    }

    function hslToRgb(h, s, l) {
        h = (h % 360 + 360) % 360;
        s /= 100;
        l /= 100;
        let c = (1 - Math.abs(2 * l - 1)) * s;
        let x = c * (1 - Math.abs((h / 60) % 2 - 1));
        let m = l - c / 2;
        let r = 0, g = 0, b = 0;

        if (0 <= h && h < 60) { r = c; g = x; b = 0; }
        else if (60 <= h && h < 120) { r = x; g = c; b = 0; }
        else if (120 <= h && h < 180) { r = 0; g = c; b = x; }
        else if (180 <= h && h < 240) { r = 0; g = x; b = c; }
        else if (240 <= h && h < 300) { r = x; g = 0; b = c; }
        else if (300 <= h && h < 360) { r = c; g = 0; b = x; }

        return {
            r: Math.round((r + m) * 255),
            g: Math.round((g + m) * 255),
            b: Math.round((b + m) * 255)
        };
    }

    function hslToHex(h, s, l) {
        const rgb = hslToRgb(h, s, l);
        return rgbToHex(rgb.r, rgb.g, rgb.b);
    }

    // Luminance and Contrast Calculations (WCAG 2.1)
    function getRelativeLuminance(r, g, b) {
        const sRGB = [r, g, b].map(val => {
            val /= 255;
            return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
    }

    function getContrastRatio(hex1, hex2) {
        const rgb1 = hexToRgb(hex1);
        const rgb2 = hexToRgb(hex2);
        const lum1 = getRelativeLuminance(rgb1.r, rgb1.g, rgb1.b);
        const lum2 = getRelativeLuminance(rgb2.r, rgb2.g, rgb2.b);
        const brightest = Math.max(lum1, lum2);
        const darkest = Math.min(lum1, lum2);
        return (brightest + 0.05) / (darkest + 0.05);
    }

    // Color Blindness Simulation Matrices
    function simulateColorBlindness(hex, type) {
        const rgb = hexToRgb(hex);
        let r = rgb.r / 255;
        let g = rgb.g / 255;
        let b = rgb.b / 255;
        
        let nr, ng, nb;
        if (type === 'protanopia') {
            nr = 0.56667 * r + 0.43333 * g + 0.0 * b;
            ng = 0.55833 * r + 0.44167 * g + 0.0 * b;
            nb = 0.0 * r + 0.24167 * g + 0.75833 * b;
        } else if (type === 'deuteranopia') {
            nr = 0.625 * r + 0.375 * g + 0.0 * b;
            ng = 0.7 * r + 0.3 * g + 0.0 * b;
            nb = 0.0 * r + 0.3 * g + 0.7 * b;
        } else if (type === 'tritanopia') {
            nr = 0.95 * r + 0.05 * g + 0.0 * b;
            ng = 0.0 * r + 0.43333 * g + 0.56667 * b;
            nb = 0.0 * r + 0.475 * g + 0.525 * b;
        } else if (type === 'achromatopsia') {
            const l = 0.299 * r + 0.587 * g + 0.114 * b;
            nr = ng = nb = l;
        } else {
            nr = r; ng = g; nb = b;
        }

        return rgbToHex(Math.round(nr * 255), Math.round(ng * 255), Math.round(nb * 255));
    }

    // Generate Harmony Palettes
    function generatePalette(hex, rule) {
        const rgb = hexToRgb(hex);
        const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
        let colors = [];

        switch (rule) {
            case 'analogous':
                colors = [
                    { role: 'Base -30°', hex: hslToHex(hsl.h - 30, hsl.s, hsl.l) },
                    { role: 'Base -15°', hex: hslToHex(hsl.h - 15, hsl.s, hsl.l) },
                    { role: 'Base Color', hex: hex },
                    { role: 'Base +15°', hex: hslToHex(hsl.h + 15, hsl.s, hsl.l) },
                    { role: 'Base +30°', hex: hslToHex(hsl.h + 30, hsl.s, hsl.l) }
                ];
                break;
            case 'complementary':
                colors = [
                    { role: 'Shade (Dark)', hex: hslToHex(hsl.h, hsl.s, Math.max(10, hsl.l - 30)) },
                    { role: 'Base Color', hex: hex },
                    { role: 'Tint (Light)', hex: hslToHex(hsl.h, hsl.s, Math.min(90, hsl.l + 30)) },
                    { role: 'Complement', hex: hslToHex(hsl.h + 180, hsl.s, hsl.l) },
                    { role: 'Comp. Tint', hex: hslToHex(hsl.h + 180, hsl.s, Math.min(90, hsl.l + 25)) }
                ];
                break;
            case 'triadic':
                colors = [
                    { role: 'Base Color', hex: hex },
                    { role: 'Triad 1', hex: hslToHex(hsl.h + 120, hsl.s, hsl.l) },
                    { role: 'Triad 2', hex: hslToHex(hsl.h + 240, hsl.s, hsl.l) },
                    { role: 'T1 Tint', hex: hslToHex(hsl.h + 120, hsl.s, Math.min(90, hsl.l + 20)) },
                    { role: 'T2 Tint', hex: hslToHex(hsl.h + 240, hsl.s, Math.min(90, hsl.l + 20)) }
                ];
                break;
            case 'split':
                colors = [
                    { role: 'Base Color', hex: hex },
                    { role: 'Split 1 (+150°)', hex: hslToHex(hsl.h + 150, hsl.s, hsl.l) },
                    { role: 'Split 2 (+210°)', hex: hslToHex(hsl.h + 210, hsl.s, hsl.l) },
                    { role: 'Accent Dark', hex: hslToHex(hsl.h, hsl.s, Math.max(15, hsl.l - 25)) },
                    { role: 'Accent Light', hex: hslToHex(hsl.h + 180, hsl.s, Math.min(90, hsl.l + 25)) }
                ];
                break;
            case 'monochromatic':
                colors = [
                    { role: 'Deep Shade', hex: hslToHex(hsl.h, hsl.s, Math.max(10, hsl.l - 35)) },
                    { role: 'Dark Tone', hex: hslToHex(hsl.h, hsl.s, Math.max(25, hsl.l - 20)) },
                    { role: 'Base Color', hex: hex },
                    { role: 'Light Tone', hex: hslToHex(hsl.h, hsl.s, Math.min(80, hsl.l + 20)) },
                    { role: 'High Tint', hex: hslToHex(hsl.h, hsl.s, Math.min(95, hsl.l + 35)) }
                ];
                break;
        }
        return colors;
    }

    // Render Palette Swatches
    function renderPalette() {
        currentPalette = generatePalette(currentBaseHex, currentHarmony);
        paletteContainer.innerHTML = '';

        currentPalette.forEach((item, index) => {
            const card = document.createElement('div');
            card.className = 'swatch-card';
            card.innerHTML = `
                <div class="swatch-color" style="background-color: ${item.hex};">
                    <div class="swatch-copy-hint" data-hex="${item.hex}">Copy HEX</div>
                </div>
                <div class="swatch-info">
                    <span class="swatch-role">${item.role}</span>
                    <span class="swatch-hex">${item.hex}</span>
                </div>
            `;
            paletteContainer.appendChild(card);
        });

        // Bind copy triggers
        document.querySelectorAll('.swatch-copy-hint').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const hexToCopy = e.target.getAttribute('data-hex');
                navigator.clipboard.writeText(hexToCopy).then(() => {
                    const originalText = e.target.textContent;
                    e.target.textContent = 'Copied!';
                    setTimeout(() => { e.target.textContent = originalText; }, 1500);
                });
            });
        });

        updateContrastMatrixDropdowns();
        renderSimulations();
        updateCssOutput();
    }

    // Populate Contrast Matrix Dropdowns
    function updateContrastMatrixDropdowns() {
        const currentBg = matrixBgSelect.value;
        const currentFg = matrixFgSelect.value;

        matrixBgSelect.innerHTML = '';
        matrixFgSelect.innerHTML = '';

        currentPalette.forEach((item, idx) => {
            const opt1 = document.createElement('option');
            opt1.value = item.hex;
            opt1.textContent = `${item.role} (${item.hex})`;
            if (item.hex === currentBg || (!currentBg && idx === 0)) opt1.selected = true;
            matrixBgSelect.appendChild(opt1);

            const opt2 = document.createElement('option');
            opt2.value = item.hex;
            opt2.textContent = `${item.role} (${item.hex})`;
            if (item.hex === currentFg || (!currentFg && idx === currentPalette.length - 1)) opt2.selected = true;
            matrixFgSelect.appendChild(opt2);
        });

        calculateContrast();
    }

    // Calculate WCAG Contrast and update UI
    function calculateContrast() {
        const bgHex = matrixBgSelect.value || '#1e293b';
        const fgHex = matrixFgSelect.value || '#f8fafc';

        const ratio = getContrastRatio(bgHex, fgHex);
        const formattedRatio = ratio.toFixed(2) + ':1';

        contrastRatioValue.textContent = formattedRatio;
        contrastPreviewBox.style.backgroundColor = bgHex;
        contrastPreviewBox.style.color = fgHex;

        // Standards evaluation
        const passAaNormal = ratio >= 4.5;
        const passAaaNormal = ratio >= 7.0;
        const passAaLarge = ratio >= 3.0;
        const passAaaLarge = ratio >= 4.5;
        const passUi = ratio >= 3.0;

        updateCheckStatus(wcagAaNormal, passAaNormal);
        updateCheckStatus(wcagAaaNormal, passAaaNormal);
        updateCheckStatus(wcagAaLarge, passAaLarge);
        updateCheckStatus(wcagAaaLarge, passAaaLarge);
        updateCheckStatus(wcagUi, passUi);

        if (passAaNormal) {
            contrastGrade.textContent = ratio >= 7.0 ? 'PASS AAA' : 'PASS AA';
            contrastGrade.className = 'grade-badge pass';
        } else {
            contrastGrade.textContent = 'FAIL WCAG';
            contrastGrade.className = 'grade-badge fail';
        }

        contrastBanner.style.backgroundColor = bgHex;
        contrastBanner.style.color = fgHex;
        contrastBanner.style.border = `1px solid ${fgHex}33`;
    }

    function updateCheckStatus(element, passed) {
        const iconSpan = element.querySelector('.status-icon');
        if (passed) {
            element.className = 'check-item passed';
            iconSpan.textContent = '✅';
        } else {
            element.className = 'check-item failed';
            iconSpan.textContent = '❌';
        }
    }

    // Render Color Blindness Simulations
    function renderSimulations() {
        const types = [
            { key: 'protanopia', name: 'Protanopia', desc: 'Red-blind (approx. 1% of males)' },
            { key: 'deuteranopia', name: 'Deuteranopia', desc: 'Green-blind (approx. 1% of males)' },
            { key: 'tritanopia', name: 'Tritanopia', desc: 'Blue-yellow blind (rare)' },
            { key: 'achromatopsia', name: 'Achromatopsia', desc: 'Complete monochrome vision' }
        ];

        simulationsGrid.innerHTML = '';
        types.forEach(sim => {
            const simCard = document.createElement('div');
            simCard.className = 'sim-card';
            
            let swatchesHtml = '<div class="sim-swatches">';
            currentPalette.forEach(item => {
                const simHex = simulateColorBlindness(item.hex, sim.key);
                swatchesHtml += `<div class="sim-swatch" style="background-color: ${simHex};" title="${simHex}"></div>`;
            });
            swatchesHtml += '</div>';

            simCard.innerHTML = `
                <h4>${sim.name}</h4>
                <p class="sim-desc">${sim.desc}</p>
                ${swatchesHtml}
            `;
            simulationsGrid.appendChild(simCard);
        });
    }

    // Generate CSS Code Export
    function updateCssOutput() {
        let css = `:root {
  /* Base Brand: ${currentBaseHex} (${currentHarmony}) */
`;
        currentPalette.forEach((item, index) => {
            const varName = item.role.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
            css += `  --color-${varName}: ${item.hex};
`;
        });
        css += `}`;
        cssOutputBox.value = css;
    }

    // Saved Palettes Management
    function renderSavedPalettes() {
        savedCount.textContent = savedPalettes.length;
        savedPalettesContainer.innerHTML = '';

        if (savedPalettes.length === 0) {
            savedPalettesContainer.innerHTML = '<p class="empty-msg">No saved palettes yet. Click "Save to Collection" above.</p>';
            return;
        }

        savedPalettes.forEach((saved, index) => {
            const item = document.createElement('div');
            item.className = 'saved-item';

            let miniHtml = '<div class="saved-swatches-preview">';
            saved.palette.forEach(s => {
                miniHtml += `<div class="saved-swatch-mini" style="background-color: ${s.hex};"></div>`;
            });
            miniHtml += '</div>';

            item.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 0.2rem;">
                    <span style="font-size: 0.8rem; font-weight: 600;">${saved.rule.toUpperCase()} (${saved.base})</span>
                    ${miniHtml}
                </div>
                <div class="saved-actions">
                    <button class="load-btn" data-index="${index}">Load</button>
                    <button class="delete-btn" data-index="${index}">Delete</button>
                </div>
            `;
            savedPalettesContainer.appendChild(item);
        });

        // Bind load/delete actions
        document.querySelectorAll('.load-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-index'));
                const target = savedPalettes[idx];
                currentBaseHex = target.base;
                currentHarmony = target.rule;
                baseColorPicker.value = currentBaseHex;
                baseColorHex.value = currentBaseHex;
                harmonySelect.value = currentHarmony;
                renderPalette();
            });
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-index'));
                savedPalettes.splice(idx, 1);
                localStorage.setItem('auratint_saved_palettes', JSON.stringify(savedPalettes));
                renderSavedPalettes();
            });
        });
    }

    // Event Listeners
    baseColorPicker.addEventListener('input', (e) => {
        currentBaseHex = e.target.value.toUpperCase();
        baseColorHex.value = currentBaseHex;
        renderPalette();
    });

    baseColorHex.addEventListener('input', (e) => {
        let val = e.target.value.trim();
        if (!val.startsWith('#')) val = '#' + val;
        if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
            currentBaseHex = val.toUpperCase();
            baseColorPicker.value = currentBaseHex;
            renderPalette();
        }
    });

    harmonySelect.addEventListener('change', (e) => {
        currentHarmony = e.target.value;
        renderPalette();
    });

    matrixBgSelect.addEventListener('change', calculateContrast);
    matrixFgSelect.addEventListener('change', calculateContrast);

    savePaletteBtn.addEventListener('click', () => {
        const newEntry = {
            base: currentBaseHex,
            rule: currentHarmony,
            palette: [...currentPalette]
        };
        savedPalettes.unshift(newEntry);
        if (savedPalettes.length > 15) savedPalettes.pop();
        localStorage.setItem('auratint_saved_palettes', JSON.stringify(savedPalettes));
        renderSavedPalettes();
        savePaletteBtn.textContent = 'Saved!';
        setTimeout(() => { savePaletteBtn.textContent = 'Save to Collection'; }, 1500);
    });

    copyCssBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(cssOutputBox.value).then(() => {
            copyCssBtn.textContent = 'Copied CSS to Clipboard!';
            setTimeout(() => { copyCssBtn.textContent = 'Copy CSS Variables'; }, 1500);
        });
    });

    // Initial Load
    renderPalette();
    renderSavedPalettes();
});
