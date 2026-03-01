// Dashboard Application State (session-scoped; also exposed for chatbot on this page)
function getDefaultAllocations() {
    return [
        { id: 'needs', name: 'Needs (food, transport, essentials)', percentage: 50, amount: 0 },
        { id: 'wants', name: 'Wants (entertainment, outings)', percentage: 30, amount: 0 },
        { id: 'savings', name: 'Savings', percentage: 20, amount: 0 }
    ];
}

const appState = {
    transactions: [],
    budget: {
        amount: 0,
        type: 'monthly',
        setDate: null,
        allocations: getDefaultAllocations()
    },
    goals: [],
    badges: [],
    level: 1,
    points: 0,
    strictMode: {
        active: false,
        startDate: null,
        endDate: null,
        period: 0,
        selectedPeriod: null
    },
    lessons: {
        'needs-wants': { completed: false, progress: 0 },
        'savings': { completed: false, progress: 0 },
        'planning': { completed: false, progress: 0 },
        'responsible': { completed: false, progress: 0 }
    },
    quizzes: {
        'needs-wants': { completed: false, score: 0 },
        'savings': { completed: false, score: 0 },
        'budget': { completed: false, score: 0 }
    },
    gamesCompleted: []
};
if (typeof window !== 'undefined') window.appState = appState;

const POINTS_PER_LEVEL = 500;

function getLevelProgress() {
    const points = appState.points || 0;
    const level = Math.floor(points / POINTS_PER_LEVEL) + 1;
    const pointsInCurrentLevel = points % POINTS_PER_LEVEL;
    const pointsNeededForNext = POINTS_PER_LEVEL - pointsInCurrentLevel;
    return {
        level,
        points,
        pointsInCurrentLevel,
        pointsNeededForNext,
        pointsPerLevel: POINTS_PER_LEVEL,
        percentToNext: (pointsInCurrentLevel / POINTS_PER_LEVEL) * 100
    };
}

// Available Badges (expandable; +10 points each when unlocked)
const availableBadges = [
    { id: 'first-transaction', name: 'First Step', icon: '🎯', description: 'Record your first transaction', unlocked: false },
    { id: 'budget-setter', name: 'Budget Master', icon: '💰', description: 'Set your first budget', unlocked: false },
    { id: 'goal-setter', name: 'Goal Getter', icon: '🎯', description: 'Create your first saving goal', unlocked: false },
    { id: 'week-complete', name: 'Week Warrior', icon: '⚡', description: 'Complete a week without overspending', unlocked: false },
    { id: 'strict-complete', name: 'Discipline Badge', icon: '🔒', description: 'Complete Strict Mode challenge', unlocked: false },
    { id: 'lesson-master', name: 'Student', icon: '📚', description: 'Complete all financial lessons', unlocked: false },
    { id: 'quiz-master', name: 'Quiz Master', icon: '🧩', description: 'Score 100% on all quizzes', unlocked: false },
    { id: 'saver', name: 'Super Saver', icon: '💎', description: 'Save 100 BD total', unlocked: false },
    { id: 'first-goal-done', name: 'Goal Crusher', icon: '🏆', description: 'Complete your first saving goal', unlocked: false },
    { id: 'three-goals', name: 'Triple Threat', icon: '🎪', description: 'Complete 3 saving goals', unlocked: false },
    { id: 'game-saver', name: 'Game Saver', icon: '🕹️', description: 'Complete a savings game', unlocked: false },
    { id: 'decision-pro', name: 'Decision Pro', icon: '🎲', description: 'Complete a decision scenario', unlocked: false }
];

// Initialize App (session-based: load from server first)
document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    if (!appState.budget.allocations || !appState.budget.allocations.length) {
        appState.budget.allocations = getDefaultAllocations();
    }
    applyThemeFromStorage();
    initDashboardThemeToggle();
    initializeDashboard();

    const gate = document.getElementById('budgetSetupGate');
    if (gate && !hasBudgetSet()) {
        gate.style.display = 'flex';
        const totalInput = document.getElementById('gateBudgetAmount');
        totalInput.value = '';
        renderAllocationsInGate();
        totalInput.addEventListener('input', () => {
            const total = parseFloat(totalInput.value) || 0;
            recalcAllocationAmountsFromTotal(total);
            renderAllocationsInGate();
            updateGateAllocationsTotal();
        });
        document.getElementById('gateBudgetType').value = appState.budget.type || 'monthly';
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                await fetch('/api/logout', { method: 'POST', credentials: 'include' });
            } catch (err) {}
            localStorage.removeItem('shababPay_loggedIn');
            localStorage.removeItem('shababPay_userEmail');
            localStorage.removeItem('shababPay_userName');
            window.location.href = '/login';
        });
    }
    updateUI();
    setCurrentDate();
    setupEventListeners();
    checkBudgetExceeded();
    checkReminders();
    setInterval(checkReminders, 60000);
});

// Load data from session (server); persists only for current login session
async function loadData() {
    try {
        const res = await fetch('/api/session_data', { credentials: 'include' });
        if (res.ok) {
            const data = await res.json();
            if (data && typeof data === 'object') {
                Object.assign(appState, data);
                return;
            }
        }
    } catch (e) {}
}

// Save data to session (server)
function saveData() {
    fetch('/api/session_data', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appState)
    }).catch(() => {});
}

// Theme: use same key as rest of site so dark mode applies everywhere
const THEME_KEY = 'shababpay-theme';
function applyThemeFromStorage() {
    const saved = localStorage.getItem(THEME_KEY);
    document.body.classList.toggle('dark-mode', saved === 'dark');
}
function setDarkMode(enabled) {
    document.body.classList.toggle('dark-mode', enabled);
    try {
        localStorage.setItem(THEME_KEY, enabled ? 'dark' : 'light');
    } catch (e) {}
}
function initDashboardThemeToggle() {
    const btn = document.getElementById('dashboardThemeToggle');
    if (!btn) return;
    btn.setAttribute('aria-label', document.body.classList.contains('dark-mode') ? 'Switch to light mode' : 'Switch to dark mode');
    btn.addEventListener('click', () => {
        const isDark = document.body.classList.contains('dark-mode');
        setDarkMode(!isDark);
        btn.setAttribute('aria-label', !isDark ? 'Switch to light mode' : 'Switch to dark mode');
        btn.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
    });
    btn.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
}

// Sync backend mode when Strict Mode is active (e.g. after refresh or server restart)
function syncStrictModeToBackend() {
    if (appState.strictMode.active) {
        fetch('/set_mode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'strict' })
        }).catch(() => console.log("set_mode sync failed"));
    }
}

// Initialize Dashboard
function initializeDashboard() {
    // Ensure backend knows we're in strict mode (so /check_unlock returns mode: "strict")
    syncStrictModeToBackend();

    // Setup sidebar navigation
    document.querySelectorAll('.sidebar-link').forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            // Only prevent default if it's a hash link
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const section = link.getAttribute('data-section') || href.substring(1);
                showSection(section);
                // Update URL hash
                window.location.hash = section;
            }
        });
    });

    // Check Strict Mode status
    checkStrictModeStatus();
    
    // Handle initial hash navigation
    handleHashNavigation();
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter tabs
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const filter = tab.getAttribute('data-filter');
            filterTransactions(filter);
        });
    });
    // Budget modal: when total amount changes, update suggested allocations
    const budgetAmountEl = document.getElementById('budgetAmount');
    if (budgetAmountEl) {
        budgetAmountEl.addEventListener('input', function() {
            const total = parseFloat(this.value) || 0;
            recalcAllocationAmountsFromTotal(total);
            if (document.getElementById('budgetModal')?.classList.contains('active')) {
                renderAllocationsInModal();
            }
        });
    }
}

// Show Section
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });

    // Show selected section
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.add('active');
        // Smooth scroll to section
        setTimeout(() => {
            section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }

    // Update sidebar active state
    document.querySelectorAll('.sidebar-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('data-section') === sectionId) {
            link.classList.add('active');
        }
    });

    // Update section-specific content
    if (sectionId === 'overview') {
        updateOverview();
    } else if (sectionId === 'spending') {
        displayTransactions();
    } else if (sectionId === 'budget') {
        updateBudgetDisplay();
    } else if (sectionId === 'goals') {
        displayGoals();
    } else if (sectionId === 'badges') {
        displayBadges();
    } else if (sectionId === 'reports') {
        updateReports();
    } else if (sectionId === 'games') {
        updateGamesDisplay();
    } else if (sectionId === 'strict-mode') {
        updateStrictModeDisplay();
    }
}

// Handle hash navigation from homepage
function handleHashNavigation() {
    const hash = window.location.hash.substring(1); // Remove #
    if (hash) {
        // Wait for DOM to be ready
        setTimeout(() => {
            showSection(hash);
        }, 300);
    }
}

// Check for hash on page load
window.addEventListener('load', handleHashNavigation);
window.addEventListener('hashchange', handleHashNavigation);

// Set Current Date
function setCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    if (dateElement) {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateElement.textContent = now.toLocaleDateString('en-US', options);
    }
}

// Update UI (sync across Budget, Spending, Goals)
function updateUI() {
    updateOverview();
    displayTransactions();
    updateBudgetDisplay();
    displayGoals();
    displayBadges();
    updateReports();
    updateGamesDisplay();
    updateStrictModeDisplay();
    updateUserStats();
}

// Update Overview — uses total spending vs budget for this cycle
function updateOverview() {
    const totalSpent = getTotalSpent();
    const budget = appState.budget.amount || 0;
    const remaining = Math.max(0, budget - totalSpent);
    const progress = budget > 0 ? (totalSpent / budget) * 100 : 0;

    document.getElementById('currentBudget').textContent = budget.toFixed(2) + ' BD';
    document.getElementById('totalSpent').textContent = totalSpent.toFixed(2) + ' BD';
    document.getElementById('remainingBudget').textContent = remaining.toFixed(2) + ' BD';
    document.getElementById('activeGoals').textContent = appState.goals.filter(g => !g.completed).length;

    const progressFill = document.getElementById('weeklyProgress');
    if (progressFill) {
        progressFill.style.width = Math.min(progress, 100) + '%';
        document.getElementById('progressText').textContent = `${progress.toFixed(1)}% of budget used`;
    }
    displayRecentTransactions();
}

// Total spent (all transactions in this session) — used for budget tracking
function getTotalSpent() {
    return appState.transactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);
}

// Get Weekly Spent (for reports / display by period)
function getWeeklySpent() {
    const now = new Date();
    const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
    weekStart.setHours(0, 0, 0, 0);
    return appState.transactions
        .filter(t => {
            const transDate = new Date(t.date);
            return transDate >= weekStart;
        })
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
}

