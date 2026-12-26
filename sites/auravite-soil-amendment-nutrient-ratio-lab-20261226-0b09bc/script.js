// AuraVite Organic Amendment Database & Calculation Laboratory

const AMENDMENTS_DB = {
  blood_meal: { name: "Blood Meal", n: 12, p: 0, k: 0, speed: "fast", phImpact: "acidifying", type: "organic" },
  feather_meal: { name: "Feather Meal", n: 13, p: 0, k: 0, speed: "slow", phImpact: "neutral", type: "organic" },
  bone_meal: { name: "Bone Meal", n: 3, p: 15, k: 0, speed: "medium", phImpact: "alkaline", type: "mineral/organic" },
  fish_bone_meal: { name: "Fish Bone Meal", n: 4, p: 16, k: 0, speed: "medium", phImpact: "neutral", type: "organic" },
  kelp_meal: { name: "Kelp Meal (Ascophyllum)", n: 1, p: 0.2, k: 2, speed: "medium", phImpact: "alkaline", type: "organic" },
  greensand: { name: "Greensand", n: 0, p: 0.1, k: 3, speed: "slow", phImpact: "neutral", type: "mineral" },
  alfalfa_meal: { name: "Alfalfa Meal", n: 3, p: 1, k: 2, speed: "medium", phImpact: "neutral", type: "organic" },
  wood_ash: { name: "Wood Ash", n: 0, p: 1, k: 7, speed: "fast", phImpact: "strongly alkaline", type: "mineral" },
  colombian_rock_phosphate: { name: "Rock Phosphate", n: 0, p: 30, k: 0, speed: "slow", phImpact: "neutral", type: "mineral" },
  potassium_sulfate: { name: "Sulfate of Potash (SOP)", n: 0, p: 0, k: 50, speed: "fast", phImpact: "slightly acidifying", type: "mineral" },
  worm_castings: { name: "Worm Castings", n: 1.5, p: 1.5, k: 1, speed: "balanced", phImpact: "neutral", type: "organic" },
  compost_aged: { name: "Aged Compost (General)", n: 1.5, p: 1, k: 1.5, speed: "balanced", phImpact: "neutral", type: "organic" }
};

// Active user state stored in local storage if available
let userAmendments = [
  { id: "compost_aged", qty: 25, unit: "lbs" },
  { id: "blood_meal", qty: 0.5, unit: "lbs" },
  { id: "bone_meal", qty: 1, unit: "lbs" },
  { id: "kelp_meal", qty: 0.75, unit: "lbs" }
];

// DOM Elements
const bedTypeSelect = document.getElementById('bed-type');
const dimRect = document.getElementById('dim-rect');
const dimCircle = document.getElementById('dim-circle');
const dimContainer = document.getElementById('dim-container');
const dimInground = document.getElementById('dim-inground');

const bedLengthInput = document.getElementById('bed-length');
const bedWidthInput = document.getElementById('bed-width');
const bedDepthInput = document.getElementById('bed-depth');
const circleDiameterInput = document.getElementById('circle-diameter');
const circleDepthInput = document.getElementById('circle-depth');
const containerCountInput = document.getElementById('container-count');
const containerGallonsInput = document.getElementById('container-gallons');
const ingroundSqftInput = document.getElementById('inground-sqft');
const amendmentDepthInput = document.getElementById('amendment-depth');

const valSoilCuft = document.getElementById('val-soil-cuft');
const valSoilGal = document.getElementById('val-soil-gal');
const valSoilL = document.getElementById('val-soil-L');

const cropProfileSelect = document.getElementById('crop-profile');
const customTargetsBox = document.getElementById('custom-targets');
const targetNInput = document.getElementById('target-n');
const targetPInput = document.getElementById('target-p');
const targetKInput = document.getElementById('target-k');

const selectAmendmentAdd = document.getElementById('select-amendment-add');
const btnAddAmendment = document.getElementById('btn-add-amendment');
const amendmentsTbody = document.getElementById('amendments-tbody');
const emptyAmendmentsDiv = document.getElementById('empty-amendments');

