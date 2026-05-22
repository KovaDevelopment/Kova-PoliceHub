let selfData = {
    citizenid: '',
    name: '',
    callsign: '',
    isSupervisor: false
};

let currentRoster = [];

// DOM Elements
const appContainer = document.getElementById('app-container');
const rosterWindow = document.getElementById('roster-window');
const btnCloseWindow = document.getElementById('btn-close-window');
const btnMinimize = document.getElementById('btn-minimize');
const tabButtons = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const rosterSearch = document.getElementById('roster-search');
const rosterList = document.getElementById('roster-list');
const countOnDuty = document.getElementById('count-onduty');
const countOffDuty = document.getElementById('count-offduty');

// Profile Elements
const selfNameText = document.getElementById('self-name');
const selfRankText = document.getElementById('self-rank');
const selfCallsignInput = document.getElementById('self-callsign-input');
const btnSaveCallsign = document.getElementById('btn-save-callsign');

// UI Settings Elements
const toggleDrag = document.getElementById('toggle-drag');
const btnResetPos = document.getElementById('btn-reset-pos');

// Modal Elements
const editModal = document.getElementById('edit-callsign-modal');
const modalOfficerName = document.getElementById('modal-officer-name');
const modalCitizenId = document.getElementById('modal-citizenid');
const modalCallsignInput = document.getElementById('modal-callsign-input');
const btnModalSave = document.getElementById('btn-modal-save');
const btnModalCancel = document.getElementById('btn-modal-cancel');

// Position defaults
const defaultPos = { top: '15%', left: '', right: '25px' };

// Initialize Window Position
function loadWindowPosition() {
    const savedPos = localStorage.getItem('kova_policehub_pos');
    if (savedPos) {
        try {
            const pos = JSON.parse(savedPos);
            rosterWindow.style.top = pos.top;
            rosterWindow.style.left = pos.left;
            rosterWindow.style.right = '';
            rosterWindow.style.transform = 'none';
        } catch (e) {
            resetWindowPosition();
        }
    } else {
        resetWindowPosition();
    }
}

function resetWindowPosition() {
    rosterWindow.style.top = defaultPos.top;
    rosterWindow.style.left = defaultPos.left;
    rosterWindow.style.right = defaultPos.right;
    rosterWindow.style.transform = 'none';
    localStorage.removeItem('kova_policehub_pos');
}

// Window Drag Logic
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let windowStartX = 0;
let windowStartY = 0;

const dragHandle = document.querySelector('.drag-handle');

dragHandle.addEventListener('mousedown', (e) => {
    if (!toggleDrag.checked) return;
    if (e.target.closest('.header-actions')) return; // Don't drag if clicking buttons
    
    isDragging = true;
    
    // Get current window coordinates
    const rect = rosterWindow.getBoundingClientRect();
    windowStartX = rect.left;
    windowStartY = rect.top;
    
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    
    // Temporarily clear transform translate if centering was active
    rosterWindow.style.transform = 'none';
    rosterWindow.style.left = windowStartX + 'px';
    rosterWindow.style.top = windowStartY + 'px';
    
    document.addEventListener('mousemove', handleDrag);
    document.addEventListener('mouseup', stopDrag);
});

function handleDrag(e) {
    if (!isDragging) return;
    
    const deltaX = e.clientX - dragStartX;
    const deltaY = e.clientY - dragStartY;
    
    const newLeft = windowStartX + deltaX;
    const newTop = windowStartY + deltaY;
    
    // Keep window within viewport boundaries roughly
    const boundedLeft = Math.max(10, Math.min(window.innerWidth - 100, newLeft));
    const boundedTop = Math.max(10, Math.min(window.innerHeight - 100, newTop));
    
    rosterWindow.style.left = boundedLeft + 'px';
    rosterWindow.style.top = boundedTop + 'px';
}

function stopDrag() {
    if (!isDragging) return;
    isDragging = false;
    document.removeEventListener('mousemove', handleDrag);
    document.removeEventListener('mouseup', stopDrag);
    
    // Save position to localStorage
    localStorage.setItem('kova_policehub_pos', JSON.stringify({
        top: rosterWindow.style.top,
        left: rosterWindow.style.left
    }));
}

// Tab Switching
tabButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetTab = button.getAttribute('data-tab');
        
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        button.classList.add('active');
        document.getElementById(targetTab).classList.add('active');
    });
});

// Search Filter
rosterSearch.addEventListener('input', () => {
    renderRoster(currentRoster);
});