// Display Recent Transactions
function displayRecentTransactions() {
    const container = document.getElementById('recentTransactions');
    const recent = appState.transactions.slice(-5).reverse();

    if (recent.length === 0) {
        container.innerHTML = '<p class="empty-state">No transactions yet. Start tracking your spending!</p>';
        return;
    }

    container.innerHTML = recent.map(t => `
        <div class="transaction-item">
            <div class="transaction-info">
                <h4>${t.description}</h4>
                <p>${formatDate(t.date)} • ${t.category}</p>
            </div>
            <div class="transaction-amount">${parseFloat(t.amount).toFixed(2)} BD</div>
        </div>
    `).join('');
}

// Display All Transactions (Edit/Delete only in Standard Mode)
function displayTransactions() {
    const container = document.getElementById('allTransactions');
    if (appState.transactions.length === 0) {
        container.innerHTML = '<p class="empty-state">No transactions recorded yet.</p>';
        return;
    }
    const canEdit = !appState.strictMode.active;
    container.innerHTML = appState.transactions.slice().reverse().map(t => `
        <div class="transaction-item" data-id="${t.id}">
            <div class="transaction-info">
                <h4>${escapeHtml(t.description)}</h4>
                <p>${formatDate(t.date)} • ${escapeHtml(t.category)}</p>
            </div>
            <div class="transaction-amount">${parseFloat(t.amount).toFixed(2)} BD</div>
            ${canEdit ? `<div class="transaction-actions">
                <button type="button" class="btn-icon" onclick="openEditTransactionModal(${t.id})" title="Edit">✏️</button>
                <button type="button" class="btn-icon btn-icon-danger" onclick="deleteTransaction(${t.id})" title="Delete">🗑️</button>
            </div>` : ''}
        </div>
    `).join('');
}

// Filter Transactions
async function waitForCardConfirmation(timeoutMs = 12000) {
  const confirmation = document.getElementById('cardConfirmation');
  const submitBtn = document.getElementById('submitTransactionBtn');
  const messageEl = document.getElementById('cardConfirmationMessage');

  if (!confirmation) return false;

  confirmation.dataset.confirmed = "false";
  if (submitBtn) submitBtn.disabled = true;

  const start = Date.now();
  if (messageEl) messageEl.textContent = "📌 Please tap your commitment card...";

  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch('/check_unlock', { cache: 'no-store' });
      const data = await res.json();

      if (data.mode === "strict" && data.unlocked === true) {
        confirmation.dataset.confirmed = "true";
        if (submitBtn) submitBtn.disabled = false;
        if (messageEl) messageEl.textContent = "✅ Card confirmed. You can add the transaction now.";
        return true;
      }
    } catch (e) {
      
    }

    await new Promise(r => setTimeout(r, 500));
  }

  if (messageEl) messageEl.textContent = "⏳ Timeout. Tap the card again.";
  return false;
}
function filterTransactions(filter) {
    const container = document.getElementById('allTransactions');
    let filtered = [...appState.transactions];

    const now = new Date();
    if (filter === 'today') {
        const today = new Date(now.setHours(0, 0, 0, 0));
        filtered = filtered.filter(t => new Date(t.date) >= today);
    } else if (filter === 'week') {
        const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
        weekStart.setHours(0, 0, 0, 0);
        filtered = filtered.filter(t => new Date(t.date) >= weekStart);
    } else if (filter === 'month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        filtered = filtered.filter(t => new Date(t.date) >= monthStart);
    }

    if (filtered.length === 0) {
        container.innerHTML = '<p class="empty-state">No transactions found for this period.</p>';
        return;
    }
    const canEdit = !appState.strictMode.active;
    container.innerHTML = filtered.slice().reverse().map(t => `
        <div class="transaction-item" data-id="${t.id}">
            <div class="transaction-info">
                <h4>${escapeHtml(t.description)}</h4>
                <p>${formatDate(t.date)} • ${escapeHtml(t.category)}</p>
            </div>
            <div class="transaction-amount">${parseFloat(t.amount).toFixed(2)} BD</div>
            ${canEdit ? `<div class="transaction-actions">
                <button type="button" class="btn-icon" onclick="openEditTransactionModal(${t.id})" title="Edit">✏️</button>
                <button type="button" class="btn-icon btn-icon-danger" onclick="deleteTransaction(${t.id})" title="Delete">🗑️</button>
            </div>` : ''}
        </div>
    `).join('');
}

// Open Add Transaction Modal
function openAddTransactionModal() {
    const modal = document.getElementById('transactionModal');
    modal.classList.add('active');
    document.getElementById('transactionDate').valueAsDate = new Date();
    
    // Check if Strict Mode is active
    if (appState.strictMode.active) {
         //waitForCardConfirmation();
         startCardConfirmation();
        const confirmation = document.getElementById('cardConfirmation');
        const submitBtn = document.getElementById('submitTransactionBtn');
        const messageEl = document.getElementById('cardConfirmationMessage');

        if (confirmation) {
            confirmation.style.display = 'block';
            confirmation.dataset.confirmed = "false";
        }
        if (submitBtn) {
            submitBtn.disabled = true;
        }
        if (messageEl) {
            messageEl.textContent = '⚠️ Strict Mode Active: Card confirmation required';
            messageEl.style.color = '';
        }
    } else {
        const confirmation = document.getElementById('cardConfirmation');
        const submitBtn = document.getElementById('submitTransactionBtn');

        if (confirmation) {
            confirmation.style.display = 'none';
            confirmation.dataset.confirmed = "false";
        }
        if (submitBtn) {
            submitBtn.disabled = false;
        }

    }
   
}

// Add Transaction
async function addTransaction(event) {
    event.preventDefault();

    // Strict Mode gate: require NFC confirmation before allowing submission
    if (appState.strictMode.active) {
        const confirmation = document.getElementById('cardConfirmation');
        const alreadyConfirmed = confirmation && confirmation.dataset.confirmed === "true";

        if (!alreadyConfirmed) {
            const ok = await confirmCardBeforeSubmit();
            if (!ok) {
                alert('Please confirm with your commitment card first!');
                return;
            }
        }
    }

    const transaction = {
        id: Date.now(),
        amount: parseFloat(document.getElementById('transactionAmount').value),
        description: document.getElementById('transactionDescription').value,
        category: document.getElementById('transactionCategory').value,
        date: document.getElementById('transactionDate').value,
        timestamp: new Date().toISOString()
    };

    appState.transactions.push(transaction);
    saveData();

    checkBudgetExceeded();

    if (appState.transactions.length === 1) {
        unlockBadge('first-transaction');
    }

    closeModal('transactionModal');
    updateUI();

    // Reset form
    document.getElementById('transactionForm').reset();

    // Reset confirmation state for next transaction
    const confirmation = document.getElementById('cardConfirmation');
    if (appState.strictMode.active && confirmation) {
        confirmation.dataset.confirmed = "false";
        const submitBtn = document.getElementById('submitTransactionBtn');
        if (submitBtn) submitBtn.disabled = true;
        const messageEl = document.getElementById('cardConfirmationMessage');
        if (messageEl) {
            messageEl.textContent = '⚠️ Strict Mode Active: Card confirmation required';
            messageEl.style.color = '';
        }
    }
}

function openEditTransactionModal(id) {
    if (appState.strictMode.active) return;
    const t = appState.transactions.find(tr => tr.id === id);
    if (!t) return;
    document.getElementById('editTransactionId').value = id;
    document.getElementById('editTransactionAmount').value = t.amount;
    document.getElementById('editTransactionDescription').value = t.description;
    document.getElementById('editTransactionCategory').value = t.category || 'other';
    document.getElementById('editTransactionDate').value = (t.date || '').toString().slice(0, 10);
    document.getElementById('editTransactionModal').classList.add('active');
}

function saveEditTransaction(event) {
    event.preventDefault();
    const id = parseInt(document.getElementById('editTransactionId').value, 10);
    const t = appState.transactions.find(tr => tr.id === id);
    if (!t) return;
    t.amount = parseFloat(document.getElementById('editTransactionAmount').value);
    t.description = document.getElementById('editTransactionDescription').value.trim();
    t.category = document.getElementById('editTransactionCategory').value;
    t.date = document.getElementById('editTransactionDate').value;
    saveData();
    closeModal('editTransactionModal');
    updateUI();
    showNotification('Transaction updated.');
}

function deleteTransaction(id) {
    if (appState.strictMode.active) return;
    if (!confirm('Delete this transaction?')) return;
    const idx = appState.transactions.findIndex(tr => tr.id === id);
    if (idx !== -1) {
        appState.transactions.splice(idx, 1);
        saveData();
        updateUI();
        showNotification('Transaction deleted.');
    }
}

// Real Card Confirmation via NFC status
//const NFC_STATUS_URL = 'http://127.0.0.1:5000/check_unlock';
const NFC_STATUS_URL = '/check_unlock';

// Prevent multiple concurrent polling loops from overwriting each other
let nfcPollingAbort = false;

async function confirmCardBeforeSubmit(timeoutMs = 15000, intervalMs = 500) {
    const confirmation = document.getElementById('cardConfirmation');
    const messageEl = document.getElementById('cardConfirmationMessage');
    const submitBtn = document.getElementById('submitTransactionBtn');
    const confirmBtn = document.getElementById('confirmCardBtn');

    // If UI elements are missing, still try polling and just return true/false
    const hasUI = !!(confirmation && messageEl && submitBtn);

    nfcPollingAbort = false;

    if (hasUI) {
        confirmation.dataset.confirmed = "false";
        submitBtn.disabled = true;
        messageEl.textContent = '📌 Please tap your commitment card...';
        messageEl.style.color = '';
        if (confirmBtn) confirmBtn.disabled = true;
    }

    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs && !nfcPollingAbort) {
        try {
            const res = await fetch(`${NFC_STATUS_URL}?t=${Date.now()}`, { cache: 'no-store' });
            if (!res.ok) {
                await new Promise(r => setTimeout(r, intervalMs));
                continue;
            }
            const status = await res.json();

            if (status.mode === "strict" && status.unlocked === true) {
                if (hasUI) {
                    confirmation.dataset.confirmed = "true";
                    submitBtn.disabled = false;
                    messageEl.textContent = '✅ Card confirmed!';
                    messageEl.style.color = 'green';
                    if (confirmBtn) confirmBtn.disabled = false;
                }
                return true;
            }
        } catch (e) {
            // Ignore transient errors during polling
        }

        await new Promise(r => setTimeout(r, intervalMs));
    }

    // Only show failure message if user was never confirmed (another poll loop may have succeeded)
    if (hasUI && confirmation.dataset.confirmed !== "true") {
        confirmation.dataset.confirmed = "false";
        submitBtn.disabled = true;
        messageEl.textContent = '❌ No card detected. Please tap again.';
        messageEl.style.color = 'red';
        if (confirmBtn) confirmBtn.disabled = false;
    }
    return false;
}

