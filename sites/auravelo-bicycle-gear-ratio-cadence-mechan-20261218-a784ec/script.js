document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const selectWheel = document.getElementById('select-wheel');
  const customWheelWrap = document.getElementById('custom-wheel-wrap');
  const inputCustomCirc = document.getElementById('input-custom-circ');
  const inputChainrings = document.getElementById('input-chainrings');
  const inputCrank = document.getElementById('input-crank');
  const inputCassette = document.getElementById('input-cassette');
  const inputCadence = document.getElementById('input-cadence');
  const selectUnits = document.getElementById('select-units');
  const inputNotes = document.getElementById('input-notes');

  const valLowRatio = document.getElementById('val-low-ratio');
  const valLowInches = document.getElementById('val-low-inches');
  const valHighRatio = document.getElementById('val-high-ratio');
  const valHighInches = document.getElementById('val-high-inches');
  const valGearRange = document.getElementById('val-gear-range');
  const valTargetSpeed = document.getElementById('val-target-speed');
  const valSpeedUnit = document.getElementById('val-speed-unit');

  const gearCanvas = document.getElementById('gearCanvas');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabInches = document.getElementById('tab-matrix-inches');
  const tabDevelopment = document.getElementById('tab-matrix-development');
  const tabSpeed = document.getElementById('tab-matrix-speed');
  const jumpContainer = document.getElementById('jump-analysis-container');

  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');

  // Helper: parse number array from comma-separated string
  function parseNumberList(str) {
    return str.split(',')
      .map(s => parseFloat(s.trim()))
      .filter(n => !isNaN(n) && n > 0)
      .sort((a, b) => a - b);
  }

  // Calculate circumference in mm
  function getCircumference() {
    if (selectWheel.value === 'custom') {
      return parseFloat(inputCustomCirc.value) || 2136;
    }
    return parseFloat(selectWheel.value) || 2136;
  }

  // Main calculation engine
  function computeDrivetrain() {
    const circMm = getCircumference();
    const circM = circMm / 1000;
    const circInches = circMm / 25.4;

    // Chainrings descending or ascending? Let's sort descending (largest to smallest)
    const rings = parseNumberList(inputChainrings.value).sort((a, b) => b - a);
    // Cassette cogs sorted ascending (smallest cog to largest cog)
    const cogs = parseNumberList(inputCassette.value).sort((a, b) => a - b);
    const cadence = parseFloat(inputCadence.value) || 90;
    const unitMode = selectUnits.value;

    if (rings.length === 0 || cogs.length === 0) {
      return;
    }

    let minRatio = Infinity;
    let maxRatio = -Infinity;
    let minDetails = '';
    let maxDetails = '';

    let allInches = [];

    // Calculate gear inches: (Chainring / Cog) * Wheel Diameter in inches
    // Wheel diameter in inches = circInches / PI
    const wheelDiaInches = circInches / Math.PI;

    rings.forEach(ring => {
      cogs.forEach(cog => {
        const ratio = ring / cog;
        const inches = ratio * wheelDiaInches;
        const development = (ring / cog) * circM;

        allInches.push({ ring, cog, ratio, inches, development });

        if (ratio < minRatio) {
          minRatio = ratio;
          minDetails = `${ring}T / ${cog}T (${inches.toFixed(1)}")`;
        }
        if (ratio > maxRatio) {
          maxRatio = ratio;
          maxDetails = `${ring}T / ${cog}T (${inches.toFixed(1)}")`;
        }
      });
    });

    const gearRange = ((maxRatio / minRatio) * 100).toFixed(0) + '%';

    // Target speed calculation (Top gear at target cadence)
    const topRing = rings[0];
    const topCog = cogs[0]; // smallest cog
    const topDevelopment = (topRing / topCog) * circM; // meters per pedal rev

    // meters per minute = topDevelopment * cadence
    // km/h = meters per minute * 60 / 1000
    let speedVal = 0;
    let speedUnitLabel = '';
    
    const metersPerMin = topDevelopment * cadence;
    if (unitMode === 'kmh') {
      speedVal = (metersPerMin * 60) / 1000;
      speedUnitLabel = `km/h (Top Gear @ ${cadence}rpm)`;
    } else if (unitMode === 'mph') {
      speedVal = ((metersPerMin * 60) / 1609.344);
      speedUnitLabel = `mph (Top Gear @ ${cadence}rpm)`;
    } else {
      speedVal = metersPerMin / 60;
      speedUnitLabel = `m/s (Top Gear @ ${cadence}rpm)`;
    }

    // Update summary metrics
    valLowRatio.textContent = minRatio.toFixed(2);
    valLowInches.textContent = minDetails;
    valHighRatio.textContent = maxRatio.toFixed(2);
    valHighInches.textContent = maxDetails;
    valGearRange.textContent = gearRange;
    valTargetSpeed.textContent = speedVal.toFixed(1);
    valSpeedUnit.textContent = speedUnitLabel;

    // Render tables
    renderTable('table-gear-inches', rings, cogs, wheelDiaInches, 'inches');
    renderTable('table-development', rings, cogs, circM, 'development');
    renderTable('table-speed', rings, cogs, { circM, cadence, unitMode }, 'speed');

    // Render Jump Analysis
    renderJumpAnalysis(cogs);

    // Render Canvas Visualization
    renderCanvas(allInches, rings, cogs);
  }

  function renderTable(tableId, rings, cogs, param, type) {
    const table = document.getElementById(tableId);
    const theadTr = table.querySelector('thead tr');
    const tbody = table.querySelector('tbody');

    // Build header
    let headerHtml = '<th>Ring \ Cog</th>';
    cogs.forEach(cog => {
      headerHtml += `<th>${cog}T</th>`;
    });
    theadTr.innerHTML = headerHtml;

    // Build body
    let bodyHtml = '';
    rings.forEach(ring => {
      bodyHtml += `<tr><td><strong>${ring}T</strong></td>`;
      cogs.forEach(cog => {
        let val = 0;
        if (type === 'inches') {
          val = ((ring / cog) * param).toFixed(1) + '"';
        } else if (type === 'development') {
          val = ((ring / cog) * param).toFixed(2) + 'm';
        } else if (type === 'speed') {
          const metersPerMin = (ring / cog) * param.circM * param.cadence;
          if (param.unitMode === 'kmh') {
            val = ((metersPerMin * 60) / 1000).toFixed(1);
          } else if (param.unitMode === 'mph') {
            val = ((metersPerMin * 60) / 1609.344).toFixed(1);
          } else {
            val = (metersPerMin / 60).toFixed(1);
          }
        }
        bodyHtml += `<td>${val}</td>`;
      });
      bodyHtml += `</tr>`;
    });
    tbody.innerHTML = bodyHtml;
  }

  function renderJumpAnalysis(cogs) {
    jumpContainer.innerHTML = '';
    if (cogs.length < 2) {
      jumpContainer.innerHTML = '<p class="subtitle">Add at least 2 cogs for jump analysis.</p>';
      return;
    }

    for (let i = 0; i < cogs.length - 1; i++) {
      const c1 = cogs[i];
      const c2 = cogs[i+1];
      // percentage difference between consecutive cogs
      const diff = Math.abs(((c2 - c1) / c1) * 100);
      
      let statusClass = 'optimal';
      let statusText = 'Optimal Step';
      if (diff < 7) {
        statusClass = 'tight';
        statusText = 'Very Tight';
      } else if (diff > 15) {
        statusClass = 'wide';
        statusText = 'Large Gap';
      }

      const card = document.createElement('div');
      card.className = 'jump-card';
      card.innerHTML = `
        <span class="jump-title">Cog ${c1}T &rarr; ${c2}T</span>
        <span class="jump-val">+${diff.toFixed(1)}%</span>
        <span class="jump-status ${statusClass}">${statusText}</span>
      `;
      jumpContainer.appendChild(card);
    }
  }

  function renderCanvas(allInches, rings, cogs) {
    const canvas = gearCanvas;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Background grid
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(50, height - 30);
    ctx.lineTo(width - 20, height - 30);
    ctx.moveTo(50, 20);
    ctx.lineTo(50, height - 30);
    ctx.stroke();

    if (allInches.length === 0) return;

    const maxInches = Math.max(...allInches.map(i => i.inches)) * 1.1;

    // Draw Y axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px system-ui';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const val = (maxInches / 4) * i;
      const y = (height - 30) - ((height - 50) / 4) * i;
      ctx.fillText(val.toFixed(0) + '"', 42, y + 3);
      
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(50, y);
      ctx.lineTo(width - 20, y);
      ctx.stroke();
    }

    // Plot points for each chainring
    const colors = ['#38bdf8', '#f43f5e', '#10b981', '#f59e0b'];

    rings.forEach((ring, ringIdx) => {
      const ringData = allInches.filter(i => i.ring === ring);
      const color = colors[ringIdx % colors.length];

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      ringData.forEach((item, idx) => {
        // X position based on cog index
        const cogIdx = cogs.indexOf(item.cog);
        const x = 50 + ((width - 70) / (cogs.length > 1 ? cogs.length - 1 : 1)) * cogIdx;
        const y = (height - 30) - ((height - 50) / maxInches) * item.inches;

        if (idx === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        // Draw point circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.stroke();
    });

    // Draw X axis cog labels
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    cogs.forEach((cog, idx) => {
      const x = 50 + ((width - 70) / (cogs.length > 1 ? cogs.length - 1 : 1)) * idx;
      ctx.fillText(cog + 'T', x, height - 12);
    });
  }

  // Event Listeners
  selectWheel.addEventListener('change', () => {
    if (selectWheel.value === 'custom') {
      customWheelWrap.style.display = 'block';
    } else {
      customWheelWrap.style.display = 'none';
    }
    computeDrivetrain();
  });

  [inputCustomCirc, inputChainrings, inputCrank, inputCassette, inputCadence, selectUnits, inputNotes].forEach(el => {
    el.addEventListener('input', computeDrivetrain);
    el.addEventListener('change', computeDrivetrain);
  });

  // Tab switching
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const targetTab = btn.getAttribute('data-tab');
      tabInches.style.display = targetTab === 'matrix-inches' ? 'block' : 'none';
      tabDevelopment.style.display = targetTab === 'matrix-development' ? 'block' : 'none';
      tabSpeed.style.display = targetTab === 'matrix-speed' ? 'block' : 'none';
    });
  });

  // Reset button
  btnReset.addEventListener('click', () => {
    selectWheel.value = '2136';
    customWheelWrap.style.display = 'none';
    inputCustomCirc.value = '2136';
    inputChainrings.value = '50, 34';
    inputCrank.value = '172.5';
    inputCassette.value = '11, 12, 13, 14, 16, 18, 21, 24, 28, 32, 36';
    inputCadence.value = '90';
    selectUnits.value = 'kmh';
    inputNotes.value = 'Endurance Road Setup (Compact 50/34 x 11-36)';
    computeDrivetrain();
  });

  // Export JSON
  btnExport.addEventListener('click', () => {
    const exportData = {
      title: inputNotes.value,
      wheelCircumferenceMm: getCircumference(),
      chainrings: parseNumberList(inputChainrings.value),
      cassette: parseNumberList(inputCassette.value),
      crankarmMm: parseFloat(inputCrank.value),
      cadenceRpm: parseFloat(inputCadence.value),
      speedUnit: selectUnits.value,
      timestamp: new Date().toISOString()
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "auravelo-drivetrain-setup.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });

  // Initial run
  computeDrivetrain();
});
