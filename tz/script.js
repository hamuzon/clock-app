const elTime = document.getElementById('time');
const elDate = document.getElementById('date');
const elZone = document.getElementById('zone');
const elZoneBrief = document.getElementById('zoneBrief');
const elZoneDisplay = document.getElementById('zoneDisplay');
const elPanel = document.getElementById('tzPanel');
const elSettingsBtn = document.getElementById('tzSettingsBtn');
let panelTimer = null;

const tzTools = window.TimeZoneTools.init({
    language: 'ja'
});

let zoneTimer = null;

function showZoneBriefly() {
    elZoneBrief.textContent = tzTools.getCityName() + ' / ' + tzTools.timeZone;
    elZoneBrief.classList.add('show');
    clearTimeout(zoneTimer);
    zoneTimer = setTimeout(() => {
        elZoneBrief.classList.remove('show');
    }, 1800);
}

function layout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isLandscape = w > h;
    const timeSize = isLandscape
        ? Math.min(w * 0.12, h * 0.32)
        : w * 0.17;
    const dateSize = isLandscape
        ? timeSize * 0.48
        : timeSize * 0.52;
    elTime.style.fontSize = `${timeSize}px`;
    elDate.style.fontSize = `${dateSize}px`;
}

function tick() {
    const parts = tzTools.getParts(new Date());
    const h = String(parts.hour).padStart(2, '0');
    const m = String(parts.minute).padStart(2, '0');
    const s = String(parts.second).padStart(2, '0');
    elTime.textContent = `${h}:${m}:${s}`;

    const y = String(parts.year % 100).padStart(2, '0');
    const mo = String(parts.month).padStart(2, '0');
    const d = String(parts.day).padStart(2, '0');
    elDate.textContent = `${y}/${mo}/${d}`;
    requestAnimationFrame(tick);
}

window.addEventListener('resize', layout);
layout();
elZone.textContent = tzTools.getCityName() + ' / ' + tzTools.timeZone;
tzTools.updateDisplay(new Date());
requestAnimationFrame(tick);
showZoneBriefly();

function applyZoneDisplay() {
    const value = localStorage.getItem('clock-tz-zone-display') || 'always';
    elZoneDisplay.value = value;
    elZone.hidden = value === 'hidden';
}

function schedulePanelClose() {
    clearTimeout(panelTimer);
    if (elPanel.hidden) return;
    panelTimer = setTimeout(() => {
        elPanel.hidden = true;
        elSettingsBtn.setAttribute('aria-expanded', 'false');
    }, 5000);
}

elZoneDisplay.addEventListener('change', () => {
    localStorage.setItem('clock-tz-zone-display', elZoneDisplay.value);
    applyZoneDisplay();
    schedulePanelClose();
});

elSettingsBtn.addEventListener('click', schedulePanelClose);
elPanel.addEventListener('pointerdown', schedulePanelClose);
elPanel.addEventListener('change', schedulePanelClose);

applyZoneDisplay();