// Button hook used by dashboard.html
function startCardConfirmation() {
    nfcPollingAbort = true; // cancel any existing poll so we start fresh
    const p = confirmCardBeforeSubmit();
    p.catch(() => {});
}

function hasBudgetSet() {
    return (appState.budget.amount || 0) > 0;
}

function recalcAllocationAmountsFromTotal(total) {
    if (!appState.budget.allocations) return;
    appState.budget.allocations.forEach(a => {
        a.amount = total * (a.percentage / 100);
    });
}

function renderAllocationsInGate() {
    const list = document.getElementById('gateAllocationsList');
    if (!list) return;
    const total = parseFloat(document.getElementById('gateBudgetAmount')?.value) || 0;
    const allocs = appState.budget.allocations || getDefaultAllocations();
    list.innerHTML = allocs.map((a, i) => `
        <div class="allocation-row" data-index="${i}">
            <input type="text" class="alloc-name" data-index="${i}" value="${escapeAttr(a.name)}" placeholder="Category name">
            <input type="number" class="alloc-pct" data-index="${i}" min="0" max="100" step="0.5" value="${a.percentage.toFixed(1)}" title="%">
            <input type="number" class="alloc-amt" data-index="${i}" min="0" step="0.01" value="${a.amount.toFixed(2)}" title="BD">
        </div>
    `).join('');
    list.querySelectorAll('.alloc-pct').forEach(inp => {
        inp.addEventListener('input', function() {
            const i = parseInt(this.dataset.index, 10);
            const total = parseFloat(document.getElementById('gateBudgetAmount')?.value) || 0;
            const pct = parseFloat(this.value) || 0;
            appState.budget.allocations[i].percentage = pct;
            appState.budget.allocations[i].amount = total * (pct / 100);
            renderAllocationsInGate();
            updateGateAllocationsTotal();
        });
    });
    list.querySelectorAll('.alloc-amt').forEach(inp => {
        inp.addEventListener('input', function() {
            const i = parseInt(this.dataset.index, 10);
            const total = parseFloat(document.getElementById('gateBudgetAmount')?.value) || 0;
            const amt = parseFloat(this.value) || 0;
            appState.budget.allocations[i].amount = amt;
            appState.budget.allocations[i].percentage = total > 0 ? (amt / total) * 100 : 0;
            renderAllocationsInGate();
            updateGateAllocationsTotal();
        });
    });
    list.querySelectorAll('.alloc-name').forEach(inp => {
        inp.addEventListener('change', function() {
            const i = parseInt(this.dataset.index, 10);
            appState.budget.allocations[i].name = this.value.trim() || appState.budget.allocations[i].name;
        });
    });
    updateGateAllocationsTotal();
}

