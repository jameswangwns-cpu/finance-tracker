// State Management
const state = {
    transactions: JSON.parse(localStorage.getItem('transactions')) || [],
    categories: ['Food', 'Rent', 'Utilities', 'Entertainment', 'Transport', 'Salary', 'Freelance', 'Other']
};

// DOM Elements
const elements = {
    navLinks: document.querySelectorAll('.nav-links li'),
    views: document.querySelectorAll('.view'),
    modal: document.getElementById('transaction-modal'),
    form: document.getElementById('transaction-form'),
    addBtns: [document.getElementById('add-transaction-btn'), document.getElementById('add-transaction-btn-2')],
    closeModalBtn: document.querySelector('.close-modal'),
    totalBalance: document.getElementById('total-balance'),
    totalIncome: document.getElementById('total-income'),
    totalExpense: document.getElementById('total-expense'),
    recentList: document.getElementById('recent-list'),
    fullList: document.getElementById('full-list'),
    categorySelect: document.getElementById('t-category'),
    filterType: document.getElementById('filter-type')
};

// Charts
let incomeExpenseChart = null;
let expenseBreakdownChart = null;
let monthlyTrendChart = null;
let incomeBreakdownChart = null;

// Initialization
function init() {
    setupEventListeners();
    populateCategories();
    updateUI();
}

// Event Listeners
function setupEventListeners() {
    // Navigation
    elements.navLinks.forEach(link => {
        link.addEventListener('click', () => {
            const tab = link.dataset.tab;
            switchTab(tab);
        });
    });

    // Modal
    elements.addBtns.forEach(btn => btn.addEventListener('click', () => openModal()));
    elements.closeModalBtn.addEventListener('click', closeModal);
    elements.modal.addEventListener('click', (e) => {
        if (e.target === elements.modal) closeModal();
    });

    // Form
    elements.form.addEventListener('submit', handleFormSubmit);

    // Filter
    elements.filterType.addEventListener('change', renderFullList);
}

// Navigation Logic
function switchTab(tabName) {
    elements.navLinks.forEach(link => {
        link.classList.toggle('active', link.dataset.tab === tabName);
    });

    elements.views.forEach(view => {
        view.classList.toggle('active', view.id === tabName);
    });

    if (tabName === 'analytics') {
        renderCharts();
    }
}

// Data Logic
function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(state.transactions));
    updateUI();
}

function addTransaction(transaction) {
    state.transactions.unshift(transaction);
    saveTransactions();
}

function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        state.transactions = state.transactions.filter(t => t.id !== id);
        saveTransactions();
    }
}

// UI Updates
function updateUI() {
    updateSummary();
    renderRecentList();
    renderFullList();
    if (document.getElementById('analytics').classList.contains('active')) {
        renderCharts();
    }
}

function updateSummary() {
    const income = state.transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const expense = state.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expense;

    elements.totalBalance.textContent = formatCurrency(balance);
    elements.totalIncome.textContent = formatCurrency(income);
    elements.totalExpense.textContent = formatCurrency(expense);
}

function renderRecentList() {
    const recent = state.transactions.slice(0, 5);
    elements.recentList.innerHTML = recent.length ? '' : '<div class="empty-state">No transactions yet.</div>';

    recent.forEach(t => {
        elements.recentList.appendChild(createTransactionElement(t));
    });
}

function renderFullList() {
    const filter = elements.filterType.value;
    const filtered = state.transactions.filter(t => filter === 'all' || t.type === filter);

    elements.fullList.innerHTML = filtered.length ? '' : '<div class="empty-state">No transactions found.</div>';

    filtered.forEach(t => {
        elements.fullList.appendChild(createTransactionElement(t));
    });
}

function createTransactionElement(t) {
    const div = document.createElement('div');
    div.className = 'transaction-item';
    div.innerHTML = `
        <div class="t-info">
            <div class="t-icon">
                <i class="ph ${t.type === 'income' ? 'ph-arrow-down-left' : 'ph-arrow-up-right'}"></i>
            </div>
            <div class="t-details">
                <h4>${t.description || t.category}</h4>
                <p>${new Date(t.date).toLocaleDateString()} • ${t.category}</p>
            </div>
        </div>
        <div style="display: flex; align-items: center; gap: 1rem;">
            <span class="t-amount ${t.type}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</span>
            <button class="close-modal" style="font-size: 1rem;" onclick="deleteTransaction('${t.id}')">
                <i class="ph ph-trash"></i>
            </button>
        </div>
    `;
    return div;
}

