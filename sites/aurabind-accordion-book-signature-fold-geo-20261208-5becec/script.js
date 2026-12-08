document.addEventListener('DOMContentLoaded', () => {
  const bookTypeEl = document.getElementById('bookType');
  const pageWidthEl = document.getElementById('pageWidth');
  const pageHeightEl = document.getElementById('pageHeight');
  const panelCountEl = document.getElementById('panelCount');
  const paperCaliperEl = document.getElementById('paperCaliper');
  const coverOverhangEl = document.getElementById('coverOverhang');
  const spineAllowanceEl = document.getElementById('spineAllowance');

  const metricTotalWidthEl = document.getElementById('metricTotalWidth');
  const metricTotalWidthInEl = document.getElementById('metricTotalWidthIn');
  const metricCoverSizeEl = document.getElementById('metricCoverSize');
  const metricSpineThickEl = document.getElementById('metricSpineThick');
  const metricCaliperStackEl = document.getElementById('metricCaliperStack');
  const metricWeightEstEl = document.getElementById('metricWeightEst');
  
  const cutListContainer = document.getElementById('cutList');
  const foldCanvas = document.getElementById('foldCanvas');
  const ctx = foldCanvas.getContext('2d');

  const btnReset = document.getElementById('btnReset');
  const btnSave = document.getElementById('btnSave');
  const savedListEl = document.getElementById('savedList');

  let savedProjects = JSON.parse(localStorage.getItem('aurabind_projects') || '[]');

  function calculateGeometry() {
    const type = bookTypeEl.value;
    const width = parseFloat(pageWidthEl.value) || 105;
    const height = parseFloat(pageHeightEl.value) || 148;
    const count = parseInt(panelCountEl.value) || 8;
    const caliper = parseFloat(paperCaliperEl.value) || 0.15;
    const overhang = parseFloat(coverOverhangEl.value) || 3;
    const spine = parseFloat(spineAllowanceEl.value) || 4;

    let totalWidth = 0;
    let coverWidth = 0;
    let coverHeight = height + (overhang * 2);
    let cutListHtml = '';

    if (type === 'accordion') {
      totalWidth = width * count;
      coverWidth = width + overhang;
      let totalStackThickness = (count * caliper).toFixed(2);

      metricTotalWidthEl.textContent = `${totalWidth.toFixed(1)} mm`;
      metricTotalWidthInEl.textContent = `${(totalWidth / 25.4).toFixed(2)} in`;
      metricCoverSizeEl.textContent = `${coverWidth.toFixed(1)} × ${coverHeight.toFixed(1)} mm`;
      metricSpineThickEl.textContent = `Accordion Fold (${count} panels)`;
      metricCaliperStackEl.textContent = `${totalStackThickness} mm`;
      metricWeightEstEl.textContent = `Paper Stack Caliper`;

      cutListHtml = `
        <table class="cut-table">
          <thead>
            <tr><th>Component</th><th>Dimensions (W × H)</th><th>Qty / Notes</th></tr>
          </thead>
          <tbody>
            <tr><td>Interior Block (Accordion Strip)</td><td>${totalWidth.toFixed(1)} × ${height.toFixed(1)} mm</td><td>1 Strip (Score every ${width}mm)</td></tr>
            <tr><td>Hard Cover Boards</td><td>${coverWidth.toFixed(1)} × ${coverHeight.toFixed(1)} mm</td><td>2 Boards (Front & Back)</td></tr>
            <tr><td>Cover Spine Reinforcement</td><td>${spine.toFixed(1)} × ${height.toFixed(1)} mm</td><td>1 Strip</td></tr>
          </tbody>
        </table>
      `;
    } else if (type === 'signature') {
      const nestedSignatures = Math.max(1, Math.floor(count / 4));
      totalWidth = width * 2 * nestedSignatures;
      coverWidth = width + overhang;
      let signatureThickness = (4 * caliper * nestedSignatures).toFixed(2);

      metricTotalWidthEl.textContent = `${(width * 2).toFixed(1)} mm (Spread)`;
      metricTotalWidthInEl.textContent = `${((width * 2) / 25.4).toFixed(2)} in Spread`;
      metricCoverSizeEl.textContent = `${coverWidth.toFixed(1)} × ${coverHeight.toFixed(1)} mm`;
      metricSpineThickEl.textContent = `Spine Gap: ${spine} mm`;
      metricCaliperStackEl.textContent = `${signatureThickness} mm`;
      metricWeightEstEl.textContent = `${nestedSignatures} nested signatures`;

      cutListHtml = `
        <table class="cut-table">
          <thead>
            <tr><th>Component</th><th>Dimensions (W × H)</th><th>Qty / Notes</th></tr>
          </thead>
          <tbody>
            <tr><td>Signature Sheets (Unfolded Spread)</td><td>${(width * 2).toFixed(1)} × ${height.toFixed(1)} mm</td><td>${nestedSignatures * 4} Sheets (Fold in half)</td></tr>
            <tr><td>Cover Board (Wrap-around)</td><td>${(width * 2 + spine).toFixed(1)} × ${coverHeight.toFixed(1)} mm</td><td>1 Wrapped Case Board</td></tr>
            <tr><td>Endpapers</td><td>${(width * 2).toFixed(1)} × ${height.toFixed(1)} mm</td><td>2 Sheets (Front & Back pasted)</td></tr>
          </tbody>
        </table>
      `;
    } else if (type === 'flagbook') {
      totalWidth = width * count;
      coverWidth = width + overhang;
      metricTotalWidthEl.textContent = `${totalWidth.toFixed(1)} mm`;
      metricTotalWidthInEl.textContent = `${(totalWidth / 25.4).toFixed(2)} in`;
      metricCoverSizeEl.textContent = `${coverWidth.toFixed(1)} × ${coverHeight.toFixed(1)} mm`;
      metricSpineThickEl.textContent = `Flag Interlock Array`;
      metricCaliperStackEl.textContent = `${(count * caliper).toFixed(2)} mm`;
      metricWeightEstEl.textContent = `Multi-layer flag structure`;

      cutListHtml = `
        <table class="cut-table">
          <thead>
            <tr><th>Component</th><th>Dimensions (W × H)</th><th>Qty / Notes</th></tr>
          </thead>
          <tbody>
            <tr><td>Base Accordion Mount</td><td>${totalWidth.toFixed(1)} × ${height.toFixed(1)} mm</td><td>1 Main Mountain/Valley Strip</td></tr>
            <tr><td>Floating Flags</td><td>${(width * 1.5).toFixed(1)} × ${(height * 0.8).toFixed(1)} mm</td><td>${count} Interlocking Tabs</td></tr>
            <tr><td>Hard Covers</td><td>${coverWidth.toFixed(1)} × ${coverHeight.toFixed(1)} mm</td><td>2 Boards</td></tr>
          </tbody>
        </table>
      `;
    }

    cutListContainer.innerHTML = cutListHtml;
    drawDiagram(type, width, height, count);
  }

  function drawDiagram(type, width, height, count) {
    ctx.clearRect(0, 0, foldCanvas.width, foldCanvas.height);
    
    const padding = 40;
    const drawWidth = foldCanvas.width - (padding * 2);
    const drawHeight = foldCanvas.height - (padding * 2);

    // Scale calculation
    const totalW = width * count;
    const scale = Math.min(drawWidth / totalW, drawHeight / height) * 0.85;

    const startX = (foldCanvas.width - (totalW * scale)) / 2;
    const startY = (foldCanvas.height - (height * scale)) / 2;

    ctx.save();
    ctx.translate(startX, startY);

    // Draw panels
    for (let i = 0; i < count; i++) {
      const pWidth = width * scale;
      const pHeight = height * scale;
      const x = i * pWidth;

      // Panel background
      ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#243044';
      ctx.fillRect(x, 0, pWidth, pHeight);

      // Panel border
      ctx.strokeStyle = '#2e3c52';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, 0, pWidth, pHeight);

      // Fold lines indicator between panels
      if (i > 0) {
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = i % 2 === 1 ? '#38bdf8' : '#f43f5e'; // Valley vs Mountain
        ctx.lineWidth = 2;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, pHeight);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Panel number text
      ctx.fillStyle = '#9cb0c9';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`P${i+1}`, x + (pWidth / 2), pHeight / 2);
    }

    ctx.restore();
  }

  function renderSavedProjects() {
    if (savedProjects.length === 0) {
      savedListEl.innerHTML = '<p class="empty-notice">No saved projects yet.</p>';
      return;
    }

    savedListEl.innerHTML = savedProjects.map((proj, index) => `
      <div class="saved-item">
        <div class="saved-item-info">
          <strong>${proj.name}</strong>
          <span>${proj.type} &bull; ${proj.width}×${proj.height}mm (${proj.count} panels)</span>
        </div>
        <div class="saved-item-actions">
          <button class="icon-btn" title="Load Project" onclick="loadProject(${index})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="icon-btn" title="Delete" onclick="deleteProject(${index})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>
    `).join('');
  }

  window.loadProject = function(index) {
    const proj = savedProjects[index];
    if (!proj) return;
    bookTypeEl.value = proj.type;
    pageWidthEl.value = proj.width;
    pageHeightEl.value = proj.height;
    panelCountEl.value = proj.count;
    paperCaliperEl.value = proj.caliper;
    coverOverhangEl.value = proj.overhang;
    spineAllowanceEl.value = proj.spine;
    calculateGeometry();
  };

  window.deleteProject = function(index) {
    savedProjects.splice(index, 1);
    localStorage.setItem('aurabind_projects', JSON.stringify(savedProjects));
    renderSavedProjects();
  };

  btnReset.addEventListener('click', () => {
    bookTypeEl.value = 'accordion';
    pageWidthEl.value = 105;
    pageHeightEl.value = 148;
    panelCountEl.value = 8;
    paperCaliperEl.value = 0.15;
    coverOverhangEl.value = 3;
    spineAllowanceEl.value = 4;
    calculateGeometry();
  });

  btnSave.addEventListener('click', () => {
    const projectName = prompt('Enter a name for this binding project:', `${bookTypeEl.value.toUpperCase()} - ${pageWidthEl.value}x${pageHeightEl.value}mm`);
    if (!projectName) return;

    const newProj = {
      name: projectName,
      type: bookTypeEl.value,
      width: pageWidthEl.value,
      height: pageHeightEl.value,
      count: panelCountEl.value,
      caliper: paperCaliperEl.value,
      overhang: coverOverhangEl.value,
      spine: spineAllowanceEl.value
    };

    savedProjects.push(newProj);
    localStorage.setItem('aurabind_projects', JSON.stringify(savedProjects));
    renderSavedProjects();
  });

  [bookTypeEl, pageWidthEl, pageHeightEl, panelCountEl, paperCaliperEl, coverOverhangEl, spineAllowanceEl].forEach(element => {
    element.addEventListener('input', calculateGeometry);
  });

  // Initial calculation & render
  calculateGeometry();
  renderSavedProjects();
});
