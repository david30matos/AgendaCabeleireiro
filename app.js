// Register Service Worker for PWA
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SW Registered!', reg))
            .catch(err => console.log('SW Registration Failed:', err));
    });
}

// State Management

let currentDate = new Date();
let selectedDate = new Date();
let appointments = JSON.parse(localStorage.getItem('appointments')) || [];
let expenses = JSON.parse(localStorage.getItem('expenses')) || [];

// Add sample data if empty to show the user how it looks
if (appointments.length === 0 && expenses.length === 0) {
    const today = new Date().toISOString().split('T')[0];
    appointments = [
        { id: '1', date: today, time: '10:00', desc: 'Corte - Maria Ramos', price: '25.00', completed: true },
        { id: '2', date: today, time: '11:30', desc: 'Madeixas - Ana Sofia', price: '45.00', completed: false },
        { id: '3', date: today, time: '15:00', desc: 'Penteado - Noiva Carla', price: '60.00', completed: false }
    ];
    expenses = [
        { id: 'e1', date: today, desc: 'Tintas L\'Oréal', amount: '35.50' }
    ];
    localStorage.setItem('appointments', JSON.stringify(appointments));
    localStorage.setItem('expenses', JSON.stringify(expenses));
}

// DOM Elements
const calendarGrid = document.getElementById('calendar-grid');
const currentMonthYear = document.getElementById('current-month-year');
const appointmentsList = document.getElementById('appointments-list');
const selectedDayLabel = document.getElementById('selected-day-label');
const totalRevenue = document.getElementById('total-revenue');
const totalExpenses = document.getElementById('total-expenses');
const totalNet = document.getElementById('total-net');
const financeRecords = document.getElementById('finance-records');

// Tab Navigation
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(t => {
            t.classList.remove('active');
            t.style.display = 'none';
        });

        btn.classList.add('active');
        const tabId = btn.getAttribute('data-tab');
        const activeTab = document.getElementById(tabId);
        activeTab.style.display = 'block';
        setTimeout(() => activeTab.classList.add('active'), 10);

        if (tabId === 'finance-tab') updateFinanceTab();
    });
});

// Calendar Logic
const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const dayNamesShort = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function renderCalendar() {
    if (!calendarGrid) return;
    calendarGrid.innerHTML = '';

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    currentMonthYear.textContent = `${monthNames[month]} ${year}`;

    // Day Names
    dayNamesShort.forEach(day => {
        const dayEl = document.createElement('div');
        dayEl.className = 'cal-day-name';
        dayEl.textContent = day;
        calendarGrid.appendChild(dayEl);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Previous month filler
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = firstDay; i > 0; i--) {
        const day = prevMonthLastDay - i + 1;
        addDayToGrid(day, 'other-month');
    }

    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
        const isToday = i === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
        const isSelected = i === selectedDate.getDate() && month === selectedDate.getMonth() && year === selectedDate.getFullYear();

        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const hasAppt = appointments.some(a => a.date === dateStr);

        addDayToGrid(i, `current-month ${isToday ? 'today' : ''} ${isSelected ? 'active' : ''}`, dateStr, hasAppt);
    }

    // Next month filler to complete the grid (6 rows x 7 days = 42)
    const totalSlots = 42;
    const currentSlots = firstDay + daysInMonth;
    for (let i = 1; i <= (totalSlots - currentSlots); i++) {
        addDayToGrid(i, 'other-month');
    }
}

function addDayToGrid(day, className, dateStr, hasAppt) {
    const dayEl = document.createElement('div');
    dayEl.className = `cal-day ${className}`;
    dayEl.textContent = day;

    if (hasAppt) {
        const dot = document.createElement('div');
        dot.className = 'cal-dot';
        dayEl.appendChild(dot);
    }

    if (dateStr) {
        dayEl.onclick = () => {
            selectedDate = new Date(dateStr);
            renderCalendar();
            renderAppointments();
        };
    }

    calendarGrid.appendChild(dayEl);
}

document.getElementById('prev-month').onclick = () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
};

document.getElementById('next-month').onclick = () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
};