// Form Handling
function handleFormSubmit(e) {
    e.preventDefault();

    const formData = {
        id: Date.now().toString(), // Simple ID generation
        type: document.querySelector('input[name="type"]:checked').value,
        amount: parseFloat(document.getElementById('t-amount').value),
        category: document.getElementById('t-category').value,
        date: document.getElementById('t-date').value,
        description: document.getElementById('t-desc').value
    };

    addTransaction(formData);
    closeModal();
    e.target.reset();

    // Reset date to today
    document.getElementById('t-date').valueAsDate = new Date();
}

function openModal() {
    elements.modal.classList.add('active');
    document.getElementById('t-date').valueAsDate = new Date();
}

function closeModal() {
    elements.modal.classList.remove('active');
}

function populateCategories() {
    elements.categorySelect.innerHTML = state.categories
        .map(c => `<option value="${c}">${c}</option>`)
        .join('');
}

// Helpers
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

// Charts
function renderCharts() {
    const ctx1 = document.getElementById('incomeExpenseChart').getContext('2d');
    const ctx2 = document.getElementById('expenseBreakdownChart').getContext('2d');
    const ctx3 = document.getElementById('monthlyTrendChart').getContext('2d');
    const ctx4 = document.getElementById('incomeBreakdownChart').getContext('2d');

    // Destroy existing charts if they exist
    if (window.incomeExpenseChart instanceof Chart) window.incomeExpenseChart.destroy();
    if (window.expenseBreakdownChart instanceof Chart) window.expenseBreakdownChart.destroy();
    if (window.monthlyTrendChart instanceof Chart) window.monthlyTrendChart.destroy();
    if (window.incomeBreakdownChart instanceof Chart) window.incomeBreakdownChart.destroy();

    // Prepare Data
    const income = state.transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
    const expense = state.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const expenseCategories = {};
    state.transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            expenseCategories[t.category] = (expenseCategories[t.category] || 0) + t.amount;
        });

    const incomeCategories = {};
    state.transactions
        .filter(t => t.type === 'income')
        .forEach(t => {
            incomeCategories[t.category] = (incomeCategories[t.category] || 0) + t.amount;
        });

    // Monthly Data (Last 6 Months)
    const months = [];
    const monthlyIncome = [];
    const monthlyExpense = [];

    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const monthKey = d.toLocaleString('default', { month: 'short' });
        months.push(monthKey);

        // Filter transactions for this month (ignoring year for simplicity in this basic version, 
        // but ideally should match year too. For a robust solution, we'd match YYYY-MM)
        // Let's do strict month matching for the current year/past year window
        const startOfMonth = new Date(d.getFullYear(), d.getMonth(), 1);
        const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0);

        const monthTrans = state.transactions.filter(t => {
            const tDate = new Date(t.date);
            return tDate >= startOfMonth && tDate <= endOfMonth;
        });

        monthlyIncome.push(monthTrans.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0));
        monthlyExpense.push(monthTrans.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0));
    }

    // Global Chart Defaults
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.borderColor = '#334155';

    // Chart 1: Income vs Expense (Doughnut)
    window.incomeExpenseChart = new Chart(ctx1, {
        type: 'doughnut',
        data: {
            labels: ['Income', 'Expense'],
            datasets: [{
                data: [income, expense],
                backgroundColor: ['#10b981', '#ef4444'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });

    // Chart 2: Expense Breakdown (Bar)
    window.expenseBreakdownChart = new Chart(ctx2, {
        type: 'bar',
        data: {
            labels: Object.keys(expenseCategories),
            datasets: [{
                label: 'Expenses',
                data: Object.values(expenseCategories),
                backgroundColor: '#6366f1',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } }
        }
    });

    // Chart 3: Monthly Trend (Line)
    window.monthlyTrendChart = new Chart(ctx3, {
        type: 'line',
        data: {
            labels: months,
            datasets: [
                {
                    label: 'Income',
                    data: monthlyIncome,
                    borderColor: '#10b981',
                    tension: 0.4
                },
                {
                    label: 'Expense',
                    data: monthlyExpense,
                    borderColor: '#ef4444',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            plugins: { legend: { position: 'bottom' } }
        }
    });

    // Chart 4: Income Breakdown (Doughnut)
    window.incomeBreakdownChart = new Chart(ctx4, {
        type: 'doughnut',
        data: {
            labels: Object.keys(incomeCategories),
            datasets: [{
                data: Object.values(incomeCategories),
                backgroundColor: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { position: 'bottom' } }
        }
    });
}

// Expose delete function to window for inline onclick
window.deleteTransaction = deleteTransaction;

// Start App
init();
