document.addEventListener('DOMContentLoaded', () => {
    // DMC Thread Color Palette (Subset of popular colors)
    const dmcPalette = [
        { code: '310', name: 'Black', hex: '#000000' },
        { code: 'B5200', name: 'Snow White', hex: '#ffffff' },
        { code: '666', name: 'Bright Red', hex: '#d01c1f' },
        { code: '321', name: 'Christmas Red', hex: '#b81426' },
        { code: '3341', name: 'Apricot', hex: '#f09b86' },
        { code: '743', name: 'Yellow', hex: '#f9c634' },
        { code: '3820', name: 'Dark Straw', hex: '#e29a28' },
        { code: '907', name: 'Light Parrot Green', hex: '#77c64a' },
        { code: '701', name: 'Christmas Green', hex: '#318f3a' },
        { code: '995', name: 'Dark Electric Blue', hex: '#0083c3' },
        { code: '3843', name: 'Electric Blue', hex: '#0097d8' },
        { code: '792', name: 'Dark Cornflower Blue', hex: '#3b558c' },
        { code: '550', name: 'Very Dark Violet', hex: '#581c6b' },
        { code: '3688', name: 'Medium Mauve', hex: '#cc7994' },
        { code: '842', name: 'Very Dark Beige Brown', hex: '#7c654e' },
        { code: '3033', name: 'Very Light Mocha Brown', hex: '#d6cbbe' }
    ];

    // State
    let gridWidth = 40;
    let gridHeight = 40;
    let activeColor = dmcPalette[0];
    let gridData = {}; // key: "x,y", value: dmcColorObj
    let isMouseDown = false;

    // DOM Elements
    const widthRange = document.getElementById('gridWidth');
    const heightRange = document.getElementById('gridHeight');
    const widthValSpan = document.getElementById('widthVal');
    const heightValSpan = document.getElementById('heightVal');
    const fabricCountSelect = document.getElementById('fabricCount');
    const paletteSelector = document.getElementById('paletteSelector');
    const stitchCanvas = document.getElementById('stitchCanvas');
    const clearBtn = document.getElementById('clearBtn');
    const fillRandomBtn = document.getElementById('fillRandomBtn');

    const finishedSizeEl = document.getElementById('finishedSize');
    const totalStitchesEl = document.getElementById('totalStitches');
    const totalSkeinsEl = document.getElementById('totalSkeins');
    const flossTableBody = document.getElementById('flossTableBody');

    // Initialize Palette UI
    function initPalette() {
        paletteSelector.innerHTML = '';
        dmcPalette.forEach((color, index) => {
            const item = document.createElement('div');
            item.className = `palette-item ${index === 0 ? 'active' : ''}`;
            item.style.backgroundColor = color.hex;
            item.title = `DMC ${color.code}: ${color.name}`;
            item.addEventListener('click', () => {
                document.querySelectorAll('.palette-item').forEach(el => el.classList.remove('active'));
                item.classList.add('active');
                activeColor = color;
            });
            paletteSelector.appendChild(item);
        });
    }

    // Render Stitch Grid
    function renderGrid() {
        stitchCanvas.style.gridTemplateColumns = `repeat(${gridWidth}, 20px)`;
        stitchCanvas.innerHTML = '';

        for (let y = 0; y < gridHeight; y++) {
            for (let x = 0; x < gridWidth; x++) {
                const cell = document.createElement('div');
                cell.className = 'stitch-cell';
                const key = `${x},${y}`;
                
                if (gridData[key]) {
                    cell.classList.add('stitched');
                    cell.style.color = gridData[key].hex;
                }

                cell.addEventListener('mousedown', (e) => {
                    e.preventDefault();
                    isMouseDown = true;
                    applyStitch(x, y, cell);
                });

                cell.addEventListener('mouseenter', () => {
                    if (isMouseDown) {
                        applyStitch(x, y, cell);
                    }
                });

                stitchCanvas.appendChild(cell);
            }
        }
        updateCalculations();
    }

    function applyStitch(x, y, cellElement) {
        const key = `${x},${y}`;
        if (gridData[key] === activeColor) {
            // Eraser toggle if clicking same color
            delete gridData[key];
            cellElement.classList.remove('stitched');
            cellElement.style.color = '';
        } else {
            gridData[key] = activeColor;
            cellElement.classList.add('stitched');
            cellElement.style.color = activeColor.hex;
        }
        updateCalculations();
    }

    window.addEventListener('mouseup', () => {
        isMouseDown = false;
    });

    // Calculations
    function updateCalculations() {
        const totalStitches = Object.keys(gridData).length;
        totalStitchesEl.textContent = totalStitches;

        // Fabric Count calculations
        const count = parseInt(fabricCountSelect.value);
        const widthInches = (gridWidth / count).toFixed(1);
        const heightInches = (gridHeight / count).toFixed(1);
        const widthCm = (widthInches * 2.54).toFixed(1);
        const heightCm = (heightInches * 2.54).toFixed(1);
        finishedSizeEl.textContent = `${widthInches}" × ${heightInches}" (${widthCm} × ${heightCm} cm)`;

        // Floss & Skein Breakdown
        const colorCounts = {};
        Object.values(gridData).forEach(color => {
            if (!colorCounts[color.code]) {
                colorCounts[color.code] = { ...color, count: 0 };
            }
            colorCounts[color.code].count++;
        });

        const colorKeys = Object.keys(colorCounts);
        if (colorKeys.length === 0) {
            flossTableBody.innerHTML = `<tr><td colspan="5" class="text-center">No stitches placed yet. Start drawing on the grid!</td></tr>`;
            totalSkeinsEl.textContent = '0.0';
            return;
        }

        let totalSkeinsSum = 0;
        flossTableBody.innerHTML = '';

        colorKeys.forEach(code => {
            const item = colorCounts[code];
            // Standard assumption: 1 skein of DMC (8 meters, 6 strands) yields approx 2000 cross-stitches using 2 strands
            const skeinsNeeded = Math.max(0.1, (item.count / 1800)).toFixed(1);
            totalSkeinsSum += parseFloat(skeinsNeeded);

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="table-color-swatch" style="background-color: ${item.hex};"></span></td>
                <td><strong>${item.code}</strong></td>
                <td>${item.name}</td>
                <td>${item.count}</td>
                <td>~${skeinsNeeded} skein(s)</td>
            `;
            flossTableBody.appendChild(row);
        });

        totalSkeinsEl.textContent = totalSkeinsSum.toFixed(1);
    }

    // Event Listeners for Controls
    widthRange.addEventListener('input', (e) => {
        gridWidth = parseInt(e.target.value);
        widthValSpan.textContent = gridWidth;
        renderGrid();
    });

    heightRange.addEventListener('input', (e) => {
        gridHeight = parseInt(e.target.value);
        heightValSpan.textContent = gridHeight;
        renderGrid();
    });

    fabricCountSelect.addEventListener('change', () => {
        updateCalculations();
    });

    clearBtn.addEventListener('click', () => {
        gridData = {};
        renderGrid();
    });

    fillRandomBtn.addEventListener('click', () => {
        gridData = {};
        const sampleColors = [dmcPalette[2], dmcPalette[5], dmcPalette[7], dmcPalette[9], dmcPalette[12]];
        for (let y = 0; y < gridHeight; y++) {
            for (let x = 0; x < gridWidth; x++) {
                if (Math.random() > 0.65) {
                    const randomCol = sampleColors[Math.floor(Math.random() * sampleColors.length)];
                    gridData[`${x},${y}`] = randomCol;
                }
            }
        }
        renderGrid();
    });

    // Initial setup
    initPalette();
    renderGrid();
});
