document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const minVwInput = document.getElementById('min-vw');
    const maxVwInput = document.getElementById('max-vw');
    const baseFontInput = document.getElementById('base-font');
    const scaleRatioSelect = document.getElementById('scale-ratio');
    const growthFactorInput = document.getElementById('growth-factor');
    const growthValSpan = document.getElementById('growth-val');
    const bodyLineHeightInput = document.getElementById('body-line-height');
    const headingLineHeightInput = document.getElementById('heading-line-height');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    const previewFontFamilySelect = document.getElementById('preview-font-family');
    const btnTheme = document.getElementById('btn-theme');
    const previewCanvas = document.getElementById('typography-preview-card');
    
    const cssCodeDisplay = document.getElementById('css-code-display');
    const btnCopyCode = document.getElementById('btn-copy-code');
    const btnReset = document.getElementById('btn-reset');
    const btnExport = document.getElementById('btn-export');
    const breakdownTableBody = document.getElementById('breakdown-table-body');
    const toast = document.getElementById('toast');

    // Typography Tier definitions
    const tiers = [
        { name: 'Caption / Small', tag: 'type-small', selector: '.type-small', power: -1 },
        { name: 'Body Regular', tag: 'type-body', selector: '.type-body', power: 0 },
        { name: 'Heading 3', tag: 'type-h3', selector: '.type-h3', power: 1 },
        { name: 'Heading 2', tag: 'type-h2', selector: '.type-h2', power: 2 },
        { name: 'Heading 1', tag: 'type-h1', selector: '.type-h1', power: 3 },
        { name: 'Display Hero', tag: 'type-display', selector: '.type-display', power: 4 }
    ];

    // Tab Switching Logic
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`tab-${targetTab}`).classList.add('active');
        });
    });

    // Preview Font Family & Theme Toggle
    previewFontFamilySelect.addEventListener('change', () => {
        previewCanvas.style.fontFamily = previewFontFamilySelect.value;
    });

    btnTheme.addEventListener('click', () => {
        previewCanvas.classList.toggle('light-preview');
        btnTheme.textContent = previewCanvas.classList.contains('light-preview') ? 'Toggle Dark Preview' : 'Toggle Light Preview';
    });

    growthFactorInput.addEventListener('input', () => {
        growthValSpan.textContent = parseFloat(growthFactorInput.value).toFixed(2);
        calculateTypography();
    });

    // Input Listeners for real-time recalculation
    [minVwInput, maxVwInput, baseFontInput, scaleRatioSelect, bodyLineHeightInput, headingLineHeightInput].forEach(element => {
        element.addEventListener('input', calculateTypography);
    });

    function calculateClamp(minPx, maxPx, minVwPx, maxVwPx) {
        const minRem = minPx / 16;
        const maxRem = maxPx / 16;
        
        if (minPx === maxPx) {
            return `${minRem.toFixed(3)}rem`;
        }

        const vwRatio = (maxRem - minRem) / ((maxVwPx - minVwPx) / 16);
        const vwCalc = (vwRatio * 100).toFixed(4);
        const remConstant = (minRem - (vwRatio * (minVwPx / 16))).toFixed(4);
        
        const operator = remConstant >= 0 ? '+' : '-';
        const absRemConstant = Math.abs(remConstant).toFixed(4);

        return `clamp(${minRem.toFixed(3)}rem, ${vwCalc}vw ${operator} ${absRemConstant}rem, ${maxRem.toFixed(3)}rem)`;
    }

    function calculateTypography() {
        const minVw = parseFloat(minVwInput.value);
        const maxVw = parseFloat(maxVwInput.value);
        const baseFont = parseFloat(baseFontInput.value);
        const ratio = parseFloat(scaleRatioSelect.value);
        const growth = parseFloat(growthFactorInput.value);
        const bodyLH = parseFloat(bodyLineHeightInput.value);
        const headingLH = parseFloat(headingLineHeightInput.value);

        let cssVariables = `:root {
  /* Viewport Boundaries */
  --fluid-min-width: ${minVw}px;
  --fluid-max-width: ${maxVw}px;
  
  /* Line Heights */
  --line-height-body: ${bodyLH};
  --line-height-heading: ${headingLH};

  /* Fluid Typography Tiers */
`;

        let tableHtml = '';

        tiers.forEach((tier, index) => {
            // Calculate base min and max using modular scale with growth factor adjustment
            const adjustedRatio = Math.pow(ratio, growth);
            const minSizePx = baseFont * Math.pow(adjustedRatio, tier.power);
            // Max size scales slightly more across large viewports for dramatic effect
            const maxSizePx = minSizePx * Math.pow(ratio, 0.4 * tier.power + 0.5);

            const roundedMin = Math.round(minSizePx * 10) / 10;
            const roundedMax = Math.round(maxSizePx * 10) / 10;

            const clampFormula = calculateClamp(roundedMin, roundedMax, minVw, maxVw);

            // Apply to live preview elements
            const targetEl = previewCanvas.querySelector(tier.selector);
            if (targetEl) {
                targetEl.style.fontSize = clampFormula;
                targetEl.style.lineHeight = tier.power >= 1 ? headingLH : bodyLH;
            }

            // Add to CSS output string
            cssVariables += `  --font-${tier.tag}: ${clampFormula};
`;

            // Add to breakdown table
<div>
</div>
            tableHtml += `
                <tr>
                    <td><strong>Tier ${index + 1}</strong></td>
                    <td>${tier.name}</td>
                    <td>${roundedMin}px (${(roundedMin/16).toFixed(3)}rem)</td>
                    <td>${roundedMax}px (${(roundedMax/16).toFixed(3)}rem)</td>
                    <td><code>${clampFormula}</code></td>
                    <td><button class="btn btn-outline btn-sm btn-copy-tier" data-clamp="${clampFormula}">Copy</button></td>
                </tr>
            `;
        });

        cssVariables += `}

/* Utility Typography Classes */
`;

        tiers.forEach(tier => {
            const lh = tier.power >= 1 ? 'var(--line-height-heading)' : 'var(--line-height-body)';
            cssVariables += `.${tier.tag} {
  font-size: var(--font-${tier.tag});
  line-height: ${lh};
}
`;
        });

        cssCodeDisplay.textContent = cssVariables;
        breakdownTableBody.innerHTML = tableHtml;

        // Bind individual copy buttons in the table
        document.querySelectorAll('.btn-copy-tier').forEach(btn => {
            btn.addEventListener('click', () => {
                const formula = btn.getAttribute('data-clamp');
                navigator.clipboard.writeText(formula).then(() => {
                    showToast(`Copied: ${formula}`);
                }).catch(() => {
                    showToast('Failed to copy to clipboard.');
                });
            });
        });
    }

    // Copy Code Button
    btnCopyCode.addEventListener('click', () => {
        const codeText = cssCodeDisplay.textContent;
        navigator.clipboard.writeText(codeText).then(() => {
            showToast('Full CSS stylesheet copied to clipboard!');
        }).catch(() => {
            showToast('Failed to copy code.');
        });
    });

    // Reset Defaults Button
    btnReset.addEventListener('click', () => {
        minVwInput.value = 320;
        maxVwInput.value = 1440;
        baseFontInput.value = 16;
        scaleRatioSelect.value = 1.250;
        growthFactorInput.value = 1.2;
        growthValSpan.textContent = '1.20';
        bodyLineHeightInput.value = 1.5;
        headingLineHeightInput.value = 1.2;
        calculateTypography();
        showToast('Settings reset to defaults.');
    });

    // Export CSS File Button
    btnExport.addEventListener('click', () => {
        const cssContent = cssCodeDisplay.textContent;
        const blob = new Blob([cssContent], { type: 'text/css' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'auratype-fluid-typography.css';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('CSS file downloaded successfully!');
    });

    function showToast(message) {
        toast.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }

    // Initial calculation on load
    calculateTypography();
});
