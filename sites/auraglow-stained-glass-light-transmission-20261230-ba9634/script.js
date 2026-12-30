document.addEventListener('DOMContentLoaded', () => {
    // State Management
    const state = {
        width: 16,
        height: 24,
        cameWidth: 0.187,
        glassThickness: 0.118,
        lightSource: 'sun-noon',
        luxIntensity: 25000,
        gridCols: 4,
        gridRows: 6,
        zoom: 1,
        viewMode: 'transmission',
        activePaletteId: 'glass-1',
        glassPalette: [
            { id: 'glass-1', name: 'Cobalt Cathedral', type: 'cathedral', color: '#1e3a8a', transmission: 65, uv: 85 },
            { id: 'glass-2', name: 'Amber Opalescent', type: 'opalescent', color: '#d97706', transmission: 40, uv: 92 },
            { id: 'glass-3', name: 'Emerald Streaky', type: 'streaky', color: '#047857', transmission: 50, uv: 88 },
            { id: 'glass-4', name: 'Amethyst Iridescent', type: 'iridescent', color: '#7c3aed', transmission: 55, uv: 90 },
            { id: 'glass-5', name: 'Ruby Cathedral', type: 'cathedral', color: '#b91c1c', transmission: 45, uv: 80 }
        ],
        // Grid mapping cell index to glass id
        cells: {}
    };

    // Initialize default cells
    function initCells() {
        const total = state.gridCols * state.gridRows;
        for (let i = 0; i < total; i++) {
            if (!state.cells[i]) {
                const paletteIdx = i % state.glassPalette.length;
                state.cells[i] = state.glassPalette[paletteIdx].id;
            }
        }
    }
    initCells();

    // DOM Elements
    const elWidth = document.getElementById('panel-width');
    const elHeight = document.getElementById('panel-height');
    const elCameType = document.getElementById('came-type');
    const elGlassThickness = document.getElementById('glass-thickness');
    const elLightSource = document.getElementById('light-source');
    const elLuxIntensity = document.getElementById('lux-intensity');
    const elLuxVal = document.getElementById('lux-val');
    const paletteListEl = document.getElementById('glass-palette-list');
    const gridDimsLabel = document.getElementById('grid-dims-label');
    const previewContainer = document.getElementById('stained-glass-preview');
    
    // Metrics Elements
    const metricArea = document.getElementById('metric-area');
    const metricAreaMetric = document.getElementById('metric-area-metric');
    const metricWeight = document.getElementById('metric-weight');
    const metricWeightMetric = document.getElementById('metric-weight-metric');
    const metricWaste = document.getElementById('metric-waste');
    const metricTransmission = document.getElementById('metric-transmission');
    const metricLuxOutput = document.getElementById('metric-lux-output');
    const metricCameLength = document.getElementById('metric-came-length');
    const metricSolderWeight = document.getElementById('metric-solder-weight');
    const usageBreakdown = document.getElementById('usage-breakdown');

    // Modal Elements
    const glassModal = document.getElementById('glass-modal');
    const glassForm = document.getElementById('glass-form');
    const editGlassId = document.getElementById('edit-glass-id');
    const glassName = document.getElementById('glass-name');
    const glassType = document.getElementById('glass-type');
    const glassColor = document.getElementById('glass-color');
    const glassTransmission = document.getElementById('glass-transmission');
    const transVal = document.getElementById('trans-val');
    const glassUv = document.getElementById('glass-uv');
    const uvVal = document.getElementById('uv-val');

    const exportModal = document.getElementById('export-modal');
    const exportJsonOutput = document.getElementById('export-json-output');

    // Event Listeners for Controls
    elWidth.addEventListener('input', (e) => { state.width = parseFloat(e.target.value) || 1; updateCalculations(); });
    elHeight.addEventListener('input', (e) => { state.height = parseFloat(e.target.value) || 1; updateCalculations(); });
    elCameType.addEventListener('change', (e) => { state.cameWidth = parseFloat(e.target.value); updateCalculations(); });
    elGlassThickness.addEventListener('change', (e) => { state.glassThickness = parseFloat(e.target.value); updateCalculations(); });
    elLightSource.addEventListener('change', (e) => { state.lightSource = e.target.value; updateCalculations(); });
    
    elLuxIntensity.addEventListener('input', (e) => {
        state.luxIntensity = parseInt(e.target.value);
        elLuxVal.textContent = `${state.luxIntensity.toLocaleString()} Lux`;
        updateCalculations();
    });

    glassTransmission.addEventListener('input', (e) => { transVal.textContent = `${e.target.value}%`; });
    glassUv.addEventListener('input', (e) => { uvVal.textContent = `${e.target.value}%`; });

    // Grid Buttons
    document.getElementById('btn-grid-sub').addEventListener('click', () => {
        if (state.gridCols > 2 && state.gridRows > 2) {
            state.gridCols--;
            state.gridRows--;
            gridDimsLabel.textContent = `${state.gridCols} × ${state.gridRows} Grid`;
            initCells();
            updateCalculations();
        }
    });

    document.getElementById('btn-grid-add').addEventListener('click', () => {
        if (state.gridCols < 10 && state.gridRows < 15) {
            state.gridCols++;
            state.gridRows++;
            gridDimsLabel.textContent = `${state.gridCols} × ${state.gridRows} Grid`;
            initCells();
            updateCalculations();
        }
    });

    // Zoom controls
    let zoomLevel = 1;
    document.getElementById('zoom-in').addEventListener('click', () => {
        if (zoomLevel < 1.6) {
            zoomLevel += 0.15;
            document.getElementById('zoom-label').textContent = `${Math.round(zoomLevel * 100)}%`;
            previewContainer.style.transform = `scale(${zoomLevel})`;
        }
    });
    document.getElementById('zoom-out').addEventListener('click', () => {
        if (zoomLevel > 0.6) {
            zoomLevel -= 0.15;
            document.getElementById('zoom-label').textContent = `${Math.round(zoomLevel * 100)}%`;
            previewContainer.style.transform = `scale(${zoomLevel})`;
        }
    });

    // View mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            state.viewMode = e.target.dataset.mode;
            renderStainedGlassSVG();
        });
    });

    // Add glass button
    document.getElementById('btn-add-glass').addEventListener('click', () => {
        editGlassId.value = '';
        glassName.value = `Custom Glass ${state.glassPalette.length + 1}`;
        glassType.value = 'cathedral';
        glassColor.value = '#0284c7';
        glassTransmission.value = 70;
        transVal.textContent = '70%';
        glassUv.value = 80;
        uvVal.textContent = '80%';
        glassModal.classList.remove('hidden');
    });

    document.getElementById('btn-cancel-modal').addEventListener('click', () => {
        glassModal.classList.add('hidden');
    });

    // Glass Form Submit
    glassForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = editGlassId.value;
        const newGlass = {
            id: id || `glass-${Date.now()}`,
            name: glassName.value,
            type: glassType.value,
            color: glassColor.value,
            transmission: parseInt(glassTransmission.value),
            uv: parseInt(glassUv.value)
        };

        if (id) {
            const index = state.glassPalette.findIndex(g => g.id === id);
            if (index !== -1) state.glassPalette[index] = newGlass;
        } else {
            state.glassPalette.push(newGlass);
        }

        glassModal.classList.add('hidden');
        renderPalette();
        updateCalculations();
    });

    // Export and Reset
    document.getElementById('btn-reset').addEventListener('click', () => {
        if (confirm('Reset all panel dimensions and color assignments?')) {
            state.width = 16;
            state.height = 24;
            elWidth.value = 16;
            elHeight.value = 24;
            state.gridCols = 4;
            state.gridRows = 6;
            gridDimsLabel.textContent = '4 × 6 Grid';
            initCells();
            updateCalculations();
        }
    });

    document.getElementById('btn-export').addEventListener('click', () => {
        exportJsonOutput.value = JSON.stringify(state, null, 2);
        exportModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-export').addEventListener('click', () => {
        exportModal.classList.add('hidden');
    });

    document.getElementById('btn-copy-json').addEventListener('click', () => {
        exportJsonOutput.select();
        navigator.clipboard.writeText(exportJsonOutput.value);
        alert('Project blueprint JSON copied to clipboard!');
    });

    // Render Palette Inventory
    function renderPalette() {
        paletteListEl.innerHTML = '';
        state.glassPalette.forEach(glass => {
            const item = document.createElement('div');
            item.className = `palette-item ${state.activePaletteId === glass.id ? 'active' : ''}`;
            item.innerHTML = `
                <div class="palette-info">
                    <div class="color-swatch" style="background-color: ${glass.color};"></div>
                    <div class="palette-details">
                        <h4>${glass.name}</h4>
                        <span>${glass.type} • ${glass.transmission}% light</span>
                    </div>
                </div>
                <div class="palette-actions">
                    <button class="icon-btn edit-glass" title="Edit">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    ${state.glassPalette.length > 2 ? `<button class="icon-btn delete-glass" title="Delete"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>` : ''}
                </div>
            `;

            item.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    state.activePaletteId = glass.id;
                    renderPalette();
                }
            });

            item.querySelector('.edit-glass').addEventListener('click', (e) => {
                e.stopPropagation();
                editGlassId.value = glass.id;
                glassName.value = glass.name;
                glassType.value = glass.type;
                glassColor.value = glass.color;
                glassTransmission.value = glass.transmission;
                transVal.textContent = `${glass.transmission}%`;
                glassUv.value = glass.uv;
                uvVal.textContent = `${glass.uv}%`;
                glassModal.classList.remove('hidden');
            });

            const delBtn = item.querySelector('.delete-glass');
            if (delBtn) {
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm(`Remove ${glass.name} from palette?`)) {
                        state.glassPalette = state.glassPalette.filter(g => g.id !== glass.id);
                        if (state.activePaletteId === glass.id) {
                            state.activePaletteId = state.glassPalette[0].id;
                        }
                        renderPalette();
                        updateCalculations();
                    }
                });
            }

            paletteListEl.appendChild(item);
        });
    }

    // Render Stained Glass SVG Preview
    function renderStainedGlassSVG() {
        const svgWidth = 360;
        const svgHeight = 520;
        const pad = 24;
        const innerW = svgWidth - (pad * 2);
        const innerH = svgHeight - (pad * 2);

        const cellW = innerW / state.gridCols;
        const cellH = innerH / state.gridRows;

        let svgContent = `<svg width="100%" height="100%" viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg">`;
        
        // Background glow filter simulation
        svgContent += `
            <defs>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="6" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
            </defs>
        `;

        // Outer frame
        svgContent += `<rect x="${pad - 6}" y="${pad - 6}" width="${innerW + 12}" height="${innerH + 12}" rx="4" fill="#1e293b" stroke="#475569" stroke-width="4" />`;

        let cellIndex = 0;
        for (let r = 0; r < state.gridRows; r++) {
            for (let c = 0; c < state.gridCols; c++) {
                const x = pad + (c * cellW);
                const y = pad + (r * cellH);
                const currentGlassId = state.cells[cellIndex] || state.glassPalette[0].id;
                const glass = state.glassPalette.find(g => g.id === currentGlassId) || state.glassPalette[0];

                let fillOpacity = 0.85;
                let fillColor = glass.color;

                if (state.viewMode === 'cutting') {
                    fillColor = '#cbd5e1';
                    fillOpacity = 0.3;
                } else if (state.viewMode === 'heatmap') {
                    const t = glass.transmission / 100;
                    fillColor = t > 0.6 ? '#10b981' : (t > 0.4 ? '#f59e0b' : '#f43f5e');
                    fillOpacity = 0.7;
                } else {
                    // Transmission view: adjust opacity by light transmission
                    fillOpacity = 0.4 + (glass.transmission / 200);
                }

                // Add organic mosaic path variation with subtle arcs
                const jitter = 3;
                const x1 = x + 3;
                const y1 = y + 3;
                const x2 = x + cellW - 3;
                const y2 = y + cellH - 3;

                svgContent += `
                    <path d="M ${x1} ${y1} Q ${(x1+x2)/2} ${y1-jitter}, ${x2} ${y1} Q ${x2+jitter} ${(y1+y2)/2}, ${x2} ${y2} Q ${(x1+x2)/2} ${y2+jitter}, ${x1} ${y2} Q ${x1-jitter} ${(y1+y2)/2}, ${x1} ${y1} Z"
                          fill="${fillColor}"
                          fill-opacity="${fillOpacity}"
                          stroke="#0f172a"
                          stroke-width="${state.cameWidth * 16}"
                          stroke-linejoin="round"
                          class="glass-piece"
                          data-index="${cellIndex}"
                          style="cursor: pointer; transition: fill 0.2s;"
                    />
                `;

                // Add piece number for cutting template mode
                if (state.viewMode === 'cutting') {
                    svgContent += `<text x="${x + cellW/2}" y="${y + cellH/2 + 4}" fill="#0f172a" font-size="11" font-weight="bold" text-anchor="middle">P-${cellIndex + 1}</text>`;
                }

                cellIndex++;
            }
        }

        // Light Source Beam Simulation overlay if transmission view
        if (state.viewMode === 'transmission') {
            const kelvinColor = state.lightSource === 'sun-golden' ? 'rgba(251, 191, 36, 0.12)' :
                                state.lightSource === 'overcast' ? 'rgba(148, 163, 184, 0.15)' :
                                state.lightSource === 'interior' ? 'rgba(249, 115, 22, 0.15)' : 'rgba(56, 189, 248, 0.15)';
            svgContent += `<rect x="${pad}" y="${pad}" width="${innerW}" height="${innerH}" fill="${kelvinColor}" pointer-events="none" />`;
        }

        svgContent += `</svg>`;
        previewContainer.innerHTML = svgContent;

        // Bind click events to glass cells
        previewContainer.querySelectorAll('.glass-piece').forEach(piece => {
            piece.addEventListener('click', (e) => {
                const idx = parseInt(e.target.dataset.index);
                state.cells[idx] = state.activePaletteId;
                updateCalculations();
            });
        });
    }

    // Calculations & Metrics Update
    function updateCalculations() {
        const totalAreaSqIn = state.width * state.height;
        const totalAreaSqCm = totalAreaSqIn * 6.4516;
        
        // Glass density approx 0.0095 lbs per sq inch for 1/8" thickness
        const weightFactor = state.glassThickness / 0.118;
        const totalWeightLbs = totalAreaSqIn * 0.0092 * weightFactor;
        const totalWeightKg = totalWeightLbs * 0.453592;

        // Scrap waste approx 18% for intricate cuts
        const wasteAreaSqIn = totalAreaSqIn * 0.18;

        // Average light transmission
        const totalCells = state.gridCols * state.gridRows;
        let transmissionSum = 0;
        const usageCounts = {};

        state.glassPalette.forEach(g => usageCounts[g.id] = { count: 0, glass: g });

        for (let i = 0; i < totalCells; i++) {
            const gId = state.cells[i] || state.glassPalette[0].id;
            if (usageCounts[gId]) {
                usageCounts[gId].count++;
                transmissionSum += usageCounts[gId].glass.transmission;
            } else {
                transmissionSum += 65;
            }
        }

        const avgTransmission = Math.round(transmissionSum / totalCells);
        const transmittedLux = Math.round(state.luxIntensity * (avgTransmission / 100));

        // Came length estimation (grid perimeter + internal channels)
        const avgPieceW = state.width / state.gridCols;
        const avgPieceH = state.height / state.gridRows;
        const internalGridCame = (state.gridCols - 1) * state.height + (state.gridRows - 1) * state.width;
        const perimeterCame = (state.width + state.height) * 2;
        const totalCameInches = internalGridCame + perimeterCame;
        const solderWeightLbs = (totalCameInches * state.cameWidth * 0.035);

        // Update DOM Metrics
        metricArea.textContent = `${totalAreaSqIn.toFixed(1)} sq in`;
        metricAreaMetric.textContent = `${Math.round(totalAreaSqCm).toLocaleString()} sq cm`;
        metricWeight.textContent = `${totalWeightLbs.toFixed(2)} lbs`;
        metricWeightMetric.textContent = `${totalWeightKg.toFixed(2)} kg`;
        metricWaste.textContent = `${wasteAreaSqIn.toFixed(1)} sq in`;
        metricTransmission.textContent = `${avgTransmission}%`;
        metricLuxOutput.textContent = `${transmittedLux.toLocaleString()} Lux Transmitted`;
        metricCameLength.textContent = `${totalCameInches.toFixed(1)} inches`;
        metricSolderWeight.textContent = `Est. ${solderWeightLbs.toFixed(2)} lbs 60/40 Solder`;

        // Render Usage Breakdown
        usageBreakdown.innerHTML = '';
        Object.values(usageCounts).forEach(item => {
            if (item.count > 0) {
                const pct = Math.round((item.count / totalCells) * 100);
                const row = document.createElement('div');
                row.className = 'usage-bar-row';
                row.innerHTML = `
                    <div class="usage-bar-info">
                        <span style="color: ${item.glass.color}; font-weight: 600;">${item.glass.name}</span>
                        <span>${item.count} pieces (${pct}%)</span>
                    </div>
                    <div class="usage-bar-track">
                        <div class="usage-bar-fill" style="width: ${pct}%; background-color: ${item.glass.color};"></div>
                    </div>
                `;
                usageBreakdown.appendChild(row);
            }
        });

        renderStainedGlassSVG();
    }

    // Initial setup
    renderPalette();
    updateCalculations();
});
