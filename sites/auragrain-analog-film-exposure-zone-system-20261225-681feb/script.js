document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const filmIsoSelect = document.getElementById('filmIso');
    const baseShutterSelect = document.getElementById('baseShutter');
    const baseApertureSelect = document.getElementById('baseAperture');
    const filterFactorSelect = document.getElementById('filterFactor');
    const reciprocityFilmSelect = document.getElementById('reciprocityFilm');

    const resShutter = document.getElementById('resShutter');
    const resReciprocity = document.getElementById('resReciprocity');
    const resAperture = document.getElementById('resAperture');
    const resEv = document.getElementById('resEv');
    const resZone = document.getElementById('resZone');
    const resDevTime = document.getElementById('resDevTime');

    const zoneBlocks = document.querySelectorAll('.zone-block');
    const zoneDetails = document.getElementById('zoneDetails');
    
    const btnSaveLog = document.getElementById('btnSaveLog');
    const btnClearLogs = document.getElementById('btnClearLogs');
    const logTableBody = document.getElementById('logTableBody');
    const logCount = document.getElementById('logCount');

    let selectedZone = 5;

    const zoneData = {
        0: { name: "Zone 0: Pure Black", desc: "Maximum black with no detail in print. Complete shadow absence." },
        1: { name: "Zone I: Near Black", desc: "First hint of black, barely perceptible texture." },
        2: { name: "Zone II: Deep Shadow Detail", desc: "First textured shadow values. Crucial for rich analog contrast." },
        3: { name: "Zone III: Average Dark Textures", desc: "Textured dark surfaces, dark bark, deep shadows in open light." },
        4: { name: "Zone IV: Dark Foliage & Dark Skin", desc: "Dark foliage, weathered wood, dark stone." },
        5: { name: "Zone V: 18% Gray Midtone", desc: "The standard metered reference point. Normal development (N)." },
        6: { name: "Zone VI: Average Skin & Light Stone", desc: "Caucasian skin in sunlight, light weathered concrete, weathered stone." },
        7: { name: "Zone VII: Very Light Skin & Bright Surfaces", desc: "Bright textured snow, very light skin tones, glaring highlights with detail." },
        8: { name: "Zone VIII: White with Miniature Texture", desc: "Last zone with perceptible texture (e.g., white lace or sparkling snow highlights)." },
        9: { name: "Zone IX: High White / Near Luminous", desc: "Dazzling highlights, specular reflections, pure white without texture." },
        10: { name: "Zone X: Pure White Light Source", desc: "Light sources, unexposed specular highlights, absolute glare." }
    };

    // Handle Zone Selection
    zoneBlocks.forEach(block => {
        block.addEventListener('click', () => {
            zoneBlocks.forEach(b => b.classList.remove('active'));
            block.classList.add('active');
            selectedZone = parseInt(block.getAttribute('data-zone'), 10);
            
            const info = zoneData[selectedZone];
            let devInstruction = "Normal Dev (N)";
            if (selectedZone < 5) {
                const stopsBelow = 5 - selectedZone;
                devInstruction = `Expansion (+${stopsBelow} Stop${stopsBelow > 1 ? 's' : ''} / N+${stopsBelow})`;
            } else if (selectedZone > 5) {
                const stopsAbove = selectedZone - 5;
                devInstruction = `Contraction (-${stopsAbove} Stop${stopsAbove > 1 ? 's' : ''} / N-${stopsAbove})`;
            }

            zoneDetails.innerHTML = `
                <h3>${info.name}</h3>
                <p>${info.desc}</p>
                <p style="margin-top: 0.5rem; font-weight: 600; color: var(--accent-color);">Recommended Action: ${devInstruction}</p>
            `;
            
            calculateExposure();
        });
    });

    function formatShutter(seconds) {
        if (seconds >= 1) {
            return seconds + 's';
        } else {
            const denominator = Math.round(1 / seconds);
            return '1/' + denominator + 's';
        }
    }

    function calculateExposure() {
        const iso = parseFloat(filmIsoSelect.value);
        let baseS = parseFloat(baseShutterSelect.value);
        const baseA = parseFloat(baseApertureSelect.value);
        const filterFactor = parseFloat(filterFactorSelect.value);
        const reciprocityType = reciprocityFilmSelect.value;

        // Apply filter factor to shutter speed (each factor multiplies exposure time)
        let adjustedShutter = baseS * filterFactor;

        // Apply Zone placement compensation
        // If user meters for Zone V but wants shadow placed in Zone III, exposure needs 2 stops less light (faster shutter or smaller aperture)
        // Or if metering highlight for Zone VIII, exposure needs compensation.
        const zoneOffset = selectedZone - 5; // e.g. placing shadow in III means offset is 3 - 5 = -2 stops
        // If placing shadow in Zone III (-2 stops from V), we open up or lengthen exposure? 
        // Ansel Adams rule: Place shadows on Zone III -> give 2 stops less exposure than meter says if metering shadow? 
        // Standard metering reads scene as Zone V. If we place a shadow in Zone III, we give 2 stops LESS exposure (multiply shutter by 0.25).
        // Let's implement direct photographic adjustment formula:
        const zoneMultiplier = Math.pow(2, -zoneOffset);
        adjustedShutter = adjustedShutter * zoneMultiplier;

        // Reciprocity Failure Compensation
        let reciprocityAppliedText = "No Reciprocity Shift";
        if (adjustedShutter > 1 && reciprocityType !== 'none') {
            let compensated = adjustedShutter;
            if (reciprocityType === 'hp5') {
                // Ilford HP5+ empirical formula approx: t_c = t^1.31
                compensated = Math.pow(adjustedShutter, 1.31);
                reciprocityAppliedText = `HP5+ Reciprocity Shift (${formatShutter(Math.round(compensated))})`;
            } else if (reciprocityType === 'tmax') {
                // Kodak T-Max approx: t_c = t^1.15
                compensated = Math.pow(adjustedShutter, 1.15);
                reciprocityAppliedText = `T-Max Reciprocity Shift (${formatShutter(Math.round(compensated))})`;
            } else if (reciprocityType === 'acros') {
                // Acros has virtually no reciprocity failure up to 120 seconds
                compensated = adjustedShutter <= 120 ? adjustedShutter : adjustedShutter * 1.2;
                reciprocityAppliedText = `Acros II (Negligible Shift)`;
            }
            adjustedShutter = compensated;
        }

        // Estimate EV at ISO 100 for reference
        // EV = log2(A^2 / t) - log2(ISO / 100)
        const evCalc = Math.log2((baseA * baseA) / baseS) - Math.log2(iso / 100);

        // Update UI Outputs
        resShutter.textContent = formatShutter(adjustedShutter);
        resAperture.textContent = 'f/' + baseA;
        resReciprocity.textContent = reciprocityAppliedText;
        resEv.textContent = `EV ${evCalc.toFixed(1)} @ ISO ${iso}`;
        
        let devNote = "Normal Development (N)";
        if (selectedZone < 5) {
            devNote = `N+${5 - selectedZone} (Expansion)`;
        } else if (selectedZone > 5) {
            devNote = `N-${selectedZone - 5} (Contraction)`;
        }
        resZone.textContent = `Zone ${['0','I','II','III','IV','V','VI','VII','VIII','IX','X'][selectedZone]}`;
        resDevTime.textContent = devNote;
    }

    // Event Listeners for recalculation
    [filmIsoSelect, baseShutterSelect, baseApertureSelect, filterFactorSelect, reciprocityFilmSelect].forEach(el => {
        el.addEventListener('change', calculateExposure);
    });

    // Log Management (Local Storage)
    let shootLogs = JSON.parse(localStorage.getItem('auragrain_logs') || '[]');

    function renderLogs() {
        logTableBody.innerHTML = '';
        logCount.textContent = `${shootLogs.length} entries`;

        if (shootLogs.length === 0) {
            logTableBody.innerHTML = `<tr><td colspan="8" class="empty-row">No shoot entries recorded yet. Configure parameters and save.</td></tr>`;
            return;
        }

        shootLogs.forEach((log, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${log.timestamp}</td>
                <td>ISO ${log.iso}</td>
                <td>${log.shutter}</td>
                <td>${log.aperture}</td>
                <td>${log.filter}</td>
                <td>Zone ${log.zone}</td>
                <td>${log.devNote}</td>
                <td><button class="btn-delete" data-index="${index}">Delete</button></td>
            `;
            logTableBody.appendChild(tr);
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-index'), 10);
                shootLogs.splice(idx, 1);
                localStorage.setItem('auragrain_logs', JSON.stringify(shootLogs));
                renderLogs();
            });
        });
    }

    btnSaveLog.addEventListener('click', () => {
        const now = new Date();
        const timestamp = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        const newLog = {
            timestamp,
            iso: filmIsoSelect.value,
            shutter: resShutter.textContent,
            aperture: resAperture.textContent,
            filter: filterFactorSelect.options[filterFactorSelect.selectedIndex].text,
            zone: ['0','I','II','III','IV','V','VI','VII','VIII','IX','X'][selectedZone],
            devNote: resDevTime.textContent
        };

        shootLogs.unshift(newLog);
        localStorage.setItem('auragrain_logs', JSON.stringify(shootLogs));
        renderLogs();
    });

    btnClearLogs.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all saved shoot logs?')) {
            shootLogs = [];
            localStorage.removeItem('auragrain_logs');
            renderLogs();
        }
    });

    // Initial calculation & render
    calculateExposure();
    renderLogs();
});
