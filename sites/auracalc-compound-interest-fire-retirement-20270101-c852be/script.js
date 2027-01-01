document.addEventListener('DOMContentLoaded', () => {
  // State definition with default values
  const state = {
    currentAge: 30,
    retirementAge: 55,
    currentNetWorth: 50000,
    annualSavings: 24000,
    annualSpend: 40000,
    returnRate: 7.0,
    inflationRate: 2.5,
    swrRate: 4.0
  };

  // DOM Elements mapping
  const inputs = {
    currentAge: document.getElementById('current-age'),
    retirementAge: document.getElementById('retirement-age'),
    currentNetWorth: document.getElementById('current-net-worth'),
    annualSavings: document.getElementById('annual-savings'),
    annualSpend: document.getElementById('annual-spend'),
    returnRate: document.getElementById('return-rate'),
    inflationRate: document.getElementById('inflation-rate'),
    swrRate: document.getElementById('swr-rate')
  };

  const badges = {
    currentAge: document.getElementById('val-current-age'),
    retirementAge: document.getElementById('val-retirement-age'),
    currentNetWorth: document.getElementById('val-current-net-worth'),
    annualSavings: document.getElementById('val-annual-savings'),
    annualSpend: document.getElementById('val-annual-spend'),
    returnRate: document.getElementById('val-return-rate'),
    inflationRate: document.getElementById('val-inflation-rate'),
    swrRate: document.getElementById('val-swr-rate')
  };

  const kpis = {
    fireTarget: document.getElementById('kpi-fire-target'),
    fireSub: document.getElementById('kpi-fire-sub'),
    fireAge: document.getElementById('kpi-fire-age'),
    fireYears: document.getElementById('kpi-fire-years'),
    finalNw: document.getElementById('kpi-final-nw'),
    finalSub: document.getElementById('kpi-final-sub'),
    totalContrib: document.getElementById('kpi-total-contrib'),
    totalGrowth: document.getElementById('kpi-total-growth')
  };

  const canvas = document.getElementById('projection-canvas');
  const ctx = canvas.getContext('2d');
  const tooltip = document.getElementById('canvas-tooltip');
  const scheduleTbody = document.getElementById('schedule-tbody');
  const milestonesContainer = document.getElementById('milestones-container');
  
  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  let projectionData = [];

  // Format currency helper
  function formatCurrency(val) {
    if (isNaN(val)) return '$0';
    return '$' + Math.round(val).toLocaleString();
  }

  // Sync state from inputs
  function updateStateFromInputs() {
    state.currentAge = parseInt(inputs.currentAge.value, 10);
    state.retirementAge = parseInt(inputs.retirementAge.value, 10);

    // Validation: retirement age must be > current age
    if (state.retirementAge <= state.currentAge) {
      state.retirementAge = state.currentAge + 1;
      inputs.retirementAge.value = state.retirementAge;
    }

    state.currentNetWorth = parseFloat(inputs.currentNetWorth.value);
    state.annualSavings = parseFloat(inputs.annualSavings.value);
    state.annualSpend = parseFloat(inputs.annualSpend.value);
    state.returnRate = parseFloat(inputs.returnRate.value);
    state.inflationRate = parseFloat(inputs.inflationRate.value);
    state.swrRate = parseFloat(inputs.swrRate.value);

    updateBadges();
    calculateAndRender();
  }

  // Update badge displays
  function updateBadges() {
    badges.currentAge.textContent = state.currentAge;
    badges.retirementAge.textContent = state.retirementAge;
    badges.currentNetWorth.textContent = formatCurrency(state.currentNetWorth);
    badges.annualSavings.textContent = formatCurrency(state.annualSavings);
    badges.annualSpend.textContent = formatCurrency(state.annualSpend);
    badges.returnRate.textContent = state.returnRate.toFixed(1) + '%';
    badges.inflationRate.textContent = state.inflationRate.toFixed(1) + '%';
    badges.swrRate.textContent = state.swrRate.toFixed(1) + '%';
  }

  // Core Calculation Engine
  function calculateProjections() {
    const yearsToSimulate = Math.max(40, (100 - state.currentAge));
    let currentNW = state.currentNetWorth;
    let totalPrincipal = state.currentNetWorth;
    const fireTarget = state.annualSpend / (state.swrRate / 100);
    
    let fireAgeReached = null;
    const rows = [];
    
    const realReturn = (1 + state.returnRate / 100) / (1 + state.inflationRate / 100) - 1;

    for (let i = 0; i <= yearsToSimulate; i++) {
      const age = state.currentAge + i;
      const year = new Date().getFullYear() + i;
      
      if (age > 95) break;

      const beginningBalance = currentNW;
      let savings = (age < state.retirementAge) ? state.annualSavings : 0;
      let withdrawal = 0;

      if (age >= state.retirementAge) {
        withdrawal = state.annualSpend;
      }

      const investmentReturn = (beginningBalance + savings) * realReturn;
      let endingBalance = beginningBalance + savings + investmentReturn - withdrawal;
      if (endingBalance < 0) endingBalance = 0;

      if (age < state.retirementAge) {
        totalPrincipal += savings;
      }

      if (fireAgeReached === null && endingBalance >= fireTarget) {
        fireAgeReached = age;
      }

      rows.push({
        age,
        year,
        beginningBalance,
        savings,
        investmentReturn,
        endingBalance,
        totalPrincipal,
        fireTarget
      });

      currentNW = endingBalance;
      if (currentNW <= 0 && age >= state.retirementAge) break;
    }

    return { rows, fireTarget, fireAgeReached };
  }

  // Calculate and Render all outputs
  function calculateAndRender() {
    const result = calculateProjections();
    projectionData = result.rows;
    const fireTarget = result.fireTarget;
    const fireAgeReached = result.fireAgeReached;

    // Update KPIs
    kpis.fireTarget.textContent = formatCurrency(fireTarget);
    kpis.fireSub.textContent = `Based on ${state.swrRate}% SWR for ${formatCurrency(state.annualSpend)}/yr`;

    if (fireAgeReached !== null) {
      kpis.fireAge.textContent = fireAgeReached;
      const yearsFromNow = fireAgeReached - state.currentAge;
      kpis.fireYears.textContent = `${yearsFromNow} year${yearsFromNow === 1 ? '' : 's'} from now`;
    } else {
      kpis.fireAge.textContent = 'Never';
      kpis.fireYears.textContent = 'Increase savings or return';
    }

    // Find target age row
    const targetRow = projectionData.find(r => r.age === state.retirementAge) || projectionData[projectionData.length - 1];
    if (targetRow) {
      kpis.finalNw.textContent = formatCurrency(targetRow.endingBalance);
      kpis.finalSub.textContent = `At age ${state.retirementAge}`;
      kpis.totalContrib.textContent = formatCurrency(targetRow.totalPrincipal);
      const totalGrowth = targetRow.endingBalance - targetRow.totalPrincipal;
      kpis.totalGrowth.textContent = `Investment Growth: ${formatCurrency(totalGrowth)}`;
    }

    renderMilestones(projectionData, fireTarget, fireAgeReached);
    renderTable(projectionData);
    renderChart(projectionData, fireTarget);
  }

  // Render Milestones
  function renderMilestones(data, fireTarget, fireAgeReached) {
    milestonesContainer.innerHTML = '';
    
    const m100k = data.find(r => r.endingBalance >= 100000);
    const m500k = data.find(r => r.endingBalance >= 500000);
    const m1m = data.find(r => r.endingBalance >= 1000000);
    const mTarget = data.find(r => r.endingBalance >= fireTarget);

    const milestones = [
      {
        title: '$100K Milestone',
        val: m100k ? `Age ${m100k.age}` : 'Beyond 40 yrs',
        desc: m100k ? `Reached in year ${m100k.year}` : 'Keep compounding'
      },
      {
        title: '$500K Milestone',
        val: m500k ? `Age ${m500k.age}` : 'Beyond 40 yrs',
        desc: m500k ? `Reached in year ${m500k.year}` : 'Keep compounding'
      },
      {
        title: '$1 Million Club',
        val: m1m ? `Age ${m1m.age}` : 'Beyond 40 yrs',
        desc: m1m ? `Reached in year ${m1m.year}` : 'Keep compounding'
      },
      {
        title: 'FIRE Freedom Target',
        val: fireAgeReached !== null ? `Age ${fireAgeReached}` : 'Target Exceeded',
        desc: `Target portfolio: ${formatCurrency(fireTarget)}`
      }
    ];

    milestones.forEach(m => {
      const card = document.createElement('div');
      card.className = 'milestone-card';
      card.innerHTML = `
        <span class="milestone-title">${m.title}</span>
        <span class="milestone-value">${m.val}</span>
        <span class="milestone-desc">${m.desc}</span>
      `;
      milestonesContainer.appendChild(card);
    });
  }

  // Render Table
  function renderTable(data) {
    scheduleTbody.innerHTML = '';
    data.forEach(row => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${row.age}</td>
        <td>${row.year}</td>
        <td>${formatCurrency(row.beginningBalance)}</td>
        <td>${formatCurrency(row.savings)}</td>
        <td>${formatCurrency(row.investmentReturn)}</td>
        <td>${formatCurrency(row.endingBalance)}</td>
      `;
      scheduleTbody.appendChild(tr);
    });
  }

  // Render Interactive Canvas Chart
  function renderChart(data, fireTarget) {
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (data.length === 0) return;

    const padding = { top: 30, right: 30, bottom: 40, left: 70 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const maxNW = Math.max(...data.map(d => Math.max(d.endingBalance, fireTarget)), 100000);

    // Draw grid lines
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';

    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const val = (maxNW / ySteps) * i;
      const y = padding.top + chartHeight - (chartHeight / ySteps) * i;
      
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      let label = '';
      if (val >= 1000000) {
        label = '$' + (val / 1000000).toFixed(1) + 'M';
      } else if (val >= 1000) {
        label = '$' + Math.round(val / 1000) + 'K';
      } else {
        label = '$' + Math.round(val);
      }
      ctx.fillText(label, padding.left - 45, y + 4);
    }

    // Draw FIRE Target Line
    const fireY = padding.top + chartHeight - (fireTarget / maxNW) * chartHeight;
    ctx.strokeStyle = '#fbbf24';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(padding.left, fireY);
    ctx.lineTo(width - padding.right, fireY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('FIRE Target', width - padding.right - 70, fireY - 6);

    // Draw Principal Line
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach((d, idx) => {
      const x = padding.left + (chartWidth / (data.length - 1)) * idx;
      const y = padding.top + chartHeight - (d.totalPrincipal / maxNW) * chartHeight;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Draw Net Worth Line
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    data.forEach((d, idx) => {
      const x = padding.left + (chartWidth / (data.length - 1)) * idx;
      const y = padding.top + chartHeight - (d.endingBalance / maxNW) * chartHeight;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Save coordinate mapper for hover tooltip
    canvas.dataset.chartData = JSON.stringify(data);
    canvas.dataset.maxNW = maxNW;
    canvas.dataset.paddingLeft = padding.left;
    canvas.dataset.paddingTop = padding.top;
    canvas.dataset.chartWidth = chartWidth;
    canvas.dataset.chartHeight = chartHeight;
  }

  // Canvas Tooltip Interaction
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const mouseX = (e.clientX - rect.left) * scaleX;

    const data = JSON.parse(canvas.dataset.chartData || '[]');
    if (data.length === 0) return;

    const paddingLeft = parseFloat(canvas.dataset.paddingLeft);
    const chartWidth = parseFloat(canvas.dataset.chartWidth);

    const index = Math.round(((mouseX - paddingLeft) / chartWidth) * (data.length - 1));
    if (index >= 0 && index < data.length) {
      const d = data[index];
      tooltip.style.display = 'block';
      tooltip.style.left = (e.clientX - rect.left + 15) + 'px';
      tooltip.style.top = (e.clientY - rect.top - 40) + 'px';
      tooltip.innerHTML = `
        <strong>Age ${d.age} (${d.year})</strong><br>
        Net Worth: ${formatCurrency(d.endingBalance)}<br>
        Principal: ${formatCurrency(d.totalPrincipal)}<br>
        Savings: ${formatCurrency(d.savings)}
      `;
    }
  });

  canvas.addEventListener('mouseleave', () => {
    tooltip.style.display = 'none';
  });

  // Tab Switching
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const targetId = btn.getAttribute('data-target');
      document.getElementById(targetId).classList.add('active');
    });
  });

  // Event Listeners for inputs
  Object.values(inputs).forEach(input => {
    input.addEventListener('input', updateStateFromInputs);
  });

  // Reset Button
  btnReset.addEventListener('click', () => {
    inputs.currentAge.value = 30;
    inputs.retirementAge.value = 55;
    inputs.currentNetWorth.value = 50000;
    inputs.annualSavings.value = 24000;
    inputs.annualSpend.value = 40000;
    inputs.returnRate.value = 7.0;
    inputs.inflationRate.value = 2.5;
    inputs.swrRate.value = 4.0;
    updateStateFromInputs();
  });

  // Export JSON Button
  btnExport.addEventListener('click', () => {
    const exportObj = {
      parameters: state,
      projections: projectionData
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'auracalc-fire-projection.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Initial calculation
  updateStateFromInputs();
});