// Appointment Management
function renderAppointments() {
    const dateStr = selectedDate.toISOString().split('T')[0];
    selectedDayLabel.textContent = selectedDate.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });

    const dayAppts = appointments
        .filter(a => a.date === dateStr)
        .sort((a, b) => a.time.localeCompare(b.time));

    appointmentsList.innerHTML = '';

    if (dayAppts.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'appt-info';
        empty.style.textAlign = 'center';
        empty.style.padding = '2rem';
        empty.style.color = 'var(--text-secondary)';
        empty.textContent = 'Nenhuma marcação para este dia.';
        appointmentsList.appendChild(empty);
    }

    dayAppts.forEach(appt => {
        const item = document.createElement('div');
        item.className = `appointment-item ${appt.completed ? 'completed' : ''}`;
        item.innerHTML = `
            <div class="appt-time">${appt.time}</div>
            <div class="appt-info">
                <div class="appt-desc">${appt.desc}</div>
                <div class="appt-price">${parseFloat(appt.price).toFixed(2)}€</div>
            </div>
        `;
        item.onclick = () => openAppointmentModal(appt);
        appointmentsList.appendChild(item);
    });

    const addBtn = document.createElement('button');
    addBtn.className = 'btn-add-appt';
    addBtn.textContent = '+ Nova Marcação';
    addBtn.onclick = () => openAppointmentModal();
    appointmentsList.appendChild(addBtn);
}

const modalAppt = document.getElementById('modal-appointment');
const apptForm = document.getElementById('appointment-form');

function openAppointmentModal(appt = null) {
    modalAppt.style.display = 'flex';
    setTimeout(() => modalAppt.classList.add('active'), 10);

    document.getElementById('appt-extra-actions').style.display = appt ? 'flex' : 'none';
    document.getElementById('modal-title').textContent = appt ? 'Editar Marcação' : 'Nova Marcação';

    if (appt) {
        document.getElementById('appt-id').value = appt.id;
        document.getElementById('appt-time').value = appt.time;
        document.getElementById('appt-desc').value = appt.desc;
        document.getElementById('appt-price').value = appt.price;
    } else {
        apptForm.reset();
        document.getElementById('appt-id').value = '';
        document.getElementById('appt-time').value = new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    }
}

document.getElementById('close-appt-modal').onclick = () => {
    modalAppt.classList.remove('active');
    setTimeout(() => modalAppt.style.display = 'none', 300);
};

apptForm.onsubmit = (e) => {
    e.preventDefault();
    const id = document.getElementById('appt-id').value;
    const dateStr = selectedDate.toISOString().split('T')[0];

    const apptData = {
        id: id || Date.now().toString(),
        date: dateStr,
        time: document.getElementById('appt-time').value,
        desc: document.getElementById('appt-desc').value,
        price: document.getElementById('appt-price').value,
        completed: id ? appointments.find(a => a.id === id).completed : false
    };

    if (id) {
        appointments = appointments.map(a => a.id === id ? apptData : a);
    } else {
        appointments.push(apptData);
    }

    saveData();
    modalAppt.classList.remove('active');
    setTimeout(() => modalAppt.style.display = 'none', 300);
    renderCalendar();
    renderAppointments();
};

document.getElementById('btn-complete-appt').onclick = () => {
    const id = document.getElementById('appt-id').value;
    appointments = appointments.map(a => a.id === id ? { ...a, completed: !a.completed } : a);
    saveData();
    modalAppt.classList.remove('active');
    setTimeout(() => modalAppt.style.display = 'none', 300);
    renderAppointments();
};

document.getElementById('btn-delete-appt').onclick = () => {
    if (confirm('Tem a certeza que quer apagar?')) {
        const id = document.getElementById('appt-id').value;
        appointments = appointments.filter(a => a.id !== id);
        saveData();
        modalAppt.classList.remove('active');
        setTimeout(() => modalAppt.style.display = 'none', 300);
        renderCalendar();
        renderAppointments();
    }
};

// Finance Logic
const modalExp = document.getElementById('modal-expense');
const expForm = document.getElementById('expense-form');

