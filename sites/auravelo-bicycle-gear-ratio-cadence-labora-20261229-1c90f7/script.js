document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const wheelSizeSelect = document.getElementById("wheelSize");
    const customCircGroup = document.getElementById("customCircGroup");
    const customCircInput = document.getElementById("customCirc");
    const chainringsInput = document.getElementById("chainrings");
    const cassetteInput = document.getElementById("cassette");
    const cadenceInput = document.getElementById("cadence");
    const speedUnitSelect = document.getElementById("speedUnit");
    const saveProfileBtn = document.getElementById("saveProfileBtn");
    const resetBtn = document.getElementById("resetBtn");
    const profileList = document.getElementById("profileList");

    // Metric Elements
    const gearRangeVal = document.getElementById("gearRangeVal");
    const gearInchesRangeVal = document.getElementById("gearInchesRangeVal");
    const lowRatioVal = document.getElementById("lowRatioVal");
    const lowDevVal = document.getElementById("lowDevVal");
    const highRatioVal = document.getElementById("highRatioVal");
    const highDevVal = document.getElementById("highDevVal");
    const maxSpeedVal = document.getElementById("maxSpeedVal");
    const minSpeedVal = document.getElementById("minSpeedVal");
    const cadenceLabel = document.getElementById("cadenceLabel");

    // Tables
    const gearMatrixTable = document.getElementById("gearMatrixTable");
    const progressionTable = document.getElementById("progressionTable");
    const cadenceTable = document.getElementById("cadenceTable");

    // Tabs
    const tabButtons = document.querySelectorAll(".tab-btn");
    const tabContents = document.querySelectorAll(".tab-content");
    const cadenceChips = document.querySelectorAll(".chip");

    let activeCadenceForTable = 90;

    // Local storage key
    const STORAGE_KEY = "auravelo_saved_profiles";

    // Event Listeners for Tab Switching
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            tabButtons.forEach(b => b.classList.remove("active"));
            tabContents.forEach(c => c.classList.remove("active"));
            btn.classList.add("active");
            const targetId = btn.getAttribute("data-tab");
            document.getElementById(targetId).classList.add("active");
        });
    });

    // Cadence chips for cadence tab
    cadenceChips.forEach(chip => {
        chip.addEventListener("click", () => {
            cadenceChips.forEach(c => c.classList.remove("active"));
            chip.classList.add("active");
            activeCadenceForTable = parseInt(chip.getAttribute("data-cadence"), 10);
            calculateAll();
        });
    });

    wheelSizeSelect.addEventListener("change", () => {
        if (wheelSizeSelect.value === "custom") {
            customCircGroup.style.display = "block";
        } else {
            customCircGroup.style.display = "none";
        }
        calculateAll();
    });

    // Input listeners
    [customCircInput, chainringsInput, cassetteInput, cadenceInput, speedUnitSelect].forEach(el => {
        el.addEventListener("input", calculateAll);
        el.addEventListener("change", calculateAll);
    });

    resetBtn.addEventListener("click", () => {
        wheelSizeSelect.value = "2130";
        customCircGroup.style.display = "none";
        chainringsInput.value = "50, 34";
        cassetteInput.value = "11, 12, 13, 15, 17, 19, 21, 24, 28, 32, 36";
        cadenceInput.value = "90";
        speedUnitSelect.value = "kmh";
        calculateAll();
    });

    saveProfileBtn.addEventListener("click", () => {
        const name = prompt("Enter a name for this bicycle setup:", "My Road Setup");
        if (!name) return;

        const profile = {
            id: Date.now(),
            name: name.trim(),
            wheelSize: wheelSizeSelect.value,
            customCirc: customCircInput.value,
            chainrings: chainringsInput.value,
            cassette: cassetteInput.value,
            cadence: cadenceInput.value,
            speedUnit: speedUnitSelect.value
        };

        let profiles = getSavedProfiles();
        profiles.push(profile);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        renderSavedProfiles();
    });

    function getSavedProfiles() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    window.loadProfile = function(id) {
        const profiles = getSavedProfiles();
        const p = profiles.find(item => item.id === id);
        if (!p) return;

        wheelSizeSelect.value = p.wheelSize;
        if (p.wheelSize === "custom") {
            customCircGroup.style.display = "block";
            customCircInput.value = p.customCirc;
        } else {
            customCircGroup.style.display = "none";
        }
        chainringsInput.value = p.chainrings;
        cassetteInput.value = p.cassette;
        cadenceInput.value = p.cadence;
        speedUnitSelect.value = p.speedUnit;
        calculateAll();
    };

    window.deleteProfile = function(id) {
        let profiles = getSavedProfiles();
        profiles = profiles.filter(item => item.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
        renderSavedProfiles();
    };

    function renderSavedProfiles() {
        const profiles = getSavedProfiles();
        if (profiles.length === 0) {
            profileList.innerHTML = '<p class="empty-text">No saved setups yet.</p>';
            return;
        }

        profileList.innerHTML = profiles.map(p => `
            <div class="profile-item">
                <span onclick="loadProfile(${p.id})" title="Click to load">${escapeHtml(p.name)}</span>
                <button onclick="deleteProfile(${p.id})" title="Delete">&times;</button>
            </div>
        `).join("");
    }

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function parseNumbers(str) {
        return str.split(",").map(s => parseFloat(s.trim())).filter(n => !isNaN(n) && n > 0);
    }

    function calculateAll() {
        // Get circumference in mm
        let circMm = wheelSizeSelect.value === "custom" ? parseFloat(customCircInput.value) || 2130 : parseFloat(wheelSizeSelect.value);
        let circMeters = circMm / 1000;
        let circInches = circMm / 25.4;

        const chainrings = parseNumbers(chainringsInput.value);
        const cassette = parseNumbers(cassetteInput.value).sort((a, b) => a - b);
        const cadence = parseFloat(cadenceInput.value) || 90;
        const speedUnit = speedUnitSelect.value;

        cadenceLabel.textContent = cadence;

        if (chainrings.length === 0 || cassette.length === 0) {
            gearRangeVal.textContent = "--- ";
            return;
        }

        // Calculate ratios and gear inches
        // Gear Inches = (Chainring / Cog) * Wheel Diameter in inches
        let wheelDiameterInches = circInches / Math.PI;

        let allGears = [];
        chainrings.forEach(ring => {
            cassette.forEach(cog => {
                let ratio = ring / cog;
                let gearInches = ratio * wheelDiameterInches;
                let developmentMeters = ratio * circMeters;
                allGears.push({
                    ring,
                    cog,
                    ratio,
                    gearInches,
                    developmentMeters
                });
            });
        });

        allGears.sort((a, b) => a.gearInches - b.gearInches);

        const lowestGear = allGears[0];
        const highestGear = allGears[allGears.length - 1];
        const gearRange = (highestGear.gearInches / lowestGear.gearInches) * 100;

        gearRangeVal.textContent = gearRange.toFixed(0) + "%";
        gearInchesRangeVal.textContent = `Low ${lowestGear.gearInches.toFixed(1)}" - High ${highestGear.gearInches.toFixed(1)}"`;

        lowRatioVal.textContent = lowestGear.ratio.toFixed(2);
        lowDevVal.textContent = lowestGear.developmentMeters.toFixed(2) + " m / rev";

        highRatioVal.textContent = highestGear.ratio.toFixed(2);
        highDevVal.textContent = highestGear.developmentMeters.toFixed(2) + " m / rev";

        // Speed calculations
        // Speed (km/h) = Development (m) * Cadence (RPM) * 60 / 1000
        // Speed (mph) = Development (m) * Cadence (RPM) * 60 / 1609.344
        const multiplier = speedUnit === "kmh" ? 0.06 : 0.0372822715;
        const maxSpeed = highestGear.developmentMeters * cadence * multiplier;
        const minSpeed = lowestGear.developmentMeters * cadence * multiplier;

        maxSpeedVal.textContent = `${maxSpeed.toFixed(1)} ${speedUnit}`;
        minSpeedVal.textContent = `${minSpeed.toFixed(1)} ${speedUnit} (Min)`;

        renderGearMatrix(chainrings, cassette, wheelDiameterInches);
        renderProgressionTable(allGears);
        renderCadenceTable(chainrings, cassette, circMeters, speedUnit);
    }

    function renderGearMatrix(chainrings, cassette, wheelDiameterInches) {
        // Table header: Cogs (columns)
        let html = "<tr><th>Ring \\ Cog</th>";
        cassette.forEach(cog => {
            html += `<th>${cog}T</th>`;
        });
        html += "</tr>";

        // Rows: Chainrings (descending order usually for front)
        const sortedRings = [...chainrings].sort((a, b) => b - a);

        sortedRings.forEach(ring => {
            html += `<tr><th>${ring}T</th>`;
            cassette.forEach(cog => {
                let ratio = ring / cog;
                let gearInches = ratio * wheelDiameterInches;
                // Color intensity based on gear inches
                let intensity = Math.min(Math.max((gearInches - 25) / 100, 0.1), 0.8);
                let bgStyle = `background-color: rgba(56, 189, 248, ${intensity});`;
                html += `<td style="${bgStyle}" title="Ring ${ring}T, Cog ${cog}T">${gearInches.toFixed(1)}"</td>`;
            });
            html += "</tr>";
        });

        gearMatrixTable.innerHTML = html;
    }

    function renderProgressionTable(allGears) {
        let html = `<tr>
            <th>Gear #</th>
            <th>Combination</th>
            <th>Gear Inches</th>
            <th>Development</th>
            <th>Step Jump vs Prev</th>
        </tr>`;

        for (let i = 0; i < allGears.length; i++) {
            let g = allGears[i];
            let jumpStr = "-";
            if (i > 0) {
                let prev = allGears[i - 1];
                let jump = ((g.gearInches - prev.gearInches) / prev.gearInches) * 100;
                let jumpColor = jump > 15 ? "var(--danger)" : (jump < 5 ? "var(--warning)" : "var(--success)");
                jumpStr = `<span style="color: ${jumpColor}; font-weight: 600;">+${jump.toFixed(1)}%</span>`;
            }
            html += `<tr>
                <td>${i + 1}</td>
                <td>${g.ring}T &times; ${g.cog}T</td>
                <td>${g.gearInches.toFixed(1)}"</td>
                <td>${g.developmentMeters.toFixed(2)} m</td>
                <td>${jumpStr}</td>
            </tr>`;
        }

        progressionTable.innerHTML = html;
    }

    function renderCadenceTable(chainrings, cassette, circMeters, speedUnit) {
        const cadences = [60, 70, 80, 90, 100, 110];
        const multiplier = speedUnit === "kmh" ? 0.06 : 0.0372822715;

        let html = `<tr>
            <th>Combination</th>`;
        cadences.forEach(c => {
            html += `<th>${c} RPM</th>`;
        });
        html += `<th>@ ${activeCadenceForTable} RPM (${speedUnit})</th>`;
        html += `</tr>`;

        // Take a selection of representative gears or all gears if reasonable
        // Let's list all sorted unique gear combinations
        let allGears = [];
        chainrings.forEach(ring => {
            cassette.forEach(cog => {
                allGears.push({ ring, cog, dev: (ring / cog) * circMeters });
            });
        });
        allGears.sort((a, b) => (a.ring / a.cog) - (b.ring / b.cog));

        allGears.forEach(g => {
            html += `<tr>
                <td><strong>${g.ring}T &times; ${g.cog}T</strong></td>`;
            cadences.forEach(c => {
                let speed = g.dev * c * multiplier;
                let isHighlight = c === activeCadenceForTable;
                let style = isHighlight ? "background-color: var(--accent-glow); font-weight: 700; color: var(--accent-primary);" : "";
                html += `<td style="${style}">${speed.toFixed(1)}</td>`;
            });
            let activeSpeed = g.dev * activeCadenceForTable * multiplier;
            html += `<td><strong>${activeSpeed.toFixed(1)}</strong></td>`;
            html += `</tr>`;
        });

        cadenceTable.innerHTML = html;
    }

    // Initial setup
    renderSavedProfiles();
    calculateAll();
});