const valTotalNWeight = document.getElementById('val-total-n-weight');
const valTotalPWeight = document.getElementById('val-total-p-weight');
const valTotalKWeight = document.getElementById('val-total-k-weight');
const barN = document.getElementById('bar-n');
const barP = document.getElementById('bar-p');
const barK = document.getElementById('bar-k');
const valNPct = document.getElementById('val-n-pct');
const valPPct = document.getElementById('val-p-pct');
const valKPct = document.getElementById('val-k-pct');

const valNpkRatio = document.getElementById('val-npk-ratio');
const valRatioStatus = document.getElementById('val-ratio-status');
const valTotalWt = document.getElementById('val-total-wt');
const valRateCuft = document.getElementById('val-rate-cuft');
const valPhShift = document.getElementById('val-ph-shift');
const valReleaseSpeed = document.getElementById('val-release-speed');

const timelineFast = document.getElementById('timeline-fast');
const timelineMedium = document.getElementById('timeline-medium');
const timelineSlow = document.getElementById('timeline-slow');

const btnReset = document.getElementById('btn-reset');
const btnExport = document.getElementById('btn-export');
const exportModal = document.getElementById('export-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCopyClipboard = document.getElementById('btn-copy-clipboard');
const exportTextarea = document.getElementById('export-textarea');

// Initialize App
function initApp() {
  populateAmendmentDropdown();
  setupEventListeners();
  calculateSoilAndAmendments();
}

function populateAmendmentDropdown() {
  selectAmendmentAdd.innerHTML = '<option value="" disabled selected>-- Select Amendment to Add --</option>';
  for (const [key, item] of Object.entries(AMENDMENTS_DB)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = `${item.name} (N:${item.n}% P:${item.p}% K:${item.k}%)`;
    selectAmendmentAdd.appendChild(opt);
  }
}

function setupEventListeners() {
  bedTypeSelect.addEventListener('change', handleBedTypeChange);
  
  const inputs = document.querySelectorAll('.control-column input');
  inputs.forEach(input => {
    input.addEventListener('input', calculateSoilAndAmendments);
  });

  cropProfileSelect.addEventListener('change', () => {
    if (cropProfileSelect.value === 'custom') {
      customTargetsBox.style.display = 'block';
    } else {
      customTargetsBox.style.display = 'none';
    }
    calculateSoilAndAmendments();
  });

  targetNInput.addEventListener('input', calculateSoilAndAmendments);
  targetPInput.addEventListener('input', calculateSoilAndAmendments);
  targetKInput.addEventListener('input', calculateSoilAndAmendments);

  btnAddAmendment.addEventListener('click', () => {
    const selectedKey = selectAmendmentAdd.value;
    if (!selectedKey) return;
    
    // Check if already in userAmendments
    const existing = userAmendments.find(a => a.id === selectedKey);
    if (!existing) {
      userAmendments.push({ id: selectedKey, qty: 1, unit: 'lbs' });
      calculateSoilAndAmendments();
    }
    selectAmendmentAdd.value = '';
  });

  btnReset.addEventListener('click', () => {
    if (confirm('Reset all soil bed dimensions and amendment formulas?')) {
      userAmendments = [
        { id: 'compost_aged', qty: 10, unit: 'lbs' }
      ];
      bedTypeSelect.value = 'rectangular';
      bedLengthInput.value = 8;
      bedWidthInput.value = 4;
      bedDepthInput.value = 10;
      cropProfileSelect.value = 'fruiting';
      customTargetsBox.style.display = 'none';
      handleBedTypeChange();
      calculateSoilAndAmendments();
    }
  });

  btnExport.addEventListener('click', openExportModal);
  btnCloseModal.addEventListener('click', () => exportModal.style.display = 'none');
  btnCopyClipboard.addEventListener('click', copyExportText);
  
  // Presets buttons
  document.querySelectorAll('.btn-preset').forEach(btn => {
    btn.addEventListener('click', (e) => {
      loadPreset(e.target.getAttribute('data-preset'));
    });
  });
}

function handleBedTypeChange() {
  const val = bedTypeSelect.value;
  dimRect.style.display = val === 'rectangular' ? 'block' : 'none';
  dimCircle.style.display = val === 'circular' ? 'block' : 'none';
  dimContainer.style.display = val === 'container' ? 'block' : 'none';
  dimInground.style.display = val === 'inground' ? 'block' : 'none';
  calculateSoilAndAmendments();
}

function calculateSoilVolumeCuFt() {
  const type = bedTypeSelect.value;
  let cuFt = 0;
  
  if (type === 'rectangular') {
    const l = parseFloat(bedLengthInput.value) || 0;
    const w = parseFloat(bedWidthInput.value) || 0;
    const dInches = parseFloat(bedDepthInput.value) || 0;
    cuFt = l * w * (dInches / 12);
  } else if (type === 'circular') {
    const diam = parseFloat(circleDiameterInput.value) || 0;
    const dInches = parseFloat(circleDepthInput.value) || 0;
    const radius = diam / 2;
    const sqFt = Math.PI * Math.pow(radius, 2);
    cuFt = sqFt * (dInches / 12);
  } else if (type === 'container') {
    const count = parseFloat(containerCountInput.value) || 0;
    const galPerPot = parseFloat(containerGallonsInput.value) || 0;
    const totalGallons = count * galPerPot;
    cuFt = totalGallons / 7.48052;
  } else if (type === 'inground') {
    const sqft = parseFloat(ingroundSqftInput.value) || 0;
    const dInches = parseFloat(amendmentDepthInput.value) || 0;
    cuFt = sqft * (dInches / 12);
  }
  return Math.max(0, cuFt);
}

function convertToPounds(qty, unit) {
  if (isNaN(qty)) return 0;
  switch (unit) {
    case 'lbs': return qty;
    case 'oz': return qty / 16;
    case 'cups': return qty * 0.35; // approximate dry weight density for meals/minerals
    case 'grams': return qty * 0.00220462;
    default: return qty;
  }
}

function calculateSoilAndAmendments() {
  const cuFt = calculateSoilVolumeCuFt();
  const gallons = cuFt * 7.48052;
  const liters = cuFt * 28.3168;

  valSoilCuft.textContent = `${cuFt.toFixed(2)} cu ft`;
  valSoilGal.textContent = `${gallons.toFixed(1)} gal`;
  valSoilL.textContent = `${liters.toFixed(0)} L`;

  // Render amendments table
  renderAmendmentsTable();

  // Calculate nutrient weights
  let totalWeightLbs = 0;
  let totalNLbs = 0;
  let totalPLbs = 0;
  let totalKLbs = 0;
  let speedCounts = { fast: 0, medium: 0, slow: 0 };
  let phScores = [];

  userAmendments.forEach(item => {
    const dbItem = AMENDMENTS_DB[item.id];
    if (!dbItem) return;
    const wtLbs = convertToPounds(item.qty, item.unit);
    totalWeightLbs += wtLbs;
    
    totalNLbs += wtLbs * (dbItem.n / 100);
    totalPLbs += wtLbs * (dbItem.p / 100);
    totalKLbs += wtLbs * (dbItem.k / 100);

    speedCounts[dbItem.speed] = (speedCounts[dbItem.speed] || 0) + wtLbs;

    if (dbItem.phImpact.includes('acidifying')) phScores.push(-1 * wtLbs);
    if (dbItem.phImpact.includes('alkaline')) phScores.push(1 * wtLbs);
  });

  // Percentages
  const pctN = totalWeightLbs > 0 ? (totalNLbs / totalWeightLbs) * 100 : 0;
  const pctP = totalWeightLbs > 0 ? (totalPLbs / totalWeightLbs) * 100 : 0;
  const pctK = totalWeightLbs > 0 ? (totalKLbs / totalWeightLbs) * 100 : 0;

  valTotalNWeight.textContent = `${totalNLbs.toFixed(3)} lbs`;
  valTotalPWeight.textContent = `${totalPLbs.toFixed(3)} lbs`;
  valTotalKWeight.textContent = `${totalKLbs.toFixed(3)} lbs`;

  // Bar max scale formatting (cap display at 15% for visual clarity)
  barN.style.width = `${Math.min(100, (pctN / 12) * 100)}%`;
  barP.style.width = `${Math.min(100, (pctP / 12) * 100)}%`;
  barK.style.width = `${Math.min(100, (pctK / 12) * 100)}%`;

  valNPct.textContent = `${pctN.toFixed(2)}% of total blend weight`;
  valPPct.textContent = `${pctP.toFixed(2)}% of total blend weight`;
  valKPct.textContent = `${pctK.toFixed(2)}% of total blend weight`;

  // N-P-K Ratio simplification
  let ratioStr = "0 : 0 : 0";
  if (totalNLbs > 0 || totalPLbs > 0 || totalKLbs > 0) {
    const minVal = Math.min(
      totalNLbs > 0 ? totalNLbs : Infinity,
      totalPLbs > 0 ? totalPLbs : Infinity,
      totalKLbs > 0 ? totalKLbs : Infinity
    );
    if (minVal !== Infinity && minVal > 0) {
      const rN = (totalNLbs / minVal).toFixed(1);
      const rP = (totalPLbs / minVal).toFixed(1);
      const rK = (totalKLbs / minVal).toFixed(1);
      ratioStr = `${rN} : ${rP} : ${rK}`;
    } else {
      const maxNutrient = Math.max(totalNLbs, totalPLbs, totalKLbs);
      const rN = maxNutrient > 0 ? (totalNLbs / maxNutrient).toFixed(1) : 0;
      const rP = maxNutrient > 0 ? (totalPLbs / maxNutrient).toFixed(1) : 0;
      const rK = maxNutrient > 0 ? (totalKLbs / maxNutrient).toFixed(1) : 0;
      ratioStr = `${rN} : ${rP} : ${rK}`;
    }
  }
  valNpkRatio.textContent = ratioStr;

  // Compare with crop target
  let targetType = cropProfileSelect.value;
  let tN = 5, tP = 5, tK = 5;
  if (targetType === 'leafy') { tN = 10; tP = 4; tK = 6; }
  else if (targetType === 'fruiting') { tN = 5; tP = 8; tK = 10; }
  else if (targetType === 'root') { tN = 3; tP = 8; tK = 12; }
  else if (targetType === 'heavy') { tN = 10; tP = 10; tK = 10; }
  else if (targetType === 'custom') {
    tN = parseFloat(targetNInput.value) || 5;
    tP = parseFloat(targetPInput.value) || 5;
    tK = parseFloat(targetKInput.value) || 5;
  }

  if (totalWeightLbs === 0) {
    valRatioStatus.textContent = "Add amendments to evaluate balance";
    valRatioStatus.style.color = "var(--text-muted)";
  } else {
    const diff = Math.abs(pctN - tN) + Math.abs(pctP - tP) + Math.abs(pctK - tK);
    if (diff < 6) {
      valRatioStatus.textContent = "✨ Excellent alignment with target crop profile!";
      valRatioStatus.style.color = "var(--accent-green)";
    } else if (pctN > tN + 3) {
      valRatioStatus.textContent = "⚠️ High Nitrogen warning: Consider adding carbon/compost.";
      valRatioStatus.style.color = "var(--accent-nitrogen)";
    } else if (pctP > tP + 4) {
      valRatioStatus.textContent = "⚠️ High Phosphorus: Suitable for bloom/fruit stages.";
      valRatioStatus.style.color = "var(--accent-phosphorus)";
    } else {
      valRatioStatus.textContent = "⚖️ Sub-optimal balance for target. Adjust meals or rock dusts.";
      valRatioStatus.style.color = "var(--accent-potassium)";
    }
  }

  valTotalWt.textContent = `${totalWeightLbs.toFixed(2)} lbs`;
  const ratePerCuFt = cuFt > 0 ? (totalWeightLbs / cuFt) : 0;
  valRateCuft.textContent = `${ratePerCuFt.toFixed(2)} lbs / cu ft`;

  // pH Shift evaluation
  let netPh = phScores.reduce((a, b) => a + b, 0);
  if (totalWeightLbs === 0) {
    valPhShift.textContent = "Neutral (0.0)";
  } else if (netPh > 1.5) {
    valPhShift.textContent = "Alkaline Shift (+)";
    valPhShift.style.color = "var(--accent-potassium)";
  } else if (netPh < -1.5) {
    valPhShift.textContent = "Acidifying Shift (-)";
    valPhShift.style.color = "var(--accent-nitrogen)";
  } else {
    valPhShift.textContent = "Stable / Balanced";
    valPhShift.style.color = "var(--accent-green)";
  }

  // Release speed profile
  let dominantSpeed = "Balanced Organic";
  if (speedCounts.fast > speedCounts.slow && speedCounts.fast > speedCounts.medium) dominantSpeed = "Fast Acting / Soluble";
  else if (speedCounts.slow > speedCounts.fast) dominantSpeed = "Slow & Steady Mineral";
  valReleaseSpeed.textContent = dominantSpeed;

  // Timeline text updates
  timelineFast.textContent = `${(totalNLbs * 0.4).toFixed(2)} lbs N, ${(totalPLbs * 0.2).toFixed(2)} lbs P instantly soluble from blood meal, liquid extracts, or compost humus.`;
  timelineMedium.textContent = `${(totalNLbs * 0.4).toFixed(2)} lbs N from feather meal, alfalfa, and fish bone meal undergoing microbial mineralization.`;
  timelineSlow.textContent = `${(totalKLbs * 0.7).toFixed(2)} lbs K & P from greensand, rock phosphate, and kelp meal releasing over months.`;
}

function renderAmendmentsTable() {
  amendmentsTbody.innerHTML = '';
  if (userAmendments.length === 0) {
    emptyAmendmentsDiv.style.display = 'block';
    return;
  }
  emptyAmendmentsDiv.style.display = 'none';

  userAmendments.forEach((item, index) => {
    const dbItem = AMENDMENTS_DB[item.id];
    if (!dbItem) return;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${dbItem.name}</strong></td>
      <td>N:${dbItem.n}% P:${dbItem.p}% K:${dbItem.k}%</td>
      <td>
        <input type="number" class="amendment-input-qty" value="${item.qty}" min="0" step="0.25" data-index="${index}">
      </td>
      <td>
        <select class="amendment-unit-select" data-index="${index}">
          <option value="lbs" ${item.unit === 'lbs' ? 'selected' : ''}>lbs</option>
          <option value="oz" ${item.unit === 'oz' ? 'selected' : ''}>oz</option>
          <option value="cups" ${item.unit === 'cups' ? 'selected' : ''}>cups</option>
          <option value="grams" ${item.unit === 'grams' ? 'selected' : ''}>grams</option>
        </select>
      </td>
      <td>
        <button class="btn-icon-danger" title="Remove Amendment" data-index="${index}">&times;</button>
      </td>
    `;
    amendmentsTbody.appendChild(tr);
  });

  // Attach event listeners to table controls
  const qtyInputs = amendmentsTbody.querySelectorAll('.amendment-input-qty');
  qtyInputs.forEach(input => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.getAttribute('data-index'));
      userAmendments[idx].qty = parseFloat(e.target.value) || 0;
      calculateSoilAndAmendments();
    });
  });

  const unitSelects = amendmentsTbody.querySelectorAll('.amendment-unit-select');
  unitSelects.forEach(select => {
    select.addEventListener('change', (e) => {
      const idx = parseInt(e.target.getAttribute('data-index'));
      userAmendments[idx].unit = e.target.value;
      calculateSoilAndAmendments();
    });
  });

  const deleteBtns = amendmentsTbody.querySelectorAll('.btn-icon-danger');
  deleteBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.getAttribute('data-index'));
      userAmendments.splice(idx, 1);
      calculateSoilAndAmendments();
    });
  });
}

function loadPreset(presetName) {
  if (presetName === 'raised-bed-balanced') {
    bedTypeSelect.value = 'rectangular';
    bedLengthInput.value = 8;
    bedWidthInput.value = 4;
    bedDepthInput.value = 10;
    cropProfileSelect.value = 'fruiting';
    userAmendments = [
      { id: 'compost_aged', qty: 30, unit: 'lbs' },
      { id: 'bone_meal', qty: 2, unit: 'lbs' },
      { id: 'kelp_meal', qty: 1.5, unit: 'lbs' },
      { id: 'greensand', qty: 2, unit: 'lbs' }
    ];
  } else if (presetName === 'heavy-feeder-veg') {
    bedTypeSelect.value = 'rectangular';
    bedLengthInput.value = 6;
    bedWidthInput.value = 3;
    bedDepthInput.value = 12;
    cropProfileSelect.value = 'heavy';
    userAmendments = [
      { id: 'compost_aged', qty: 25, unit: 'lbs' },
      { id: 'blood_meal', qty: 1, unit: 'lbs' },
      { id: 'feather_meal', qty: 1.5, unit: 'lbs' },
      { id: 'bone_meal', qty: 2, unit: 'lbs' },
      { id: 'potassium_sulfate', qty: 0.5, unit: 'lbs' }
    ];
  } else if (presetName === 'leafy-nitro-boost') {
    bedTypeSelect.value = 'container';
    containerCountInput.value = 4;
    containerGallonsInput.value = 10;
    cropProfileSelect.value = 'leafy';
    userAmendments = [
      { id: 'compost_aged', qty: 15, unit: 'lbs' },
      { id: 'blood_meal', qty: 0.75, unit: 'lbs' },
      { id: 'alfalfa_meal', qty: 1, unit: 'lbs' },
      { id: 'worm_castings', qty: 5, unit: 'lbs' }
    ];
  } else if (presetName === 'root-crop-potash') {
    bedTypeSelect.value = 'rectangular';
    bedLengthInput.value = 10;
    bedWidthInput.value = 3;
    bedDepthInput.value = 8;
    cropProfileSelect.value = 'root';
    userAmendments = [
      { id: 'compost_aged', qty: 20, unit: 'lbs' },
      { id: 'greensand', qty: 3, unit: 'lbs' },
      { id: 'potassium_sulfate', qty: 0.75, unit: 'lbs' },
      { id: 'colombian_rock_phosphate', qty: 1, unit: 'lbs' }
    ];
  }
  handleBedTypeChange();
  calculateSoilAndAmendments();
}

function openExportModal() {
  const cuFt = calculateSoilVolumeCuFt();
  let totalWeightLbs = 0;
  let totalNLbs = 0, totalPLbs = 0, totalKLbs = 0;

  const recipeSummary = userAmendments.map(item => {
    const db = AMENDMENTS_DB[item.id];
    const wt = convertToPounds(item.qty, item.unit);
    totalWeightLbs += wt;
    totalNLbs += wt * (db.n / 100);
    totalPLbs += wt * (db.p / 100);
    totalKLbs += wt * (db.k / 100);
    return `- ${item.qty} ${item.unit} ${db.name} (N:${db.n}% P:${db.p}% K:${db.k}%)`;
  }).join('\n');

  const pctN = totalWeightLbs > 0 ? ((totalNLbs / totalWeightLbs) * 100).toFixed(2) : 0;
  const pctP = totalWeightLbs > 0 ? ((totalPLbs / totalWeightLbs) * 100).toFixed(2) : 0;
  const pctK = totalWeightLbs > 0 ? ((totalKLbs / totalWeightLbs) * 100).toFixed(2) : 0;

  const exportObject = {
    application: "AuraVite Soil Amendment Laboratory",
    timestamp: new Date().toISOString(),
    soilBedVolumeCuFt: cuFt.toFixed(2),
    targetCropProfile: cropProfileSelect.value,
    totalBlendWeightLbs: totalWeightLbs.toFixed(2),
    blendedNPKPercentages: { N: `${pctN}%`, P: `${pctP}%`, K: `${pctK}%` },
    amendments: userAmendments.map(a => ({
      name: AMENDMENTS_DB[a.id].name,
      quantity: a.qty,
      unit: a.unit
    }))
  };

  exportTextarea.value = JSON.stringify(exportObject, null, 2);
  exportModal.style.display = 'flex';
}

function copyExportText() {
  exportTextarea.select();
  navigator.clipboard.writeText(exportTextarea.value).then(() => {
    btnCopyClipboard.textContent = 'Copied to Clipboard! 🌱';
    setTimeout(() => {
      btnCopyClipboard.textContent = 'Copy to Clipboard';
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy text: cubic clipboard permission issue', err);
  });
}

// Run initialization on load
document.addEventListener('DOMContentLoaded', initApp);
