const elTime = document.getElementById('time');
const elDate = document.getElementById('date');
const elZone = document.getElementById('zone');
const elZoneBrief = document.getElementById('zoneBrief');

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
    elTime.textContent = `${parts.hour}:${parts.minute}:${parts.second}`;
    elDate.textContent = `${String(parts.year).slice(-2)}/${parts.month}/${parts.day}`;
    requestAnimationFrame(tick);
}

window.addEventListener('resize', layout);
layout();
elZone.textContent = tzTools.getCityName() + ' / ' + tzTools.timeZone;
tzTools.updateDisplay(new Date());
requestAnimationFrame(tick);
showZoneBriefly();