function escapeAttr(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function updateGateAllocationsTotal() {
    const el = document.getElementById('gateAllocationsTotal');
    if (!el) return;
    const allocs = appState.budget.allocations || [];
    const sum = allocs.reduce((s, a) => s + (a.amount || 0), 0);
    el.textContent = 'Total: ' + sum.toFixed(2) + ' BD';
}

function confirmBudgetPlan(event) {
    event.preventDefault();
    const total = parseFloat(document.getElementById('gateBudgetAmount')?.value);
    if (!total || total <= 0) return;
    const type = document.getElementById('gateBudgetType')?.value || 'monthly';
    const allocs = appState.budget.allocations || [];
    const names = document.querySelectorAll('#gateAllocationsList .alloc-name');
    names.forEach((inp, i) => {
        if (allocs[i]) allocs[i].name = inp.value.trim() || allocs[i].name;
    });
    appState.budget.amount = total;
    appState.budget.type = type;
    appState.budget.setDate = new Date().toISOString();
    appState.budget.allocations = allocs;
    saveData();
    document.getElementById('budgetSetupGate').style.display = 'none';
    unlockBadge('budget-setter');
    updateUI();
    showNotification('Budget plan set! You can adjust it anytime from Budget Plans.');
}

// Open Budget Modal
function openBudgetModal() {
    if (appState.strictMode.active) {
        alert('Budget cannot be modified while Strict Mode is active!');
        return;
    }
    const modal = document.getElementById('budgetModal');
    const amountEl = document.getElementById('budgetAmount');
    const typeEl = document.getElementById('budgetType');
    amountEl.value = appState.budget.amount || '';
    typeEl.value = appState.budget.type || 'monthly';
    recalcAllocationAmountsFromTotal(appState.budget.amount || 0);
    renderAllocationsInModal();
    modal.classList.add('active');
}

function renderAllocationsInModal() {
    const list = document.getElementById('budgetAllocationsList');
    if (!list) return;
    const total = parseFloat(document.getElementById('budgetAmount')?.value) || 0;
    const allocs = appState.budget.allocations || getDefaultAllocations();
    list.innerHTML = allocs.map((a, i) => `
        <div class="allocation-row" data-index="${i}">
            <input type="text" class="alloc-name" data-index="${i}" value="${escapeAttr(a.name)}" placeholder="Category name">
            <input type="number" class="alloc-pct" data-index="${i}" min="0" max="100" step="0.5" value="${a.percentage.toFixed(1)}" title="%">
            <input type="number" class="alloc-amt" data-index="${i}" min="0" step="0.01" value="${a.amount.toFixed(2)}" title="BD">
        </div>
    `).join('');
    list.querySelectorAll('.alloc-pct').forEach(inp => {
        inp.addEventListener('input', function() {
            const i = parseInt(this.dataset.index, 10);
            const total = parseFloat(document.getElementById('budgetAmount')?.value) || 0;
            const pct = parseFloat(this.value) || 0;
            appState.budget.allocations[i].percentage = pct;
            appState.budget.allocations[i].amount = total * (pct / 100);
            renderAllocationsInModal();
            updateModalAllocationsTotal();
        });
    });
    list.querySelectorAll('.alloc-amt').forEach(inp => {
        inp.addEventListener('input', function() {
            const i = parseInt(this.dataset.index, 10);
            const total = parseFloat(document.getElementById('budgetAmount')?.value) || 0;
            const amt = parseFloat(this.value) || 0;
            appState.budget.allocations[i].amount = amt;
            appState.budget.allocations[i].percentage = total > 0 ? (amt / total) * 100 : 0;
            renderAllocationsInModal();
            updateModalAllocationsTotal();
        });
    });
    list.querySelectorAll('.alloc-name').forEach(inp => {
        inp.addEventListener('change', function() {
            const i = parseInt(this.dataset.index, 10);
            if (appState.budget.allocations[i]) appState.budget.allocations[i].name = this.value.trim() || appState.budget.allocations[i].name;
        });
    });
    updateModalAllocationsTotal();
}

function updateModalAllocationsTotal() {
    const el = document.getElementById('budgetAllocationsTotal');
    if (!el) return;
    const allocs = appState.budget.allocations || [];
    const sum = allocs.reduce((s, a) => s + (a.amount || 0), 0);
    el.textContent = 'Total: ' + sum.toFixed(2) + ' BD';
}

// Set Budget (from modal)
function setBudget(event) {
    event.preventDefault();
    const total = parseFloat(document.getElementById('budgetAmount')?.value);
    if (!total || total <= 0) return;
    const type = document.getElementById('budgetType')?.value || 'monthly';
    const allocs = appState.budget.allocations || [];
    const names = document.querySelectorAll('#budgetAllocationsList .alloc-name');
    names.forEach((inp, i) => {
        if (allocs[i]) allocs[i].name = inp.value.trim() || allocs[i].name;
    });
    appState.budget.amount = total;
    appState.budget.type = type;
    appState.budget.setDate = new Date().toISOString();
    appState.budget.allocations = allocs;
    saveData();
    closeModal('budgetModal');
    unlockBadge('budget-setter');
    updateBudgetDisplay();
    updateOverview();
    showNotification('Budget plan updated.');
}

// Update Budget Display — total spent vs budget
function updateBudgetDisplay() {
    const budget = appState.budget.amount || 0;
    const totalSpent = getTotalSpent();
    const percentage = budget > 0 ? (totalSpent / budget) * 100 : 0;

    const periodLabel = document.getElementById('budgetPeriodLabel');
    if (periodLabel) periodLabel.textContent = (appState.budget.type === 'weekly' ? 'Weekly' : 'Monthly') + ' Budget';
    document.getElementById('weeklyBudgetAmount').textContent = budget > 0 ? budget.toFixed(2) + ' BD' : 'Not Set';
    document.getElementById('budgetPercentage').textContent = percentage.toFixed(0) + '%';

    const circle = document.querySelector('.progress-ring-circle');
    if (circle && budget > 0) {
        const circumference = 2 * Math.PI * 50;
        const offset = circumference - (percentage / 100) * circumference;
        circle.style.strokeDashoffset = offset;
        circle.classList.add('progress');
    }

    const warning = document.getElementById('budgetWarning');
    if (warning) {
        warning.style.display = appState.strictMode.active ? 'flex' : 'none';
    }

    const budgetBtn = document.getElementById('budgetBtn');
    if (budgetBtn) {
        budgetBtn.disabled = appState.strictMode.active;
        budgetBtn.textContent = appState.strictMode.active ? 'Locked (Strict Mode)' : 'Edit budget plan';
    }

    const categoriesEl = document.getElementById('budgetCategories');
    if (categoriesEl) {
        const allocs = appState.budget.allocations || [];
        if (allocs.length === 0) {
            categoriesEl.innerHTML = '<p class="empty-state">No categories set. Set your budget to see the 50/30/20 breakdown.</p>';
        } else {
            categoriesEl.innerHTML = allocs.map(a => `
                <div class="budget-category-item">
                    <span class="cat-name">${escapeHtml(a.name)}</span>
                    <span><span class="cat-amount">${(a.amount || 0).toFixed(2)} BD</span> <span class="cat-pct">(${(a.percentage || 0).toFixed(1)}%)</span></span>
                </div>
            `).join('');
        }
    }
}

function escapeHtml(s) {
    const div = document.createElement('div');
    div.textContent = s || '';
    return div.innerHTML;
}

// Open Goal Modal
function openGoalModal() {
    const modal = document.getElementById('goalModal');
    modal.classList.add('active');
}

// Create Goal
function createGoal(event) {
    event.preventDefault();

    const goal = {
        id: Date.now(),
        name: document.getElementById('goalName').value,
        targetAmount: parseFloat(document.getElementById('goalAmount').value),
        currentAmount: parseFloat(document.getElementById('goalCurrent').value) || 0,
        targetDate: document.getElementById('goalDate').value,
        completed: false,
        createdAt: new Date().toISOString()
    };

    appState.goals.push(goal);
    saveData();
    unlockBadge('goal-setter');

    closeModal('goalModal');
    updateUI();
}

function openAddToGoalModal(goalId) {
    const goal = appState.goals.find(g => g.id === goalId);
    if (!goal || goal.completed) return;
    document.getElementById('addToGoalId').value = goalId;
    document.getElementById('addToGoalTarget').textContent = `"${goal.name}": ${(goal.currentAmount || 0).toFixed(2)} BD / ${goal.targetAmount.toFixed(2)} BD`;
    document.getElementById('addToGoalAmount').value = '';
    document.getElementById('addToGoalModal').classList.add('active');
}

function addToGoal(event) {
    event.preventDefault();
    const goalId = parseInt(document.getElementById('addToGoalId').value, 10);
    const amount = parseFloat(document.getElementById('addToGoalAmount').value) || 0;
    if (amount <= 0) return;
    const goal = appState.goals.find(g => g.id === goalId);
    if (!goal) return;
    goal.currentAmount = (goal.currentAmount || 0) + amount;
    if (goal.currentAmount >= goal.targetAmount) {
        goal.currentAmount = goal.targetAmount;
        goal.completed = true;
        unlockBadge('first-goal-done');
        const completedCount = appState.goals.filter(g => g.completed).length;
        if (completedCount >= 3) unlockBadge('three-goals');
        showNotification(`🎉 Goal "${goal.name}" completed!`);
    }
    saveData();
    closeModal('addToGoalModal');
    updateUI();
}

// Display Goals
function displayGoals() {
    const container = document.getElementById('goalsGrid');
    
    if (appState.goals.length === 0) {
        container.innerHTML = `
            <div class="empty-state-card">
                <div class="empty-icon">🎯</div>
                <h3>No Goals Yet</h3>
                <p>Set your first saving goal to start tracking your progress!</p>
                <button class="btn btn-primary" onclick="openGoalModal()">Create Goal</button>
            </div>
        `;
        return;
    }

    container.innerHTML = appState.goals.map(goal => {
        const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
        const isCompleted = goal.completed || progress >= 100;
        
        return `
            <div class="goal-card" data-goal-id="${goal.id}">
                <div class="goal-header">
                    <div class="goal-name">${escapeHtml(goal.name)}</div>
                    ${isCompleted ? '<span class="goal-completed">✅ Completed</span>' : ''}
                </div>
                <div class="goal-amount">
                    <strong>${(goal.currentAmount || 0).toFixed(2)} BD</strong> / ${(goal.targetAmount || 0).toFixed(2)} BD
                </div>
                <div class="goal-progress">
                    <div class="goal-progress-bar">
                        <div class="goal-progress-fill" style="width: ${Math.min(progress, 100)}%"></div>
                    </div>
                    <div class="goal-info">
                        <span>${progress.toFixed(1)}% Complete</span>
                        <span>Target: ${formatDate(goal.targetDate)}</span>
                    </div>
                </div>
                ${!isCompleted ? `<button type="button" class="btn btn-small btn-primary" onclick="openAddToGoalModal(${goal.id})">+ Add to goal</button>` : ''}
            </div>
        `;
    }).join('');
}

// Open Lesson
function openLesson(lessonId) {
    const lessons = {
        'needs-wants': {
            title: 'Needs vs Wants',
            content: `
                <h2>Understanding Needs vs Wants</h2>
                <p>One of the most important financial concepts is understanding the difference between needs and wants.</p>
                <h3>Needs</h3>
                <p>Needs are essential items required for survival and basic well-being:</p>
                <ul>
                    <li>Food and water</li>
                    <li>Shelter (rent, utilities)</li>
                    <li>Basic clothing</li>
                    <li>Healthcare</li>
                    <li>Education (tuition, books)</li>
                    <li>Transportation to school/work</li>
                </ul>
                <h3>Wants</h3>
                <p>Wants are things that enhance your life but aren't essential:</p>
                <ul>
                    <li>Entertainment (movies, games)</li>
                    <li>Designer clothes</li>
                    <li>Latest gadgets</li>
                    <li>Eating out at restaurants</li>
                    <li>Hobbies and leisure activities</li>
                </ul>
                <h3>Key Takeaway</h3>
                <p>Always prioritize needs before wants. A good rule is to spend 50% on needs, 30% on wants, and 20% on savings.</p>
            `
        },
        'savings': {
            title: 'Savings Basics',
            content: `
                <h2>Building Your Savings Habit</h2>
                <p>Saving money is a crucial skill that will benefit you throughout your life.</p>
                <h3>Why Save?</h3>
                <ul>
                    <li>Emergency fund for unexpected expenses</li>
                    <li>Achieve your goals (laptop, trip, etc.)</li>
                    <li>Financial security and peace of mind</li>
                    <li>Build wealth over time</li>
                </ul>
                <h3>How to Start Saving</h3>
                <ol>
                    <li>Set clear, specific goals</li>
                    <li>Start small - even 10 BD per week adds up</li>
                    <li>Pay yourself first - save before spending</li>
                    <li>Track your progress</li>
                    <li>Celebrate milestones</li>
                </ol>
                <h3>The 20% Rule</h3>
                <p>Try to save at least 20% of your income or allowance. If you receive 100 BD per week, aim to save 20 BD.</p>
            `
        },
        'planning': {
            title: 'Financial Planning',
            content: `
                <h2>Mastering Financial Planning</h2>
                <p>Planning your finances helps you make better decisions and avoid overspending.</p>
                <h3>Steps to Financial Planning</h3>
                <ol>
                    <li><strong>Know Your Income:</strong> Calculate your total income (allowance, part-time job, etc.)</li>
                    <li><strong>Track Expenses:</strong> Record everything you spend for at least one month</li>
                    <li><strong>Create a Budget:</strong> Allocate your money to different categories</li>
                    <li><strong>Set Goals:</strong> Define what you're saving for</li>
                    <li><strong>Review Regularly:</strong> Check your progress weekly</li>
                </ol>
                <h3>Budget Categories</h3>
                <ul>
                    <li>50% - Needs (food, transport, essentials)</li>
                    <li>30% - Wants (entertainment, hobbies)</li>
                    <li>20% - Savings and goals</li>
                </ul>
                <h3>Tips for Success</h3>
                <ul>
                    <li>Be realistic with your budget</li>
                    <li>Adjust as needed, but stick to your limits</li>
                    <li>Use apps like ShababPay to track automatically</li>
                    <li>Review and learn from your spending patterns</li>
                </ul>
            `
        },
        'responsible': {
            title: 'Responsible Spending',
            content: `
                <h2>Developing Responsible Spending Habits</h2>
                <p>Responsible spending means making thoughtful decisions about how you use your money.</p>
                <h3>Before You Buy</h3>
                <ul>
                    <li>Ask yourself: Is this a need or a want?</li>
                    <li>Wait 24 hours before making non-essential purchases</li>
                    <li>Compare prices and look for deals</li>
                    <li>Check if it fits your budget</li>
                </ul>
                <h3>Common Pitfalls to Avoid</h3>
                <ul>
                    <li>Impulse buying - buying without thinking</li>
                    <li>Peer pressure - spending to fit in</li>
                    <li>Emotional spending - buying when sad or stressed</li>
                    <li>Not tracking expenses</li>
                    <li>Living beyond your means</li>
                </ul>
                <h3>Smart Spending Strategies</h3>
                <ul>
                    <li>Use cash for discretionary spending</li>
                    <li>Set spending limits for different categories</li>
                    <li>Look for student discounts</li>
                    <li>Buy quality items that last</li>
                    <li>Consider second-hand options</li>
                </ul>
                <h3>Remember</h3>
                <p>Every purchase is a choice. Make choices that align with your goals and values!</p>
            `
        }
    };

    const lesson = lessons[lessonId];
    if (!lesson) return;

    const modal = document.getElementById('lessonModal');
    document.getElementById('lessonContent').innerHTML = `
        <h2>${lesson.title}</h2>
        ${lesson.content}
        <div style="margin-top: 2rem; text-align: center;">
            <button class="btn btn-primary" onclick="completeLesson('${lessonId}')">Mark as Completed</button>
        </div>
    `;
    modal.classList.add('active');

    // Update progress
    if (!appState.lessons[lessonId].completed) {
        appState.lessons[lessonId].progress = 50;
        saveData();
    }
}

// Complete Lesson (no points; badge gives +10 when lesson-master unlocked)
function completeLesson(lessonId) {
    appState.lessons[lessonId].completed = true;
    appState.lessons[lessonId].progress = 100;
    saveData();

    const allCompleted = Object.values(appState.lessons).every(l => l.completed);
    if (allCompleted) {
        unlockBadge('lesson-master');
    }

    closeModal('lessonModal');
    updateUI();
}

// Start Quiz
function startQuiz(quizId) {
    const quizzes = {
        'needs-wants': {
            title: 'Needs vs Wants Quiz',
            questions: [
                {
                    question: 'Which is a NEED?',
                    options: ['New smartphone', 'School textbooks', 'Video game', 'Designer shoes'],
                    correct: 1
                },
                {
                    question: 'Which is a WANT?',
                    options: ['Rent payment', 'Groceries', 'Concert ticket', 'Bus fare'],
                    correct: 2
                },
                {
                    question: 'What percentage should you spend on needs?',
                    options: ['30%', '50%', '70%', '90%'],
                    correct: 1
                }
            ]
        },
        'savings': {
            title: 'Savings Challenge',
            questions: [
                {
                    question: 'What percentage of income should you save?',
                    options: ['10%', '20%', '30%', '40%'],
                    correct: 1
                },
                {
                    question: 'What is the first step to start saving?',
                    options: ['Set clear goals', 'Buy expensive items', 'Spend everything', 'Ignore your budget'],
                    correct: 0
                },
                {
                    question: 'Why is saving important?',
                    options: ['To show off', 'For emergencies and goals', 'To waste money', 'It\'s not important'],
                    correct: 1
                }
            ]
        },
        'budget': {
            title: 'Budget Master Challenge',
            questions: [
                {
                    question: 'How often should you review your budget?',
                    options: ['Never', 'Monthly', 'Weekly', 'Daily'],
                    correct: 2
                },
                {
                    question: 'What should you do if you exceed your budget?',
                    options: ['Ignore it', 'Adjust and learn', 'Give up', 'Spend more'],
                    correct: 1
                },
                {
                    question: 'What is the 50-30-20 rule?',
                    options: ['50% needs, 30% wants, 20% savings', '50% savings, 30% needs, 20% wants', 'Equal distribution', 'No specific rule'],
                    correct: 0
                }
            ]
        }
    };

    const quiz = quizzes[quizId];
    if (!quiz) return;

    let currentQuestion = 0;
    let score = 0;

    function showQuestion() {
        if (currentQuestion >= quiz.questions.length) {
            showQuizResults();
            return;
        }

        const q = quiz.questions[currentQuestion];
        document.getElementById('quizContent').innerHTML = `
            <h2>${quiz.title}</h2>
            <div class="quiz-progress">Question ${currentQuestion + 1} of ${quiz.questions.length}</div>
            <div class="quiz-question">
                <h3>${q.question}</h3>
                <div class="quiz-options">
                    ${q.options.map((opt, idx) => `
                        <button class="quiz-option" onclick="selectAnswer(${idx}, ${q.correct})">
                            ${opt}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }

    window.selectAnswer = (selected, correct) => {
        const options = document.querySelectorAll('.quiz-option');
        options.forEach((opt, idx) => {
            if (idx === correct) {
                opt.style.background = 'var(--success)';
                opt.style.color = 'white';
            } else if (idx === selected && idx !== correct) {
                opt.style.background = 'var(--danger)';
                opt.style.color = 'white';
            }
            opt.disabled = true;
        });

        if (selected === correct) {
            score++;
            addPoints(5);
        }

        setTimeout(() => {
            currentQuestion++;
            showQuestion();
        }, 1500);
    };

    function showQuizResults() {
        const percentage = (score / quiz.questions.length) * 100;
        const pointsEarned = score * 5;
        
        appState.quizzes[quizId].completed = true;
        appState.quizzes[quizId].score = percentage;
        saveData();

        const allPerfect = Object.values(appState.quizzes).every(q => q.completed && q.score === 100);
        if (allPerfect) {
            unlockBadge('quiz-master');
        }

        document.getElementById('quizContent').innerHTML = `
            <h2>${quiz.title} - Results</h2>
            <div class="quiz-results">
                <div class="result-score">${score}/${quiz.questions.length}</div>
                <div class="result-percentage">${percentage.toFixed(0)}%</div>
                <p>You earned ${pointsEarned} points (5 per correct answer)!</p>
                ${percentage === 100 ? '<p style="color: green;">🎉 Perfect score! Great job!</p>' : ''}
                <button class="btn btn-primary" onclick="closeModal(\'quizModal\')">Close</button>
            </div>
        `;
    }

    const modal = document.getElementById('quizModal');
    modal.classList.add('active');
    showQuestion();
}

// Display Badges
function displayBadges() {
    const container = document.getElementById('badgesGrid');
    
    // Update badge unlock status
    updateBadgeStatus();

    container.innerHTML = availableBadges.map(badge => `
        <div class="badge-item ${badge.unlocked ? '' : 'locked'}">
            <div class="badge-icon">${badge.icon}</div>
            <div class="badge-name">${badge.name}</div>
            ${badge.unlocked ? '<div style="color: green; font-size: 0.8rem; margin-top: 0.5rem;">✓ Unlocked</div>' : ''}
        </div>
    `).join('');
}

// Update Badge Status
function updateBadgeStatus() {
    const totalSaved = appState.goals.reduce((sum, g) => sum + g.currentAmount, 0);
    
    availableBadges.forEach(badge => {
        switch(badge.id) {
            case 'first-transaction':
                badge.unlocked = appState.transactions.length > 0;
                break;
            case 'budget-setter':
                badge.unlocked = appState.budget.amount > 0;
                break;
            case 'goal-setter':
                badge.unlocked = appState.goals.length > 0;
                break;
            case 'strict-complete':
                badge.unlocked = appState.badges.includes('strict-complete');
                break;
            case 'lesson-master':
                badge.unlocked = Object.values(appState.lessons).every(l => l.completed);
                break;
            case 'quiz-master':
                badge.unlocked = Object.values(appState.quizzes).every(q => q.completed && q.score === 100);
                break;
            case 'saver':
                badge.unlocked = totalSaved >= 100;
                break;
            case 'first-goal-done':
                badge.unlocked = appState.goals.some(g => g.completed);
                break;
            case 'three-goals':
                badge.unlocked = appState.goals.filter(g => g.completed).length >= 3;
                break;
            case 'game-saver':
                badge.unlocked = (appState.gamesCompleted || []).includes('budget-runner') || (appState.gamesCompleted || []).includes('needs-wants');
                break;
            case 'decision-pro':
                badge.unlocked = (appState.gamesCompleted || []).includes('scenario');
                break;
        }
    });
}

function updateGamesDisplay() {
    document.querySelectorAll('.game-card[data-game][data-min-level]').forEach(card => {
        const minLevel = parseInt(card.getAttribute('data-min-level'), 10) || 1;
        if (canAccessByLevel(minLevel)) card.classList.remove('locked');
        else card.classList.add('locked');
    });
}

function openGame(gameId) {
    const el = document.querySelector(`[data-game="${gameId}"]`);
    if (el && el.classList.contains('locked')) return;
    const content = document.getElementById('gameContent');
    if (!content) return;
    if (gameId === 'budget-runner') runBudgetRunnerGame();
    else if (gameId === 'needs-wants') runNeedsWantsGame();
    else if (gameId === 'build-budget') runBuildBudgetGame();
    else if (gameId === 'scenario') runScenarioGame();
    else return;
    document.getElementById('gameModal').classList.add('active');
}

// --- Budget Runner: move toward goal, avoid impulse spend obstacles ---
function runBudgetRunnerGame() {
    const content = document.getElementById('gameContent');
    const totalSteps = 10;
    const startBudget = 100;
    let step = 0;
    let budget = startBudget;
    let difficulty = 'easy';
    const obstacles = [
        { cost: 15, label: 'Impulse buy -15' },
        { cost: 25, label: 'Takeaway -25' },
        { cost: 10, label: 'Snack -10' },
        { cost: 30, label: 'Game -30' },
        { cost: 20, label: 'Outing -20' }
    ];
    let currentObstacle = null;
    let gameOver = false;

    function getObstacle() {
        if (Math.random() > (difficulty === 'hard' ? 0.6 : difficulty === 'medium' ? 0.4 : 0.25)) return null;
        return obstacles[Math.floor(Math.random() * obstacles.length)];
    }

    function render() {
        if (gameOver) {
            const score = Math.max(0, Math.floor(budget) + step * 5);
            content.innerHTML = `
                <h2>🏃 Budget Runner</h2>
                <p>${budget <= 0 ? 'Budget ran out!' : 'You reached the goal!'}</p>
                <p><strong>Final budget:</strong> ${budget.toFixed(0)} BD | <strong>Steps:</strong> ${step}/${totalSteps}</p>
                <p class="game-score">Score: ${score} pts</p>
                <button class="btn btn-primary" onclick="finishBudgetRunner(${score})">Collect points</button>
            `;
            return;
        }
        currentObstacle = currentObstacle || getObstacle();
        content.innerHTML = `
            <h2>🏃 Budget Runner</h2>
            <p>Reach step ${totalSteps}. Budget: <strong>${budget.toFixed(0)} BD</strong> | Step: ${step}/${totalSteps}</p>
            <div class="runner-track">
                <div class="runner-char" style="left: ${(step / totalSteps) * 100}%">🧑</div>
                <div class="runner-goal" style="left: 100%">🎯</div>
            </div>
            <div class="runner-difficulty">
                Difficulty: <select id="runnerDiff"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
            </div>
            ${currentObstacle ? `
                <div class="runner-obstacle">
                    <p>${currentObstacle.label}</p>
                    <button class="btn btn-primary" onclick="window.runnerChoice(true)">Spend (lose ${currentObstacle.cost} BD)</button>
                    <button class="btn btn-secondary" onclick="window.runnerChoice(false)">Skip (save)</button>
                </div>
            ` : `
                <button class="btn btn-primary" onclick="window.runnerStep()">Advance</button>
            `}
        `;
        const sel = document.getElementById('runnerDiff');
        if (sel) sel.value = difficulty;
        if (sel) sel.onchange = () => { difficulty = sel.value; };
    }

    window.runnerChoice = function(spend) {
        if (spend && currentObstacle) {
            budget -= currentObstacle.cost;
            if (budget <= 0) { gameOver = true; render(); return; }
        }
        currentObstacle = null;
        step++;
        if (step >= totalSteps) gameOver = true;
        render();
    };
    window.runnerStep = function() {
        step++;
        if (step >= totalSteps) gameOver = true;
        render();
    };

    render();
}

function finishBudgetRunner(score) {
    addPoints(Math.min(50, Math.floor(score / 2)));
    if (!appState.gamesCompleted) appState.gamesCompleted = [];
    if (!appState.gamesCompleted.includes('budget-runner')) appState.gamesCompleted.push('budget-runner');
    saveData();
    closeModal('gameModal');
    updateUI();
    showNotification('Budget Runner complete! Points added.');
}

// --- Needs vs Wants: drag items into Needs / Wants ---
const NEEDS_WANTS_ITEMS = [
    { id: 1, name: 'Rent', need: true }, { id: 2, name: 'Netflix', need: false },
    { id: 3, name: 'Groceries', need: true }, { id: 4, name: 'New sneakers', need: false },
    { id: 5, name: 'Bus fare', need: true }, { id: 6, name: 'Concert ticket', need: false },
    { id: 7, name: 'Medicine', need: true }, { id: 8, name: 'Designer bag', need: false },
    { id: 9, name: 'School books', need: true }, { id: 10, name: 'Restaurant', need: false }
];

function runNeedsWantsGame() {
    const content = document.getElementById('gameContent');
    const timeLimit = 45;
    let score = 0;
    let placed = 0;
    let wrong = 0;
    let remaining = [...NEEDS_WANTS_ITEMS].sort(() => Math.random() - 0.5);
    let timeLeft = timeLimit;
    let timerId = null;

    function render() {
        const total = NEEDS_WANTS_ITEMS.length;
        if (placed >= total) {
            if (timerId) clearInterval(timerId);
            const finalScore = Math.max(0, score - wrong * 5);
            content.innerHTML = `
                <h2>🛒 Needs vs Wants</h2>
                <p>Done! Correct: ${score / 10} | Wrong: ${wrong}</p>
                <p class="game-score">Score: ${finalScore} pts</p>
                <button class="btn btn-primary" onclick="finishNeedsWants(${finalScore})">Collect points</button>
            `;
            return;
        }
        const itemsHtml = remaining.map(item => `
            <div class="drag-item" draggable="true" data-id="${item.id}" data-need="${item.need}">
                ${item.name}
            </div>
        `).join('');
        content.innerHTML = `
            <h2>🛒 Needs vs Wants</h2>
            <p>Drag items to the correct zone. +10 correct, -5 wrong. Time: <span id="nwTime">${timeLeft}</span>s</p>
            <div class="nw-zones">
                <div class="nw-zone" data-zone="need"><h4>Needs</h4><div class="nw-drop"></div></div>
                <div class="nw-zone" data-zone="want"><h4>Wants</h4><div class="nw-drop"></div></div>
            </div>
            <div class="nw-items">${itemsHtml}</div>
        `;
        content.querySelectorAll('.drag-item').forEach(el => {
            el.addEventListener('dragstart', e => { e.dataTransfer.setData('id', el.dataset.id); e.dataTransfer.setData('need', el.dataset.need); });
        });
        content.querySelectorAll('.nw-zone').forEach(zone => {
            zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
            zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
            zone.addEventListener('drop', e => {
                e.preventDefault();
                zone.classList.remove('drag-over');
                const id = e.dataTransfer.getData('id');
                const need = e.dataTransfer.getData('need') === 'true';
                const zoneName = zone.dataset.zone;
                const correct = (zoneName === 'need' && need) || (zoneName === 'want' && !need);
                if (correct) score += 10; else wrong++;
                placed++;
                remaining = remaining.filter(i => i.id != id);
                render();
            });
        });
        if (timerId === null && timeLeft > 0) {
            timerId = setInterval(() => {
                timeLeft--;
                const t = document.getElementById('nwTime');
                if (t) t.textContent = timeLeft;
                if (timeLeft <= 0) {
                    clearInterval(timerId);
                    timerId = 0;
                    const finalScore = Math.max(0, score - wrong * 5);
                    content.innerHTML = `<h2>🛒 Time up!</h2><p>Score: ${finalScore}</p><button class="btn btn-primary" onclick="finishNeedsWants(${finalScore})">Collect</button>`;
                }
            }, 1000);
        }
    }
    render();
}

function finishNeedsWants(pts) {
    addPoints(Math.min(50, pts));
    if (!appState.gamesCompleted) appState.gamesCompleted = [];
    if (!appState.gamesCompleted.includes('needs-wants')) appState.gamesCompleted.push('needs-wants');
    saveData();
    closeModal('gameModal');
    updateUI();
    showNotification('Needs vs Wants complete! Points added.');
}

// --- Build a Budget: allocate under constraints ---
function runBuildBudgetGame() {
    const content = document.getElementById('gameContent');
    const total = 100;
    const constraints = { needsMin: 40, needsMax: 65, savingsMin: 15 };
    let needs = 50, wants = 30, savings = 20;

    function validate() {
        const n = needs, w = wants, s = savings;
        if (n + w + s !== 100) return { ok: false, msg: 'Total must be 100%' };
        if (n < constraints.needsMin || n > constraints.needsMax) return { ok: false, msg: `Needs must be ${constraints.needsMin}-${constraints.needsMax}%` };
        if (s < constraints.savingsMin) return { ok: false, msg: `Savings must be at least ${constraints.savingsMin}%` };
        return { ok: true };
    }

    function render() {
        const v = validate();
        content.innerHTML = `
            <h2>📊 Build a Budget</h2>
            <p>Allocate 100 BD. Needs ${constraints.needsMin}-${constraints.needsMax}%, Savings ≥ ${constraints.savingsMin}%.</p>
            <div class="form-row">
                <div class="form-group"><label>Needs %</label><input type="number" id="bbNeeds" value="${needs}" min="0" max="100"></div>
                <div class="form-group"><label>Wants %</label><input type="number" id="bbWants" value="${wants}" min="0" max="100"></div>
                <div class="form-group"><label>Savings %</label><input type="number" id="bbSavings" value="${savings}" min="0" max="100"></div>
            </div>
            <p id="bbMsg">Total: ${needs + wants + savings}% ${v.ok ? '✓ Valid!' : ''}</p>
            ${v.ok ? '<button class="btn btn-primary" onclick="finishBuildBudget()">Submit & collect +25 pts</button>' : ''}
        `;
        ['bbNeeds', 'bbWants', 'bbSavings'].forEach((id, i) => {
            const inp = document.getElementById(id);
            if (!inp) return;
            inp.oninput = () => {
                needs = parseInt(document.getElementById('bbNeeds').value, 10) || 0;
                wants = parseInt(document.getElementById('bbWants').value, 10) || 0;
                savings = parseInt(document.getElementById('bbSavings').value, 10) || 0;
                render();
            };
        });
    }
    render();
}

function finishBuildBudget() {
    addPoints(25);
    if (!appState.gamesCompleted) appState.gamesCompleted = [];
    if (!appState.gamesCompleted.includes('build-budget')) appState.gamesCompleted.push('build-budget');
    saveData();
    closeModal('gameModal');
    updateUI();
    showNotification('Build a Budget complete! +25 points.');
}

// --- Scenario Decision: choices update budget & discipline ---
function runScenarioGame() {
    const content = document.getElementById('gameContent');
    const scenarios = [
        { q: 'You have 50 BD. Friends invite you out (25 BD). You planned to save 20 BD this week.', options: [
            { text: 'Go out', budget: -25, discipline: -1 },
            { text: 'Skip and save 20 BD', budget: 20, discipline: 1 }
        ]},
        { q: 'Allowance day: 100 BD. How do you start?', options: [
            { text: 'Spend first, save what\'s left', budget: 10, discipline: -1 },
            { text: 'Put 20 BD in savings first', budget: 20, discipline: 1 }
        ]},
        { q: 'You see something you want (40 BD). You have 60 BD saved for a goal.', options: [
            { text: 'Buy it now', budget: -40, discipline: -2 },
            { text: 'Stick to the goal', budget: 0, discipline: 2 }
        ]}
    ];
    let budgetRemaining = 100;
    let disciplineScore = 0;
    let step = 0;

    function render() {
        if (step >= scenarios.length) {
            const pts = Math.max(0, Math.floor(budgetRemaining / 2) + disciplineScore * 5);
            content.innerHTML = `
                <h2>🎲 Scenario Decision</h2>
                <p>Budget left: ${budgetRemaining} BD | Discipline: ${disciplineScore}</p>
                <p class="game-score">Points: ${pts}</p>
                <button class="btn btn-primary" onclick="finishScenario(${pts})">Collect</button>
            `;
            return;
        }
        const s = scenarios[step];
        content.innerHTML = `
            <h2>🎲 Scenario Decision</h2>
            <p><strong>Budget:</strong> ${budgetRemaining} BD | <strong>Discipline:</strong> ${disciplineScore}</p>
            <p class="game-question">${s.q}</p>
            <div class="quiz-options">
                ${s.options.map((opt, i) => `
                    <button class="quiz-option" onclick="window.scenarioPick(${i})">
                        ${opt.text} (budget ${opt.budget >= 0 ? '+' : ''}${opt.budget}, discipline ${opt.discipline >= 0 ? '+' : ''}${opt.discipline})
                    </button>
                `).join('')}
            </div>
        `;
        window.scenarioPick = function(i) {
            const opt = s.options[i];
            budgetRemaining += opt.budget;
            disciplineScore += opt.discipline;
            step++;
            render();
        };
    }
    render();
}

function finishScenario(pts) {
    addPoints(Math.min(40, Math.max(5, pts)));
    if (!appState.gamesCompleted) appState.gamesCompleted = [];
    if (!appState.gamesCompleted.includes('scenario')) appState.gamesCompleted.push('scenario');
    saveData();
    closeModal('gameModal');
    updateUI();
    showNotification('Scenario complete! Points added.');
}

function finishGame(gameId, points) {
    if (!appState.gamesCompleted) appState.gamesCompleted = [];
    if (!appState.gamesCompleted.includes(gameId)) {
        appState.gamesCompleted.push(gameId);
        addPoints(points);
        if (gameId === 'savings-jar') unlockBadge('game-saver');
        if (gameId === 'decision') unlockBadge('decision-pro');
    }
    saveData();
    closeModal('gameModal');
    updateUI();
    showNotification(`Game complete! +${points} points.`);
}

// Unlock Badge (+10 points per badge)
function unlockBadge(badgeId) {
    if (!appState.badges.includes(badgeId)) {
        appState.badges.push(badgeId);
        addPoints(10);
        saveData();
        showNotification(`Badge Unlocked: ${availableBadges.find(b => b.id === badgeId)?.name || badgeId} (+10 pts)`);
    }
}

// Monthly budget for report (use monthly amount; if weekly, approximate)
function getMonthlyBudgetForReport() {
    const b = appState.budget.amount || 0;
    if (appState.budget.type === 'weekly') return b * (365 / 7 / 12);
    return b;
}

function drawReportLineChart(monthTransactions, monthStart, daysInMonth, monthlyBudget, mode) {
    const canvas = document.getElementById('reportLineChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const padding = { top: 20, right: 20, bottom: 32, left: 48 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    ctx.clearRect(0, 0, w, h);

    let points = [];
    if (mode === 'week') {
        const weeks = Math.ceil(daysInMonth / 7);
        for (let ww = 0; ww < weeks; ww++) {
            const weekStart = new Date(monthStart);
            weekStart.setDate(monthStart.getDate() + ww * 7);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 7);
            const sum = monthTransactions
                .filter(t => { const d = new Date(t.date); return d >= weekStart && d < weekEnd; })
                .reduce((s, t) => s + parseFloat(t.amount || 0), 0);
            points.push(sum);
        }
    } else {
        for (let d = 1; d <= daysInMonth; d++) {
            const dayStart = new Date(monthStart.getFullYear(), monthStart.getMonth(), d);
            const dayEnd = new Date(dayStart);
            dayEnd.setDate(dayEnd.getDate() + 1);
            const sum = monthTransactions
                .filter(t => { const dt = new Date(t.date); return dt >= dayStart && dt < dayEnd; })
                .reduce((s, t) => s + parseFloat(t.amount || 0), 0);
            points.push(sum);
        }
    }

    const maxSpend = Math.max(...points, 1);
    const maxY = Math.max(maxSpend, monthlyBudget || 0, 1);
    const scaleY = chartH / maxY;

    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, padding.top + chartH);
    ctx.lineTo(padding.left + chartW, padding.top + chartH);
    ctx.stroke();

    if (monthlyBudget > 0) {
        const by = padding.top + chartH - monthlyBudget * scaleY;
        ctx.strokeStyle = '#dc2626';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding.left, by);
        ctx.lineTo(padding.left + chartW, by);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#dc2626';
        ctx.font = '11px Poppins';
        ctx.fillText('Budget ' + monthlyBudget.toFixed(0), padding.left + chartW - 70, by - 4);
    }

    if (points.length === 0) {
        ctx.fillStyle = '#6b7280';
        ctx.font = '14px Poppins';
        ctx.fillText('No data for this period', padding.left + chartW / 2 - 60, padding.top + chartH / 2 - 7);
        return;
    }

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const step = chartW / Math.max(points.length - 1, 1);
    points.forEach((val, i) => {
        const x = padding.left + i * step;
        const y = padding.top + chartH - val * scaleY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    points.forEach((val, i) => {
        const x = padding.left + i * step;
        const y = padding.top + chartH - val * scaleY;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawCategoryPieChart(categorySpending, containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const entries = Object.entries(categorySpending).filter(([, v]) => v > 0);
    if (entries.length === 0) {
        el.innerHTML = '<p class="empty-state">No data</p>';
        return;
    }
    const total = entries.reduce((s, [, v]) => s + v, 0);
    const colors = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2'];
    let acc = 0;
    const conic = entries.map(([cat, amt], i) => {
        const pct = (amt / total) * 100;
        const start = acc;
        acc += pct;
        return `${colors[i % colors.length]} ${start}% ${acc}%`;
    }).join(', ');
    el.innerHTML = `
        <div class="pie-chart" style="width:180px;height:180px;border-radius:50%;background:conic-gradient(${conic});"></div>
        <div class="pie-legend">
            ${entries.map(([cat, amt], i) => `<span><span class="pie-dot" style="background:${colors[i % colors.length]}"></span> ${escapeHtml(cat)} ${((amt/total)*100).toFixed(0)}%</span>`).join('')}
        </div>`;
}

// Update Reports (charts update when transactions change)
function updateReports() {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const monthTransactions = appState.transactions.filter(t => {
        const transDate = new Date(t.date);
        return transDate >= monthStart;
    });

    const totalSpent = monthTransactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysPassed = now.getDate();
    const avgDaily = daysPassed > 0 ? totalSpent / daysPassed : 0;

    document.getElementById('reportTotalSpent').textContent = totalSpent.toFixed(2) + ' BD';
    document.getElementById('reportAvgDaily').textContent = avgDaily.toFixed(2) + ' BD';
    document.getElementById('reportTransactions').textContent = monthTransactions.length;

    const categorySpending = {};
    monthTransactions.forEach(t => {
        const cat = t.category || 'other';
        categorySpending[cat] = (categorySpending[cat] || 0) + parseFloat(t.amount);
    });
    const monthlyBudget = getMonthlyBudgetForReport();
    const chartMode = (document.querySelector('input[name="reportChartMode"]:checked') || {}).value || 'day';
    drawReportLineChart(monthTransactions, monthStart, daysInMonth, monthlyBudget, chartMode);

    const reportChartEl = document.getElementById('reportChart');
    if (reportChartEl) {
        if (Object.keys(categorySpending).length === 0) {
            reportChartEl.innerHTML = '<p class="empty-state">No spending data yet.</p>';
        } else {
            const maxCat = Math.max(...Object.values(categorySpending), 1);
            reportChartEl.innerHTML = Object.entries(categorySpending)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, amt]) => `
                <div class="chart-row">
                    <span class="chart-label">${cat}</span>
                    <div class="chart-bar-wrap"><div class="chart-bar" style="width: ${(amt / maxCat) * 100}%"></div></div>
                    <span class="chart-value">${amt.toFixed(1)} BD</span>
                </div>`).join('');
        }
    }
    drawCategoryPieChart(categorySpending, 'reportPieChart');

    document.querySelectorAll('input[name="reportChartMode"]').forEach(radio => {
        radio.onclick = () => updateReports();
    });
    const budgetChartEl = document.getElementById('budgetChart');
    if (budgetChartEl && appState.budget.amount > 0) {
        const budget = appState.budget.amount;
        const pct = Math.min(100, (totalSpent / budget) * 100);
        budgetChartEl.innerHTML = `
            <div class="chart-row">
                <span class="chart-label">Budget used</span>
                <div class="chart-bar-wrap"><div class="chart-bar chart-bar-budget" style="width: ${pct}%"></div></div>
                <span class="chart-value">${pct.toFixed(0)}%</span>
            </div>
            <p class="chart-summary">Spent ${totalSpent.toFixed(1)} BD of ${budget.toFixed(0)} BD budget</p>`;
    } else if (budgetChartEl) {
        budgetChartEl.innerHTML = '<p class="empty-state">Set a budget to see usage.</p>';
    }

    const insights = document.getElementById('behaviorInsights');
    if (monthTransactions.length > 0) {
        const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0];
        insights.innerHTML = `
            <div class="insight-item">
                <h4>Top Spending Category</h4>
                <p>${topCategory[0]}: ${topCategory[1].toFixed(2)} BD</p>
            </div>
            <div class="insight-item">
                <h4>Average Transaction</h4>
                <p>${(totalSpent / monthTransactions.length).toFixed(2)} BD</p>
            </div>
        `;
    }
}

