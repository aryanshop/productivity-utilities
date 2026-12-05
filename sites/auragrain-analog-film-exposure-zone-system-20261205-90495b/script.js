document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const filmIsoSelect = document.getElementById('film-iso');
  const meteredEvRange = document.getElementById('metered-ev');
  const evValDisplay = document.getElementById('ev-val');
  const filterFactorSelect = document.getElementById('filter-factor');
  const zonePlacementSelect = document.getElementById('zone-placement');
  const segBtns = document.querySelectorAll('.seg-btn');
  const apertureGroup = document.getElementById('aperture-group');
  const shutterGroup = document.getElementById('shutter-group');
  const targetApertureSelect = document.getElementById('target-aperture');
  const targetShutterSelect = document.getElementById('target-shutter');
  const reciprocityCheckbox = document.getElementById('reciprocity-enabled');

  // Result elements
  const resShutter = document.getElementById('res-shutter');
  const resReciprocity = document.getElementById('res-reciprocity');
  const resAperture = document.getElementById('res-aperture');
  const resDof = document.getElementById('res-dof');
  const resComp = document.getElementById('res-comp');
  const resFilterNote = document.getElementById('res-filter-note');
  const resDev = document.getElementById('res-dev');
  const resGamma = document.getElementById('res-gamma');
  const zoneScaleContainer = document.getElementById('zone-scale');

  // Action buttons
  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');
  const btnLogShot = document.getElementById('btn-log-shot');
  const logTbody = document.getElementById('log-tbody');

  let currentPriority = 'aperture'; // aperture or shutter
  let exposureLogs = [];

  // Zone definitions (0 to 10)
  const zones = [
    { num: 0, name: 'Zone 0', desc: 'Total black, no detail', brightness: '#000000' },
    { num: 1, name: 'Zone I', desc: 'Near black, slight tonality', brightness: '#111111' },
    { num: 2, name: 'Zone II', desc: 'Deep shadow, dark texture', brightness: '#222222' },
    { num: 3, name: 'Zone III', desc: 'Dark materials, bark', brightness: '#444444' },
    { num: 4, name: 'Zone IV', desc: 'Dark foliage, stone', brightness: '#666666' },
    { num: 5, name: 'Zone V', desc: 'Middle gray 18%, skin', brightness: '#888888' },
    { num: 6, name: 'Zone VI', desc: 'Lit skin, pale stone', brightness: '#aaaaaa' },
    { num: 7, name: 'Zone VII', desc: 'Highlights with texture', brightness: '#cccccc' },
    { num: 8, name: 'Zone VIII', desc: 'Bright highlights, snow', brightness: '#e5e5e5' },
    { num: 9, name: 'Zone IX', desc: 'High whites, specular', brightness: '#f2f2f2' },
    { num: 10, name: 'Zone X', desc: 'Pure white light source', brightness: '#ffffff' }
  ];

  // Initialize Zone Scale UI
  function renderZoneScale(activeZoneNum) {
    zoneScaleContainer.innerHTML = '';
    zones.forEach(z => {
      const div = document.createElement('div');
      div.className = `zone-box ${z.num === Number(activeZoneNum) + 5 ? 'active-zone' : ''}`;
      div.style.backgroundColor = z.brightness;
      div.style.color = z.num > 5 ? '#111' : '#fff';
      div.innerHTML = `
        <span class="z-num" style="color: ${z.num > 5 ? '#111' : '#fff'}">Z-${z.num}</span>
        <span class="z-desc" style="color: ${z.num > 5 ? '#333' : '#ccc'}">${z.desc}</span>
      `;
      zoneScaleContainer.appendChild(div);
    });
  }

  // Format shutter speed nicely
  function formatShutter(seconds) {
    if (seconds >= 1) {
      return seconds.toFixed(1) + ' s';
    } else {
      const denom = Math.round(1 / seconds);
      return `1/${denom} s`;
    }
  }

  // Calculate Exposure
  function calculateExposure() {
    const iso = Number(filmIsoSelect.value);
    const evBase = Number(meteredEvRange.value);
    const filterFactor = Number(filterFactorSelect.value);
    const zonePlacement = Number(zonePlacementSelect.value); // -2 to +2

    // Update EV label text description
    let evDesc = 'Bright Sun';
    if (evBase <= -2) evDesc = 'Starlight / Deep Night';
    else if (evBase <= 2) evDesc = 'Indoor / Deep Shade';
    else if (evBase <= 6) evDesc = 'Heavy Overcast / Window Light';
    else if (evBase <= 10) evDesc = 'Open Shade / Cloudy Bright';
    else if (evBase <= 13) evDesc = 'Hazy Sun / Bright Overcast';
    else evDesc = 'Direct Bright Sunlight / Snow';
    evValDisplay.textContent = `Ev ${evBase} (${evDesc})`;

    // Exposure calculation formula:
    // Standard EV at ISO 100 -> Adjust for ISO -> Adjust for Filter Factor -> Adjust for Zone placement
    const isoMultiplier = iso / 100;
    const adjustedEv = evBase + Math.log2(isoMultiplier) + Math.log2(filterFactor) - zonePlacement;

    // Relationship: 2^Ev = (Aperture^2) / ShutterSpeed
    // Let's solve for target priority
    let finalShutter = 0;
    let finalAperture = 5.6;

    if (currentPriority === 'aperture') {
      finalAperture = Number(targetApertureSelect.value);
      // Ev = log2(N^2 / t) => t = N^2 / (2^Ev)
      const apertureSq = Math.pow(finalAperture, 2);
      finalShutter = apertureSq / Math.pow(2, adjustedEv);
    } else {
      finalShutter = Number(targetShutterSelect.value);
      // N = sqrt(2^Ev * t)
      const apertureSq = Math.pow(2, adjustedEv) * finalShutter;
      finalAperture = Math.sqrt(Math.max(0.5, apertureSq));
    }

    // Apply Reciprocity Failure if enabled and shutter > 1 second
    let reciprocityAppliedShutter = finalShutter;
    let reciprocityNote = 'No Reciprocity Shift';
    if (reciprocityenciaEnabled() && finalShutter > 1) {
      // Modified Schwarzschild formula: t_corrected = t^1.3 approx for typical B&W film
      reciprocityAppliedShutter = Math.pow(finalShutter, 1.3);
      reciprocityNote = `Reciprocity Extended (${formatShutter(reciprocityAppliedShutter)})`;
    }

    // Render Shutter & Aperture
    resShutter.textContent = formatShutter(reciprocityAppliedShutter);
    resReciprocity.textContent = reciprocityNote;
    
    // Round aperture to standard stops
    const standardApertures = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32];
    const closestAperture = standardApertures.reduce((prev, curr) => 
      Math.abs(curr - finalAperture) < Math.abs(prev - finalAperture) ? curr : prev
    );
    resAperture.textContent = `f/${closestAperture}`;

    // Depth of field indicator
    if (closestAperture <= 2.8) resDof.textContent = 'Very Shallow DOF (Bokeh)';
    else if (closestAperture <= 5.6) resDof.textContent = 'Moderate DOF (Subject Isolation)';
    else if (closestAperture <= 11) resDof.textContent = 'Deep DOF (Landscape / Street)';
    else resDof.textContent = 'Maximum DOF (Diffraction limit near f/22)';

    // Compensation & Filter info
    const filterStops = Math.log2(filterFactor);
    resComp.textContent = `${zonePlacement >= 0 ? '+' : ''}${zonePlacement} Stops (Zone)`;
    resFilterNote.textContent = filterStops > 0 ? `Filter Factor: ${filterFactor}x (+${filterStops.toFixed(1)} stops)` : 'No Filter Factor Added';

    // Development adjustment based on zone placement
    if (zonePlacement < 0) {
      resDev.textContent = `Push Dev (+${Math.abs(zonePlacement)} Stop / N+${Math.abs(zonePlacement)})`;
      resGamma.textContent = `Expanded Gamma ~${(0.62 + Math.abs(zonePlacement) * 0.1).toFixed(2)}`;
    } else if (zonePlacement > 0) {
      resDev.textContent = `Pull Dev (-${zonePlacement} Stop / N-${zonePlacement})`;
      resGamma.textContent = `Compressed Gamma ~${(0.62 - zonePlacement * 0.08).toFixed(2)}`;
    } else {
      resDev.textContent = 'Normal Development (N)';
      resGamma.textContent = 'Standard Gamma ~0.62';
    }

    // Update Zone Scale visual (Zone V is index 5 + zonePlacement offset)
    renderZoneScale(zonePlacement);
  }

  function reciprocityenciaEnabled() {
    return reciprocityCheckbox.checked;
  }

  // Segmented control switcher
  segBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      segBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentPriority = btn.dataset.priority;
      if (currentPriority === 'aperture') {
        apertureGroup.style.display = 'flex';
        shutterGroup.style.display = 'none';
      } else {
        apertureGroup.style.display = 'none';
        shutterGroup.style.display = 'flex';
      }
      calculateExposure();
    });
  });

  // Event Listeners for inputs
  filmIsoSelect.addEventListener('change', calculateExposure);
  meteredEvRange.addEventListener('input', calculateExposure);
  filterFactorSelect.addEventListener('change', calculateExposure);
  zonePlacementSelect.addEventListener('change', calculateExposure);
  targetApertureSelect.addEventListener('change', calculateExposure);
  targetShutterSelect.addEventListener('change', calculateExposure);
  reciprocityCheckbox.addEventListener('change', calculateExposure);

  // Reset defaults button
  btnReset.addEventListener('click', () => {
    filmIsoSelect.value = '100';
    meteredEvRange.value = '12';
    filterFactorSelect.value = '1';
    zonePlacementSelect.value = '0';
    reciprocityCheckbox.checked = false;
    currentPriority = 'aperture';
    segBtns[0].classList.add('active');
    segBtns[1].classList.remove('active');
    apertureGroup.style.display = 'flex';
    shutterGroup.style.display = 'none';
    targetApertureSelect.value = '5.6';
    calculateExposure();
  });

  // Log current exposure shot
  btnLogShot.addEventListener('click', () => {
    const iso = filmIsoSelect.value;
    const aperture = resAperture.textContent;
    const shutter = resShutter.textContent;
    const zone = zonePlacementSelect.options[zonePlacementSelect.selectedIndex].text;
    const note = prompt('Enter scene note or description for this exposure:', 'Landscape shot #1') || 'Untitled Scene';

    exposureLogs.unshift({
      iso: `ISO ${iso}`,
      aperture,
      shutter,
      zone,
      note
    });

    renderLogTable();
  });

  function renderLogTable() {
    if (exposureLogs.length === 0) {
      logTbody.innerHTML = '<tr class="empty-row"><td colspan="6">No exposures logged yet. Click \'Log Current Exposure\' to record your setup.</td></tr>';
      return;
    }

    logTbody.innerHTML = '';
    exposureLogs.forEach((item, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${exposureLogs.length - index}</td>
        <td>${item.iso}</td>
        <td>${item.aperture}</td>
        <td>${item.shutter}</td>
        <td>${item.zone}</td>
        <td>${item.note}</td>
      `;
      logTbody.appendChild(tr);
    });
  }

  // Export session log as text file download
  btnExport.addEventListener('click', () => {
    if (exposureLogs.length === 0) {
      alert('No exposures logged to export.');
      return;
    }

    let content = 'AURA GRAIN - ANALOG EXPOSURE LOG\n================================\n\n';
    exposureLogs.forEach((item, index) => {
      content += `Shot #${exposureLogs.length - index}\n`;
      content += `Film ISO: ${item.iso}\n`;
      content += `Aperture: ${item.aperture}\n`;
      content += `Shutter Speed: ${item.shutter}\n`;
      content += `Placement: ${item.zone}\n`;
      content += `Scene Note: ${item.note}\n`;
      content += '--------------------------------\n';
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AuraGrain_Exposure_Log_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Initial calculation on load
  calculateExposure();
});
