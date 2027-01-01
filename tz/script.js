const elTime = document.getElementById('time');
const elDate = document.getElementById('date');
const elZone = document.getElementById('zone');
const elZoneBrief = document.getElementById('zoneBrief');
const elZoneDisplay = document.getElementById('zoneDisplay');
const elPanel = document.getElementById('tzPanel');
const elSettingsBtn = document.getElementById('tzSettingsBtn');
const elNearbyZone = document.getElementById('nearbyZone');
const elAliasRedirect = document.getElementById('aliasRedirect');
let panelTimer = null;

const urlParams = new URLSearchParams(location.search);
const requestedTz = urlParams.get('tz');
const isJst = requestedTz && requestedTz.toUpperCase() === 'JST';
const isUtc = requestedTz && requestedTz.toUpperCase() === 'UTC';
const offsetMatch = requestedTz && requestedTz.match(/^UTC([+-])(\d{1,2})(?::?(\d{2}))?$/i);
const fixedOffsetMinutes = isJst
    ? 540
    : isUtc
        ? 0
        : offsetMatch
            ? (offsetMatch[1] === '-' ? -1 : 1) * (Number(offsetMatch[2]) * 60 + Number(offsetMatch[3] || 0))
            : null;
const fixedOffsetLabel = fixedOffsetMinutes === null
    ? null
    : isJst
        ? 'JST'
        : isUtc
            ? 'UTC'
            : `UTC${fixedOffsetMinutes < 0 ? '-' : '+'}${String(Math.floor(Math.abs(fixedOffsetMinutes) / 60)).padStart(2, '0')}:${String(Math.abs(fixedOffsetMinutes) % 60).padStart(2, '0')}`;
const fixedOffsetSearchLabel = fixedOffsetMinutes === null
    ? null
    : `UTC${fixedOffsetMinutes < 0 ? '-' : '+'}${String(Math.floor(Math.abs(fixedOffsetMinutes) / 60)).padStart(2, '0')}:${String(Math.abs(fixedOffsetMinutes) % 60).padStart(2, '0')}`;

if (isJst || isUtc) {
    urlParams.set('tz', fixedOffsetLabel);
    history.replaceState(null, '', `${location.pathname}?${urlParams}${location.hash}`);
}

const tzTools = window.TimeZoneTools.init({
    language: 'ja'
});

let zoneTimer = null;

function showZoneBriefly() {
    elZoneBrief.textContent = fixedOffsetLabel || (tzTools.getCityName() + ' / ' + tzTools.timeZone);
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
    const parts = fixedOffsetMinutes === null
        ? tzTools.getParts(new Date())
        : (() => {
            const d = new Date(Date.now() + fixedOffsetMinutes * 60000);
            return {
                year: d.getUTCFullYear(),
                month: d.getUTCMonth() + 1,
                day: d.getUTCDate(),
                hour: d.getUTCHours(),
                minute: d.getUTCMinutes(),
                second: d.getUTCSeconds()
            };
        })();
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
elZone.textContent = fixedOffsetLabel || (tzTools.getCityName() + ' / ' + tzTools.timeZone);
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

if (fixedOffsetLabel) {
    elNearbyZone.hidden = false;
    elNearbyZone.addEventListener('click', () => {
        const select = document.getElementById('tzSelect');
        const option = [...select.options].find(item => item.textContent.includes(fixedOffsetSearchLabel));
        if (option) {
            const url = new URL(location.href);
            url.searchParams.set('tz', option.value);
            location.href = url.toString();
        }
    });
}

let settingsIconTimer = null;

function showSettingsIconBriefly() {
    elSettingsBtn.classList.remove('idle');
    clearTimeout(settingsIconTimer);
    settingsIconTimer = setTimeout(() => {
        if (elPanel.hidden) {
            elSettingsBtn.classList.add('idle');
        }
    }, 3000);
}

document.addEventListener('pointerdown', showSettingsIconBriefly);
document.addEventListener('pointermove', showSettingsIconBriefly);
showSettingsIconBriefly();

function representativeZone() {
    if (isJst) return 'Asia/Tokyo';
    const select = document.getElementById('tzSelect');
    const option = [...select.options].find(item => item.textContent.includes(fixedOffsetSearchLabel));
    return option ? option.value : null;
}

function applyAliasRedirectSetting() {
    elAliasRedirect.value = localStorage.getItem('clock-tz-alias-redirect') || 'off';
}

elAliasRedirect.addEventListener('change', () => {
    localStorage.setItem('clock-tz-alias-redirect', elAliasRedirect.value);
    schedulePanelClose();
    if (elAliasRedirect.value === 'on' && fixedOffsetLabel) {
        const zone = representativeZone();
        if (zone) {
            const url = new URL(location.href);
            url.searchParams.set('tz', zone);
            location.href = url.toString();
        }
    }
});

applyAliasRedirectSetting();

if (elAliasRedirect.value === 'on' && fixedOffsetLabel) {
    const zone = representativeZone();
    if (zone) {
        const url = new URL(location.href);
        url.searchParams.set('tz', zone);
        location.replace(url.toString());
    }
}
