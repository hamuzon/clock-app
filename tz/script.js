const elTime = document.getElementById('time');
const elDate = document.getElementById('date');
const elZone = document.getElementById('zone');
const elZoneBrief = document.getElementById('zoneBrief');
const elZoneDisplay = document.getElementById('zoneDisplay');
const elPanel = document.getElementById('tzPanel');
const elSettingsBtn = document.getElementById('tzSettingsBtn');
const elNearbyZone = document.getElementById('nearbyZone');
const elAliasRedirect = document.getElementById('aliasRedirect');
const elUtcOffsetSelect = document.getElementById('utcOffsetSelect');
const elThemeSelect = document.getElementById('themeSelect');
let panelTimer = null;

const urlParams = new URLSearchParams(location.search);
const rawTz = location.search.match(/[?&]tz=([^&]*)/);
const requestedTz = rawTz ? decodeURIComponent(rawTz[1]) : urlParams.get('tz');
const aliasZones = {
    JST: ['Asia/Tokyo', 540],
    KST: ['Asia/Seoul', 540],
    HKT: ['Asia/Hong_Kong', 480],
    SGT: ['Asia/Singapore', 480],
    IST: ['Asia/Kolkata', 330],
    GMT: ['UTC', 0],
    BST: ['Europe/London', 60],
    CET: ['Europe/Paris', 60],
    EET: ['Europe/Athens', 120],
    EST: ['America/New_York', -300],
    CST: ['America/Chicago', -360],
    MST: ['America/Denver', -420],
    PST: ['America/Los_Angeles', -480],
    AKST: ['America/Anchorage', -540],
    HST: ['Pacific/Honolulu', -600],
    AEST: ['Australia/Sydney', 600],
    NZST: ['Pacific/Auckland', 720]
};
const aliasKey = requestedTz ? requestedTz.toUpperCase() : null;
const alias = aliasKey ? aliasZones[aliasKey] : null;
const isJst = aliasKey === 'JST';
const isUtc = requestedTz && requestedTz.toUpperCase() === 'UTC';
const offsetMatch = requestedTz && requestedTz.match(/^UTC\s*([+-])?\s*(\d{1,2})(?::?(\d{2}))?$/i);
const validOffsetMinutes = [-720,-660,-600,-570,-540,-480,-420,-360,-300,-240,-210,-180,-120,-60,0,60,120,180,210,240,270,300,330,345,360,390,420,480,525,540,570,600,630,660,720,765,780,825,840];
function nearestValidOffset(minutes) {
    return validOffsetMinutes.reduce((best, value) => Math.abs(value - minutes) < Math.abs(best - minutes) ? value : best, validOffsetMinutes[0]);
}
const rawFixedOffsetMinutes = alias
    ? alias[1]
    : isUtc
        ? 0
        : offsetMatch
            ? (offsetMatch[1] === '-' ? -1 : 1) * (Number(offsetMatch[2]) * 60 + Number(offsetMatch[3] || 0))
            : null;
const fixedOffsetMinutes = rawFixedOffsetMinutes === null
    ? null
    : offsetMatch
        ? nearestValidOffset(rawFixedOffsetMinutes)
        : rawFixedOffsetMinutes;
const fixedOffsetLabel = fixedOffsetMinutes === null
    ? null
    : alias
        ? aliasKey
        : isUtc
            ? 'UTC'
            : `UTC${fixedOffsetMinutes < 0 ? '-' : '+'}${String(Math.floor(Math.abs(fixedOffsetMinutes) / 60)).padStart(2, '0')}:${String(Math.abs(fixedOffsetMinutes) % 60).padStart(2, '0')}`;
const fixedOffsetSearchLabel = fixedOffsetMinutes === null
    ? null
    : `UTC${fixedOffsetMinutes < 0 ? '-' : '+'}${String(Math.floor(Math.abs(fixedOffsetMinutes) / 60)).padStart(2, '0')}:${String(Math.abs(fixedOffsetMinutes) % 60).padStart(2, '0')}`;

if (alias || isUtc) {
    urlParams.set('tz', fixedOffsetLabel);
    history.replaceState(null, '', `${location.pathname}?${urlParams}${location.hash}`);
}

