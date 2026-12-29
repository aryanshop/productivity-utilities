document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const paperWidthInput = document.getElementById('paperWidth');
    const paperHeightInput = document.getElementById('paperHeight');
    const paperThicknessInput = document.getElementById('paperThickness');
    const paperWeightSelect = document.getElementById('paperWeight');
    const patternTypeSelect = document.getElementById('patternType');
    const gridDensityInput = document.getElementById('gridDensity');
    const gridDensityVal = document.getElementById('gridDensityVal');
    const twistRotationInput = document.getElementById('twistRotation');
    const twistRotationVal = document.getElementById('twistRotationVal');
    const btnCalculate = document.getElementById('btnCalculate');
    const btnExportSvg = document.getElementById('btnExportSvg');
    const creaseSvg = document.getElementById('creaseSvg');

    const metricLength = document.getElementById('metricLength');
    const metricTime = document.getElementById('metricTime');
    const metricBuildup = document.getElementById('metricBuildup');
    const metricShrink = document.getElementById('metricShrink');
    const notesList = document.getElementById('notesList');

    // Event Listeners for Range feedback
    gridDensityInput.addEventListener('input', () => {
        gridDensityVal.textContent = `${gridDensityInput.value} Divisions`;
    });

    twistRotationInput.addEventListener('input', () => {
        twistRotationVal.textContent = `${twistRotationInput.value}°`;
    });

    // Main Calculation & Rendering Trigger
    btnCalculate.addEventListener('click', generateCreasePattern);
    paperWidthInput.addEventListener('change', generateCreasePattern);
    paperHeightInput.addEventListener('change', generateCreasePattern);
    paperThicknessInput.addEventListener('change', generateCreasePattern);
    patternTypeSelect.addEventListener('change', generateCreasePattern);
    gridDensityInput.addEventListener('change', generateCreasePattern);
    twistRotationInput.addEventListener('change', generateCreasePattern);

    // Export SVG functionality
    btnExportSvg.addEventListener('click', () => {
        const svgData = new XMLSerializer().serializeToString(creaseSvg);
        const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `aurafold-${patternTypeSelect.value}-pattern.svg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    function generateCreasePattern() {
        const width = parseFloat(paperWidthInput.value) || 200;
        const height = parseFloat(paperHeightInput.value) || 200;
        const thickness = parseFloat(paperThicknessInput.value) || 0.1;
        const pattern = patternTypeSelect.value;
        const n = parseInt(gridDensityInput.value) || 6;
        const angle = parseFloat(twistRotationInput.value) || 45;

        // Clear SVG
        creaseSvg.innerHTML = '';
        creaseSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);

        // Background rect (Paper Outline)
        const borderRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        borderRect.setAttribute('x', '0');
        borderRect.setAttribute('y', '0');
        borderRect.setAttribute('width', width);
        borderRect.setAttribute('height', height);
        borderRect.setAttribute('fill', '#1e293b');
        borderRect.setAttribute('stroke', '#f8fafc');
        borderRect.setAttribute('stroke-width', '1.5');
        creaseSvg.appendChild(borderRect);

        let totalCreaseLen = 0; // in mm
        let segments = [];

        // Helper to add line segment
        function addLine(x1, y1, x2, y2, type) {
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', x1);
            line.setAttribute('y1', y1);
            line.setAttribute('x2', x2);
            line.setAttribute('y2', y2);
            line.setAttribute('stroke-width', '0.8');
            
            if (type === 'mountain') {
                line.setAttribute('stroke', '#ef4444');
                line.setAttribute('stroke-dasharray', '4,2');
            } else if (type === 'valley') {
                line.setAttribute('stroke', '#3b82f6');
                line.setAttribute('stroke-dasharray', '1,2');
            } else {
                line.setAttribute('stroke', '#94a3b8');
            }
            creaseSvg.appendChild(line);

            const len = Math.hypot(x2 - x1, y2 - y1);
            totalCreaseLen += len;
        }

        // Generate patterns based on selection
        if (pattern === 'miura') {
            const rows = n;
            const cols = n;
            const dx = width / cols;
            const dy = height / rows;

            for (let r = 0; r <= rows; r++) {
                addLine(0, r * dy, width, r * dy, r % 2 === 0 ? 'mountain' : 'valley');
            }

            for (let r = 0; r < rows; r++) {
                const shift = (r % 2 === 0) ? 0 : dx;
                for (let c = 0; c <= cols * 2; c++) {
                    const x = c * (dx / 2) + shift;
                    const y1 = r * dy;
                    const y2 = (r + 1) * dy;
                    if (x >= 0 && x <= width) {
                        addLine(x, y1, x - (dx / 2), y2, (c + r) % 2 === 0 ? 'mountain' : 'valley');
                        addLine(x, y1, x + (dx / 2), y2, (c + r) % 2 !== 0 ? 'mountain' : 'valley');
                    }
                }
            }
        } else if (pattern === 'squareTwist') {
            const stepX = width / n;
            const stepY = height / n;

            // Base grid
            for (let i = 0; i <= n; i++) {
                addLine(i * stepX, 0, i * stepX, height, i % 2 === 0 ? 'mountain' : 'valley');
                addLine(0, i * stepY, width, i * stepY, i % 2 === 0 ? 'valley' : 'mountain');
            }

            // Twist diagonals
            const rad = (angle * Math.PI) / 180;
            for (let i = 0; i < n; i++) {
                for (let j = 0; j < n; j++) {
                    const cx = (i + 0.5) * stepX;
                    const cy = (j + 0.5) * stepY;
                    const r = Math.min(stepX, stepY) * 0.35;
                    
                    const x1 = cx + r * Math.cos(rad);
                    const y1 = cy + r * Math.sin(rad);
                    const x2 = cx + r * Math.cos(rad + Math.PI / 2);
                    const y2 = cy + r * Math.sin(rad + Math.PI / 2);

                    addLine(cx, cy, x1, y1, 'mountain');
                    addLine(cx, cy, x2, y2, 'valley');
                }
            }
        } else if (pattern === 'waterbomb') {
            const step = width / n;
            for (let i = 0; i <= n; i++) {
                addLine(i * step, 0, i * step, height, i % 2 === 0 ? 'mountain' : 'valley');
                addLine(0, i * step, width, i * step, i % 2 === 0 ? 'valley' : 'mountain');
            }
            // Diagonal crosses
            for (let i = 0; i < n; i++) {
                for (let j = 0; j < n; j++) {
                    const x0 = i * step, y0 = j * step;
                    const x1 = (i + 1) * step, y1 = (j + 1) * step;
                    addLine(x0, y0, x1, y1, 'mountain');
                    addLine(x0, y1, x1, y0, 'valley');
                }
            }
        } else if (pattern === 'triangleCorrugation') {
            const rows = n * 1.5;
            const stepY = height / rows;
            const stepX = width / n;

            for (let r = 0; r <= rows; r++) {
                const y = r * stepY;
                addLine(0, y, width, y, r % 2 === 0 ? 'mountain' : 'valley');
                for (let c = 0; c < n; c++) {
                    const xCenter = (c + 0.5) * stepX;
                    addLine(c * stepX, y, xCenter, y + (stepY * 0.5), 'mountain');
                    addLine(xCenter, y + (stepY * 0.5), (c + 1) * stepX, y, 'valley');
                }
            }
        }

        // Calculations & Metrics
        const totalLenMeters = (totalCreaseLen / 1000).toFixed(2);
        const foldCount = Math.round(totalCreaseLen / (width / n));
        const estMinutes = Math.max(1, Math.round((foldCount * 14) / 60));
        const maxLayers = Math.min(16, Math.floor(n * 1.5));
        const maxBuildupMm = (maxLayers * thickness).toFixed(2);
        const shrinkageEst = Math.min(65, Math.round(n * 3.5));

        metricLength.textContent = `${totalLenMeters} m`;
        metricLengthSub.textContent = `${foldCount} crease segments`;
        metricTime.textContent = `${estMinutes} mins`;
        metricTimeSub.textContent = `Est. folding duration`;
        metricBuildup.textContent = `${maxBuildupMm} mm`;
        metricBuildupSub.textContent = `Max stack (${maxLayers} layers)`;
        metricShrink.textContent = `${shrinkageEst}%`;
        metricShrinkSub.textContent = `Geometric footprint reduction`;

        // Update notes
        notesList.innerHTML = `
            <li>Pattern: <strong>${patternTypeSelect.options[patternTypeSelect.selectedIndex].text}</strong> generated for ${width}x${height}mm sheet.</li>
            <li>Paper thickness factor: ${thickness}mm with max node stack of ${maxBuildupMm}mm.</li>
            <li>Total crease length is ${totalLenMeters} meters across ${foldCount} calculated folds.</li>
        `;
    }

    // Initial render
    generateCreasePattern();
});
