const elTime = document.getElementById('time');
const elDate = document.getElementById('date');
const elZone = document.getElementById('zone');
const elTimezone = document.getElementById('timezone');
const elMenu = document.getElementById('menu');
const elSettingsBtn = document.getElementById('settingsBtn');

const supportedTimeZones = typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : Object.keys(window.CITY_JA || {});

const timeZones = Array.from(
    new Set(['UTC', ...supportedTimeZones])
).sort((a, b) => a.localeCompare(b));

function isValidTimeZone(timeZone) {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone }).format();
        return true;
    } catch {
        return false;
    }
}

function initialTimeZone() {
    const params = new URLSearchParams(location.search);
    const fromQuery = params.get('tz');
    if (fromQuery && isValidTimeZone(fromQuery)) {
        return fromQuery;
    }
    const saved = localStorage.getItem('clock-timezone');
    if (saved && isValidTimeZone(saved)) {
        return saved;
    }
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tokyo';
}

let timeZone = initialTimeZone();
let zoneTimer = null;

function showZoneBriefly() {
    elZone.classList.add('show');
    clearTimeout(zoneTimer);
    zoneTimer = setTimeout(() => {
        elZone.classList.remove('show');
    }, 1800);
}

for (const zone of timeZones) {
    const option = document.createElement('option');
    const japanese = window.CITY_JA?.[zone];
    option.value = zone;
    option.textContent = japanese
        ? `${japanese} / ${zone}`
        : zone;
    elTimezone.append(option);
}

if (!timeZones.includes(timeZone)) {
    const option = document.createElement('option');
    const japanese = window.CITY_JA?.[timeZone];
    option.value = timeZone;
    option.textContent = japanese
        ? `${japanese} / ${timeZone}`
        : timeZone;
    elTimezone.prepend(option);
}

elTimezone.value = timeZone;

elSettingsBtn.addEventListener('click', () => {
    const open = elMenu.hidden;
    elMenu.hidden = !open;
    elSettingsBtn.setAttribute('aria-expanded', String(open));
});

document.addEventListener('click', event => {
    if (!elMenu.hidden && !elMenu.contains(event.target) && event.target !== elSettingsBtn) {
        elMenu.hidden = true;
        elSettingsBtn.setAttribute('aria-expanded', 'false');
    }
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !elMenu.hidden) {
        elMenu.hidden = true;
        elSettingsBtn.setAttribute('aria-expanded', 'false');
        elSettingsBtn.focus();
    }
});

elTimezone.addEventListener('change', () => {
    timeZone = elTimezone.value;
    localStorage.setItem('clock-timezone', timeZone);
    const url = new URL(location.href);
    url.searchParams.set('tz', timeZone);
    history.replaceState(null, '', url);
    tick();
    showZoneBriefly();
});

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

function partsInTimeZone(date) {
    const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: '2-digit',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    });
    return Object.fromEntries(
        formatter
            .formatToParts(date)
            .filter(part => part.type !== 'literal')
            .map(part => [part.type, part.value])
    );
}

function tick() {
    const parts = partsInTimeZone(new Date());
    elTime.textContent = `${parts.hour}:${parts.minute}:${parts.second}`;
    elDate.textContent = `${parts.year}/${parts.month}/${parts.day}`;
    const japanese = window.CITY_JA?.[timeZone];
    elZone.textContent = japanese
        ? `${japanese} / ${timeZone}`
        : timeZone;
    requestAnimationFrame(tick);
}

window.addEventListener('resize', layout);
layout();
requestAnimationFrame(tick);
showZoneBriefly();
