document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const initialPrincipalInput = document.getElementById('initial-principal');
    const monthlyContribInput = document.getElementById('monthly-contrib');
    const annualReturnInput = document.getElementById('annual-return');
    const inflationRateInput = document.getElementById('inflation-rate');
    const timeHorizonInput = document.getElementById('time-horizon');
    const withdrawalRateInput = document.getElementById('withdrawal-rate');

    const returnValSpan = document.getElementById('return-val');
    const inflationValSpan = document.getElementById('inflation-val');
    const horizonValSpan = document.getElementById('horizon-val');
    const swrValSpan = document.getElementById('swr-val');

    const resFinalBalance = document.getElementById('res-final-balance');
    const resInflationAdj = document.getElementById('res-inflation-adj');
    const resTotalContrib = document.getElementById('res-total-contrib');
    const resPrincipalPct = document.getElementById('res-principal-pct');
    const resTotalInterest = document.getElementById('res-total-interest');
    const resInterestPct = document.getElementById('res-interest-pct');
    const resPassiveIncome = document.getElementById('res-passive-income');
    const resMonthlyPassive = document.getElementById('res-monthly-passive');

    const milestoneContainer = document.getElementById('milestone-container');
    const growthSvg = document.getElementById('growth-svg');
    const chartTooltip = document.getElementById('chart-tooltip');
    const tableBody = document.getElementById('table-body');
    const tableSearch = document.getElementById('table-search');

    const resetBtn = document.getElementById('reset-btn');
    const exportBtn = document.getElementById('export-btn');

    // Default Values
    const defaults = {
        principal: 10000,
        monthly: 750,
        returnRate: 7.5,
        inflation: 2.5,
        horizon: 25,
        swr: 4.0
    };

    let simulationData = [];

    // Format Currency
    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(amount);
    }

    // Main Calculation Engine
    function calculateCompoundInterest() {
        const P = parseFloat(initialPrincipalInput.value) || 0;
        const PMT = parseFloat(monthlyContribInput.value) || 0;
        const r = (parseFloat(annualReturnInput.value) || 0) / 100;
        const i = (parseFloat(inflationRateInput.value) || 0) / 100;
        const years = parseInt(timeHorizonInput.value) || 1;
        const swr = (parseFloat(withdrawalRateInput.value) || 0) / 100;

        // Update UI range readouts
        returnValSpan.textContent = (r * 100).toFixed(2);
        inflationValSpan.textContent = (i * 100).toFixed(2);
        horizonValSpan.textContent = years;
        swrValSpan.textContent = (swr * 100).toFixed(2);

        simulationData = [];
        let currentBalance = P;
        let totalInvested = P;
        let totalInterest = 0;

        const monthlyRate = r / 12;

        // Push Year 0
        simulationData.push({
            year: 0,
            startBalance: 0,
            contributions: P,
            interest: 0,
            endBalance: P,
            purchasingPower: P
        });

        for (let y = 1; y <= years; y++) {
            let yearStartBalance = currentBalance;
            let yearContribs = 0;
            let yearInterest = 0;

            for (let m = 1; m <= 12; m++) {
                let monthlyInterest = currentBalance * monthlyRate;
                currentBalance += monthlyInterest + PMT;
                yearInterest += monthlyInterest;
                yearContribs += PMT;
            }

            totalInvested += yearContribs;
            totalInterest += yearInterest;

            // Adjust purchasing power for cumulative inflation
            const inflFactor = Math.pow(1 + i, y);
            const purchasingPower = currentBalance / inflFactor;

            simulationData.push({
                year: y,
                startBalance: yearStartBalance,
                contributions: yearContribs,
                interest: yearInterest,
                endBalance: currentBalance,
                purchasingPower: purchasingPower
            });
        }

        updateDashboard(simulationData, totalInvested, totalInterest, swr);
        renderChart(simulationData);
        renderTable(simulationData, tableSearch.value);
    }

    // Update Summary Metrics & Milestones
    function updateDashboard(data, totalInvested, totalInterest, swr) {
        const finalRecord = data[data.length - 1];
        const finalBalance = finalRecord.endBalance;
        const finalInflAdj = finalRecord.purchasingPower;
        const totalPortfolio = finalBalance;

        resFinalBalance.textContent = formatCurrency(finalBalance);
        resInflationAdj.textContent = `Infl. Adj: ${formatCurrency(finalInflAdj)}`;
        resTotalContrib.textContent = formatCurrency(totalInvested);
        resTotalInterest.textContent = formatCurrency(totalInterest);

        const investedPct = totalPortfolio > 0 ? ((totalInvested / totalPortfolio) * 100).toFixed(1) : 0;
        const interestPct = totalPortfolio > 0 ? ((totalInterest / totalPortfolio) * 100).toFixed(1) : 0;

        resPrincipalPct.textContent = `${investedPct}% of portfolio`;
        resInterestPct.textContent = `${interestPct}% of portfolio`;

        const annualPassive = finalBalance * swr;
        const monthlyPassive = annualPassive / 12;

        resPassiveIncome.textContent = formatCurrency(annualPassive);
        resMonthlyPassive.textContent = `${formatCurrency(monthlyPassive)} / month`;

        // Milestones calculation
        updateMilestones(data);
    }

    // Financial Independence Milestones
    function updateMilestones(data) {
        const milestones = [
            { label: 'LeanFIRE ($500k)', target: 500000 },
            { label: 'Standard FIRE ($1M)', target: 1000000 },
            { label: 'Comfort FIRE ($1.5M)', target: 1500000 },
            { label: 'FatFIRE ($2.5M)', target: 2500000 }
        ];

        milestoneContainer.innerHTML = '';

        milestones.forEach(ms => {
            let achievedYear = null;
            for (let row of data) {
                if (row.endBalance >= ms.target) {
                    achievedYear = row.year;
                    break;
                }
            }

            const chip = document.createElement('div');
            chip.className = 'milestone-chip';
            chip.innerHTML = `
                <span class="ms-title">${ms.label}</span>
                <span class="ms-time">${achievedYear !== null ? `Year ${achievedYear}` : 'Beyond horizon'}</span>
            `;
            milestoneContainer.appendChild(chip);
        });
    }

    // Render SVG Growth Chart
    function renderChart(data) {
        growthSvg.innerHTML = '';
        if (data.length <= 1) return;

        const svgWidth = 800;
        const svgHeight = 320;
        const padding = 40;

        const maxBalance = Math.max(...data.map(d => d.endBalance)) || 1;
        const maxYears = data.length - 1;

        const getX = (year) => padding + (year / maxYears) * (svgWidth - padding * 2);
        const getY = (val) => svgHeight - padding - (val / maxBalance) * (svgHeight - padding * 2);

        // Generate Grid Lines
        const gridGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        for (let i = 0; i <= 4; i++) {
            let yVal = (maxBalance / 4) * i;
            let yPos = getY(yVal);
            
            let line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', padding);
            line.setAttribute('y1', yPos);
            line.setAttribute('x2', svgWidth - padding);
            line.setAttribute('y2', yPos);
            line.setAttribute('stroke', '#334155');
            line.setAttribute('stroke-dasharray', '4 4');
            gridGroup.appendChild(line);

            let text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', padding - 5);
            text.setAttribute('y', yPos + 4);
            text.setAttribute('fill', '#94a3b8');
            text.setAttribute('font-size', '10');
            text.setAttribute('text-anchor', 'end');
            text.textContent = `$${(yVal / 1000 >= 1000 ? (yVal/1000000).toFixed(1) + 'M' : (yVal/1000).toFixed(0) + 'k')}`;
            gridGroup.appendChild(text);
        }
        growthSvg.appendChild(gridGroup);

        // Create Paths for Principal vs Total Balance
        let balancePoints = '';
        let principalPoints = '';
        let cumulativePrincipal = parseFloat(initialPrincipalInput.value) || 0;
        const monthlyPmt = parseFloat(monthlyContribInput.value) || 0;

        data.forEach((d, index) => {
            let x = getX(d.year);
            let yBal = getY(d.endBalance);
            balancePoints += `${x},${yBal} `;

            let princ = cumulativePrincipal + (monthlyPmt * 12 * d.year);
            let yPrinc = getY(princ);
            principalPoints += `${x},${yPrinc} `;
        });

        // Balance Polygon Area
        let balanceArea = `${padding},${svgHeight - padding} ` + balancePoints + `${svgWidth - padding},${svgHeight - padding}`;
        let polyArea = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polyArea.setAttribute('points', balanceArea);
        polyArea.setAttribute('fill', 'rgba(56, 189, 248, 0.08)');
        growthSvg.appendChild(polyArea);

        // Principal Line
        let pLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        pLine.setAttribute('points', principalPoints);
        pLine.setAttribute('fill', 'none');
        pLine.setAttribute('stroke', '#818cf8');
        pLine.setAttribute('stroke-width', '2');
        growthSvg.appendChild(pLine);

        // Balance Line
        let bLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        bLine.setAttribute('points', balancePoints);
        bLine.setAttribute('fill', 'none');
        bLine.setAttribute('stroke', '#38bdf8');
        bLine.setAttribute('stroke-width', '3');
        growthSvg.appendChild(bLine);

        // Interactive Hover Circles
        data.forEach((d) => {
            let x = getX(d.year);
            let yBal = getY(d.endBalance);

            let circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', yBal);
            circle.setAttribute('r', '4');
            circle.setAttribute('fill', '#38bdf8');
            circle.style.cursor = 'pointer';
            circle.style.transition = 'r 0.2s';

            circle.addEventListener('mouseenter', (e) => {
                circle.setAttribute('r', '7');
                chartTooltip.innerHTML = `<strong>Year ${d.year}</strong><br>Balance: ${formatCurrency(d.endBalance)}<br>Interest: ${formatCurrency(d.endBalance - (parseFloat(initialPrincipalInput.value) + parseFloat(monthlyContribInput.value)*12*d.year))}`;
                chartTooltip.classList.remove('hidden');
                
                const rect = growthSvg.getBoundingClientRect();
                chartTooltip.style.left = `${e.clientX - rect.left + 15}px`;
                chartTooltip.style.top = `${e.clientY - rect.top - 40}px`;
            });

            circle.addEventListener('mouseleave', () => {
                circle.setAttribute('r', '4');
                chartTooltip.classList.add('hidden');
            });

            growthSvg.appendChild(circle);
        });
    }

    // Render Amortization Table
    function renderTable(data, filter = '') {
        tableBody.innerHTML = '';

        const filtered = data.filter(d => {
            if (!filter) return true;
            return d.year.toString().includes(filter) || formatCurrency(d.endBalance).toLowerCase().includes(filter.toLowerCase());
        });

        filtered.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>Year ${row.year}</td>
                <td>${formatCurrency(row.startBalance)}</td>
                <td>+${formatCurrency(row.contributions)}</td>
                <td>+${formatCurrency(row.interest)}</td>
                <td><strong>${formatCurrency(row.endBalance)}</strong></td>
                <td>${formatCurrency(row.purchasingPower)}</td>
            `;
            tableBody.appendChild(tr);
        });
    }

    // Reset Button Handler
    resetBtn.addEventListener('click', () => {
        initialPrincipalInput.value = defaults.principal;
        monthlyContribInput.value = defaults.monthly;
        annualReturnInput.value = defaults.returnRate;
        inflationRateInput.value = defaults.inflation;
        timeHorizonInput.value = defaults.horizon;
        withdrawalRateInput.value = defaults.swr;
        tableSearch.value = '';
        calculateCompoundInterest();
    });

    // Export CSV Handler
    exportBtn.addEventListener('click', () => {
        let csvContent = 'data:text/csv;charset=utf-8,Year,Starting Balance,Contributions,Interest Earned,Ending Balance,Purchasing Power\n';
        simulationData.forEach(row => {
            csvContent += `${row.year},${row.startBalance.toFixed(2)},${row.contributions.toFixed(2)},${row.interest.toFixed(2)},${row.endBalance.toFixed(2)},${row.purchasingPower.toFixed(2)}\n`;
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', 'auracalc_wealth_simulation.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    // Event Listeners for inputs
    [initialPrincipalInput, monthlyContribInput, annualReturnInput, inflationRateInput, timeHorizonInput, withdrawalRateInput].forEach(input => {
        input.addEventListener('input', calculateCompoundInterest);
    });

    tableSearch.addEventListener('input', (e) => {
        renderTable(simulationData, e.target.value);
    });

    // Initial Load Calculation
    calculateCompoundInterest();
});