// Strict Mode Functions
function selectPeriod(days) {
    appState.strictMode.selectedPeriod = days;
    document.querySelectorAll('.period-btn').forEach(btn => {
        btn.classList.remove('selected');
        if (parseInt(btn.getAttribute('data-period')) === days) {
            btn.classList.add('selected');
        }
    });
    document.getElementById('cardSimulation').style.display = 'block';
}

function simulateCardTap() {
    if (!appState.strictMode.selectedPeriod) {
        alert('Please select a commitment period first!');
        return;
    }

    const confirmActivation = confirm(
        `Activate Strict Mode for ${appState.strictMode.selectedPeriod} days?\n\n` +
        `During this period:\n` +
        `- Budgets cannot be modified\n` +
        `- All transactions require card confirmation\n` +
        `- Exceeding budget will reset your progress\n\n` +
        `Are you ready for this challenge?`
    );

    if (confirmActivation) {
        activateStrictMode();
    }
}

function activateStrictMode() {
    const period = appState.strictMode.selectedPeriod;
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + period);

    appState.strictMode.active = true;

    
    fetch('/set_mode', {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ mode: 'strict' })
     }).catch(() => console.log("set_mode failed"));
     

    appState.strictMode.startDate = startDate.toISOString();
    appState.strictMode.endDate = endDate.toISOString();
    appState.strictMode.period = period;
    saveData();

    updateStrictModeDisplay();
    updateUI();
    showNotification(`Strict Mode activated for ${period} days! Good luck!`);
}

