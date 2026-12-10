document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const wallAngleInput = document.getElementById('wall-angle');
    const valWallAngle = document.getElementById('val-wall-angle');
    
    const climberWeightInput = document.getElementById('climber-weight');
    const valWeight = document.getElementById('val-weight');
    
    const contactPointsSelect = document.getElementById('contact-points');
    const holdTypeSelect = document.getElementById('hold-type');
    
    const edgeDepthInput = document.getElementById('edge-depth');
    const valDepth = document.getElementById('val-depth');
    
    const gripStyleSelect = document.getElementById('grip-style');
    const surfaceTextureSelect = document.getElementById('surface-texture');
    
    // Output Elements
    const resNormalForce = document.getElementById('res-normal-force');
    const resShearForce = document.getElementById('res-shear-force');
    const resTendonStress = document.getElementById('res-tendon-stress');
    const resVGrade = document.getElementById('res-v-grade');
    const badgeGrade = document.getElementById('badge-grade');
    const descNormal = document.getElementById('desc-normal');
    const descShear = document.getElementById('desc-shear');
    const recommendationText = document.getElementById('recommendation-text');
    
    const btnReset = document.getElementById('btn-reset');
    const btnExport = document.getElementById('btn-export');
    
    // Canvas
    const canvas = document.getElementById('physics-canvas');
    const ctx = canvas.getContext('2d');

    // Physics Constants & Coefficients
    const frictionCoefficients = {
        'chalked': 0.65,
        'raw': 0.55,
        'polished': 0.35,
        'wooden': 0.45
    };

    const gripMultipliers = {
        'open': 1.1,  // Requires higher normal force due to finger geometry
        'half': 1.0,
        'full': 0.8   // Mechanical advantage of crimp reduces normal force needed but spikes tendon load
    };

    function calculatePhysics() {
        const angleDeg = parseFloat(wallAngleInput.value);
        const angleRad = (angleDeg * Math.PI) / 180;
        const mass = parseFloat(climberWeightInput.value);
        const points = parseInt(contactPointsSelect.value);
        const holdType = holdTypeSelect.value;
        const depth = parseFloat(edgeDepthInput.value);
        const gripStyle = gripStyleSelect.value;
        const textureKey = surfaceTextureSelect.value;
        
        const mu = frictionCoefficients[textureKey];
        const g = 9.81; // Gravity m/s^2
        const totalWeightN = mass * g;
        
        // Load distribution per active hand/contact point (assuming primary hand bears ~60% of vertical load on 2-3 point moves)
        const loadShare = points === 1 ? 1.0 : (points === 2 ? 0.7 : 0.5);
        const effectiveLoad = totalWeightN * loadShare;
        
        // Physics vector decomposition
        // Shear force (parallel to wall, pulling down)
        const shearForce = effectiveLoad * Math.cos(angleRad);
        
        // Normal force (perpendicular to wall, pressing into hold)
        // Gravity pulls away from overhanging wall (angle > 0), requiring active outward/downward push or pull
        // For overhangs, normal component needed to create friction against slip
        let normalForce = 0;
        if (angleDeg === 0) {
            normalForce = effectiveLoad * 0.1; // Minimal normal force needed on slab
        } else {
            // Overhang creates outward rotational force
            normalForce = Math.abs(effectiveLoad * Math.sin(angleRad)) + (shearForce / Math.max(mu, 0.1));
        }

        // Apply grip style multiplier
        normalForce *= gripMultipliers[gripStyle];

        // Tendon stress estimation (MPa equivalent index)
        // Crimp depth factor: shallower holds concentrate stress on distal interphalangeal and proximal pulleys (A2/A3)
        let depthFactor = Math.max(2, 40 / depth);
        let gripStressMultiplier = gripStyle === 'full' ? 1.8 : (gripStyle === 'half' ? 1.3 : 0.8);
        let tendonStressIndex = (normalForce / 100) * depthFactor * gripStressMultiplier;

        // V-Grade estimation algorithm based on difficulty factors
        let difficultyScore = (angleDeg / 10) + (15 / Math.max(depth, 4)) + (4 - points) * 1.5;
        if (holdType === 'sloper' && angleDeg > 20) difficultyScore += 2.5;
        if (holdType === 'pocket' && depth < 20) difficultyScore += 2.0;
        if (gripStyle === 'full') difficultyScore += 1.0;

        let vGradeStr = 'V0';
        let fontGradeStr = '4';
        if (difficultyScore > 14) { vGradeStr = 'V10+'; fontGradeStr = '8b+'; }
        else if (difficultyScore > 12) { vGradeStr = 'V8-V9'; fontGradeStr = '7c'; }
        else if (difficultyScore > 10) { vGradeStr = 'V6-V7'; fontGradeStr = '7a'; }
        else if (difficultyScore > 8) { vGradeStr = 'V4-V5'; fontGradeStr = '6b'; }
        else if (difficultyScore > 6) { vGradeStr = 'V2-V3'; fontGradeStr = '5+'; }
        else if (difficultyScore > 4) { vGradeStr = 'V1'; fontGradeStr = '5'; }

        // Update UI Text
        valWallAngle.textContent = angleDeg;
        valWeight.textContent = mass;
        valDepth.textContent = depth;
        
        resNormalForce.textContent = Math.round(normalForce);
        resShearForce.textContent = Math.round(shearForce);
        resTendonStress.textContent = tendonStressIndex.toFixed(1);
        resVGrade.textContent = `${vGradeStr} (${fontGradeStr})`;
        badgeGrade.textContent = `${vGradeStr} / ${fontGradeStr}`;

        descNormal.textContent = angleDeg === 0 ? 'Slab balance (minimal friction required)' : 'Active finger/toe opposition pressure';
        descShear.textContent = `Downward gravitational pull (${Math.round(effectiveLoad)}N load share)`;

        generateRecommendations(angleDeg, holdType, depth, gripStyle, tendonStressIndex, textureKey);
        drawCanvas(angleDeg, normalForce, shearForce);
    }

    function generateRecommendations(angle, holdType, depth, gripStyle, stress, texture) {
        let html = '<p>';
        let warnings = [];

        if (angle > 40 && holdType === 'sloper' && texture === 'polished') {
            warnings.push('<strong>High Slip Risk:</strong> Polished slopers on steep overhangs require exceptional body tension and precise heel/toe hooks to prevent skin micro-slip.');
        }

        if (gripStyle === 'full' && depth < 15) {
            warnings.push('<strong>High A2 Pulley Injury Risk:</strong> Closed crimping on shallow edges (<15mm) places extreme shear stress on finger flexor tendons. Consider switching to an open-hand grip.');
        }

        if (stress > 12) {
            warnings.push('<strong>Tendon Fatigue Alert:</strong> Calculated biomechanical stress is very high. Ensure adequate 3-5 minute rest intervals between burns to prevent overuse injuries.');
        } else {
            warnings.push('<strong>Ergonomic Balance:</strong> Current hold and wall parameters are within sustainable training limits for intermediate to advanced climbers.');
        }

        if (holdType === 'pocket' && depth < 12) {
            warnings.push('<strong>Mono/Bi-pocket Warning:</strong> Multi-finger load is concentrated onto 1-2 digits. Avoid dropping body weight abruptly.');
        }

        html += warnings.join('</p><p>') + '</p>';
        recommendationText.innerHTML = html;
    }

    function drawCanvas(angleDeg, normalForce, shearForce) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const cx = 300;
        const cy = 180;
        
        // Draw Wall Line
        const angleRad = (angleDeg * Math.PI) / 180;
        const wallLen = 220;
        
        // Wall angle vector (from vertical)
        const topX = cx - Math.sin(angleRad) * wallLen;
        const topY = cy - Math.cos(angleRad) * wallLen;
        const botX = cx + Math.sin(angleRad) * wallLen;
        const botY = cy + Math.cos(angleRad) * wallLen;

        // Wall background shading
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(topX, topY);
        ctx.lineTo(topX - 80, topY);
        ctx.lineTo(cx - 80, botY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(33, 44, 61, 0.4)';
        ctx.fill();

        // Draw Wall Surface
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.lineTo(botX, botY);
        ctx.strokeStyle = '#2a374a';
        ctx.lineWidth = 8;
        ctx.stroke();

        // Draw Hold at Center (cx, cy)
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, 2 * Math.PI);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0f141c';
        ctx.stroke();

        // Draw Climber Hold Point / Center of Mass indicator
        const maxForce = Math.max(normalForce, shearForce, 100);
        const scale = 70 / maxForce;

        const nLen = Math.min(Math.max(normalForce * scale, 30), 90);
        const sLen = Math.min(Math.max(shearForce * scale, 30), 90);

        // Normal Force Vector (Perpendicular to wall, pointing outward into wall)
        // Perpendicular angle to wall
        const perpAngle = angleRad - Math.PI / 2;
        const nTipX = cx + Math.cos(perpAngle) * nLen;
        const nTipY = cy + Math.sin(perpAngle) * nLen;
        
        drawArrow(cx, cy, nTipX, nTipY, '#38bdf8', 'Fn');

        // Shear Force Vector (Parallel to wall, pointing downwards)
        const sTipX = cx + Math.sin(angleRad) * sLen;
        const sTipY = cy + Math.cos(angleRad) * sLen;

        drawArrow(cx, cy, sTipX, sTipY, '#f43f5e', 'Fs');

        // Resultant Vector
        const resX = (nTipX - cx) + (sTipX - cx) + cx;
        const resY = (nTipY - cy) + (sTipY - cy) + cy;
        drawArrow(cx, cy, resX, resY, '#a855f7', 'R');

        ctx.restore();
    }

    function drawArrow(fromX, fromY, toX, toY, color, label) {
        const headLength = 10;
        const angle = Math.atan2(toY - fromY, toX - fromX);

        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6), toY - headLength * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6), toY - headLength * Math.sin(angle + Math.PI / 6));
        ctx.lineTo(toX, toY);
        ctx.fillStyle = color;
        ctx.fill();

        // Label
        ctx.font = '12px system-ui';
        ctx.fillStyle = '#f0f4f8';
        ctx.fillText(label, toX + 6, toY + 4);
    }

    // Event Listeners for Real-time Calculation
    [wallAngleInput, climberWeightInput, contactPointsSelect, holdTypeSelect, edgeDepthInput, gripStyleSelect, surfaceTextureSelect].forEach(element => {
        if (element) {
            element.addEventListener('input', calculatePhysics);
            element.addEventListener('change', calculatePhysics);
        }
    });

    // Reset Button
    btnReset.addEventListener('click', () => {
        wallAngleInput.value = 30;
        climberWeightInput.value = 70;
        contactPointsSelect.value = '3';
        holdTypeSelect.value = 'sloper';
        edgeDepthInput.value = 15;
        gripStyleSelect.value = 'half';
        surfaceTextureSelect.value = 'raw';
        calculatePhysics();
    });

    // Export Report Button
    btnExport.addEventListener('click', () => {
        const report = {
            app: 'AuraGrip Climbing Ergonomics Laboratory',
            timestamp: new Date().toISOString(),
            parameters: {
                wallAngle: wallAngleInput.value + ' deg',
                climberWeight: climberWeightInput.value + ' kg',
                contactPoints: contactPointsSelect.value,
                holdType: holdTypeSelect.value,
                edgeDepth: edgeDepthInput.value + ' mm',
                gripStyle: gripStyleSelect.value,
                surfaceTexture: surfaceTextureSelect.value
            },
            results: {
                normalForceN: resNormalForce.textContent,
                shearForceN: resShearForce.textContent,
                tendonStressIndex: resTendonStress.textContent,
                estimatedGrade: resVGrade.textContent
            }
        };

        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `auragrip-report-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    // Initial calculation on load
    calculatePhysics();
});
