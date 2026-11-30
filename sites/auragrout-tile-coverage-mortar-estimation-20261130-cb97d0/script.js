document.addEventListener('DOMContentLoaded', () => {
  const areaWidthInput = document.getElementById('areaWidth');
  const unitWidthSelect = document.getElementById('unitWidth');
  const areaHeightInput = document.getElementById('areaHeight');
  const unitHeightSelect = document.getElementById('unitHeight');
  const shapeTypeSelect = document.getElementById('shapeType');
  const subDimensionsGroup = document.getElementById('subDimensionsGroup');
  const subWidthInput = document.getElementById('subWidth');
  const subHeightInput = document.getElementById('subHeight');

  const tileWidthInput = document.getElementById('tileWidth');
  const unitTileWSelect = document.getElementById('unitTileW');
  const tileLengthInput = document.getElementById('tileLength');
  const unitTileLSelect = document.getElementById('unitTileL');
  const groutWidthSelect = document.getElementById('groutWidth');
  const wasteFactorSelect = document.getElementById('wasteFactor');
  const trowelSizeSelect = document.getElementById('trowelSize');
  const tilesPerBoxInput = document.getElementById('tilesPerBox');
  const boxPriceInput = document.getElementById('boxPrice');

  const resNetArea = document.getElementById('resNetArea');
  const resTotalArea = document.getElementById('resTotalArea');
  const resTileCount = document.getElementById('resTileCount');
  const resBoxesCount = document.getElementById('resBoxesCount');
  const resMortarBags = document.getElementById('resMortarBags');
  const resGroutWeight = document.getElementById('resGroutWeight');
  const resTotalCost = document.getElementById('resTotalCost');

  const btnReset = document.getElementById('btnReset');
  const btnExport = document.getElementById('btnExport');
  const canvas = document.getElementById('blueprintCanvas');
  const ctx = canvas.getContext('2d');

  function convertToFeet(val, unit) {
    const num = parseFloat(val) || 0;
    switch (unit) {
      case 'in': return num / 12;
      case 'm': return num * 3.28084;
      case 'cm': return num * 0.0328084;
      case 'mm': return num * 0.00328084;
      case 'ft':
      default: return num;
    }
  }

  function convertToInches(val, unit) {
    const num = parseFloat(val) || 0;
    switch (unit) {
      case 'ft': return num * 12;
      case 'm': return num * 39.3701;
      case 'cm': return num * 0.393701;
      case 'mm': return num * 0.0393701;
      case 'in':
      default: return num;
    }
  }

  function calculate() {
    const wVal = parseFloat(areaWidthInput.value) || 0;
    const hVal = parseFloat(areaHeightInput.value) || 0;
    const wUnit = unitWidthSelect.value;
    const hUnit = unitHeightSelect.value;

    let widthFt = convertToFeet(wVal, wUnit);
    let heightFt = convertToFeet(hVal, hUnit);
    let netAreaSqFt = widthFt * heightFt;

    if (shapeTypeSelect.value === 'subtract') {
      subDimensionsGroup.style.display = 'flex';
      const subW = parseFloat(subWidthInput.value) || 0;
      const subH = parseFloat(subHeightInput.value) || 0;
      let subAreaFt = convertToFeet(subW, wUnit) * convertToFeet(subH, hUnit);
      netAreaSqFt = Math.max(0, netAreaSqFt - subAreaFt);
    } else {
      subDimensionsGroup.style.display = 'none';
    }

    const tileWIn = convertToInches(tileWidthInput.value, unitTileWSelect.value);
    const tileLIn = convertToInches(tileLengthInput.value, unitTileLSelect.value);
    const groutIn = parseFloat(groutWidthSelect.value);
    const wasteRate = parseFloat(wasteFactorSelect.value);
    const trowelNotch = parseFloat(trowelSizeSelect.value);
    const perBox = parseInt(tilesPerBoxInput.value) || 10;
    const priceBox = parseFloat(boxPriceInput.value) || 0;

    const totalAreaSqFt = netAreaSqFt * (1 + wasteRate);

    let tileAreaSqIn = (tileWIn + groutIn) * (tileLIn + groutIn);
    let tileCountNet = tileAreaSqIn > 0 ? (netAreaSqFt * 144) / tileAreaSqIn : 0;
    let tileCountTotal = Math.ceil(tileCountNet * (1 + wasteRate));

    let boxes = Math.ceil(tileCountTotal / perBox);
    let totalCost = boxes * priceBox;

    // Mortar estimation: typical coverage ~ 90 sq ft per 50lb bag for 1/4" trowel, scales with notch size
    let baseCoveragePerBag = 90;
    if (trowelNotch === 0.25) baseCoveragePerBag = 110;
    else if (trowelNotch === 0.375) baseCoveragePerBag = 80;
    else if (trowelNotch === 0.5) baseCoveragePerBag = 55;
    else if (trowelNotch === 0.75) baseCoveragePerBag = 40;

    let mortarBags = Math.ceil(totalAreaSqFt / baseCoveragePerBag);

    // Grout estimation: formula approximation based on tile dimensions, thickness, and joint width
    // Weight (lbs) = (Length + Width) * Thickness * Joint * Length * density factor
    let tileThickIn = 0.375; // default approximation
    let groutLbPerSqFt = ((tileWIn + tileLIn) * tileWIn * tileLIn > 0) ? 
      (((tileWIn + tileLIn) * (tileWIn * tileLIn > 0 ? 1 : 1) * groutIn * tileThickIn * 0.05) / (tileWIn * tileLIn)) * netAreaSqFt : 0;
    let groutWeightTotal = Math.max(1, Math.ceil(netAreaSqFt * 0.25 * (groutIn / 0.125)));

    // Render results
    resNetArea.textContent = netAreaSqFt.toFixed(2) + ' sq ft';
    resTotalArea.textContent = totalAreaSqFt.toFixed(2) + ' sq ft';
    resTileCount.textContent = tileCountTotal.toLocaleString();
    resBoxesCount.textContent = boxes + ' boxes (' + (boxes * perBox) + ' tiles)';
    resMortarBags.textContent = mortarBags + ' bags (50 lb)';
    resGroutWeight.textContent = groutWeightTotal + ' lbs';
    resTotalCost.textContent = '$' + totalCost.toFixed(2);

    drawBlueprint(widthFt, heightFt, tileWIn, tileLIn, groutIn);
  }

  function draw(wFt, hFt, tWIn, tLIn, gIn) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const pad = 30;
    const availW = canvas.width - pad * 2;
    const availH = canvas.height - pad * 2;

    let aspect = wFt / (hFt || 1);
    let drawW = availW;
    let drawH = drawW / aspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * aspect;
    }

    const startX = (canvas.width - drawW) / 2;
    const startY = (canvas.height - drawH) / 2;

    // Background blueprint area
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(startX, startY, drawW, drawH);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(startX, startY, drawW, drawH);

    // Draw tile grid simulation
    let tileW Ft = tWIn / 12;
    let tileLFt = tLIn / 12;
    if (tileWFt <= 0 || tileLFt <= 0) return;

    let cols = Math.ceil(wFt / tileWFt);
    let rows = Math.ceil(hFt / tileLFt);

    let cellW = drawW / cols;
    let cellH = drawH / rows;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1, gIn * 2);
    ctx.fillStyle = '#334155';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let tx = startX + c * cellW;
        let ty = startY + r * cellH;
        ctx.fillRect(tx + 1, ty + 1, cellW - 2, cellH - 2);
        ctx.strokeRect(tx, ty, cellW, cellH);
      }
    }

    // Dimension label overlay
    ctx.fillStyle = '#f8fafc';
    ctx.font = '12px sans-serif';
    ctx.fillText(`${wFt.toFixed(1)} ft`, startX + drawW / 2 - 20, startY - 10);
    ctx.save();
    ctx.translate(startX - 15, startY + drawH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`${hFt.toFixed(1)} ft`, -20, 0);
    ctx.restore();
  }

  function drawBlueprint(wFt, hFt, tWIn, tLIn, gIn) {
    if (wFt <= 0 || hFt <= 0) return;
    draw(wFt, hFt, tWIn, tLIn, gIn);
  }

  btnReset.addEventListener('click', () => {
    areaWidthInput.value = '12';
    unitWidthSelect.value = 'ft';
    areaHeightInput.value = '10';
    unitHeightSelect.value = 'ft';
    shapeTypeSelect.value = 'rectangle';
    subWidthInput.value = '3';
    subHeightInput.value = '7';
    tileWidthInput.value = '12';
    unitTileWSelect.value = 'in';
    tileLengthInput.value = '12';
    unitTileLSelect.value = 'in';
    groutWidthSelect.value = '0.125';
    wasteFactorSelect.value = '0.10';
    trowelSizeSelect.value = '0.375';
    tilesPerBoxInput.value = '10';
    boxPriceInput.value = '45.00';
    calculate();
  });

  btnExport.addEventListener('click', () => {
    const report = `=== AURA-GROUT ESTIMATION REPORT ===
Net Surface Area: ${resNetArea.textContent}
Total Area (with waste): ${resTotalArea.textContent}
Total Tiles Required: ${resTileCount.textContent}
Boxes to Purchase: ${resBoxesCount.textContent}
Thin-set Mortar: ${resMortarBags.textContent}
Grout Estimate: ${resGroutWeight.textContent}
Estimated Material Cost: ${resTotalCost.textContent}
====================================`;
    
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'AuraGrout_Estimation_Report.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  const inputs = document.querySelectorAll('input, select');
  inputs.forEach(input => {
    input.addEventListener('input', calculate);
    input.addEventListener('change', calculate);
  });

  calculate();
});
