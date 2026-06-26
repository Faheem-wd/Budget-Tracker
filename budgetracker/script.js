/**
 * Smart Budget Tracker - Core Module
 * SaaS-level implementation with modular design
 */

const BudgetApp = (() => {
    // --- State Management ---
    let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
    let categoryChart = null;
    let incomeExpenseChart = null;
    const MONTHLY_BUDGET = 2000;

    // --- DOM Elements ---
    const elements = {
        balance: document.getElementById('balance'),
        incomeTotal: document.getElementById('income-total'),
        expenseTotal: document.getElementById('expense-total'),
        goalAmount: document.getElementById('goal-amount'),
        goalPercent: document.getElementById('goal-percent'),
        goalProgress: document.getElementById('goal-progress'),
        list: document.getElementById('transaction-list'),
        form: document.getElementById('transaction-form'),
        text: document.getElementById('text'),
        amount: document.getElementById('amount'),
        type: document.getElementById('type'),
        category: document.getElementById('category'),
        date: document.getElementById('date'),
        notes: document.getElementById('notes'),
        searchInput: document.getElementById('search-input'),
        filterType: document.getElementById('filter-type'),
        filterCategory: document.getElementById('filter-category'),
        filterDate: document.getElementById('filter-date'),
        editModal: document.getElementById('edit-modal'),
        editForm: document.getElementById('edit-form'),
        budgetAlert: document.getElementById('budget-alert'),
        alertMessage: document.getElementById('alert-message'),
        themeToggle: document.getElementById('theme-toggle'),
        tabBtns: document.querySelectorAll('.tab-btn'),
        tabContents: document.querySelectorAll('.tab-content'),
        currentDateEl: document.getElementById('current-date'),
        mobileNavBtns: document.querySelectorAll('.mobile-nav-btn[data-tab]'),
        exportCsvBtn: document.getElementById('export-csv'),
        resetMonthBtn: document.getElementById('reset-month'),
        mobileExportBtn: document.getElementById('mobile-export-btn'),
        fab: document.getElementById('fab'),
        mobileAddBtn: document.getElementById('mobile-add-btn'),
        savingsPercentage: document.getElementById('savings-percentage'),
        monthlySummaryText: document.getElementById('monthly-summary-text'),
        closeModal: document.querySelector('.close-modal'),
        clearAllBtn: document.getElementById('clear-all')
    };

    // --- Initialization ---
    const init = () => {
        loadTheme();
        setDefaultDate();
        setCurrentMonthHeader();
        updateUI();
        setupEventListeners();
    };

    const loadTheme = () => {
        const theme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        updateThemeIcon(theme);
    };

    const setDefaultDate = () => {
        if (elements.date) elements.date.value = new Date().toISOString().split('T')[0];
    };

    const setCurrentMonthHeader = () => {
        if (elements.currentDateEl) {
            elements.currentDateEl.innerText = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        }
    };

    const updateUI = (newId = null) => {
        renderTransactions(newId);
        updateCalculations();
        updateReports();
    };

    // --- Core Logic ---
    const updateCalculations = () => {
        const income = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
        const expense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
        const total = income - expense;

        if (elements.balance) {
            animateValue(elements.balance, total);
            elements.balance.style.color = total < 0 ? 'var(--danger)' : 'var(--text-main)';
        }
        if (elements.incomeTotal) animateValue(elements.incomeTotal, income);
        if (elements.expenseTotal) animateValue(elements.expenseTotal, expense);

        updateGoalProgress(expense);
        checkBudgetAlerts(expense);
    };

    const renderTransactions = (newId = null) => {
        if (!elements.list) return;
        elements.list.innerHTML = '';
        
        const filtered = filterData();
        
        if (filtered.length === 0) {
            elements.list.innerHTML = '<p class="empty-msg">No transactions found matching your criteria.</p>';
            return;
        }

        [...filtered].reverse().forEach(t => {
            const item = createTransactionDOM(t, t.id === newId);
            elements.list.appendChild(item);
        });
    };

    const createTransactionDOM = (t, isNew) => {
        const item = document.createElement('li');
        item.classList.add('transaction-item', 'glass-card', t.type === 'income' ? 'plus' : 'minus');
        if (isNew) item.classList.add('animate-slide-up');

        item.innerHTML = `
            <div class="item-main">
                <span class="item-title">${t.text}</span>
                <span class="item-date">${formatDate(t.date)}</span>
                ${t.notes ? `<span class="item-notes">${t.notes}</span>` : ''}
            </div>
            <div class="item-info">
                <span class="item-badge badge-${t.category.toLowerCase()}">${t.category}</span>
                <span class="item-amount ${t.type === 'income' ? 'plus' : 'minus'}">
                    ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
                </span>
            </div>
            <div class="item-actions">
                <button class="action-btn edit-btn" onclick="BudgetApp.openEditModal(${t.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" onclick="BudgetApp.removeTransaction(${t.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        return item;
    };

    // --- Feature Logic ---
    const checkBudgetAlerts = (expense) => {
        if (!elements.budgetAlert) return;
        if (expense > MONTHLY_BUDGET) {
            elements.budgetAlert.classList.remove('hidden');
            elements.alertMessage.innerText = `Warning: You have exceeded your monthly budget of ${formatCurrency(MONTHLY_BUDGET)}!`;
        } else if (expense > MONTHLY_BUDGET * 0.8) {
            elements.budgetAlert.classList.remove('hidden');
            elements.budgetAlert.style.background = 'var(--warning)';
            elements.alertMessage.innerText = `Careful: You have used over 80% of your monthly budget.`;
        } else {
            elements.budgetAlert.classList.add('hidden');
        }
    };

    const updateGoalProgress = (expense) => {
        if (!elements.goalProgress) return;
        const progress = Math.min(Math.max((expense / MONTHLY_BUDGET) * 100, 0), 100);
        elements.goalPercent.innerText = `${Math.round(progress)}%`;
        elements.goalProgress.style.width = `${progress}%`;
        elements.goalAmount.innerText = `${formatCurrency(expense)} / ${formatCurrency(MONTHLY_BUDGET)}`;
        elements.goalProgress.style.background = expense > MONTHLY_BUDGET ? 'var(--danger)' : 'var(--primary)';
    };

    const updateReports = () => {
        const income = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
        const expense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
        const savingsRate = income > 0 ? ((income - expense) / income) * 100 : 0;

        if (elements.savingsPercentage) elements.savingsPercentage.innerText = `${Math.max(0, Math.round(savingsRate))}%`;
        if (elements.monthlySummaryText) {
            elements.monthlySummaryText.innerHTML = `You've earned <strong>${formatCurrency(income)}</strong> and spent <strong>${formatCurrency(expense)}</strong>. Your net savings is <strong>${formatCurrency(income - expense)}</strong>.`;
        }

        updateCharts(income, expense);
    };

    const updateCharts = (income, expense) => {
        const expenseTransactions = transactions.filter(t => t.type === 'expense');
        const categories = [...new Set(expenseTransactions.map(t => t.category))];
        const categoryData = categories.map(cat => 
            expenseTransactions.filter(t => t.category === cat).reduce((acc, t) => acc + t.amount, 0)
        );

        if (categoryChart) categoryChart.destroy();
        const ctx1 = document.getElementById('categoryChart').getContext('2d');
        categoryChart = new Chart(ctx1, {
            type: 'doughnut',
            data: {
                labels: categories,
                datasets: [{
                    data: categoryData,
                    backgroundColor: ['#2563EB', '#16A34A', '#DC2626', '#F59E0B', '#8B5CF6', '#64748B'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                cutout: '75%'
            }
        });

        if (incomeExpenseChart) incomeExpenseChart.destroy();
        const ctx2 = document.getElementById('incomeExpenseChart').getContext('2d');
        incomeExpenseChart = new Chart(ctx2, {
            type: 'bar',
            data: {
                labels: ['Income', 'Expenses'],
                datasets: [{
                    data: [income, expense],
                    backgroundColor: ['#16A34A', '#DC2626'],
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
            }
        });
    };

    // --- Helpers ---
    const formatCurrency = (num) => '$' + Math.abs(num).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    const animateValue = (obj, endValue) => {
        const startValue = parseFloat(obj.innerText.replace(/[$,-]/g, '')) || 0;
        const duration = 800;
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const current = progress * (endValue - startValue) + startValue;
            const prefix = current < 0 ? '-$' : '$';
            obj.innerText = `${prefix}${Math.abs(current).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            if (progress < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
    };

    const filterData = () => {
        const term = elements.searchInput.value.toLowerCase();
        const type = elements.filterType.value;
        const cat = elements.filterCategory.value;
        const date = elements.filterDate.value;

        return transactions.filter(t => {
            const matchSearch = t.text.toLowerCase().includes(term) || (t.notes && t.notes.toLowerCase().includes(term));
            const matchType = type === 'all' || t.type === type;
            const matchCat = cat === 'all' || t.category === cat;
            const matchDate = !date || t.date === date;
            return matchSearch && matchType && matchCat && matchDate;
        });
    };

    const saveState = () => localStorage.setItem('transactions', JSON.stringify(transactions));

    const updateThemeIcon = (theme) => {
        const icon = elements.themeToggle.querySelector('i');
        icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    };

    // --- Event Setup ---
    const setupEventListeners = () => {
        elements.form.addEventListener('submit', handleAddTransaction);
        elements.editForm.addEventListener('submit', handleUpdateTransaction);
        elements.themeToggle.addEventListener('click', toggleTheme);
        elements.exportCsvBtn.addEventListener('click', exportCSV);
        elements.resetMonthBtn.addEventListener('click', resetMonth);
        if (elements.clearAllBtn) elements.clearAllBtn.addEventListener('click', clearAllData);
        elements.mobileExportBtn.addEventListener('click', exportCSV);
        elements.fab.addEventListener('click', openAddTab);
        elements.mobileAddBtn.addEventListener('click', openAddTab);

        [elements.searchInput, elements.filterType, elements.filterCategory, elements.filterDate]
            .forEach(el => el.addEventListener('input', () => renderTransactions()));

        elements.tabBtns.forEach(btn => btn.addEventListener('click', (e) => switchTab(e.currentTarget.dataset.tab)));
        elements.mobileNavBtns.forEach(btn => btn.addEventListener('click', (e) => switchTab(e.currentTarget.dataset.tab)));
        
        if (elements.closeModal) {
            elements.closeModal.addEventListener('click', () => elements.editModal.style.display = 'none');
        }
        window.addEventListener('click', (e) => { if (e.target === elements.editModal) elements.editModal.style.display = 'none'; });
    };

    const handleAddTransaction = (e) => {
        e.preventDefault();
        const transaction = {
            id: Date.now(),
            text: elements.text.value,
            amount: +elements.amount.value,
            type: elements.type.value,
            category: elements.category.value,
            date: elements.date.value,
            notes: elements.notes.value
        };

        transactions.push(transaction);
        saveState();
        updateUI(transaction.id);
        elements.form.reset();
        setDefaultDate();
    };

    const handleUpdateTransaction = (e) => {
        e.preventDefault();
        const id = +document.getElementById('edit-id').value;
        const index = transactions.findIndex(t => t.id === id);
        
        if (index !== -1) {
            transactions[index] = {
                id: id,
                text: document.getElementById('edit-text').value,
                amount: +document.getElementById('edit-amount').value,
                type: document.getElementById('edit-type').value,
                category: document.getElementById('edit-category').value,
                date: document.getElementById('edit-date').value,
                notes: document.getElementById('edit-notes').value
            };
            saveState();
            updateUI();
            elements.editModal.style.display = 'none';
        }
    };

    const clearAllData = () => {
        if (confirm('Are you sure you want to clear ALL transactions? This cannot be undone.')) {
            transactions = [];
            saveState();
            updateUI();
        }
    };

    const switchTab = (tabId) => {
        elements.tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
        elements.mobileNavBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
        elements.tabContents.forEach(c => c.classList.toggle('active', c.id === tabId));
        if (tabId === 'reports') updateReports();
    };

    const toggleTheme = () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        updateThemeIcon(next);
        updateCharts();
    };

    const openAddTab = () => {
        switchTab('dashboard');
        elements.form.scrollIntoView({ behavior: 'smooth' });
        elements.text.focus();
    };

    const exportCSV = () => {
        if (transactions.length === 0) return alert('No data to export.');
        const headers = ['Description', 'Amount', 'Type', 'Category', 'Date', 'Notes'];
        const csv = [headers.join(','), ...transactions.map(t => [
            `"${t.text}"`, t.amount, t.type, t.category, t.date, `"${t.notes || ''}"`
        ].join(','))].join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `budget_report_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    const resetMonth = () => {
        if (confirm('Reset all transactions for the current month?')) {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            transactions = transactions.filter(t => {
                const tDate = new Date(t.date);
                return tDate.getMonth() !== currentMonth || tDate.getFullYear() !== currentYear;
            });

            saveState();
            updateUI();
        }
    };

    // --- Public API ---
    return {
        init,
        removeTransaction: (id) => {
            if (confirm('Delete this transaction?')) {
                transactions = transactions.filter(t => t.id !== id);
                saveState();
                updateUI();
            }
        },
        openEditModal: (id) => {
            const t = transactions.find(t => t.id === id);
            if (!t) return;
            document.getElementById('edit-id').value = t.id;
            document.getElementById('edit-text').value = t.text;
            document.getElementById('edit-amount').value = t.amount;
            document.getElementById('edit-type').value = t.type;
            document.getElementById('edit-category').value = t.category;
            document.getElementById('edit-date').value = t.date;
            document.getElementById('edit-notes').value = t.notes || '';
            elements.editModal.style.display = 'flex';
        }
    };
})();

document.addEventListener('DOMContentLoaded', BudgetApp.init);
