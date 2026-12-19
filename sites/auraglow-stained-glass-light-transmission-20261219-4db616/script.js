document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const projWidthInput = document.getElementById('projWidth');
    const projHeightInput = document.getElementById('projHeight');
    const wasteFactorInput = document.getElementById('wasteFactor');
    const paletteButtons = document.querySelectorAll('.palette-btn');
    const toolDrawBtn = document.getElementById('toolDraw');
    const toolSplitBtn = document.getElementById('toolSplit');
    const btnClear = document.getElementById('btnClear');
    const btnSaveProject = document.getElementById('btnSaveProject');
    const canvas = document.getElementById('glassCanvas');
    const ctx = canvas.getContext('2d');

    // Stat displays
    const statArea = document.getElementById('statArea');
    const statWeight = document.getElementById('statWeight');
    const statLight = document.getElementById('statLight');

    // Spec displays
    const specNetArea = document.getElementById('specNetArea');
    const specGrossArea = document.getElementById('specGrossArea');
    const specGlassWeight = document.getElementById('specGlassWeight');
    const specFoilLength = document.getElementById('specFoilLength');
    const rowCameFoil = document.getElementById('rowCameFoil');
    const specSolderWeight = document.getElementById('specSolderWeight');
    const specPatina = document.getElementById('specPatina');
    const specLightTrans = document.getElementById('specLightTrans');
    const specPrivacy = document.getElementById('specPrivacy');
    const specUV = document.getElementById('specUV');
    const savedProjectsList = document.getElementById('savedProjectsList');

    // Application State
    let activeColor = '#818cf8';
    let activeColorName = 'Cobalt Cathedral';
    let activeTransmission = 78;
    let activeTool = 'draw'; // 'draw' or 'split'
    let assemblyMethod = 'foil'; // 'foil' or 'came'

    // Grid cells matrix
    const cols = 6;
    const rows = 8;
    let gridCells = [];

    function initGrid() {
        gridCells = [];
        for (let r = 0; r < rows; r++) {
            let row = [];
            for (let c = 0; c < cols; c++) {
                row.push({
                    color: getRandomInitialColor(),
                    name: 'Glass Module',
                    transmission: Math.floor(Math.random() * 60) + 30,
                    splitH: false,
                    splitV: false
                });
            }
            gridCells.push(row);
        }
    }

    function getRandomInitialColor() {
        const colors = ['#818cf8', '#34d399', '#f472b6', '#fbbf24', '#38bdf8', '#fb7185'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    // Palette selection
    paletteButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            paletteButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeColor = btn.getAttribute('data-color');
            activeColorName = btn.getAttribute('data-name');
            activeTransmission = parseInt(btn.getAttribute('data-trans'), 10);
        });
    });

    // Tool selection
    toolDrawBtn.addEventListener('click', () => {
        activeTool = 'draw';
        toolDrawBtn.classList.add('active');
        toolSplitBtn.classList.remove('active');
    });

    toolSplitBtn.addEventListener('click', () => {
        activeTool = 'split';
        toolSplitBtn.classList.add('active');
        toolDrawBtn.classList.remove('active');
    });

    btnClear.addEventListener('click', () => {
        initGrid();
        renderCanvas();
        updateCalculations();
    });

    // Assembly radio buttons
    document.querySelectorAll('input[name="assemblyType"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            assemblyMethod = e.target.value;
            const labelElem = rowCameFoil.querySelector('span');
            if (assemblyMethod === 'foil') {
                labelElem.textContent = 'Copper Foil Length';
            } else {
                labelElem.textContent = 'Lead Came Length';
            }
            updateCalculations();
        });
    });

    // Canvas Interaction
    canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const clickX = (e.clientX - rect.left) * scaleX;
        const clickY = (e.clientY - rect.top) * scaleY;

        const cellWidth = canvas.width / cols;
        const cellHeight = canvas.height / rows;

        const c = Math.floor(clickX / cellWidth);
        const r = Math.floor(clickY / cellHeight);

        if (r >= 0 && r < rows && c >= 0 && c < cols) {
            if (activeTool === 'draw') {
                gridCells[r][c].color = activeColor;
                gridCells[r][c].name = activeColorName;
                gridCells[r][c].transmission = activeTransmission;
            } else if (activeTool === 'split') {
                // Toggle split state
                if (!gridCells[r][c].splitH && !gridCells[r][c].splitV) {
                    gridCells[r][c].splitH = true;
                } else if (gridCells[r][c].splitH && !gridCells[r][c].splitV) {
                    gridCells[r][c].splitH = false;
                    gridCells[r][c].splitV = true;
                } else {
                    gridCells[r][c].splitH = false;
                    gridCells[r][c].splitV = false;
                }
            }
            renderCanvas();
            updateCalculations();
        }
    });

    function renderCanvas() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const cellWidth = canvas.width / cols;
        const cellHeight = canvas.height / rows;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const cell = gridCells[r][c];
                const x = c * cellWidth;
                const y = r * cellHeight;

                // Draw glass cell background with stained glass glow gradient
                ctx.save();
                ctx.beginPath();
                ctx.rect(x + 3, y + 3, cellWidth - 6, cellHeight - 6);
                ctx.clip();

                const grad = ctx.createLinearGradient(x, y, x + cellWidth, y + cellHeight);
                grad.addColorStop(0, adjustBrightness(cell.color, 20));
                grad.addColorStop(0.5, cell.color);
                grad.addColorStop(1, adjustBrightness(cell.color, -30));
                ctx.fillStyle = grad;
                ctx.fillRect(x, y, cellWidth, cellHeight);

                // Add glass texture highlights
                ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.beginPath();
                ctx.moveTo(x + 5, y + 5);
                ctx.lineTo(x + cellWidth * 0.7, y + 5);
                ctx.lineTo(x + 5, y + cellHeight * 0.7);
                ctx.fill();

                // Handle Sub-splits
                if (cell.splitH) {
                    ctx.strokeStyle = assemblyMethod === 'foil' ? '#b45309' : '#334155';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(x + 3, y + cellHeight / 2);
                    ctx.lineTo(x + cellWidth - 3, y + cellHeight / 2);
                    ctx.stroke();
                } else if (cell.splitV) {
                    ctx.strokeStyle = assemblyMethod === 'foil' ? '#b45309' : '#334155';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(x + cellWidth / 2, y + 3);
                    ctx.lineTo(x + cellWidth / 2, y + cellHeight - 3);
                    ctx.stroke();
                }

                ctx.restore();

                // Draw Came / Foil border
                ctx.strokeStyle = assemblyMethod === 'foil' ? '#78350f' : '#1e293b';
                ctx.lineWidth = assemblyMethod === 'foil' ? 4 : 6;
                ctx.strokeRect(x + 2, y + 2, cellWidth - 4, cellHeight - 4);
            }
        }
    }

    function adjustBrightness(hex, percent) {
        let num = parseInt(hex.replace('#',''), 16);
        let amt = Math.round(2.55 * percent);
        let R = (num >> 16) + amt;
        let G = (num >> 8 & 0x00FF) + amt;
        let B = (num & 0x0000FF) + amt;
        return `#${(0x1000000 + (R<255?R<0?0:R:255)*0x10000 + (G<255?G<0?G:255)*0x100 + (B<255?B<0?B:255)).toString(16).slice(1)}`;
    }

    function updateCalculations() {
        const width = parseFloat(projWidthInput.value) || 12;
        const height = parseFloat(projHeightInput.value) || 18;
        const wastePct = parseFloat(wasteFactorInput.value) || 15;

        const netArea = width * height;
        const grossArea = netArea * (1 + wastePct / 100);

        // Glass density approx 0.102 lbs per sq in for 1/8" thick stained glass
        const glassWeight = (grossArea * 0.098).toFixed(1);

        // Calculate perimeter and internal seams for foil/came
        let internalSeamsLength = 0;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                let cell = gridCells[r][c];
                if (cell.splitH || cell.splitV) {
                    internalSeamsLength += (width / cols);
                }
            }
        }

        const outerPerimeter = 2 * (width + height);
        const internalGridSeams = (cols - 1) * height + (rows - 1) * width;
        const totalSeamInches = outerPerimeter + internalGridSeams + internalSeamsLength;
        const totalSeamFeet = (totalSeamInches / 12).toFixed(1);

        // Solder weight (approx 0.008 lbs per inch of foil/came seam)
        const solderW = (totalSeamInches * 0.0075).toFixed(1);
        const patinaOz = (totalSeamInches * 0.015).toFixed(1);

        // Average light transmission
        let totalTrans = 0;
        let count = 0;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                totalTrans += gridCells[r][c].transmission;
                count++;
            }
        }
        const avgTrans = Math.round(totalTrans / count);

        // Update UI Stats
        statArea.textContent = `${netArea.toFixed(0)} sq in`;
        statWeight.textContent = `${glassWeight} lbs`;
        statLight.textContent = `${avgTrans}%`;

        // Update Spec Card
        specNetArea.textContent = `${netArea.toFixed(1)} sq in`;
        specGrossArea.textContent = `${grossArea.toFixed(1)} sq in`;
        specGlassWeight.textContent = `${glassWeight} lbs`;
        specFoilLength.textContent = `${totalSeamFeet} ft`;
        specSolderWeight.textContent = `${solderW} lbs`;
        specPatina.textContent = `${patinaOz} oz`;
        specLightTrans.textContent = `${avgTrans}%`;
        
        if (avgTrans > 70) {
            specPrivacy.textContent = 'Low (Translucent)';
            specUV.textContent = '75.0%';
        } else if (avgTrans > 40) {
            specPrivacy.textContent = 'Medium (Diffused)';
            specUV.textContent = '88.0%';
        } else {
            specPrivacy.textContent = 'High (Opaque)';
            specUV.textContent = '96.5%';
        }
    }

    // Input listeners for dynamic recalculation
    projWidthInput.addEventListener('input', updateCalculations);
    projHeightInput.addEventListener('input', updateCalculations);
    wasteFactorInput.addEventListener('input', updateCalculations);

    // Local Storage Project Management
    btnSaveProject.addEventListener('click', () => {
        const projectName = prompt('Enter project name for saving:', `Panel ${Math.floor(Math.random()*900+100)}`);
        if (!projectName) return;

        const projectData = {
            name: projectName,
            width: projWidthInput.value,
            height: projHeightInput.value,
            waste: wasteFactorInput.value,
            assembly: assemblyMethod,
            grid: gridCells,
            date: new Date().toLocaleDateString()
        };

        let saved = JSON.parse(localStorage.getItem('auraglow_projects') || '[]');
        saved.push(projectData);
        localStorage.setItem('auraglow_projects', JSON.stringify(saved));
        loadSavedProjects();
    });

    function loadSavedProjects() {
        const saved = JSON.parse(localStorage.getItem('auraglow_projects') || '[]');
        savedProjectsList.innerHTML = '';

        if (saved.length === 0) {
            savedProjectsList.innerHTML = '<p class="empty-text">No saved projects yet.</p>';
            return;
        }

        saved.forEach((proj, idx) => {
            const item = document.createElement('div');
            item.className = 'saved-item';
            item.innerHTML = `
                <span><strong>${proj.name}</strong> (${proj.width}"x${proj.height}")</span>
                <button data-index="${idx}">Delete</button>
            `;

            item.querySelector('button').addEventListener('click', (e) => {
                e.stopPropagation();
                saved.splice(idx, 1);
                localStorage.setItem('auraglow_projects', JSON.stringify(saved));
                loadSavedProjects();
            });

            item.addEventListener('click', () => {
                projWidthInput.value = proj.width;
                projHeightInput.value = proj.height;
                wasteFactorInput.value = proj.waste;
                assemblyMethod = proj.assembly;
                document.querySelectorAll('input[name="assemblyType"]').forEach(r => {
                    r.checked = (r.value === assemblyMethod);
                });
                gridCells = proj.grid;
                renderCanvas();
                updateCalculations();
            });

            savedProjectsList.appendChild(item);
        });
    }

    // Initial setup
    initGrid();
    renderCanvas();
    updateCalculations();
    loadSavedProjects();
});
