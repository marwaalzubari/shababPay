function showMode(mode) {
    document.getElementById('standard-mode').classList.add('hidden');
    document.getElementById('strict-mode').classList.add('hidden');
    document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    
    if (mode === 'standard') {
        document.getElementById('standard-mode').classList.remove('hidden');
        document.querySelector('button[onclick*="standard"]').classList.add('active');
    } else {
        document.getElementById('strict-mode').classList.remove('hidden');
        document.querySelector('button[onclick*="strict"]').classList.add('active');
    }
}

function calculateBudget() {
    const budget = parseFloat(document.getElementById('budget').value);
    const spent = 15; // Example spent amount (hardcoded for demo)
    const remaining = budget - spent;
    document.getElementById('result').textContent = `Remaining: ${remaining} BD`;
}

function activateStrictMode() {
    const confirm = window.confirm("Activate Strict Mode for 7 days? You can't edit budgets or transactions until then. (Simulated - in real app, use physical card.)");
    if (confirm) {
        document.getElementById('strict-status').textContent = "Strict Mode Activated! No changes allowed for 7 days. (Timer would start here in full app.)";
        // In a real app, set a timer and lock edits.
    }
}