function checkStrictModeStatus() {
    if (!appState.strictMode.active) return;

    const now = new Date();
    const endDate = new Date(appState.strictMode.endDate);

    if (now >= endDate) {
        // Strict Mode period ended
        const weeklySpent = getWeeklySpent();
        const budget = appState.budget.amount;

        if (budget > 0 && weeklySpent <= budget) {
            unlockBadge('strict-complete');
            showNotification('🎉 Congratulations! You completed Strict Mode challenge!');
        } else {
            // Failed - reset progress
            appState.level = 1;
            appState.points = 0;
            appState.badges = [];
            showNotification('⚠️ You exceeded your budget. Progress has been reset.');
        }

        //appState.strictMode.active = false;
        //fetch('/toggle_mode', { method: 'POST' })
         //.catch(() => console.log("toggle_mode failed"));
         appState.strictMode.active = false;

        fetch('/set_mode', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ mode: 'standard' })
        }).catch(() => console.log("set_mode failed"));
        
        appState.strictMode.startDate = null;
        appState.strictMode.endDate = null;
        appState.strictMode.period = 0;
        appState.strictMode.selectedPeriod = null;
        saveData();
    }
}

function checkBudgetExceeded() {
    const budget = appState.budget.amount || 0;
    if (budget <= 0) return;

    const totalSpent = getTotalSpent();
    if (totalSpent <= budget) return;

    // Budget exceeded: reset all rewards, budget, and require new cycle
    appState.level = 1;
    appState.points = 0;
    appState.badges = [];
    appState.budget.amount = 0;
    appState.budget.setDate = null;
    appState.transactions = [];
    appState.goals = [];
    appState.strictMode.active = false;
    appState.strictMode.startDate = null;
    appState.strictMode.endDate = null;
    appState.strictMode.period = 0;
    appState.strictMode.selectedPeriod = null;
    appState.lessons = {
        'needs-wants': { completed: false, progress: 0 },
        'savings': { completed: false, progress: 0 },
        'planning': { completed: false, progress: 0 },
        'responsible': { completed: false, progress: 0 }
    };
    appState.quizzes = {
        'needs-wants': { completed: false, score: 0 },
        'savings': { completed: false, score: 0 },
        'budget': { completed: false, score: 0 }
    };
    saveData();
    fetch('/set_mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'standard' })
    }).catch(() => {});

    showNotification('⚠️ Budget exceeded! All rewards have been reset. Please set a new budget and start a new cycle.');
    updateUI();
    updateStrictModeDisplay();
}

