;(function() {
  // DMC Thread Database (Representative subset of popular authentic DMC colors)
  const dmcPalette = [
    { code: "Blanc", name: "Snow White", hex: "#FFFFFF" },
    { code: "B5200", name: "Snow White Extra", hex: "#FDFDFD" },
    { code: "ECRU", name: "Ecru", hex: "#EFECE1" },
    { code: "310", name: "Black", hex: "#000000" },
    { code: "321", name: "Christmas Red", hex: "#C72232" },
    { code: "666", name: "Bright Red", hex: "#D01C22" },
    { code: "816", name: "Garnet", hex: "#9E1B32" },
    { code: "3341", name: "Apricot", hex: "#F59D82" },
    { code: "743", name: "Yellow Medium", hex: "#FBB829" },
    { code: "307", name: "Lemon", hex: "#FFD700" },
    { code: "973", name: "Canary Bright", hex: "#FED100" },
    { code: "907", name: "Parrot Green Light", hex: "#7DCB53" },
    { code: "704", name: "Chartreuse Bright", hex: "#5FB337" },
    { code: "905", name: "Parrot Green Dark", hex: "#2E6B32" },
    { code: "699", name: "Green", hex: "#007934" },
    { code: "3819", name: "Moss Green Light", hex: "#C6E66B" },
    { code: "3818", name: "Emerald Green Ultra Very Dark", hex: "#0E4C3E" },
    { code: "800", name: "Azure Blue Soft", hex: "#CDE5F7" },
    { code: "3325", name: "Baby Blue Light", hex: "#A0C9EC" },
    { code: "3843", name: "Electric Blue", hex: "#008FD3" },
    { code: "311", name: "Navy Blue Medium", hex: "#164478" },
    { code: "793", name: "Cornflower Blue Medium", hex: "#5382B8" },
    { code: "550", name: "Violet Very Dark", hex: "#501E5D" },
    { code: "327", name: "Lavender Dark", hex: "#6A327E" },
    { code: "208", name: "Lavender Very Dark", hex: "#9263A6" },
    { code: "553", name: "Violet", hex: "#9E60B2" },
    { code: "3687", name: "Mauve", hex: "#C8788D" },
    { code: "3772", name: "Desert Sand Very Dark", hex: "#8A564A" },
    { code: "433", name: "Brown Medium", hex: "#7A4F32" },
    { code: "838", name: "Beige Brown Very Dark", hex: "#4A3729" },
    { code: "407", name: "Desert Sand Dark", hex: "#C79D89" },
    { code: "738", name: "Tan Very Light", hex: "#D4B28C" },
    { code: "948", name: "Peach Very Very Light", hex: "#FFE1D6" },
    { code: "3776", name: "Mahogany Light", hex: "#9E523B" },
    { code: "3713", name: "Salmon Very Light", hex: "#FFD6D6" },
    { code: "3685", name: "Mauve Very Dark", hex: "#8F2A48" },
    { code: "3853", name: "Autumn Gold Dark", hex: "#D96B27" },
    { code: "921", name: "Copper", hex: "#B25015" },
    { code: "3822", name: "Straw Light", hex: "#F2C779" },
    { code: "3787", name: "Brown Gray Dark", hex: "#665C51" }
  ];

  // Application State
  let state = {
    fabricCount: 14,
    gridWidth: 30,
    gridHeight: 30,
    zoom: 1.0,
    tool: 'pencil',
    activeColor: dmcPalette[3], // Default to DMC 310 Black
    showGridlines: true,
    showSymbols: false,
    gridData: [], // 2D array [y][x] = dmcCode or null
    isDrawing: false,
    lastX: -1,
    lastY: -1
  };

  // DOM Elements
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  const fabricCountSelect = document.getElementById('fabric-count');
  const gridWidthInput = document.getElementById('grid-width');
  const gridHeightInput = document.getElementById('grid-height');
  const btnResizeGrid = document.getElementById('btn-resize-grid');
  const toolBtns = document.querySelectorAll('.tool-btn');
  const btnClear = document.getElementById('btn-clear');
  const btnInvert = document.getElementById('btn-invert');
  const paletteSearch = document.getElementById('palette-search');
  const dmcPaletteContainer = document.getElementById('dmc-palette-container');
  const currentColorSwatch = document.getElementById('current-color-swatch');
  const currentDmcCode = document.getElementById('current-dmc-code');
  const currentDmcName = document.getElementById('current-dmc-name');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomReset = document.getElementById('btn-zoom-reset');
  const zoomLevelLabel = document.getElementById('zoom-level-label');
  const chkGridlines = document.getElementById('chk-gridlines');
  const chkSymbols = document.getElementById('chk-symbols');
  const canvas = document.getElementById('stitch-canvas');
  const ctx = canvas.getContext('2d');
  const canvasViewport = document.getElementById('canvas-viewport');
  const coordsDisplay = document.getElementById('coords-display');
  const activeToolDisplay = document.getElementById('active-tool-display');
  const statTotalStitches = document.getElementById('stat-total-stitches');
  const statFabricSize = document.getElementById('stat-fabric-size');
  const statCutSize = document.getElementById('stat-cut-size');
  const threadBreakdownList = document.getElementById('thread-breakdown-list');
  const btnExportJson = document.getElementById('btn-export-json');
  const btnImportJson = document.getElementById('btn-import-json');
  const importFileInput = document.getElementById('import-file-input');

  // Initialize Grid Data
  function initGridData() {
    state.gridData = [];
    for (let y = 0; y < state.gridHeight; y++) {
      let row = [];
      for (let x = 0; x < state.gridWidth; x++) {
        row.push(null);
      }
      state.gridData.push(row);
    }
  }

  // Initialize Tabs
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(btn.dataset.tab);
      if (target) target.classList.add('active');
    });
  });

  // Initialize Palette Swatches
  function renderPalette(filter = '') {
    if (!dmcPaletteContainer) return;
    dmcPaletteContainer.innerHTML = '';
    const query = filter.toLowerCase();

    dmcPalette.forEach(item => {
      if (item.code.toLowerCase().includes(query) || item.name.toLowerCase().includes(query)) {
        const swatch = document.createElement('div');
        swatch.className = 'palette-swatch';
        if (state.activeColor && state.activeColor.code === item.code) {
          swatch.classList.add('active');
        }
        swatch.style.backgroundColor = item.hex;
        swatch.title = `DMC ${item.code}: ${item.name}`;
        swatch.addEventListener('click', () => {
          state.activeColor = item;
          updateActiveColorUI();
          renderPalette(paletteSearch.value);
        });
        dmcPaletteContainer.appendChild(swatch);
      }
    });
  }

  function updateActiveColorUI() {
    if (!currentColorSwatch) return;
    currentColorSwatch.style.backgroundColor = state.activeColor.hex;
    currentDmcCode.textContent = `DMC ${state.activeColor.code}`;
    currentDmcName.textContent = state.activeColor.name;
    activeToolDisplay.textContent = `Tool: ${capitalize(state.tool)} | Color: DMC ${state.activeColor.code}`;
  }

  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  if (paletteSearch) {
    paletteSearch.addEventListener('input', (e) => {
      renderPalette(e.target.value);
    });
  }

  // Tool Selection
  toolBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      toolBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.tool = btn.dataset.tool;
      updateActiveColorUI();
    });
  });

  // Grid Sizing and Resize
  if (btnResizeGrid) {
    btnResizeGrid.addEventListener('click', () => {
      const w = parseInt(gridWidthInput.value);
      const h = parseInt(gridHeightInput.value);
      if (isNaN(w) || isNaN(h) || w < 5 || h < 5 || w > 200 || h > 200) {
        alert('Please enter valid dimensions between 5 and 200 stitches.');
        return;
      }
      resizeGrid(w, h);
    });
  }

  function resizeGrid(newW, newH) {
    const oldData = state.gridData;
    state.gridWidth = newW;
    state.gridHeight = newH;
    state.gridData = [];

    for (let y = 0; y < newH; y++) {
      let row = [];
      for (let x = 0; x < newW; x++) {
        if (oldData[y] && oldData[y][x] !== undefined) {
          row.push(oldData[y][x]);
        } else {
          row.push(null);
        }
      }
      state.gridData.push(row);
    }
    updateCanvasSize();
    drawCanvas();
    updateCalculations();
  }

  // Canvas Sizing & Rendering
  const baseCellSize = 24;

  function getCellSize() {
    return baseCellSize * state.zoom;
  }

  function updateCanvasSize() {
    const cs = getCellSize();
    canvas.width = state.gridWidth * cs;
    canvas.height = state.gridHeight * cs;
  }

  function drawCanvas() {
    if (!ctx) return;
    const cs = getCellSize();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw grid background (Fabric simulation)
    ctx.fillStyle = '#fdfbf7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Stitches
    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const code = state.gridData[y][x];
        if (code) {
          const thread = dmcPalette.find(t => t.code === code);
          if (thread) {
            ctx.fillStyle = thread.hex;
            ctx.fillRect(x * cs, y * cs, cs, cs);

            // Draw cross-stitch X symbol if cell is large enough
            if (cs >= 12) {
              ctx.strokeStyle = getContrastColor(thread.hex);
              ctx.lineWidth = cs > 20 ? 1.5 : 1;
              ctx.beginPath();
              // X shape
              ctx.moveTo(x * cs + cs * 0.2, y * cs + cs * 0.2);
              ctx.lineTo(x * cs + cs * 0.8, y * cs + cs * 0.8);
              ctx.moveTo(x * cs + cs * 0.8, y * cs + cs * 0.2);
              ctx.lineTo(x * cs + cs * 0.2, y * cs + cs * 0.8);
              ctx.stroke();
            }
          }
        }

        // Optional text symbols
        if (state.showSymbols && code && cs >= 18) {
          ctx.fillStyle = '#000000';
          ctx.font = `${Math.floor(cs * 0.4)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(code.substring(0, 2), (x + 0.5) * cs, (y + 0.5) * cs);
        }
      }
    }

    // Draw Gridlines
    if (state.showGridlines && cs >= 6) {
      ctx.lineWidth = 1;
      for (let x = 0; x <= state.gridWidth; x++) {
        ctx.strokeStyle = (x % 10 === 0) ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.moveTo(x * cs, 0);
        ctx.lineTo(x * cs, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y <= state.gridHeight; y++) {
        ctx.strokeStyle = (y % 10 === 0) ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.1)';
        ctx.beginPath();
        ctx.moveTo(0, y * cs);
        ctx.lineTo(canvas.width, y * cs);
        ctx.stroke();
      }
    }
  }

  function getContrastColor(hex) {
    if (hex.startsWith('#')) hex = hex.slice(1);
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 128 ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.6)';
  }

  // Calculations & Stats
  function updateCalculations() {
    let totalStitches = 0;
    const countsMap = {};

    for (let y = 0; y < state.gridHeight; y++) {
      for (let x = 0; x < state.gridWidth; x++) {
        const code = state.gridData[y][x];
        if (code) {
          totalStitches++;
          countsMap[code] = (countsMap[code] || 0) + 1;
        }
      }
    }

    if (statTotalStitches) statTotalStitches.textContent = totalStitches;

    const fc = parseInt(state.fabricCount);
    const widthInches = (state.gridWidth / fc).toFixed(1);
    const heightInches = (state.gridHeight / fc).toFixed(1);
    if (statFabricSize) statFabricSize.textContent = `${widthInches}" × ${heightInches}"`;

    const cutWidthInches = (parseFloat(widthInches) + 6).toFixed(1);
    const cutHeightInches = (parseFloat(heightInches) + 6).toFixed(1);
    if (statCutSize) statCutSize.textContent = `${cutWidthInches}" × ${cutHeightInches}" (incl. 3" margin)`;

    // Thread breakdown (approx 2000 stitches per 8-yard skein with 2 strands)
    if (threadBreakdownList) {
      threadBreakdownList.innerHTML = '';
      const keys = Object.keys(countsMap);
      if (keys.length === 0) {
        threadBreakdownList.innerHTML = '<p class="empty-msg">No stitches placed yet.</p>';
        return;
      }

      keys.forEach(code => {
        const count = countsMap[code];
        const thread = dmcPalette.find(t => t.code === code);
        const skeins = Math.ceil(count / 1800);

        const item = document.createElement('div');
        item.className = 'thread-item';
        item.innerHTML = `
          <div class="thread-item-left">
            <div class="thread-dot" style="background-color: ${thread ? thread.hex : '#000'}"></div>
            <span>DMC ${code} (${thread ? thread.name : 'Unknown'})</span>
          </div>
          <strong>${count} st. (~${skeins} skein${skeins > 1 ? 's' : ''})</strong>
        `;
        threadBreakdownList.appendChild(item);
      });
    }
  }

  // Canvas Interaction Events
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const cs = getCellSize();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    const x = Math.floor((clientX - rect.left) / cs);
    const y = Math.floor((clientY - rect.top) / cs);
    return { x, y };
  }

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return; // Left click only
    state.isDrawing = true;
    const coords = getCanvasCoords(e);
    applyTool(coords.x, coords.y);
  });

  window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cs = getCellSize();
    const clientX = e.clientX;
    const clientY = e.clientY;

    if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
      const x = Math.floor((clientX - rect.left) / cs);
      const y = Math.floor((clientY - rect.top) / cs);
      if (x >= 0 && x < state.gridWidth && y >= 0 && y < state.gridHeight) {
        coordsDisplay.textContent = `X: ${x + 1}, Y: ${y + 1}`;
        if (state.isDrawing && (x !== state.lastX || y !== state.lastY)) {
          state.lastX = x;
          state.lastY = y;
          applyTool(x, y);
        }
      }
    }
  });

  window.addEventListener('mouseup', () => {
    state.isDrawing = false;
    state.lastX = -1;
    state.lastY = -1;
  });

  // Touch support for mobile/tablet
  canvas.addEventListener('touchstart', (e) => {
    state.isDrawing = true;
    const coords = getCanvasCoords(e);
    applyTool(coords.x, coords.y);
    e.preventDefault();
  });

  canvas.addEventListener('touchmove', (e) => {
    if (!state.isDrawing) return;
    const coords = getCanvasCoords(e);
    applyTool(coords.x, coords.y);
    e.preventDefault();
  });

  canvas.addEventListener('touchend', () => {
    state.isDrawing = false;
  });

  function applyTool(x, y) {
    if (x < 0 || x >= state.gridWidth || y < 0 || y >= state.gridHeight) return;

    if (state.tool === 'pencil') {
      if (state.gridData[y][x] !== state.activeColor.code) {
        state.gridData[y][x] = state.activeColor.code;
        drawCanvas();
        updateCalculations();
      }
    } else if (state.tool === 'eraser') {
      if (state.gridData[y][x] !== null) {
        state.gridData[y][x] = null;
        drawCanvas();
        updateCalculations();
      }
    } else if (state.tool === 'fill') {
      const targetColor = state.gridData[y][x];
      const replacementColor = state.activeColor.code;
      if (targetColor !== replacementColor) {
        floodFill(x, y, targetColor, replacementColor);
        drawCanvas();
        updateCalculations();
      }
    }
  }

  function floodFill(startX, startY, targetColor, replacementColor) {
    if (targetColor === replacementColor) return;
    const queue = [[startX, startY]];
    const visited = {};

    while (queue.length > 0) {
      const [x, y] = queue.pop();
      const key = `${x},${y}`;
      if (visited[key]) continue;
      if (x < 0 || x >= state.gridWidth || y < 0 || y >= state.gridHeight) continue;
      if (state.gridData[y][x] !== targetColor) continue;

      state.gridData[y][x] = replacementColor;
      visited[key] = true;

      queue.push([x + 1, y]);
      queue.push([x - 1, y]);
      queue.push([x, y + 1]);
      queue.push([x, y - 1]);
    }
  }

  // Clear and Invert actions
  if (btnClear) {
    btnClear.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear the entire pattern?')) {
        initGridData();
        drawCanvas();
        updateCalculations();
      }
    });
  }

  if (btnInvert) {
    btnInvert.addEventListener('click', () => {
      for (let y = 0; y < state.gridHeight; y++) {
        for (let x = 0; x < state.gridWidth; x++) {
          if (state.gridData[y][x] === null) {
            state.gridData[y][x] = state.activeColor.code;
          } else {
            state.gridData[y][x] = null;
          }
        }
      }
      drawCanvas();
      updateCalculations();
    });
  }

  // Zoom Controls
  if (btnZoomIn) {
    btnZoomIn.addEventListener('click', () => {
      if (state.zoom < 2.5) {
        state.zoom = parseFloat((state.zoom + 0.25).toFixed(2));
        updateZoomUI();
      }
    });
  }

  if (btnZoomOut) {
    btnZoomOut.addEventListener('click', () => {
      if (state.zoom > 0.5) {
        state.zoom = parseFloat((state.zoom - 0.25).toFixed(2));
        updateZoomUI();
      }
    });
  }

  if (btnZoomReset) {
    btnZoomReset.addEventListener('click', () => {
      state.zoom = 1.0;
      updateZoomUI();
    });
  }

  function updateZoomUI() {
    if (zoomLevelLabel) zoomLevelLabel.textContent = `${Math.round(state.zoom * 100)}%`;
    updateCanvasSize();
    drawCanvas();
  }

  // View Options
  if (chkGridlines) {
    chkGridlines.addEventListener('change', (e) => {
      state.showGridlines = e.target.checked;
      drawCanvas();
    });
  }

  if (chkSymbols) {
    chkSymbols.addEventListener('change', (e) => {
      state.showSymbols = e.target.checked;
      drawCanvas();
    });
  }

  if (fabricCountSelect) {
    fabricCountSelect.addEventListener('change', (e) => {
      state.fabricCount = parseInt(e.target.value);
      updateCalculations();
    });
  }

  // JSON Export / Import
  if (btnExportJson) {
    btnExportJson.addEventListener('click', () => {
      const projectData = {
        title: "AuraStitch Project",
        fabricCount: state.fabricCount,
        gridWidth: state.gridWidth,
        gridHeight: state.gridHeight,
        gridData: state.gridData
      };
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(projectData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", "aurastitch_project.json");
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    });
  }

  if (btnImportJson && importFileInput) {
    btnImportJson.addEventListener('click', () => {
      importFileInput.click();
    });

    importFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(evt) {
        try {
          const data = JSON.parse(evt.target.result);
          if (data.gridWidth && data.gridHeight && data.gridData) {
            state.gridWidth = data.gridWidth;
            state.gridHeight = data.gridHeight;
            state.gridData = data.gridData;
            if (data.fabricCount) {
              state.fabricCount = data.fabricCount;
              if (fabricCountSelect) fabricCountSelect.value = data.fabricCount;
            }
            if (gridWidthInput) gridWidthInput.value = data.gridWidth;
            if (gridHeightInput) gridHeightInput.value = data.gridHeight;
            updateCanvasSize();
            drawCanvas();
            updateCalculations();
            alert('Project successfully imported!');
          } else {
            alert('Invalid project JSON structure.');
          }
        } catch (err) {
          alert('Failed to parse JSON file.');
        }
      };
      reader.readAsText(file);
      importFileInput.value = '';
    });
  }

  // Initial Boot
  initGridData();
  renderPalette();
  updateActiveColorUI();
  updateCanvasSize();
  drawCanvas();
  updateCalculations();
})();
