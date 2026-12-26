document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const gridTypeSelect = document.getElementById('grid-type');
    const gridRingsInput = document.getElementById('grid-rings');
    const valRings = document.getElementById('val-rings');
    const symmetryInput = document.getElementById('symmetry-axis');
    const valSymmetry = document.getElementById('val-symmetry');
    const showGridCheckbox = document.getElementById('show-grid');

    const strokeWidthInput = document.getElementById('stroke-width');
    const valStroke = document.getElementById('val-stroke');
    const strokeLinecapSelect = document.getElementById('stroke-linecap');
    const nodeSizeInput = document.getElementById('node-size');
    const valNode = document.getElementById('val-node');
    const fillOpacityInput = document.getElementById('fill-opacity');
    const valOpacity = document.getElementById('val-opacity');

    const monogramTextInput = document.getElementById('monogram-text');
    const fontSizeInput = document.getElementById('font-size');
    const valFontsize = document.getElementById('val-fontsize');

    const paletteBtns = document.querySelectorAll('.palette-btn');
    const presetBtns = document.querySelectorAll('.preset');
    const btnReset = document.getElementById('btn-reset');
    const btnExport = document.getElementById('btn-export');

    const gridLayer = document.getElementById('grid-layer');
    const geometryLayer = document.getElementById('geometry-layer');
    const nodesLayer = document.getElementById('nodes-layer');
    const monogramLayer = document.getElementById('monogram-layer');
    const canvasBg = document.getElementById('canvas-bg');

    const statNodes = document.getElementById('stat-nodes');
    const statSymmetry = document.getElementById('stat-symmetry');
    const statSize = document.getElementById('stat-size');

    const exportModal = document.getElementById('export-modal');
    const closeModal = document.getElementById('close-modal');
    const exportTextarea = document.getElementById('export-textarea');
    const btnCopy = document.getElementById('btn-copy');
    const copyNotification = document.getElementById('copy-notification');

    // State
    let state = {
        gridType: 'polar',
        gridRings: 6,
        symmetry: 6,
        showGrid: true,
        strokeWidth: 3,
        strokeLinecap: 'round',
        nodeSize: 6,
        fillOpacity: 15,
        text: 'AG',
        fontSize: 72,
        strokeColor: '#f3f4f6',
        fillColor: '#3b82f6',
        bgColor: '#0f172a',
        userPaths: [] // Array of point arrays for custom drawn paths
    };

    let isDrawing = false;
    let currentPath = [];

    // Initialize
    function init() {
        setupEventListeners();
        render();
    }

    function setupEventListeners() {
        gridTypeSelect.addEventListener('change', (e) => {
            state.gridType = e.target.value;
            render();
        });

        gridRingsInput.addEventListener('input', (e) => {
            state.gridRings = parseInt(e.target.value);
            valRings.textContent = state.gridRings;
            render();
        });

        symmetryInput.addEventListener('input', (e) => {
            state.symmetry = parseInt(e.target.value);
            valSymmetry.textContent = state.symmetry;
            statSymmetry.textContent = state.symmetry + 'x';
            render();
        });

        showGridCheckbox.addEventListener('change', (e) => {
            state.showGrid = e.target.checked;
            render();
        });

        strokeWidthInput.addEventListener('input', (e) => {
            state.strokeWidth = parseInt(e.target.value);
            valStroke.textContent = state.strokeWidth;
            render();
        });

        strokeLinecapSelect.addEventListener('change', (e) => {
            state.strokeLinecap = e.target.value;
            render();
        });

        nodeSizeInput.addEventListener('input', (e) => {
            state.nodeSize = parseInt(e.target.value);
            valNode.textContent = state.nodeSize;
            render();
        });

        fillOpacityInput.addEventListener('input', (e) => {
            state.fillOpacity = parseInt(e.target.value);
            valOpacity.textContent = state.fillOpacity;
            render();
        });

        monogramTextInput.addEventListener('input', (e) => {
            state.text = e.target.value.toUpperCase();
            monogramLayer.textContent = state.text;
            render();
        });

        fontSizeInput.addEventListener('input', (e) => {
            state.fontSize = parseInt(e.target.value);
            valFontsize.textContent = state.fontSize;
            monogramLayer.setAttribute('font-size', state.fontSize);
            render();
        });

        paletteBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                paletteBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.strokeColor = btn.dataset.stroke;
                state.fillColor = btn.dataset.fill;
                state.bgColor = btn.dataset.bg;
                canvasBg.style.backgroundColor = state.bgColor;
                render();
            });
        });

        presetBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const preset = btn.dataset.preset;
                applyPreset(preset);
            });
        });

        btnReset.addEventListener('click', () => {
            state.userPaths = [];
            render();
        });

        btnExport.addEventListener('click', () => {
            const svgElement = document.getElementById('emblem-canvas');
            const svgString = new XMLSerializer().serializeToString(svgElement);
            exportTextarea.value = svgString;
            exportModal.classList.remove('hidden');
            updateStatSize(svgString.length);
        });

        closeModal.addEventListener('click', () => {
            exportModal.classList.add('hidden');
            copyNotification.classList.add('hidden');
        });

        btnCopy.addEventListener('click', () => {
            exportTextarea.select();
            navigator.clipboard.writeText(exportTextarea.value).then(() => {
                copyNotification.classList.remove('hidden');
                setTimeout(() => copyNotification.classList.add('hidden'), 2500);
            });
        });

        // Canvas Interactive Drawing
        const canvas = document.getElementById('emblem-canvas');
        canvas.addEventListener('pointerdown', startDrawing);
        canvas.addEventListener('pointermove', draw);
        canvas.addEventListener('pointerup', stopDrawing);
        canvas.addEventListener('pointerleave', stopDrawing);
    }

    function getMousePos(e) {
        const canvas = document.getElementById('emblem-canvas');
        const rect = canvas.getBoundingClientRect();
        const scale = 600 / rect.width;
        return {
            x: (e.clientX - rect.left) * scale,
            y: (e.clientY - rect.top) * scale
        };
    }

    function startDrawing(e) {
        isDrawing = true;
        const pos = getMousePos(e);
        currentPath = [pos];
    }

    function draw(e) {
        if (!isDrawing) return;
        const pos = getMousePos(e);
        currentPath.push(pos);
        renderLivePath();
    }

    function stopDrawing() {
        if (!isDrawing) return;
        isDrawing = false;
        if (currentPath.length > 1) {
            state.userPaths.push([...currentPath]);
        }
        currentPath = [];
        render();
    }

    function renderLivePath() {
        if (currentPath.length < 2) return;
        // Quick preview without full re-render
    }

    function applyPreset(preset) {
        state.userPaths = [];
        const cx = 300, cy = 300;
        if (preset === 'sigil') {
            state.gridType = 'polar';
            state.gridRings = 6;
            state.symmetry = 6;
            state.text = '✦';
            // Generate geometric default path
            let path = [];
            for (let i = 0; i <= 6; i++) {
                let angle = (i * Math.PI * 2) / 6;
                let r = i % 2 === 0 ? 200 : 100;
                path.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
            }
            state.userPaths.push(path);
        } else if (preset === 'runic') {
            state.gridType = 'isometric';
            state.gridRings = 5;
            state.symmetry = 4;
            state.text = 'Ω';
            state.userPaths.push([
                {x: 300, y: 120}, {x: 350, y: 300}, {x: 300, y: 480}, {x: 250, y: 300}, {x: 300, y: 120}
            ]);
        } else if (preset === 'compass') {
            state.gridType = 'polar';
            state.gridRings = 8;
            state.symmetry = 8;
            state.text = 'N';
            state.userPaths.push([
                {x: 300, y: 100}, {x: 320, y: 300}, {x: 300, y: 500}, {x: 280, y: 300}, {x: 300, y: 100}
            ]);
        }
        gridRingsInput.value = state.gridRings;
        valRings.textContent = state.gridRings;
symmetryInput.value = state.symmetry;
        valSymmetry.textContent = state.symmetry;
        statSymmetry.textContent = state.symmetry + 'x';
        monogramTextInput.value = state.text;
        monogramLayer.textContent = state.text;
        gridTypeSelect.value = state.gridType;
        render();
    }

    function render() {
        renderGrid();
        renderGeometry();
    }

    function renderGrid() {
        gridLayer.innerHTML = '';
        if (!state.showGrid) return;

        const cx = 300, cy = 300;
        let svgContent = '';

        if (state.gridType === 'polar') {
            for (let i = 1; i <= state.gridRings; i++) {
                let r = (i / state.gridRings) * 250;
                svgContent += `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="#334155" stroke-width="1" fill="none" stroke-dasharray="4 4"/>`;
            }
            for (let i = 0; i < state.symmetry; i++) {
                let angle = (i * Math.PI * 2) / state.symmetry;
                let x2 = cx + Math.cos(angle) * 260;
                let y2 = cy + Math.sin(angle) * 260;
                svgContent += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#334155" stroke-width="1"/>`;
            }
        } else if (state.gridType === 'isometric' || state.gridType === 'hexagonal' || state.gridType === 'cartesian') {
            const step = 250 / state.gridRings;
            for (let x = cx - 250; x <= cx + 250; x += step) {
                svgContent += `<line x1="${x}" y1="${cy - 250}" x2="${x}" y2="${cy + 250}" stroke="#334155" stroke-width="0.75" stroke-dasharray="2 2"/>`;
            }
            for (let y = cy - 250; y <= cy + 250; y += step) {
                svgContent += `<line x1="${cx - 250}" y1="${y}" x2="${cx + 250}" y2="${y}" stroke="#334155" stroke-width="0.75" stroke-dasharray="2 2"/>`;
            }
            svgContent += `<circle cx="${cx}" cy="${cy}" r="250" stroke="#334155" stroke-width="1" fill="none"/>`;
        }

        gridLayer.innerHTML = svgContent;
    }

    function renderGeometry() {
        geometryLayer.innerHTML = '';
        nodesLayer.innerHTML = '';

        let allPathsSvg = '';
        let allNodesSvg = '';
        let totalNodesCount = 0;

        // If no user paths exist yet, generate a default harmonic baseline loop
        let pathsToRender = state.userPaths.length > 0 ? state.userPaths : [
            [{x: 300, y: 150}, {x: 420, y: 380}, {x: 180, y: 380}, {x: 300, y: 150}]
        ];

        pathsToRender.forEach(path => {
            if (path.length < 2) return;

            // Build path string for base and symmetrical clones
            let basePointsStr = path.map(p => `${p.x},${p.y}`).join(' L ');
            let dMain = `M ${basePointsStr}`;

            let symmetryGroupSvg = '';
            let fillGroupSvg = '';

            for (let i = 0; i < state.symmetry; i++) {
                let angle = (i * 360) / state.symmetry;
                let transform = state.symmetry > 1 ? `transform="rotate(${angle} 300 300)"` : '';

                fillGroupSvg += `<path d="${dMain} Z" fill="${state.fillColor}" fill-opacity="${state.fillOpacity / 100}" ${transform}/>`;
                symmetryGroupSvg += `<path d="${dMain}" stroke="${state.strokeColor}" stroke-width="${state.strokeWidth}" stroke-linecap="${state.strokeLinecap}" stroke-linejoin="round" fill="none" filter="url(#glow)" ${transform}/>`;

                // Render nodes
                if (state.nodeSize > 0) {
                    path.forEach(pt => {
                        totalNodesCount++;
                        // Calculate rotated position for nodes
                        let rad = (angle * Math.PI) / 180;
                        let rx = 300 + (pt.x - 300) * Math.cos(rad) - (pt.y - 300) * Math.sin(rad);
                        let ry = 300 + (pt.x - 300) * Math.sin(rad) + (pt.y - 300) * Math.cos(rad);
                        allNodesSvg += `<circle cx="${rx}" cy="${ry}" r="${state.nodeSize / 2}" fill="${state.strokeColor}"/>`;
                    });
                }
            }

            allPathsSvg += fillGroupSvg + symmetryGroupSvg;
        });

        geometryLayer.innerHTML = allPathsSvg;
        nodesLayer.innerHTML = allNodesSvg;

        // Total nodes factoring in symmetry
        let calculatedNodes = (state.userPaths.length > 0 ? state.userPaths.reduce((acc, p) => acc + p.length, 0) : 3) * state.symmetry;
        statNodes.textContent = calculatedNodes;
        updateStatSize(geometryLayer.innerHTML.length + nodesLayer.innerHTML.length);
    }

    function updateStatSize(length) {
        let kb = (length / 1024).toFixed(1);
        statSize.textContent = `~${kb} KB`;
    }

    // Run on start
    init();
});
