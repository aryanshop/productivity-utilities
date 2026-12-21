document.addEventListener('DOMContentLoaded', () => {
    const projectTypeSelect = document.getElementById('project-type');
    const targetWidthInput = document.getElementById('target-width');
    const targetLengthInput = document.getElementById('target-length');
    const easePercentInput = document.getElementById('ease-percent');
    const easeValSpan = document.getElementById('ease-val');
    const swatchStitchesInput = document.getElementById('swatch-stitches');
    const swatchRowsInput = document.getElementById('swatch-rows');
    const skeinYardsInput = document.getElementById('skein-yards');
    const skeinGramsInput = document.getElementById('skein-grams');
    const wasteFactorInput = document.getElementById('waste-factor');
    const needleSizeSelect = document.getElementById('needle-size');

    const resAdjWidth = document.getElementById('res-adj-width');
    const resAdjCm = document.getElementById('res-adj-cm');
    const resStitches = document.getElementById('res-stitches');
    const resRows = document.getElementById('res-rows');
    const resYards = document.getElementById('res-yards');
    const resMeters = document.getElementById('res-meters');
    const resSkeins = document.getElementById('res-skeins');
    const resTotalGrams = document.getElementById('res-total-grams');

    const btnReset = document.getElementById('btn-reset');
    const btnSave = document.getElementById('btn-save');
    const savedList = document.getElementById('saved-list');

    function calculate() {
        const projectType = projectTypeSelect.value;
        const baseWidth = parseFloat(targetWidthInput.value) || 0;
        const baseLength = parseFloat(targetLengthInput.value) || 0;
        const ease = parseFloat(easePercentInput.value) || 0;
        const sStitches = parseFloat(swatchStitchesInput.value) || 20;
        const sRows = parseFloat(swatchRowsInput.value) || 28;
        const sYards = parseFloat(skeinYardsInput.value) || 220;
        const sGrams = parseFloat(skeinGramsInput.value) || 100;
        const waste = parseFloat(wasteFactorInput.value) || 0;

        easeValSpan.textContent = ease;

        // Adjust width based on ease
        const adjWidth = baseWidth * (1 + ease / 100);
        const adjCm = adjWidth * 2.54;
        const lengthCm = baseLength * 2.54;

        // Stitches and rows calculation (swatch is per 4 inches)
        let totalStitches = Math.round((adjWidth / 4) * sStitches);
        let totalRows = Math.round((baseLength / 4) * sRows);

        // Adjust calculations depending on project type
        let estimatedYards = 0;
        if (projectType === 'sweater') {
            // Approximate torso (front + back) + sleeves
            estimatedYards = (adjWidth * 2 * baseLength * (sStitches / 4) * (sRows / 4)) / 1800;
            // Better heuristic based on gauge and area
            const sqInches = adjWidth * baseLength * 2;
            estimatedYards = sqInches * (sStitches / 4) * (sRows / 4) * 0.00018;
        } else if (projectType === 'hat') {
            const sqInches = adjWidth * baseLength;
            estimatedYards = sqInches * 0.15;
        } else if (projectType === 'scarf') {
            const sqInches = adjWidth * baseLength;
            estimatedYards = sqInches * 0.18;
        } else if (projectType === 'socks') {
            estimatedYards = 350; // standard adult sock pair approximation
        } else {
            estimatedYards = (adjWidth * baseLength) * 0.15;
        }

        // Apply waste factor
        const finalYards = Math.ceil(estimatedYards * (1 + waste / 100));
        const finalMeters = Math.round(finalYards * 0.9144);

        // Skeins required
        const totalSkeins = Math.ceil(finalYards / sYards);
        const totalGrams = totalSkeins * sGrams;

        // Render outputs safely
        resAdjWidth.textContent = adjWidth.toFixed(1) + ' in';
        resAdjCm.textContent = adjCm.toFixed(1) + ' cm';
        resStitches.textContent = totalStitches.toLocaleString();
        resRows.textContent = totalRows.toLocaleString();
        resYards.textContent = finalYards.toLocaleString() + ' yd';
        resMeters.textContent = finalMeters.toLocaleString() + ' m';
        resSkeins.textContent = totalSkeins;
        resTotalGrams.textContent = totalGrams.toLocaleString();
    }

    const inputs = [projectTypeSelect, targetWidthInput, targetLengthInput, easePercentInput, swatchStitchesInput, swatchRowsInput, skeinYardsInput, skeinGramsInput, wasteFactorInput, needleSizeSelect];
    inputs.forEach(input => {
        if (input) {
            input.addEventListener('input', calculate);
            input.addEventListener('change', calculate);
        }
    });

    btnReset.addEventListener('click', () => {
        projectTypeSelect.value = 'sweater';
        targetWidthInput.value = '38';
        targetLengthInput.value = '24';
        easePercentInput.value = '5';
        swatchStitchesInput.value = '20';
        swatchRowsInput.value = '28';
        skeinYardsInput.value = '220';
        skeinGramsInput.value = '100';
        wasteFactorInput.value = '10';
        needleSizeSelect.value = 'US 6 / 4.00mm';
        calculate();
    });

    // Local storage saved projects handling
    function loadSavedProjects() {
        try {
            const saved = JSON.parse(localStorage.getItem('auraknit_projects')) || [];
            if (saved.length === 0) {
                savedList.innerHTML = '<p class="empty-msg">No saved projects yet. Configure parameters and click \'Save Project\'.</p>';
                return;
            }
            savedList.innerHTML = '';
            saved.forEach((proj, idx) => {
                const item = document.createElement('div');
                item.className = 'saved-item';
                item.innerHTML = `
                    <div class="saved-info">
                        <strong>${escapeHTML(proj.name)} (${proj.type})</strong>
                        <span>${proj.width}" wide, ${proj.skeins} skeins (${proj.yards} yd)</span>
                    </div>
                    <div class="saved-actions">
                        <button class="btn-sm" data-action="load" data-index="${idx}">Load</button>
                        <button class="btn-sm btn-danger" data-action="delete" data-index="${idx}">Del</button>
                    </div>
                `;
                savedList.appendChild(item);
            });
        } catch (e) {
            console.error('Failed to load saved projects', e);
        }
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    btnSave.addEventListener('click', () => {
        const projectName = prompt('Enter a name for this project:', `${projectTypeSelect.value.toUpperCase()} - ${targetWidthInput.value}"`);
        if (!projectName) return;

        const projectData = {
            name: projectName,
            type: projectTypeSelect.value,
            width: targetWidthInput.value,
            length: targetLengthInput.value,
            ease: easePercentInput.value,
            sStitches: swatchStitchesInput.value,
            sRows: swatchRowsInput.value,
            sYards: skeinYardsInput.value,
            sGrams: skeinGramsInput.value,
            waste: wasteFactorInput.value,
            needle: needleSizeSelect.value,
            skeins: resSkeins.textContent,
            yards: resYards.textContent
        };

        try {
            const saved = JSON.parse(localStorage.getItem('auraknit_projects')) || [];
            saved.unshift(projectData);
            localStorage.setItem('auraknit_projects', JSON.stringify(saved));
            loadSavedProjects();
        } catch (e) {
            alert('Could not save project to local storage.');
        }
    });

    savedList.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const idx = parseInt(btn.getAttribute('data-index'), 10);
        const action = btn.getAttribute('data-action');

        try {
            const saved = JSON.parse(localStorage.getItem('auraknit_projects')) || [];
            if (action === 'delete') {
                saved.splice(idx, 1);
                localStorage.setItem('auraknit_projects', JSON.stringify(saved));
                loadSavedProjects();
            } else if (action === 'load') {
                const p = saved[idx];
                if (p) {
                    projectTypeSelect.value = p.type;
                    targetWidthInput.value = p.width;
                    targetLengthInput.value = p.length;
                    easePercentInput.value = p.ease;
                    swatchStitchesInput.value = p.sStitches;
                    swatchRowsInput.value = p.sRows;
                    skeinYardsInput.value = p.sYards;
                    skeinGramsInput.value = p.sGrams;
                    wasteFactorInput.value = p.waste;
                    needleSizeSelect.value = p.needle;
                    calculate();
                }
            }
        } catch (err) {
            console.error('Error handling saved project action', err);
        }
    });

    // Initial run
    calculate();
    loadSavedProjects();
});