document.getElementById('btn-add-expense').onclick = () => {
    modalExp.style.display = 'flex';
    setTimeout(() => modalExp.classList.add('active'), 10);
    document.getElementById('exp-date').value = new Date().toISOString().split('T')[0];
};

document.getElementById('close-exp-modal').onclick = () => {
    modalExp.classList.remove('active');
    setTimeout(() => modalExp.style.display = 'none', 300);
};

expForm.onsubmit = (e) => {
    e.preventDefault();
    const expense = {
        id: Date.now().toString(),
        desc: document.getElementById('exp-desc').value,
        amount: document.getElementById('exp-amount').value,
        date: document.getElementById('exp-date').value
    };
    expenses.push(expense);
    saveData();
    modalExp.classList.remove('active');
    setTimeout(() => modalExp.style.display = 'none', 300);
    updateFinanceTab();
    expForm.reset();
};

function updateFinanceTab() {
    const period = document.getElementById('finance-period').value;
    const now = new Date();

    let filteredAppts = appointments.filter(a => a.completed);
    let filteredExp = expenses;

    if (period === 'day') {
        const todayStr = now.toISOString().split('T')[0];
        filteredAppts = filteredAppts.filter(a => a.date === todayStr);
        filteredExp = filteredExp.filter(e => e.date === todayStr);
    } else if (period === 'month') {
        const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        filteredAppts = filteredAppts.filter(a => a.date.startsWith(monthStr));
        filteredExp = filteredExp.filter(e => e.date.startsWith(monthStr));
    } else if (period === 'year') {
        const yearStr = `${now.getFullYear()}`;
        filteredAppts = filteredAppts.filter(a => a.date.startsWith(yearStr));
        filteredExp = filteredExp.filter(e => e.date.startsWith(yearStr));
    }

    const rev = filteredAppts.reduce((sum, a) => sum + parseFloat(a.price), 0);
    const exp = filteredExp.reduce((sum, e) => sum + parseFloat(e.amount), 0);

    totalRevenue.textContent = `${rev.toFixed(2)}€`;
    totalExpenses.textContent = `${exp.toFixed(2)}€`;
    totalNet.textContent = `${(rev - exp).toFixed(2)}€`;

    financeRecords.innerHTML = '';

    const records = [
        ...filteredAppts.map(a => ({ ...a, type: 'rev', title: a.desc })),
        ...filteredExp.map(e => ({ ...e, type: 'exp', title: e.desc, price: e.amount }))
    ].sort((a, b) => b.id.localeCompare(a.id));

    records.forEach(rec => {
        const item = document.createElement('div');
        item.className = 'appointment-item';
        item.style.borderLeftColor = rec.type === 'rev' ? 'var(--success)' : 'var(--danger)';
        item.innerHTML = `
            <div class="appt-time">${rec.date.split('-').reverse().slice(0, 2).join('/')}</div>
            <div class="appt-info">
                <div class="appt-desc">${rec.title}</div>
                <div class="appt-price" style="color: ${rec.type === 'rev' ? 'var(--success)' : 'var(--danger)'}">
                    ${rec.type === 'rev' ? '+' : '-'}${parseFloat(rec.price).toFixed(2)}€
                </div>
            </div>
            ${rec.type === 'exp' ? '<button class="btn-del-tiny" onclick="deleteExpense(\'' + rec.id + '\')">✕</button>' : ''}
        `;
        financeRecords.appendChild(item);
    });
}

window.deleteExpense = (id) => {
    if (confirm('Apagar gasto?')) {
        expenses = expenses.filter(e => e.id !== id);
        saveData();
        updateFinanceTab();
    }
};

document.getElementById('finance-period').onchange = updateFinanceTab;

function saveData() {
    localStorage.setItem('appointments', JSON.stringify(appointments));
    localStorage.setItem('expenses', JSON.stringify(expenses));
}

// Init logic to handle display correctly
document.addEventListener('DOMContentLoaded', () => {
    // Force active tab display
    document.querySelectorAll('.tab-content').forEach(t => t.style.display = 'none');
    document.getElementById('agenda-tab').style.display = 'block';
    setTimeout(() => document.getElementById('agenda-tab').classList.add('active'), 50);

    renderCalendar();
    renderAppointments();
});
