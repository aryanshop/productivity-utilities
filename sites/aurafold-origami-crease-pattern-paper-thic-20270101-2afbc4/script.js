document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const paperShape = document.getElementById('paperShape');
  const sheetWidthInput = document.getElementById('sheetWidth');
  const sheetHeightInput = document.getElementById('sheetHeight');
  const heightGroup = document.getElementById('heightGroup');
  const unitSystem = document.getElementById('unitSystem');
  const unitLabel = document.getElementById('unitLabel');
  const unitLabelH = document.getElementById('unitLabelH');
  
  const paperCaliperRange = document.getElementById('paperCaliperRange');
  const paperCaliperVal = document.getElementById('paperCaliperVal');
  const commonPapers = document.getElementById('commonPapers');
  
  const foldStyle = document.getElementById('foldStyle');
  const maxLayersRange = document.getElementById('maxLayersRange');
  const maxLayersVal = document.getElementById('maxLayersVal');
  const gridDensityRange = document.getElementById('gridDensityRange');
  const gridDensityVal = document.getElementById('gridDensityVal');
  
  // KPI Elements
  const kpiThickness = document.getElementById('kpiThickness');
  const kpiThicknessIn = document.getElementById('kpiThicknessIn');
  const kpiArea = document.getElementById('kpiArea');
  const kpiAreaSqIn = document.getElementById('kpiAreaSqIn');
  const kpiCreases = document.getElementById('kpiCreases');
  const kpiRatio = document.getElementById('kpiRatio');
  const kpiAllowance = document.getElementById('kpiAllowance');
  
  // SVG Canvas & Controls
  const creaseSvg = document.getElementById('creaseSvg');
  const toolBtns = document.querySelectorAll('.tool-btn[data-layer]');
  const btnExportSvg = document.getElementById('btnExportSvg');
  const exportModal = document.getElementById('exportModal');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const svgCodeOutput = document.getElementById('svgCodeOutput');
  const btnCopySvg = document.getElementById('btnCopySvg');
  
  // Log Elements
  const btnReset = document.getElementById('btnReset');
  const btnSaveLog = document.getElementById('btnSaveLog');
  const btnClearLog = document.getElementById('btnClearLog');
  const logContainer = document.getElementById('logContainer');

  let currentFilter = 'all';
  let savedLogs = JSON.parse(localStorage.getItem('aurafold_logs') || '[]');

  // Conversion factors to cm
  function toCm(val, unit) {
    if (unit === 'inch') return val * 2.54;
    if (unit === 'mm') return val * 0.1;
    return val;
  }

  function fromCm(val, unit) {
    if (unit === 'inch') return val / 2.54;
    if (unit === 'mm') return val * 10;
    return val;
  }

  function updateUnitsUI() {
    const u = unitSystem.value;
    unitLabel.textContent = u;
    unitLabelH.textContent = u;
  }

  paperShape.addEventListener('change', () => {
    if (paperShape.value === 'rectangle') {
      heightGroup.style.display = 'flex';
      const w = parseFloat(sheetWidthInput.value);
      sheetHeightInput.value = (w * 1.414).toFixed(1);
    } else if (paperShape.value === 'custom') {
      heightGroup.style.display = 'flex';
    } else {
      heightGroup.style.display = 'none';
    }
    calculateAndRender();
  });

  commonPapers.addEventListener('change', () => {
    if (commonPapers.value) {
      paperCaliperRange.value = commonPapers.value;
      paperCaliperVal.textContent = commonPapers.value + ' mm';
      calculateAndRender();
    }
  });

  paperCaliperRange.addEventListener('input', () => {
    paperCaliperVal.textContent = paperCaliperRange.value + ' mm';
    commonPapers.value = "";
    calculateAndRender();
  });

  maxLayersRange.addEventListener('input', () => {
    maxLayersVal.textContent = maxLayersRange.value + ' layers';
    calculateAndRender();
  });

  gridDensityRange.addEventListener('input', () => {
    gridDensityVal.textContent = gridDensityRange.value + ' × ' + gridDensityRange.value + ' Grid';
    calculateAndRender();
  });

  unitSystem.addEventListener('change', () => {
    updateUnitsUI();
    calculateAndRender();
  });

  [sheetWidthInput, sheetHeightInput].forEach(inp => {
    inp.addEventListener('input', calculateAndRender);
  });

  toolBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      toolBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-layer');
      calculateAndRender();
    });
  });

  function calculateAndRender() {
    const unit = unitSystem.value;
    const wRaw = parseFloat(sheetWidthInput.value) || 20;
    const hRaw = paperShape.value === 'square' ? wRaw : (parseFloat(sheetHeightInput.value) || 25);
    
    const wCm = toCm(wRaw, unit);
    const hCm = toCm(hRaw, unit);
    
    const caliperMm = parseFloat(paperCaliperRange.value);
    const maxLayers = parseInt(maxLayersRange.value);
    const density = parseInt(gridDensityRange.value);
    const style = foldStyle.value;

    // Calculations
    const totalThicknessMm = caliperMm * maxLayers;
    const totalThicknessIn = totalThicknessMm / 25.4;
    
    const areaSqCm = wCm * hCm;
    const areaSqIn = areaSqCm / 6.4516;
    
    let creaseCount = 0;
    let mountainCount = 0;
    let valleyCount = 0;

    if (style === 'crane') {
      creaseCount = 48;
      mountainCount = 26;
      valleyCount = 22;
    } else if (style === 'miura') {
      creaseCount = density * density * 4;
      mountainCount = creaseCount / 2;
      valleyCount = creaseCount / 2;
    } else if (style === 'waterbomb') {
      creaseCount = density * density * 6;
      mountainCount = Math.round(creaseCount * 0.4);
      valleyCount = creaseCount - mountainCount;
    } else if (style === 'boxpleat') {
      creaseCount = density * density * 8;
      mountainCount = Math.round(creaseCount * 0.5);
      valleyCount = creaseCount - mountainCount;
    } else {
      creaseCount = density * 12;
      mountainCount = creaseCount / 2;
      valleyCount = creaseCount / 2;
    }

    // Allowance factor based on caliper and thickness loss in curvature
    const allowancePercent = ((totalThicknessMm / wCm) * 1.5).toFixed(2);

    // Update KPIs
    kpiThickness.textContent = totalThicknessMm >= 10 ? (totalThicknessMm / 10).toFixed(2) + ' cm' : totalThicknessMm.toFixed(2) + ' mm';
    kpiThicknessIn.textContent = totalThicknessIn.toFixed(3) + ' in at max hinge';
    
    kpiArea.textContent = areaSqCm >= 10000 ? (areaSqCm / 10000).toFixed(2) + ' m²' : areaSqCm.toFixed(1) + ' cm²';
    kpiAreaSqIn.textContent = areaSqIn.toFixed(1) + ' sq in';
    
    kpiCreases.textContent = creaseCount + ' folds';
    kpiRatio.textContent = `Mountain ${mountainCount} / Valley ${valleyCount}`;
    
    kpiAllowance.textContent = `+${allowancePercent} %`;

    // Generate SVG Crease Pattern
    generateCreaseSVG(style, density, wCm, hCm, currentFilter);
  }

  function generateCreaseSVG(style, density, wCm, hCm, filter) {
    creaseSvg.innerHTML = '';
    const svgNS = "http://www.w3.org/2000/svg";
    
    // ViewBox dimensions
    const vbSize = 500;
    creaseSvg.setAttribute('viewBox', `0 0 ${vbSize} ${vbSize}`);

    // Background sheet
    const rect = document.createElementNS(svgNS, 'rect');
    const aspect = hCm / wCm;
    let rectW = vbSize * 0.8;
    let rectH = rectW * aspect;
    if (rectH > vbSize * 0.8) {
      rectH = vbSize * 0.8;
      rectW = rectH / aspect;
    }
    const originX = (vbSize - rectW) / 2;
    const originY = (vbSize - rectH) / 2;

    rect.setAttribute('x', originX);
    rect.setAttribute('y', originY);
    rect.setAttribute('width', rectW);
    rect.setAttribute('height', rectH);
    rect.setAttribute('fill', '#161b22');
    rect.setAttribute('stroke', '#8b949e');
    rect.setAttribute('stroke-width', '2');
    creaseSvg.appendChild(rect);

    let lines = [];

    if (style === 'crane') {
      // Base diagonal and orthogonal creases
      const cx = originX + rectW / 2;
      const cy = originY + rectH / 2;
      lines.push({x1: originX, y1: originY, x2: originX + rectW, y2: originY + rectH, type: 'mountain'});
      lines.push({x1: originX + rectW, y1: originY, x2: originX, y2: originY + rectH, type: 'mountain'});
      lines.push({x1: cx, y1: originY, x2: cx, y2: originY + rectH, type: 'valley'});
      lines.push({x1: originX, y1: cy, x2: originX + rectW, y2: cy, type: 'valley'});
      
      // Additional radiating folds for bird base
      for (let i = 1; i < 4; i++) {
        let offset = (rectW / 4) * i;
        lines.push({x1: originX + offset, y1: originY, x2: cx, y2: cy, type: i % 2 === 0 ? 'mountain' : 'valley'});
        lines.push({x1: originX + offset, y1: originY + rectH, x2: cx, y2: cy, type: i % 2 === 0 ? 'mountain' : 'valley'});
      }
    } else if (style === 'miura') {
      const cols = density;
      const rows = density;
      const stepX = rectW / cols;
      const stepY = rectH / rows;
      
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          let px = originX + c * stepX;
          let py = originY + r * stepY;
          if (c < cols) {
            lines.push({x1: px, y1: py, x2: px + stepX, y2: py + (r % 2 === 0 ? stepY * 0.5 : -stepY * 0.5), type: (r + c) % 2 === 0 ? 'mountain' : 'valley'});
          }
          if (r < rows) {
            lines.push({x1: px, y1: py, x2: px + (c % 2 === 0 ? stepX * 0.5 : -stepX * 0.5), y2: py + stepY, type: (r * c) % 2 === 0 ? 'valley' : 'mountain'});
          }
        }
      }
    } else if (style === 'waterbomb' || style === 'boxpleat') {
      const cols = density;
      const rows = density;
      const stepX = rectW / cols;
      const stepY = rectH / rows;

      for (let r = 0; r <= rows; r++) {
        let py = originY + r * stepY;
        lines.push({x1: originX, y1: py, x2: originX + rectW, y2: py, type: r % 2 === 0 ? 'mountain' : 'valley'});
      }
      for (let c = 0; c <= cols; c++) {
        let px = originX + c * stepX;
        lines.push({x1: px, y1: originY, x2: px, y2: originY + rectH, type: c % 2 === 0 ? 'mountain' : 'valley'});
      }
      // Diagonals
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let px = originX + c * stepX;
          let py = originY + r * stepY;
          lines.push({x1: px, y1: py, x2: px + stepX, y2: py + stepY, type: (r + c) % 2 === 0 ? 'mountain' : 'valley'});
        }
      }
    } else {
      // Spiral twist
      const cx = originX + rectW / 2;
      const cy = originY + rectH / 2;
      const rings = Math.floor(density / 2);
      for (let i = 1; i <= rings; i++) {
        let radius = (rectW / (rings * 2)) * i;
        let angleStep = Math.PI / 4;
        for (let a = 0; a < Math.PI * 2; a += angleStep) {
          let x1 = cx + Math.cos(a) * radius;
          let y1 = cy + Math.sin(a) * radius;
          let x2 = cx + Math.cos(a + angleStep) * (radius * 1.1);
          let y2 = cy + Math.sin(a + angleStep) * (radius * 1.1);
          lines.push({x1, y1, x2, y2, type: i % 2 === 0 ? 'mountain' : 'valley'});
        }
      }
    }

    // Render lines according to filter
    lines.forEach(l => {
      if (filter !== 'all' && l.type !== filter) return;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', l.x1);
      line.setAttribute('y1', l.y1);
      line.setAttribute('x2', l.x2);
      line.setAttribute('y2', l.y2);
      line.setAttribute('stroke', l.type === 'mountain' ? '#ff7b72' : '#33b3ae');
      line.setAttribute('stroke-width', '1.5');
      if (l.type === 'mountain') {
        line.setAttribute('stroke-dasharray', '6,3');
      }
      creaseSvg.appendChild(line);
    });
  }

  // Modal & SVG Code Export
  btnExportSvg.addEventListener('click', () => {
    svgCodeOutput.value = creaseSvg.outerHTML;
    exportModal.classList.add('active');
  });

  btnCloseModal.addEventListener('click', () => {
    exportModal.classList.remove('active');
  });

  window.addEventListener('click', (e) => {
    if (e.target === exportModal) {
      exportModal.classList.remove('active');
    }
  });

  btnCopySvg.addEventListener('click', () => {
    svgCodeOutput.select();
    navigator.clipboard.writeText(svgCodeOutput.value).then(() => {
      const originalText = btnCopySvg.textContent;
      btnCopySvg.textContent = 'Copied to Clipboard!';
      setTimeout(() => btnCopySvg.textContent = originalText, 2000);
    });
  });

  // Local Storage Logs
  function renderLogs() {
    if (savedLogs.length === 0) {
      logContainer.innerHTML = '<p class="empty-log">No saved origami projects yet. Click \'Save Project Blueprint\' to record current parameters.</p>';
      return;
    }
    logContainer.innerHTML = '';
    savedLogs.forEach((item, index) => {
      const div = document.createElement('div');
      div.className = 'log-item';
      div.innerHTML = `
        <div class="log-item-details">
          <span class="log-title">${item.styleName} (${item.width} ${item.unit})</span>
          <span class="log-meta">Thickness: ${item.thickness} | Area: ${item.area} | Folds: ${item.creases}</span>
        </div>
        <button class="btn text-danger" data-index="${index}">Delete</button>
      `;
      div.querySelector('button').addEventListener('click', () => {
        savedLogs.splice(index, 1);
        localStorage.setItem('aurafold_logs', JSON.stringify(savedLogs));
        renderLogs();
      });
      logContainer.appendChild(div);
    });
  }

  btnSaveLog.addEventListener('click', () => {
    const styleName = foldStyle.options[foldStyle.selectedIndex].text;
    const newItem = {
      styleName,
      width: sheetWidthInput.value,
      unit: unitSystem.value,
      thickness: kpiThickness.textContent,
      area: kpiArea.textContent,
      creases: kpiCreases.textContent,
      date: new Date().toLocaleDateString()
    };
    savedLogs.unshift(newItem);
    if (savedLogs.count > 20) savedLogs.pop();
    localStorage.setItem('aurafold_logs', JSON.stringify(savedLogs));
    renderLogs();
  });

  btnClearLog.addEventListener('click', () => {
    savedLogs = [];
    localStorage.removeItem('aurafold_logs');
    renderLogs();
  });

  btnReset.addEventListener('click', () => {
    paperShape.value = 'square';
    heightGroup.style.display = 'none';
    sheetWidthInput.value = 24;
    sheetHeightInput.value = 30;
    unitSystem.value = 'cm';
    paperCaliperRange.value = 0.08;
    paperCaliperVal.textContent = '0.08 mm';
    commonPapers.value = '0.08';
    foldStyle.value = 'crane';
    maxLayersRange.value = 16;
    maxLayersVal.textContent = '16 layers';
    gridDensityRange.value = 12;
    gridDensityVal.textContent = '12 × 12 Grid';
    updateUnitsUI();
    calculateAndRender();
  });

  // Initial Setup
  updateUnitsUI();
  calculateAndRender();
  renderLogs();
});