// Render Roster List
function renderRoster(roster) {
    currentRoster = roster;
    rosterList.innerHTML = '';
    
    let onDutyCount = 0;
    let offDutyCount = 0;
    
    const filterText = rosterSearch.value.toLowerCase().trim();
    
    roster.forEach(officer => {
        if (officer.onduty) {
            onDutyCount++;
        } else {
            offDutyCount++;
        }
        
        // Search Filter
        const matchesName = officer.name.toLowerCase().includes(filterText);
        const matchesRank = officer.rankName.toLowerCase().includes(filterText);
        const matchesCallsign = officer.callsign.toLowerCase().includes(filterText);
        
        if (filterText !== '' && !matchesName && !matchesRank && !matchesCallsign) {
            return; // Skip card
        }
        
        const isSelf = officer.citizenid === selfData.citizenid;
        const card = document.createElement('div');
        card.classList.add('officer-card');
        if (isSelf) card.classList.add('self-card');
        
        const hasCallsign = officer.callsign && officer.callsign !== "N/A" && officer.callsign !== "";
        
        let editBtnHtml = '';
        if (selfData.isSupervisor && !isSelf) {
            editBtnHtml = `
                <button class="btn-edit-callsign" onclick="openEditCallsignModal('${officer.citizenid}', '${officer.name}', '${hasCallsign ? officer.callsign : ''}')" title="تعديل الرمز">
                    <i class="fa-solid fa-pen-to-square"></i>
                </button>
            `;
        }
        
        let radioHtml = '';
        if (officer.radio && officer.radio > 0) {
            radioHtml = `<span class="radio-badge"><i class="fa-solid fa-walkie-talkie"></i> راديو ${officer.radio}</span>`;
        } else {
            radioHtml = `<span class="radio-badge no-radio"><i class="fa-solid fa-phone-slash"></i> مغلق</span>`;
        }
        
        let callsignHtml = hasCallsign 
            ? `<span class="callsign-badge">${officer.callsign}</span>`
            : `<span class="callsign-badge empty">لا يوجد</span>`;

        card.innerHTML = `
            <div class="card-right">
                <div class="status-indicator">
                    <span class="status-dot ${officer.onduty ? 'green' : 'red'}" title="${officer.onduty ? 'في الخدمة' : 'خارج الخدمة'}"></span>
                </div>
                <div class="officer-info">
                    <div class="officer-name">${officer.name}${isSelf ? ' <span class="self-tag">(أنت)</span>' : ''}</div>
                    <div class="officer-rank-container">
                        <span class="rank-badge">${officer.rankName}</span>
                    </div>
                </div>
            </div>
            <div class="card-left">
                <div class="badges-row">
                    ${callsignHtml}
                    ${radioHtml}
                </div>
                ${editBtnHtml}
            </div>
        `;
        
        rosterList.appendChild(card);
    });
    
    countOnDuty.textContent = onDutyCount;
    countOffDuty.textContent = offDutyCount;
}

// Supervisor Edit Modal Functions
window.openEditCallsignModal = function(citizenid, name, currentCallsign) {
    modalCitizenId.value = citizenid;
    modalOfficerName.textContent = `العسكري: ${name}`;
    modalCallsignInput.value = currentCallsign;
    editModal.classList.add('active');
    modalCallsignInput.focus();
};

btnModalCancel.addEventListener('click', () => {
    editModal.classList.remove('active');
});

btnModalSave.addEventListener('click', () => {
    const citizenid = modalCitizenId.value;
    const callsign = modalCallsignInput.value.trim();
    
    fetch(`https://${GetParentResourceName()}/updateCallsign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ citizenid: citizenid, callsign: callsign })
    });
    
    editModal.classList.remove('active');
});

// Self Profile Callsign Save
btnSaveCallsign.addEventListener('click', () => {
    const newCallsign = selfCallsignInput.value.trim();
    
    fetch(`https://${GetParentResourceName()}/updateCallsign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ citizenid: selfData.citizenid, callsign: newCallsign })
    });
});

// Reset Position Action
btnResetPos.addEventListener('click', () => {
    resetWindowPosition();
});
btnMinimize.addEventListener('click', () => {
    resetWindowPosition();
});

// Close UI Action
function closeUI() {
    appContainer.style.display = 'none';
    editModal.classList.remove('active');
    fetch(`https://${GetParentResourceName()}/close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
    });
}

btnCloseWindow.addEventListener('click', closeUI);

// ESC Key to release focus (HUD mode)
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        fetch(`https://${GetParentResourceName()}/escape`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({})
        });
    }
});

// Listen to NUI messages from Lua
window.addEventListener('message', (event) => {
    const data = event.data;
    if (data.action === "loadData") {
        selfData = data.selfData;
        
        // Populate profile fields
        selfNameText.textContent = selfData.name;
        selfRankText.textContent = selfData.isSupervisor ? 'رتبة إشرافية (مستوى عالي)' : 'رتبة عسكرية';
        selfCallsignInput.value = selfData.callsign;
        
        loadWindowPosition();
        renderRoster(data.roster);
    } else if (data.action === "setState") {
        if (data.open) {
            appContainer.style.display = 'flex';
            if (data.focus) {
                rosterWindow.classList.remove('hud-mode');
                rosterWindow.style.pointerEvents = 'auto';
            } else {
                rosterWindow.classList.add('hud-mode');
                rosterWindow.style.pointerEvents = 'none';
                editModal.classList.remove('active');
            }
        } else {
            appContainer.style.display = 'none';
            editModal.classList.remove('active');
        }
    } else if (data.action === "update") {
        renderRoster(data.roster);
        
        // Update own callsign if changed
        if (selfData && selfData.citizenid) {
            const selfOfficer = data.roster.find(o => o.citizenid === selfData.citizenid);
            if (selfOfficer) {
                selfData.callsign = selfOfficer.callsign;
                selfCallsignInput.value = selfOfficer.callsign;
            }
        }
    } else if (data.action === "close") {
        appContainer.style.display = 'none';
        editModal.classList.remove('active');
    }
});

// Initial Setup on load
window.addEventListener('load', () => {
    // Load check state for drag
    const savedDrag = localStorage.getItem('kova_policehub_drag');
    if (savedDrag !== null) {
        toggleDrag.checked = savedDrag === 'true';
    }
});

toggleDrag.addEventListener('change', () => {
    localStorage.setItem('kova_policehub_drag', toggleDrag.checked);
});
