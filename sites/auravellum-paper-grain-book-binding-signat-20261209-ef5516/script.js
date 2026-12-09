document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const widthInput = document.getElementById('book-width');
    const heightInput = document.getElementById('book-height');
    const pageCountInput = document.getElementById('page-count');
    const bindingStyleSelect = document.getElementById('binding-style');
    const sigSizeSelect = document.getElementById('sig-size');
    const paperWeightSelect = document.getElementById('paper-weight');
    const parentSheetSelect = document.getElementById('parent-sheet');
    const customSheetDims = document.getElementById('custom-sheet-dims');
    const customParentW = document.getElementById('custom-parent-w');
    const customParentH = document.getElementById('custom-parent-h');
    const grainPrefSelect = document.getElementById('grain-pref');
    
    // Metric Elements
    const resSignatures = document.getElementById('res-signatures');
    const resSheetsPerSig = document.getElementById('res-sheets-per-sig');
    const resSpineBulk = document.getElementById('res-spine-bulk');
    const resTotalSheets = document.getElementById('res-total-sheets');
    const resWasteFactor = document.getElementById('res-waste-factor');
    const resGrainStatus = document.getElementById('res-grain-status');
    const resGrainDetail = document.getElementById('res-grain-detail');
    
    // Advisory & Action Elements
    const advisoryNotes = document.getElementById('advisory-notes');
    const btnReset = document.getElementById('btn-reset');
    const btnExport = document.getElementById('btn-export');
    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomOut = document.getElementById('btn-zoom-out');
    const btnToggleView = document.getElementById('btn-toggle-view');
    
    // Preset Buttons
    const presetButtons = document.querySelectorAll('.btn-preset');
    
    // Canvas
    const canvas = document.getElementById('binderCanvas');
    const ctx = canvas.getContext('2d');
    
    let viewMode = 'sheet'; // 'sheet' or 'signature'
    let zoomLevel = 1.0;

    // Paper GSM to thickness mapping (micrometers per sheet approx)
    const paperThicknessMap = {
        80: 10,   // 0.10 mm
        100: 12,  // 0.12 mm
        120: 15,  // 0.15 mm
        160: 21,  // 0.21 mm
        300: 38   // 0.38 mm
    };

    // Parent sheet standard dimensions in mm
    const parentFormats = {
        sra3: { w: 450, h: 320, name: 'SRA3' },
        a3: { w: 420, h: 297, name: 'A3' },
        ra4: { w: 305, h: 430, name: 'RA4' },
        letter: { w: 216, h: 279, name: 'US Letter' },
        tabloid: { w: 279, h: 432, name: 'US Tabloid' },
        custom: { w: 450, h: 320, name: 'Custom' }
    };

    // Event Listeners
    const inputs = [widthInput, heightInput, pageCountInput, bindingStyleSelect, sigSizeSelect, paperWeightSelect, parentSheetSelect, customParentW, customParentH, grainPrefSelect];
    inputs.forEach(input => {
        input.addEventListener('input', calculate);
        input.addEventListener('change', calculate);
    });

    parentSheetSelect.addEventListener('change', () => {
        if (parentSheetSelect.value === 'custom') {
            customSheetDims.classList.remove('hidden');
        } else {
            customSheetDims.classList.add('hidden');
        }
        calculate();
    });

    presetButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            widthInput.value = btn.getAttribute('data-w');
            heightInput.value = btn.getAttribute('data-h');
            calculate();
        });
    });

    btnReset.addEventListener('click', () => {
        widthInput.value = 148;
        heightInput.value = 210;
        pageCountInput.value = 128;
        bindingStyleSelect.value = 'case';
        sigSizeSelect.value = '16';
        paperWeightSelect.value = '120';
        parentSheetSelect.value = 'sra3';
        customSheetDims.classList.add('hidden');
        grainPrefSelect.value = 'parallel';
        zoomLevel = 1.0;
        calculate();
    });

    btnToggleView.addEventListener('click', () => {
        viewMode = viewMode === 'sheet' ? 'signature' : 'sheet';
        btnToggleView.textContent = viewMode === 'sheet' ? 'View: Parent Sheet' : 'View: Signature Fold';
        drawVisualization();
    });

    btnZoomIn.addEventListener('click', () => {
        zoomLevel = Math.min(zoomLevel + 0.2, 2.0);
        drawVisualization();
    });

    btnZoomOut.addEventListener('click', () => {
        zoomLevel = Math.max(zoomLevel - 0.2, 0.6);
        drawVisualization();
    });

    btnExport.addEventListener('click', () => {
        const data = getCalculationData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `AuraVellum_Report_${data.book.width}x${data.book.height}mm.json`;
        a.click();
        URL.revokeObjectURL(url);
    });

    let lastResults = {};

    function getCalculationData() {
        const w = parseFloat(widthInput.value) || 148;
        const h = parseFloat(heightInput.value) || 210;
        let pages = parseInt(pageCountInput.value) || 128;
        
        // Ensure pages is a multiple of 4
        pages = Math.ceil(pages / 4) * 4;
        
        const binding = bindingStyleSelect.value;
        const sigSize = parseInt(sigSizeSelect.value) || 16;
        const gsm = parseInt(paperWeightSelect.value) || 120;
        const parentKey = parentSheetSelect.value;
        
        let parentW = parentFormats[parentKey] ? parentFormats[parentKey].w : parseFloat(customParentW.value);
        let parentH = parentFormats[parentKey] ? parentFormats[parentKey].h : parseFloat(customParentH.value);
        
        const signaturesCount = Math.ceil(pages / sigSize);
        const sheetsPerSignature = sigSize / 4; // Each sheet folded yields 4 pages
        const totalSheetsNeeded = signaturesCount * sheetsPerSignature;
        
        const micPerSheet = paperThicknessMap[gsm] || 15;
        const totalThicknessMm = (totalSheetsNeeded * micPerSheet) / 1000;
        
        return {
            book: { width: w, height: h, pages: pages },
            binding: binding,
            signatureSize: sigSize,
            signaturesCount: signaturesCount,
            sheetsPerSignature: sheetsPerSignature,
            totalSheetsNeeded: totalSheetsNeeded,
            paper: { gsm: gsm, thicknessMm: totalThicknessMm },
            parentSheet: { width: parentW, height: parentH, format: parentKey },
            grainPreference: grainPrefSelect.value
        };
    }

    function calculate() {
        const data = getCalculationData();
        lastResults = data;

        // Update metrics display
        resSignatures.textContent = data.signaturesCount;
        resSheetsPerSig.textContent = `${data.sheetsPerSignature} folded sheets / sig`;
        resSpineBulk.textContent = `${data.spineThicknessFormatted || data.paper.thicknessMm.toFixed(2)} mm`;
        resTotalSheets.textContent = `${data.totalSheetsNeeded} sheets`;
        
        // Estimate waste / layout efficiency
        // Check how many book spreads fit on parent sheet
        // For signature sheet (4 pages = 1 spread of 2w x h)
        const spreadW = data.book.width * 2;
        const spreadH = data.book.height;
        
        const fitsHoriz = Math.floor(data.parentSheet.width / spreadW);
        const fitsVert = Math.floor(data.parentSheet.height / spreadH);
        const fitsRotHoriz = Math.floor(data.parentSheet.width / spreadH);
        const fitsRotVert = Math.floor(data.parentSheet.height / spreadW);
        
        const maxUp = Math.max(fitsHoriz * fitsVert, fitsRotHoriz * fitsRotVert);
        
        if (maxUp > 0) {
            const totalParentSheets = Math.ceil(data.totalSheetsNeeded / maxUp);
            resWasteFactor.textContent = `~${totalParentSheets} parent sheets (${maxUp}-up layout)`;
        } else {
            resWasteFactor.textContent = `Book spread exceeds parent sheet!`;
        }

        // Grain Analysis
        // Grain should run parallel to the binding spine (height of book)
        // Parent sheet grain is traditionally parallel to the long edge.
        const grainParallelToSpine = data.parentSheet.height >= data.book.height;
        if (grainParallelToSpine) {
            resGrainStatus.textContent = 'Correct (∥ Spine)';
            resGrainStatus.style.color = 'var(--success)';
            resGrainDetail.textContent = 'Paper fibers run parallel to spine. Smooth turning.';
        } else {
            resGrainStatus.textContent = 'Warning (⊥ Spine)';
            resGrainStatus.style.color = 'var(--warning)';
            resGrainDetail.textContent = 'Fibers perpendicular. Pages may resist lying flat.';
        }

        generateAdvisories(data, maxUp);
        drawVisualization();
    }

    function generateAdvisories(data, maxUp) {
        advisoryNotes.innerHTML = '';
        
        const notes = [];
        
        if (data.binding === 'case') {
            notes.push({
                type: 'success',
                text: `<strong>Case Binding:</strong> ${data.signaturesCount} signature(s) of ${data.signatureSize} pages require careful sewing on tapes or cords. Remember to add ~3-4mm to board overhang (squares).`
            });
            if (data.paper.thicknessMm > 15) {
                notes.push({
                    type: 'warning',
                    text: `<strong>Spine Bulk Advisory:</strong> Total text block bulk is ~${data.paper.thicknessMm.toFixed(1)} mm. Ensure backing and rounding is performed to prevent wedge-shaped books.`
                });
            }
        } else if (data.binding === 'saddle') {
            if (data.book.pages > 64) {
                notes.push({
                    type: 'warning',
                    text: `<strong>Saddle Stitch Warning:</strong> ${data.book.pages} pages is quite thick for saddle stitching. "Creep" will occur on outer signatures. Consider Case or Coptic binding.`
                });
            } else {
                notes.push({
                    type: 'success',
                    text: `<strong>Saddle Stitch:</strong> Ideal for pamphlets and zines up to 64 pages. Center staple wire securely.`
                });
            }
        } else if (data.binding === 'coptic') {
            notes.push({
                type: 'success',
                text: `<strong>Coptic Stitch:</strong> Exposes chain stitch across the spine and allows 360-degree flat opening. Ensure hole punch spacing is precisely measured (${data.signaturesCount} signatures).`
            });
        } else if (data.binding === 'stab') {
            notes.push({
                type: 'success',
                text: `<strong>Japanese Stab Binding:</strong> Non-flexible spine. Keep inner margin (gutter) at least 20mm wide so text is not obscured by side stitching.`
            });
        }

        if (maxUp <= 0) {
            notes.push({
                type: 'danger',
                text: `<strong>Dimension Error:</strong> Finished book spread (${(data.book.width*2).toFixed(0)} × ${data.book.height} mm) exceeds chosen parent sheet dimensions (${data.parentSheet.width} × ${data.parentSheet.height} mm). Choose a larger parent sheet.`
            });
        } else {
            notes.push({
                type: 'success',
                text: `<strong>Imposition Layout:</strong> Parent sheet (${data.parentSheet.width}×${data.parentSheet.height}mm) accommodates ${maxUp} book spread(s) per press sheet efficiently.`
            });
        }

        notes.forEach(note => {
            const div = document.createElement('div');
            div.className = `advisory-item ${note.type}`;
            div.innerHTML = note.text;
            advisoryNotes.appendChild(div);
        });
    }

    function drawVisualization() {
        const data = lastResults;
        if (!data || !data.book) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const cw = canvas.width;
        const ch = canvas.height;
        
        ctx.save();
        ctx.translate(cw / 2, ch / 2);
        ctx.scale(zoomLevel, zoomLevel);
        
        if (viewMode === 'sheet') {
            // Draw Parent Sheet and imposition layout
            const pW = data.parentSheet.width;
            const pH = data.parentSheet.height;
            
            // Scale to fit canvas (max 300px)
            const scale = Math.min(280 / pW, 280 / pH);
            const drawW = pW * scale;
            const drawH = pH * scale;
            
            // Parent sheet rectangle
            ctx.fillStyle = '#f9f6f0';
            ctx.strokeStyle = '#8b5a2b';
            ctx.lineWidth = 2;
            ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
            ctx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);

            // Draw Grain Lines (Parallel to height)
            ctx.strokeStyle = 'rgba(139, 90, 43, 0.15)';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            for (let x = -drawW / 2 + 20; x < drawW / 2; x += 25) {
                ctx.beginPath();
                ctx.moveTo(x, -drawH / 2);
                ctx.lineTo(x, drawH / 2);
                ctx.stroke();
            }
            ctx.setLineDash([]);

            // Draw Sheet label
            ctx.fillStyle = '#6b645b';
            ctx.font = '11px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(`Parent Sheet: ${pW} × ${pH} mm (${parentSheetSelect.value.toUpperCase()})`, 0, -drawH / 2 - 10);

            // Draw Spreads laid out
            const spreadW = data.book.width * 2 * scale;
            const spreadH = data.book.height * scale;
            
            const cols = Math.floor(drawW / spreadW);
            const rows = Math.floor(drawH / spreadH);
            
            const startX = -drawW / 2 + (drawW - (cols * spreadW)) / 2;
            const startY = -drawH / 2 + (drawH - (rows * spreadH)) / 2;
            
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const sx = startX + (c * spreadW);
                    const sy = startY + (r * spreadH);
                    
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                    ctx.strokeStyle = '#3b6d47';
                    ctx.lineWidth = 1.5;
                    ctx.fillRect(sx, sy, spreadW, spreadH);
                    ctx.strokeRect(sx, sy, spreadW, spreadH);
                    
                    // Center fold line
                    ctx.strokeStyle = '#b25925';
                    ctx.setLineDash([2, 2]);
                    ctx.beginPath();
                    ctx.moveTo(sx + spreadW / 2, sy);
                    ctx.lineTo(sx + spreadW / 2, sy + spreadH);
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            }

        } else {
            // View Signature Fold Diagram
            const bW = data.book.width;
            const bH = data.book.height;
            
            const scale = Math.min(260 / (bW * 2), 260 / bH);
            const dW = (bW * 2) * scale;
            const dH = bH * scale;
            
            // Signature sheet outline (unfolded spread)
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#2c2925';
            ctx.lineWidth = 2;
            ctx.fillRect(-dW / 2, -dH / 2, dW, dH);
            ctx.strokeRect(-dW / 2, -dH / 2, dW, dH);
            
            // Vertical Center Fold
            ctx.strokeStyle = '#3b6d47';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(0, -dH / 2);
            ctx.lineTo(0, dH / 2);
            ctx.stroke();
            
            // Horizontal Cross Fold (if 16-page signature)
            ctx.beginPath();
            ctx.moveTo(-dW / 2, 0);
            ctx.lineTo(dW / 2, 0);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // Labels
            ctx.fillStyle = '#2c2925';
            ctx.font = 'bold 12px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText(`Signature Sheet (${data.signatureSize} Pages)`, 0, -dH / 2 - 12);
            
            ctx.fillStyle = '#6b645b';
            ctx.font = '10px system-ui';
            ctx.fillText('Vertical & Horizontal Folds', 0, dH / 2 + 18);
        }
        
        ctx.restore();
    }

    // Initial calculation on load
    calculate();
});