const languageParameter = urlParams.get('lang');
const language = languageParameter === 'en'
    ? 'en'
    : languageParameter === 'ja'
        ? 'ja'
        : navigator.language.toLowerCase().startsWith('ja')
            ? 'ja'
            : 'en';
document.documentElement.lang = language;

const tzTools = window.TimeZoneTools.init({
    language
});

if (fixedOffsetLabel && elAliasRedirectValue() === 'off') {
    const keepUrl = new URL(location.href);
    keepUrl.searchParams.set('tz', requestedTz.replace(/[a-z]/gi, c => c.toUpperCase()));
    history.replaceState(null, '', keepUrl.toString().replace('tz=UTC%2B', 'tz=UTC+').replace(/%3A/gi, ':'));
}

function elAliasRedirectValue() {
    return localStorage.getItem('clock-tz-alias-redirect') || 'off';
}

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
        const zone = representativeZone();
        if (zone) {
            const url = new URL(location.href);
            url.searchParams.set('tz', zone);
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
    if (alias) return alias[0];
    const select = document.getElementById('tzSelect');
    const option = [...select.options].find(item => item.textContent.includes(fixedOffsetSearchLabel));
    return option ? option.value : null;
}

function applyAliasRedirectSetting() {
    elAliasRedirect.checked = (localStorage.getItem('clock-tz-alias-redirect') || 'off') === 'on';
}

elAliasRedirect.addEventListener('change', () => {
    localStorage.setItem('clock-tz-alias-redirect', elAliasRedirect.checked ? 'on' : 'off');
    schedulePanelClose();
    if (elAliasRedirect.checked && fixedOffsetLabel) {
        const zone = representativeZone();
        if (zone) {
            const url = new URL(location.href);
            url.searchParams.set('tz', zone);
            location.href = url.toString();
        }
    }
});

applyAliasRedirectSetting();

if (elAliasRedirect.checked && fixedOffsetLabel) {
    const zone = representativeZone();
    if (zone) {
        const url = new URL(location.href);
        url.searchParams.set('tz', zone);
        location.replace(url.toString());
    }
}

if (language === 'en') {
    document.querySelector('label[for="aliasRedirect"] span').textContent = 'Move UTC/JST to a region';
    document.querySelector('label[for="utcOffsetSelect"]').textContent = 'UTC list';
    document.querySelector('label[for="zoneDisplay"]').textContent = 'Bottom timezone display';
    elZoneDisplay.options[0].textContent = 'Always show';
    elZoneDisplay.options[1].textContent = 'Hide';
    elNearbyZone.textContent = 'Use nearby region';
    elSettingsBtn.setAttribute('aria-label', 'Settings');
    elPanel.setAttribute('aria-label', 'Settings');
}

for (let hour = -12; hour <= 14; hour++) {
    const option = document.createElement('option');
    const label = hour === 0 ? 'UTC' : `UTC${hour > 0 ? '+' : '-'}${Math.abs(hour)}`;
    option.value = label;
    option.textContent = label;
    elUtcOffsetSelect.appendChild(option);
}

['UTC+05:30', 'UTC+05:45', 'UTC+08:45', 'UTC+09:30', 'UTC-03:30'].forEach(label => {
    const option = document.createElement('option');
    option.value = label;
    option.textContent = label;
    elUtcOffsetSelect.appendChild(option);
});

elUtcOffsetSelect.value = fixedOffsetLabel && fixedOffsetLabel.startsWith('UTC') ? fixedOffsetLabel : 'UTC';
elUtcOffsetSelect.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('tz', elUtcOffsetSelect.value);
    location.href = url.toString().replace('tz=UTC%2B', 'tz=UTC+');
});

function applyTheme() {
    const value = localStorage.getItem('clock-tz-theme') || 'dark';
    elThemeSelect.value = value;
    const light = value === 'light' || (value === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
    document.body.classList.toggle('light', light);
}

elThemeSelect.addEventListener('change', () => {
    localStorage.setItem('clock-tz-theme', elThemeSelect.value);
    applyTheme();
    schedulePanelClose();
});

matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);
applyTheme();

if (language === 'en') {
    document.querySelector('label[for="themeSelect"]').textContent = 'Theme';
    elThemeSelect.options[0].textContent = 'Auto';
    elThemeSelect.options[1].textContent = 'Dark';
    elThemeSelect.options[2].textContent = 'Light';
}
