const elTime = document.getElementById('time');
const elTimeMain = document.getElementById('time-main');
const elTimeMs = document.getElementById('time-ms');
const elDate = document.getElementById('date');

const endpoints = [
    {
        url: 'https://api-time.hamusata.f5.si/api/ip',
        type: 'worldtime'
    },
    {
        url: 'https://api-time.hamuzon-jp.f5.si/api/ip',
        type: 'worldtime'
    },
    {
        url: 'https://timeapi.io/api/Time/current/zone?timeZone=UTC',
        type: 'timeapi'
    }
];

let offset = 0;
let synced = false;
let lastSync = 0;
let lastShown = -1;
const syncInterval = 5 * 60 * 1000;

async function syncTime() {
    for (const endpoint of endpoints) {
        const controller = new AbortController();
        const timeout = setTimeout(
            () => controller.abort(),
            5000
        );

        try {
            const start = performance.now();
            const response = await fetch(
                endpoint.url,
                {
                    cache: 'no-store',
                    signal: controller.signal
                }
            );
            const received = performance.now();

            if (!response.ok) {
                continue;
            }

            const data = await response.json();
            let serverTime;

            if (endpoint.type === 'worldtime') {
                serverTime = Date.parse(
                    data.utc_datetime || data.datetime
                );
            } else {
                if (
                    data.timeZone !== 'UTC' ||
                    typeof data.dateTime !== 'string'
                ) {
                    continue;
                }

                serverTime = Date.parse(
                    `${data.dateTime}Z`
                );
            }

            if (!Number.isFinite(serverTime)) {
                continue;
            }

            const roundTrip = received - start;
            const estimatedServerTime =
                serverTime + roundTrip / 2;

            const estimatedLocalTime =
                performance.timeOrigin + received;

            const newOffset =
                estimatedServerTime - estimatedLocalTime;

            offset = newOffset;
            synced = true;
            lastSync = Date.now();

            return true;
        } catch {
        } finally {
            clearTimeout(timeout);
        }
    }

    return false;
}

function nowTime() {
    const timestamp = synced
        ? performance.timeOrigin + performance.now() + offset
        : Date.now();

    return new Date(timestamp);
}

function scheduleSync() {
    const now = nowTime().getTime();
    const delay = syncInterval - (now % syncInterval);

    setTimeout(() => {
        scheduleSync();
        syncTime();
    }, delay);
}

function layout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const isLandscape = w > h;

    const timeSize = isLandscape
        ? Math.min(w * 0.11, h * 0.32)
        : w * 0.15;

    const dateSize = isLandscape
        ? timeSize * 0.48
        : timeSize * 0.52;

    elTime.style.fontSize = `${timeSize}px`;
    elDate.style.fontSize = `${dateSize}px`;
}

function tick() {
    const now = nowTime();
    const shown = Math.floor(now.getTime() / 50);

    if (shown === lastShown) {
        requestAnimationFrame(tick);
        return;
    }

    lastShown = shown;

    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    const ms = String(now.getMilliseconds()).padStart(3, '0');

    elTimeMain.textContent = `${h}:${m}:${s}`;
    elTimeMs.textContent = `.${ms}`;

    const y = String(now.getFullYear() % 100).padStart(2, '0');
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');

    elDate.textContent = `${y}/${mo}/${d}`;

    requestAnimationFrame(tick);
}

window.addEventListener('resize', layout);

layout();
syncTime().then(() => scheduleSync());
requestAnimationFrame(tick);
