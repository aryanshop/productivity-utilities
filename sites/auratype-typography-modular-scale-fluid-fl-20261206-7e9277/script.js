document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const scaleRatioSelect = document.getElementById('scale-ratio');
    const baseFontInput = document.getElementById('base-font');
    const minWidthInput = document.getElementById('min-width');
    const maxWidthInput = document.getElementById('max-width');
    const lineHeightInput = document.getElementById('line-height');
    const headingLineHeightInput = document.getElementById('heading-line-height');
    const fontFamilySelect = document.getElementById('font-family-select');
    const stepToggles = document.querySelectorAll('.step-toggle');
    
    const scaleTbody = document.getElementById('scale-tbody');
    const scaleBadge = document.getElementById('scale-badge');
    const cssCodeBlock = document.getElementById('css-code-block');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    const viewportSlider = document.getElementById('viewport-slider');
    const viewportReadout = document.getElementById('viewport-readout');
    const sandboxCanvas = document.getElementById('sandbox-canvas');
    const btnResetText = document.getElementById('btn-reset-text');
    
    const btnExport = document.getElementById('btn-export');
    const btnPresets = document.getElementById('btn-presets');
    const btnCopyCode = document.getElementById('btn-copy-code');
    const toast = document.getElementById('toast');

    // Preset ratios
    const presets = [
        { name: 'Minor Third (1.200)', value: 1.200 },
        { name: 'Major Third (1.250)', value: 1.250 },
        { name: 'Perfect Fourth (1.333)', value: 1.333 },
        { name: 'Augmented Fourth (1.414)', value: 1.414 },
        { name: 'Golden Ratio (1.618)', value: 1.618 }
    ];
    let presetIndex = 1;

    // Step labels configuration
    const stepMeta = {
        '-2': { token: 'sm', name: 'Caption / Small' },
        '-1': { token: 'xs', name: 'Subtext' },
        '0': { token: 'body', name: 'Base Body' },
        '1': { token: 'h5', name: 'Heading 5' },
        '2': { token: 'h4', name: 'Heading 4' },
        '3': { token: 'h3', name: 'Heading 3' },
        '4': { token: 'h2', name: 'Heading 2' },
        '5': { token: 'h1', name: 'Heading 1' },
        '6': { token: 'display', name: 'Display Title' }
    };

    // State persistence & computation
    function getSettings() {
        const ratio = parseFloat(scaleRatioSelect.value);
        const base = parseFloat(baseFontInput.value);
        const minW = parseFloat(minWidthInput.value);
        const maxW = parseFloat(maxWidthInput.value);
        const lh = parseFloat(lineHeightInput.value);
        const hLh = parseFloat(headingLineHeightInput.value);
        const fontFamily = fontFamilySelect.value;
        
        const activeSteps = Array.from(stepToggles)
            .filter(chk => chk.checked)
            .map(chk => parseInt(chk.value))
            .sort((a, b) => a - b);

        return { ratio, base, minW, maxW, lh, hLh, fontFamily, activeSteps };
    }

    // Compute clamp function string
    function computeClamp(minRem, maxRem, minW, maxW) {
        const minPx = minRem * 16;
        const maxPx = maxRem * 16;
        
        if (Math.abs(minPx - maxPx) < 0.1) {
            return `${minRem.toFixed(3)}rem`;
        }

        const slope = (maxPx - minPx) / (maxW - minW);
        const interceptPx = minPx - slope * minW;
        
        const vwVal = (slope * 100).toFixed(4);
        const remVal = (interceptPx / 16).toFixed(4);
        
        return `clamp(${minRem.toFixed(3)}rem, ${remVal}rem + ${vwVal}vw, ${maxRem.toFixed(3)}rem)`;
    }

    // Main calculation engine
    function updateTypography() {
        const settings = getSettings();
        const { ratio, base, minW, maxW, activeSteps } = settings;

        // Update badge
        const selectedOptionText = scaleRatioSelect.options[scaleRatioSelect.selectedIndex].text;
        scaleBadge.textContent = selectedOptionText;

        // Compute scale table and CSS
        let tableHTML = '';
        let cssVariables = `:root {
  /* Viewport Boundaries */
  --min-viewport: ${minW}px;
  --max-viewport: ${maxW}px;
  --base-font-size: ${base}px;

  /* Fluid Typography Scale */
`;

        let utilityClasses = '
/* Typography Utility Classes */
';

        // We calculate font sizes for min and max viewport widths
        activeSteps.forEach(step => {
            // Base multiplier
            const multiplier = Math.pow(ratio, step);
            
            // For fluid typography, min size uses a slightly tighter scale or base ratio, max size uses full ratio.
            // Standard fluid scaling approach:
            const minSizeRem = (base * Math.pow(ratio * 0.95, step)) / 16;
            const maxSizeRem = (base * Math.pow(ratio, step)) / 16;
            
            const clampStr = computeClamp(minSizeRem, maxSizeRem, minW, maxW);
            const token = stepMeta[step] ? stepMeta[step].token : `step-${step}`;
            const stepDesc = stepMeta[step] ? stepMeta[step].name : `Step ${step}`;

            tableHTML += `
                <tr>
                    <td><strong>${step > 0 ? '+' + step : step}</strong></td>
                    <td><code>--font-${token}</code></td>
                    <td>${maxSizeRem.toFixed(3)}rem</td>
                    <td>${(maxSizeRem * 16).toFixed(1)}px</td>
                    <td>${(maxSizeRem * 16 * 1.25).toFixed(1)}px</td>
                    <td><span class="clamp-code">${clampStr}</span></td>
                    <td><button class="btn btn-secondary btn-sm btn-copy-token" data-token="var(--font-${token})">Copy Var</button></td>
                </tr>
            `;

            cssVariables += `  --font-${token}: ${clampStr}; /* ${stepDesc} */
`;
            utilityClasses += `.type-${token} {
  font-size: var(--font-${token});
  line-height: ${step >= 1 ? settings.hLh : settings.lh};
}

`;
        });

        scaleTbody.innerHTML = tableHTML;
        cssCodeBlock.textContent = cssVariables + utilityClasses;

        // Apply to sandbox canvas live
        applySandboxStyles(settings);
        
        // Attach copy token event listeners
        document.querySelectorAll('.btn-copy-token').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tokenVar = e.target.getAttribute('data-token');
                navigator.clipboard.writeText(tokenVar).then(() => {
                    showToast(`Copied ${tokenVar} to clipboard!`);
                });
            });
        });
    }

    // Apply live dynamic variables to the sandbox preview canvas
    function applySandboxStyles(settings) {
        sandboxCanvas.style.fontFamily = settings.fontFamily;
        
        const activeSteps = settings.activeSteps;
        const ratio = settings.ratio;
        const base = settings.base;
        const minW = settings.minW;
        const maxW = settings.maxW;
        const currentSimWidth = parseInt(viewportSlider.value);

        sandboxCanvas.style.width = `${currentSimWidth}px`;
        viewportReadout.textContent = `${currentSimWidth}px`;

        // Interpolate font sizes based on simulated viewport width slider
        const progress = Math.max(0, Math.min(1, (currentSimWidth - minW) / (maxW - minW)));

        activeSteps.forEach(step => {
            const token = stepMeta[step] ? stepMeta[step].token : null;
            if (!token) return;

            const minSizeRem = (base * Math.pow(ratio * 0.95, step)) / 16;
            const maxSizeRem = (base * Math.pow(ratio, step)) / 16;
            const interpolatedRem = minSizeRem + (maxSizeRem - minSizeRem) * progress;

            const block = sandboxCanvas.querySelector(`[data-token="${token}"]`);
            if (block) {
                const el = block.querySelector('h1, h2, h3, p');
                if (el) {
                    el.style.fontSize = `${interpolatedRem}rem`;
                    el.style.lineHeight = step >= 1 ? settings.hLh : settings.lh;
                }
            }
        });
    }

    // Tab Switching Logic
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // Presets rotation
    btnPresets.addEventListener('click', () => {
        presetIndex = (presetIndex + 1) % presets.length;
        const preset = presets[presetIndex];
        scaleRatioSelect.value = preset.value;
        updateTypography();
        showToast(`Loaded preset: ${preset.name}`);
    });

    // Copy CSS code block
    btnCopyCode.addEventListener('click', () => {
        const codeText = cssCodeBlock.textContent;
        navigator.clipboard.writeText(codeText).then(() => {
            showToast('Full CSS code copied to clipboard!');
        });
    });

    // Export button shortcut to code tab
    btnExport.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        document.querySelector('[data-tab="css-code"]').classList.add('active');
        document.getElementById('css-code').classList.add('active');
        showToast('Switched to CSS Code Export view.');
    });

    // Reset text sample
    btnResetText.addEventListener('click', () => {
        window.location.reload();
    });

    // Toast notification helper
    let toastTimeout;
    function showToast(message) {
        toast.textContent = message;
        toast.classList.remove('hidden');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.add('hidden');
        }, 2500);
    }

    // Event Listeners for inputs
    [scaleRatioSelect, baseFontInput, minWidthInput, maxWidthInput, lineHeightInput, headingLineHeightInput, fontFamilySelect].forEach(input => {
        input.addEventListener('input', updateTypography);
    });

    stepToggles.forEach(chk => {
        chk.addEventListener('change', updateTypography);
    });

    viewportSlider.addEventListener('input', () => {
        applySandboxStyles(getSettings());
    });

    // Initial render
    updateTypography();
});