function updateStrictModeDisplay() {
    const status = document.getElementById('strictStatus');
    const activeInfo = document.getElementById('strictActiveInfo');
    const cardSimulation = document.getElementById('cardSimulation');

    if (appState.strictMode.active) {
        status.innerHTML = `
            <span class="status-indicator active"></span>
            <span>Active</span>
        `;
        status.classList.add('strict');
        
        const now = new Date();
        const endDate = new Date(appState.strictMode.endDate);
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        
        document.getElementById('countdownTimer').textContent = `${daysRemaining} days`;
        activeInfo.style.display = 'block';
        cardSimulation.style.display = 'none';
        
        document.getElementById('modeBadge').textContent = 'Strict Mode';
        document.getElementById('modeBadge').classList.add('strict');
    } else {
        status.innerHTML = `
            <span class="status-indicator inactive"></span>
            <span>Inactive</span>
        `;
        status.classList.remove('strict');
        activeInfo.style.display = 'none';
        cardSimulation.style.display = appState.strictMode.selectedPeriod ? 'block' : 'none';
        
        document.getElementById('modeBadge').textContent = 'Standard Mode';
        document.getElementById('modeBadge').classList.remove('strict');
    }
}

// Update User Stats (level is always derived from points: 500 pts per level)
function updateUserStats() {
    const progress = getLevelProgress();
    appState.level = progress.level;

    const levelEl = document.getElementById('userLevel');
    const pointsEl = document.getElementById('userPoints');
    if (levelEl) levelEl.textContent = progress.level;
    if (pointsEl) {
        pointsEl.textContent = progress.points;
        pointsEl.title = `${progress.pointsInCurrentLevel}/${POINTS_PER_LEVEL} points toward Level ${progress.level + 1}`;
    }
    const badgeLevelEl = document.getElementById('badgeLevel');
    const badgePointsEl = document.getElementById('badgePoints');
    if (badgeLevelEl) badgeLevelEl.textContent = progress.level;
    if (badgePointsEl) badgePointsEl.textContent = progress.points;
    const badgeCountEl = document.getElementById('badgeCount');
    if (badgeCountEl) badgeCountEl.textContent = appState.badges.length;

    const levelProgressCard = document.getElementById('levelProgressCard');
    if (levelProgressCard) {
        levelProgressCard.innerHTML = `
            <p class="level-progress-message">To reach the next level and unlock new games, quizzes, and lessons, you need to earn ${POINTS_PER_LEVEL} points.</p>
            <div class="level-progress-bar-wrap">
                <div class="level-progress-bar" style="width: ${progress.percentToNext}%"></div>
            </div>
            <p class="level-progress-detail"><strong>${progress.pointsInCurrentLevel}</strong> / ${POINTS_PER_LEVEL} points toward Level ${progress.level + 1}</p>
        `;
    }
}

