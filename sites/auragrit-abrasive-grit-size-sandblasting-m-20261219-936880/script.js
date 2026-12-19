document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const materialSelect = document.getElementById('material-select');
  const materialHint = document.getElementById('material-hint');
  const objectiveSelect = document.getElementById('objective-select');
  const mediaSelect = document.getElementById('media-select');
  const mediaProperties = document.getElementById('media-properties');
  const gritSizeSelect = document.getElementById('grit-size');
  const nozzlePressureInput = document.getElementById('nozzle-pressure');
  const nozzleSizeSelect = document.getElementById('nozzle-size');
  const surfaceAreaInput = document.getElementById('surface-area');

  // Metrics
  const resCfm = document.getElementById('res-cfm');
  const resHp = document.getElementById('res-hp');
  const resProfile = document.getElementById('res-profile');
  const resProfileMm = document.getElementById('res-profile-mm');
  const resConsumption = document.getElementById('res-consumption');
  const resTotalMedia = document.getElementById('res-total-media');
  const resTime = document.getElementById('res-time');
  const resRate = document.getElementById('res-rate');

  // Boxes
  const diagnosticsBox = document.getElementById('diagnostics-box');
  const ppeList = document.getElementById('ppe-list');
  const lifecycleBox = document.getElementById('lifecycle-box');

  // Buttons & Modal
  const resetBtn = document.getElementById('reset-btn');
  const exportBtn = document.getElementById('export-btn');
  const exportModal = document.getElementById('export-modal');
  const closeModal = document.getElementById('close-modal');
  const reportOutput = document.getElementById('report-output');
  const copyReportBtn = document.getElementById('copy-report-btn');

  // Database definitions
  const materialData = {
    'mild-steel': { hardness: 'Medium (Mohs 4-5)', sensitivity: 'Low. Highly forgiving for abrasive media selection.', risk: 'Flash rust if left unprotected post-blast.' },
    'aluminum': { hardness: 'Soft (Mohs 2.5-3)', sensitivity: 'High! Prone to warping and pitting under high pressure or hard grit.', risk: 'Heat distortion on thin panels; embedded abrasive particles if contaminated.' },
    'stainless': { hardness: 'High (Mohs 6-7)', sensitivity: 'Moderate. Requires stainless steel compatible media to prevent galvanic corrosion.', risk: 'Contamination from carbon steel residue.' },
    'cast-iron': { hardness: 'Medium-High (Mohs 5)', sensitivity: 'Low. Rigid structure tolerates aggressive media well.', risk: 'Trapped grit in porous casting cavities.' },
    'hardwood': { hardness: 'Soft-Variable', sensitivity: 'Very High. Easily gouged by dense or coarse mineral abrasives.', risk: 'Raised grain and fiber tearing.' },
    'fiberglass': { hardness: 'Composite', sensitivity: 'High. Gel coat easily stripped or penetrated.', risk: 'Delamination under excessive heat and pressure.' },
    'glass': { hardness: 'Brittle', sensitivity: 'Extreme.', risk: 'Thermal shock and catastrophic shattering.' }
  };

  const mediaData = {
    'aluminum-oxide': { name: 'Aluminum Oxide', density: 3.9, mohs: 9.0, recycle: 'High (10-15 cycles)', desc: 'Sharp, aggressive angular grain. Fast cutting and ideal for prep.' },
    'glass-beads': { name: 'Glass Beads', density: 2.5, mohs: 5.5, recycle: 'Medium (4-6 cycles)', desc: 'Spherical micro-media producing satin peened finish without dimensional loss.' },
    'walnut-shells': { name: 'Crushed Walnut Shells', density: 1.3, mohs: 3.0, recycle: 'Low-Medium (2-3 cycles)', desc: 'Soft organic media. Strips paint without etching underlying soft substrates.' },
    'silicon-carbide': { name: 'Silicon Carbide', density: 3.2, mohs: 9.5, recycle: 'High (10-12 cycles)', desc: 'Hardest common abrasive. Ultra-fast cutting for ceramics and hard metals.' },
    'steel-grit': { name: 'Steel Grit', density: 7.8, mohs: 8.0, recycle: 'Very High (50+ cycles)', desc: 'Heavy angular metallic grit for heavy industrial blast rooms.' },
    'plastic-media': { name: 'Plastic Media', density: 1.5, mohs: 3.5, recycle: 'Medium (5-8 cycles)', desc: 'Melamine/urea media for aerospace paint stripping without damaging aluminum.' }
  };

  // Nozzle air flow CFM at various orifice sizes and pressures
  // Approximate CFM chart values at standard pressures (PSI)
  const nozzleCfmChart = {
    '2': { 40: 26, 60: 36, 80: 46, 100: 55, 120: 65 },
    '3': { 40: 58, 60: 81, 80: 104, 120: 126 },
    '4': { 40: 102, 60: 143, 80: 182, 100: 224, 120: 265 },
    '5': { 40: 158, 60: 221, 80: 282, 100: 345, 120: 408 },
    '6': { 40: 230, 60: 318, 80: 407, 100: 498, 120: 588 },
    '8': { 40: 410, 60: 570, 80: 730, 100: 890, 120: 1050 }
  };

  function calculateLab() {
    const materialKey = materialSelect.value;
    const objectiveKey = objectiveSelect.value;
    const mediaKey = mediaSelect.value;
    const gritSize = parseInt(gritSizeSelect.value);
    const pressure = parseInt(nozzlepressureInput.value);
    const nozzleKey = nozzleSizeSelect.value;
    const area = parseFloat(surfaceAreaInput.value) || 1;

    // Update descriptions
    const mat = materialData[materialKey];
    materialHint.textContent = `Hardness: ${mat.hardness} | Sensitivity: ${mat.sensitivity}`;

    const med = mediaData[mediaKey];
    mediaProperties.textContent = `Density: ~${med.density} kg/l | Mohs: ${med.mohs} | Recyclability: ${med.recycle}`;

    // CFM Calculation
    const pressureBracket = [40, 60, 80, 100, 120].reduce((prev, curr) => 
      Math.abs(curr - pressure) < Math.abs(prev - pressure) ? curr : prev
    );
    
    const cfmTable = nozzleCfmChart[nozzleKey] || nozzleCfmChart['4'];
    const baseCfm = cfmTable[pressureBracket] || cfmTable[80] || 182;
    const requiredHp = Math.round(baseCfm / 4);

    // Surface Profile calculation (Microns and Mils)
    // Coarser grit (lower number) + higher pressure = deeper profile
    let baseProfileFactor = (250 / gritSize) * (med.mohs / 5) * (pressure / 80);
    if (mediaKey === 'glass-beads' || mediaKey === 'walnut-shells' || mediaKey === 'plastic-media') {
      baseProfileFactor *= 0.3; // peening / non-etching media
    }
    const profileMicrons = Math.round(baseProfileFactor * 10) / 10;
    const profileMils = Math.round((profileMicrons / 25.4) * 100) / 100;

    // Media Consumption (lbs per sq ft)
    // Dependent on media density and grit size
    let consumptionRateSqFt = (med.density * 1.2) * (gritSize > 80 ? 0.7 : 1.2);
    if (objectiveKey === 'heavy-rust') consumptionRateSqFt *= 1.4;
    const totalMediaLbs = Math.round(consumptionRateSqFt * area);

    // Estimated Time & Rate (sq ft per hour)
    // Based on nozzle size and aggressiveness
    let sqFtPerHour = parseInt(nozzleKey) * 18 * (pressure / 80);
    if (objectiveKey === 'heavy-rust') sqFtPerHour *= 0.7;
    if (objectiveKey === 'cleaning') sqFtPerHour *= 1.3;
    
    const totalMinutes = Math.max(1, Math.round((area / sqFtPerHour) * 60));
    const yieldRate = Math.round(sqFtPerHour);

    // Render Metrics
    resCfm.textContent = `${baseCfm} CFM`;
    resHp.textContent = `${requiredHp} HP Compressor Min.`;
    resProfile.textContent = `${profileMils} mil`;
    resProfileMm.textContent = `${profileMicrons} µm anchor profile`;
    resConsumption.textContent = `${Math.round(consumptionRateSqFt * 10) / 10} lbs/sq.ft`;
    resTotalMedia.textContent = `${totalMediaLbs} lbs total estimated`;
    resTime.textContent = `${totalMinutes} min`;
    resRate.textContent = `${yieldRate} sq.ft / hr yield`;

    // Diagnostics and Warnings
    let diagnosticsHTML = '';
    
    // Material safety warning
    if (materialKey === 'aluminum' && (gritSize < 60 || pressure > 90 || mediaKey === 'steel-grit')) {
      diagnosticsHTML += `<div class="diagnostic-item danger"><strong>CRITICAL SUBSTRATE HAZARD:</strong> High pressure or aggressive grit (${med.name}) on Thin Aluminum will cause severe warping, pitting, and structural degradation. Use walnut shells, plastic media, or glass beads at &lt; 60 PSI.</div>`;
    } else if (materialKey === 'glass' && mediaKey !== 'glass-beads' && mediaKey !== 'walnut-shells') {
      diagnosticsHTML += `<div class="diagnostic-item danger"><strong>SHATTER HAZARD:</strong> Hard mineral abrasives will shatter glass substrates instantly. Use soft organic media or specialized etching compounds.</div>`;
    } else {
      diagnosticsHTML += `<div class="diagnostic-item success"><strong>Substrate Compatibility:</strong> Selected media and pressure profile match workpiece parameters safely without unacceptable deformation risk.</div>`;
    }

    // Compressor capacity warning
    diagnosticsHTML += `<div class="diagnostic-item warning"><strong>Air Delivery Requirement:</strong> Ensure your compressor can reliably deliver ${baseCfm} CFM at ${pressure} PSI continuously. A 15% safety buffer (+${Math.round(baseCfm * 0.15)} CFM) is recommended for line losses and moisture separator drops.</div>`;

    // Flash rust warning for steel
    if (materialKey === 'mild-steel' || materialKey === 'cast-iron') {
      diagnosticsHTML += `<div class="diagnostic-item"><strong>Corrosion Warning:</strong> Bare ferrous metal is highly susceptible to flash rust within hours of abrasive blasting in humid environments. Apply primer or rust inhibitor immediately after cleaning.</div>`;
    }

    diagnosticsBox.innerHTML = diagnosticsHTML;

    // PPE List
    let ppeHTML = `
      <li>Approved Type CE positive-pressure blast helmet with continuous supplied air filtration (Grade D breathable air).</li>
      <li>Heavy-duty leather blast gloves (split cowhide or goatskin) to protect hands from abrasive rebound.</li>
      <li>Multi-layer abrasion-resistant leather or heavy canvas blast suit/apron.</li>
      <li>Hearing protection (earplugs or earmuffs rated &gt; NRR 25 dB) due to high nozzle screech noise levels.</li>
      <li>Industrial moisture separator and carbon monoxide (CO) monitor inline with respirator air supply.</li>
    `;
    ppeList.innerHTML = ppeHTML;

    // Lifecycle & Ecology
    let lifecycleHTML = `
      <p>Media Type: <span class="lifecycle-highlight">${med.name}</span></p>
      <p>Recyclability Rating: <span class="lifecycle-highlight">${med.recycle}</span></p>
      <p>Recommended Reclaim Method: ${med.recycle.includes('High') ? 'Magnetic separator (if removing steel/iron scale) or vibrating shaker screen to remove broken fines and paint dust.' : 'Limited reuse; single-pass or low-cycle disposal recommended due to rapid grain breakdown.'}</p>
      <p>Environmental Disposal Note: Spent abrasive containing stripped lead paint, heavy metals, or hazardous coatings must be contained and disposed of in accordance with local environmental waste regulations.</p>
    `;
    lifecycleBox.innerHTML = lifecycleHTML;
  }

  // Event Listeners for live updates
  [materialSelect, objectiveSelect, mediaSelect, gritSizeSelect, nozzlePressureInput, nozzleSizeSelect, surfaceAreaInput].forEach(el => {
    el.addEventListener('input', calculateLab);
    el.addEventListener('change', calculateLab);
  });

  // Reset Button
  resetBtn.addEventListener('click', () => {
    materialSelect.value = 'mild-steel';
    objectiveSelect.value = 'heavy-rust';
    mediaSelect.value = 'aluminum-oxide';
    gritSizeSelect.value = '60';
    nozzlepressureInput.value = '80';
    nozzleSizeSelect.value = '4';
    surfaceAreaInput.value = '50';
    calculateLab();
  });

  // Export Modal
  exportBtn.addEventListener('click', () => {
    const reportText = `=== AURAGRIT SPECIFICATION REPORT ===
Generated: ${new Date().toLocaleString()}

WORKPIECE PARAMETERS:
- Material: ${materialSelect.options[materialSelect.selectedIndex].text}
- Objective: ${objectiveSelect.options[objectiveSelect.selectedIndex].text}
- Surface Area: ${surfaceAreaInput.value} sq. ft

BLASTING SPECIFICATIONS:
- Media Type: ${mediaData[mediaSelect.value].name}
- Grit / Mesh Size: ${gritSizeSelect.value} Mesh
- Nozzle Pressure: ${nozzlepressureInput.value} PSI
- Orifice Size: No. ${nozzleSizeSelect.value}

COMPUTED METRICS:
- Air Consumption: ${resCfm.textContent} (${resHp.textContent})
- Surface Profile: ${resProfile.textContent} (${resProfileMm.textContent})
- Media Consumption Rate: ${resConsumption.textContent}
- Total Estimated Media: ${resTotalMedia.textContent}
- Estimated Time: ${resTime.textContent} (${resRate.textContent})

SAFETY & PPE:
- Positive pressure supplied air helmet (Grade D)
- Heavy leather blast gloves & blast suit
- NRR 25+ hearing protection

========================================`;
    reportOutput.textContent = reportText;
    exportModal.classList.add('active');
  });

  closeModal.addEventListener('click', () => {
    exportModal.classList.remove('active');
  });

  window.addEventListener('click', (e) => {
    if (e.target === exportModal) {
      exportModal.classList.remove('active');
    }
  });

  copyReportBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(reportOutput.textContent).then(() => {
      const originalText = copyReportBtn.textContent;
      copyReportBtn.textContent = 'Copied to Clipboard!';
      setTimeout(() => {
        copyReportBtn.textContent = originalText;
      }, 2000);
    });
  });

  // Initial calculation on load
  calculateLab();
});