// Add Points (only from: badge +10, quiz correct answer, game level complete)
function addPoints(amount) {
    if (!amount || amount <= 0) return;
    const oldLevel = appState.level || getLevelProgress().level;
    appState.points += amount;
    const newLevel = Math.floor(appState.points / POINTS_PER_LEVEL) + 1;
    if (newLevel > oldLevel) {
        appState.level = newLevel;
        showNotification(`🎉 Level Up! You're now Level ${newLevel}! New games, quizzes, and lessons are now available.`);
    }
    saveData();
    updateUserStats();
}

function canAccessByLevel(minLevel) {
    return (appState.level || 1) >= minLevel;
}

// Reminder System
function checkReminders() {
    const reminders = [];
    
    // Check if budget is set
    if (appState.budget.amount === 0) {
        reminders.push('💡 Set your weekly budget to start tracking your spending!');
    }
    
    // Check if approaching budget limit
    if (appState.budget.amount > 0) {
        const weeklySpent = getWeeklySpent();
        const percentage = (weeklySpent / appState.budget.amount) * 100;
        
        if (percentage >= 80 && percentage < 100) {
            reminders.push(`⚠️ You've used ${percentage.toFixed(0)}% of your budget. Be careful with spending!`);
        } else if (percentage >= 100) {
            reminders.push(`🚨 You've exceeded your budget! Consider reviewing your spending.`);
        }
    }
    
    // Check if no transactions recorded today
    const today = new Date().toDateString();
    const todayTransactions = appState.transactions.filter(t => {
        return new Date(t.date).toDateString() === today;
    });
    
    if (todayTransactions.length === 0 && appState.transactions.length > 0) {
        reminders.push('📝 Remember to track your spending today!');
    }
    
    // Check if goals need attention
    const activeGoals = appState.goals.filter(g => !g.completed);
    activeGoals.forEach(goal => {
        const targetDate = new Date(goal.targetDate);
        const daysRemaining = Math.ceil((targetDate - new Date()) / (1000 * 60 * 60 * 24));
        const progress = (goal.currentAmount / goal.targetAmount) * 100;
        
        if (daysRemaining <= 7 && daysRemaining > 0 && progress < 100) {
            reminders.push(`🎯 "${goal.name}" goal deadline in ${daysRemaining} days! Keep saving!`);
        }
    });
    
    // Check if Strict Mode is active and approaching deadline
    if (appState.strictMode.active) {
        const now = new Date();
        const endDate = new Date(appState.strictMode.endDate);
        const daysRemaining = Math.ceil((endDate - now) / (1000 * 60 * 60 * 24));
        
        if (daysRemaining <= 2 && daysRemaining > 0) {
            reminders.push(`🔒 Strict Mode ends in ${daysRemaining} day(s). Stay strong!`);
        }
    }
    
    // Show first reminder if any exist
    if (reminders.length > 0) {
        const lastReminderTime = localStorage.getItem('lastReminderTime');
        const now = Date.now();
        const oneHour = 60 * 60 * 1000;
        
        if (!lastReminderTime || (now - parseInt(lastReminderTime)) > oneHour) {
            showNotification(reminders[0]);
            localStorage.setItem('lastReminderTime', now.toString());
        }
    }
}

// Utility Functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

function showNotification(message) {
    // Simple notification - can be enhanced with a toast library
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--success);
        color: white;
        padding: 1rem 2rem;
        border-radius: 10px;
        box-shadow: var(--shadow-lg);
        z-index: 3000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
    .quiz-progress {
        text-align: center;
        color: var(--text-light);
        margin-bottom: 1rem;
    }
    .quiz-question {
        margin: 2rem 0;
    }
    .quiz-question h3 {
        font-size: 1.3rem;
        margin-bottom: 1.5rem;
    }
    .quiz-options {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }
    .quiz-option {
        padding: 1rem;
        background: var(--light-blue);
        border: 2px solid var(--primary-blue);
        border-radius: 10px;
        cursor: pointer;
        font-size: 1rem;
        transition: all 0.3s;
        text-align: left;
    }
    .quiz-option:hover:not(:disabled) {
        background: var(--primary-blue);
        color: white;
    }
    .quiz-results {
        text-align: center;
        padding: 2rem;
    }
    .result-score {
        font-size: 3rem;
        font-weight: 800;
        color: var(--primary-blue);
        margin-bottom: 0.5rem;
    }
    .result-percentage {
        font-size: 2rem;
        font-weight: 600;
        margin-bottom: 1rem;
    }
    .insight-item {
        padding: 1rem;
        background: var(--lighter-blue);
        border-radius: 10px;
        margin-bottom: 1rem;
    }
    .insight-item h4 {
        margin-bottom: 0.5rem;
        color: var(--primary-blue);
    }
    .report-chart { margin-top: 1rem; }
    .chart-row { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.75rem; }
    .chart-label { min-width: 100px; font-weight: 500; }
    .chart-bar-wrap { flex: 1; height: 24px; background: var(--lighter-blue); border-radius: 8px; overflow: hidden; }
    .chart-bar { height: 100%; background: var(--gradient-1); border-radius: 8px; transition: width 0.3s; }
    .chart-bar-budget { background: var(--primary-blue); }
    .chart-value { font-weight: 700; color: var(--text-dark); min-width: 60px; text-align: right; }
    .chart-summary { margin-top: 0.5rem; color: var(--text-light); font-size: 0.95rem; }
    .games-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.5rem; }
    .game-card { background: var(--white); border-radius: 16px; padding: 1.5rem; box-shadow: var(--shadow-sm); cursor: pointer; transition: all 0.3s; border: 2px solid transparent; }
    .game-card:hover:not(.locked) { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: var(--primary-blue); }
    .game-card.locked { opacity: 0.6; cursor: not-allowed; }
    .game-icon { font-size: 2.5rem; margin-bottom: 0.5rem; }
    .game-card h3 { margin-bottom: 0.5rem; font-size: 1.2rem; }
    .game-card p { font-size: 0.9rem; color: var(--text-light); margin-bottom: 0.5rem; }
    .game-reward { font-size: 0.8rem; color: var(--success); font-weight: 600; }
    .game-progress-bar { height: 12px; background: var(--lighter-blue); border-radius: 6px; overflow: hidden; margin: 0.75rem 0; }
    .game-progress-fill { height: 100%; background: var(--gradient-1); border-radius: 6px; transition: width 0.3s; }
    .game-question { font-size: 1.1rem; margin-bottom: 1rem; font-weight: 500; }
    .section-desc { color: var(--text-light); font-size: 0.95rem; margin-top: 0.25rem; }
    .chart-hint { font-size: 0.85rem; color: var(--text-light); margin-bottom: 0.75rem; }
    .chart-controls { margin-bottom: 0.75rem; }
    .chart-controls label { margin-right: 1rem; cursor: pointer; }
    .line-chart-wrap { overflow-x: auto; margin: 1rem 0; }
    .line-chart-wrap canvas { max-width: 100%; height: auto; display: block; }
    .chart-legend { display: flex; gap: 1.5rem; flex-wrap: wrap; font-size: 0.85rem; color: var(--text-light); margin-top: 0.5rem; }
    .legend-item { display: flex; align-items: center; gap: 0.4rem; }
    .legend-color { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
    .report-charts-row { display: flex; flex-wrap: wrap; gap: 2rem; align-items: flex-start; }
    .report-charts-row .report-chart { flex: 1; min-width: 200px; }
    .pie-chart-wrap { flex: 0 0 auto; }
    .pie-legend { display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.8rem; margin-top: 0.5rem; }
    .pie-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 0.35rem; vertical-align: middle; }
    .runner-track { position: relative; height: 50px; background: var(--lighter-blue); border-radius: 12px; margin: 1rem 0; }
    .runner-char, .runner-goal { position: absolute; top: 50%; transform: translate(-50%, -50%); font-size: 1.8rem; transition: left 0.3s; }
    .runner-obstacle { margin: 1rem 0; padding: 1rem; background: var(--light-blue); border-radius: 12px; }
    .runner-obstacle button { margin: 0 0.5rem 0.5rem 0; }
    .runner-difficulty { margin-bottom: 0.75rem; }
    .game-score { font-size: 1.2rem; font-weight: 700; color: var(--primary-blue); margin: 0.75rem 0; }
    .nw-zones { display: flex; gap: 1rem; margin: 1rem 0; flex-wrap: wrap; }
    .nw-zone { flex: 1; min-width: 140px; padding: 1rem; border: 2px dashed var(--primary-blue); border-radius: 12px; min-height: 120px; }
    .nw-zone.drag-over { background: var(--light-blue); }
    .nw-zone h4 { margin-bottom: 0.5rem; }
    .drag-item { padding: 0.6rem 1rem; margin: 0.5rem 0; background: var(--white); border: 2px solid var(--primary-blue); border-radius: 8px; cursor: grab; }
    .drag-item:active { cursor: grabbing; }
    .nw-items { margin-top: 1rem; }
`;
document.head.appendChild(style);
