// ==========================================
// 1. FIREBASE DATA ENGINE (FILE-BASED PARTITIONING)
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyDpxgbqlgCbYLKGiKmqw44DMRory_iMFBo",
    authDomain: "e-wip-7ea42.firebaseapp.com",
    databaseURL: "https://e-wip-7ea42-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "e-wip-7ea42",
    storageBucket: "e-wip-7ea42.firebasestorage.app",
    messagingSenderId: "202301603639",
    appId: "1:202301603639:web:24c0ee15102abe3080a4b2"
};

let isFirebaseActive = false;
let db = null;

const CLIENT_INSTANCE_ID = 'ewip_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now();
const lastKnownRunIds = {};
const realtimeUnsubscribers = [];
const realtimeSyncTimers = {};
const realtimePendingKeys = new Set();
const realtimePendingMeta = {};
let realtimeUiRefreshTimer = null;
let lastRealtimeToastAt = 0;
let lastRealtimeToastMsg = '';
let lastConsolidatedSyncAt = 0;
let isApplyingRealtimeSync = false;
window.activeDrilldownContext = null;
window.activeShDetailModalId = null;
window.activePaylaterDetailModalId = null;
let drilldownRefreshSeq = 0;
let shDetailRefreshSeq = 0;

window.__ewipDirtyTabs = new Set();
function markOtherTabsDirty(activeTab) {
    ['overview', 'report', 'control', 'sh', 'paylater', 'rocket'].forEach(t => {
        if (t !== activeTab) window.__ewipDirtyTabs.add(t);
    });
}

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        document.documentElement.classList.toggle('ewip-tab-hidden', Boolean(document.hidden));
    });
}

window.refreshLucideIcons = function(rootEl) {
    if (!window.lucide || typeof window.lucide.createIcons !== 'function') return;
    if (rootEl) {
        if (!rootEl.querySelector || !rootEl.querySelector('[data-lucide]')) return;
        try {
            window.lucide.createIcons({ root: rootEl });
        } catch (e) {
            window.lucide.createIcons();
            return;
        }
        if (rootEl.querySelector('[data-lucide]')) {
            window.lucide.createIcons();
        }
        return;
    }
    if (document.querySelector('[data-lucide]')) {
        window.lucide.createIcons();
    }
};

function hasWipPotensiSH(wipRow) {
    if (!wipRow || typeof wipRow !== 'object') return false;
    for (const k in wipRow) {
        if (!Object.prototype.hasOwnProperty.call(wipRow, k)) continue;
        if (k.includes('KETERANGAN') || k.includes('PROBLEM') || k.includes('POTENSI')) {
            if (String(wipRow[k]).toUpperCase().includes('SH')) return true;
        }
    }
    return false;
}

function buildShUidSets() {
    const activeShUidSet = new Set();
    const arrivedShUidSet = new Set();
    if (Array.isArray(globalShMaterials)) {
        for (let i = 0; i < globalShMaterials.length; i++) {
            const sh = globalShMaterials[i];
            if (!sh || !Array.isArray(sh.targetUids)) continue;
            const targetSet = sh.tanggalKedatangan === null ? activeShUidSet : arrivedShUidSet;
            for (let j = 0; j < sh.targetUids.length; j++) {
                targetSet.add(sh.targetUids[j]);
            }
        }
    }
    return { activeShUidSet, arrivedShUidSet };
}

function initFirebaseEngine() {
    if (isFirebaseActive && db) return true;
    if (!firebaseConfig.apiKey || firebaseConfig.apiKey === "MASUKKAN_API_KEY_ANDA_DI_SINI") return false;
    if (typeof window.firebase === 'undefined' || typeof window.firebase.initializeApp !== 'function' || typeof window.firebase.firestore !== 'function') {
        return false;
    }
    try {
        if (!window.firebase.apps || window.firebase.apps.length === 0) {
            window.firebase.initializeApp(firebaseConfig);
        }
        db = window.firebase.firestore();
        try {
            db.settings({ experimentalForceLongPolling: true });
        } catch (settingsErr) {}
        isFirebaseActive = true;
        return true;
    } catch (initErr) {
        console.warn('Firebase init warning:', initErr);
        return false;
    }
}

function loadExternalScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => reject(new Error('Failed to load ' + src));
        document.head.appendChild(script);
    });
}

async function ensureFirebaseSDKLoaded() {
    if (initFirebaseEngine()) return true;
    const cdnMirrors = [
        [
            'https://cdn.jsdelivr.net/npm/firebase@10.8.0/firebase-app-compat.js',
            'https://cdn.jsdelivr.net/npm/firebase@10.8.0/firebase-firestore-compat.js'
        ],
        [
            'https://unpkg.com/firebase@10.8.0/firebase-app-compat.js',
            'https://unpkg.com/firebase@10.8.0/firebase-firestore-compat.js'
        ]
    ];
    for (const [appUrl, firestoreUrl] of cdnMirrors) {
        try {
            if (typeof window.firebase === 'undefined' || typeof window.firebase.initializeApp !== 'function') {
                await loadExternalScript(appUrl);
            }
            if (typeof window.firebase !== 'undefined' && typeof window.firebase.firestore !== 'function') {
                await loadExternalScript(firestoreUrl);
            }
            if (initFirebaseEngine()) return true;
        } catch (err) {
            console.warn('Firebase CDN mirror failed:', err.message);
        }
    }
    return initFirebaseEngine();
}

// Attempt immediate initialization if primary CDN script already loaded
initFirebaseEngine();

const REALTIME_KEY_LABELS = {
    consolidated_master: 'Database Master diperbarui',
    uploaded_master_files: 'Database Master diperbarui',
    uploaded_wip_files: 'Data WIP Harian diperbarui',
    stwc_settings: 'Konfigurasi STWC diperbarui',
    sh_materials: 'Data SH diperbarui',
    daily_history: 'Data Trend FIFO Daily diperbarui',
    assy_paylater: 'Data Paylater diperbarui',
    assy_rocket: 'Data Assy Rocket diperbarui',
    global_cutoff_key: 'Batas Cut-Off Periode diperbarui',
    global_delay_key: 'Batas Zona Delay diperbarui',
    master_headers: 'Struktur Header Master diperbarui',
    last_wip_date: 'Tanggal Sync WIP diperbarui',
    last_wip_periode_wpp: 'Referensi Rentang WIP diperbarui',
    closed_today_records: 'Daftar Closed Hari Ini diperbarui',
    paylater_last_sync: 'Waktu Sync GSheet Paylater diperbarui',
    whereused_master: 'Database Master Where-Used diperbarui',
    whereused_files: 'Riwayat Master Where-Used diperbarui'
};

function getDefaultChangeLabelForKey(key) {
    if (REALTIME_KEY_LABELS[key]) return REALTIME_KEY_LABELS[key];
    if (String(key).startsWith('wip_file_')) return 'Data WIP Harian diperbarui';
    if (String(key).startsWith('master_file_')) return 'Database Master diperbarui';
    return 'Data diperbarui';
}

function getActiveActorName() {
    try {
        if (typeof activeUserPin !== 'undefined' && activeUserPin && typeof AUTH_PROFILES !== 'undefined' && AUTH_PROFILES[activeUserPin]) {
            return AUTH_PROFILES[activeUserPin];
        }
    } catch (e) {}
    return null;
}

function buildRealtimeToastMessage(changedKeys, metaMap) {
    if (!Array.isArray(changedKeys) || changedKeys.length === 0) {
        return 'Data diperbarui secara realtime.';
    }
    const keySet = new Set(changedKeys);
    const hasPrimaryWip = keySet.has('uploaded_wip_files') || keySet.has('consolidated_master');
    const hasPrimaryMaster = keySet.has('uploaded_master_files');
    const hasPrimaryWu = keySet.has('whereused_master');
    const hasPrimaryDomain = keySet.has('sh_materials') || keySet.has('assy_paylater') || keySet.has('assy_rocket') || keySet.has('stwc_settings') || keySet.has('global_cutoff_key') || keySet.has('global_delay_key') || hasPrimaryWu;

    const effectiveKeys = changedKeys.filter(k => {
        if (k === 'last_wip_date' && hasPrimaryWip) return false;
        if (k === 'last_wip_periode_wpp' && (hasPrimaryWip || changedKeys.length > 1)) return false;
        if (k === 'closed_today_records' && hasPrimaryWip) return false;
        if (k === 'daily_history' && (hasPrimaryWip || hasPrimaryDomain)) return false;
        if (k === 'master_headers' && (hasPrimaryMaster || hasPrimaryWip)) return false;
        if (k === 'consolidated_master' && keySet.has('uploaded_wip_files')) return false;
        if (k === 'whereused_files' && hasPrimaryWu) return false;
        return true;
    });

    const finalKeys = effectiveKeys.length > 0 ? effectiveKeys : changedKeys;
    const labels = [];
    let actor = null;

    finalKeys.forEach(k => {
        const info = metaMap && metaMap[k] ? metaMap[k] : null;
        const lbl = (info && info.label) ? info.label : getDefaultChangeLabelForKey(k);
        if (lbl && !labels.includes(lbl)) labels.push(lbl);
        if (!actor && info && info.actor) actor = info.actor;
    });

    const summary = labels.length > 0 ? labels.slice(0, 3).join(' • ') : 'Data diperbarui';
    const actorSuffix = actor ? ` (${actor})` : '';
    return `Sync Realtime: ${summary}${actorSuffix}`;
}

function withTimeout(promise, ms, timeoutMessage = 'Waktu koneksi Cloud habis') {
    let timerId = null;
    const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => reject(new Error(timeoutMessage)), ms);
    });
    return Promise.race([
        Promise.resolve(promise).finally(() => {
            if (timerId !== null) clearTimeout(timerId);
        }),
        timeoutPromise
    ]);
}

async function saveDB(key, data, progressCb, changeLabel = null) {
    if (!isFirebaseActive) return;
    try { 
        const serializedData = JSON.stringify(data); 
        const chunkSize = 400000; 
        const chunksCount = Math.max(1, Math.ceil(serializedData.length / chunkSize));
        const runId = Date.now().toString() + '_' + Math.random().toString(36).slice(2, 6);

        let oldRunId = null;
        let oldChunksCount = 0;
        try {
            const oldMeta = await withTimeout(
                db.collection("wip_dashboard").doc(key + "_meta").get(),
                8000,
                'Timeout membaca metadata lama'
            );
            if(oldMeta.exists) {
                oldRunId = oldMeta.data().runId;
                oldChunksCount = oldMeta.data().chunks;
            }
        } catch(e) {}

        for (let i = 0; i < chunksCount; i++) {
            let chunkStr = serializedData.substring(i * chunkSize, (i + 1) * chunkSize);
            let retriesChunk = 3;
            while(retriesChunk > 0) {
                try {
                    await withTimeout(
                        db.collection("wip_dashboard").doc(`${key}_${runId}_${i}`).set({ payload: chunkStr }),
                        15000,
                        `Timeout menyimpan bagian data (${i + 1}/${chunksCount})`
                    );
                    break;
                } catch(e) {
                    retriesChunk--;
                    if(retriesChunk === 0) throw e;
                    await new Promise(r => setTimeout(r, 1000));
                }
            }
            if(progressCb) progressCb(Math.round(((i + 1) / chunksCount) * 100));
            if (i < chunksCount - 1) await new Promise(resolve => setTimeout(resolve, 60));
        }

        // Catat runId lokal sebelum menulis meta agar listener snapshot lokal mengabaikan write sendiri
        lastKnownRunIds[key] = runId;

        const resolvedLabel = changeLabel || getDefaultChangeLabelForKey(key);
        const actorName = getActiveActorName();

        let retriesMetaEnd = 3;
        while(retriesMetaEnd > 0) {
            try {
                await withTimeout(
                    db.collection("wip_dashboard").doc(key + "_meta").set({
                        chunks: chunksCount,
                        runId: runId,
                        updatedBy: CLIENT_INSTANCE_ID,
                        updatedByName: actorName,
                        changeLabel: resolvedLabel,
                        updatedAt: Date.now()
                    }),
                    15000,
                    'Timeout menyelesaikan simpan metadata Cloud'
                );
                break;
            } catch(e) {
                retriesMetaEnd--;
                if(retriesMetaEnd === 0) throw e;
                await new Promise(r => setTimeout(r, 800));
            }
        }

        // Bersihkan chunk lama secara non-blocking setelah commit metadata selesai agar UI/progress tidak tertahan
        if (oldChunksCount > 0) {
            (async () => {
                for(let i = 0; i < oldChunksCount; i++){
                    const oldDocId = oldRunId ? `${key}_${oldRunId}_${i}` : `${key}_${i}`;
                    try {
                        await withTimeout(
                            db.collection("wip_dashboard").doc(oldDocId).delete(),
                            8000,
                            'Timeout hapus chunk lama'
                        );
                    } catch(e) {}
                    await new Promise(r => setTimeout(r, 25));
                }
            })();
        }
    } catch(e) { throw e; }
}

async function loadDB(key) {
    if (!isFirebaseActive) return null;
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const metaSnap = await withTimeout(
                db.collection("wip_dashboard").doc(key + "_meta").get(),
                12000,
                `Timeout membaca metadata ${key}`
            );
            if (!metaSnap.exists) {
                const oldSnap = await withTimeout(
                    db.collection("wip_dashboard").doc(key).get(),
                    12000,
                    `Timeout membaca ${key}`
                );
                if (oldSnap.exists) return JSON.parse(oldSnap.data().payload);
                return null;
            }

            const metaData = metaSnap.data() || {};
            const chunksCount = Number(metaData.chunks || 0);
            const runId = metaData.runId;
            if (runId) lastKnownRunIds[key] = runId;
            if (chunksCount <= 0) return null;

            const chunkStrings = new Array(chunksCount);
            let missingChunk = false;
            const batchSize = 6;

            for (let start = 0; start < chunksCount; start += batchSize) {
                const end = Math.min(start + batchSize, chunksCount);
                const batchPromises = [];
                for (let i = start; i < end; i++) {
                    const docId = runId ? `${key}_${runId}_${i}` : `${key}_${i}`;
                    batchPromises.push(
                        withTimeout(
                            db.collection("wip_dashboard").doc(docId).get(),
                            12000,
                            `Timeout membaca chunk ${docId}`
                        ).then(snap => ({ i, snap }))
                    );
                }
                const batchResults = await Promise.all(batchPromises);
                for (const res of batchResults) {
                    if (res.snap && res.snap.exists) {
                        chunkStrings[res.i] = res.snap.data().payload || '';
                    } else {
                        missingChunk = true;
                        break;
                    }
                }
                if (missingChunk) break;
            }

            if (!missingChunk) {
                return JSON.parse(chunkStrings.join(''));
            }
        } catch(e) {
            if (attempt === maxAttempts) {
                console.warn(`loadDB(${key}) gagal setelah ${maxAttempts} percobaan:`, e);
            }
        }
        if (attempt < maxAttempts) {
            await new Promise(r => setTimeout(r, 350 * attempt));
        }
    }
    return null;
}

// ==========================================
// 1B. REALTIME DATABASE SYNC ENGINE
// ==========================================
const REALTIME_SYNC_KEYS = [
    'consolidated_master',
    'uploaded_master_files',
    'uploaded_wip_files',
    'stwc_settings',
    'sh_materials',
    'daily_history',
    'assy_paylater',
    'assy_rocket',
    'global_cutoff_key',
    'global_delay_key',
    'master_headers',
    'last_wip_date',
    'last_wip_periode_wpp',
    'closed_today_records',
    'paylater_last_sync',
    'whereused_master',
    'whereused_files'
];

function refreshOpenModalsOnRealtimeSync(changedKeys) {
    try {
        const drillModal = document.getElementById('drilldown-modal');
        if (drillModal && !drillModal.classList.contains('hidden') && window.activeDrilldownContext && typeof window.openAdvancedDrilldown === 'function') {
            const ctx = window.activeDrilldownContext;
            window.openAdvancedDrilldown(ctx.mode, ctx.param1, ctx.param2, { isRealtime: true });
        }
    } catch (e) { console.warn('Realtime drilldown refresh warning:', e); }

    try {
        if (typeof window.refreshOpenShDetailModalRealtime === 'function') {
            window.refreshOpenShDetailModalRealtime();
        }
    } catch (e) { console.warn('Realtime SH modal refresh warning:', e); }

    try {
        if (typeof window.refreshOpenPaylaterDetailModalRealtime === 'function') {
            window.refreshOpenPaylaterDetailModalRealtime();
        }
    } catch (e) { console.warn('Realtime Paylater modal refresh warning:', e); }
}

function scheduleRealtimeUiRefresh() {
    if (realtimeUiRefreshTimer) clearTimeout(realtimeUiRefreshTimer);
    realtimeUiRefreshTimer = setTimeout(() => {
        realtimeUiRefreshTimer = null;
        const changedKeys = Array.from(realtimePendingKeys);
        const changedMeta = {};
        changedKeys.forEach(k => {
            if (realtimePendingMeta[k]) {
                changedMeta[k] = realtimePendingMeta[k];
                delete realtimePendingMeta[k];
            }
        });
        realtimePendingKeys.clear();
        if (changedKeys.length === 0) return;

        isApplyingRealtimeSync = true;
        try {
            const needsDeps = changedKeys.some(k =>
                k === 'consolidated_master' ||
                k === 'uploaded_master_files' ||
                k === 'uploaded_wip_files' ||
                k === 'stwc_settings'
            );
            const needsThresholds = needsDeps || changedKeys.includes('global_cutoff_key') || changedKeys.includes('global_delay_key');
            const needsHeaders = changedKeys.includes('master_headers');

            if (needsDeps && typeof updateWipDependencies === 'function') updateWipDependencies();
            if (needsThresholds && typeof updateGlobalThresholdUI === 'function') updateGlobalThresholdUI();
            if (needsHeaders && typeof setupControlHeaders === 'function') {
                try { setupControlHeaders(); } catch(e) {}
            }
            if (typeof updateInputStats === 'function') updateInputStats();
            if (typeof renderUploadedFiles === 'function') renderUploadedFiles();
            if (typeof updateWhereUsedStats === 'function') updateWhereUsedStats();
            if (typeof renderWhereUsedFiles === 'function') renderWhereUsedFiles();
            safeSetText('info-master-count', globalMasterData.length.toLocaleString() + ' Assy');

            const activeTab = window.currentActiveTab || 'overview';
            markOtherTabsDirty(activeTab);
            if (activeTab === 'overview' && typeof renderOverviewDashboard === 'function') {
                renderOverviewDashboard();
            } else if (activeTab === 'report' && typeof renderReportWIP === 'function') {
                renderReportWIP();
            } else if (activeTab === 'control') {
                if (typeof renderControlPeriodeTabs === 'function') renderControlPeriodeTabs();
                if (typeof renderControlOutstanding === 'function') renderControlOutstanding(true);
            } else if (activeTab === 'sh' && typeof renderShMaterials === 'function') {
                renderShMaterials();
            } else if (activeTab === 'paylater' && typeof renderPaylaterTable === 'function') {
                renderPaylaterTable();
            } else if (activeTab === 'rocket' && typeof renderRocketTable === 'function') {
                renderRocketTable();
            }

            // Sinkronkan modal list yang sedang terbuka (dengan animasi memudar untuk Assy yang tidak lagi terdampak)
            refreshOpenModalsOnRealtimeSync(changedKeys);
            if (changedKeys.includes('sh_materials')) {
                if (typeof window.updateMclChatResponseBadge === 'function') window.updateMclChatResponseBadge();
                const crModal = document.getElementById('sh-mcl-chat-response-modal');
                if (crModal && !crModal.classList.contains('hidden') && typeof window.renderMclChatResponseModalList === 'function') {
                    window.renderMclChatResponseModalList();
                }
            }

            window.refreshLucideIcons(document.getElementById(`view-${activeTab}`));

            const overlay = document.getElementById('loading-overlay');
            const isOverlayVisible = overlay && !overlay.classList.contains('hidden');
            const now = Date.now();
            const toastMsg = buildRealtimeToastMessage(changedKeys, changedMeta);
            const isDuplicateBurst = toastMsg === lastRealtimeToastMsg && (now - lastRealtimeToastAt < 3500);
            const isTooFrequent = (now - lastRealtimeToastAt < 1000);
            if (!isOverlayVisible && !isDuplicateBurst && !isTooFrequent && typeof showToast === 'function') {
                lastRealtimeToastAt = now;
                lastRealtimeToastMsg = toastMsg;
                showToast(toastMsg, 'info');
            }
        } catch(err) {
            console.warn('Realtime UI refresh error:', err);
        } finally {
            isApplyingRealtimeSync = false;
        }
    }, 280);
}

async function applyRemoteKeySync(key) {
    try {
        const val = await loadDB(key);
        if (key === 'consolidated_master') {
            if (Array.isArray(val)) {
                globalMasterData = val;
                lastConsolidatedSyncAt = Date.now();
            }
        } else if (key === 'uploaded_master_files') {
            uploadedMasterFiles = Array.isArray(val) ? val : [];
            if (Date.now() - lastConsolidatedSyncAt > 3000) {
                if (uploadedMasterFiles.length === 0) {
                    globalMasterData = [];
                } else {
                    const results = await Promise.all(uploadedMasterFiles.map(f => loadDB('master_file_' + f)));
                    const merged = [];
                    results.forEach(arr => { if (Array.isArray(arr) && arr.length > 0) merged.push(...arr); });
                    if (merged.length > 0) globalMasterData = merged;
                }
            }
        } else if (key === 'uploaded_wip_files') {
            uploadedWipFiles = Array.isArray(val) ? val : [];
            if (uploadedWipFiles.length === 0) {
                globalWipData = [];
            } else {
                const wipResults = await Promise.all(uploadedWipFiles.map(f => loadDB('wip_file_' + f)));
                const mergedWip = [];
                wipResults.forEach(arr => { if (Array.isArray(arr) && arr.length > 0) mergedWip.push(...arr); });
                globalWipData = mergedWip;
            }
        } else if (key === 'stwc_settings') {
            globalSTWCSettings = (val && typeof val === 'object') ? val : {};
        } else if (key === 'sh_materials') {
            if (Array.isArray(val)) {
                globalShMaterials = val;
                saveCachedShMaterials(globalShMaterials);
            } else {
                console.warn('Realtime sync sh_materials mengembalikan null; mempertahankan data SH saat ini.');
            }
        } else if (key === 'daily_history') {
            dailyHistory = Array.isArray(val) ? val : [];
        } else if (key === 'assy_paylater') {
            globalAssyPaylater = Array.isArray(val) ? val : [];
        } else if (key === 'assy_rocket') {
            globalAssyRocket = Array.isArray(val) ? val : [];
        } else if (key === 'global_cutoff_key') {
            globalCutoffPWKey = val || null;
        } else if (key === 'global_delay_key') {
            globalDelayPWKey = val || null;
        } else if (key === 'master_headers') {
            masterHeaders = sanitizeHeaders(val);
            masterHeadersSet.clear();
            masterHeaders.forEach(h => masterHeadersSet.add(h));
        } else if (key === 'last_wip_date') {
            window.lastWipUpdateDate = val || null;
            safeSetText('info-last-sync', val ? val : '-');
            if (typeof updateStaleWipBanner === 'function') updateStaleWipBanner();
        } else if (key === 'last_wip_periode_wpp') {
            globalLastUniquePeriodeWPP = Array.isArray(val) ? val : [];
            saveCachedLastPeriodeWpp(globalLastUniquePeriodeWPP);
        } else if (key === 'closed_today_records') {
            const norm = normalizeClosedTodayRecords(val);
            if (norm.items.length > 0 || !globalClosedTodayRecords || !Array.isArray(globalClosedTodayRecords.items) || globalClosedTodayRecords.items.length === 0) {
                globalClosedTodayRecords = norm;
                saveCachedClosedTodayRecords(globalClosedTodayRecords);
            }
        } else if (key === 'paylater_last_sync') {
            window.paylaterLastSyncText = val || '-';
            safeSetText('py-last-sync-info', `Sync GSheet: ${window.paylaterLastSyncText}`);
        } else if (key === 'whereused_master') {
            if (val && typeof val === 'object' && !Array.isArray(val)) {
                globalWhereUsedDB = val;
                saveCachedWhereUsedMaster(globalWhereUsedDB);
                if (typeof updateWhereUsedStats === 'function') updateWhereUsedStats();
            }
        } else if (key === 'whereused_files') {
            uploadedWhereUsedFiles = Array.isArray(val) ? val : [];
            saveCachedWhereUsedFiles(uploadedWhereUsedFiles);
            if (typeof renderWhereUsedFiles === 'function') renderWhereUsedFiles();
        }

        realtimePendingKeys.add(key);
        scheduleRealtimeUiRefresh();
    } catch(err) {
        console.warn('Realtime sync fetch failed for key:', key, err);
    }
}

function initRealtimeSyncListeners() {
    if (!isFirebaseActive || !db) return;
    while (realtimeUnsubscribers.length > 0) {
        try { realtimeUnsubscribers.pop()(); } catch(e) {}
    }

    REALTIME_SYNC_KEYS.forEach((key) => {
        let isInitialEvent = true;
        const unsub = db.collection("wip_dashboard").doc(key + "_meta").onSnapshot((doc) => {
            if (isInitialEvent) {
                isInitialEvent = false;
                if (doc.exists) {
                    const initialRun = (doc.data() || {}).runId;
                    if (initialRun && !lastKnownRunIds[key]) lastKnownRunIds[key] = initialRun;
                }
                return;
            }
            if (!doc.exists) return;
            const meta = doc.data() || {};
            if (meta.updatedBy === CLIENT_INSTANCE_ID) return;
            if (meta.runId && lastKnownRunIds[key] === meta.runId) return;

            lastKnownRunIds[key] = meta.runId || ('remote_' + Date.now());
            realtimePendingMeta[key] = {
                label: meta.changeLabel || getDefaultChangeLabelForKey(key),
                actor: meta.updatedByName || null
            };
            if (realtimeSyncTimers[key]) clearTimeout(realtimeSyncTimers[key]);
            realtimeSyncTimers[key] = setTimeout(() => {
                delete realtimeSyncTimers[key];
                applyRemoteKeySync(key);
            }, 350);
        }, (err) => {
            console.warn('Realtime listener warning for ' + key + ':', err);
        });
        realtimeUnsubscribers.push(unsub);
    });
}

async function syncMasterToCloud(globalProgressCb) {
    let groups = {};
    globalMasterData.forEach(m => {
        let f = m._sourceFile || 'unknown_master.xlsx';
        if(!groups[f]) groups[f] = [];
        groups[f].push(m);
    });
    let validFiles = Object.keys(groups);
    for(let i=0; i<validFiles.length; i++) {
        let f = validFiles[i];
        await saveDB('master_file_' + f, groups[f], (pct) => {
            if(globalProgressCb) globalProgressCb(Math.round(((i * 100) + pct) / validFiles.length));
        });
        if(!uploadedMasterFiles.includes(f)) uploadedMasterFiles.push(f);
    }
    uploadedMasterFiles = uploadedMasterFiles.filter(f => validFiles.includes(f));
    await saveDB('uploaded_master_files', uploadedMasterFiles);
}

async function syncWipToCloud(globalProgressCb) {
    let groups = {};
    globalWipData.forEach(m => {
        let f = m._sourceFile || 'unknown_wip.xlsx';
        if(!groups[f]) groups[f] = [];
        groups[f].push(m);
    });
    let validFiles = Object.keys(groups);
    for(let i=0; i<validFiles.length; i++) {
        let f = validFiles[i];
        await saveDB('wip_file_' + f, groups[f], (pct) => {
            if(globalProgressCb) globalProgressCb(Math.round(((i * 100) + pct) / validFiles.length));
        });
        if(!uploadedWipFiles.includes(f)) uploadedWipFiles.push(f);
    }
    uploadedWipFiles = uploadedWipFiles.filter(f => validFiles.includes(f));
    await saveDB('uploaded_wip_files', uploadedWipFiles);
}

// ==========================================
// 2. GLOBALS & HELPERS (Termasuk Auth & PIN)
// ==========================================
const AUTH_PROFILES = {
    '110603': 'Adysti E.A.',
    '050205': 'MCL',
    '010625': 'PPIC',
    '111111': 'Admin Ganteng',
    '111222': 'Hamdan Fadhly',
    '222111': 'Slamet Arifin',
    '121212': 'Angga Erlangga Braja',
    '212121': 'Kurniawan Nugraha',
    '122122': 'Ismail Nuryadin',
    '221221': 'Acep Kunaepi',
    '122221': 'Wahmi Maulana',
    '211112': 'Yuyus'
};

let activeUserPin = null;
let isSpectatorMode = false;
let hasCompletedInitialGate = false;
window.__ewipDataLoaded = false;
let pendingAuthCallback = null;
let pendingAllowedPins = [];

window.getAccessRole = function() {
    const pin = activeUserPin ? String(activeUserPin).trim() : '';
    if (!pin) return 'spectator';
    if (pin === '050205') return 'mcl';
    if (pin === '010625') return 'ppc';
    if (pin === '111111') return 'superadmin';
    return 'staff';
};

window.isSpectatorSession = function() {
    return !activeUserPin;
};

window.canEditSettings = function() {
    const role = window.getAccessRole();
    return role === 'staff' || role === 'superadmin';
};

window.getAllowedTabsForCurrentRole = function() {
    const role = window.getAccessRole();
    if (role === 'mcl') return ['sh'];
    if (role === 'ppc') return ['rocket'];
    if (role === 'superadmin') return ['overview', 'report', 'control', 'sh', 'paylater', 'rocket', 'input', 'master'];
    if (role === 'staff') return ['overview', 'report', 'control', 'sh', 'paylater', 'rocket', 'input'];
    // Spectator: read-only monitoring tabs only (no input, no master)
    return ['overview', 'report', 'control', 'sh', 'paylater', 'rocket'];
};

window.canAccessTab = function(tabId) {
    return window.getAllowedTabsForCurrentRole().includes(tabId);
};

window.getDefaultTabForRole = function() {
    const role = window.getAccessRole();
    if (role === 'mcl') return 'sh';
    if (role === 'ppc') return 'rocket';
    if (role === 'superadmin' && Array.isArray(globalMasterData) && globalMasterData.length === 0) {
        return 'master';
    }
    return 'overview';
};

function getCssColorLuminance(colorStr) {
    if (!colorStr || typeof colorStr !== 'string') return null;
    const match = colorStr.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!match) return null;
    const alpha = match[4] !== undefined ? parseFloat(match[4]) : 1;
    if (alpha < 0.08) return null;
    const r = parseFloat(match[1]) / 255;
    const g = parseFloat(match[2]) / 255;
    const b = parseFloat(match[3]) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getUserInitials(name) {
    const clean = String(name || '').trim();
    if (!clean) return 'U';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
}

function getRoleDisplayLabel(role) {
    const map = {
        superadmin: 'Super Admin',
        staff: 'Tim Produksi',
        mcl: 'Tim MCL',
        ppc: 'Tim PPIC',
        spectator: 'Mode Spectator'
    };
    return map[role] || 'User';
}

window.syncSplashSkeletonBackdrop = function() {
    const skel = document.getElementById('ewip-splash-skeleton-bg');
    const gate = document.getElementById('startup-login-gate');
    const overlay = document.getElementById('loading-overlay');
    const gateVisible = Boolean(gate && !gate.classList.contains('hidden'));
    const overlayVisible = Boolean(overlay && !overlay.classList.contains('hidden') && overlay.style.opacity !== '0');
    if (document.body) {
        document.body.classList.toggle('ewip-login-gate-open', gateVisible);
    }
    if (!skel) return;
    // Show blurred main-page skeleton behind login/loading overlays while either splash is active
    skel.classList.toggle('hidden', !(gateVisible || overlayVisible));
};

window.syncLoginGateThemeStyle = function() {
    const gate = document.getElementById('startup-login-gate');
    const overlay = document.getElementById('loading-overlay');
    const welcome = document.getElementById('ewip-welcome-splash');
    const themeId = document.body ? (document.body.getAttribute('data-theme') || '') : '';
    const themeMode = document.body ? (document.body.getAttribute('data-theme-mode') || 'dark') : 'dark';

    // 1. Detect Navbar Luminance (handles light themes that have dark colored navbars like Princess/Spring)
    const navbar = document.querySelector('.ewip-navbar');
    if (navbar && document.body) {
        const navStyle = window.getComputedStyle(navbar);
        const navBgLum = getCssColorLuminance(navStyle.backgroundColor);
        const navBgImg = navStyle.backgroundImage || '';
        let navbarTone = themeMode === 'light' ? 'light' : 'dark';
        if (navBgLum !== null && navBgImg === 'none') {
            navbarTone = navBgLum > 0.56 ? 'light' : 'dark';
        } else {
            const titleEl = navbar.querySelector('.ewip-brand-title');
            const titleLum = titleEl ? getCssColorLuminance(window.getComputedStyle(titleEl).color) : null;
            if (titleLum !== null) {
                navbarTone = titleLum < 0.45 ? 'light' : 'dark';
            }
        }
        document.body.setAttribute('data-navbar-tone', navbarTone);
    }

    if (!overlay) return;

    // 2. Synchronously sample #loading-overlay's native theme background (removing glass class for 1 tick)
    const hadGlass = overlay.classList.contains('ewip-splash-glass-active');
    if (hadGlass) overlay.classList.remove('ewip-splash-glass-active');
    const overlayStyle = window.getComputedStyle(overlay);
    const sampledBgColor = overlayStyle.backgroundColor || 'rgba(15, 23, 42, 0.92)';
    const sampledBgImage = overlayStyle.backgroundImage || 'none';
    const sampledBgSize = overlayStyle.backgroundSize || 'auto';
    if (hadGlass) overlay.classList.add('ewip-splash-glass-active');

    // 3. Apply sampled theme gradient/color to semi-transparent .ewip-splash-tint layers
    [overlay, gate, welcome].forEach(container => {
        if (!container) return;
        const tint = container.querySelector(':scope > .ewip-splash-tint');
        if (tint) {
            tint.style.backgroundColor = sampledBgColor;
            tint.style.backgroundImage = sampledBgImage;
            tint.style.backgroundSize = sampledBgSize;
        }
    });

    // 4. Detect Splash & Card surface luminance for guaranteed AA contrast across all themes
    const lightSplashThemes = new Set(['doodle-paint', 'beige-editorial', 'editorial-paper', 'vogue-magazine', 'newspaper-times']);
    const lightCardThemes = new Set(['doodle-paint', 'windows-98', 'beige-editorial', 'editorial-paper', 'vogue-magazine', 'newspaper-times']);
    const overlayLum = getCssColorLuminance(sampledBgColor);
    const splashIsLight = lightSplashThemes.has(themeId) || (overlayLum !== null && overlayLum > 0.62 && (!sampledBgImage || sampledBgImage === 'none'));
    const splashTone = splashIsLight ? 'light' : 'dark';
    overlay.setAttribute('data-splash-tone', splashTone);
    if (gate) gate.setAttribute('data-splash-tone', splashTone);
    if (welcome) welcome.setAttribute('data-splash-tone', splashTone);

    if (gate) {
        const cardEl = gate.querySelector('.ewip-login-card');
        let cardIsLight = lightCardThemes.has(themeId);
        if (cardEl && !cardIsLight) {
            const cardStyle = window.getComputedStyle(cardEl);
            const cardLum = getCssColorLuminance(cardStyle.backgroundColor);
            const cardMatch = (cardStyle.backgroundColor || '').match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/i);
            const cardAlpha = cardMatch && cardMatch[1] !== undefined ? parseFloat(cardMatch[1]) : 1;
            if (cardLum !== null && cardLum > 0.65 && cardAlpha >= 0.72) {
                cardIsLight = true;
            }
        }
        gate.setAttribute('data-card-tone', cardIsLight ? 'light' : 'dark');
    }

    window.syncSplashSkeletonBackdrop();
};

window.setStartupLoginSyncStatus = function() {
    // Progress bar intentionally hidden on Startup Login Page; sync completes silently in background.
};

window.clearStartupLoginError = function() {
    const errEl = document.getElementById('startup-login-error');
    const inp = document.getElementById('startup-pin-input');
    if (errEl) {
        errEl.textContent = '';
        errEl.classList.add('hidden');
    }
    if (inp) inp.classList.remove('is-invalid');
};

window.toggleStartupPinVisibility = function() {
    const inp = document.getElementById('startup-pin-input');
    const btn = document.getElementById('btn-toggle-startup-pin');
    if (!inp || !btn) return;
    const isHidden = inp.type === 'password';
    inp.type = isHidden ? 'text' : 'password';
    btn.innerHTML = isHidden
        ? '<i data-lucide="eye-off" class="w-4 h-4"></i>'
        : '<i data-lucide="eye" class="w-4 h-4"></i>';
    if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(btn);
};

let welcomeBackFadeTimer = null;
let welcomeBackHideTimer = null;

window.skipWelcomeBackTransition = function() {
    const el = document.getElementById('ewip-welcome-splash');
    if (!el || el.classList.contains('hidden')) return;
    if (welcomeBackFadeTimer) { clearTimeout(welcomeBackFadeTimer); welcomeBackFadeTimer = null; }
    if (welcomeBackHideTimer) { clearTimeout(welcomeBackHideTimer); welcomeBackHideTimer = null; }
    el.classList.remove('is-visible');
    el.classList.add('is-leaving');
    welcomeBackHideTimer = setTimeout(() => {
        el.classList.add('hidden');
        el.classList.remove('is-leaving');
        welcomeBackHideTimer = null;
    }, 340);
};

window.playWelcomeBackTransition = function(userName, roleKey) {
    const el = document.getElementById('ewip-welcome-splash');
    if (!el) return;
    if (welcomeBackFadeTimer) { clearTimeout(welcomeBackFadeTimer); welcomeBackFadeTimer = null; }
    if (welcomeBackHideTimer) { clearTimeout(welcomeBackHideTimer); welcomeBackHideTimer = null; }

    window.syncLoginGateThemeStyle();

    const nameEl = document.getElementById('welcome-splash-name');
    const roleEl = document.getElementById('welcome-splash-role');
    const avatarEl = document.getElementById('welcome-splash-avatar');
    const lineFill = el.querySelector('.ewip-welcome-line-fill');

    if (nameEl) nameEl.textContent = userName || 'User';
    if (roleEl) roleEl.textContent = getRoleDisplayLabel(roleKey || window.getAccessRole());
    if (avatarEl) avatarEl.textContent = getUserInitials(userName);

    // Reset animation state cleanly
    el.classList.remove('hidden', 'is-visible', 'is-leaving');
    if (lineFill) {
        lineFill.style.animation = 'none';
        void lineFill.offsetWidth;
        lineFill.style.animation = '';
    }
    void el.offsetWidth;

    requestAnimationFrame(() => {
        el.classList.add('is-visible');
    });

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const holdDuration = reducedMotion ? 900 : 1520;
    const fadeOutDuration = reducedMotion ? 180 : 480;

    welcomeBackFadeTimer = setTimeout(() => {
        el.classList.remove('is-visible');
        el.classList.add('is-leaving');
        welcomeBackFadeTimer = null;

        welcomeBackHideTimer = setTimeout(() => {
            el.classList.add('hidden');
            el.classList.remove('is-leaving');
            welcomeBackHideTimer = null;
        }, fadeOutDuration);
    }, holdDuration);
};

window.openStartupLoginGate = function() {
    const gate = document.getElementById('startup-login-gate');
    if (!gate) return;
    hasCompletedInitialGate = false;
    gate.classList.remove('hidden');
    window.syncLoginGateThemeStyle();
    window.syncSplashSkeletonBackdrop();
    window.clearStartupLoginError();
    const inp = document.getElementById('startup-pin-input');
    if (inp) {
        inp.value = '';
        inp.type = 'password';
        setTimeout(() => inp.focus(), 80);
    }
    const eyeBtn = document.getElementById('btn-toggle-startup-pin');
    if (eyeBtn) {
        eyeBtn.innerHTML = '<i data-lucide="eye" class="w-4 h-4"></i>';
    }
    if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(gate);
};

// Observe visibility changes on Login Gate & Loading Overlay to keep Blurred Skeleton Backdrop synced automatically
function initSplashSkeletonObserver() {
    if (typeof MutationObserver === 'undefined') return;
    const targets = [
        document.getElementById('startup-login-gate'),
        document.getElementById('loading-overlay')
    ].filter(Boolean);
    if (!targets.length) return;
    const obs = new MutationObserver(() => {
        window.syncSplashSkeletonBackdrop();
    });
    targets.forEach(t => obs.observe(t, { attributes: true, attributeFilter: ['class', 'style'] }));
}

// Sync startup login splash, blurred skeleton backdrop & navbar contrast immediately once app.js loads
if (document.body) {
    window.syncLoginGateThemeStyle();
    initSplashSkeletonObserver();
}

window.closeStartupLoginGate = function() {
    const gate = document.getElementById('startup-login-gate');
    if (gate) gate.classList.add('hidden');
    hasCompletedInitialGate = true;
    window.syncSplashSkeletonBackdrop();
};

function completeAccessTransition(targetTab) {
    window.closeStartupLoginGate();
    if (typeof window.updateGreetings === 'function') window.updateGreetings();
    const desiredTab = targetTab && window.canAccessTab(targetTab)
        ? targetTab
        : window.getDefaultTabForRole();
    if (window.__ewipDataLoaded && typeof switchTab === 'function') {
        switchTab(desiredTab);
    } else {
        window.currentActiveTab = desiredTab;
    }
}

window.submitStartupLogin = function() {
    const inp = document.getElementById('startup-pin-input');
    const errEl = document.getElementById('startup-login-error');
    const pin = String(inp ? inp.value : '').trim();

    if (!pin) {
        if (errEl) {
            errEl.textContent = 'Silakan masukkan kode PIN terlebih dahulu.';
            errEl.classList.remove('hidden');
        }
        if (inp) {
            inp.classList.remove('is-invalid');
            void inp.offsetWidth;
            inp.classList.add('is-invalid');
            inp.focus();
        }
        return;
    }

    if (AUTH_PROFILES[pin]) {
        activeUserPin = pin;
        isSpectatorMode = false;
        const userName = AUTH_PROFILES[pin];
        const roleKey = window.getAccessRole();
        window.clearStartupLoginError();
        completeAccessTransition(window.getDefaultTabForRole());
        window.playWelcomeBackTransition(userName, roleKey);
    } else {
        if (errEl) {
            errEl.textContent = 'Kode PIN tidak dikenal. Periksa kembali PIN Anda atau masuk Mode Spectator.';
            errEl.classList.remove('hidden');
        }
        if (inp) {
            inp.classList.remove('is-invalid');
            void inp.offsetWidth;
            inp.classList.add('is-invalid');
            inp.select();
        }
    }
};

window.enterSpectatorMode = function() {
    activeUserPin = null;
    isSpectatorMode = true;
    window.clearStartupLoginError();
    completeAccessTransition('overview');
    showToast('Masuk sebagai Mode Spectator (Read-Only).', 'info');
};

window.openSpectatorLoginModal = function() {
    window.requireAccess(Object.keys(AUTH_PROFILES), () => {
        const defaultTab = window.getDefaultTabForRole();
        if (!window.canAccessTab(window.currentActiveTab)) {
            switchTab(defaultTab);
        } else {
            // Re-render active view so newly unlocked action buttons appear immediately
            switchTab(window.currentActiveTab);
        }
    }, {
        title: 'Login Akses Akun',
        description: 'Masukkan kode PIN akun Anda untuk keluar dari Mode Spectator dan membuka fitur sesuai peran.'
    });
};

window.requireAccess = function(allowedPins, callback, options = {}) {
    // Mewariskan Hak Akses Adysti E.A ke Tim Baru secara dinamis (kecuali strict: true)
    let finalAllowed = [...allowedPins];
    if (!(options && options.strict) && finalAllowed.includes('110603')) {
        finalAllowed.push('111222', '222111', '121212', '212121', '122122', '221221', '122221', '211112');
    }

    if (activeUserPin && finalAllowed.includes(activeUserPin)) {
        callback();
    } else {
        pendingAllowedPins = finalAllowed;
        pendingAuthCallback = callback;
        const titleEl = document.getElementById('auth-modal-title');
        const descEl = document.getElementById('auth-modal-desc');
        if (titleEl) {
            const titleText = (options && options.title) ? options.title : 'Login Akses Akun';
            titleEl.innerHTML = `<i data-lucide="lock" class="w-5 h-5 text-brand-500"></i> ${titleText}`;
            if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(titleEl);
        }
        if (descEl) {
            descEl.textContent = (options && options.description)
                ? options.description
                : 'Masukkan kode PIN akses Anda untuk mengelola data pada menu ini.';
        }
        document.getElementById('auth-pin-input').value = '';
        document.getElementById('auth-modal').classList.remove('hidden');
        setTimeout(() => document.getElementById('auth-pin-input').focus(), 100);
    }
};

window.closeAuthModal = function() {
    document.getElementById('auth-modal').classList.add('hidden');
    pendingAuthCallback = null;
    pendingAllowedPins = [];
};

window.submitAuth = function() {
    let pin = String(document.getElementById('auth-pin-input').value || '').trim();
    if (pendingAllowedPins.includes(pin)) {
        const cb = pendingAuthCallback;
        const wasLoggedOut = !activeUserPin || isSpectatorMode;
        activeUserPin = pin;
        isSpectatorMode = false;
        let userName = AUTH_PROFILES[pin];
        let roleKey = window.getAccessRole();
        closeAuthModal();
        updateGreetings();
        if (!window.canAccessTab(window.currentActiveTab)) {
            switchTab(window.getDefaultTabForRole());
        }
        if (typeof cb === 'function') cb();
        if (wasLoggedOut) {
            window.playWelcomeBackTransition(userName, roleKey);
        } else {
            showToast(`Akses Diberikan. Halo, ${userName}!`, 'success');
        }
    } else {
        showToast('PIN Salah atau Akses Ditolak!', 'error');
    }
};

window.logoutAuth = function() {
    activeUserPin = null;
    isSpectatorMode = false;
    if (typeof window.closeAiWipModal === 'function') window.closeAiWipModal();
    if (typeof window.closeAllShDropdowns === 'function') window.closeAllShDropdowns();
    if (typeof window.toggleQuickActionsMenu === 'function') window.toggleQuickActionsMenu(false);
    if (typeof window.closeShDetailModal === 'function') window.closeShDetailModal();
    if (typeof window.closePaylaterDetailModal === 'function') window.closePaylaterDetailModal();
    if (typeof closeStwcModal === 'function') closeStwcModal();
    if (typeof closeRocketModal === 'function') closeRocketModal();
    const themePop = document.getElementById('theme-picker-popover');
    if (themePop) themePop.classList.add('hidden');
    updateGreetings();
    window.openStartupLoginGate();
    showToast('Sesi diakhiri.', 'info');
};

window.lastDuckParadeTime = 0;

function getDuckParadeThemeStyle(themeId) {
    const styles = {
        'default': {
            boardStyle: 'background:linear-gradient(180deg,#ffffff,#f0f9ff);color:#0f172a;border:2px solid #0ea5e9;border-radius:10px;',
            pctColor: '#0284c7',
            poleStyle: 'background:linear-gradient(90deg,#64748b,#cbd5e1,#475569);',
            finialStyle: 'background:#0ea5e9;border:1.5px solid #ffffff;',
            scarf: '#0ea5e9',
            accessory: 'hardhat-blue',
            winTitlebar: false
        },
        'royal-batik': {
            boardStyle: 'background:linear-gradient(135deg,#24140a,#3b2211);color:#fae29e;border:2px solid #e0b85c;border-radius:10px;box-shadow:inset 0 0 0 2px rgba(224,184,92,0.28),0 8px 18px rgba(0,0,0,0.5);',
            pctColor: '#fde68a',
            poleStyle: 'background:linear-gradient(90deg,#5c3618,#b98432,#4a2a12);',
            finialStyle: 'background:radial-gradient(circle,#fff2bd,#d4a843);border:1px solid #8a6216;',
            scarf: '#c9972e',
            accessory: 'blangkon-dark',
            winTitlebar: false
        },
        'batik-ivory': {
            boardStyle: 'background:linear-gradient(135deg,#fffdf7,#f6ebd4);color:#4a2b13;border:2px solid #b5842b;border-radius:10px;',
            pctColor: '#8b4513',
            poleStyle: 'background:linear-gradient(90deg,#6e411d,#c89643,#543014);',
            finialStyle: 'background:#d4a23e;border:1.5px solid #6e411d;',
            scarf: '#8b5a2b',
            accessory: 'blangkon-ivory',
            winTitlebar: false
        },
        'industrial-dark': {
            boardStyle: 'background:linear-gradient(180deg,#0f172a,#1e293b);color:#e2e8f0;border:2px solid #38bdf8;border-radius:6px;box-shadow:0 0 14px rgba(56,189,248,0.3);',
            pctColor: '#38bdf8',
            poleStyle: 'background:repeating-linear-gradient(180deg,#475569 0 6px,#94a3b8 6px 8px);',
            finialStyle: 'background:#38bdf8;border:1.5px solid #0f172a;',
            scarf: '#38bdf8',
            accessory: 'hardhat-yellow',
            winTitlebar: false
        },
        'emerald-nusantara': {
            boardStyle: 'background:linear-gradient(135deg,#09241b,#144434);color:#f4d87c;border:2px solid #dfb74c;border-radius:10px;',
            pctColor: '#6ee7b7',
            poleStyle: 'background:linear-gradient(90deg,#0f3d2e,#dfb74c,#0a291f);',
            finialStyle: 'background:#f4d87c;border:1.5px solid #0a291f;',
            scarf: '#10b981',
            accessory: 'songkok-emerald',
            winTitlebar: false
        },
        'macos-glass': {
            boardStyle: 'background:rgba(255,255,255,0.84);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#0f172a;border:1.5px solid rgba(255,255,255,0.92);border-radius:14px;box-shadow:0 10px 26px -6px rgba(15,23,42,0.22);',
            pctColor: '#007aff',
            poleStyle: 'background:linear-gradient(90deg,#94a3b8,#f1f5f9,#64748b);',
            finialStyle: 'background:linear-gradient(135deg,#ffffff,#cbd5e1);border:1px solid #94a3b8;',
            scarf: '#007aff',
            accessory: 'macos-headphones',
            winTitlebar: false
        },
        'windows-98': {
            boardStyle: 'background:#c0c0c0;color:#000000;border-top:2px solid #ffffff;border-left:2px solid #ffffff;border-right:2px solid #404040;border-bottom:2px solid #404040;border-radius:0px;padding:0;overflow:hidden;box-shadow:2px 2px 0 #000000;',
            pctColor: '#000080',
            poleStyle: 'background:linear-gradient(90deg,#dfdfdf,#808080,#404040);border-radius:0;',
            finialStyle: 'background:#c0c0c0;border:1.5px solid #404040;border-radius:0;',
            scarf: '#000080',
            accessory: 'win98-shades',
            winTitlebar: true
        },
        'imperial-japan': {
            boardStyle: 'background:linear-gradient(135deg,#5a0a15,#841524);color:#fff6de;border:2px solid #e0b85c;border-radius:8px;box-shadow:inset 0 0 0 2px rgba(245,216,130,0.25),0 8px 20px rgba(60,5,12,0.45);',
            pctColor: '#f5d882',
            poleStyle: 'background:linear-gradient(90deg,#630c18,#d4a644,#4a0710);',
            finialStyle: 'background:#f5d882;border:1.5px solid #630c18;',
            scarf: '#8a1c26',
            accessory: 'japan-hachimaki',
            winTitlebar: false
        },
        'sun-moon': {
            boardStyle: 'background:linear-gradient(135deg,#121a3a,#26356e);color:#fde68a;border:2px solid #f5b942;border-radius:12px;',
            pctColor: '#ffffff',
            poleStyle: 'background:linear-gradient(90deg,#312e81,#f5b942,#1e1b4b);',
            finialStyle: 'background:radial-gradient(circle,#fef08a,#d98c1c);border:1px solid #ffffff;',
            scarf: '#4f46e5',
            accessory: 'celestial-crown',
            winTitlebar: false
        },
        'doodle-paint': {
            boardStyle: 'background:#fffdf5;color:#141926;border:2.5px solid #1e293b;border-radius:12px;box-shadow:3px 3px 0 #1e293b;',
            pctColor: '#2563eb',
            poleStyle: 'background:linear-gradient(90deg,#f59e0b 0 35%,#fde047 35% 70%,#d97706 70% 100%);border:1.5px solid #1e293b;',
            finialStyle: 'background:#f43f5e;border:1.5px solid #1e293b;',
            scarf: '#f43f5e',
            accessory: 'artist-beret',
            winTitlebar: false
        },
        'deep-space': {
            boardStyle: 'background:linear-gradient(135deg,#070d24,#162552);color:#e0f2fe;border:2px solid #38bdf8;border-radius:10px;box-shadow:0 0 16px rgba(56,189,248,0.45);',
            pctColor: '#7dd3fc',
            poleStyle: 'background:linear-gradient(90deg,#1e3a8a,#38bdf8,#6d28d9);',
            finialStyle: 'background:#7dd3fc;border:1.5px solid #a78bfa;box-shadow:0 0 8px #38bdf8;',
            scarf: '#a78bfa',
            accessory: 'space-helmet',
            winTitlebar: false
        },
        'ramadhan-kareem': {
            boardStyle: 'background:linear-gradient(135deg,#08241b,#124232);color:#f8df8c;border:2px solid #e6bc53;border-radius:12px;box-shadow:0 8px 20px rgba(0,0,0,0.5);',
            pctColor: '#6ee7b7',
            poleStyle: 'background:linear-gradient(90deg,#0f382b,#e6bc53,#09221a);',
            finialStyle: 'background:#f8df8c;border:1.5px solid #0a251c;',
            scarf: '#e6bc53',
            accessory: 'ramadhan-kufi',
            winTitlebar: false
        },
        'christmas-festive': {
            boardStyle: 'background:linear-gradient(135deg,#0f3827,#17523a);color:#ffffff;border:2px solid #d4a23e;border-radius:10px;box-shadow:0 0 0 2px #b4202e,0 8px 18px rgba(15,56,39,0.4);',
            pctColor: '#fae09e',
            poleStyle: 'background:repeating-linear-gradient(135deg,#dc2626 0 5px,#ffffff 5px 10px);border:1px solid #991b1b;',
            finialStyle: 'background:#d4a23e;border:1.5px solid #b4202e;',
            scarf: '#dc2626',
            accessory: 'santa-hat',
            winTitlebar: false
        },
        'season-spring': {
            boardStyle: 'background:linear-gradient(135deg,#8c2d52,#be3b6e);color:#ffffff;border:2px solid #fbcfe8;border-radius:12px;box-shadow:0 8px 18px rgba(140,45,82,0.34);',
            pctColor: '#fde047',
            poleStyle: 'background:linear-gradient(90deg,#2d8a64,#52b788,#1e6346);border:1px solid #14532d;',
            finialStyle: 'background:#f472b6;border:1.5px solid #fde047;',
            scarf: '#f472b6',
            accessory: 'spring-flower',
            winTitlebar: false
        },
        'season-summer': {
            boardStyle: 'background:linear-gradient(135deg,#086972,#0d9488);color:#ffffff;border:2px solid #fbbf24;border-radius:12px;box-shadow:0 8px 18px rgba(8,105,114,0.34);',
            pctColor: '#fef08a',
            poleStyle: 'background:linear-gradient(90deg,#d97706,#fbbf24,#b45309);border:1px solid #92400e;',
            finialStyle: 'background:#f97316;border:1.5px solid #fef08a;',
            scarf: '#0ea5e9',
            accessory: 'summer-sunhat',
            winTitlebar: false
        },
        'season-fall': {
            boardStyle: 'background:linear-gradient(135deg,#5c2414,#8a351c);color:#fff8ef;border:2px solid #d99220;border-radius:10px;box-shadow:0 8px 18px rgba(92,36,20,0.38);',
            pctColor: '#fde68a',
            poleStyle: 'background:linear-gradient(90deg,#6b3b20,#a66336,#4a2512);border:1px solid #3e160a;',
            finialStyle: 'background:#c8511b;border:1.5px solid #fde68a;',
            scarf: '#c8511b',
            accessory: 'fall-beanie',
            winTitlebar: false
        },
        'season-winter': {
            boardStyle: 'background:linear-gradient(135deg,#132a4a,#1e467a);color:#f0f9ff;border:2px solid #7dd3fc;border-radius:12px;box-shadow:0 8px 18px rgba(19,42,74,0.36);',
            pctColor: '#7dd3fc',
            poleStyle: 'background:linear-gradient(90deg,#38bdf8,#e0f2fe,#0284c7);border:1px solid #0369a1;',
            finialStyle: 'background:#e0f2fe;border:1.5px solid #38bdf8;',
            scarf: '#38bdf8',
            accessory: 'winter-earmuffs',
            winTitlebar: false
        },
        'cute-duck': {
            boardStyle: 'background:linear-gradient(135deg,#fffbeb,#fef08a);border:2.5px solid #f97316;border-radius:14px;color:#78350f;box-shadow:0 10px 22px -6px rgba(249,115,22,0.42),inset 0 0 0 2px #ffffff;',
            pctColor: '#ea580c',
            poleStyle: 'background:linear-gradient(180deg,#fb923c,#ea580c);',
            finialStyle: 'background:#facc15;border:2px solid #ea580c;',
            scarf: '#fb7185',
            accessory: 'cute-duck-sprout',
            winTitlebar: false
        },
        'minecraft': {
            boardStyle: 'background:linear-gradient(180deg,#4a321e 0%,#3a2515 100%);color:#fef3c7;border:3px solid #2b1a0e;border-top:5px solid #5ea832;border-radius:0px;font-family:"JetBrains Mono",monospace;box-shadow:inset 2px 2px 0 rgba(255,255,255,0.16),inset -2px -2px 0 rgba(0,0,0,0.45),4px 4px 0 rgba(0,0,0,0.55);',
            pctColor: '#55ffff',
            poleStyle: 'background:linear-gradient(90deg,#6e4c2e,#8f653f,#52361f);border:2px solid #2b1a0e;border-radius:0px;',
            finialStyle: 'background:#38bdf8;border:2px solid #0e7490;border-radius:0px;',
            scarf: '#38bdf8',
            accessory: 'minecraft-diamond-helmet',
            isMinecraft: true,
            winTitlebar: false
        },
        'royal-burgundy': {
            boardStyle: 'background:linear-gradient(135deg,#2a0814 0%,#4d0f24 60%,#330918 100%);color:#fef3e2;border:2px solid #e5b963;border-radius:12px;box-shadow:0 10px 24px rgba(42,8,20,0.55),inset 0 0 0 1px rgba(251,191,36,0.3);',
            pctColor: '#fcd34d',
            poleStyle: 'background:linear-gradient(90deg,#9e6d1c,#f4d47c,#9e6d1c);border:1px solid #6b4510;',
            finialStyle: 'background:#be123c;border:1.5px solid #fcd34d;',
            scarf: '#9f1239',
            accessory: 'royal-burgundy-crown',
            winTitlebar: false
        },
        'sakura-blossom': {
            boardStyle: 'background:linear-gradient(135deg,#fff5f8 0%,#fce7f3 100%);color:#831843;border:2px solid #f472b6;border-radius:14px;box-shadow:0 10px 22px -6px rgba(236,72,153,0.32),inset 0 0 0 2px rgba(255,255,255,0.85);',
            pctColor: '#db2777',
            poleStyle: 'background:linear-gradient(90deg,#be185d,#f472b6,#9d174d);border:1px solid #9d174d;',
            finialStyle: 'background:#fbcfe8;border:1.5px solid #ec4899;',
            scarf: '#f472b6',
            bodyTint: '#fef3c7',
            wingTint: '#fde68a',
            accessory: 'sakura-blossom',
            winTitlebar: false
        },
        'sunflower-bloom': {
            boardStyle: 'background:linear-gradient(135deg,#fffbeb 0%,#fef08a 100%);color:#5c2d0c;border:2.5px solid #ca8a04;border-radius:14px;box-shadow:0 10px 22px -6px rgba(180,83,9,0.35),inset 0 0 0 1.5px #ffffff;',
            pctColor: '#b45309',
            poleStyle: 'background:linear-gradient(90deg,#15803d,#22c55e,#166534);border:1px solid #14532d;',
            finialStyle: 'background:#facc15;border:2px solid #78350f;',
            scarf: '#16a34a',
            accessory: 'sunflower-hat',
            winTitlebar: false
        },
        'klepon-cake': {
            boardStyle: 'background:linear-gradient(135deg,#f0fdf4 0%,#dcfce7 100%);color:#14532d;border:2.5px solid #16a34a;border-radius:14px;box-shadow:0 10px 22px -6px rgba(21,128,61,0.34),inset 0 0 0 2px rgba(255,255,255,0.9);',
            pctColor: '#92400e',
            poleStyle: 'background:linear-gradient(90deg,#78350f,#b45309,#6b2d0b);border:1px solid #451a03;',
            finialStyle: 'background:#22c55e;border:2px solid #ffffff;',
            scarf: '#92400e',
            accessory: 'klepon-hat',
            winTitlebar: false
        },
        'shining-diamond': {
            boardStyle: 'background:linear-gradient(135deg,#ffffff 0%,#e0f7ff 55%,#f3e8ff 100%);color:#0f172a;border:2px solid #38bdf8;border-radius:12px;box-shadow:0 10px 24px -4px rgba(56,189,248,0.42),inset 0 0 0 1.5px rgba(255,255,255,0.95);',
            pctColor: '#0284c7',
            poleStyle: 'background:linear-gradient(90deg,#94a3b8,#f8fafc,#38bdf8);border:1px solid #0284c7;',
            finialStyle: 'background:#e0f2fe;border:1.5px solid #0284c7;',
            scarf: '#0ea5e9',
            bodyTint: '#fef9c3',
            wingTint: '#fde68a',
            accessory: 'diamond-tiara',
            winTitlebar: false
        },
        'bali-beach': {
            boardStyle: 'background:linear-gradient(135deg,#fff7ed 0%,#ffedd5 55%,#e0f2fe 100%);color:#0c4a6e;border:2px solid #0891b2;border-radius:14px;box-shadow:0 10px 22px -6px rgba(8,145,178,0.35),inset 0 0 0 1.5px rgba(255,255,255,0.85);',
            pctColor: '#ea580c',
            poleStyle: 'background:linear-gradient(90deg,#9a3412,#d97706,#7c2d12);border:1px solid #78350f;',
            finialStyle: 'background:#ffffff;border:2px solid #f59e0b;',
            scarf: '#06b6d4',
            accessory: 'bali-kamboja',
            winTitlebar: false
        },
        'whatsapp': {
            boardStyle: 'background:linear-gradient(135deg,#075E54 0%,#008069 100%);color:#ffffff;border:2px solid #25D366;border-radius:14px;box-shadow:0 10px 22px -6px rgba(7,94,84,0.48),inset 0 0 0 1.5px rgba(217,253,211,0.3);',
            pctColor: '#25D366',
            poleStyle: 'background:linear-gradient(90deg,#075E54,#25D366,#075E54);border:1px solid #0b141a;',
            finialStyle: 'background:#25D366;border:2px solid #ffffff;',
            scarf: '#25D366',
            accessory: 'whatsapp-cap',
            winTitlebar: false
        },
        'facebook': {
            boardStyle: 'background:linear-gradient(135deg,#1877F2 0%,#0f5ad1 100%);color:#ffffff;border:2px solid #ffffff;border-radius:12px;box-shadow:0 10px 22px -6px rgba(24,119,242,0.48),inset 0 0 0 1px rgba(147,197,253,0.45);',
            pctColor: '#dbeafe',
            poleStyle: 'background:linear-gradient(90deg,#104ba3,#1877F2,#60a5fa);border:1px solid #0c3c8c;',
            finialStyle: 'background:#ffffff;border:2px solid #1877F2;',
            scarf: '#1877F2',
            accessory: 'facebook-cap',
            winTitlebar: false
        },
        'instagram': {
            boardStyle: 'background:linear-gradient(135deg,#833AB4 0%,#E1306C 52%,#F77737 100%);color:#ffffff;border:2px solid #FCAF45;border-radius:14px;box-shadow:0 10px 24px -6px rgba(193,53,132,0.5),inset 0 0 0 1.5px rgba(255,255,255,0.35);',
            pctColor: '#fef08a',
            poleStyle: 'background:linear-gradient(90deg,#833AB4,#E1306C,#FCAF45);border:1px solid #6b21a8;',
            finialStyle: 'background:#FCAF45;border:2px solid #ffffff;',
            scarf: '#E1306C',
            accessory: 'instagram-shades',
            winTitlebar: false
        },
        'snapchat': {
            boardStyle: 'background:#FFFC00;color:#111111;border:2.5px solid #111111;border-radius:14px;box-shadow:0 4px 0 #111111;',
            pctColor: '#0284c7',
            poleStyle: 'background:#111111;border:1px solid #000000;',
            finialStyle: 'background:#ffffff;border:2px solid #111111;',
            scarf: '#111111',
            accessory: 'snapchat-ghost',
            winTitlebar: false
        },
        'tiktok': {
            boardStyle: 'background:linear-gradient(135deg,#121218 0%,#1f1120 100%);color:#ffffff;border:2px solid #25F4EE;border-radius:12px;box-shadow:-3px 0 0 #25F4EE,3px 0 0 #FE2C55,0 10px 24px rgba(0,0,0,0.65);',
            pctColor: '#25F4EE',
            poleStyle: 'background:linear-gradient(90deg,#25F4EE,#181822,#FE2C55);border:1px solid #000000;',
            finialStyle: 'background:#FE2C55;border:2px solid #25F4EE;',
            scarf: '#FE2C55',
            accessory: 'tiktok-headphones',
            winTitlebar: false
        },
        'pinterest': {
            boardStyle: 'background:#ffffff;color:#111111;border:2.5px solid #E60023;border-radius:16px;box-shadow:0 10px 22px -6px rgba(230,0,35,0.34),inset 0 0 0 1px #ffe0e4;',
            pctColor: '#E60023',
            poleStyle: 'background:linear-gradient(90deg,#990017,#E60023,#ff4d6d);border:1px solid #7f0013;',
            finialStyle: 'background:#E60023;border:2px solid #ffffff;',
            scarf: '#E60023',
            accessory: 'pinterest-beret',
            winTitlebar: false
        },
        'ferrari': {
            boardStyle: 'background:linear-gradient(135deg,#141414 0%,#990000 55%,#D40000 100%);color:#ffffff;border:2px solid #FACC15;border-radius:12px;box-shadow:0 10px 24px -6px rgba(212,0,0,0.52),inset 0 0 0 1px rgba(250,204,21,0.35);',
            pctColor: '#FACC15',
            poleStyle: 'background:linear-gradient(90deg,#141414,#D40000,#FACC15);border:1px solid #7f1d1d;',
            finialStyle: 'background:#FACC15;border:2px solid #141414;',
            scarf: '#D40000',
            accessory: 'ferrari-helmet',
            winTitlebar: false
        },
        'lamborghini': {
            boardStyle: 'background:linear-gradient(135deg,#0B0C10 0%,#1A1D24 65%,#26200c 100%);color:#f8fafc;border:2px solid #FFD100;border-radius:10px;box-shadow:0 12px 26px -6px rgba(0,0,0,0.72),0 0 0 1px rgba(255,107,0,0.35);',
            pctColor: '#FFD100',
            poleStyle: 'background:linear-gradient(90deg,#1a1d24,#FFD100,#FF6B00);border:1px solid #0b0c10;',
            finialStyle: 'background:#FFD100;border:2px solid #0b0c10;',
            scarf: '#FFD100',
            accessory: 'lambo-helmet',
            winTitlebar: false
        },
        'gucci': {
            boardStyle: 'background:linear-gradient(135deg,#004d34 0%,#006847 36%,#A81B25 50%,#006847 64%,#004d34 100%);color:#faf6ee;border:2px solid #C59B3B;border-radius:14px;box-shadow:0 10px 22px -6px rgba(0,77,52,0.48),inset 0 0 0 1.5px rgba(197,155,59,0.4);',
            pctColor: '#f5deb3',
            poleStyle: 'background:linear-gradient(90deg,#004d34,#C59B3B,#A81B25);border:1px solid #003b27;',
            finialStyle: 'background:#C59B3B;border:2px solid #faf6ee;',
            scarf: '#006847',
            accessory: 'gucci-hat',
            winTitlebar: false
        },
        'louis-vuitton': {
            boardStyle: 'background:linear-gradient(135deg,#18100a 0%,#2e1e13 55%,#47301f 100%);color:#f5e6cc;border:2px solid #D4A259;border-radius:14px;box-shadow:0 12px 26px -6px rgba(24,16,10,0.72),inset 0 0 0 1px rgba(240,202,134,0.35);',
            pctColor: '#f0ca86',
            poleStyle: 'background:linear-gradient(90deg,#23170f,#D4A259,#f5e6cc);border:1px solid #18100a;',
            finialStyle: 'background:#f0ca86;border:2px solid #23170f;',
            scarf: '#D4A259',
            accessory: 'lv-beret',
            winTitlebar: false
        },
        'burberry': {
            boardStyle: 'background:linear-gradient(135deg,#f4ead9 0%,#e8d5b7 60%,#decbb0 100%);color:#141414;border:2.5px solid #141414;border-radius:12px;box-shadow:0 10px 22px -6px rgba(140,109,70,0.38),inset 0 0 0 2px #B91C1C;',
            pctColor: '#B91C1C',
            poleStyle: 'background:linear-gradient(90deg,#141414,#C8A472,#B91C1C);border:1px solid #141414;',
            finialStyle: 'background:#B91C1C;border:2px solid #f4ead9;',
            scarf: '#C8A472',
            accessory: 'burberry-cap',
            winTitlebar: false
        },
        'rolls-royce': {
            boardStyle: 'background:linear-gradient(135deg,#090B12 0%,#151B2B 60%,#1e263b 100%);color:#f8fafc;border:2px solid #cbd5e1;border-radius:14px;box-shadow:0 12px 26px -6px rgba(9,11,18,0.78),inset 0 0 0 1px rgba(216,184,120,0.45);',
            pctColor: '#D8B878',
            poleStyle: 'background:linear-gradient(90deg,#475569,#E2E8F0,#D8B878);border:1px solid #090b12;',
            finialStyle: 'background:#E2E8F0;border:2px solid #D8B878;',
            scarf: '#E2E8F0',
            accessory: 'rr-tophat',
            winTitlebar: false
        },
        'beige-script': {
            boardStyle: 'background:linear-gradient(135deg,#fdf9f2 0%,#efe3d0 100%);color:#38281d;border:2px dashed #b86343;border-radius:16px 12px 18px 14px;font-family:\'Caveat\',\'Patrick Hand\',cursive;font-size:15px;box-shadow:0 10px 22px -6px rgba(74,52,35,0.28),inset 0 0 0 2px #fdf9f2;',
            pctColor: '#b86343',
            poleStyle: 'background:linear-gradient(90deg,#8c6648,#d9b88c,#6b4e38);border:1px solid #4e392a;',
            finialStyle: 'background:#fdf9f2;border:2px solid #b86343;',
            scarf: '#b86343',
            bodyTint: '#f7e5bc',
            wingTint: '#e7cf98',
            accessory: 'beige-beret-pen',
            winTitlebar: false
        }
    };
    return styles[themeId] || styles['default'];
}

function buildDuckAccessorySvg(accessoryType) {
    switch (accessoryType) {
        case 'hardhat-blue':
            return `<path d="M51 22 C52 10 73 10 74 22 Z" fill="#0ea5e9" stroke="#0369a1" stroke-width="1.6"/>
                    <rect x="49" y="20.5" width="28" height="3.5" rx="1.6" fill="#0284c7"/>
                    <rect x="60" y="13" width="5" height="6" rx="1" fill="#e0f2fe" opacity="0.85"/>`;
        case 'hardhat-yellow':
            return `<path d="M51 22 C52 10 73 10 74 22 Z" fill="#facc15" stroke="#a16207" stroke-width="1.6"/>
                    <rect x="49" y="20.5" width="28" height="3.5" rx="1.6" fill="#eab308"/>
                    <rect x="61" y="25" width="11" height="4.5" rx="2" fill="#38bdf8" fill-opacity="0.72" stroke="#0f172a" stroke-width="1.2"/>`;
        case 'blangkon-dark':
            return `<path d="M49 23 C51 11 73 11 75 23 C69 20 55 20 49 23 Z" fill="#4a2b14" stroke="#e0b85c" stroke-width="1.4"/>
                    <path d="M53 18 Q62 14 71 18" fill="none" stroke="#f4d47c" stroke-width="1.4" stroke-dasharray="2.5 2"/>
                    <circle cx="48.5" cy="21" r="3.6" fill="#3b200e" stroke="#e0b85c" stroke-width="1.2"/>`;
        case 'blangkon-ivory':
            return `<path d="M49 23 C51 11 73 11 75 23 C69 20 55 20 49 23 Z" fill="#8b5a2b" stroke="#f6e7c6" stroke-width="1.4"/>
                    <path d="M53 18 Q62 14 71 18" fill="none" stroke="#f7dc88" stroke-width="1.4" stroke-dasharray="2.5 2"/>
                    <circle cx="48.5" cy="21" r="3.6" fill="#6b421c" stroke="#f7dc88" stroke-width="1.2"/>`;
        case 'songkok-emerald':
            return `<path d="M53 21 L55 10 Q63 8.5 71 10 L73 21 Z" fill="#0d3b2b" stroke="#f4d87c" stroke-width="1.5"/>
                    <line x1="54" y1="18.5" x2="72" y2="18.5" stroke="#f4d87c" stroke-width="1.6"/>
                    <circle cx="67" cy="14" r="1.7" fill="#f4d87c"/>`;
        case 'macos-headphones':
            return `<path d="M54 25 C54 11 72 11 72 25" fill="none" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
                    <rect x="55" y="23" width="6.5" height="9.5" rx="3.2" fill="#e2e8f0" stroke="#64748b" stroke-width="1.3"/>
                    <rect x="63" y="25" width="9" height="4.2" rx="1.8" fill="#0f172a" fill-opacity="0.78" stroke="#94a3b8" stroke-width="1"/>`;
        case 'win98-shades':
            return `<rect x="59" y="24" width="14" height="5" fill="#000000"/>
                    <rect x="61" y="25" width="3" height="1.5" fill="#ffffff"/>
                    <rect x="68" y="25" width="3" height="1.5" fill="#ffffff"/>
                    <rect x="54" y="24.5" width="6" height="1.8" fill="#000000"/>`;
        case 'japan-hachimaki':
            return `<path d="M52 20.5 Q63 17.5 74 20.5 L74 24.5 Q63 21.5 52 24.5 Z" fill="#8a1c26" stroke="#f5d882" stroke-width="1"/>
                    <circle cx="65" cy="21" r="2.2" fill="#f5d882"/>
                    <path d="M52 22 L44 19 M52 23.5 L45 25.5" stroke="#8a1c26" stroke-width="2.2" stroke-linecap="round"/>`;
        case 'celestial-crown':
            return `<path d="M53 21 L55 11 L60 16 L63 8 L66 16 L71 11 L73 21 Z" fill="#f5b942" stroke="#151e42" stroke-width="1.3" stroke-linejoin="round"/>
                    <circle cx="63" cy="16.5" r="2" fill="#4f46e5"/>`;
        case 'artist-beret':
            return `<ellipse cx="62" cy="17.5" rx="13.5" ry="5.5" transform="rotate(-10 62 17.5)" fill="#f43f5e" stroke="#1e293b" stroke-width="1.8"/>
                    <path d="M61 12 L63 8.5" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="67" cy="17" r="2" fill="#fde047"/>`;
        case 'space-helmet':
            return `<circle cx="64" cy="27" r="16.5" fill="rgba(56,189,248,0.16)" stroke="#7dd3fc" stroke-width="1.9"/>
                    <path d="M54 19 A11 11 0 0 1 65 13" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
                    <rect x="53" y="40" width="21" height="3.5" rx="1.7" fill="#38bdf8" stroke="#0f172a" stroke-width="1"/>`;
        case 'ramadhan-kufi':
            return `<path d="M53 21 C53 12 73 12 73 21 Z" fill="#0f4c36" stroke="#e6bc53" stroke-width="1.5"/>
                    <line x1="53.5" y1="19" x2="72.5" y2="19" stroke="#e6bc53" stroke-width="1.6"/>
                    <path d="M65.5 14.3 A2.4 2.4 0 1 1 63 16.8 A1.9 1.9 0 1 0 65.5 14.3 Z" fill="#f8df8c"/>`;
        case 'santa-hat':
            return `<path d="M51 21 C55 9 72 8 76 20 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.2"/>
                    <path d="M51 20 C48 16 45 17 44 21" fill="none" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
                    <circle cx="43.5" cy="21" r="3.2" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.9"/>
                    <rect x="50" y="19" width="26" height="4.2" rx="2.1" fill="#ffffff" stroke="#e2e8f0" stroke-width="0.8"/>`;
        case 'spring-flower':
            return `<path d="M51 21 Q63 17 75 21" fill="none" stroke="#2d8a64" stroke-width="2.6" stroke-linecap="round"/>
                    <circle cx="56" cy="18.5" r="3.3" fill="#f9a8d4" stroke="#db2777" stroke-width="0.9"/>
                    <circle cx="56" cy="18.5" r="1.2" fill="#fde047"/>
                    <circle cx="63.5" cy="16.8" r="3.8" fill="#fbcfe8" stroke="#ec4899" stroke-width="0.9"/>
                    <circle cx="63.5" cy="16.8" r="1.4" fill="#fbbf24"/>
                    <circle cx="71" cy="18.8" r="3.1" fill="#f9a8d4" stroke="#db2777" stroke-width="0.9"/>
                    <circle cx="71" cy="18.8" r="1.1" fill="#fde047"/>`;
        case 'summer-sunhat':
            return `<ellipse cx="63" cy="20.5" rx="17" ry="3.6" fill="#fde68a" stroke="#d97706" stroke-width="1.3"/>
                    <path d="M53 20 C54 11 72 11 73 20 Z" fill="#fcd34d" stroke="#d97706" stroke-width="1.3"/>
                    <path d="M53.5 18.5 Q63 20.5 72.5 18.5" fill="none" stroke="#0d9488" stroke-width="2.4"/>
                    <rect x="61" y="24.5" width="11.5" height="4.4" rx="2" fill="#0f172a" stroke="#fb923c" stroke-width="1"/>`;
        case 'fall-beanie':
            return `<path d="M51.5 21 C52 10.5 74 10.5 74.5 21 Z" fill="#c8511b" stroke="#7c2d12" stroke-width="1.4"/>
                    <path d="M57 12.5 V20 M63 11.5 V20 M69 12.5 V20" stroke="#9a3412" stroke-width="1.1"/>
                    <rect x="50" y="19" width="26" height="4.2" rx="2" fill="#d99220" stroke="#7c2d12" stroke-width="1.1"/>
                    <circle cx="63" cy="9.5" r="3.3" fill="#fde68a" stroke="#b45309" stroke-width="1.1"/>`;
        case 'winter-earmuffs':
            return `<path d="M53 24 C53 10.5 73 10.5 73 24" fill="none" stroke="#1e467a" stroke-width="2.6" stroke-linecap="round"/>
                    <circle cx="56" cy="26.5" r="5" fill="#bae6fd" stroke="#0284c7" stroke-width="1.4"/>
                    <circle cx="56" cy="26.5" r="2.2" fill="#ffffff" opacity="0.8"/>`;
        case 'cute-duck-sprout':
            return `<path d="M62 16 Q61 9 64 5" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round"/>
                    <path d="M64 6 C58 3 55 8 61 10 C63 10.5 64 8 64 6 Z" fill="#4ade80" stroke="#15803d" stroke-width="1"/>
                    <path d="M64 6 C70 3 73 8 67 10 C65 10.5 64 8 64 6 Z" fill="#22c55e" stroke="#15803d" stroke-width="1"/>
                    <circle cx="56" cy="18" r="2.8" fill="#fef08a" stroke="#f59e0b" stroke-width="1"/>`;
        case 'minecraft-diamond-helmet':
            return `<rect x="46" y="8" width="30" height="11" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
                    <rect x="46" y="17" width="8" height="12" fill="#0ea5e9" stroke="#0c4a6e" stroke-width="1.8"/>
                    <rect x="59" y="17" width="6" height="6" fill="#0284c7" stroke="#0c4a6e" stroke-width="1.5"/>
                    <rect x="50" y="10" width="9" height="4" fill="#bae6fd"/>
                    <rect x="65" y="10" width="7" height="3" fill="#7dd3fc"/>`;
        case 'royal-burgundy-crown':
            return `<path d="M51 21 C53 11 71 11 73 21 Z" fill="#7f1d1d" stroke="#f5c969" stroke-width="1.2"/>
                    <path d="M50 21.5 L52 10.5 L57.5 16 L62.5 7.5 L67.5 16 L73 10.5 L75 21.5 Z" fill="#f5c969" stroke="#7c2d12" stroke-width="1.3" stroke-linejoin="round"/>
                    <circle cx="62.5" cy="17" r="2.4" fill="#be123c" stroke="#fef08a" stroke-width="0.9"/>
                    <circle cx="55" cy="18" r="1.4" fill="#e11d48"/>
                    <circle cx="70" cy="18" r="1.4" fill="#e11d48"/>`;
        case 'sakura-blossom':
            return `<g transform="translate(56 17)">
                        <circle cx="0" cy="-4.2" r="3.4" fill="#fbcfe8" stroke="#db2777" stroke-width="0.9"/>
                        <circle cx="4" cy="-1.2" r="3.4" fill="#f9a8d4" stroke="#db2777" stroke-width="0.9"/>
                        <circle cx="2.5" cy="3.4" r="3.4" fill="#fbcfe8" stroke="#db2777" stroke-width="0.9"/>
                        <circle cx="-2.5" cy="3.4" r="3.4" fill="#f9a8d4" stroke="#db2777" stroke-width="0.9"/>
                        <circle cx="-4" cy="-1.2" r="3.4" fill="#fbcfe8" stroke="#db2777" stroke-width="0.9"/>
                        <circle cx="0" cy="0" r="2.1" fill="#fde047" stroke="#db2777" stroke-width="0.7"/>
                    </g>
                    <path d="M43 12 Q46 9 48 13 Q45 15 43 12 Z" fill="#f9a8d4" opacity="0.88"/>`;
        case 'sunflower-hat':
            return `<g transform="translate(62 15.5)">
                        <ellipse cx="-8" cy="1" rx="4.2" ry="2.2" transform="rotate(-15 -8 1)" fill="#facc15" stroke="#b45309" stroke-width="0.9"/>
                        <ellipse cx="-5" cy="-4" rx="4.2" ry="2.2" transform="rotate(-55 -5 -4)" fill="#fde047" stroke="#b45309" stroke-width="0.9"/>
                        <ellipse cx="0" cy="-6" rx="2.3" ry="4.4" fill="#facc15" stroke="#b45309" stroke-width="0.9"/>
                        <ellipse cx="5" cy="-4" rx="4.2" ry="2.2" transform="rotate(55 5 -4)" fill="#fde047" stroke="#b45309" stroke-width="0.9"/>
                        <ellipse cx="8" cy="1" rx="4.2" ry="2.2" transform="rotate(15 8 1)" fill="#facc15" stroke="#b45309" stroke-width="0.9"/>
                        <circle cx="0" cy="0" r="4.8" fill="#5c2d0c" stroke="#f59e0b" stroke-width="1"/>
                        <circle cx="-1.5" cy="-1" r="0.9" fill="#d97706"/>
                        <circle cx="1.6" cy="-0.8" r="0.9" fill="#d97706"/>
                        <circle cx="0" cy="1.5" r="0.9" fill="#d97706"/>
                    </g>
                    <path d="M49 20 C45 17 44 13 49 14 C52 15 52 19 49 20 Z" fill="#22c55e" stroke="#15803d" stroke-width="1"/>`;
        case 'klepon-hat':
            return `<path d="M51 20.5 Q62 24 73 20.5" fill="none" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/>
                    <circle cx="62" cy="13.5" r="7.5" fill="#22c55e" stroke="#14532d" stroke-width="1.5"/>
                    <path d="M56 12 Q62 8 68 12 Q65 14 63 13 Q60 15 58 13 Z" fill="#92400e" opacity="0.82"/>
                    <line x1="57" y1="10" x2="59.5" y2="9" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="63" y1="8.5" x2="66" y2="9.5" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="59" y1="15.5" x2="62" y2="16" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
                    <line x1="65" y1="14" x2="67.5" y2="15.2" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>`;
        case 'diamond-tiara':
            return `<path d="M52 21 L56 13.5 L62.5 8 L69 13.5 L73 21 Z" fill="#e0f7ff" stroke="#0284c7" stroke-width="1.4" stroke-linejoin="round"/>
                    <polygon points="62.5,6.5 68,13 62.5,19 57,13" fill="#7dd3fc" stroke="#0284c7" stroke-width="1.2"/>
                    <polygon points="62.5,6.5 65.5,13 62.5,19 59.5,13" fill="#ffffff" opacity="0.85"/>
                    <path d="M48 11 L49 8 L50 11 L53 12 L50 13 L49 16 L48 13 L45 12 Z" fill="#38bdf8"/>
                    <path d="M76 9 L76.8 6.8 L77.6 9 L79.8 9.8 L77.6 10.6 L76.8 12.8 L76 10.6 L73.8 9.8 Z" fill="#a855f7"/>`;
        case 'bali-kamboja':
            return `<rect x="61" y="23.8" width="12.5" height="4.8" rx="2.1" fill="#0f172a" stroke="#06b6d4" stroke-width="1.2"/>
                    <line x1="63" y1="25.4" x2="66.5" y2="25.4" stroke="#fb923c" stroke-width="1.1" stroke-linecap="round"/>
                    <g transform="translate(55 18)">
                        <ellipse cx="0" cy="-4.6" rx="2.7" ry="4.2" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8"/>
                        <ellipse cx="4.4" cy="-1.4" rx="4.2" ry="2.7" transform="rotate(-18 4.4 -1.4)" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8"/>
                        <ellipse cx="2.7" cy="3.8" rx="2.7" ry="4.2" transform="rotate(-36 2.7 3.8)" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8"/>
                        <ellipse cx="-2.7" cy="3.8" rx="2.7" ry="4.2" transform="rotate(36 -2.7 3.8)" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8"/>
                        <ellipse cx="-4.4" cy="-1.4" rx="4.2" ry="2.7" transform="rotate(18 -4.4 -1.4)" fill="#ffffff" stroke="#cbd5e1" stroke-width="0.8"/>
                        <circle cx="0" cy="0" r="2.7" fill="#facc15"/>
                        <circle cx="0" cy="0" r="1.2" fill="#f97316"/>
                    </g>`;
        case 'whatsapp-cap':
            return `<path d="M51 22 C52 10 73 10 74 22 Z" fill="#008069" stroke="#075E54" stroke-width="1.5"/>
                    <path d="M52 20.5 H78 C79 20.5 79.5 23 77.5 23.2 H52 Z" fill="#25D366" stroke="#075E54" stroke-width="1.1"/>
                    <circle cx="62" cy="16" r="3.4" fill="#25D366" stroke="#ffffff" stroke-width="1"/>
                    <path d="M60.4 16 L61.6 17.2 L64 14.8" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`;
        case 'facebook-cap':
            return `<path d="M51 22 C52 10 73 10 74 22 Z" fill="#1877F2" stroke="#0c3c8c" stroke-width="1.5"/>
                    <path d="M52 20.5 H78 C79 20.5 79.5 23 77.5 23.2 H52 Z" fill="#0f5ad1" stroke="#0c3c8c" stroke-width="1.1"/>
                    <circle cx="62" cy="15.8" r="3.4" fill="#ffffff"/>
                    <path d="M63 13.8 H62.3 C61.8 13.8 61.6 14.1 61.6 14.6 V15.2 H62.9 L62.7 16.4 H61.6 V18.7 H60.4 V16.4 H59.7 V15.2 H60.4 V14.5 C60.4 13.5 61 12.9 62.1 12.9 H63 Z" fill="#1877F2"/>`;
        case 'instagram-shades':
            return `<rect x="59.5" y="23.8" width="14" height="5.4" rx="2.4" fill="#181820" stroke="#E1306C" stroke-width="1.5"/>
                    <line x1="62" y1="25.5" x2="66" y2="25.5" stroke="#FCAF45" stroke-width="1.2" stroke-linecap="round"/>
                    <path d="M53.5 24.5 L59.5 25" stroke="#833AB4" stroke-width="1.8"/>
                    <rect x="53" y="13.5" width="9" height="8.5" rx="2.4" fill="#E1306C" stroke="#ffffff" stroke-width="1.1"/>
                    <circle cx="57.5" cy="17.8" r="2.1" fill="none" stroke="#ffffff" stroke-width="1.1"/>
                    <circle cx="60" cy="15.4" r="0.7" fill="#FCAF45"/>`;
        case 'snapchat-ghost':
            return `<path d="M51 21 Q62 18 73 21" fill="none" stroke="#111111" stroke-width="2.4" stroke-linecap="round"/>
                    <path d="M62 7 C58.2 7 56.5 9.8 56.5 13.2 C56.5 15.8 54 17.5 53 18.4 C55 19.3 57 19.4 58 20.8 C59.4 20.4 60.8 21.2 62 21.2 C63.2 21.2 64.6 20.4 66 20.8 C67 19.4 69 19.3 71 18.4 C70 17.5 67.5 15.8 67.5 13.2 C67.5 9.8 65.8 7 62 7 Z" fill="#ffffff" stroke="#111111" stroke-width="1.6" stroke-linejoin="round"/>
                    <circle cx="60" cy="12.8" r="1" fill="#111111"/>
                    <circle cx="64" cy="12.8" r="1" fill="#111111"/>
                    <path d="M60.5 15.4 Q62 16.6 63.5 15.4" fill="none" stroke="#111111" stroke-width="1.1" stroke-linecap="round"/>`;
        case 'tiktok-headphones':
            return `<path d="M53 25 C53 10.5 72 10.5 72 25" fill="none" stroke="#181822" stroke-width="3" stroke-linecap="round"/>
                    <path d="M53.8 24.5 C53.8 11.8 71.2 11.8 71.2 24.5" fill="none" stroke="#25F4EE" stroke-width="1.2" stroke-linecap="round"/>
                    <rect x="54.2" y="22.8" width="6.8" height="9.8" rx="3.2" fill="#111118" stroke="#FE2C55" stroke-width="1.5"/>
                    <circle cx="57.6" cy="27.7" r="1.5" fill="#25F4EE"/>
                    <path d="M64 8.5 V15.5 A2.2 2.2 0 1 1 62 13.3" fill="none" stroke="#25F4EE" stroke-width="1.6" stroke-linecap="round"/>
                    <path d="M64 9.5 C65.4 11 67 11.5 68.2 11.5" fill="none" stroke="#FE2C55" stroke-width="1.6" stroke-linecap="round"/>`;
        case 'pinterest-beret':
            return `<ellipse cx="62" cy="17.2" rx="13.5" ry="5.6" transform="rotate(-8 62 17.2)" fill="#E60023" stroke="#7f0013" stroke-width="1.6"/>
                    <path d="M61 11.6 L62.5 8" stroke="#7f0013" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="57" cy="17" r="3" fill="#ffffff" stroke="#ad081b" stroke-width="1"/>
                    <circle cx="57" cy="17" r="1.2" fill="#E60023"/>`;
        case 'ferrari-helmet':
            return `<path d="M49 26 C49 11 75 10 76 26 L75 30 L50 30 Z" fill="#D40000" stroke="#7f1d1d" stroke-width="1.6"/>
                    <path d="M62 12 C67 12 72 15 74 20 L60 20 Z" fill="#141414" stroke="#FACC15" stroke-width="1"/>
                    <path d="M62 21.5 L75.5 21.5 L75 26.5 L62 26.5 Z" fill="#0f172a" stroke="#FACC15" stroke-width="1.1"/>
                    <polygon points="55,15.5 58.5,15.5 58,19.5 56.8,21 55.5,19.5" fill="#FACC15" stroke="#141414" stroke-width="0.7"/>`;
        case 'lambo-helmet':
            return `<path d="M48 25 L54 12 L68 11 L76 21 L75 29 L50 29 Z" fill="#14171f" stroke="#FFD100" stroke-width="1.6" stroke-linejoin="round"/>
                    <polygon points="62,18.5 75.5,20 74.5,26.5 60.5,25.5" fill="#FFD100" stroke="#0b0c10" stroke-width="1.1"/>
                    <line x1="53" y1="16" x2="61" y2="16" stroke="#FF6B00" stroke-width="1.8" stroke-linecap="round"/>`;
        case 'gucci-hat':
            return `<ellipse cx="62" cy="20.5" rx="16.5" ry="3.4" fill="#e8dcc4" stroke="#8a621c" stroke-width="1.3"/>
                    <path d="M52 20 C53 10.5 71 10.5 72 20 Z" fill="#faf6ee" stroke="#8a621c" stroke-width="1.3"/>
                    <rect x="52.5" y="16.2" width="19" height="1.5" fill="#006847"/>
                    <rect x="52.5" y="17.7" width="19" height="1.6" fill="#A81B25"/>
                    <rect x="52.5" y="19.3" width="19" height="1.4" fill="#006847"/>
                    <circle cx="59.5" cy="18.5" r="1.4" fill="none" stroke="#C59B3B" stroke-width="1.1"/>
                    <circle cx="62.2" cy="18.5" r="1.4" fill="none" stroke="#C59B3B" stroke-width="1.1"/>`;
        case 'lv-beret':
            return `<ellipse cx="62" cy="17.2" rx="13.8" ry="5.8" transform="rotate(-7 62 17.2)" fill="#2e1e13" stroke="#D4A259" stroke-width="1.5"/>
                    <path d="M61.5 11.4 L63 8" stroke="#D4A259" stroke-width="2" stroke-linecap="round"/>
                    <path d="M58 14.5 Q60 17 58 19.5 Q56 17 58 14.5 Z" fill="#f0ca86"/>
                    <path d="M55.5 17 Q58 15 60.5 17 Q58 19 55.5 17 Z" fill="#f0ca86"/>
                    <circle cx="58" cy="17" r="0.9" fill="#23170f"/>`;
        case 'burberry-cap':
            return `<path d="M49 21 C50 11.5 73 11.5 75 21 Z" fill="#C8A472" stroke="#141414" stroke-width="1.4"/>
                    <path d="M52 19.8 H79 C80 19.8 80 22.5 77.5 22.8 H51.5 Z" fill="#b48a54" stroke="#141414" stroke-width="1.2"/>
                    <line x1="59" y1="12.5" x2="59" y2="20" stroke="#141414" stroke-width="1.4"/>
                    <line x1="65" y1="12.5" x2="65" y2="20" stroke="#B91C1C" stroke-width="1.3"/>
                    <line x1="51" y1="17" x2="73" y2="17" stroke="#f4ead9" stroke-width="1.2"/>`;
        case 'rr-tophat':
            return `<ellipse cx="62" cy="20.5" rx="15" ry="2.8" fill="#090B12" stroke="#cbd5e1" stroke-width="1.3"/>
                    <path d="M53.5 20 L55 8.5 H69 L70.5 20 Z" fill="#151B2B" stroke="#cbd5e1" stroke-width="1.4" stroke-linejoin="round"/>
                    <rect x="53.8" y="16.8" width="16.4" height="2.6" fill="#E2E8F0"/>
                    <circle cx="62" cy="18.1" r="1.3" fill="#D8B878" stroke="#090B12" stroke-width="0.6"/>`;
        case 'beige-beret-pen':
            return `<ellipse cx="62" cy="17.8" rx="14" ry="5.4" transform="rotate(-8 62 17.8)" fill="#b86343" stroke="#38281d" stroke-width="1.5"/>
                    <path d="M61 12.2 L62.5 9" stroke="#38281d" stroke-width="1.8" stroke-linecap="round"/>
                    <path d="M52 16 Q46 10 43 13 Q47 16 53 17.5" fill="#5f7a58" stroke="#38281d" stroke-width="1"/>
                    <circle cx="66.5" cy="26.5" r="3.4" fill="none" stroke="#38281d" stroke-width="1.2"/>
                    <line x1="60" y1="26" x2="63.1" y2="26.3" stroke="#38281d" stroke-width="1.1"/>`;
        default:
            return '';
    }
}

function buildDuckSvg(themeStyle, variant) {
    // Leader = warm bright duck yellow; small ducks = cheerful yellow; tiniest = soft lemon fluff
    const defaultBodyFill = variant === 'tiny' ? '#fef08a' : (variant === 'leader' ? '#facc15' : '#fde047');
    const defaultWingFill = variant === 'tiny' ? '#fde047' : '#eab308';
    const bodyFill = themeStyle.bodyTint && variant !== 'leader' ? themeStyle.bodyTint : (themeStyle.bodyTint && variant === 'leader' ? '#fde047' : defaultBodyFill);
    const wingFill = themeStyle.wingTint || defaultWingFill;
    const outline = '#92400e';
    const accessorySvg = buildDuckAccessorySvg(themeStyle.accessory);

    if (themeStyle.isMinecraft) {
        // Blocky Voxel Minecraft Duck (preserves .ewip-duck-foot-back, .ewip-duck-foot-front, .ewip-duck-wing for gait animations)
        const mcBody = variant === 'tiny' ? '#fef08a' : (variant === 'leader' ? '#facc15' : '#fde047');
        const mcShade = variant === 'tiny' ? '#fde047' : '#eab308';
        const mcStroke = '#2b1a0e';
        return `
            <svg viewBox="0 0 92 88" class="w-full h-full overflow-visible" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <!-- Lightweight Ground Contact Shadow -->
                <rect x="20" y="81" width="44" height="4" fill="rgba(15, 23, 42, 0.24)"/>
                <!-- Back Pixel Leg -->
                <g class="ewip-duck-foot-back">
                    <rect x="33" y="62" width="5" height="16" fill="#c2410c" stroke="${mcStroke}" stroke-width="1.5"/>
                    <rect x="31" y="76" width="14" height="5" fill="#ea580c" stroke="${mcStroke}" stroke-width="1.5"/>
                </g>
                <!-- Blocky Tail & Body -->
                <rect x="10" y="37" width="11" height="10" fill="${mcShade}" stroke="${mcStroke}" stroke-width="2"/>
                <rect x="18" y="40" width="44" height="25" fill="${mcBody}" stroke="${mcStroke}" stroke-width="2"/>
                <rect x="20" y="59" width="40" height="4" fill="${mcShade}"/>
                <!-- Front Pixel Leg -->
                <g class="ewip-duck-foot-front">
                    <rect x="44" y="63" width="6" height="16" fill="#ea580c" stroke="${mcStroke}" stroke-width="1.5"/>
                    <rect x="42" y="77" width="15" height="5" fill="#f97316" stroke="${mcStroke}" stroke-width="1.5"/>
                </g>
                <!-- Blocky Wing -->
                <g class="ewip-duck-wing">
                    <rect x="25" y="46" width="26" height="13" fill="${mcShade}" stroke="${mcStroke}" stroke-width="1.8"/>
                    <rect x="27" y="48" width="22" height="3" fill="#fef08a" opacity="0.5"/>
                </g>
                <!-- Blocky Neck & Head -->
                <rect x="48" y="16" width="26" height="26" fill="${mcBody}" stroke="${mcStroke}" stroke-width="2"/>
                <!-- Diamond Scarf Block -->
                <rect x="47" y="39" width="25" height="5" fill="${themeStyle.scarf}" stroke="${mcStroke}" stroke-width="1.5"/>
                <rect x="48" y="44" width="6" height="7" fill="${themeStyle.scarf}" stroke="${mcStroke}" stroke-width="1.3"/>
                <!-- Blocky Orange Beak -->
                <rect x="74" y="26" width="12" height="8" fill="#f97316" stroke="${mcStroke}" stroke-width="1.8"/>
                <rect x="75" y="31" width="10" height="2" fill="#c2410c"/>
                <!-- Pixel Eye -->
                <rect x="64" y="23" width="5" height="5" fill="#111827"/>
                <rect x="67" y="23" width="2" height="2" fill="#ffffff"/>
                <!-- Minecraft Diamond Helmet Accessory -->
                ${accessorySvg}
            </svg>
        `;
    }

    return `
        <svg viewBox="0 0 92 88" class="w-full h-full overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <!-- Lightweight Ground Contact Shadow -->
            <ellipse cx="46" cy="83.5" rx="22" ry="3.2" fill="rgba(15, 23, 42, 0.2)"/>
            <!-- Back Leg & Webbed Foot (Darker Orange, Behind Belly) -->
            <g class="ewip-duck-foot-back">
                <path d="M36 63 L36 78" fill="none" stroke="#c2410c" stroke-width="4.2" stroke-linecap="round"/>
                <path d="M30 80 L47 81 L44 76 L35 76 Z" fill="#ea580c" stroke="#9a3412" stroke-width="1.4" stroke-linejoin="round"/>
            </g>
            <!-- Tail & Plump Body (Facing Right, raised slightly to show full leg stride) -->
            <path d="M13 44 C8 41 8 34 16 38 C22 37 29 39 37 40 C49 40 63 43 65 54 C66 63 56 68 41 68 C24 68 14 60 13 44 Z" fill="${bodyFill}" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
            <!-- Front Leg & Webbed Foot (Bright Orange, Visible Stride) -->
            <g class="ewip-duck-foot-front">
                <circle cx="46" cy="64" r="3" fill="${bodyFill}" stroke="${outline}" stroke-width="1.4"/>
                <path d="M46 65 L46 80" fill="none" stroke="#ea580c" stroke-width="4.4" stroke-linecap="round"/>
                <path d="M40 82 L58 83 L54 77.5 L45 77.5 Z" fill="#f97316" stroke="#9a3412" stroke-width="1.5" stroke-linejoin="round"/>
            </g>
            <!-- Wing -->
            <g class="ewip-duck-wing">
                <path d="M27 49 C37 45 52 48 54 56 C51 62 36 63 26 58 C23 56 23 51 27 49 Z" fill="${wingFill}" stroke="${outline}" stroke-width="1.6"/>
            </g>
            <!-- Neck & Head -->
            <circle cx="62" cy="29" r="14.5" fill="${bodyFill}" stroke="${outline}" stroke-width="2"/>
            <!-- Theme Scarf / Collar Accent -->
            <path d="M51 40 Q61 45 71 41 L70 45.5 Q61 49 50 44 Z" fill="${themeStyle.scarf}" stroke="${outline}" stroke-width="1.1"/>
            <path d="M53 43 L47 50 L52 51 L56 45 Z" fill="${themeStyle.scarf}" stroke="${outline}" stroke-width="1"/>
            <!-- Orange Duck Bill (Facing Right) -->
            <path d="M74 27 C81 26.5 87 29 86.5 32 C86 34.5 79 35.2 73.5 34 Z" fill="#f97316" stroke="#9a3412" stroke-width="1.6" stroke-linejoin="round"/>
            <!-- Cheek & Eye -->
            <circle cx="66.5" cy="26.5" r="2.7" fill="#1e293b"/>
            <circle cx="67.5" cy="25.5" r="0.95" fill="#ffffff"/>
            <ellipse cx="69" cy="32" rx="2.6" ry="1.5" fill="#fb7185" opacity="0.55"/>
            <!-- Theme Accessory -->
            ${accessorySvg}
        </svg>
    `;
}

const EWIP_DUCK_PARADE_MODES = ['ltr-stumble', 'rtl-smooth', 'rtl-reversed', 'ltr-bowling', 'solo-balloon'];

function pickNextDuckParadeMode(forcedMode) {
    if (forcedMode && EWIP_DUCK_PARADE_MODES.includes(forcedMode)) {
        return forcedMode;
    }
    const STORAGE_KEY = 'ewip_duck_parade_remaining_v1';
    let pool = Array.isArray(window.__ewipDuckParadePool) ? [...window.__ewipDuckParadePool] : null;
    if (!pool) {
        try {
            const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || 'null');
            if (Array.isArray(saved)) pool = saved;
        } catch (e) {}
    }
    if (!Array.isArray(pool)) pool = [];
    pool = pool.filter(m => EWIP_DUCK_PARADE_MODES.includes(m));
    if (pool.length === 0) {
        pool = [...EWIP_DUCK_PARADE_MODES];
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        if (pool.length > 1 && pool[pool.length - 1] === window.__ewipLastDuckParadeMode) {
            const lastIdx = pool.length - 1;
            [pool[0], pool[lastIdx]] = [pool[lastIdx], pool[0]];
        }
    }
    const selected = pool.pop();
    window.__ewipDuckParadePool = pool;
    window.__ewipLastDuckParadeMode = selected;
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pool)); } catch (e) {}
    return selected;
}

function getHexLuminance(hex) {
    if (!hex || typeof hex !== 'string') return 0.5;
    let clean = hex.trim().replace(/^#/, '');
    if (clean.length === 3) clean = clean.split('').map(c => c + c).join('');
    if (clean.length !== 6) return 0.5;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    if ([r, g, b].some(v => isNaN(v))) return 0.5;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function buildDuckBalloonSvg(themeId, themeStyle, pctText) {
    const themeCfg = typeof window.getThemeConfig === 'function' ? window.getThemeConfig(themeId) : null;
    const exp = (themeCfg && themeCfg.export) || {};
    const ct = (themeCfg && themeCfg.chart) || {};

    let fill = exp.thBg || themeStyle.scarf || ct.trendLine || '#0ea5e9';
    let stroke = exp.border || themeStyle.scarf || '#0369a1';
    let textFill = exp.thText || '#ffffff';
    let knotFill = themeStyle.scarf || stroke;
    let stringColor = '#475569';
    let gradDef = '';
    let isGradientFill = false;

    const customBalloons = {
        'instagram': { grad: ['#833AB4', '#E1306C', '#F77737'], stroke: '#FCAF45', text: '#ffffff', knot: '#E1306C' },
        'snapchat': { fill: '#FFFC00', stroke: '#111111', text: '#111111', knot: '#111111' },
        'tiktok': { fill: '#121218', stroke: '#25F4EE', text: '#25F4EE', knot: '#FE2C55' },
        'whatsapp': { fill: '#008069', stroke: '#25D366', text: '#ffffff', knot: '#25D366' },
        'facebook': { fill: '#1877F2', stroke: '#ffffff', text: '#ffffff', knot: '#0f5ad1' },
        'pinterest': { fill: '#E60023', stroke: '#7f0013', text: '#ffffff', knot: '#ad081b' },
        'minecraft': { fill: '#38bdf8', stroke: '#0c4a6e', text: '#0f172a', knot: '#5ea832' },
        'windows-98': { fill: '#000080', stroke: '#c0c0c0', text: '#ffffff', knot: '#c0c0c0' },
        'cute-duck': { fill: '#fef08a', stroke: '#f97316', text: '#9a3412', knot: '#fb7185' },
        'ferrari': { fill: '#D40000', stroke: '#FACC15', text: '#ffffff', knot: '#141414' },
        'lamborghini': { fill: '#14171f', stroke: '#FFD100', text: '#FFD100', knot: '#FF6B00' },
        'gucci': { fill: '#006847', stroke: '#C59B3B', text: '#f5deb3', knot: '#A81B25' },
        'louis-vuitton': { fill: '#2e1e13', stroke: '#D4A259', text: '#f5e6cc', knot: '#D4A259' },
        'burberry': { fill: '#e8d5b7', stroke: '#141414', text: '#141414', knot: '#B91C1C' },
        'rolls-royce': { fill: '#151B2B', stroke: '#E2E8F0', text: '#D8B878', knot: '#D8B878' },
        'beige-script': { fill: '#efe3d0', stroke: '#b86343', text: '#38281d', knot: '#5f7a58' }
    };

    const custom = customBalloons[themeId];
    if (custom) {
        if (custom.grad) {
            isGradientFill = true;
            gradDef = `<defs><linearGradient id="ewipBalloonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${custom.grad[0]}"/>
                <stop offset="52%" stop-color="${custom.grad[1]}"/>
                <stop offset="100%" stop-color="${custom.grad[2]}"/>
            </linearGradient></defs>`;
            fill = 'url(#ewipBalloonGrad)';
        } else {
            fill = custom.fill;
        }
        stroke = custom.stroke;
        textFill = custom.text;
        knotFill = custom.knot;
    } else if (typeof fill === 'string' && fill.startsWith('#')) {
        const bgLum = getHexLuminance(fill);
        const txtLum = typeof textFill === 'string' && textFill.startsWith('#') ? getHexLuminance(textFill) : -1;
        if (txtLum === -1 || Math.abs(bgLum - txtLum) < 0.35) {
            textFill = bgLum > 0.56 ? '#0f172a' : '#ffffff';
        }
    }

    if (themeCfg && themeCfg.mode === 'dark') {
        stringColor = '#e2e8f0';
    }

    const cleanPct = String(pctText || '90.0%').trim();
    const len = cleanPct.length;
    const fontSize = len <= 3 ? 20 : (len === 4 ? 16.5 : (len === 5 ? 14.2 : 11.8));
    const fontFamily = themeStyle.isMinecraft
        ? "'JetBrains Mono', monospace"
        : (themeId === 'beige-script'
            ? "'Caveat', 'Patrick Hand', cursive, sans-serif"
            : "'JetBrains Mono', ui-monospace, monospace");
    const textStrokeColor = isGradientFill || getHexLuminance(textFill) > 0.55 ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.35)';

    if (themeStyle.isMinecraft) {
        return `
            <svg viewBox="0 0 60 84" class="w-full h-full overflow-visible" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                ${gradDef}
                <path d="M30 49 V81" fill="none" stroke="${stringColor}" stroke-width="2"/>
                <rect x="27" y="44" width="6" height="5" fill="${knotFill}" stroke="#1e293b" stroke-width="1"/>
                <rect x="3" y="4" width="54" height="40" fill="${fill}" stroke="${stroke}" stroke-width="2.6"/>
                <rect x="6" y="7" width="12" height="4" fill="#ffffff" opacity="0.45"/>
                <text x="30" y="25" text-anchor="middle" dominant-baseline="central" fill="${textFill}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="900" letter-spacing="-0.4">${cleanPct}</text>
            </svg>
        `;
    }

    return `
        <svg viewBox="0 0 60 84" class="w-full h-full overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            ${gradDef}
            <path d="M30 50 Q26 61 31 70 T30 82" fill="none" stroke="${stringColor}" stroke-width="1.7" stroke-linecap="round"/>
            <polygon points="26,45 34,45 30,50" fill="${knotFill}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>
            <ellipse cx="30" cy="24" rx="26.5" ry="21.5" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
            <path d="M11 16 Q16 8.5 25 8" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" opacity="0.48"/>
            <circle cx="9.5" cy="20.5" r="1.4" fill="#ffffff" opacity="0.45"/>
            <text x="30" y="24.5" text-anchor="middle" dominant-baseline="central" fill="${textFill}" stroke="${textStrokeColor}" stroke-width="0.6" paint-order="stroke" font-family="${fontFamily}" font-size="${fontSize}" font-weight="900" letter-spacing="-0.4">${cleanPct}</text>
        </svg>
    `;
}

window.triggerDuckParade = function(fifoPct, forcedMode) {
    // Mencegah parade tumpang tindih jika bebek masih berjalan
    if (document.getElementById('ewip-duck-parade-stage')) return;

    const pctNum = typeof fifoPct === 'number' && !isNaN(fifoPct) ? fifoPct : 90;
    const pctText = pctNum.toFixed(1) + '%';
    const themeId = typeof window.getActiveThemeId === 'function' ? window.getActiveThemeId() : 'default';
    const themeStyle = getDuckParadeThemeStyle(themeId);
    const mode = pickNextDuckParadeMode(forcedMode);

    const stage = document.createElement('div');
    stage.id = 'ewip-duck-parade-stage';
    stage.className = 'ewip-duck-parade-stage';
    stage.setAttribute('data-parade-mode', mode);
    stage.setAttribute('aria-hidden', 'true');

    const signContent = themeStyle.winTitlebar
        ? `<div style="background:linear-gradient(90deg,#000080,#1084d0);color:#ffffff;font-size:9px;padding:2px 6px;display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;">
                <span>E-WIP FIFO.exe</span>
                <span style="background:#c0c0c0;color:#000;padding:0 3px;border:1px solid #404040;line-height:1.1;">&times;</span>
           </div>
           <div style="padding:5px 10px;font-size:11.5px;font-weight:800;">Selamat atas FIFO <span class="ewip-duck-sign-pct" style="color:${themeStyle.pctColor};">${pctText}</span></div>`
        : `<span>Selamat atas FIFO</span><span class="ewip-duck-sign-pct" style="color:${themeStyle.pctColor};">${pctText}</span>`;

    const buildDuckUnitHtml = (variant, w, h, delay, extraClass = '', inlineMarginStyle = '') => `
        <div class="ewip-duck-unit ${extraClass}" style="width:${w}px;height:${h}px;${delay ? `animation-delay:${delay};` : ''}${inlineMarginStyle}">
            <div class="ewip-duck-sprite">${buildDuckSvg(themeStyle, variant)}</div>
        </div>
    `;

    const buildSignRigHtml = () => `
        <div class="ewip-duck-sign-rig">
            <div class="ewip-duck-pole-finial" style="${themeStyle.finialStyle}"></div>
            <div class="ewip-duck-signboard" style="${themeStyle.boardStyle};${themeStyle.winTitlebar ? 'flex-direction:column;gap:0;' : ''}">
                ${signContent}
            </div>
            <div class="ewip-duck-pole" style="${themeStyle.poleStyle}"></div>
        </div>
    `;

    const smallDelays = ['0.18s', '0.32s', '0.12s', '0.26s'];
    const dizzySvgMarkup = `
        <ellipse cx="28" cy="22" rx="18" ry="6" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="4 3"/>
        <path d="M12 14 L14 19 L19 20 L14 22 L12 27 L10 22 L5 20 L10 19 Z" fill="#facc15" stroke="#b45309" stroke-width="0.8"/>
        <path d="M44 10 L45.5 14 L49.5 15 L45.5 16.5 L44 20.5 L42.5 16.5 L38.5 15 L42.5 14 Z" fill="#fde047" stroke="#b45309" stroke-width="0.8"/>
        <path d="M28 2.5 L28 12.5" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="28" cy="17.2" r="1.9" fill="#ef4444"/>
    `;
    const sprintFxSvgMarkup = `
        <path d="M3 10 H25 M0 18 H22 M5 26 H27" stroke="#f97316" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="6 4"/>
        <circle cx="31" cy="29" r="4.5" fill="#fef08a" stroke="#f59e0b" stroke-width="0.9" opacity="0.9"/>
        <circle cx="22" cy="31" r="3.4" fill="#fde68a" opacity="0.8"/>
        <circle cx="13" cy="30" r="2.4" fill="#fef3c7" opacity="0.7"/>
    `;
    const impactBurstSvgMarkup = `
        <svg class="ewip-duck-impact-burst" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <polygon points="24,2 29,15 43,10 34,22 46,29 32,32 36,45 24,36 13,45 16,32 2,29 14,22 5,10 19,15" fill="#fde047" stroke="#ea580c" stroke-width="2" stroke-linejoin="round"/>
            <polygon points="24,10 27,18 35,16 30,23 36,28 28,29 29,37 24,31 18,37 19,29 11,28 17,23 12,16 20,18" fill="#fb923c"/>
        </svg>
    `;

    let trackClass = 'ewip-duck-parade-track';
    let trackInnerHtml = '';
    let maxDurationMs = 18500;

    if (mode === 'rtl-smooth') {
        // Mode 1: Kanan ke kiri, bebek besar paling depan (kiri), bebek kecil di belakang, tanpa tersandung
        trackClass += ' is-rtl';
        maxDurationMs = 17500;
        const leaderHtml = `
            <div class="ewip-duck-leader-wrap" style="margin-left:95px;">
                ${buildSignRigHtml()}
                ${buildDuckUnitHtml('leader', 92, 86, '', 'is-leader')}
            </div>
        `;
        const smallsHtml = smallDelays.map(delay => buildDuckUnitHtml('small', 56, 52, delay)).join('');
        const tinyHtml = buildDuckUnitHtml('tiny', 38, 36, '0.06s', 'is-tiny');
        trackInnerHtml = `${leaderHtml}${smallsHtml}${tinyHtml}`;
    } else if (mode === 'rtl-reversed') {
        // Mode 2: Kanan ke kiri dengan urutan dibalik: bebek kecil paling depan (kiri), bebek paling besar di paling belakang (kanan)
        trackClass += ' is-rtl';
        maxDurationMs = 17500;
        const tinyHtml = buildDuckUnitHtml('tiny', 38, 36, '0.06s', 'is-tiny');
        const smallsHtml = smallDelays.map(delay => buildDuckUnitHtml('small', 56, 52, delay)).join('');
        const leaderHtml = `
            <div class="ewip-duck-leader-wrap" style="margin-right:65px;">
                ${buildSignRigHtml()}
                ${buildDuckUnitHtml('leader', 92, 86, '', 'is-leader')}
            </div>
        `;
        trackInnerHtml = `${tinyHtml}${smallsHtml}${leaderHtml}`;
    } else if (mode === 'ltr-bowling') {
        // Mode 3: Kiri ke kanan, si kecil lari kencang melewati barisan -> menabrak bebek besar terduduk & domino jatuh ke belakang -> bangkit & lanjut sementara si kecil sudah duluan
        trackClass += ' is-bowling';
        maxDurationMs = 20500;
        const tinyBowlingHtml = `
            <div class="ewip-duck-tiny-bowling-stage">
                <svg class="ewip-duck-tiny-sprint-fx is-bowling" viewBox="0 0 48 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    ${sprintFxSvgMarkup}
                </svg>
                <div class="ewip-duck-tiny-bowling-posture">
                    ${buildDuckUnitHtml('tiny', 38, 36, '0.06s', 'is-tiny')}
                </div>
            </div>
        `;
        const smallsHtml = smallDelays.map((delay, idx) => {
            const crashIdx = idx + 1;
            const dizzySmall = crashIdx === 3
                ? `<svg class="ewip-duck-crash-dizzy is-small" viewBox="0 0 56 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${dizzySvgMarkup}</svg>`
                : '';
            return `
                <div class="ewip-duck-crash-posture ewip-duck-crash-${crashIdx}">
                    ${dizzySmall}
                    ${buildDuckUnitHtml('small', 56, 52, delay, `is-bowling-small-${crashIdx}`)}
                </div>
            `;
        }).join('');
        const leaderHtml = `
            <div class="ewip-duck-leader-wrap">
                <div class="ewip-duck-crash-posture ewip-duck-crash-leader">
                    ${buildSignRigHtml()}
                    ${impactBurstSvgMarkup}
                    <svg class="ewip-duck-crash-dizzy" viewBox="0 0 56 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${dizzySvgMarkup}</svg>
                    ${buildDuckUnitHtml('leader', 92, 86, '', 'is-leader', 'margin-right:105px;')}
                </div>
            </div>
        `;
        trackInnerHtml = `${tinyBowlingHtml}${smallsHtml}${leaderHtml}`;
    } else if (mode === 'solo-balloon') {
        // Mode 4: Bebek kecil sendirian berjalan membawa balon tema bertuliskan %tase FIFO maksimal ukuran balon
        trackClass += ' is-solo';
        maxDurationMs = 15000;
        trackInnerHtml = `
            <div class="ewip-duck-solo-wrap">
                <div class="ewip-duck-balloon-rig">
                    ${buildDuckBalloonSvg(themeId, themeStyle, pctText)}
                </div>
                ${buildDuckUnitHtml('tiny', 40, 38, '0.06s', 'is-tiny')}
            </div>
        `;
    } else {
        // Mode 0 (Existing): Kiri ke kanan, si kecil tersandung di tengah lalu bangkit mengejar barisan
        maxDurationMs = 18500;
        const tinyStumbleHtml = `
            <div class="ewip-duck-tiny-stage">
                <svg class="ewip-duck-tiny-sprint-fx" viewBox="0 0 48 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    ${sprintFxSvgMarkup}
                </svg>
                <div class="ewip-duck-tiny-posture">
                    <svg class="ewip-duck-tiny-dizzy" viewBox="0 0 56 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        ${dizzySvgMarkup}
                    </svg>
                    ${buildDuckUnitHtml('tiny', 38, 36, '0.06s', 'is-tiny')}
                </div>
            </div>
        `;
        const smallsHtml = smallDelays.map(delay => buildDuckUnitHtml('small', 56, 52, delay)).join('');
        const leaderHtml = `
            <div class="ewip-duck-leader-wrap">
                ${buildSignRigHtml()}
                ${buildDuckUnitHtml('leader', 92, 86, '', 'is-leader', 'margin-right:105px;')}
            </div>
        `;
        trackInnerHtml = `${tinyStumbleHtml}${smallsHtml}${leaderHtml}`;
    }

    const inlineDuckAnimStyle = `
        <style>
            @keyframes ewipFootWalkA {
                0%   { transform: translate(4.2px, -0.4px) rotate(-14deg); }
                18%  { transform: translate(2.4px, 0.8px) rotate(-3deg); }
                36%  { transform: translate(-1.4px, 0.8px) rotate(6deg); }
                52%  { transform: translate(-4.6px, 0px) rotate(16deg); }
                74%  { transform: translate(-0.6px, -3.2px) rotate(5deg); }
                88%  { transform: translate(3.2px, -2px) rotate(-9deg); }
                100% { transform: translate(4.2px, -0.4px) rotate(-14deg); }
            }
            @keyframes ewipFootWalkB {
                0%   { transform: translate(-4.6px, 0px) rotate(16deg); }
                22%  { transform: translate(-0.6px, -3.2px) rotate(5deg); }
                36%  { transform: translate(3.2px, -2px) rotate(-9deg); }
                50%  { transform: translate(4.2px, -0.4px) rotate(-14deg); }
                68%  { transform: translate(2.4px, 0.8px) rotate(-3deg); }
                86%  { transform: translate(-1.4px, 0.8px) rotate(6deg); }
                100% { transform: translate(-4.6px, 0px) rotate(16deg); }
            }
            @keyframes ewipFootRunA {
                0%   { transform: translate(7.5px, -2.5px) rotate(-34deg); }
                25%  { transform: translate(2px, 1px) rotate(-5deg); }
                50%  { transform: translate(-8.5px, -0.5px) rotate(36deg); }
                75%  { transform: translate(0px, -6px) rotate(4deg); }
                100% { transform: translate(7.5px, -2.5px) rotate(-34deg); }
            }
            @keyframes ewipFootRunB {
                0%   { transform: translate(-8.5px, -0.5px) rotate(36deg); }
                25%  { transform: translate(0px, -6px) rotate(4deg); }
                50%  { transform: translate(7.5px, -2.5px) rotate(-34deg); }
                75%  { transform: translate(2px, 1px) rotate(-5deg); }
                100% { transform: translate(-8.5px, -0.5px) rotate(36deg); }
            }
            #ewip-duck-parade-stage .ewip-duck-unit {
                animation: ewipDuckWaddle 0.96s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-leader {
                animation: ewipDuckWaddle 1.12s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny {
                animation: ewipDuckWaddle 0.84s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-foot-front {
                transform-box: fill-box !important;
                transform-origin: 35% 8% !important;
                animation: ewipFootWalkA 0.96s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-foot-back {
                transform-box: fill-box !important;
                transform-origin: 35% 8% !important;
                animation: ewipFootWalkB 0.96s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-wing {
                transform-box: fill-box !important;
                transform-origin: 80% 35% !important;
                animation: ewipWingBounce 0.96s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-leader .ewip-duck-foot-front {
                animation: ewipFootWalkA 1.12s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-leader .ewip-duck-foot-back {
                animation: ewipFootWalkB 1.12s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-leader .ewip-duck-wing {
                animation: ewipWingBounce 1.12s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny .ewip-duck-foot-front {
                animation: ewipFootWalkA 0.84s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny .ewip-duck-foot-back {
                animation: ewipFootWalkB 0.84s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny .ewip-duck-wing {
                animation: ewipWingBounce 0.84s ease-in-out infinite !important;
            }
            /* Saat bebek terjatuh: kaki & goyangan badan berhenti */
            #ewip-duck-parade-stage .ewip-duck-unit.is-fallen {
                animation: none !important;
                transform: translateY(0px) rotate(0deg) !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-fallen .ewip-duck-foot-front {
                animation: none !important;
                transform: translate(-3px, 0.5px) rotate(18deg) !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-fallen .ewip-duck-foot-back {
                animation: none !important;
                transform: translate(-1px, 1px) rotate(10deg) !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-fallen .ewip-duck-wing {
                animation: none !important;
                transform: rotate(12deg) translateY(-1px) !important;
            }
            /* Saat bebek kecil berlari kencang: animasi kaki & sayap lari cepat */
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny.is-sprinting {
                animation: ewipDuckWaddle 0.26s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny.is-sprinting .ewip-duck-foot-front {
                animation: ewipFootRunA 0.26s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny.is-sprinting .ewip-duck-foot-back {
                animation: ewipFootRunB 0.26s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-unit.is-tiny.is-sprinting .ewip-duck-wing {
                animation: ewipWingBounce 0.26s ease-in-out infinite !important;
            }
            #ewip-duck-parade-stage .ewip-duck-sign-rig {
                animation: ewipSignSway 1.12s ease-in-out infinite !important;
            }
        </style>
    `;

    stage.innerHTML = `${inlineDuckAnimStyle}<div class="${trackClass}">${trackInnerHtml}</div>`;
    document.body.appendChild(stage);

    const timers = [];
    const tinyUnit = stage.querySelector('.ewip-duck-unit.is-tiny');

    if (mode === 'ltr-stumble') {
        timers.push(setTimeout(() => {
            if (tinyUnit) {
                tinyUnit.classList.remove('is-sprinting');
                tinyUnit.classList.add('is-fallen');
            }
        }, 7450));
        timers.push(setTimeout(() => {
            if (tinyUnit) {
                tinyUnit.classList.remove('is-fallen');
                tinyUnit.classList.add('is-sprinting');
            }
        }, 10650));
        timers.push(setTimeout(() => {
            if (tinyUnit) {
                tinyUnit.classList.remove('is-fallen', 'is-sprinting');
            }
        }, 13950));
    } else if (mode === 'ltr-bowling') {
        const leaderUnit = stage.querySelector('.ewip-duck-unit.is-leader');
        const s4 = stage.querySelector('.is-bowling-small-4');
        const s3 = stage.querySelector('.is-bowling-small-3');
        const s2 = stage.querySelector('.is-bowling-small-2');
        const s1 = stage.querySelector('.is-bowling-small-1');

        // 1. Si kecil mulai berlari kencang menyalip barisan
        timers.push(setTimeout(() => {
            if (tinyUnit) tinyUnit.classList.add('is-sprinting');
        }, 6350));

        // 2. Domino tabrakan: bebek besar terduduk duluan, diikuti bebek-bebek kecil di belakangnya
        const crashSchedule = [
            { el: leaderUnit, fallMs: 8050, riseMs: 12825 },
            { el: s4, fallMs: 8360, riseMs: 12960 },
            { el: s3, fallMs: 8645, riseMs: 13090 },
            { el: s2, fallMs: 8930, riseMs: 13225 },
            { el: s1, fallMs: 9215, riseMs: 13360 }
        ];
        crashSchedule.forEach(item => {
            if (!item.el) return;
            timers.push(setTimeout(() => item.el.classList.add('is-fallen'), item.fallMs));
            timers.push(setTimeout(() => item.el.classList.remove('is-fallen'), item.riseMs));
        });

        // 3. Si kecil sudah jauh di depan dan lanjut berjalan santai
        timers.push(setTimeout(() => {
            if (tinyUnit) tinyUnit.classList.remove('is-sprinting');
        }, 9700));
    }

    const track = stage.querySelector('.ewip-duck-parade-track');
    const cleanup = () => {
        timers.forEach(id => clearTimeout(id));
        if (stage && stage.parentNode) stage.remove();
    };
    if (track) track.addEventListener('animationend', cleanup, { once: true });
    timers.push(setTimeout(cleanup, maxDurationMs));
};
window.triggerDuckRain = window.triggerDuckParade;

const SH_ACTION_PINS = [
    '110603', '111111', '111222', '222111', '121212',
    '212121', '122122', '221221', '122221', '211112'
];
const SH_BATCH_REMARKS_PINS = ['010625', '111111', '050205'];

window.updatePaylaterActionButtonsVisibility = function() {
    const isLoggedIn = Boolean(activeUserPin);
    const loginBtn = document.getElementById('btn-py-login');
    if (loginBtn) loginBtn.classList.add('hidden'); // Global Login button lives in Navbar
    const syncBtn = document.getElementById('btn-py-sync-gsheet');
    if (syncBtn) syncBtn.classList.toggle('hidden', !isLoggedIn);
    const openGsheetBtn = document.getElementById('btn-py-open-gsheet');
    if (openGsheetBtn) openGsheetBtn.classList.toggle('hidden', !isLoggedIn);
};

window.closeAllShDropdowns = function() {
    document.querySelectorAll('.sh-menu-dropdown-panel').forEach(panel => {
        panel.classList.add('hidden');
    });
};

window.toggleShActionDropdown = function(menuId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    const target = document.getElementById(menuId);
    if (!target) return;
    const willOpen = target.classList.contains('hidden');
    window.closeAllShDropdowns();
    if (willOpen) {
        target.classList.remove('hidden');
        window.refreshLucideIcons(target);
    }
};

document.addEventListener('click', (e) => {
    if (!e.target.closest('.sh-menu-dropdown-wrap')) {
        window.closeAllShDropdowns();
    }
    const nwuWrap = e.target.closest('#nwu-part-search, #nwu-search-dropdown');
    if (!nwuWrap) {
        const dd = document.getElementById('nwu-search-dropdown');
        if (dd) dd.classList.add('hidden');
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        window.closeAllShDropdowns();
        const dd = document.getElementById('nwu-search-dropdown');
        if (dd) dd.classList.add('hidden');
    }
});

window.updateShActionButtonsVisibility = function() {
    const isLoggedIn = Boolean(activeUserPin);
    const isMclUser = activeUserPin === '050205';
    const canUseShActions = Boolean(activeUserPin && SH_ACTION_PINS.includes(activeUserPin));
    const canUseBatchRemarks = Boolean(activeUserPin && SH_BATCH_REMARKS_PINS.includes(activeUserPin));

    const loginBtn = document.getElementById('btn-sh-login');
    if (loginBtn) loginBtn.classList.add('hidden'); // Global Login button lives in Navbar

    ['btn-sh-no-wu-input', 'btn-sh-refresh-all', 'btn-sh-batch-confirm', 'btn-sh-batch-input', 'btn-sh-single-input'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !canUseShActions);
    });

    const wuMenuWrap = document.getElementById('btn-sh-wu-menu-wrap');
    if (wuMenuWrap) wuMenuWrap.classList.toggle('hidden', !canUseShActions);

    const chatRespBtn = document.getElementById('btn-sh-chat-response');
    if (chatRespBtn) chatRespBtn.classList.toggle('hidden', !isMclUser);
    const shSyncGsheetBtn = document.getElementById('btn-sh-sync-gsheet');
    if (shSyncGsheetBtn) shSyncGsheetBtn.classList.toggle('hidden', !isLoggedIn);

    // Spectator: direct Export Excel button only (no Export & Sync dropdown)
    const shDirectExportBtn = document.getElementById('btn-sh-export-direct');
    const shExportMenuWrap = document.getElementById('btn-sh-export-menu-wrap');
    if (shDirectExportBtn) shDirectExportBtn.classList.toggle('hidden', isLoggedIn);
    if (shExportMenuWrap) shExportMenuWrap.classList.toggle('hidden', !isLoggedIn);

    if (!isMclUser && typeof window.closeMclChatResponseModal === 'function') {
        window.closeMclChatResponseModal();
    }
    if (typeof window.updateMclChatResponseBadge === 'function') {
        window.updateMclChatResponseBadge();
    }

    const remarksBtn = document.getElementById('btn-sh-batch-remarks');
    if (remarksBtn) remarksBtn.classList.toggle('hidden', !canUseBatchRemarks);

    const manageMenuWrap = document.getElementById('btn-sh-manage-menu-wrap');
    if (manageMenuWrap) manageMenuWrap.classList.toggle('hidden', !(canUseShActions || canUseBatchRemarks));

    window.closeAllShDropdowns();
    window.refreshLucideIcons(document.getElementById('sh-action-toolbar'));

    if (typeof window.updatePaylaterActionButtonsVisibility === 'function') {
        window.updatePaylaterActionButtonsVisibility();
    }
};

window.applyRoleAccessUI = function() {
    const role = window.getAccessRole();
    const isSpectator = role === 'spectator';
    const canEdit = window.canEditSettings();
    const allowedTabs = window.getAllowedTabsForCurrentRole();

    document.body.classList.toggle('ewip-mode-spectator', isSpectator);
    document.body.dataset.accessRole = role;

    // 1. Toggle top navbar tabs strictly per role
    ['overview', 'report', 'control', 'sh', 'paylater', 'rocket', 'input', 'master'].forEach(id => {
        const btn = document.getElementById(`btn-tab-${id}`);
        if (btn) btn.classList.toggle('hidden', !allowedTabs.includes(id));
    });

    // 2. Theme switcher hidden in Spectator mode (no setting buttons)
    const themeBtn = document.getElementById('btn-theme-switcher');
    if (themeBtn) themeBtn.classList.toggle('hidden', isSpectator);
    if (isSpectator) {
        const pop = document.getElementById('theme-picker-popover');
        if (pop) pop.classList.add('hidden');
    }

    // 3. Navbar Spectator Dock vs Logged-In Account Dock
    const specNav = document.getElementById('navbar-spectator-controls');
    const userNav = document.getElementById('navbar-user-session');
    const userNameEl = document.getElementById('navbar-user-name');
    const userRoleEl = document.getElementById('navbar-user-role');
    const userAvatarEl = document.getElementById('navbar-user-avatar');
    if (specNav) specNav.classList.toggle('hidden', !isSpectator);
    if (userNav) userNav.classList.toggle('hidden', isSpectator);
    const fullName = activeUserPin ? (AUTH_PROFILES[activeUserPin] || 'User') : '';
    const roleLabelMap = {
        superadmin: 'Super Admin',
        staff: 'Tim Produksi',
        mcl: 'Tim MCL',
        ppc: 'Tim PPIC',
        spectator: 'Read-Only'
    };
    if (userNameEl) {
        userNameEl.textContent = fullName;
        userNameEl.title = fullName;
    }
    if (userRoleEl) {
        userRoleEl.textContent = roleLabelMap[role] || 'User';
    }
    if (userAvatarEl && fullName) {
        const parts = fullName.trim().split(/\s+/).filter(Boolean);
        const initials = parts.length >= 2
            ? (parts[0][0] + parts[1][0]).toUpperCase()
            : fullName.slice(0, 2).toUpperCase();
        userAvatarEl.textContent = initials || 'U';
    }
    if (typeof window.syncLoginGateThemeStyle === 'function') {
        window.syncLoginGateThemeStyle();
    }

    // 4. Global Threshold Control Bar (settings -> only Staff & SuperAdmin)
    const thresholdBar = document.getElementById('global-threshold-bar');
    if (thresholdBar) thresholdBar.classList.toggle('hidden', !canEdit);

    // 5. Database Bersih: hide Setting STWC Date button for Spectator / non-editors
    const stwcBtn = document.getElementById('btn-control-stwc');
    if (stwcBtn) stwcBtn.classList.toggle('hidden', !canEdit);
    const stwcAlert = document.getElementById('overview-stwc-alert');
    if (stwcAlert && !canEdit) stwcAlert.classList.add('hidden');

    // 6. Assy Rocket: hide "Tetapkan Assy Rocket" button & "Aksi" header for Spectator
    const canManageRocket = role === 'ppc' || role === 'staff' || role === 'superadmin';
    const rocketAddBtn = document.getElementById('btn-rocket-add');
    if (rocketAddBtn) rocketAddBtn.classList.toggle('hidden', !canManageRocket);
    const rocketThAksi = document.getElementById('rocket-th-aksi');
    if (rocketThAksi) rocketThAksi.classList.toggle('hidden', !canManageRocket);

    // 7. Quick Actions (+) Radial Menu:
    //    - Spectator: hidden completely (no input / refresh / settings FAB)
    //    - MCL & PPC: show only Export Current View & Refresh Database
    //    - Staff & Admin: show all items
    const qaRoot = document.getElementById('qa-radial-root');
    if (qaRoot) {
        qaRoot.classList.toggle('hidden', isSpectator);
        if (isSpectator && typeof window.toggleQuickActionsMenu === 'function') {
            window.toggleQuickActionsMenu(false);
        }
    }
    const qaCreateSh = document.getElementById('qa-item-create-sh');
    const qaExportReport = document.getElementById('qa-item-export-report');
    if (qaCreateSh) qaCreateSh.classList.toggle('hidden', !canEdit);
    if (qaExportReport) qaExportReport.classList.toggle('hidden', !canEdit);

    if (typeof window.syncMacosSpecialDockState === 'function') {
        window.syncMacosSpecialDockState();
    }
    if (typeof window.refreshLucideIcons === 'function') {
        window.refreshLucideIcons(document.querySelector('.ewip-navbar'));
    }
};

window.updateMasterMenuVisibility = function() {
    window.applyRoleAccessUI();
};

window.updateGreetings = function() {
    // Session user & Logout button are rendered cleanly in the top navbar (#navbar-user-session)
    ['greet-master', 'greet-input', 'greet-sh', 'greet-paylater', 'greet-rocket', 'greet-control'].forEach(id => {
        safeSetHTML(id, '');
    });

    window.applyRoleAccessUI();
    window.updateShActionButtonsVisibility();
    if (typeof window.updateAiWipAccessUI === 'function') {
        window.updateAiWipAccessUI();
    }
    const shView = document.getElementById('view-sh');
    if (shView && !shView.classList.contains('hidden') && typeof window.renderShMaterials === 'function') {
        window.renderShMaterials();
    }
    const rocketView = document.getElementById('view-rocket');
    if (rocketView && !rocketView.classList.contains('hidden') && typeof window.renderRocketTable === 'function') {
        window.renderRocketTable();
    }
    const shDetailModal = document.getElementById('sh-detail-modal');
    if (shDetailModal && !shDetailModal.classList.contains('hidden') && window.activeShDetailModalId !== null && window.activeShDetailModalId !== undefined && typeof window.openShDetailModal === 'function') {
        window.openShDetailModal(window.activeShDetailModalId, { preserveInput: true });
    }
};


const MCL_CONFIRM_OPTIONS = [
    '', 'Confirming', 'Increasing', 'Ready Stock PP', 'ETA',
    'Persamaan', 'Deviasi', 'Arriving', 'New Part', 'Lain-lain'
];

window.openBatchRemarksModal = function() {
    const openItems = globalShMaterials.filter(sh => sh.tanggalKedatangan === null);
    safeSetText('brm-open-count', `${openItems.length} Material OPEN`);
    const searchEl = document.getElementById('brm-search-input');
    if (searchEl) searchEl.value = '';

    if (openItems.length === 0) {
        safeSetHTML('brm-tbody', `<tr><td colspan="6" class="text-center p-8 text-gray-400 font-medium">Tidak ada material SH berstatus OPEN saat ini.</td></tr>`);
    } else {
        const html = openItems.map(sh => {
            const mclOpts = MCL_CONFIRM_OPTIONS.map(opt => {
                const sel = (sh.konfirmasiMcl || '') === opt ? 'selected' : '';
                return `<option value="${opt}" ${sel}>${opt || '- Set Status -'}</option>`;
            }).join('');
            const assyCount = sh.targetUids ? sh.targetUids.length : 0;

            return `
            <tr class="brm-row hover:bg-violet-50/50 transition" data-sh-id="${sh.id}">
                <td class="p-2 align-middle">
                    <div class="font-black text-gray-800 text-[11px]">${sh.partName || '-'}</div>
                    <div class="text-[9px] text-gray-500">ID: ${sh.itemId || '-'}</div>
                </td>
                <td class="p-2 text-center font-bold text-gray-600 text-[10px] align-middle">${sh.type || '-'}</td>
                <td class="p-2 text-right font-bold text-indigo-700 text-[10px] align-middle">${assyCount} Assy</td>
                <td class="p-2 align-middle">
                    <select class="brm-mcl w-full text-[10px] border border-gray-300 rounded px-2 py-1.5 bg-white font-bold text-gray-800 outline-none focus:border-violet-500">${mclOpts}</select>
                </td>
                <td class="p-2 align-middle">
                    <input type="date" class="brm-est w-full text-[10px] border border-gray-300 rounded px-2 py-1.5 bg-white font-bold text-gray-800 outline-none focus:border-violet-500" value="${sh.estimasiKedatangan || ''}">
                </td>
                <td class="p-2 align-middle">
                    <input type="text" class="brm-remark w-full text-[11px] border border-gray-300 rounded px-2.5 py-1.5 bg-white text-gray-800 outline-none focus:border-violet-500" placeholder="Paste / ketik remarks baru...">
                </td>
            </tr>`;
        }).join('');
        safeSetHTML('brm-tbody', html);
    }

    document.getElementById('sh-batch-remarks-modal').classList.remove('hidden');
    lucide.createIcons();
};

window.closeBatchRemarksModal = function() {
    const modal = document.getElementById('sh-batch-remarks-modal');
    if (modal) modal.classList.add('hidden');
};

window.filterBatchRemarksRows = function() {
    const q = (document.getElementById('brm-search-input')?.value || '').toLowerCase().trim();
    document.querySelectorAll('#brm-tbody .brm-row').forEach(row => {
        const txt = row.innerText.toLowerCase();
        row.style.display = (!q || txt.includes(q)) ? '' : 'none';
    });
};

window.saveBatchRemarks = async function() {
    const btn = document.getElementById('btn-save-batch-remarks');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Menyimpan...';
        lucide.createIcons();
    }

    setLoaderState('Menyimpan Batch Remarks...', 'Memperbarui Remarks, Konfirmasi MCL & Estimasi', 40, 'Proses Batch');
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.classList.remove('hidden');

    try {
        const senderName = activeUserPin ? (AUTH_PROFILES[activeUserPin] || 'PPIC') : 'PPIC';
        const now = new Date();
        const timeStr = now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + ' ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

        let updatedCount = 0;
        document.querySelectorAll('#brm-tbody .brm-row').forEach(row => {
            const rawShId = row.getAttribute('data-sh-id');
            const sh = globalShMaterials.find(x => String(x.id) === String(rawShId));
            if (!sh) return;

            const newMcl = row.querySelector('.brm-mcl')?.value || null;
            const newEst = row.querySelector('.brm-est')?.value || null;
            const newRemark = (row.querySelector('.brm-remark')?.value || '').trim();

            let rowChanged = false;
            if ((sh.konfirmasiMcl || null) !== newMcl) {
                sh.konfirmasiMcl = newMcl;
                rowChanged = true;
            }
            if ((sh.estimasiKedatangan || null) !== newEst) {
                sh.estimasiKedatangan = newEst;
                rowChanged = true;
            }
            if (newRemark) {
                if (!Array.isArray(sh.remarksLog)) sh.remarksLog = [];
                sh.remarksLog.push({ sender: senderName, senderPin: activeUserPin || null, message: newRemark, time: timeStr });
                rowChanged = true;
            }
            if (rowChanged) updatedCount++;
        });

        if (updatedCount === 0) {
            showToast('Tidak ada perubahan yang diisi.', 'info');
            return;
        }

        setLoaderState('Menyimpan Batch Remarks...', 'Menyinkronkan ke Cloud Database', 80, `${updatedCount} material`);
        await persistShMaterialsSafely(null, 'Remark SH diperbarui');
        setLoaderState('Menyimpan Batch Remarks...', 'Selesai', 100, 'Complete');

        renderShMaterials();
        if (document.getElementById('view-overview') && !document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard();
        if (document.getElementById('view-report') && !document.getElementById('view-report').classList.contains('hidden')) renderReportWIP();
        if (document.getElementById('view-control') && !document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding();

        closeBatchRemarksModal();
        showToast(`Berhasil memperbarui ${updatedCount} material SH (Batch Remarks).`, 'success');
    } catch (e) {
        console.error(e);
        showToast('Gagal menyimpan Batch Remarks: ' + e.message, 'error');
    } finally {
        if (overlay) overlay.classList.add('hidden');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
            lucide.createIcons();
        }
    }
};

let globalMasterData = []; 
let globalWipData = [];    
let globalShMaterials = [];
const SH_MATERIALS_CACHE_KEY = 'ewip_sh_materials_backup';
const deletedShIdsSession = new Set();

function isShItemClosed(sh) {
    return Boolean(sh && sh.tanggalKedatangan !== null && sh.tanggalKedatangan !== undefined && String(sh.tanggalKedatangan).trim() !== '');
}

function isShItemOpen(sh) {
    return Boolean(sh && !isShItemClosed(sh));
}

function normalizeShPartKey(val) {
    return String(val || '').trim().toUpperCase();
}

function getShItemPartKeys(sh) {
    if (!sh) return [];
    const seen = new Set();
    const out = [];
    [sh.partName, sh.itemId].forEach(raw => {
        const k = normalizeShPartKey(raw);
        if (k && !seen.has(k)) {
            seen.add(k);
            out.push(k);
        }
    });
    return out;
}

function getOpenShByKeyMap(options = {}) {
    const excludeId = options && options.excludeId !== undefined && options.excludeId !== null
        ? String(options.excludeId)
        : null;
    const map = new Map();
    (globalShMaterials || []).forEach(sh => {
        if (!isShItemOpen(sh)) return;
        if (excludeId !== null && String(sh.id) === excludeId) return;
        const keys = getShItemPartKeys(sh);
        keys.forEach(k => {
            if (!map.has(k)) map.set(k, []);
            const arr = map.get(k);
            if (!arr.includes(sh)) arr.push(sh);
        });
    });
    return map;
}

function findOpenShConflictsForKeys(keysOrVal, options = {}) {
    const rawList = Array.isArray(keysOrVal) ? keysOrVal : [keysOrVal];
    const queryKeys = rawList.map(normalizeShPartKey).filter(Boolean);
    if (queryKeys.length === 0) return [];
    const openMap = options.openMap || getOpenShByKeyMap(options);
    const seen = new Set();
    const matches = [];
    queryKeys.forEach(k => {
        const list = openMap.get(k);
        if (!list) return;
        list.forEach(sh => {
            if (!seen.has(sh)) {
                seen.add(sh);
                matches.push(sh);
            }
        });
    });
    return matches;
}

function getDuplicateOpenShReport() {
    const openItems = (globalShMaterials || []).filter(isShItemOpen);
    const keyBuckets = new Map();
    openItems.forEach(sh => {
        const keys = getShItemPartKeys(sh);
        if (keys.length === 0) return;
        keys.forEach(k => {
            if (!keyBuckets.has(k)) keyBuckets.set(k, new Set());
            keyBuckets.get(k).add(sh);
        });
    });

    const dupGroupsMap = new Map();
    keyBuckets.forEach((itemSet, key) => {
        if (itemSet.size <= 1) return;
        const items = Array.from(itemSet);
        const canonKey = normalizeShPartKey(items[0].partName || items[0].itemId) || key;
        if (!dupGroupsMap.has(canonKey)) {
            dupGroupsMap.set(canonKey, {
                key: canonKey,
                displayName: String(items[0].partName || items[0].itemId || canonKey).trim(),
                items: [...items],
                count: items.length
            });
        } else {
            const existing = dupGroupsMap.get(canonKey);
            const seen = new Set(existing.items);
            items.forEach(it => {
                if (!seen.has(it)) {
                    seen.add(it);
                    existing.items.push(it);
                }
            });
            existing.count = existing.items.length;
        }
    });

    const dupItemsSet = new Set();
    const itemToDupInfo = new Map();
    dupGroupsMap.forEach(group => {
        group.items.forEach(sh => {
            dupItemsSet.add(sh);
            const prev = itemToDupInfo.get(sh);
            if (!prev || group.count > prev.count) {
                itemToDupInfo.set(sh, {
                    key: group.key,
                    displayName: group.displayName,
                    count: group.count
                });
            }
        });
    });

    const groups = Array.from(dupGroupsMap.values()).sort((a, b) => b.count - a.count || a.displayName.localeCompare(b.displayName));
    return {
        groups,
        dupItemsSet,
        itemToDupInfo,
        duplicatePartCount: groups.length,
        duplicateRowCount: dupItemsSet.size
    };
}

function loadCachedShMaterials() {
    try {
        const raw = localStorage.getItem(SH_MATERIALS_CACHE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
        if (parsed && Array.isArray(parsed.items)) return parsed.items;
        return [];
    } catch (e) {
        return [];
    }
}

function saveCachedShMaterials(list) {
    try {
        if (!Array.isArray(list)) return;
        localStorage.setItem(SH_MATERIALS_CACHE_KEY, JSON.stringify({
            updatedAt: Date.now(),
            items: list
        }));
    } catch (e) {}
}

function mergeShMaterialArrays(cloudList, localList, options = {}) {
    const deletedSet = options.deletedIds || deletedShIdsSession;
    const preferCloudManual = !!options.preferCloudManual;
    const mergedMap = new Map();

    if (Array.isArray(cloudList)) {
        cloudList.forEach(item => {
            if (!item || item.id === undefined || item.id === null) return;
            const idKey = String(item.id);
            if (deletedSet.has(idKey)) return;
            mergedMap.set(idKey, { ...item });
        });
    }

    if (Array.isArray(localList)) {
        localList.forEach(localItem => {
            if (!localItem || localItem.id === undefined || localItem.id === null) return;
            const idKey = String(localItem.id);
            if (deletedSet.has(idKey)) return;
            const existingCloud = mergedMap.get(idKey);
            if (!existingCloud) {
                mergedMap.set(idKey, { ...localItem });
            } else if (preferCloudManual) {
                const combined = { ...localItem };
                combined.tanggalKedatangan = existingCloud.tanggalKedatangan !== undefined ? existingCloud.tanggalKedatangan : (localItem.tanggalKedatangan || null);
                combined.estimasiKedatangan = existingCloud.estimasiKedatangan !== undefined ? existingCloud.estimasiKedatangan : (localItem.estimasiKedatangan || null);
                combined.konfirmasiMcl = existingCloud.konfirmasiMcl !== undefined ? existingCloud.konfirmasiMcl : (localItem.konfirmasiMcl || null);
                combined.picClosed = existingCloud.picClosed !== undefined ? existingCloud.picClosed : (localItem.picClosed || null);
                combined.remarks = existingCloud.remarks !== undefined ? existingCloud.remarks : (localItem.remarks || null);
                combined.remarksLog = (Array.isArray(existingCloud.remarksLog) && existingCloud.remarksLog.length >= (Array.isArray(localItem.remarksLog) ? localItem.remarksLog.length : 0))
                    ? existingCloud.remarksLog
                    : (localItem.remarksLog || []);
                mergedMap.set(idKey, combined);
            } else {
                const combined = { ...existingCloud, ...localItem };
                if ((!Array.isArray(localItem.remarksLog) || localItem.remarksLog.length === 0) && Array.isArray(existingCloud.remarksLog) && existingCloud.remarksLog.length > 0) {
                    combined.remarksLog = existingCloud.remarksLog;
                }
                mergedMap.set(idKey, combined);
            }
        });
    }

    return Array.from(mergedMap.values());
}

const SH_GSHEET_MACRO_URL = 'https://script.google.com/macros/s/AKfycbxIGnAaZiPLBQSXF_Q8I7uZE4iMBj54fJ_Yk8UY1QARRaRuaLfCQyyTrDGrSpZjOn6T/exec';
let _shGsheetSyncTimer = null;
let _shGsheetSyncInFlight = false;
let _shGsheetSyncPending = false;
let _shGsheetLastLabel = 'AutoSync SH Material';

function buildShGsheetSyncPayload(changeLabel = 'AutoSync SH Material') {
    const shList = Array.isArray(globalShMaterials) ? [...globalShMaterials] : [];
    shList.sort((a, b) => {
        const aOpen = !a.tanggalKedatangan;
        const bOpen = !b.tanggalKedatangan;
        if (aOpen && !bOpen) return -1;
        if (!aOpen && bOpen) return 1;
        return Number(b.id || 0) - Number(a.id || 0);
    });

    const listHeaders = [
        'PART NAME',
        'ITEM ID',
        'KATEGORI',
        'TGL INPUT',
        'ESTIMASI KEDATANGAN',
        'KONFIRMASI MCL',
        'STATUS',
        'ASSY TERDAMPAK (DB)',
        'NEED MATERIAL (TOTAL)',
        'CCT TERTAHAN',
        'LOG INTERAKSI / REMARKS',
        'PIC INPUT',
        'PIC CLOSED'
    ];

    const listRows = shList.map(sh => [
        sh.partName || '-',
        sh.itemId || '-',
        sh.type || '-',
        sh.tanggalSH || '-',
        sh.estimasiKedatangan ? String(sh.estimasiKedatangan).split('-').reverse().join('-') : 'Belum Konfirmasi',
        sh.konfirmasiMcl || '-',
        sh.tanggalKedatangan ? `ARRIVED (${sh.tanggalKedatangan})` : 'OPEN',
        Array.isArray(sh.targetUids) ? sh.targetUids.length : 0,
        Number(sh.totalNeedMaterial || 0),
        Number(sh.totalCct || 0),
        (Array.isArray(sh.remarksLog) && sh.remarksLog.length > 0)
            ? sh.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ')
            : (sh.remarks || '-'),
        sh.inputter || 'Sistem',
        sh.picClosed || '-'
    ]);

    const masterMap = new Map();
    if (Array.isArray(globalMasterData)) {
        globalMasterData.forEach(m => {
            if (m && m._uid !== undefined && m._uid !== null) {
                masterMap.set(m._uid, m);
            }
        });
    }

    const detailHeaders = [
        'MATERIAL / PART NAME',
        'KATEGORI SH',
        'STATUS SH',
        'TGL INPUT SH',
        'TGL KEDATANGAN',
        'KONFIRMASI MCL',
        'LOG INTERAKSI / REMARKS',
        'PIC INPUT',
        'PIC CLOSED',
        'PERIODE',
        'ASSY NO',
        'WP',
        'STWC',
        'STATUS MASTER',
        'USAGE QTY / PCS',
        'QTY DB',
        'NEED MATERIAL',
        'JML CCT / PCS',
        'QTY CCT TOTAL'
    ];

    const flatItems = [];
    shList.forEach(sh => {
        if (!Array.isArray(sh.targetUids) || sh.targetUids.length === 0) return;
        const statusSh = sh.tanggalKedatangan ? 'ARRIVED' : 'OPEN';
        const remarksText = (Array.isArray(sh.remarksLog) && sh.remarksLog.length > 0)
            ? sh.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ')
            : (sh.remarks || '-');

        sh.targetUids.forEach(uid => {
            const m = masterMap.get(uid);
            if (!m) return;
            const cleanA = superCleanAssy(m.ASSY);
            const usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
            const qty = parseFloat(m.QTY || 0);
            const needMat = qty * usage;
            const jmlCct = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
            const qtyCct = qty * jmlCct;
            const statusMaster = m._status === 'CLOSED' ? 'CLOSED PP' : (m._status || 'CND 1');

            const rawWp = (m.WP !== undefined && m.WP !== null && String(m.WP).trim() !== '') ? String(m.WP).trim() : '-';
            const wpForSheet = rawWp === '-' ? '-' : (rawWp.startsWith("'") ? rawWp : "'" + rawWp);

            flatItems.push({
                statusSh,
                partName: sh.partName || sh.itemId || '-',
                stwc: m.STWC || '-',
                row: [
                    sh.partName || sh.itemId || '-',
                    sh.type || '-',
                    statusSh,
                    sh.tanggalSH || '-',
                    sh.tanggalKedatangan || '-',
                    sh.konfirmasiMcl || '-',
                    remarksText,
                    sh.inputter || 'Sistem',
                    sh.picClosed || '-',
                    m.PERIODE || '-',
                    m.ASSY || '-',
                    wpForSheet,
                    m.STWC || '-',
                    statusMaster,
                    usage,
                    qty,
                    needMat,
                    jmlCct,
                    qtyCct
                ]
            });
        });
    });

    flatItems.sort((a, b) => {
        if (a.statusSh !== b.statusSh) return b.statusSh.localeCompare(a.statusSh);
        if (a.partName !== b.partName) return a.partName.localeCompare(b.partName);
        return parseIndoDate(a.stwc) - parseIndoDate(b.stwc);
    });

    const now = new Date();
    const syncedAt = now.toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    return {
        action: 'sync_sh_material',
        syncedAt,
        syncedBy: (typeof getActiveActorName === 'function' ? getActiveActorName() : null) || 'Sistem',
        changeLabel: changeLabel || 'AutoSync SH Material',
        sheets: {
            listMaterial: {
                name: 'LIST_MATERIAL_SH',
                headers: listHeaders,
                rows: listRows
            },
            detailAssy: {
                name: 'DETAIL_ASSY_TERDAMPAK',
                headers: detailHeaders,
                rows: flatItems.map(item => item.row),
                textColIndices: [11] // Kolom L: WP (Plain Text)
            }
        }
    };
}

async function runShGsheetAutoSyncNow(changeLabel = 'AutoSync SH Material', options = {}) {
    if (!SH_GSHEET_MACRO_URL) return { ok: false, error: 'URL Macro GSheet belum diatur' };
    const showFeedback = Boolean(options && options.showFeedback);

    if (_shGsheetSyncInFlight) {
        _shGsheetSyncPending = true;
        _shGsheetLastLabel = changeLabel || _shGsheetLastLabel;
        if (showFeedback) {
            showToast('Sinkronisasi SH ke GSheet sedang berjalan, antrean pembaruan dijadwalkan...', 'info');
        }
        return { ok: true, queued: true };
    }

    _shGsheetSyncInFlight = true;
    const labelToSend = changeLabel || _shGsheetLastLabel || 'AutoSync SH Material';
    const payload = buildShGsheetSyncPayload(labelToSend);
    const bodyStr = JSON.stringify(payload);
    const listCount = payload.sheets.listMaterial.rows.length;
    const detailCount = payload.sheets.detailAssy.rows.length;

    try {
        let gasResult = null;
        try {
            const resp = await fetch(SH_GSHEET_MACRO_URL, {
                method: 'POST',
                redirect: 'follow',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: bodyStr
            });
            const respText = await resp.text();
            if (!resp.ok) {
                throw new Error(`HTTP ${resp.status}`);
            }
            try {
                gasResult = JSON.parse(respText);
            } catch (parseErr) {
                gasResult = { ok: true, raw: respText };
            }
            if (gasResult && gasResult.ok === false) {
                const scriptErr = gasResult.error || 'Apps Script mengembalikan gagal';
                console.error('AutoSync SH GSheet ditolak Apps Script:', scriptErr);
                if (showFeedback) {
                    showToast(`Gagal Sync GSheet: ${scriptErr}`, 'error');
                }
                return { ok: false, error: scriptErr };
            }
        } catch (fetchErr) {
            // Fallback hanya jika browser memblokir CORS redirect
            await fetch(SH_GSHEET_MACRO_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: bodyStr
            });
            gasResult = { ok: true, opaque: true, listRows: listCount, detailRows: detailCount };
        }

        if (showFeedback) {
            const syncedList = (gasResult && typeof gasResult.listRows === 'number') ? gasResult.listRows : listCount;
            const syncedDetail = (gasResult && typeof gasResult.detailRows === 'number') ? gasResult.detailRows : detailCount;
            showToast(`Berhasil Sync GSheet (${syncedList} Material SH & ${syncedDetail} Detail Assy)!`, 'success');
        }
        return { ok: true, result: gasResult };
    } catch (err) {
        console.warn('AutoSync SH ke Google Sheets gagal:', err);
        if (showFeedback) {
            showToast(`Gagal Sync GSheet: ${err.message || 'Cek koneksi internet'}`, 'error');
        }
        return { ok: false, error: err.message || String(err) };
    } finally {
        _shGsheetSyncInFlight = false;
        if (_shGsheetSyncPending) {
            _shGsheetSyncPending = false;
            const nextLabel = _shGsheetLastLabel;
            setTimeout(() => runShGsheetAutoSyncNow(nextLabel), 400);
        }
    }
}

window.triggerManualShGsheetSync = async function() {
    if (!activeUserPin) {
        requireAccess(Object.keys(AUTH_PROFILES), () => window.triggerManualShGsheetSync());
        return;
    }
    const btn = document.getElementById('btn-sh-sync-gsheet');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Syncing...';
        window.refreshLucideIcons(btn);
    }
    try {
        await runShGsheetAutoSyncNow('Sync Manual SH Material', { showFeedback: true });
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
            window.refreshLucideIcons(btn);
        }
    }
};

window.scheduleShGsheetAutoSync = function(changeLabel = 'AutoSync SH Material', delayMs = 800) {
    if (!SH_GSHEET_MACRO_URL) return;
    _shGsheetLastLabel = changeLabel || _shGsheetLastLabel;
    if (_shGsheetSyncTimer) clearTimeout(_shGsheetSyncTimer);
    _shGsheetSyncTimer = setTimeout(() => {
        _shGsheetSyncTimer = null;
        runShGsheetAutoSyncNow(_shGsheetLastLabel);
    }, Math.max(0, Number(delayMs) || 0));
};
window.syncShToGsheetNow = runShGsheetAutoSyncNow;

async function persistShMaterialsSafely(progressCb = null, changeLabel = 'Data SH diperbarui', options = {}) {
    const localSnapshot = Array.isArray(globalShMaterials) ? [...globalShMaterials] : [];
    saveCachedShMaterials(localSnapshot);

    if (!isFirebaseActive) {
        if (!options.skipGsheetSync) {
            window.scheduleShGsheetAutoSync(changeLabel);
        }
        return localSnapshot;
    }

    let cloudSh = null;
    try {
        cloudSh = await withTimeout(loadDB('sh_materials'), 10000, 'Timeout memuat data SH terbaru');
    } catch (e) {
        cloudSh = null;
    }

    let baseList = Array.isArray(cloudSh) ? cloudSh : loadCachedShMaterials();
    const mergedList = mergeShMaterialArrays(baseList, localSnapshot, {
        deletedIds: deletedShIdsSession,
        preferCloudManual: !!options.preferCloudManual
    });

    globalShMaterials = mergedList;
    saveCachedShMaterials(globalShMaterials);
    await withTimeout(
        saveDB('sh_materials', globalShMaterials, progressCb, changeLabel),
        25000,
        'Timeout saat menyimpan data SH ke Cloud'
    );
    if (!options.skipGsheetSync) {
        window.scheduleShGsheetAutoSync(changeLabel);
    }
    return globalShMaterials;
}
let globalSTWCSettings = {};
let dailyHistory = [];
let controlFilters = {};

let globalUniquePeriodeWPP = []; 
let globalLastUniquePeriodeWPP = [];
let globalCutoffPWKey = null; 
let globalDelayPWKey = null;

function loadCachedLastPeriodeWpp() {
    try {
        const raw = localStorage.getItem('ewip_last_wip_periode_wpp');
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch (e) {
        return [];
    }
}

function saveCachedLastPeriodeWpp(list) {
    try {
        const clean = Array.isArray(list) ? list.filter(Boolean) : [];
        localStorage.setItem('ewip_last_wip_periode_wpp', JSON.stringify(clean));
    } catch (e) {}
}

function extractUniquePeriodeWppFromRows(rows) {
    let uniqueSet = new Set();
    (rows || []).forEach(r => {
        let periode = String(r['PERIODE'] || '').trim();
        let wppVal = getWPP(r['WP']);
        if (periode && periode !== '-' && wppVal && wppVal !== '-') {
            uniqueSet.add(periode + '_' + wppVal);
        }
    });
    return Array.from(uniqueSet).sort((a, b) => {
        let [perA, wpA] = a.split('_');
        let [perB, wpB] = b.split('_');
        if (perA !== perB) return perA.localeCompare(perB);
        return parseInt(wpA) - parseInt(wpB);
    });
}

function getAvailableShPeriodeWPP() {
    if (globalUniquePeriodeWPP && globalUniquePeriodeWPP.length > 0) {
        return globalUniquePeriodeWPP;
    }
    if (globalLastUniquePeriodeWPP && globalLastUniquePeriodeWPP.length > 0) {
        return globalLastUniquePeriodeWPP;
    }
    if (globalMasterData && globalMasterData.length > 0) {
        let openRows = globalMasterData.filter(m => m._status !== 'CLOSED');
        let fromMaster = extractUniquePeriodeWppFromRows(openRows.length > 0 ? openRows : globalMasterData);
        if (fromMaster.length > 0) return fromMaster;
    }
    return [];
}

	let globalChatData = [];
let lastReadChatCount = 0;
let globalAssyRocket = [];
	let globalAssyPaylater = [];

let globalPrevWipSnapshot = [];
let globalClosedTodayRecords = { date: '', cycleDate: '', items: [] };

function isCnd1OrOpenStatus(status) {
    const s = String(status || '').trim().toUpperCase();
    return s === '' || s === 'CND 1' || s === 'OPEN';
}

function normalizeMasterStatus(status) {
    return isCnd1OrOpenStatus(status) ? 'CND 1' : String(status || '').trim().toUpperCase();
}

function toCompactClosedRecord(row, fallbackDate) {
    const cleanUid = (row && row._cleanUid) ? row._cleanUid : getCleanWipUid(row);
    const qtyVal = parseFloat((row && row.QTY) || 0) || 0;
    const cctVal = parseFloat((row && (row.CCT || row['QTY CCT'])) || 0) || 0;
    const ppCctVal = parseFloat((row && (row['PP CCT'] || row['TOTAL CCT'])) || 0) || 0;
    return {
        _uid: (row && row._uid) || cleanUid,
        _cleanUid: cleanUid,
        ASSY: (row && row.ASSY) || '-',
        PERIODE: String((row && row.PERIODE) || '-').trim().toUpperCase(),
        WP: (row && row.WP) || '-',
        QTY: qtyVal,
        CCT: cctVal,
        'PP CCT': ppCctVal,
        'TOTAL CCT': ppCctVal,
        STWC: (row && row.STWC) || '',
        _closedDate: (row && row._closedDate) || fallbackDate || getTodayDateStr(),
        _manualClosed: Boolean(row && row._manualClosed)
    };
}

function getLatestClosedDateFromMaster(masterList) {
    let latestDate = '';
    let latestTime = 0;
    (masterList || []).forEach(m => {
        if (m && m._status === 'CLOSED' && m._closedDate) {
            const t = parseIndoDate(String(m._closedDate));
            if (t > latestTime) {
                latestTime = t;
                latestDate = String(m._closedDate);
            } else if (!latestTime && String(m._closedDate) > latestDate) {
                latestDate = String(m._closedDate);
            }
        }
    });
    return latestDate;
}

function getCleanWipUid(row) {
    if (!row) return '';
    const assyClean = typeof superCleanAssy === 'function' ? superCleanAssy(row.ASSY || '') : String(row.ASSY || '').trim().toUpperCase();
    const wpClean = typeof superCleanAssy === 'function' ? superCleanAssy(row.WP || '') : String(row.WP || '').trim().toUpperCase();
    const per = String(row.PERIODE || '').trim().toUpperCase();
    return `${assyClean}_${per}_${wpClean}`;
}

function buildCompactWipSnapshot(rows) {
    const map = new Map();
    (rows || []).forEach(r => {
        const cleanUid = getCleanWipUid(r);
        if (!cleanUid || cleanUid === '__') return;
        map.set(cleanUid, {
            _uid: r._uid || cleanUid,
            _cleanUid: cleanUid,
            ASSY: r.ASSY || '',
            PERIODE: String(r.PERIODE || '').trim().toUpperCase(),
            WP: r.WP || '',
            QTY: parseFloat(r.QTY || 0) || 0,
            CCT: parseFloat(r.CCT || r['QTY CCT'] || 0) || 0,
            'PP CCT': parseFloat(r['PP CCT'] || r['TOTAL CCT'] || 0) || 0,
            'TOTAL CCT': parseFloat(r['PP CCT'] || r['TOTAL CCT'] || 0) || 0,
            STWC: r.STWC || ''
        });
    });
    return Array.from(map.values());
}

function normalizeClosedTodayRecords(val) {
    if (val && typeof val === 'object' && Array.isArray(val.items)) {
        return {
            date: String(val.date || ''),
            cycleDate: String(val.cycleDate || ''),
            items: val.items
        };
    }
    return { date: '', cycleDate: '', items: [] };
}

function loadCachedClosedTodayRecords() {
    try {
        const raw = localStorage.getItem('ewip_closed_today_records');
        return raw ? normalizeClosedTodayRecords(JSON.parse(raw)) : { date: '', cycleDate: '', items: [] };
    } catch (e) {
        return { date: '', cycleDate: '', items: [] };
    }
}

function saveCachedClosedTodayRecords(rec) {
    try {
        localStorage.setItem('ewip_closed_today_records', JSON.stringify(normalizeClosedTodayRecords(rec)));
    } catch (e) {}
}

let uploadedMasterFiles = [];
let uploadedWipFiles = [];
let masterHeadersSet = new Set();

let activePeriodeTab = 'ALL';
let activeOverviewCat = 'ALL';
let activeOverdueWP = 'ALL'; 
let activeClosedWP = 'ALL'; 

let masterHeaders = []; 
let charts = {}; 

const CATEGORIES = ['ADD', 'CAT', 'REG', 'SMC', 'SMV'];
const dateKeywords = ['STWC', 'TANGGAL', 'DATE', 'HOUSING', 'ASSEMBLING', 'VISUAL', 'CHECKER', 'FINISHING', 'PREDEL', 'RFG'];

function getAvgQtyOutlierEliminated(qtyArray) {
    let valid = qtyArray.map(v => parseFloat(v)).filter(v => !isNaN(v) && v > 0);
    if(valid.length === 0) return 0;
    if(valid.length < 3) return Math.round(valid.reduce((a,b)=>a+b,0)/valid.length);
    let mean = valid.reduce((a,b)=>a+b,0)/valid.length;
    let variance = valid.reduce((a,b)=>a + Math.pow(b-mean, 2), 0) / valid.length;
    let stdDev = Math.sqrt(variance);
    let filtered = valid.filter(v => v >= mean - stdDev && v <= mean + stdDev);
    if(filtered.length === 0) return Math.round(mean);
    return Math.round(filtered.reduce((a,b)=>a+b,0)/filtered.length);
}

window.clearColumnFilter = function(colName) {
    delete controlFilters[colName]; setupControlHeaders(); 
};
window.clearAllFilters = function() {
    controlFilters = {}; activePeriodeTab = 'ALL'; setupControlHeaders();
};
window.filterThisItemOnly = function(colIdx, val, colName) {
    document.querySelectorAll(`.filter-checkbox[data-col-idx="${colIdx}"]`).forEach(cb => cb.checked = false);
    let targetCb = document.querySelector(`.filter-checkbox[data-col-idx="${colIdx}"][value="${val.replace(/"/g, '&quot;')}"]`);
    if(targetCb) targetCb.checked = true;
    updateCheckboxFilters(colIdx);
};

// =========================================================
// INDONESIAN BATIK CANVAS PATTERN & CHART ART ENGINE
// =========================================================
const _batikPatternCache = {};
function createBatikPattern(motif, baseColor, strokeColor, accentColor) {
    const key = `${motif}_${baseColor}_${strokeColor}_${accentColor}`;
    if (_batikPatternCache[key]) return _batikPatternCache[key];

    const size = 28;
    const dpr = 2;
    const pCanvas = document.createElement('canvas');
    pCanvas.width = size * dpr;
    pCanvas.height = size * dpr;
    const pctx = pCanvas.getContext('2d');
    pctx.scale(dpr, dpr);

    // Base sogan/jewel fill
    pctx.fillStyle = baseColor;
    pctx.fillRect(0, 0, size, size);

    pctx.strokeStyle = strokeColor;
    pctx.fillStyle = strokeColor;
    pctx.lineWidth = 1.05;

    if (motif === 'kawung') {
        // Batik Kawung: Four interlocking golden palm-fruit ellipses + cecek
        const cx = size / 2, cy = size / 2;
        const drawKawungPetal = (x, y, ang) => {
            pctx.save();
            pctx.translate(x, y);
            pctx.rotate(ang);
            pctx.beginPath();
            pctx.ellipse(0, 0, 7.2, 3.6, 0, 0, Math.PI * 2);
            pctx.stroke();
            pctx.fillStyle = accentColor;
            pctx.beginPath();
            pctx.arc(0, 0, 1.05, 0, Math.PI * 2);
            pctx.fill();
            pctx.restore();
        };
        drawKawungPetal(cx / 2, cy / 2, Math.PI / 4);
        drawKawungPetal(cx + cx / 2, cy / 2, -Math.PI / 4);
        drawKawungPetal(cx / 2, cy + cy / 2, -Math.PI / 4);
        drawKawungPetal(cx + cx / 2, cy + cy / 2, Math.PI / 4);
        pctx.fillStyle = strokeColor;
        pctx.beginPath();
        pctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
        pctx.fill();
    } else if (motif === 'parang') {
        // Batik Parang: Diagonal wave blades + mlinjon diamond seeds
        pctx.lineWidth = 1.3;
        for (let offset = -size; offset <= size * 2; offset += 14) {
            pctx.beginPath();
            pctx.moveTo(offset, size);
            pctx.bezierCurveTo(offset + 5, size * 0.65, offset + 9, size * 0.35, offset + 14, 0);
            pctx.stroke();
            // Mlinjon diamond between waves
            pctx.fillStyle = accentColor;
            pctx.beginPath();
            pctx.moveTo(offset + 7, size * 0.5 - 2.4);
            pctx.lineTo(offset + 9.4, size * 0.5);
            pctx.lineTo(offset + 7, size * 0.5 + 2.4);
            pctx.lineTo(offset + 4.6, size * 0.5);
            pctx.closePath();
            pctx.fill();
        }
    } else if (motif === 'nitik') {
        // Batik Nitik: Woven gold stippled cross-dots & diamond frame
        pctx.lineWidth = 0.9;
        pctx.beginPath();
        pctx.moveTo(size / 2, 2); pctx.lineTo(size - 2, size / 2);
        pctx.lineTo(size / 2, size - 2); pctx.lineTo(2, size / 2);
        pctx.closePath();
        pctx.stroke();
        const pts = [[size/2, size/2], [size/2-4, size/2], [size/2+4, size/2], [size/2, size/2-4], [size/2, size/2+4], [2,2], [size-2,2], [2,size-2], [size-2,size-2]];
        pctx.fillStyle = accentColor;
        pts.forEach(([px, py]) => {
            pctx.beginPath();
            pctx.arc(px, py, 1.25, 0, Math.PI * 2);
            pctx.fill();
        });
    } else if (motif === 'ceplok') {
        // Batik Ceplok: 8-petal star lotus rosette
        const cx = size / 2, cy = size / 2;
        pctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            pctx.save();
            pctx.translate(cx, cy);
            pctx.rotate((i * Math.PI) / 4);
            pctx.beginPath();
            pctx.ellipse(0, 0, 9.5, 2.6, 0, 0, Math.PI * 2);
            pctx.stroke();
            pctx.restore();
        }
        pctx.fillStyle = accentColor;
        pctx.beginPath();
        pctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
        pctx.fill();
    }

    const dummyCtx = document.createElement('canvas').getContext('2d');
    const pattern = dummyCtx.createPattern(pCanvas, 'repeat');
    if (pattern && typeof pattern.setTransform === 'function') {
        const mat = new DOMMatrix();
        mat.scaleSelf(1 / dpr, 1 / dpr);
        pattern.setTransform(mat);
    }
    _batikPatternCache[key] = pattern || baseColor;
    return _batikPatternCache[key];
}

const _beigeJournalPatternCache = {};
function createBeigeJournalBarPattern(variant, baseHex, inkHex) {
    const key = `beige_${variant}_${baseHex}_${inkHex}`;
    if (_beigeJournalPatternCache[key]) return _beigeJournalPatternCache[key];

    const size = 16;
    const dpr = 2;
    const c = document.createElement('canvas');
    c.width = size * dpr;
    c.height = size * dpr;
    const pctx = c.getContext('2d');
    pctx.scale(dpr, dpr);

    // Warm paper-gouache wash base
    pctx.fillStyle = baseHex;
    pctx.fillRect(0, 0, size, size);

    // Soft highlight wash band for tactile gouache brush feel
    const wash = pctx.createLinearGradient(0, 0, size, size);
    wash.addColorStop(0, 'rgba(253, 249, 242, 0.16)');
    wash.addColorStop(0.5, 'rgba(253, 249, 242, 0.02)');
    wash.addColorStop(1, 'rgba(56, 40, 29, 0.08)');
    pctx.fillStyle = wash;
    pctx.fillRect(0, 0, size, size);

    pctx.strokeStyle = inkHex;
    pctx.fillStyle = inkHex;

    if (variant === 'sched') {
        // Fine botanical stipple dots
        pctx.globalAlpha = 0.22;
        [[4, 4], [12, 12]].forEach(([dx, dy]) => {
            pctx.beginPath();
            pctx.arc(dx, dy, 1.05, 0, Math.PI * 2);
            pctx.fill();
        });
    } else if (variant === 'shOnsched') {
        // Soft sunlit diagonal dash strokes
        pctx.globalAlpha = 0.24;
        pctx.lineWidth = 1.1;
        pctx.beginPath();
        pctx.moveTo(2, 6); pctx.lineTo(6, 2);
        pctx.moveTo(10, 14); pctx.lineTo(14, 10);
        pctx.stroke();
    } else if (variant === 'delay') {
        // Classic journal pen diagonal hatching (also aids color-blind distinction)
        pctx.globalAlpha = 0.22;
        pctx.lineWidth = 1.05;
        pctx.beginPath();
        pctx.moveTo(-2, size); pctx.lineTo(size, -2);
        pctx.moveTo(6, size + 2); pctx.lineTo(size + 2, 6);
        pctx.stroke();
    } else if (variant === 'shDelay') {
        // Delicate cross-dot ink texture
        pctx.globalAlpha = 0.24;
        pctx.lineWidth = 1;
        pctx.beginPath();
        pctx.moveTo(4, 2.5); pctx.lineTo(4, 5.5);
        pctx.moveTo(2.5, 4); pctx.lineTo(5.5, 4);
        pctx.moveTo(12, 10.5); pctx.lineTo(12, 13.5);
        pctx.moveTo(10.5, 12); pctx.lineTo(13.5, 12);
        pctx.stroke();
    }

    const dummyCtx = document.createElement('canvas').getContext('2d');
    const pat = dummyCtx.createPattern(c, 'repeat');
    if (pat && typeof pat.setTransform === 'function' && typeof DOMMatrix === 'function') {
        const mat = new DOMMatrix();
        mat.scaleSelf(1 / dpr, 1 / dpr);
        pat.setTransform(mat);
    }
    _beigeJournalPatternCache[key] = pat || baseHex;
    return _beigeJournalPatternCache[key];
}

function getActiveChartTheme() {
    return (window.getThemeConfig ? window.getThemeConfig() : null)?.chart || {
        plotBgTop: 'rgba(32, 19, 11, 0.55)',
        plotBgBottom: 'rgba(18, 10, 5, 0.72)',
        plotWatermark: 'rgba(212, 168, 67, 0.065)',
        plotCorners: 'rgba(244, 212, 124, 0.42)',
        gridColor: 'rgba(212, 168, 67, 0.14)',
        borderColor: 'rgba(212, 168, 67, 0.32)',
        tickColor: '#d6be93',
        tooltipBg: 'rgba(23, 13, 7, 0.96)',
        tooltipBorder: '#d4a843',
        tooltipTitle: '#f4d47c',
        tooltipBody: '#f7ebd4',
        delayZoneBg: 'rgba(145, 28, 28, 0.24)',
        delayZoneHatch: 'rgba(229, 169, 68, 0.14)',
        delayDivider: '#e8be59',
        delayLabel: '#fda4af',
        donutCenterBg: '#190e07',
        donutRingOuter: 'rgba(244, 212, 124, 0.65)',
        donutRingInner: 'rgba(212, 168, 67, 0.35)',
        donutRays: 'rgba(244, 212, 124, 0.45)',
        donutPctColor: '#f4d47c',
        donutSubColor: '#cbb184'
    };
}

const _chartWatermarkTileCache = new Map();
const _WATERMARK_SPEC = {
    'uzumaki': [68, 56, 20, 20],
    'celestial': [76, 64, 22, 22],
    'doodle': [72, 58, 14, 20],
    'stars': [66, 54, 18, 18],
    'arabesque': [72, 64, 22, 22],
    'snowflakes': [72, 62, 22, 22],
    'petals': [74, 62, 22, 22],
    'waves': [76, 58, 16, 22],
    'leaves': [74, 62, 22, 22],
    'duckfaces': [82, 66, 26, 26],
    'blocks': [68, 58, 20, 20],
    'diamonds': [76, 64, 22, 22],
    'sunflowers': [76, 64, 24, 24],
    'klepon': [74, 62, 22, 22],
    'chatbubbles': [76, 62, 22, 22],
    'thumbs': [74, 62, 22, 22],
    'camera': [74, 62, 22, 22],
    'snaps': [76, 62, 22, 22],
    'musicnotes': [72, 60, 22, 22],
    'pins': [74, 62, 22, 22],
    'ferrari-stripes': [78, 62, -10, 16],
    'lambo-hex': [72, 58, 22, 22],
    'gucci-web': [76, 62, 24, 22],
    'lv-monogram': [74, 60, 22, 22],
    'burberry-check': [64, 64, 20, 20],
    'rr-pantheon': [76, 60, 24, 22],
    'botanical-script': [80, 64, 24, 24]
};

function drawChartWatermarkCell(wctx, style, x, y, stepX, stepY) {
    if (style === 'uzumaki') {
        wctx.beginPath();
        for (let a = 0; a < Math.PI * 3.6; a += 0.28) {
            const r = 1.4 + a * 1.15;
            const px = x + Math.cos(a) * r;
            const py = y + Math.sin(a) * r;
            if (a === 0) wctx.moveTo(px, py);
            else wctx.lineTo(px, py);
        }
        wctx.stroke();
        const cx = x + stepX * 0.5;
        const cy = y + stepY * 0.45;
        wctx.beginPath();
        wctx.arc(cx - 7, cy, 5, Math.PI, 0);
        wctx.arc(cx, cy - 2, 6, Math.PI * 1.05, Math.PI * -0.05);
        wctx.arc(cx + 7, cy, 5, Math.PI, 0);
        wctx.stroke();
    } else if (style === 'celestial') {
        wctx.beginPath();
        wctx.arc(x, y, 6, 0, Math.PI * 2);
        wctx.stroke();
        for (let r = 0; r < 8; r++) {
            const ang = (r * Math.PI) / 4;
            wctx.beginPath();
            wctx.moveTo(x + Math.cos(ang) * 9, y + Math.sin(ang) * 9);
            wctx.lineTo(x + Math.cos(ang) * 12.5, y + Math.sin(ang) * 12.5);
            wctx.stroke();
        }
        const mx = x + stepX * 0.5;
        const my = y + stepY * 0.5;
        wctx.beginPath();
        wctx.arc(mx, my, 8, 0.45 * Math.PI, 1.55 * Math.PI, false);
        wctx.arc(mx + 3.5, my, 6.2, 1.48 * Math.PI, 0.52 * Math.PI, true);
        wctx.stroke();
    } else if (style === 'doodle') {
        wctx.beginPath();
        wctx.moveTo(x - 10, y);
        wctx.quadraticCurveTo(x - 5, y - 6, x, y);
        wctx.quadraticCurveTo(x + 5, y + 6, x + 10, y);
        wctx.stroke();
        const sx = x + stepX * 0.5;
        const sy = y + stepY * 0.48;
        wctx.beginPath();
        wctx.moveTo(sx - 5, sy); wctx.lineTo(sx + 5, sy);
        wctx.moveTo(sx, sy - 5); wctx.lineTo(sx, sy + 5);
        wctx.moveTo(sx - 3.5, sy - 3.5); wctx.lineTo(sx + 3.5, sy + 3.5);
        wctx.moveTo(sx + 3.5, sy - 3.5); wctx.lineTo(sx - 3.5, sy + 3.5);
        wctx.stroke();
    } else if (style === 'stars') {
        wctx.beginPath();
        wctx.moveTo(x, y - 7);
        wctx.quadraticCurveTo(x, y, x + 7, y);
        wctx.quadraticCurveTo(x, y, x, y + 7);
        wctx.quadraticCurveTo(x, y, x - 7, y);
        wctx.quadraticCurveTo(x, y, x, y - 7);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(x + stepX * 0.5, y + stepY * 0.45, 2.2, 0, Math.PI * 2);
        wctx.stroke();
    } else if (style === 'arabesque') {
        const s = 9;
        wctx.strokeRect(x - s, y - s, s * 2, s * 2);
        wctx.save();
        wctx.translate(x, y);
        wctx.rotate(Math.PI / 4);
        wctx.strokeRect(-s, -s, s * 2, s * 2);
        wctx.restore();
    } else if (style === 'snowflakes') {
        for (let b = 0; b < 6; b++) {
            const ang = (b * Math.PI) / 3;
            wctx.beginPath();
            wctx.moveTo(x, y);
            wctx.lineTo(x + Math.cos(ang) * 10, y + Math.sin(ang) * 10);
            wctx.stroke();
        }
    } else if (style === 'petals') {
        for (let p = 0; p < 5; p++) {
            const ang = (p * Math.PI * 2) / 5;
            wctx.beginPath();
            wctx.arc(x + Math.cos(ang) * 5.2, y + Math.sin(ang) * 5.2, 3.6, 0, Math.PI * 2);
            wctx.stroke();
        }
    } else if (style === 'waves') {
        wctx.beginPath();
        wctx.moveTo(x - 16, y);
        wctx.quadraticCurveTo(x - 8, y - 7, x, y);
        wctx.quadraticCurveTo(x + 8, y + 7, x + 16, y);
        wctx.stroke();
    } else if (style === 'leaves') {
        wctx.beginPath();
        wctx.moveTo(x - 8, y + 6);
        wctx.quadraticCurveTo(x - 6, y - 8, x + 9, y - 6);
        wctx.quadraticCurveTo(x + 6, y + 8, x - 8, y + 6);
        wctx.moveTo(x - 8, y + 6);
        wctx.lineTo(x + 8, y - 5);
        wctx.stroke();
    } else if (style === 'duckfaces') {
        wctx.beginPath();
        wctx.arc(x, y, 10, 0, Math.PI * 2);
        wctx.stroke();
        wctx.beginPath();
        wctx.moveTo(x - 2, y - 10);
        wctx.quadraticCurveTo(x, y - 15, x + 3, y - 11);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(x - 3.8, y - 1.5, 1.3, 0, Math.PI * 2);
        wctx.arc(x + 3.8, y - 1.5, 1.3, 0, Math.PI * 2);
        wctx.stroke();
        wctx.beginPath();
        wctx.ellipse(x, y + 3.2, 4.4, 2.2, 0, 0, Math.PI * 2);
        wctx.stroke();
    } else if (style === 'blocks') {
        wctx.strokeRect(x - 8, y - 8, 16, 16);
        wctx.beginPath();
        wctx.moveTo(x - 8, y - 3);
        wctx.lineTo(x - 3, y - 3);
        wctx.lineTo(x - 3, y - 1);
        wctx.lineTo(x + 3, y - 1);
        wctx.lineTo(x + 3, y - 3);
        wctx.lineTo(x + 8, y - 3);
        wctx.stroke();
    } else if (style === 'diamonds') {
        wctx.beginPath();
        wctx.moveTo(x - 6, y - 6);
        wctx.lineTo(x + 6, y - 6);
        wctx.lineTo(x + 10, y - 1);
        wctx.lineTo(x, y + 10);
        wctx.lineTo(x - 10, y - 1);
        wctx.closePath();
        wctx.moveTo(x - 10, y - 1);
        wctx.lineTo(x + 10, y - 1);
        wctx.moveTo(x - 4, y - 1);
        wctx.lineTo(x, y + 10);
        wctx.lineTo(x + 4, y - 1);
        wctx.stroke();
        const sx = x + stepX * 0.5;
        const sy = y + stepY * 0.45;
        wctx.beginPath();
        wctx.moveTo(sx, sy - 5); wctx.lineTo(sx, sy + 5);
        wctx.moveTo(sx - 5, sy); wctx.lineTo(sx + 5, sy);
        wctx.stroke();
    } else if (style === 'sunflowers') {
        wctx.beginPath();
        wctx.arc(x, y, 4.5, 0, Math.PI * 2);
        wctx.stroke();
        for (let p = 0; p < 8; p++) {
            const ang = (p * Math.PI) / 4;
            wctx.beginPath();
            wctx.ellipse(x + Math.cos(ang) * 8.2, y + Math.sin(ang) * 8.2, 3.2, 1.6, ang, 0, Math.PI * 2);
            wctx.stroke();
        }
    } else if (style === 'klepon') {
        wctx.beginPath();
        wctx.arc(x, y, 8.5, 0, Math.PI * 2);
        wctx.stroke();
        wctx.beginPath();
        wctx.moveTo(x - 4, y - 3); wctx.lineTo(x - 1, y - 4);
        wctx.moveTo(x + 2, y - 2); wctx.lineTo(x + 5, y - 1);
        wctx.moveTo(x - 3, y + 3); wctx.lineTo(x + 1, y + 4);
        wctx.stroke();
    } else if (style === 'chatbubbles') {
        wctx.strokeRect(x - 10, y - 7, 20, 13);
        wctx.beginPath();
        wctx.moveTo(x - 5, y + 6);
        wctx.lineTo(x - 8, y + 10);
        wctx.lineTo(x - 2, y + 6);
        wctx.stroke();
        wctx.beginPath();
        wctx.moveTo(x - 3, y); wctx.lineTo(x - 1, y + 2); wctx.lineTo(x + 3, y - 2);
        wctx.moveTo(x + 1, y); wctx.lineTo(x + 3, y + 2); wctx.lineTo(x + 7, y - 2);
        wctx.stroke();
    } else if (style === 'thumbs') {
        wctx.beginPath();
        wctx.arc(x, y, 8.5, 0, Math.PI * 2);
        wctx.stroke();
        wctx.beginPath();
        wctx.moveTo(x - 2, y + 4); wctx.lineTo(x - 2, y - 1);
        wctx.lineTo(x, y - 5); wctx.lineTo(x + 2, y - 1);
        wctx.lineTo(x + 4, y - 1); wctx.lineTo(x + 3, y + 4);
        wctx.closePath();
        wctx.stroke();
    } else if (style === 'camera') {
        wctx.strokeRect(x - 8.5, y - 8.5, 17, 17);
        wctx.beginPath();
        wctx.arc(x, y, 4.2, 0, Math.PI * 2);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(x + 5, y - 5, 1.1, 0, Math.PI * 2);
        wctx.stroke();
    } else if (style === 'snaps') {
        wctx.beginPath();
        wctx.arc(x, y - 2, 5.5, Math.PI, 0, false);
        wctx.lineTo(x + 7.5, y + 6);
        wctx.lineTo(x + 2.5, y + 7);
        wctx.lineTo(x, y + 8.5);
        wctx.lineTo(x - 2.5, y + 7);
        wctx.lineTo(x - 7.5, y + 6);
        wctx.closePath();
        wctx.stroke();
    } else if (style === 'musicnotes') {
        wctx.beginPath();
        wctx.arc(x - 2, y + 4, 3.6, 0, Math.PI * 2);
        wctx.moveTo(x + 1.6, y + 4);
        wctx.lineTo(x + 1.6, y - 8);
        wctx.quadraticCurveTo(x + 6, y - 5, x + 8, y - 4);
        wctx.stroke();
    } else if (style === 'pins') {
        wctx.beginPath();
        wctx.arc(x, y - 2, 6, Math.PI, 0, false);
        wctx.quadraticCurveTo(x + 6, y + 4, x, y + 9);
        wctx.quadraticCurveTo(x - 6, y + 4, x - 6, y - 2);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(x, y - 2, 2.2, 0, Math.PI * 2);
        wctx.stroke();
    } else if (style === 'ferrari-stripes') {
        wctx.beginPath();
        wctx.moveTo(x, y + 12); wctx.lineTo(x + 14, y - 10);
        wctx.moveTo(x + 6, y + 12); wctx.lineTo(x + 20, y - 10);
        wctx.stroke();
    } else if (style === 'lambo-hex') {
        const r = 9;
        wctx.beginPath();
        for (let k = 0; k < 6; k++) {
            const ang = (k * Math.PI) / 3;
            const px = x + r * Math.cos(ang);
            const py = y + r * Math.sin(ang);
            if (k === 0) wctx.moveTo(px, py);
            else wctx.lineTo(px, py);
        }
        wctx.closePath();
        wctx.stroke();
    } else if (style === 'gucci-web') {
        wctx.beginPath();
        wctx.arc(x - 3.5, y, 5.5, 0.35, Math.PI * 1.85);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(x + 3.5, y, 5.5, Math.PI + 0.35, Math.PI * 2.85);
        wctx.stroke();
    } else if (style === 'lv-monogram') {
        wctx.beginPath();
        wctx.moveTo(x, y - 8);
        wctx.quadraticCurveTo(x + 3, y - 3, x + 8, y);
        wctx.quadraticCurveTo(x + 3, y + 3, x, y + 8);
        wctx.quadraticCurveTo(x - 3, y + 3, x - 8, y);
        wctx.quadraticCurveTo(x - 3, y - 3, x, y - 8);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(x, y, 2.1, 0, Math.PI * 2);
        wctx.stroke();
    } else if (style === 'rr-pantheon') {
        wctx.beginPath();
        wctx.moveTo(x, y - 7); wctx.lineTo(x, y + 7);
        wctx.moveTo(x - 7, y); wctx.lineTo(x + 7, y);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(x, y, 2.2, 0, Math.PI * 2);
        wctx.stroke();
    } else if (style === 'botanical-script') {
        wctx.beginPath();
        wctx.moveTo(x - 10, y + 6);
        wctx.quadraticCurveTo(x - 3, y - 8, x + 10, y - 4);
        wctx.quadraticCurveTo(x + 2, y + 8, x - 10, y + 6);
        wctx.moveTo(x - 9, y + 6);
        wctx.quadraticCurveTo(x, y, x + 9, y - 3);
        wctx.stroke();
        const sx = x + stepX * 0.48;
        const sy = y + stepY * 0.44;
        wctx.beginPath();
        wctx.moveTo(sx - 7, sy + 2);
        wctx.bezierCurveTo(sx - 3, sy - 6, sx + 3, sy + 6, sx + 7, sy - 2);
        wctx.stroke();
    } else {
        wctx.beginPath();
        wctx.arc(x, y, 8, 0, Math.PI * 2);
        wctx.stroke();
        wctx.beginPath();
        wctx.moveTo(x - 4, y); wctx.lineTo(x + 4, y);
        wctx.moveTo(x, y - 4); wctx.lineTo(x, y + 4);
        wctx.stroke();
    }
}

function getChartWatermarkTile(style, strokeColor) {
    const key = `${style || 'default'}|${strokeColor}`;
    if (_chartWatermarkTileCache.has(key)) {
        return _chartWatermarkTileCache.get(key);
    }
    if (_chartWatermarkTileCache.size >= 12) {
        const oldestKey = _chartWatermarkTileCache.keys().next().value;
        _chartWatermarkTileCache.delete(oldestKey);
    }

    const spec = _WATERMARK_SPEC[style] || [36, 36, 0, 0];
    const [stepX, stepY, offX, offY] = spec;
    const dpr = 2;
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = stepX * dpr;
    tileCanvas.height = stepY * dpr;
    const wctx = tileCanvas.getContext('2d');
    wctx.scale(dpr, dpr);
    wctx.strokeStyle = strokeColor;
    wctx.lineWidth = 0.9;

    if (style === 'burberry-check') {
        wctx.beginPath();
        wctx.moveTo(20, 0); wctx.lineTo(20, stepY);
        wctx.moveTo(27, 0); wctx.lineTo(27, stepY);
        wctx.moveTo(0, 20); wctx.lineTo(stepX, 20);
        wctx.moveTo(0, 27); wctx.lineTo(stepX, 27);
        wctx.stroke();
    } else {
        for (let dx = -stepX; dx <= stepX; dx += stepX) {
            for (let dy = -stepY; dy <= stepY; dy += stepY) {
                drawChartWatermarkCell(wctx, style, offX + dx, offY + dy, stepX, stepY);
            }
        }
    }

    _chartWatermarkTileCache.set(key, tileCanvas);
    return tileCanvas;
}

const batikChartPlugin = {
    id: 'batikChartArt',
    beforeDraw: (chart) => {
        const { ctx, chartArea, config } = chart;
        if (!chartArea) return;
        const ct = getActiveChartTheme();
        const { left, top, right, bottom, width, height } = chartArea;
        if (config.type === 'bar' || config.type === 'line') {
            ctx.save();
            ctx.beginPath();
            ctx.rect(left, top, width, height);
            ctx.clip();

            const bgGrad = ctx.createLinearGradient(0, top, 0, bottom);
            bgGrad.addColorStop(0, ct.plotBgTop);
            bgGrad.addColorStop(1, ct.plotBgBottom);
            ctx.fillStyle = bgGrad;
            ctx.fillRect(left, top, width, height);

            const isBeigeScript = window.getActiveThemeId && window.getActiveThemeId() === 'beige-script';

            if (isBeigeScript) {
                // Subtle 14px bullet-journal dot grid + warm ruled accent margin inside plot
                ctx.fillStyle = 'rgba(139, 107, 79, 0.14)';
                for (let gx = left + 12; gx < right - 6; gx += 16) {
                    for (let gy = top + 12; gy < bottom - 6; gy += 16) {
                        ctx.fillRect(gx, gy, 1.2, 1.2);
                    }
                }
                // Warm sepia baseline & terracotta left journal margin rule
                ctx.strokeStyle = 'rgba(184, 99, 67, 0.24)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(left + 4.5, top);
                ctx.lineTo(left + 4.5, bottom);
                ctx.stroke();
            }

            if (ct.plotWatermark) {
                const tileCanvas = getChartWatermarkTile(ct.plotWatermarkStyle || 'default', ct.plotWatermark);
                const pattern = ctx.createPattern(tileCanvas, 'repeat');
                if (pattern) {
                    if (typeof pattern.setTransform === 'function' && typeof DOMMatrix === 'function') {
                        const mat = new DOMMatrix();
                        mat.scaleSelf(0.5, 0.5);
                        pattern.setTransform(mat);
                    }
                    ctx.save();
                    ctx.translate(left, top);
                    ctx.fillStyle = pattern;
                    ctx.fillRect(0, 0, width, height);
                    ctx.restore();
                }
            }

            if (ct.plotCorners) {
                ctx.strokeStyle = ct.plotCorners;
                ctx.lineWidth = 1.4;
                if (isBeigeScript) {
                    // Hand-drawn rounded fountain-pen corner curls + corner dot accents
                    const r = 11;
                    ctx.beginPath();
                    ctx.moveTo(left + 3, top + r); ctx.quadraticCurveTo(left + 3, top + 3, left + r, top + 3);
                    ctx.moveTo(right - r, top + 3); ctx.quadraticCurveTo(right - 3, top + 3, right - 3, top + r);
                    ctx.moveTo(left + 3, bottom - r); ctx.quadraticCurveTo(left + 3, bottom - 3, left + r, bottom - 3);
                    ctx.moveTo(right - r, bottom - 3); ctx.quadraticCurveTo(right - 3, bottom - 3, right - 3, bottom - r);
                    ctx.stroke();
                    ctx.fillStyle = ct.plotCorners;
                    [[left + 5, top + 5], [right - 5, top + 5], [left + 5, bottom - 5], [right - 5, bottom - 5]].forEach(([dx, dy]) => {
                        ctx.beginPath(); ctx.arc(dx, dy, 1.3, 0, Math.PI * 2); ctx.fill();
                    });
                } else {
                    const bLen = 10;
                    ctx.beginPath();
                    ctx.moveTo(left + 2, top + bLen); ctx.lineTo(left + 2, top + 2); ctx.lineTo(left + bLen, top + 2);
                    ctx.moveTo(right - bLen, top + 2); ctx.lineTo(right - 2, top + 2); ctx.lineTo(right - 2, top + bLen);
                    ctx.moveTo(left + 2, bottom - bLen); ctx.lineTo(left + 2, bottom - 2); ctx.lineTo(left + bLen, bottom - 2);
                    ctx.moveTo(right - bLen, bottom - 2); ctx.lineTo(right - 2, bottom - 2); ctx.lineTo(right - 2, bottom - bLen);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }
    },
    afterDatasetsDraw: (chart) => {
        if (chart.config.type !== 'doughnut') return;
        const meta = chart.getDatasetMeta(0);
        if (!meta || !meta.data || !meta.data.length) return;
        const firstArc = meta.data[0];
        const cx = firstArc.x;
        const cy = firstArc.y;
        const innerR = firstArc.innerRadius || 0;
        if (innerR < 18) return;

        const ct = getActiveChartTheme();
        const ctx = chart.ctx;
        ctx.save();

        ctx.beginPath();
        ctx.arc(cx, cy, innerR - 2, 0, Math.PI * 2);
        ctx.fillStyle = ct.donutCenterBg;
        ctx.fill();

        if (ct.donutRingOuter) {
            ctx.strokeStyle = ct.donutRingOuter;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(cx, cy, innerR - 3.5, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (ct.donutRingInner) {
            ctx.strokeStyle = ct.donutRingInner;
            ctx.lineWidth = 0.9;
            ctx.setLineDash([2.5, 2.5]);
            ctx.beginPath();
            ctx.arc(cx, cy, innerR - 7.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        if (ct.donutRays) {
            ctx.fillStyle = ct.donutRays;
            for (let i = 0; i < 8; i++) {
                const ang = (i * Math.PI) / 4;
                const rOut = innerR - 4;
                const rIn = innerR - 11;
                const spread = 0.14;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
                ctx.lineTo(cx + Math.cos(ang - spread) * rIn, cy + Math.sin(ang - spread) * rIn);
                ctx.lineTo(cx + Math.cos(ang + spread) * rIn, cy + Math.sin(ang + spread) * rIn);
                ctx.closePath();
                ctx.fill();
            }
        }

        const rawVals = chart.data.datasets[0]?.data || [];
        const total = rawVals.reduce((a, b) => a + (Number(b) || 0), 0);
        const onSchedSum = (Number(rawVals[2]) || 0) + (Number(rawVals[3]) || 0);
        const pct = total > 0 ? Math.round((onSchedSum / total) * 100) : 0;

        const isBeigeScript = window.getActiveThemeId && window.getActiveThemeId() === 'beige-script';
        const isMacosSpecial = window.getActiveThemeId && window.getActiveThemeId() === 'macos-special';
        const isVogueMagazine = window.getActiveThemeId && window.getActiveThemeId() === 'vogue-magazine';
        const isNewspaperTimes = window.getActiveThemeId && window.getActiveThemeId() === 'newspaper-times';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const numFontSize = Math.max(12, Math.min(22, Math.round(innerR * (isBeigeScript ? 0.50 : ((isVogueMagazine || isNewspaperTimes) ? 0.48 : 0.44)))));
        ctx.font = isBeigeScript
            ? `700 ${numFontSize}px "Caveat", "Nunito", cursive`
            : (isNewspaperTimes
                ? `400 ${numFontSize}px "Abril Fatface", Georgia, serif`
                : (isVogueMagazine
                    ? `700 ${numFontSize}px "Playfair Display", Georgia, serif`
                    : (isMacosSpecial
                        ? `700 ${numFontSize}px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif`
                        : `800 ${numFontSize}px "JetBrains Mono", monospace`)));
        ctx.fillStyle = ct.donutPctColor;
        ctx.fillText(`${pct}%`, cx, cy - numFontSize * 0.14);

        const subFontSize = Math.max(7, Math.min(10, Math.round(innerR * 0.17)));
        ctx.font = isBeigeScript
            ? `700 ${subFontSize}px "Nunito", "Plus Jakarta Sans", sans-serif`
            : (isNewspaperTimes
                ? `400 ${subFontSize}px "Special Elite", monospace`
                : (isVogueMagazine
                    ? `600 ${subFontSize}px "Playfair Display", Georgia, serif`
                    : (isMacosSpecial
                        ? `600 ${subFontSize}px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif`
                        : `700 ${subFontSize}px "Plus Jakarta Sans", "Inter", sans-serif`)));
        ctx.fillStyle = ct.donutSubColor;
        ctx.fillText('ON SCHED', cx, cy + numFontSize * 0.58);

        ctx.restore();
    }
};

const thresholdBgPlugin = {
    id: 'thresholdBg',
    beforeDatasetsDraw: (chart) => {
        if (!chart.canvas.id.includes('chartLine')) return;
        const ct = getActiveChartTheme();
        const ctx = chart.ctx; const chartArea = chart.chartArea; const xAxis = chart.scales.x;
        let delayIndex = globalUniquePeriodeWPP.indexOf(globalDelayPWKey);
        let cutoffIndex = globalUniquePeriodeWPP.indexOf(globalCutoffPWKey);
        if(cutoffIndex === -1) cutoffIndex = 0;
        if(delayIndex === -1) delayIndex = 0;
        
        let activeDelayIndex = delayIndex - cutoffIndex;
        if(activeDelayIndex <= 0) return; 
        
        let splitPixel = chartArea.left;
        if (activeDelayIndex > 0 && activeDelayIndex < xAxis.ticks.length) {
            let tickPix = xAxis.getPixelForTick(activeDelayIndex); 
            let prevTickPix = xAxis.getPixelForTick(activeDelayIndex - 1);
            splitPixel = prevTickPix + (tickPix - prevTickPix) / 2;
        } else if (activeDelayIndex >= xAxis.ticks.length) {
            splitPixel = chartArea.right;
        }

        ctx.save();
        if (splitPixel > chartArea.left) {
            const zoneW = splitPixel - chartArea.left;
            const zoneH = chartArea.bottom - chartArea.top;
            ctx.beginPath();
            ctx.rect(chartArea.left, chartArea.top, zoneW, zoneH);
            ctx.clip();

            ctx.fillStyle = ct.delayZoneBg;
            ctx.fillRect(chartArea.left, chartArea.top, zoneW, zoneH);

            if (ct.delayZoneHatch) {
                ctx.strokeStyle = ct.delayZoneHatch;
                ctx.lineWidth = 1.2;
                for (let x = chartArea.left - zoneH; x < splitPixel + zoneH; x += 14) {
                    ctx.beginPath();
                    ctx.moveTo(x, chartArea.bottom);
                    ctx.lineTo(x + zoneH, chartArea.top);
                    ctx.stroke();
                }
            }
            ctx.restore();

            ctx.save();
            ctx.strokeStyle = ct.delayDivider;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(splitPixel, chartArea.top);
            ctx.lineTo(splitPixel, chartArea.bottom);
            ctx.stroke();
            ctx.setLineDash([]);

            if (zoneW > 68) {
                const isBeigeScript = window.getActiveThemeId && window.getActiveThemeId() === 'beige-script';
                const isMacosSpecial = window.getActiveThemeId && window.getActiveThemeId() === 'macos-special';
                if (isBeigeScript && zoneW > 86) {
                    const tagX = chartArea.left + 10;
                    const tagY = chartArea.top + 8;
                    const tagW = 86;
                    const tagH = 20;
                    ctx.save();
                    // Tiny tilted kraft journal stamp for ZONA DELAY
                    ctx.translate(tagX + tagW / 2, tagY + tagH / 2);
                    ctx.rotate(-0.03);
                    ctx.fillStyle = 'rgba(253, 249, 242, 0.96)';
                    ctx.strokeStyle = 'rgba(181, 73, 73, 0.78)';
                    ctx.lineWidth = 1.2;
                    ctx.setLineDash([3, 2]);
                    if (typeof ctx.roundRect === 'function') {
                        ctx.beginPath();
                        ctx.roundRect(-tagW / 2, -tagH / 2, tagW, tagH, 7);
                        ctx.fill();
                        ctx.stroke();
                    } else {
                        ctx.fillRect(-tagW / 2, -tagH / 2, tagW, tagH);
                        ctx.strokeRect(-tagW / 2, -tagH / 2, tagW, tagH);
                    }
                    ctx.setLineDash([]);
                    ctx.font = '700 11px "Patrick Hand", "Nunito", sans-serif';
                    ctx.fillStyle = ct.delayLabel;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('ZONA DELAY', 0, 0.5);
                    ctx.restore();
                    // Pushpin dot on top of the divider line
                    ctx.save();
                    ctx.fillStyle = ct.delayDivider;
                    ctx.beginPath();
                    ctx.arc(splitPixel, chartArea.top + 5, 3.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#fdf9f2';
                    ctx.beginPath();
                    ctx.arc(splitPixel, chartArea.top + 5, 1.3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else if (isMacosSpecial && zoneW > 88) {
                    const tagX = chartArea.left + 10;
                    const tagY = chartArea.top + 8;
                    const tagW = 86;
                    const tagH = 20;
                    ctx.save();
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
                    ctx.strokeStyle = 'rgba(255, 59, 48, 0.35)';
                    ctx.lineWidth = 1;
                    if (typeof ctx.roundRect === 'function') {
                        ctx.beginPath();
                        ctx.roundRect(tagX, tagY, tagW, tagH, 10);
                        ctx.fill();
                        ctx.stroke();
                    } else {
                        ctx.fillRect(tagX, tagY, tagW, tagH);
                        ctx.strokeRect(tagX, tagY, tagW, tagH);
                    }
                    ctx.font = '600 9px -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif';
                    ctx.fillStyle = '#d70015';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('ZONA DELAY', tagX + tagW / 2, tagY + tagH / 2 + 0.5);
                    ctx.restore();
                    ctx.save();
                    ctx.fillStyle = '#ff3b30';
                    ctx.beginPath();
                    ctx.arc(splitPixel, chartArea.top + 4, 3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.arc(splitPixel, chartArea.top + 4, 1.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else {
                    ctx.font = '700 8px "Plus Jakarta Sans", "Inter", sans-serif';
                    ctx.fillStyle = ct.delayLabel;
                    ctx.textAlign = 'left';
                    ctx.fillText('ZONA DELAY', chartArea.left + 8, chartArea.top + 13);
                }
            }
        }
        ctx.restore();
    }
};

window.__ewipTrendHudStats = window.__ewipTrendHudStats || {};

function toRgbaColor(colorStr, alpha) {
    const fallback = `rgba(15, 23, 42, ${alpha})`;
    if (!colorStr || typeof colorStr !== 'string') return fallback;
    const trimmed = colorStr.trim();
    if (trimmed.startsWith('#')) {
        let hex = trimmed.slice(1);
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        if (hex.length === 6) {
            const r = parseInt(hex.slice(0, 2), 16);
            const g = parseInt(hex.slice(2, 4), 16);
            const b = parseInt(hex.slice(4, 6), 16);
            if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
                return `rgba(${r}, ${g}, ${b}, ${alpha})`;
            }
        }
    }
    const rgbMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgbMatch) {
        return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
    }
    return fallback;
}

function getTrendDisplayGradientColors(theme, ct) {
    const id = theme && theme.id ? theme.id : 'default';
    const map = {
        'default':           ['#0284c7', '#10b981'],
        'royal-batik':       ['#f5d882', '#d97706'],
        'batik-ivory':       ['#8b5a2b', '#c9972e'],
        'industrial-dark':   ['#38bdf8', '#22c55e'],
        'emerald-nusantara': ['#34d399', '#f4d87c'],
        'macos-glass':       ['#007aff', '#5856d6'],
        'windows-98':        ['#000080', '#008080'],
        'imperial-japan':    ['#9f1239', '#c5932e'],
        'sun-moon':          ['#4338ca', '#f5b942'],
        'doodle-paint':      ['#2563eb', '#f43f5e'],
        'deep-space':        ['#38bdf8', '#a78bfa'],
        'ramadhan-kareem':   ['#f8df8c', '#10b981'],
        'christmas-festive': ['#156343', '#b4202e'],
        'season-spring':     ['#8c2d52', '#f472b6'],
        'season-summer':     ['#0d9488', '#f97316'],
        'season-fall':       ['#9a3412', '#d99220'],
        'season-winter':     ['#0369a1', '#6366f1'],
        'cute-duck':         ['#ea580c', '#eab308'],
        'minecraft':         ['#55ffff', '#5ea832'],
        'royal-burgundy':    ['#f7df94', '#e11d48'],
        'sakura-blossom':    ['#9d174d', '#fb7185'],
        'sunflower-bloom':   ['#854d0e', '#eab308'],
        'klepon-cake':       ['#15803d', '#92400e'],
        'shining-diamond':   ['#0284c7', '#6366f1'],
        'bali-beach':        ['#0891b2', '#f97316'],
        'whatsapp':          ['#075E54', '#25D366'],
        'facebook':          ['#1877F2', '#42B72A'],
        'instagram':         ['#833AB4', '#F77737'],
        'snapchat':          ['#111111', '#0FADFF'],
        'tiktok':            ['#25F4EE', '#FE2C55'],
        'pinterest':         ['#E60023', '#111111'],
        'ferrari':           ['#D40000', '#FACC15'],
        'lamborghini':       ['#FFD100', '#FF6B00'],
        'gucci':             ['#006847', '#A81B25'],
        'louis-vuitton':     ['#D4A259', '#f5e6cc'],
        'burberry':          ['#8c6d46', '#B91C1C'],
        'rolls-royce':       ['#E2E8F0', '#D8B878'],
        'beige-script':      ['#b86343', '#5f7a58'],
        'macos-special':     ['#007aff', '#34c759'],
        'vogue-magazine':    ['#b8923a', '#11100f'],
        'newspaper-times':   ['#161411', '#8b1e1b']
    };
    if (map[id]) return map[id];
    const c1 = (ct && (ct.donutPctColor || ct.trendLine)) || '#0284c7';
    const c2 = (ct && (ct.trendRegression || ct.donutSubColor)) || '#10b981';
    return [c1, c2];
}

const trendCenterDisplayPlugin = {
    id: 'trendCenterDisplay',
    beforeDatasetsDraw: (chart) => {
        const canvasId = chart && chart.canvas ? chart.canvas.id : '';
        if (canvasId !== 'chartDailyTrend' && canvasId !== 'chartFifoDailyTrend') return;
        const stats = window.__ewipTrendHudStats ? window.__ewipTrendHudStats[canvasId] : null;
        if (!stats || !chart.chartArea) return;

        const { left, top, width, height } = chart.chartArea;
        if (width < 80 || height < 60) return;

        const theme = window.getThemeConfig ? window.getThemeConfig() : { id: 'default', mode: 'light' };
        const ct = getActiveChartTheme();
        const isDark = theme.mode === 'dark';
        const isMinecraft = theme.id === 'minecraft';
        const isBeigeScript = theme.id === 'beige-script';
        const isMacosSpecial = theme.id === 'macos-special';
        const isVogueMagazine = theme.id === 'vogue-magazine';
        const isNewspaperTimes = theme.id === 'newspaper-times';

        const todayText = stats.todayPct !== null && stats.todayPct !== undefined
            ? `${Number(stats.todayPct).toFixed(1)}%`
            : '-%';
        const avgText = stats.avgPct !== null && stats.avgPct !== undefined
            ? `${Number(stats.avgPct).toFixed(1)}%`
            : '-%';

        const line1 = `STATUS WIP HARI INI (${String(stats.todayShort || '-').toUpperCase()}) : ${todayText}`;
        const line2 = `RATA-RATA WIP (${String(stats.scopeLabel || 'SEMUA').toUpperCase()}) : ${avgText}`;

        const ctx = chart.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, top, width, height);
        ctx.clip();

        const fontFamily = isMinecraft
            ? '"JetBrains Mono", monospace'
            : (isBeigeScript
                ? '"Caveat", "Dancing Script", cursive, sans-serif'
                : (isNewspaperTimes
                    ? '"Abril Fatface", "IM Fell English", Georgia, serif'
                    : (isVogueMagazine
                        ? '"Playfair Display", "Cormorant Garamond", Georgia, serif'
                        : (isMacosSpecial
                            ? '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif'
                            : '"Anton", "Oswald", Impact, "Plus Jakarta Sans", sans-serif'))));
        const fontWeight = isMinecraft ? '900' : (isNewspaperTimes ? '400' : (isMacosSpecial ? '800' : '700'));

        // Hitung ukuran font proporsional agar kedua baris muat rapi di tengah plot area
        let size1 = canvasId === 'chartFifoDailyTrend'
            ? Math.min(36, Math.max(18, Math.round(height * 0.18)))
            : Math.min(28, Math.max(14, Math.round(height * 0.16)));

        const maxAllowedW = width * 0.88;
        ctx.font = `${fontWeight} ${size1}px ${fontFamily}`;
        const w1 = ctx.measureText(line1).width;
        const w2 = ctx.measureText(line2).width;
        const widest = Math.max(w1, w2);
        if (widest > maxAllowedW && widest > 0) {
            size1 = Math.max(12, Math.floor(size1 * (maxAllowedW / widest)));
        }
        const size2 = Math.max(11, Math.round(size1 * 0.90));
        const lineGap = Math.max(6, Math.round(size1 * 0.28));
        const totalBlockH = size1 + lineGap + size2;

        const cx = left + width / 2;
        const cy = top + height / 2;
        const y1 = cy - totalBlockH / 2 + size1 * 0.5;
        const y2 = cy + totalBlockH / 2 - size2 * 0.5;

        const [topHex, botHex] = getTrendDisplayGradientColors(theme, ct);
        const topAlpha = isDark ? 0.50 : 0.60;
        const botAlpha = isDark ? 0.34 : 0.44;
        const topStop = toRgbaColor(topHex, topAlpha);
        const botStop = toRgbaColor(botHex, botAlpha);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Baris 1 (Status Hari Ini)
        const grad1 = ctx.createLinearGradient(0, y1 - size1 * 0.55, 0, y1 + size1 * 0.55);
        grad1.addColorStop(0, topStop);
        grad1.addColorStop(1, botStop);
        ctx.font = `${fontWeight} ${size1}px ${fontFamily}`;
        ctx.fillStyle = grad1;
        ctx.fillText(line1, cx, y1);

        // Baris 2 (Rata-rata Rentang)
        const grad2 = ctx.createLinearGradient(0, y2 - size2 * 0.55, 0, y2 + size2 * 0.55);
        grad2.addColorStop(0, topStop);
        grad2.addColorStop(1, botStop);
        ctx.font = `${fontWeight} ${size2}px ${fontFamily}`;
        ctx.fillStyle = grad2;
        ctx.fillText(line2, cx, y2);

        ctx.restore();
    }
};

if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
        if (typeof charts !== 'undefined') {
            if (charts.chartDailyTrend) charts.chartDailyTrend.update('none');
            if (charts.chartFifoDailyTrend) charts.chartFifoDailyTrend.update('none');
        }
    }).catch(() => {});
}

const safeSetHTML = (id, htmlContent) => { const el = document.getElementById(id); if (el) el.innerHTML = htmlContent; };
const safeSetText = (id, textContent) => { const el = document.getElementById(id); if (el) el.innerText = textContent; };
function preventD(e) { e.preventDefault(); e.stopPropagation(); }

function escapeHtml(val) {
    return String(val === undefined || val === null ? '' : val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escapeHtmlAttr(val) {
    return String(val === undefined || val === null ? '' : val)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function prefersReducedMotion() {
    try {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
        return false;
    }
}

// ==========================================
// OVERVIEW SMOOTH COUNTING ANIMATION ENGINE (SINGLE BATCHED RAF LOOP)
// ==========================================
const overviewPrevNumbers = new Map();
const overviewAnimJobs = new Map();
const overviewPulseTimers = new Map();
let overviewAnimRafId = null;

function formatCountNumber(val, opts = {}) {
    const decimals = opts.decimals || 0;
    const prefix = opts.prefix || '';
    const suffix = opts.suffix || '';
    const useLocale = opts.useLocale !== false;
    const num = Number(val);
    const safeNum = Number.isFinite(num) ? num : 0;
    let body;
    if (decimals > 0) {
        body = useLocale
            ? safeNum.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
            : safeNum.toFixed(decimals);
    } else {
        const rounded = Math.round(safeNum);
        body = useLocale ? rounded.toLocaleString() : String(rounded);
    }
    return `${prefix}${body}${suffix}`;
}

function getInitialCountDisplay(cacheKey, targetVal, opts = {}) {
    const prevVal = overviewPrevNumbers.has(cacheKey) ? overviewPrevNumbers.get(cacheKey) : targetVal;
    return formatCountNumber(prevVal, opts);
}

function runOverviewAnimTick(now) {
    overviewAnimRafId = null;
    if (overviewAnimJobs.size === 0) return;

    const finishedKeys = [];
    overviewAnimJobs.forEach((job, cacheKey) => {
        const el = job.el;
        if (!el || !el.isConnected) {
            finishedKeys.push(cacheKey);
            return;
        }
        const progress = Math.min((now - job.startTime) / job.duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const currentVal = progress >= 1 ? job.safeTarget : (job.prevNum + job.diff * eased);
        const nextStr = formatCountNumber(currentVal, job.opts);
        if (el._ewipLastNumTxt !== nextStr) {
            el._ewipLastNumTxt = nextStr;
            el.innerText = nextStr;
        }
        if (progress >= 1) {
            finishedKeys.push(cacheKey);
            const tId = setTimeout(() => {
                if (el.isConnected) el.classList.remove('ewip-num-up', 'ewip-num-down');
                overviewPulseTimers.delete(cacheKey);
            }, 180);
            overviewPulseTimers.set(cacheKey, tId);
        }
    });

    for (let i = 0; i < finishedKeys.length; i++) {
        overviewAnimJobs.delete(finishedKeys[i]);
    }
    if (overviewAnimJobs.size > 0) {
        overviewAnimRafId = requestAnimationFrame(runOverviewAnimTick);
    }
}

function animateOverviewNumber(target, newVal, opts = {}) {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    const cacheKey = opts.key || (typeof target === 'string' ? target : (el && (el.dataset.countKey || el.id)));
    const targetNum = Number(newVal);
    const safeTarget = Number.isFinite(targetNum) ? targetNum : 0;

    if (!el || !cacheKey) {
        if (el) {
            const txt = formatCountNumber(safeTarget, opts);
            if (el._ewipLastNumTxt !== txt) { el._ewipLastNumTxt = txt; el.innerText = txt; }
        }
        return;
    }

    const hadPrev = overviewPrevNumbers.has(cacheKey);
    const prevNum = hadPrev ? overviewPrevNumbers.get(cacheKey) : safeTarget;
    overviewPrevNumbers.set(cacheKey, safeTarget);
    overviewAnimJobs.delete(cacheKey);

    if (!hadPrev || prevNum === safeTarget || prefersReducedMotion() || document.hidden) {
        const txt = formatCountNumber(safeTarget, opts);
        if (el._ewipLastNumTxt !== txt) { el._ewipLastNumTxt = txt; el.innerText = txt; }
        return;
    }

    const duration = opts.duration || 520;
    const diff = safeTarget - prevNum;
    const dirClass = diff > 0 ? 'ewip-num-up' : 'ewip-num-down';

    el.classList.remove('ewip-num-up', 'ewip-num-down');
    el.classList.add(dirClass);
    if (overviewPulseTimers.has(cacheKey)) {
        clearTimeout(overviewPulseTimers.get(cacheKey));
        overviewPulseTimers.delete(cacheKey);
    }

    overviewAnimJobs.set(cacheKey, {
        el,
        prevNum,
        safeTarget,
        diff,
        duration,
        startTime: performance.now(),
        opts
    });

    if (overviewAnimRafId === null) {
        overviewAnimRafId = requestAnimationFrame(runOverviewAnimTick);
    }
}

const _EWIP_TOAST_SVGS = {
    success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>'
};

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container'); 
    if(!container) return;
    const toast = document.createElement('div'); toast.className = `toast ${type}`;
    const iconSvg = _EWIP_TOAST_SVGS[type] || _EWIP_TOAST_SVGS.info;
    toast.innerHTML = `<div class="flex items-center gap-2">${iconSvg}<span>${message}</span></div>`;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 4500);
}

function escapeToastText(str) {
    return String(str === undefined || str === null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function createProgressToast(options = {}) {
    const container = document.getElementById('toast-container');
    const noop = { setProgress() {}, complete() {}, fail() {}, dismiss() {} };
    if (!container) return noop;

    const titleText = options.title || 'Memproses di latar belakang...';
    const subtitleText = options.subtitle || 'Proses berjalan di latar belakang — Anda dapat meninggalkan layar ini.';
    const initialStage = options.initialStage || 'Menyiapkan data...';
    const autoSoftCap = typeof options.softCap === 'number' ? options.softCap : 86;

    const spinnerSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 ewip-pt-spin" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
    const closeSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

    const toast = document.createElement('div');
    toast.className = 'toast info ewip-progress-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
        <div class="ewip-pt-head">
            <span class="ewip-pt-icon">${spinnerSvg}</span>
            <div class="ewip-pt-copy">
                <div class="ewip-pt-title">${escapeToastText(titleText)}</div>
                <div class="ewip-pt-subtitle">${escapeToastText(subtitleText)}</div>
            </div>
            <button type="button" class="ewip-pt-close" title="Sembunyikan notifikasi (proses tetap berjalan)" aria-label="Tutup notifikasi">${closeSvg}</button>
        </div>
        <div class="ewip-pt-meta">
            <span class="ewip-pt-stage">${escapeToastText(initialStage)}</span>
            <span class="ewip-pt-pct">8%</span>
        </div>
        <div class="ewip-pt-track">
            <div class="ewip-pt-bar" style="width:8%"></div>
        </div>
    `;

    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    const iconEl = toast.querySelector('.ewip-pt-icon');
    const titleEl = toast.querySelector('.ewip-pt-title');
    const subtitleEl = toast.querySelector('.ewip-pt-subtitle');
    const stageEl = toast.querySelector('.ewip-pt-stage');
    const pctEl = toast.querySelector('.ewip-pt-pct');
    const barEl = toast.querySelector('.ewip-pt-bar');
    const closeBtn = toast.querySelector('.ewip-pt-close');

    let currentPct = 8;
    let finished = false;
    let dismissed = false;
    let dismissTimer = null;
    let watchdogTimer = null;
    let trickleTimer = null;

    const renderPct = (val) => {
        const clamped = Math.max(0, Math.min(100, Math.round(val)));
        currentPct = clamped;
        if (pctEl) pctEl.textContent = `${clamped}%`;
        if (barEl) barEl.style.width = `${clamped}%`;
    };

    const dismiss = () => {
        if (dismissed) return;
        dismissed = true;
        if (trickleTimer) { clearInterval(trickleTimer); trickleTimer = null; }
        if (dismissTimer) { clearTimeout(dismissTimer); dismissTimer = null; }
        if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
        toast.classList.remove('show');
        setTimeout(() => { if (toast.parentNode) toast.remove(); }, 280);
    };

    if (closeBtn) {
        closeBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            dismiss();
        });
    }
    toast.addEventListener('click', () => {
        if (finished) dismiss();
    });

    // Self-progressing smooth trickle so bar advances visibly during network/cloud sync
    trickleTimer = setInterval(() => {
        if (finished || dismissed) {
            if (trickleTimer) { clearInterval(trickleTimer); trickleTimer = null; }
            return;
        }
        if (currentPct < autoSoftCap) {
            const remaining = autoSoftCap - currentPct;
            const step = Math.max(1, Math.min(4, Math.ceil(remaining * 0.12)));
            renderPct(Math.min(autoSoftCap, currentPct + step));
        }
    }, 220);

    // Watchdog agar progress modal tidak pernah macet selamanya
    const maxLifetimeMs = typeof options.maxLifetimeMs === 'number' ? options.maxLifetimeMs : 45000;
    watchdogTimer = setTimeout(() => {
        if (!finished && !dismissed) {
            finished = true;
            if (trickleTimer) { clearInterval(trickleTimer); trickleTimer = null; }
            renderPct(100);
            toast.classList.remove('info', 'error');
            toast.classList.add('success', 'is-done');
            if (iconEl) iconEl.innerHTML = _EWIP_TOAST_SVGS.success;
            if (stageEl) stageEl.textContent = 'Tersimpan lokal & disinkronkan di latar belakang';
            dismissTimer = setTimeout(dismiss, 2400);
        }
    }, maxLifetimeMs);

    return {
        isFinished() { return finished || dismissed; },
        setProgress(pct, stageText, nextSubtitle) {
            if (finished || dismissed) return;
            if (typeof pct === 'number' && !isNaN(pct)) {
                renderPct(Math.max(currentPct, Math.min(98, pct)));
            }
            if (stageText && stageEl) stageEl.textContent = stageText;
            if (nextSubtitle && subtitleEl) subtitleEl.textContent = nextSubtitle;
        },
        complete(doneTitle, doneSubtitle) {
            if (finished || dismissed) return;
            finished = true;
            if (trickleTimer) { clearInterval(trickleTimer); trickleTimer = null; }
            if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
            renderPct(100);
            toast.classList.remove('info', 'error');
            toast.classList.add('success', 'is-done');
            if (iconEl) iconEl.innerHTML = _EWIP_TOAST_SVGS.success;
            if (doneTitle && titleEl) titleEl.textContent = doneTitle;
            if (doneSubtitle && subtitleEl) subtitleEl.textContent = doneSubtitle;
            if (stageEl) stageEl.textContent = 'Selesai tersimpan ke Cloud';
            dismissTimer = setTimeout(dismiss, 2600);
        },
        fail(errTitle, errSubtitle) {
            if (finished || dismissed) return;
            finished = true;
            if (trickleTimer) { clearInterval(trickleTimer); trickleTimer = null; }
            if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
            toast.classList.remove('info', 'success');
            toast.classList.add('error', 'is-error');
            if (iconEl) iconEl.innerHTML = _EWIP_TOAST_SVGS.error;
            if (errTitle && titleEl) titleEl.textContent = errTitle;
            if (errSubtitle && subtitleEl) subtitleEl.textContent = errSubtitle;
            if (stageEl) stageEl.textContent = 'Proses gagal — perubahan dibatalkan';
            dismissTimer = setTimeout(dismiss, 5500);
        },
        dismiss
    };
}

function sanitizeHeaders(headersArray) {
    if (!headersArray) return [];
    if (typeof headersArray === 'string') headersArray = headersArray.split(',');
    if (Array.isArray(headersArray)) {
        if (headersArray.length > 20 && String(headersArray[0]).length === 1 && String(headersArray[1]).length === 1) return []; 
        return headersArray.filter(h => h && String(h).trim().length > 1);
    } return [];
}

function getCategoryName(wpStr) {
    let wp = String(wpStr).toUpperCase();
    if(wp.includes('E') || wp.includes('A')) return 'ADD'; if(wp.includes('C')) return 'CAT'; if(wp.includes('/')) return 'REG'; if(wp.includes('S')) return 'SMC'; if(wp.includes('-')) return 'SMV'; return 'OTHER';
}

function getCategorySymbol(catName) {
    if(catName === 'ADD') return 'E/A';
    if(catName === 'CAT') return 'C';
    if(catName === 'REG') return '/';
    if(catName === 'SMC') return 'S';
    if(catName === 'SMV') return '-';
    return '';
}

function getWorkdayDiff(startDateMs, endDateMs) {
    let start = new Date(startDateMs); start.setHours(0,0,0,0);
    let end = new Date(endDateMs); end.setHours(0,0,0,0);
    let count = 0;
    let current = new Date(start);
    while(current < end) {
        current.setDate(current.getDate() + 1);
        // Abaikan Minggu (0) dan Sabtu (6)
        if(current.getDay() !== 0 && current.getDay() !== 6) count++;
    }
    return count;
}
function getWPP(wpStr) { let match = String(wpStr).trim().match(/^(\d+)/); return match ? match[1] : wpStr; }

function isDateColumn(headerName) { return dateKeywords.some(kw => String(headerName).toUpperCase().includes(kw)); }

function parseExcelDate(value) {
    if(!value) return null;
    if(typeof value === 'number') { let d = new Date(Math.round((value - 25569) * 86400 * 1000)); return isNaN(d.getTime()) ? null : d; }
    if(typeof value === 'string') {
        let parts = value.split(/[-/]/);
        if (parts.length === 3) {
            if (parts[2].length === 4) { let d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])); return isNaN(d.getTime()) ? null : d; }
            if (parts[0].length === 4) { let d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2])); return isNaN(d.getTime()) ? null : d; }
        } return isNaN(new Date(value).getTime()) ? null : new Date(value);
    } return null;
}

function formatExcelDateStr(value) {
    let d = parseExcelDate(value);
    if(d instanceof Date && !isNaN(d.getTime())) return String(d.getDate()).padStart(2,'0') + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + d.getFullYear();
    return value;
}

function getTodayDateStr() {
    let d = new Date(); d.setHours(0,0,0,0);
    return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}

const WIP_RESET_HOUR = 7; // Report WIP harian direset otomatis setiap pukul 07:00 pagi

function getWipCycleDateStr(dateInput) {
    let d = dateInput ? new Date(dateInput) : new Date();
    d.setHours(d.getHours() - WIP_RESET_HOUR);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function formatWipCycleLabel(cycleDateStr) {
    if (cycleDateStr && typeof cycleDateStr === 'string') {
        const parts = cycleDateStr.split('-');
        if (parts.length === 3) {
            const dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
            if (!isNaN(dt.getTime())) {
                return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
            }
        }
    }
    return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function parseIndoDate(str) {
    if (!str) return 0;
    let parts = str.split(/[-/]/); 
    if(parts.length === 3) {
        let d = parts[2].length === 4 ? new Date(parseInt(parts[2]), parseInt(parts[1])-1, parseInt(parts[0])) : new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2]));
        d.setHours(0,0,0,0); return d.getTime();
    } return 0;
}

function createOrUpdateChart(ctxId, type, data, options) {
    let el = document.getElementById(ctxId); if(!el) return;
    if(charts[ctxId]) { charts[ctxId].destroy(); } 
    if(!options) options = {};
    if (window.__ewipThemeSwitching) {
        options.animation = false;
    } else if (options.animation === undefined) {
        options.animation = { duration: 280 };
    }
    const theme = window.getThemeConfig ? window.getThemeConfig() : null;
    const isWin98 = theme && theme.id === 'windows-98';
    const isMinecraft = theme && theme.id === 'minecraft';
    const isBeigeScript = theme && theme.id === 'beige-script';
    const isMacosSpecial = theme && theme.id === 'macos-special';
    const isVogueMagazine = theme && theme.id === 'vogue-magazine';
    const isNewspaperTimes = theme && theme.id === 'newspaper-times';
    const isBlocky = isWin98 || isMinecraft || isNewspaperTimes;
    const ct = getActiveChartTheme();
    if (isBlocky && data && Array.isArray(data.datasets)) {
        data.datasets.forEach(ds => {
            if (ds && (type === 'bar' || ds.type === 'bar')) {
                ds.borderRadius = 0;
            }
        });
    }
    const nativeDpr = window.devicePixelRatio || 1;
    options.devicePixelRatio = nativeDpr > 1 ? Math.min(nativeDpr, 2) : 1.25;
    options.plugins = options.plugins || {};
    options.plugins.tooltip = Object.assign({
        backgroundColor: ct.tooltipBg,
        borderColor: ct.tooltipBorder,
        borderWidth: isMinecraft ? 2 : 1,
        titleColor: ct.tooltipTitle,
        bodyColor: ct.tooltipBody,
        padding: isMacosSpecial ? 11 : 10,
        cornerRadius: isBlocky ? 0 : (isVogueMagazine ? 2 : (isBeigeScript ? 14 : (isMacosSpecial ? 12 : 8))),
        titleFont: { family: isMinecraft ? 'JetBrains Mono, monospace' : (isWin98 ? 'Tahoma, sans-serif' : (isBeigeScript ? 'Caveat, Nunito, cursive' : (isNewspaperTimes ? 'Abril Fatface, Georgia, serif' : (isVogueMagazine ? 'Playfair Display, Georgia, serif' : (isMacosSpecial ? '-apple-system, BlinkMacSystemFont, Plus Jakarta Sans, sans-serif' : 'Plus Jakarta Sans, Inter, sans-serif'))))), weight: isNewspaperTimes ? '400' : '700', size: isBeigeScript ? 14 : ((isVogueMagazine || isNewspaperTimes) ? 12 : 11) },
        bodyFont: { family: isNewspaperTimes ? 'Special Elite, monospace' : (isBeigeScript ? 'Nunito, JetBrains Mono, sans-serif' : (isMacosSpecial ? '-apple-system, BlinkMacSystemFont, JetBrains Mono, monospace' : 'JetBrains Mono, monospace')), weight: isNewspaperTimes ? '400' : '600', size: 11 }
    }, options.plugins.tooltip || {});

    if (options.scales) {
        ['x', 'y'].forEach(axis => {
            if (options.scales[axis]) {
                options.scales[axis].ticks = Object.assign({
                    color: ct.tickColor,
                    font: { family: isNewspaperTimes ? 'Special Elite, monospace' : (isBeigeScript ? 'Nunito, JetBrains Mono, sans-serif' : (isVogueMagazine ? 'Plus Jakarta Sans, Georgia, sans-serif' : (isMacosSpecial ? '-apple-system, BlinkMacSystemFont, Plus Jakarta Sans, sans-serif' : 'JetBrains Mono, monospace'))), size: 10, weight: isNewspaperTimes ? '400' : '600' }
                }, options.scales[axis].ticks || {});
                options.scales[axis].grid = Object.assign({
                    color: ct.gridColor
                }, options.scales[axis].grid || {});
                options.scales[axis].border = Object.assign({
                    color: ct.borderColor
                }, options.scales[axis].border || {});
            }
        });
    }
    charts[ctxId] = new Chart(el.getContext('2d'), { type: type, data: data, options: options, plugins: [batikChartPlugin, thresholdBgPlugin, trendCenterDisplayPlugin] });
}

// Fungsi pembersih string super toleran
function superCleanAssy(assyStr) {
    if(!assyStr) return '';
    return String(assyStr).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+/, '');
}

// Helper ambil semua item Paylater yang berlaku pada baris Master/Control (termasuk rule Qty berakhiran huruf = Lot)
window.getPaylaterItemsForMasterRow = function(uid, assyName) {
    const cleanTargetAssy = superCleanAssy(assyName || '');
    const masterStatusByUid = new Map();
    (globalMasterData || []).forEach(m => { if (m && m._uid) masterStatusByUid.set(m._uid, m._status); });

    return (globalAssyPaylater || []).filter(py => {
        if (!py) return false;
        if (py.source !== 'GSHEET') {
            return py.uid === uid;
        }
        const isClosedDorong = py.dorongDate !== null;
        const matchedStatus = py.uid ? masterStatusByUid.get(py.uid) : null;
        const isEligible = isClosedDorong || (matchedStatus === 'CLOSED');
        if (!isEligible) return false;

        if (py.uid === uid) return true;
        if (py.lotInitial && cleanTargetAssy) {
            return superCleanAssy(py.assy || py.rawAssy || '') === cleanTargetAssy;
        }
        return false;
    });
};

// Fungsi Render Badge Problem Ganda Dinamis (SH & Paylater)
window.getShBadgeHtml = function(uid, assyName) {
    let html = '';
    let safeAssy = String(assyName).replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    let impacts = globalShMaterials.filter(sh => sh.targetUids && sh.targetUids.includes(uid));
    if(impacts.length > 0) {
        let isAllArrived = impacts.every(sh => sh.tanggalKedatangan !== null);
        let badgeClass = isAllArrived ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-red-100 text-red-700 border-red-200';
        html += `<button onclick="event.stopPropagation(); window.showShDetailPopup('${uid}', '${safeAssy}')" class="px-1.5 py-0.5 rounded border text-[9px] font-bold shadow-sm hover:scale-105 transition-transform ${badgeClass} mr-1">SH</button>`;
    }

    let pyList = window.getPaylaterItemsForMasterRow(uid, assyName);
    if(pyList.length > 0) {
        let isAllDorong = pyList.every(py => py.dorongDate !== null);
        let badgeClass = isAllDorong ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-purple-100 text-purple-700 border-purple-200';
        let lotTags = [...new Set(pyList.map(py => py.lotInitial ? `Lot : ${py.lotInitial}` : '').filter(Boolean))];
        let titleAttr = lotTags.length > 0 ? ` title="${lotTags.join(', ')}"` : '';
        html += `<button onclick="event.stopPropagation(); window.showPaylaterDetailPopup('${uid}', '${safeAssy}')"${titleAttr} class="px-1.5 py-0.5 rounded border text-[9px] font-bold shadow-sm hover:scale-105 transition-transform ${badgeClass}">Py</button>`;
    }

    return html || '-';
}

// Fungsi Tampilkan Pop-Up SH Details
window.showShDetailPopup = function(uid, assyName) {
    let impacts = globalShMaterials.filter(sh => sh.targetUids && sh.targetUids.includes(uid));
    if(impacts.length === 0) return;
    let listHtml = impacts.map(sh => `
        <div class="border-b border-gray-100 py-2">
            <div class="font-bold text-gray-800 text-xs">${sh.partName} <span class="text-[9px] text-gray-500 font-normal">(${sh.type})</span></div>
            <div class="text-[10px] text-gray-500 flex justify-between mt-1">
                <span>Tgl Input: <strong class="text-gray-700">${sh.tanggalSH}</strong></span>
                <span>Status: ${sh.tanggalKedatangan ? '<strong class="text-emerald-600">Arrived ('+sh.tanggalKedatangan+')</strong>' : '<strong class="text-amber-600 animate-pulse">Waiting</strong>'}</span>
            </div>
        </div>`).join('');
    let overlay = document.createElement('div');
    overlay.id = 'sh-detail-popup';
    overlay.className = 'fixed inset-0 bg-gray-900/60 z-[10000] flex items-center justify-center p-4 backdrop-blur-sm transition-opacity';
    overlay.innerHTML = `
        <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col scale-100 transition-transform border border-gray-200">
            <div class="px-4 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50 shrink-0">
                <div>
                    <h3 class="font-bold text-sm text-gray-800 tracking-tight flex items-center gap-1.5"><i data-lucide="shield-alert" class="w-4 h-4 text-red-500"></i> History Shortage Material</h3>
                    <p class="text-[10px] text-gray-500 mt-0.5">ASSY: <strong class="text-brand-600 text-xs">${assyName}</strong></p>
                </div>
                <button onclick="document.getElementById('sh-detail-popup').remove()" class="text-gray-400 hover:text-red-500 bg-white shadow-sm border border-gray-200 p-1.5 rounded transition"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
            <div class="p-4 max-h-80 overflow-y-auto bg-white flex flex-col gap-1">${listHtml}</div>
        </div>`;
    document.body.appendChild(overlay); window.refreshLucideIcons(overlay);
};

// Fungsi Tampilkan Pop-Up Paylater Details
window.showPaylaterDetailPopup = function(uid, assyName) {
    let pyList = window.getPaylaterItemsForMasterRow(uid, assyName);
    if(pyList.length === 0) return;
    let mMatch = globalMasterData.find(m => m._uid === uid);
    let listHtml = pyList.map(py => {
        let isDorong = py.dorongDate !== null;
        let regStr = py.tglRegist || py.scanoutDate || '-';
        let endMs = isDorong ? parsePaylaterDateToMs(py.dorongDate) : Date.now();
        let startMs = parsePaylaterDateToMs(regStr);
        let dayCount = (!isNaN(startMs) && !isNaN(endMs)) ? Math.max(1, Math.ceil(Math.abs(endMs - startMs) / 86400000)) : 1;
        let statusLabel = isDorong
            ? `<strong class="text-emerald-600">DORONG (${py.dorongDate})</strong>`
            : (mMatch && mMatch._status !== 'CLOSED'
                ? `<strong class="text-amber-600">Status ${normalizeMasterStatus(mMatch._status)} di WIP</strong>`
                : `<strong class="text-purple-600 animate-pulse">BELUM DORONG</strong>`);
        let lotBadge = py.lotInitial ? `<span class="ml-1.5 bg-purple-100 text-purple-800 border border-purple-200 px-1.5 py-0.5 rounded text-[9px] font-extrabold">Lot : ${py.lotInitial}</span>` : '';
        let baseRemark = py.remarks || py.problem || '';
        let lotRemarkPrefix = py.lotInitial && !String(baseRemark).toUpperCase().includes(`LOT : ${py.lotInitial}`) ? `Lot : ${py.lotInitial}` : '';
        let displayRemark = [lotRemarkPrefix, baseRemark].filter(Boolean).join(' — ') || '-';
        return `
        <div class="border-b border-gray-100 py-3">
            <div class="font-bold text-gray-800 text-xs mb-1 flex flex-wrap items-center">WP: ${py.wp || '-'} <span class="text-gray-400 mx-1">|</span> Qty: <strong class="text-indigo-700 ml-1">${py.qty || (mMatch ? mMatch.QTY : 0)}</strong>${lotBadge}</div>
            <div class="text-[10px] text-gray-500 flex justify-between items-center mb-1">
                <span>Tgl Regist: <strong class="text-gray-700">${regStr}</strong></span>
                <span>Est. Dorong: <strong class="text-gray-700">${py.estimasiDorong || '-'}</strong></span>
            </div>
            <div class="text-[10px] text-gray-500 flex justify-between items-center mb-1.5">
                <span>PIC (Man Power): <strong class="text-gray-700">${py.inputter || '-'}</strong></span>
            </div>
            <div class="text-[10px] text-gray-500 flex justify-between items-center mt-2 mb-2">
                <span>Status: ${statusLabel}</span>
                <span class="bg-gray-100 px-2 py-0.5 rounded font-bold text-gray-600 border border-gray-200">Tertahan: ${dayCount} Hari</span>
            </div>
            <div class="text-[10px] text-gray-600 bg-gray-50 p-2 rounded border border-gray-200 max-w-full break-words shadow-inner max-h-24 overflow-y-auto">
                <div class="font-bold text-gray-400 mb-1 border-b border-gray-200 pb-1">Remarks:</div>
                ${py.remarksLog && py.remarksLog.length > 0 ? `${lotRemarkPrefix ? `<div class="mb-1 font-bold text-purple-700">${lotRemarkPrefix}</div>` : ''}` + py.remarksLog.map(l => `<div class="mb-1"><span class="font-bold text-purple-700">${l.sender}:</span> ${l.message}</div>`).join('') : `<div>${displayRemark}</div>`}
            </div>
        </div>`;
    }).join('');
    let overlay = document.createElement('div');
    overlay.id = 'py-detail-popup';
    overlay.className = 'fixed inset-0 bg-gray-900/60 z-[10000] flex items-center justify-center p-4 backdrop-blur-sm transition-opacity';
    overlay.innerHTML = `
        <div class="bg-white rounded-xl shadow-2xl w-full max-w-sm overflow-hidden flex flex-col scale-100 transition-transform border border-gray-200">
            <div class="px-4 py-3 border-b border-gray-200 flex justify-between items-center bg-purple-50 shrink-0">
                <div>
                    <h3 class="font-bold text-sm text-purple-900 tracking-tight flex items-center gap-1.5"><i data-lucide="truck" class="w-4 h-4 text-purple-600"></i> Detail Assy Paylater</h3>
                    <p class="text-[10px] text-purple-700 mt-0.5 font-bold">ASSY: <strong class="text-purple-900 text-xs">${assyName}</strong></p>
                </div>
                <button onclick="document.getElementById('py-detail-popup').remove()" class="text-purple-400 hover:text-red-500 hover:bg-white shadow-sm border border-transparent p-1.5 rounded transition"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
            <div class="p-4 max-h-80 overflow-y-auto bg-white flex flex-col gap-1">${listHtml}</div>
        </div>`;
    document.body.appendChild(overlay); window.refreshLucideIcons(overlay);
};

// ==========================================
// AI-WIP COMPATIBILITY ALIASES (Menggantikan Manajemen Review & Komunikasi)
// ==========================================
function initChatListener() {}
function updateChatBadge() {}

window.openChatModal = function() {
    if (typeof window.openAiWipModal === 'function') {
        window.openAiWipModal();
    } else {
        const modal = document.getElementById('chat-modal');
        if (modal) modal.classList.remove('hidden');
    }
};

window.closeChatModal = function() {
    if (typeof window.closeAiWipModal === 'function') {
        window.closeAiWipModal();
    } else {
        const modal = document.getElementById('chat-modal');
        if (modal) modal.classList.add('hidden');
    }
};

// ==========================================
// ==========================================
// 3. INIT & TAB LOGIC + AUTO RESET
// ==========================================

let notesIntervalId = null;
const RANDOM_NOTES = [
    "Pastikan file Master Data (MPP) yang di-upload adalah versi terbaru agar validasi akurat.",
    "Sistem E-WIP secara otomatis melakukan mapping WPP dan menyesuaikan target tanggal STWC.",
    "Dampak Shortage (SH) akan diakumulasi ke seluruh List Assy yang terkait secara presisi.",
    "Fitur Assy Rocket memungkinkan Override STWC khusus untuk list produksi yang mendesak.",
    "Hindari penulisan spasi berlebih pada file Excel untuk mengurangi potensi error pembacaan.",
    "Sinkronisasi Cloud memastikan semua user melihat data yang sama secara Real-Time.",
    "Tips: Gunakan AI-WIP di pojok atas untuk export laporan, cek data siap copy, atau input & close SH lewat chat.",
    "Fitur Delay & Cut-Off secara pintar menyeleksi Assy mana yang masih valid diproduksi."
];

function startLoadingNotes() {
    const skeleton = document.getElementById('loading-notes-skeleton');
    const textEl = document.getElementById('loading-notes-text');
    if(skeleton) skeleton.classList.add('hidden');
    if(textEl) {
        textEl.classList.remove('hidden');
        textEl.innerText = RANDOM_NOTES[Math.floor(Math.random() * RANDOM_NOTES.length)];
        
        notesIntervalId = setInterval(() => {
            textEl.style.opacity = '0'; // Fade out
            setTimeout(() => {
                textEl.innerText = RANDOM_NOTES[Math.floor(Math.random() * RANDOM_NOTES.length)];
                textEl.style.opacity = '1'; // Fade in
            }, 400); 
        }, 7000);
    }
}

function stopLoadingNotes() {
    if(notesIntervalId) clearInterval(notesIntervalId);
}

// ==========================================
// SISTEM SILENT CRUD (BACKGROUND LOADING)
// ==========================================
window.executeSilentCRUD = async function(crudCallback, successMsg, btnElement = null) {
    let origHtml = '';
    if (btnElement) {
        origHtml = btnElement.innerHTML;
        btnElement.disabled = true;
        btnElement.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Memproses...';
        lucide.createIcons();
    }
    showToast("Sedang memproses di latar belakang...", "info");
    
    try {
        await crudCallback();
        
        // Refresh UI otomatis tanpa loading screen
        if(typeof renderShMaterials === 'function') renderShMaterials();
        if(typeof renderPaylaterTable === 'function') renderPaylaterTable();
        if(typeof renderRocketTable === 'function') renderRocketTable();
        if(document.getElementById('view-overview') && !document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard();
        if(document.getElementById('view-report') && !document.getElementById('view-report').classList.contains('hidden')) renderReportWIP();
        if(document.getElementById('view-control') && !document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding();
        
        showToast(successMsg, "success");
    } catch(e) {
        console.error(e);
        showToast("Gagal memproses data: " + e.message, "error");
    } finally {
        if (btnElement) {
            btnElement.disabled = false;
            btnElement.innerHTML = origHtml;
            lucide.createIcons();
        }
    }
};

// ==========================================
// BATCH INPUT SH MATERIAL (WHERE USED KHUSUS)
// ==========================================
window.tempBatchShParts = [];
window.tempBatchShExcelData = [];
window.batchShPeriodOptionsHtml = '';
window._batchShValidateSeq = 0;

function renderShInlineTableProgress(tbodyId, colspan, pct, title, subtitle) {
    const safePct = Math.min(100, Math.max(0, Math.round(pct || 0)));
    safeSetHTML(tbodyId, `
        <tr>
            <td colspan="${colspan}" class="p-8 text-center bg-white">
                <div class="max-w-md mx-auto flex flex-col items-center gap-2.5">
                    <div class="flex items-center justify-between w-full text-xs font-bold text-indigo-700">
                        <span>${title}</span>
                        <span class="font-mono">${safePct}%</span>
                    </div>
                    <div class="w-full h-2.5 bg-gray-200 rounded-full overflow-hidden shadow-inner">
                        <div class="h-full bg-indigo-600 transition-all duration-150 rounded-full" style="width: ${safePct}%"></div>
                    </div>
                    <div class="text-[10px] text-gray-500 font-medium">${subtitle || ''}</div>
                </div>
            </td>
        </tr>
    `);
}

window.openBatchShModal = function() {
    let optHtml = '';
    const shPeriodeList = getAvailableShPeriodeWPP();
    shPeriodeList.forEach(pwKey => {
        let [per, wp] = pwKey.split('_');
        optHtml += `<option value="${pwKey}">${per} - WP ${wp}</option>`;
    });
    window.batchShPeriodOptionsHtml = optHtml;
    
    window.tempBatchShParts = [];
    window.tempBatchShExcelData = [];
    window.tempBatchShValidated = [];
    window._batchShValidateSeq++;
    const fileEl = document.getElementById('sh-batch-excel');
    if (fileEl) fileEl.value = '';
    const bshBanner = document.getElementById('bsh-duplicate-banner');
    if (bshBanner) bshBanner.classList.add('hidden');
    renderBatchShTable();
    
    document.getElementById('sh-batch-input-modal').classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
};
window.closeBatchShModal = function() {
    window._batchShValidateSeq++;
    document.getElementById('sh-batch-input-modal').classList.add('hidden');
};

window.removeBatchShPart = function(id) {
    const target = window.tempBatchShParts.find(p => String(p.id) === String(id));
    if (target) target.validateSeq = (target.validateSeq || 0) + 1;
    window.tempBatchShParts = window.tempBatchShParts.filter(p => String(p.id) !== String(id));
    renderBatchShTable();
};

function getBatchShDuplicateConflicts() {
    const list = window.tempBatchShParts || [];
    const openMap = getOpenShByKeyMap();
    const keyCounts = new Map();
    list.forEach(p => {
        const k = normalizeShPartKey(p.part);
        if (k) keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    });
    const openConflictsById = new Map();
    const intraDupIds = new Set();
    const seenKeys = new Set();
    list.forEach(p => {
        const k = normalizeShPartKey(p.part);
        const matches = findOpenShConflictsForKeys(k, { openMap });
        if (matches.length > 0) openConflictsById.set(String(p.id), matches);
        if (k && (keyCounts.get(k) || 0) > 1) {
            if (seenKeys.has(k)) intraDupIds.add(String(p.id));
            else seenKeys.add(k);
        }
    });
    return { openConflictsById, intraDupIds };
}

window.removeBatchDuplicateOpenParts = function() {
    const list = window.tempBatchShParts || [];
    if (list.length === 0) return;
    const { openConflictsById, intraDupIds } = getBatchShDuplicateConflicts();
    const beforeCount = list.length;
    window.tempBatchShParts = list.filter(p => {
        const sid = String(p.id);
        const blocked = openConflictsById.has(sid) || intraDupIds.has(sid);
        if (blocked) p.validateSeq = (p.validateSeq || 0) + 1;
        return !blocked;
    });
    const removed = beforeCount - window.tempBatchShParts.length;
    renderBatchShTable();
    if (removed > 0) {
        showToast(`${removed} Part duplikat SH OPEN berhasil dihapus dari daftar Batch.`, 'success');
    }
};

window.updateBatchPartCategory = function(id, newCat) {
    const partObj = window.tempBatchShParts.find(p => String(p.id) === String(id));
    if (partObj) partObj.cat = newCat;
};

window.updateBatchPartStart = function(id, newStart) {
    const partObj = window.tempBatchShParts.find(p => String(p.id) === String(id));
    if (!partObj) return;
    partObj.pStart = newStart;
    if (partObj.pStart && partObj.pEnd) {
        validateSingleBatchPart(partObj.id);
    } else {
        partObj.validateSeq = (partObj.validateSeq || 0) + 1;
        partObj.isValidating = false;
        partObj.isValidated = false;
        partObj.errorMsg = '';
        partObj.targetUids = [];
        partObj.totalNeedMaterial = 0;
        partObj.totalCct = 0;
        renderBatchShRowResult(partObj);
        updateBatchShSummary();
    }
};

window.updateBatchPartEnd = function(id, newEnd) {
    const partObj = window.tempBatchShParts.find(p => String(p.id) === String(id));
    if (!partObj) return;
    partObj.pEnd = newEnd;
    if (partObj.pStart && partObj.pEnd) {
        validateSingleBatchPart(partObj.id);
    } else {
        partObj.validateSeq = (partObj.validateSeq || 0) + 1;
        partObj.isValidating = false;
        partObj.isValidated = false;
        partObj.errorMsg = '';
        partObj.targetUids = [];
        partObj.totalNeedMaterial = 0;
        partObj.totalCct = 0;
        renderBatchShRowResult(partObj);
        updateBatchShSummary();
    }
};

function updateBatchShSummary() {
    const list = window.tempBatchShParts || [];
    const bannerEl = document.getElementById('bsh-duplicate-banner');
    const bannerTextEl = document.getElementById('bsh-duplicate-banner-text');

    if (list.length === 0) {
        if (bannerEl) bannerEl.classList.add('hidden');
        safeSetText('bsh-validation-summary', 'Menunggu upload Where Used...');
        return;
    }
    const { openConflictsById, intraDupIds } = getBatchShDuplicateConflicts();
    const dupCount = list.filter(p => openConflictsById.has(String(p.id)) || intraDupIds.has(String(p.id))).length;
    if (bannerEl) {
        if (dupCount > 0) {
            const dupNames = list
                .filter(p => openConflictsById.has(String(p.id)) || intraDupIds.has(String(p.id)))
                .slice(0, 4)
                .map(p => p.part)
                .join(', ');
            if (bannerTextEl) {
                bannerTextEl.textContent = `DITOLAK: ${dupCount} Part masih berstatus SH OPEN / duplikat (${dupNames}${dupCount > 4 ? ', ...' : ''}). Hapus sebelum menyimpan.`;
            }
            bannerEl.classList.remove('hidden');
        } else {
            bannerEl.classList.add('hidden');
        }
    }

    const validatedCount = list.filter(p => p.isValidated).length;
    const validatingCount = list.filter(p => p.isValidating).length;
    const errorCount = list.filter(p => p.errorMsg).length;
    let summary = `${list.length} Part terdeteksi • ${validatedCount}/${list.length} tervalidasi`;
    if (validatingCount > 0) summary += ` • ${validatingCount} sedang memproses...`;
    if (errorCount > 0) summary += ` • ${errorCount} rentang tidak valid`;
    if (dupCount > 0) summary += ` • ${dupCount} duplikat SH OPEN (ditolak)`;
    safeSetText('bsh-validation-summary', summary);
}

function renderBatchShRowResult(p, pct = 0, progLabel = '') {
    const assyEl = document.getElementById(`bsh-res-assy-${p.id}`);
    const needEl = document.getElementById(`bsh-res-need-${p.id}`);
    const cctEl = document.getElementById(`bsh-res-cct-${p.id}`);
    const progEl = document.getElementById(`bsh-res-prog-${p.id}`);
    if (!assyEl || !needEl || !cctEl || !progEl) return;

    if (p.isValidating) {
        const safePct = Math.min(100, Math.max(0, Math.round(pct || 0)));
        assyEl.classList.add('hidden');
        needEl.classList.add('hidden');
        cctEl.classList.add('hidden');
        progEl.classList.remove('hidden');
        progEl.innerHTML = `
            <div class="flex flex-col gap-1 min-w-[180px]">
                <div class="flex items-center justify-between text-[10px] font-bold text-indigo-700">
                    <span>${progLabel || 'Memvalidasi...'}</span>
                    <span class="font-mono">${safePct}%</span>
                </div>
                <div class="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div class="h-full bg-indigo-600 transition-all duration-100 rounded-full" style="width: ${safePct}%"></div>
                </div>
            </div>
        `;
        return;
    }

    progEl.classList.add('hidden');
    progEl.innerHTML = '';
    assyEl.classList.remove('hidden');
    needEl.classList.remove('hidden');
    cctEl.classList.remove('hidden');

    if (p.errorMsg) {
        assyEl.className = 'p-2 text-center font-bold text-red-500 text-[10px]';
        assyEl.textContent = 'Rentang Error';
        needEl.className = 'p-2 text-right font-semibold text-red-400 text-[10px]';
        needEl.textContent = '-';
        cctEl.className = 'p-2 text-right font-semibold text-red-400 text-[10px]';
        cctEl.textContent = '-';
        return;
    }

    if (p.isValidated) {
        assyEl.className = 'p-2 text-center font-bold text-gray-900';
        assyEl.textContent = `${(p.targetUids || []).length} Assy`;
        needEl.className = 'p-2 text-right text-pink-700 font-bold';
        needEl.textContent = Number(p.totalNeedMaterial || 0).toLocaleString();
        cctEl.className = 'p-2 text-right text-red-600 font-bold';
        cctEl.textContent = Number(p.totalCct || 0).toLocaleString();
    } else {
        assyEl.className = 'p-2 text-center text-gray-400 text-[10px] italic';
        assyEl.textContent = 'Pilih Rentang';
        needEl.className = 'p-2 text-right text-gray-300 font-medium';
        needEl.textContent = '-';
        cctEl.className = 'p-2 text-right text-gray-300 font-medium';
        cctEl.textContent = '-';
    }
}

function renderBatchShTable() {
    if (!Array.isArray(window.tempBatchShParts) || window.tempBatchShParts.length === 0) {
        safeSetHTML('bsh-validation-tbody', '<tr><td colspan="8" class="text-center p-8 text-gray-400 font-medium">Upload file Where Used di atas untuk mendeteksi daftar Part otomatis, lalu pilih Kategori dan Rentang langsung di tabel ini.</td></tr>');
        updateBatchShSummary();
        return;
    }
    const cats = ['Terminal', 'Accessories', 'Wire', 'Tube', 'Lain-lain'];
    const baseOpts = window.batchShPeriodOptionsHtml || '';
    const { openConflictsById, intraDupIds } = getBatchShDuplicateConflicts();
    const html = window.tempBatchShParts.map(p => {
        const catOpts = cats.map(c => `<option value="${c}" ${p.cat === c ? 'selected' : ''}>${c}</option>`).join('');
        const startOpts = `<option value="" ${!p.pStart ? 'selected' : ''} disabled>- Pilih Awal -</option>` + baseOpts;
        const endOpts = `<option value="" ${!p.pEnd ? 'selected' : ''} disabled>- Pilih Akhir -</option>` + baseOpts + `<option value="Sekarang" class="font-bold text-sky-600">Sekarang</option>`;
        const assyInfo = p.assyCount ? `<span class="text-[10px] font-medium text-gray-400 ml-1">(${p.assyCount} Assy WU)</span>` : '';
        const openMatches = openConflictsById.get(String(p.id)) || [];
        const isIntraDup = intraDupIds.has(String(p.id));
        const isBlocked = openMatches.length > 0 || isIntraDup;
        const rowBg = isBlocked
            ? 'bg-red-50/90 hover:bg-red-100/80 border-l-4 border-l-red-500'
            : 'hover:bg-gray-50/80';
        let dupBadge = '';
        if (openMatches.length > 0) {
            const firstMatch = openMatches[0];
            dupBadge = `<span class="inline-flex items-center gap-1 bg-red-600 text-white px-1.5 py-0.5 rounded text-[9px] font-black ml-1.5" title="Sudah ada SH OPEN sejak ${escapeShChatHtml(firstMatch.tanggalSH || '-')} oleh ${escapeShChatHtml(firstMatch.inputter || 'Sistem')}">SH OPEN (Ditolak)</span>`;
        } else if (isIntraDup) {
            dupBadge = `<span class="inline-flex items-center gap-1 bg-amber-600 text-white px-1.5 py-0.5 rounded text-[9px] font-black ml-1.5">Duplikat List</span>`;
        }

        return `
        <tr id="bsh-row-${p.id}" class="border-b border-gray-100 ${rowBg}">
            <td class="p-2 text-center">
                <button onclick="removeBatchShPart('${p.id}')" title="Hapus Part" class="text-red-500 hover:bg-red-50 p-1 rounded transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
            </td>
            <td class="p-2 font-bold ${isBlocked ? 'text-red-800' : 'text-gray-800'} whitespace-nowrap">${escapeShChatHtml(p.part)}${assyInfo}${dupBadge}</td>
            <td class="p-2">
                <select onchange="updateBatchPartCategory('${p.id}', this.value)" class="w-full text-[11px] border border-gray-200 rounded px-2 py-1 bg-white text-gray-700 font-semibold focus:border-indigo-500 outline-none">${catOpts}</select>
            </td>
            <td class="p-2">
                <select data-bsh-start="${p.id}" onchange="updateBatchPartStart('${p.id}', this.value)" class="w-full text-[11px] border border-gray-200 rounded px-2 py-1 bg-white text-indigo-700 font-semibold focus:border-indigo-500 outline-none">${startOpts}</select>
            </td>
            <td class="p-2">
                <select data-bsh-end="${p.id}" onchange="updateBatchPartEnd('${p.id}', this.value)" class="w-full text-[11px] border border-gray-200 rounded px-2 py-1 bg-white text-indigo-700 font-semibold focus:border-indigo-500 outline-none">${endOpts}</select>
            </td>
            <td id="bsh-res-assy-${p.id}" class="p-2 text-center text-gray-400 text-[10px] italic">Pilih Rentang</td>
            <td id="bsh-res-need-${p.id}" class="p-2 text-right text-gray-300 font-medium">-</td>
            <td id="bsh-res-cct-${p.id}" class="p-2 text-right text-gray-300 font-medium">-</td>
            <td colspan="3" id="bsh-res-prog-${p.id}" class="p-2 hidden"></td>
        </tr>`;
    }).join('');

    safeSetHTML('bsh-validation-tbody', html);
    window.tempBatchShParts.forEach(p => {
        const sEl = document.querySelector(`select[data-bsh-start="${p.id}"]`);
        const eEl = document.querySelector(`select[data-bsh-end="${p.id}"]`);
        if (sEl && p.pStart) sEl.value = p.pStart;
        if (eEl && p.pEnd) eEl.value = p.pEnd;
        renderBatchShRowResult(p);
    });
    updateBatchShSummary();
    if (window.lucide) lucide.createIcons();
}

async function validateSingleBatchPart(id) {
    const partObj = window.tempBatchShParts.find(p => String(p.id) === String(id));
    if (!partObj || !partObj.pStart || !partObj.pEnd) return false;

    const shPeriodeList = getAvailableShPeriodeWPP();
    const findIdx = (val) => {
        let v = String(val).trim();
        let idx = shPeriodeList.indexOf(v);
        if (idx === -1 && !v.includes('_')) idx = shPeriodeList.findIndex(k => k.startsWith(v));
        return idx;
    };

    const sIdx = findIdx(partObj.pStart);
    let validKeys = [];
    if (partObj.pEnd === 'Sekarang') {
        if (sIdx === -1) {
            partObj.validateSeq = (partObj.validateSeq || 0) + 1;
            partObj.isValidating = false;
            partObj.isValidated = false;
            partObj.errorMsg = 'Rentang awal tidak valid';
            renderBatchShRowResult(partObj);
            updateBatchShSummary();
            showToast(`Rentang awal part [${partObj.part}] tidak valid.`, "warning");
            return false;
        }
        validKeys = shPeriodeList.slice(sIdx);
    } else {
        const eIdx = findIdx(partObj.pEnd);
        if (sIdx === -1 || eIdx === -1 || sIdx > eIdx) {
            partObj.validateSeq = (partObj.validateSeq || 0) + 1;
            partObj.isValidating = false;
            partObj.isValidated = false;
            partObj.errorMsg = 'Rentang tidak valid (Awal > Akhir)';
            renderBatchShRowResult(partObj);
            updateBatchShSummary();
            showToast(`Rentang periode part [${partObj.part}] tidak valid (Awal > Akhir).`, "warning");
            return false;
        }
        validKeys = shPeriodeList.slice(sIdx, eIdx + 1);
    }

    const rowSeq = (partObj.validateSeq || 0) + 1;
    partObj.validateSeq = rowSeq;
    const modalSeq = window._batchShValidateSeq;

    partObj.isValidating = true;
    partObj.isValidated = false;
    partObj.errorMsg = '';
    partObj.targetUids = [];
    partObj.totalNeedMaterial = 0;
    partObj.totalCct = 0;

    const totalMaster = globalMasterData.length;
    renderBatchShRowResult(partObj, 5, 'Memindai DB...');
    updateBatchShSummary();
    await new Promise(r => setTimeout(r, 0));
    if (rowSeq !== partObj.validateSeq || modalSeq !== window._batchShValidateSeq) return false;

    const validKeySet = new Set(validKeys);
    const relevantAssySet = new Set(partObj.relevantAssys || []);
    const usageMap = partObj.usageMap || {};
    const wipMap = new Map();
    globalWipData.forEach(w => wipMap.set(w._uid, w));

    let totalCct = 0;
    let totalNeed = 0;
    const uids = [];
    const chunkSize = 1500;

    for (let mIdx = 0; mIdx < totalMaster; mIdx += chunkSize) {
        if (rowSeq !== partObj.validateSeq || modalSeq !== window._batchShValidateSeq) return false;
        const end = Math.min(mIdx + chunkSize, totalMaster);
        for (let j = mIdx; j < end; j++) {
            const m = globalMasterData[j];
            if (m._status === 'CLOSED') continue;
            const cleanA = superCleanAssy(m.ASSY);
            if (!relevantAssySet.has(cleanA)) continue;
            const mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
            if (!validKeySet.has(mPwKey)) continue;

            const w = wipMap.get(m._uid);
            totalCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));
            const usage = usageMap[cleanA] || 1;
            totalNeed += parseFloat(m['QTY'] || 0) * usage;
            uids.push(m._uid);
        }

        const pct = totalMaster > 0 ? Math.min(99, Math.round((end / totalMaster) * 100)) : 100;
        renderBatchShRowResult(partObj, pct, `${end.toLocaleString('id-ID')} / ${totalMaster.toLocaleString('id-ID')}`);
        await new Promise(r => setTimeout(r, 0));
    }

    if (rowSeq !== partObj.validateSeq || modalSeq !== window._batchShValidateSeq) return false;

    partObj.targetUids = uids;
    partObj.totalNeedMaterial = totalNeed;
    partObj.totalCct = totalCct;
    partObj.isValidating = false;
    partObj.isValidated = true;
    partObj.errorMsg = '';

    renderBatchShRowResult(partObj);
    updateBatchShSummary();
    return true;
}

window.handleBatchShExcel = async function(event) {
    let file = event.target.files[0];
    if(!file) return;
    const parseSeq = ++window._batchShValidateSeq;
    renderShInlineTableProgress('bsh-validation-tbody', 8, 15, 'Membaca File Where Used...', `Memproses ${file.name}...`);
    safeSetText('bsh-validation-summary', `Membaca ${file.name}...`);
    await new Promise(r => setTimeout(r, 0));
    if (parseSeq !== window._batchShValidateSeq) return;

    try {
        let fileObj = await readExcelFile(file);
        if (parseSeq !== window._batchShValidateSeq) return;

        renderShInlineTableProgress('bsh-validation-tbody', 8, 55, 'Mengekstrak Data Where Used...', 'Mendeteksi Item Id / Part No, Assy No & Bom Qty...');
        await new Promise(r => setTimeout(r, 0));
        if (parseSeq !== window._batchShValidateSeq) return;

        let parsed = parseExcelToSheetRows(fileObj.data, file.name);
        let jsonData = parsed.rows || [];
        if (jsonData.length === 0) {
            renderBatchShTable();
            showToast("File kosong atau format tidak dikenali.", "error");
            return;
        }

        const metaInfo = extractWhereUsedMetadata(jsonData);
        let partIdx = -1, assyIdx = -1, qtyIdx = -1, nameIdx = -1;
        let customerIdx = -1, routingIdx = -1, statusIdx = -1, remarksIdx = -1;
        let startRow = -1;

        for(let r=0; r<Math.min(40, jsonData.length); r++) {
            let row = jsonData[r]; if(!row) continue;
            let pIdx = -1, aIdx = -1, qIdx = -1, nIdx = -1;
            let cIdx = -1, rtIdx = -1, stIdx = -1, rmIdx = -1;

            for(let c=0; c<row.length; c++) {
                let val = String(row[c] || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
                if(!val) continue;
                if(pIdx === -1 && (val === 'ITEMID' || val === 'PARTNO' || val === 'PARTID' || val === 'ITEMCODE' || val === 'ITEMNO' || val === 'COMPONENTITEM' || val.includes('ITEMID') || val.includes('PARTNO'))) pIdx = c;
                if(aIdx === -1 && (val === 'ASSYNO' || val === 'ASSY' || val === 'ASSYNUMBER' || val === 'ASSYCODE' || val.includes('ASSYNO'))) aIdx = c;
                if(qIdx === -1 && (val === 'BOMQTY' || val === 'QTY' || val === 'USAGE' || val === 'USAGEQTY' || val === 'QTYUSAGE' || val === 'NEEDQTY' || val === 'QUANTITY' || val.includes('BOMQTY'))) qIdx = c;
                if(nIdx === -1 && (val === 'COMPONENTNAME' || val === 'ITEMNAME' || val === 'PARTNAME' || val === 'MATERIALNAME' || val === 'DESC' || val === 'DESCRIPTION')) nIdx = c;
                if(cIdx === -1 && (val === 'CUSTOMER' || val === 'CUST')) cIdx = c;
                if(rtIdx === -1 && val === 'ROUTING') rtIdx = c;
                if(stIdx === -1 && val === 'STATUS') stIdx = c;
                if(rmIdx === -1 && (val === 'REMARKS' || val === 'REMARK')) rmIdx = c;
            }
            if(aIdx !== -1 && qIdx !== -1 && (pIdx !== -1 || metaInfo.partNo)) {
                partIdx = pIdx; assyIdx = aIdx; qtyIdx = qIdx; nameIdx = nIdx;
                customerIdx = cIdx; routingIdx = rtIdx; statusIdx = stIdx; remarksIdx = rmIdx;
                startRow = r + 1;
                break;
            }
        }
        
        if(startRow !== -1) {
            window.tempBatchShExcelData = [];
            const partInfoMap = new Map();

            for(let i=startRow; i<jsonData.length; i++) {
                let row = jsonData[i];
                if(!row) continue;
                let partVal = partIdx !== -1 ? String(row[partIdx] ?? '').trim() : (metaInfo.partNo || '');
                let assyRaw = String(row[assyIdx] ?? '').trim();
                if(!partVal || !assyRaw) continue;
                let cleanAssy = superCleanAssy(assyRaw);
                if(!cleanAssy) continue;

                let rawQtyStr = String(row[qtyIdx] ?? '').trim().replace(',', '.');
                let parsedUsage = parseFloat(rawQtyStr);
                let usageVal = (!isNaN(parsedUsage) && parsedUsage > 0) ? parsedUsage : 1;

                let compNameVal = nameIdx !== -1 ? String(row[nameIdx] ?? '').trim() : (metaInfo.componentName || '');

                window.tempBatchShExcelData.push({
                    part: partVal,
                    assy: cleanAssy,
                    rawAssy: assyRaw,
                    usage: usageVal,
                    componentName: compNameVal,
                    customer: customerIdx !== -1 ? String(row[customerIdx] ?? '').trim() : '',
                    routing: routingIdx !== -1 ? String(row[routingIdx] ?? '').trim() : '',
                    status: statusIdx !== -1 ? String(row[statusIdx] ?? '').trim() : '',
                    remarks: remarksIdx !== -1 ? String(row[remarksIdx] ?? '').trim() : ''
                });

                const partKey = partVal.toUpperCase();
                if (!partInfoMap.has(partKey)) {
                    const detectedCat = compNameVal
                        ? mapShCategoryFromName(compNameVal)
                        : (metaInfo.category || 'Lain-lain');
                    partInfoMap.set(partKey, {
                        part: partVal,
                        cat: detectedCat,
                        assySet: new Set([cleanAssy]),
                        usageMap: { [cleanAssy]: usageVal }
                    });
                } else {
                    const info = partInfoMap.get(partKey);
                    info.assySet.add(cleanAssy);
                    info.usageMap[cleanAssy] = usageVal;
                }
            }

            if (window.tempBatchShExcelData.length === 0) {
                window.tempBatchShParts = [];
                renderBatchShTable();
                showToast("Header ditemukan, tetapi tidak ada baris data Part / Assy yang valid.", "warning");
                return;
            }

            renderShInlineTableProgress('bsh-validation-tbody', 8, 95, 'Menyiapkan Tabel Validasi...', `Menampilkan ${partInfoMap.size} Part ke tabel...`);
            await new Promise(r => setTimeout(r, 0));
            if (parseSeq !== window._batchShValidateSeq) return;

            const shPeriodeList = getAvailableShPeriodeWPP();
            const defaultStart = shPeriodeList.length > 0 ? shPeriodeList[0] : '';
            const defaultEnd = defaultStart ? 'Sekarang' : '';
            if (!window.batchShPeriodOptionsHtml && shPeriodeList.length > 0) {
                window.batchShPeriodOptionsHtml = shPeriodeList.map(pwKey => {
                    const [per, wp] = pwKey.split('_');
                    return `<option value="${pwKey}">${per} - WP ${wp}</option>`;
                }).join('');
            }

            const baseId = Date.now() * 1000;
            let idxCounter = 0;

            window.tempBatchShParts = Array.from(partInfoMap.values()).map(info => ({
                id: baseId + (idxCounter++),
                part: info.part,
                cat: info.cat,
                pStart: defaultStart,
                pEnd: defaultEnd,
                assyCount: info.assySet.size,
                relevantAssys: Array.from(info.assySet),
                usageMap: info.usageMap,
                targetUids: [],
                totalNeedMaterial: 0,
                totalCct: 0,
                isValidated: false,
                isValidating: Boolean(defaultStart && defaultEnd),
                validateSeq: 0,
                errorMsg: '',
                autoParsed: true
            }));

            renderBatchShTable();
            const { openConflictsById } = getBatchShDuplicateConflicts();
            if (defaultStart && defaultEnd) {
                await validateBatchPartsBulk(window.tempBatchShParts, parseSeq, () => window._batchShValidateSeq, 'bsh');
                if (openConflictsById.size > 0) {
                    showToast(`Terdeteksi ${openConflictsById.size} Part masih berstatus SH OPEN (ditolak). Hapus Part duplikat sebelum menyimpan.`, "error");
                } else {
                    showToast(`Berhasil ekstrak ${window.tempBatchShParts.length} Part (${window.tempBatchShExcelData.length} baris) & validasi otomatis selesai!`, "success");
                }
            } else {
                if (openConflictsById.size > 0) {
                    showToast(`Terdeteksi ${openConflictsById.size} Part masih berstatus SH OPEN (ditolak). Hapus Part duplikat sebelum menyimpan.`, "error");
                } else {
                    showToast(`Berhasil ekstrak ${window.tempBatchShParts.length} Part (${window.tempBatchShExcelData.length} baris). Pilih Kategori & Rentang langsung di tabel!`, "success");
                }
            }
        } else {
            window.tempBatchShParts = [];
            renderBatchShTable();
            showToast("Format Excel salah. Wajib memiliki kolom Item Id / Part No, Assy No, dan Bom Qty / Usage.", "error");
        }
    } catch(e) {
        console.error('Batch SH parse error:', e);
        renderBatchShTable();
        showToast("Gagal membaca Excel.", "error");
    }
};

async function validateBatchPartsBulk(partsList, parseSeq, getSeqFn, prefix = 'bsh') {
    if (!Array.isArray(partsList) || partsList.length === 0) return;
    const shPeriodeList = getAvailableShPeriodeWPP();
    const wipMap = new Map();
    globalWipData.forEach(w => wipMap.set(w._uid, w));

    const masterOpenByAssy = new Map();
    const totalMaster = globalMasterData.length;
    for (let i = 0; i < totalMaster; i++) {
        const m = globalMasterData[i];
        if (!m || m._status === 'CLOSED') continue;
        const cleanA = superCleanAssy(m.ASSY);
        if (!cleanA) continue;
        if (!masterOpenByAssy.has(cleanA)) masterOpenByAssy.set(cleanA, []);
        masterOpenByAssy.get(cleanA).push(m);
    }

    const findIdx = (val) => {
        const v = String(val).trim();
        let idx = shPeriodeList.indexOf(v);
        if (idx === -1 && !v.includes('_')) idx = shPeriodeList.findIndex(k => k.startsWith(v));
        return idx;
    };

    for (let idx = 0; idx < partsList.length; idx++) {
        if (parseSeq !== getSeqFn()) return;
        const partObj = partsList[idx];
        if (!partObj.pStart || !partObj.pEnd) {
            partObj.isValidating = false;
            partObj.isValidated = false;
            continue;
        }
        const sIdx = findIdx(partObj.pStart);
        let validKeys = [];
        if (partObj.pEnd === 'Sekarang') {
            if (sIdx === -1) {
                partObj.isValidating = false;
                partObj.isValidated = false;
                partObj.errorMsg = 'Rentang awal tidak valid';
                if (prefix === 'nwu') renderNoWuShRowResult(partObj);
                else renderBatchShRowResult(partObj);
                continue;
            }
            validKeys = shPeriodeList.slice(sIdx);
        } else {
            const eIdx = findIdx(partObj.pEnd);
            if (sIdx === -1 || eIdx === -1 || sIdx > eIdx) {
                partObj.isValidating = false;
                partObj.isValidated = false;
                partObj.errorMsg = 'Rentang tidak valid (Awal > Akhir)';
                if (prefix === 'nwu') renderNoWuShRowResult(partObj);
                else renderBatchShRowResult(partObj);
                continue;
            }
            validKeys = shPeriodeList.slice(sIdx, eIdx + 1);
        }

        const validKeySet = new Set(validKeys);
        const usageMap = partObj.usageMap || {};
        const assys = partObj.relevantAssys || [];
        let totalCct = 0;
        let totalNeed = 0;
        const uids = [];

        for (let a = 0; a < assys.length; a++) {
            const cleanA = assys[a];
            const matches = masterOpenByAssy.get(cleanA);
            if (!matches) continue;
            const usage = usageMap[cleanA] || 1;
            for (let k = 0; k < matches.length; k++) {
                const m = matches[k];
                const mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
                if (!validKeySet.has(mPwKey)) continue;
                const w = wipMap.get(m._uid);
                totalCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));
                totalNeed += parseFloat(m['QTY'] || 0) * usage;
                uids.push(m._uid);
            }
        }

        partObj.targetUids = uids;
        partObj.totalNeedMaterial = totalNeed;
        partObj.totalCct = totalCct;
        partObj.isValidating = false;
        partObj.isValidated = true;
        partObj.errorMsg = '';
        if (prefix === 'nwu') renderNoWuShRowResult(partObj);
        else renderBatchShRowResult(partObj);

        if ((idx + 1) % 25 === 0) {
            if (prefix === 'nwu') updateNoWuShSummary();
            else updateBatchShSummary();
            await new Promise(r => setTimeout(r, 0));
        }
    }
    if (prefix === 'nwu') updateNoWuShSummary();
    else updateBatchShSummary();
}

window.confirmBatchSh = async function() {
    if (!Array.isArray(window.tempBatchShParts) || window.tempBatchShParts.length === 0) {
        showToast("Upload file Where Used terlebih dahulu!", "warning");
        return;
    }

    const { openConflictsById, intraDupIds } = getBatchShDuplicateConflicts();
    if (openConflictsById.size > 0 || intraDupIds.size > 0) {
        renderBatchShTable();
        const conflictNames = window.tempBatchShParts
            .filter(p => openConflictsById.has(String(p.id)) || intraDupIds.has(String(p.id)))
            .map(p => p.part);
        showToast(`DITOLAK: ${conflictNames.length} Part masih berstatus SH OPEN / duplikat (${conflictNames.slice(0, 3).join(', ')}${conflictNames.length > 3 ? '...' : ''}). Hapus Part duplikat terlebih dahulu!`, "error");
        return;
    }

    const missingParts = window.tempBatchShParts.filter(p => !p.pStart || !p.pEnd).map(p => p.part);
    if (missingParts.length > 0) {
        showToast(`Lengkapi Rentang Awal & Akhir untuk: ${missingParts.slice(0, 3).join(', ')}${missingParts.length > 3 ? '...' : ''}`, "warning");
        return;
    }

    const invalidParts = window.tempBatchShParts.filter(p => p.errorMsg).map(p => p.part);
    if (invalidParts.length > 0) {
        showToast(`Perbaiki rentang tidak valid untuk: ${invalidParts.slice(0, 3).join(', ')}`, "warning");
        return;
    }

    let btn = document.getElementById('btn-save-batch-sh');
    for (const p of window.tempBatchShParts) {
        if (!p.isValidated || p.isValidating) {
            const ok = await validateSingleBatchPart(p.id);
            if (!ok) return;
        }
    }

    const postCheck = getBatchShDuplicateConflicts();
    if (postCheck.openConflictsById.size > 0 || postCheck.intraDupIds.size > 0) {
        renderBatchShTable();
        showToast("DITOLAK: Terdapat Part yang sudah berstatus SH OPEN di sistem. Hapus Part duplikat terlebih dahulu!", "error");
        return;
    }
    
    let dateToday = getTodayDateStr().split('-').reverse().join('-');
    const baseBatchId = Date.now() * 1000;
    const compNameByPart = new Map();
    (window.tempBatchShExcelData || []).forEach(r => {
        if (r && r.part && r.componentName && !compNameByPart.has(r.part.toUpperCase())) {
            compNameByPart.set(r.part.toUpperCase(), r.componentName);
        }
    });
    const wuEntriesToSave = [];

    window.tempBatchShParts.forEach((p, idx) => {
        globalShMaterials.push({
            partName: p.part,
            type: p.cat,
            itemId: p.part,
            startPeriod: p.pStart,
            endPeriod: p.pEnd,
            targetUids: p.targetUids || [],
            affectedAssys: p.relevantAssys || [],
            assyUsageMap: p.usageMap || {},
            totalNeedMaterial: p.totalNeedMaterial || 0,
            totalCct: p.totalCct || 0,
            tanggalSH: dateToday,
            estimasiKedatangan: null,
            remarks: null,
            id: baseBatchId + idx,
            tanggalKedatangan: null,
            inputter: activeUserPin ? AUTH_PROFILES[activeUserPin] : 'Sistem'
        });
        wuEntriesToSave.push({
            part: p.part,
            category: p.cat,
            componentName: compNameByPart.get(String(p.part).toUpperCase()) || '',
            usageMap: p.usageMap || {},
            assys: p.relevantAssys || []
        });
    });

    await executeSilentCRUD(async () => {
        await persistShMaterialsSafely(null, 'Data SH (Batch) ditambahkan');
        if (wuEntriesToSave.length > 0 && typeof upsertWhereUsedEntries === 'function') {
            upsertWhereUsedEntries(wuEntriesToSave, { changeLabel: 'Auto-simpan Where-Used dari Batch SH' });
        }
    }, "Batch Shortage Berhasil Disimpan!", btn);
    closeBatchShModal();
};

// ==========================================
// BATCH CONFIRM KEDATANGAN SH
// ==========================================
window.tempBatchConfirmList = [];

window.openBatchConfirmModal = function() {
    document.getElementById('bc-manual-input').value = '';
    document.getElementById('bc-date-input').value = getTodayDateStr();
    safeSetHTML('bc-validation-tbody', '<tr><td colspan="3" class="text-center p-8 text-gray-400 font-medium">Paste data material yang datang lalu klik Validasi.</td></tr>');
    window.tempBatchConfirmList = [];
    document.getElementById('sh-batch-confirm-modal').classList.remove('hidden');
};
window.closeBatchConfirmModal = function() { document.getElementById('sh-batch-confirm-modal').classList.add('hidden'); };

window.validateBatchConfirm = function() {
    let text = document.getElementById('bc-manual-input').value.trim();
    if(!text) { showToast("List material kosong!", "warning"); return; }
    
    let lines = text.split('\n').map(l => l.trim()).filter(l => l !== '');
    window.tempBatchConfirmList = [];
    
    lines.forEach(line => {
        let matches = globalShMaterials.filter(sh => sh.tanggalKedatangan === null && (sh.partName.toUpperCase().includes(line.toUpperCase()) || sh.itemId.toUpperCase().includes(line.toUpperCase())));
        window.tempBatchConfirmList.push({ pasted: line, matches: matches, selectedId: matches.length === 1 ? matches[0].id : '' });
    });

    let html = window.tempBatchConfirmList.map((item, idx) => {
        let selectHtml = '';
        if(item.matches.length === 0) selectHtml = `<span class="text-[10px] text-red-500 font-bold">Tidak ditemukan di sistem.</span>`;
        else if(item.matches.length === 1) selectHtml = `<span class="text-[10px] text-emerald-600 font-bold"><i data-lucide="check" class="w-3 h-3 inline"></i> ${item.matches[0].partName}</span>`;
        else {
            let opts = `<option value="">-- Pilih Material Yang Sesuai --</option>` + item.matches.map(m => `<option value="${m.id}">${m.partName}</option>`).join('');
            selectHtml = `<select class="w-full text-[10px] border border-gray-300 p-1 rounded focus:border-sky-500" onchange="window.tempBatchConfirmList[${idx}].selectedId = parseInt(this.value)">${opts}</select>`;
        }
        
        return `
        <tr class="border-b border-gray-100 hover:bg-gray-50">
            <td class="p-2 text-center"><button onclick="this.parentElement.parentElement.remove(); window.tempBatchConfirmList.splice(${idx}, 1);" class="text-red-500 hover:bg-red-50 p-1 rounded"><i data-lucide="trash-2" class="w-4 h-4"></i></button></td>
            <td class="p-2 text-gray-800 font-mono text-[10px]">${item.pasted}</td>
            <td class="p-2">${selectHtml}</td>
        </tr>`;
    }).join('');
    safeSetHTML('bc-validation-tbody', html); lucide.createIcons();
};

window.executeBatchConfirm = async function() {
    let confDate = document.getElementById('bc-date-input').value;
    if(!confDate) { showToast("Tanggal Kedatangan wajib diisi!", "warning"); return; }
    let formattedDate = confDate.split('-').reverse().join('-');
    
    const prevStates = [];
    window.tempBatchConfirmList.forEach(item => {
        if(item.selectedId) {
            let sh = globalShMaterials.find(x => String(x.id) === String(item.selectedId));
            if(sh) {
                prevStates.push({
                    sh,
                    tanggalKedatangan: sh.tanggalKedatangan,
                    picClosed: sh.picClosed
                });
                sh.tanggalKedatangan = formattedDate;
                sh.picClosed = activeUserPin ? AUTH_PROFILES[activeUserPin] : 'Sistem';
            }
        }
    });

    const updatedCount = prevStates.length;
    if(updatedCount === 0) { showToast("Tidak ada material yang divalidasi.", "warning"); return; }

    // Tutup modal batch seketika agar user bisa langsung meninggalkan layar
    closeBatchConfirmModal();
    try { if (typeof renderShMaterials === 'function') renderShMaterials(); } catch (e) {}

    const progressToast = createProgressToast({
        title: `Konfirmasi Kedatangan (${updatedCount} Material SH)`,
        subtitle: 'Proses berjalan di latar belakang — Anda dapat meninggalkan layar ini.',
        initialStage: 'Menyelaraskan data Cloud...'
    });

    let cloudCommitted = false;
    let settled = false;
    try {
        progressToast.setProgress(24, 'Menyelaraskan data SH dengan Cloud...');
        await persistShMaterialsSafely((pct) => {
            progressToast.setProgress(35 + Math.round((pct || 0) * 0.55), 'Menyimpan kedatangan ke Cloud...');
        }, 'Kedatangan Material SH dikonfirmasi');
        cloudCommitted = true;

        progressToast.setProgress(95, 'Menyegarkan tampilan dashboard...');
        try { if (typeof renderShMaterials === 'function') renderShMaterials(); } catch (uiErr) { console.warn('Render SH warning:', uiErr); }
        try { if (document.getElementById('view-overview') && !document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard(); } catch (uiErr) { console.warn('Render overview warning:', uiErr); }
        try { if (document.getElementById('view-report') && !document.getElementById('view-report').classList.contains('hidden')) renderReportWIP(); } catch (uiErr) { console.warn('Render report warning:', uiErr); }
        try { if (document.getElementById('view-control') && !document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding(); } catch (uiErr) { console.warn('Render control warning:', uiErr); }

        settled = true;
        progressToast.complete(
            `${updatedCount} Material SH Berhasil Ditutup!`,
            `Kedatangan (${formattedDate}) tersimpan & seluruh tampilan telah diperbarui.`
        );
    } catch (e) {
        console.error(e);
        if (!cloudCommitted) {
            prevStates.forEach(st => {
                st.sh.tanggalKedatangan = st.tanggalKedatangan;
                st.sh.picClosed = st.picClosed;
            });
            try { if (typeof renderShMaterials === 'function') renderShMaterials(); } catch (err) {}
            settled = true;
            progressToast.fail(
                'Gagal Konfirmasi Kedatangan SH',
                (e && e.message) ? e.message : 'Koneksi ke Cloud terganggu. Silakan coba lagi.'
            );
        } else {
            settled = true;
            progressToast.complete(
                `${updatedCount} Material SH Berhasil Ditutup!`,
                `Kedatangan (${formattedDate}) telah tersimpan.`
            );
        }
    } finally {
        if (!settled && progressToast && !progressToast.isFinished()) {
            progressToast.complete(
                `${updatedCount} Material SH Berhasil Ditutup!`,
                `Kedatangan (${formattedDate}) telah diproses.`
            );
        }
    }
};

// ==========================================
// FITUR REFRESH ALL OPEN SH (Tarik CCT Baru)
// ==========================================
window.refreshAllOpenShImpact = async function() {
    if(!confirm("Fitur ini akan menyinkronkan ulang data WIP terdampak untuk SELURUH Shortage berstatus OPEN dengan file Where Used asal mereka. Lanjutkan?")) return;
    let updated = 0;
    
    await executeSilentCRUD(async () => {
        let wipMapTemp = new Map(); globalWipData.forEach(w => wipMapTemp.set(w._uid, w));
        const shPeriodeList = getAvailableShPeriodeWPP();
        let findIdx = (val) => {
            let v = String(val).trim();
            let idx = shPeriodeList.indexOf(v);
            if(idx === -1 && !v.includes('_')) idx = shPeriodeList.findIndex(k => k.startsWith(v));
            return idx;
        };

        globalShMaterials.forEach(sh => {
            if(sh.tanggalKedatangan === null) {
                let startIndex = findIdx(sh.startPeriod);
                let validPwKeys = [];
                if (sh.endPeriod === 'Sekarang') {
                    if(startIndex !== -1) validPwKeys = shPeriodeList.slice(startIndex);
                } else {
                    let endIndex = findIdx(sh.endPeriod);
                    if(startIndex !== -1 && endIndex !== -1) validPwKeys = shPeriodeList.slice(startIndex, endIndex + 1);
                }
                
                if(validPwKeys.length > 0) {
                    let newActiveUids = globalMasterData.filter(m => {
                        if (m._status === 'CLOSED') return false;
                        let mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
                        return validPwKeys.includes(mPwKey) && sh.affectedAssys.includes(superCleanAssy(m.ASSY));
                    }).map(m => m._uid);
                    
                    let newCct = 0; let newNeed = 0;
                    newActiveUids.forEach(uid => {
                        let m = globalMasterData.find(x => x._uid === uid);
                        if(m) {
                            let w = wipMapTemp.get(uid);
                            newCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));
                            let cleanA = superCleanAssy(m.ASSY);
                            let usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
                            newNeed += parseFloat(m['QTY'] || 0) * usage;
                        }
                    });
                    sh.targetUids = newActiveUids; sh.totalCct = newCct; sh.totalNeedMaterial = newNeed;
                    updated++;
                }
            }
        });
        await persistShMaterialsSafely(null, 'List Assy terdampak SH disinkronkan');
    }, `Sinkronisasi Massal ${updated} SH Berhasil!`, null);
};

window.onload = async function() {
    applyNavTabClasses(window.currentActiveTab || 'overview');
    if (typeof window.updateGreetings === 'function') window.updateGreetings();
    if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
    window.setStartupLoginSyncStatus('loading', 'Menyinkronkan data dari server...');
    const startupPinEl = document.getElementById('startup-pin-input');
    if (startupPinEl && !hasCompletedInitialGate) {
        setTimeout(() => startupPinEl.focus(), 120);
    }
    if (typeof Chart !== 'undefined' && typeof ChartDataLabels !== 'undefined') {
        Chart.register(ChartDataLabels);
        Chart.defaults.set('plugins.datalabels', { display: false });
    }

    const overlay = document.getElementById('loading-overlay'); 
    if(overlay) overlay.classList.remove('hidden');
    
    // Atur progress awal
    setLoaderState('Inisialisasi Sistem...', 'Menyiapkan modul aplikasi', 5, 'Starting...');
    setTimeout(startLoadingNotes, 1500);

    if (!isFirebaseActive) {
        setLoaderState('Memuat SDK Cloud...', 'Menghubungkan ke server cadangan Firebase', 8, 'Fallback CDN');
        await ensureFirebaseSDKLoaded();
    }

    if (!isFirebaseActive) {
        stopLoadingNotes();
        window.setStartupLoginSyncStatus('error', 'Koneksi server gagal — Anda dapat mencoba mode offline');
        if (overlay) overlay.classList.remove('hidden'); // Paksa overlay tetap muncul
        
        safeSetHTML('loading-notes-text', '<span class="text-red-400 font-bold">Koneksi Terputus / Sangat Lambat!</span>');
        const notesTextEl = document.getElementById('loading-notes-text');
        if (notesTextEl) notesTextEl.classList.remove('hidden');
        
        // Matikan skeleton dan animasi bar
        let skel = document.getElementById('loading-notes-skeleton'); if(skel) skel.style.display = 'none';
        let bar = document.getElementById('loading-bar'); if(bar) bar.style.display = 'none';
        
        // Ubah tampilan loading text menjadi peringatan Error
        safeSetHTML('loading-title', '<span class="text-red-500 font-black text-xl">Koneksi Server Gagal!</span>');
        safeSetHTML('loading-rows', 'Sistem tidak dapat memuat Firebase SDK dari jaringan saat ini. Pastikan internet Anda stabil.');
        
        // Tambahkan tombol segarkan halaman besar di tengah layar loading
        let badge = document.getElementById('loading-badge'); if(badge) badge.style.display = 'none';
        
        let progressFillEl = document.querySelector('.progress-bar-fill');
        let container = progressFillEl ? progressFillEl.parentElement : null;
        if (container) {
            container.outerHTML = `
                <div class="flex flex-wrap justify-center gap-3 mt-4 w-full relative z-[999999]">
                    <button onclick="window.location.reload()" class="bg-red-600 hover:bg-red-700 text-white font-black py-3 px-6 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.5)] flex items-center justify-center gap-2 transition-transform transform hover:scale-105 pointer-events-auto">
                        <i data-lucide="refresh-cw" class="w-5 h-5"></i> SEGARKAN HALAMAN
                    </button>
                    <button onclick="document.getElementById('loading-overlay').classList.add('hidden'); switchTab('overview');" class="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-5 rounded-xl border border-slate-500 flex items-center justify-center gap-2 transition pointer-events-auto">
                        <i data-lucide="eye" class="w-5 h-5"></i> BUKA MODE OFFLINE
                    </button>
                </div>
            `;
        }
        if (typeof lucide !== 'undefined' && lucide.createIcons) lucide.createIcons();
        return;
    }
    
    setLoaderState('Menghubungkan ke Cloud...', 'Memeriksa koneksi database', 10, 'Firebase Connected');

    // CHECK DATABASE KONSOLIDASI (SUPER CEPAT)
    setLoaderState('Memuat Database Utama...', 'Mengambil Consolidated Master', 30, 'Optimizing...');
    let consolidatedMaster = await loadDB('consolidated_master');
    
    uploadedMasterFiles = (await loadDB('uploaded_master_files')) || [];
    uploadedWipFiles = (await loadDB('uploaded_wip_files')) || [];

    if(consolidatedMaster && consolidatedMaster.length > 0) {
        globalMasterData = consolidatedMaster;
        globalWipData = [];
        if (uploadedWipFiles.length > 0) {
            let wipPromises = uploadedWipFiles.map(f => loadDB('wip_file_' + f).then(data => ({ f, data })));
            let wipResults = await Promise.all(wipPromises);
            wipResults.forEach(res => { if (Array.isArray(res.data) && res.data.length > 0) globalWipData.push(...res.data); });
        }
    } else {
        // FALLBACK: JIKA KONSOLIDASI BELUM ADA, LOAD MANUAL PER FILE
        globalMasterData = []; let validMasterLocal = [];
        let masterPromises = uploadedMasterFiles.map(f => loadDB('master_file_' + f).then(data => ({f, data})));
        let masterResults = await Promise.all(masterPromises); 
        masterResults.forEach(res => { if(res.data && res.data.length > 0) { globalMasterData.push(...res.data); validMasterLocal.push(res.f); } });
        uploadedMasterFiles = validMasterLocal;

        if (globalMasterData.length === 0) {
            let legacyMaster = await loadDB('master_data');
            if (legacyMaster && legacyMaster.length > 0) {
                globalMasterData = legacyMaster;
                await syncMasterToCloud();
                showToast("Sistem: Data Master lama dimigrasi.", "success");
            }
        }

        globalWipData = []; let validWipLocal = [];
        let wipPromises = uploadedWipFiles.map(f => loadDB('wip_file_' + f).then(data => ({f, data})));
        let wipResults = await Promise.all(wipPromises); 
        wipResults.forEach(res => { if(res.data && res.data.length > 0) { globalWipData.push(...res.data); validWipLocal.push(res.f); } });
        uploadedWipFiles = validWipLocal;

        if (globalWipData.length === 0) {
            let legacyWip = await loadDB('wip_data');
            if (legacyWip && legacyWip.length > 0) {
                globalWipData = legacyWip;
                await syncWipToCloud();
                showToast("Sistem: Data WIP lama dimigrasi.", "success");
            }
        }
    }

    setLoaderState('Menarik Konfigurasi...', 'Mendapatkan setting dan history', 75, 'Fetching Preferences');
    globalSTWCSettings = (await loadDB('stwc_settings')) || {};
    const loadedShMaterials = await loadDB('sh_materials');
    const cachedShMaterials = loadCachedShMaterials();
    if (Array.isArray(loadedShMaterials)) {
        globalShMaterials = (loadedShMaterials.length === 0 && cachedShMaterials.length > 0 && !isFirebaseActive)
            ? cachedShMaterials
            : loadedShMaterials;
        saveCachedShMaterials(globalShMaterials);
    } else {
        globalShMaterials = cachedShMaterials;
    }

    const [loadedWuMaster, loadedWuFiles, cachedWuMaster, cachedWuFiles] = await Promise.all([
        loadDB('whereused_master'),
        loadDB('whereused_files'),
        loadCachedWhereUsedMaster(),
        loadCachedWhereUsedFiles()
    ]);
    if (loadedWuMaster && typeof loadedWuMaster === 'object' && !Array.isArray(loadedWuMaster) && Object.keys(loadedWuMaster).length > 0) {
        globalWhereUsedDB = loadedWuMaster;
        saveCachedWhereUsedMaster(globalWhereUsedDB);
    } else if (cachedWuMaster && typeof cachedWuMaster === 'object' && Object.keys(cachedWuMaster).length > 0) {
        globalWhereUsedDB = cachedWuMaster;
    } else {
        globalWhereUsedDB = {};
    }
    if (Array.isArray(loadedWuFiles) && loadedWuFiles.length > 0) {
        uploadedWhereUsedFiles = loadedWuFiles;
        saveCachedWhereUsedFiles(uploadedWhereUsedFiles);
    } else if (Array.isArray(cachedWuFiles) && cachedWuFiles.length > 0) {
        uploadedWhereUsedFiles = cachedWuFiles;
    } else {
        uploadedWhereUsedFiles = [];
    }
    if (typeof hydrateWhereUsedFromShHistory === 'function') {
        hydrateWhereUsedFromShHistory();
    }
    dailyHistory = (await loadDB('daily_history')) || [];
    globalAssyPaylater = (await loadDB('assy_paylater')) || [];
    let savedPyLastSync = await loadDB('paylater_last_sync');
    if (!savedPyLastSync) {
        try { savedPyLastSync = localStorage.getItem('ewip_paylater_last_sync') || null; } catch (e) {}
    }
    window.paylaterLastSyncText = savedPyLastSync || '-';
    safeSetText('py-last-sync-info', `Sync GSheet: ${window.paylaterLastSyncText}`);
    globalCutoffPWKey = await loadDB('global_cutoff_key');
    globalDelayPWKey = await loadDB('global_delay_key');
    
    setLoaderState('Validasi Header...', 'Memeriksa struktur data', 80, 'Checking Layout');
    masterHeaders = sanitizeHeaders(await loadDB('master_headers'));
    masterHeaders.forEach(h => masterHeadersSet.add(h));
    globalAssyRocket = (await loadDB('assy_rocket')) || [];

    setLoaderState('Menyiapkan AI-WIP...', 'Sinkronisasi modul asisten', 85, 'Initializing');

    let savedLastPeriodeWpp = await loadDB('last_wip_periode_wpp');
    globalLastUniquePeriodeWPP = (Array.isArray(savedLastPeriodeWpp) && savedLastPeriodeWpp.length > 0)
        ? savedLastPeriodeWpp
        : loadCachedLastPeriodeWpp();
    if (globalLastUniquePeriodeWPP.length > 0) saveCachedLastPeriodeWpp(globalLastUniquePeriodeWPP);

    let savedClosedToday = await loadDB('closed_today_records');
    let cachedClosedToday = loadCachedClosedTodayRecords();
    if (savedClosedToday && Array.isArray(savedClosedToday.items) && savedClosedToday.items.length > 0) {
        globalClosedTodayRecords = normalizeClosedTodayRecords(savedClosedToday);
        saveCachedClosedTodayRecords(globalClosedTodayRecords);
    } else if (cachedClosedToday && Array.isArray(cachedClosedToday.items) && cachedClosedToday.items.length > 0) {
        globalClosedTodayRecords = cachedClosedToday;
    } else {
        globalClosedTodayRecords = { date: '', cycleDate: '', items: [] };
    }

    let savedPrevSnapshot = await loadDB('wip_prev_snapshot');
    if (Array.isArray(savedPrevSnapshot) && savedPrevSnapshot.length > 0) {
        globalPrevWipSnapshot = savedPrevSnapshot;
    } else if (globalWipData.length > 0) {
        globalPrevWipSnapshot = buildCompactWipSnapshot(globalWipData);
    }

    setLoaderState('Memeriksa Sinkronisasi...', 'Memeriksa tanggal pembaruan WIP terakhir', 90, 'Checking Sync');
    let lastWipDate = await loadDB('last_wip_date');
    let wipCycleStr = getWipCycleDateStr();
    window.currentActiveWipCycleDate = wipCycleStr;
    window.lastWipUpdateDate = lastWipDate || null;
    safeSetText('info-last-sync', lastWipDate ? lastWipDate : '-');

    // Pulihkan & sinkronkan Closed Hari Ini bila Master/WIP sudah terupdate namun consolidated_master atau closed_today_records belum sempat tersimpan
    if (globalMasterData.length > 0) {
        const todayStrStartup = getTodayDateStr();
        let masterRecoveredClosed = [];
        if (globalWipData.length > 0) {
            const startupWipUidSet = new Set();
            globalWipData.forEach(r => {
                const cUid = getCleanWipUid(r);
                if (cUid && cUid !== '__') startupWipUidSet.add(cUid);
            });
            globalMasterData.forEach(m => {
                const cUid = getCleanWipUid(m);
                if (cUid && cUid !== '__' && !startupWipUidSet.has(cUid) && m._status !== 'CLOSED') {
                    m._status = 'CLOSED';
                    if (!m._closedDate) m._closedDate = lastWipDate || todayStrStartup;
                    masterRecoveredClosed.push(toCompactClosedRecord(m, m._closedDate));
                }
            });
        }

        if (masterRecoveredClosed.length > 0) {
            const existingMap = new Map();
            (globalClosedTodayRecords.items || []).forEach(it => existingMap.set(it._cleanUid || getCleanWipUid(it), it));
            masterRecoveredClosed.forEach(it => existingMap.set(it._cleanUid, it));
            globalClosedTodayRecords = {
                date: todayStrStartup,
                cycleDate: lastWipDate || wipCycleStr,
                items: Array.from(existingMap.values())
            };
            saveCachedClosedTodayRecords(globalClosedTodayRecords);
            saveDB('closed_today_records', globalClosedTodayRecords).catch(() => {});
            saveDB('consolidated_master', globalMasterData).catch(() => {});
        } else if (!globalClosedTodayRecords.items || globalClosedTodayRecords.items.length === 0) {
            const latestClosedDate = getLatestClosedDateFromMaster(globalMasterData);
            if (latestClosedDate) {
                const latestItems = globalMasterData
                    .filter(m => m._status === 'CLOSED' && m._closedDate === latestClosedDate)
                    .map(m => toCompactClosedRecord(m, latestClosedDate));
                if (latestItems.length > 0) {
                    globalClosedTodayRecords = {
                        date: latestClosedDate,
                        cycleDate: lastWipDate || latestClosedDate,
                        items: latestItems
                    };
                    saveCachedClosedTodayRecords(globalClosedTodayRecords);
                    saveDB('closed_today_records', globalClosedTodayRecords).catch(() => {});
                }
            }
        }
    }

    setLoaderState('Menyiapkan Dashboard...', 'Merender antarmuka pengguna', 98, 'Finishing up');
    
    if (typeof updateWhereUsedStats === 'function') updateWhereUsedStats();
    if (typeof renderWhereUsedFiles === 'function') renderWhereUsedFiles();

    if(globalMasterData.length > 0) {
        updateWipDependencies(); updateInputStats(); updateGlobalThresholdUI(); renderUploadedFiles();
        try { setupControlHeaders(); } catch(e) { console.error(e); }
        let btnReset = document.getElementById('btn-reset'); if(btnReset) btnReset.classList.remove('hidden');
    }

    window.__ewipDataLoaded = true;
    window.setStartupLoginSyncStatus('ready', 'Database siap diakses');
    const initialTab = window.getDefaultTabForRole();
    switchTab(initialTab);
    if (typeof window.updateGreetings === 'function') window.updateGreetings();
    
    updateStaleWipBanner();
    await window.checkWeeklyConsolidation();
    initRealtimeSyncListeners();
    initDailyWipResetWatcher();

    // AutoSync awal ke Google Sheets agar data SH yang sudah ada langsung terisi di GSheet saat aplikasi dibuka
    if (Array.isArray(globalShMaterials) && globalShMaterials.length > 0 && typeof window.scheduleShGsheetAutoSync === 'function') {
        try {
            const initSyncKey = 'ewip_sh_gsheet_init_sync_v1';
            if (!sessionStorage.getItem(initSyncKey)) {
                sessionStorage.setItem(initSyncKey, String(Date.now()));
                window.scheduleShGsheetAutoSync('Initial AutoSync SH Material', 1500);
            }
        } catch (e) {
            window.scheduleShGsheetAutoSync('Initial AutoSync SH Material', 1500);
        }
    }
    
    stopLoadingNotes();
    if(overlay) overlay.classList.add('hidden');
};

let wipDailyResetIntervalId = null;
function initDailyWipResetWatcher() {
    if (wipDailyResetIntervalId) clearInterval(wipDailyResetIntervalId);
    wipDailyResetIntervalId = setInterval(() => {
        const nextCycleStr = getWipCycleDateStr();
        if (!window.currentActiveWipCycleDate) {
            window.currentActiveWipCycleDate = nextCycleStr;
            updateStaleWipBanner();
            return;
        }
        if (nextCycleStr !== window.currentActiveWipCycleDate) {
            window.currentActiveWipCycleDate = nextCycleStr;
            updateStaleWipBanner();
        }
    }, 30000);
}

function updateWipDependencies() {
    globalUniquePeriodeWPP = extractUniquePeriodeWppFromRows(globalWipData);
    if (globalUniquePeriodeWPP.length > 0) {
        globalLastUniquePeriodeWPP = [...globalUniquePeriodeWPP];
        saveCachedLastPeriodeWpp(globalLastUniquePeriodeWPP);
    }
    if(!globalCutoffPWKey && globalUniquePeriodeWPP.length > 0) globalCutoffPWKey = globalUniquePeriodeWPP[0];
    if(!globalDelayPWKey && globalUniquePeriodeWPP.length > 0) globalDelayPWKey = globalUniquePeriodeWPP[0];

    // AUTO-INJECT STWC KE MASTER DATA SAAT REFRESH / STARTUP
    globalMasterData.forEach(m => {
        let pwKey = (m.PERIODE || '-') + '_' + getWPP(m.WP || '-');
        if (globalSTWCSettings && globalSTWCSettings[pwKey]) {
            m.STWC = globalSTWCSettings[pwKey];
        }
    });

    // Pastikan item Paylater GSheet selalu terhubung ke UID Master Data terbaru
    if (Array.isArray(globalAssyPaylater) && globalAssyPaylater.length > 0 && globalMasterData.length > 0 && typeof buildPaylaterMasterIndex === 'function') {
        const masterIdx = buildPaylaterMasterIndex(globalMasterData);
        globalAssyPaylater.forEach(py => {
            if (!py || py.source !== 'GSHEET') return;
            if (py.uid && masterIdx.byUid.has(py.uid)) return;
            const ev = evaluatePaylaterMasterMatch(py, masterIdx);
            if (ev && ev.match && ev.match._uid) {
                py.uid = ev.match._uid;
                py.assy = ev.match.ASSY || py.assy;
                py.wp = ev.match.WP || py.wp;
            }
        });
    }
}

window.currentActiveTab = 'overview';

function applyNavTabClasses(tabId) {
    const ui = window.getThemeConfig().ui;
    ['overview', 'report', 'control', 'sh', 'paylater', 'rocket', 'master', 'input'].forEach(id => {
        let btn = document.getElementById(`btn-tab-${id}`);
        if(!btn) return;
        if(id === 'master') btn.className = ui.navMasterIdle;
        else if(id === 'input') btn.className = ui.navInputIdle;
        else if(id === 'rocket') btn.className = ui.navInactiveRocket;
        else if(id === 'paylater') btn.className = ui.navInactivePaylater;
        else btn.className = ui.navInactive;
    });

    let activeBtn = document.getElementById(`btn-tab-${tabId}`);
    if(activeBtn) {
        if(tabId === 'master' || tabId === 'input') activeBtn.className = ui.navActionActive;
        else if(tabId === 'rocket') activeBtn.className = ui.navActiveRocket;
        else if(tabId === 'paylater') activeBtn.className = ui.navActivePaylater;
        else activeBtn.className = ui.navActive;
    }
    if (typeof window.applyRoleAccessUI === 'function') window.applyRoleAccessUI();
}

window.syncAppAfterThemeChange = function() {
    const activeTab = window.currentActiveTab || 'overview';
    applyNavTabClasses(activeTab);
    if (typeof window.applyOverviewSubTabClasses === 'function') window.applyOverviewSubTabClasses();
    markOtherTabsDirty(activeTab);
    if (activeTab === 'overview' && typeof renderOverviewDashboard === 'function') {
        renderOverviewDashboard();
    } else if (activeTab === 'report' && typeof renderReportWIP === 'function') {
        renderReportWIP();
    } else if (activeTab === 'sh' && typeof renderShMaterials === 'function') {
        renderShMaterials();
    }
    if (typeof window.syncBeigeScriptOverlays === 'function') window.syncBeigeScriptOverlays();
    if (typeof window.syncDisneyPrincessOverlays === 'function') window.syncDisneyPrincessOverlays();
    if (typeof window.syncMacosSpecialOverlays === 'function') window.syncMacosSpecialOverlays();
    if (typeof window.syncVogueMagazineOverlays === 'function') window.syncVogueMagazineOverlays();
    if (typeof window.syncNewspaperTimesOverlays === 'function') window.syncNewspaperTimesOverlays();
    if (typeof window.syncLoginGateThemeStyle === 'function') window.syncLoginGateThemeStyle();
    window.refreshLucideIcons(document.getElementById(`view-${activeTab}`));
};

function switchTab(tabId) {
    if (typeof window.canAccessTab === 'function' && !window.canAccessTab(tabId)) {
        tabId = typeof window.getDefaultTabForRole === 'function' ? window.getDefaultTabForRole() : 'overview';
    }
    if (typeof window.closeAllShDropdowns === 'function') window.closeAllShDropdowns();
    window.currentActiveTab = tabId;
    window.__ewipDirtyTabs.delete(tabId);
    ['overview', 'report', 'control', 'sh', 'paylater', 'rocket', 'master', 'input'].forEach(id => {
        let view = document.getElementById(`view-${id}`); if(view) view.classList.add('hidden');
    });

    applyNavTabClasses(tabId);

    const viewActive = document.getElementById(`view-${tabId}`);
    if(viewActive) viewActive.classList.remove('hidden');

    if(tabId === 'overview') renderOverviewDashboard();
    if(tabId === 'report') renderReportWIP();
    if(tabId === 'control') { renderControlPeriodeTabs(); renderControlOutstanding(); }
    if(tabId === 'sh') renderShMaterials();
    if(tabId === 'paylater') renderPaylaterTable();
    if(tabId === 'rocket') renderRocketTable();
    if(tabId === 'master') {
        safeSetText('info-master-count', globalMasterData.length.toLocaleString() + ' Assy');
        renderUploadedFiles();
        if (typeof updateWhereUsedStats === 'function') updateWhereUsedStats();
        if (typeof renderWhereUsedFiles === 'function') renderWhereUsedFiles();
    }
    if(tabId === 'input') { updateInputStats(); renderUploadedFiles(); }
    if (typeof window.syncBeigeScriptOverlays === 'function') window.syncBeigeScriptOverlays();
    if (typeof window.syncDisneyPrincessOverlays === 'function') window.syncDisneyPrincessOverlays();
    if (typeof window.syncMacosSpecialOverlays === 'function') window.syncMacosSpecialOverlays();
    if (typeof window.syncVogueMagazineOverlays === 'function') window.syncVogueMagazineOverlays();
    if (typeof window.syncNewspaperTimesOverlays === 'function') window.syncNewspaperTimesOverlays();
    window.refreshLucideIcons(viewActive);
}

async function resetData() {
    if(confirm("Yakin melakukan Factory Reset? Seluruh Data Master, WIP, dan SH Material akan dihapus permanen di Server Cloud.")) {
        globalMasterData = []; globalWipData = []; globalUniquePeriodeWPP = []; globalLastUniquePeriodeWPP = []; globalPrevWipSnapshot = []; globalClosedTodayRecords = { date: '', cycleDate: '', items: [] }; dailyHistory = []; globalSTWCSettings = {};
        globalWhereUsedDB = {}; uploadedWhereUsedFiles = [];
        saveCachedWhereUsedMaster(globalWhereUsedDB);
        saveCachedWhereUsedFiles(uploadedWhereUsedFiles);
        saveCachedLastPeriodeWpp([]);
        saveCachedClosedTodayRecords(globalClosedTodayRecords);
        globalCutoffPWKey = null; globalDelayPWKey = null; masterHeaders = []; activePeriodeTab = 'ALL'; activeOverviewCat = 'ALL'; activeOverdueWP = 'ALL'; activeClosedWP = 'ALL';
        uploadedMasterFiles = []; uploadedWipFiles = []; masterHeadersSet.clear();
        
        try {
            await saveDB('daily_history', []); await saveDB('stwc_settings', {});
            await saveDB('global_cutoff_key', null); await saveDB('global_delay_key', null); await saveDB('master_headers', []);
            await saveDB('uploaded_master_files', []); await saveDB('uploaded_wip_files', []);
            await saveDB('last_wip_periode_wpp', []);
            await saveDB('wip_prev_snapshot', []);
            await saveDB('closed_today_records', { date: '', cycleDate: '', items: [] });
            await saveDB('last_wip_consolidate', null);
            await saveDB('whereused_master', {});
            await saveDB('whereused_files', []);
            
            document.getElementById('nav-center-menus').classList.remove('flex'); document.getElementById('nav-center-menus').classList.add('hidden');
            document.getElementById('global-threshold-bar').classList.add('hidden');
            document.getElementById('btn-reset').classList.add('hidden');
            updateInputStats();
            if (typeof updateWhereUsedStats === 'function') updateWhereUsedStats();
            if (typeof renderWhereUsedFiles === 'function') renderWhereUsedFiles();
            switchTab('master'); showToast('Factory Reset Berhasil.', 'success');
        } catch(e) {}
    }
}

async function resetMasterData() {
    if(confirm("Hapus SELURUH Master Data MPP dari Server? Tindakan ini tidak dapat dibatalkan.")) {
        globalMasterData = []; masterHeaders = []; activePeriodeTab = 'ALL'; uploadedMasterFiles = []; masterHeadersSet.clear();
        try {
            await saveDB('master_headers', []); await saveDB('uploaded_master_files', [], null, 'Database Master dikosongkan');
            await saveDB('consolidated_master', []);
            safeSetText('info-master-count', '0 Assy');
            showToast('Database Master telah dikosongkan.', 'success');
            try { setupControlHeaders(); } catch(e){} renderUploadedFiles(); renderOverviewDashboard();
        } catch(e) {}
    }
}

async function resetWipData() {
    if(confirm("Hapus Data WIP Harian dari Server? Ini akan mengosongkan matriks Resume Analisis.")) {
        let prevPeriodeWpp = globalUniquePeriodeWPP.length > 0 ? [...globalUniquePeriodeWPP] : extractUniquePeriodeWppFromRows(globalWipData);
        if (prevPeriodeWpp.length > 0) {
            globalLastUniquePeriodeWPP = prevPeriodeWpp;
            saveCachedLastPeriodeWpp(globalLastUniquePeriodeWPP);
        }
        if (globalWipData.length > 0) {
            globalPrevWipSnapshot = buildCompactWipSnapshot(globalWipData);
        }
        globalWipData = []; uploadedWipFiles = [];
        try {
            if (globalLastUniquePeriodeWPP.length > 0) {
                await saveDB('last_wip_periode_wpp', globalLastUniquePeriodeWPP);
            }
            if (globalPrevWipSnapshot.length > 0) {
                await saveDB('wip_prev_snapshot', globalPrevWipSnapshot);
            }
            await saveDB('last_wip_date', null); await saveDB('uploaded_wip_files', [], null, 'Data WIP Harian dikosongkan');
            await saveDB('last_wip_consolidate', null);
            window.lastWipUpdateDate = null;
            safeSetText('info-last-sync', '-');
            updateStaleWipBanner();
            updateWipDependencies(); renderUploadedFiles(); renderOverviewDashboard(); renderReportWIP();
            showToast('Data WIP Harian telah dikosongkan.', 'success');
        } catch(e) {}
    }
}

window.checkWeeklyConsolidation = async function() {
    if (!isFirebaseActive) return;
    if (globalWipData.length === 0) return;

    let todayStr = getTodayDateStr();
    let isSunday = new Date().getDay() === 0; // 0 adalah hari Minggu
    let lastConsolidate = await loadDB('last_wip_consolidate');

    // Konsolidasi jika hari Minggu dan belum pernah hari ini, ATAU jika tumpukan file WIP sudah lebih dari 7 (untuk jaga-jaga)
    if ((isSunday && lastConsolidate !== todayStr && uploadedWipFiles.length > 1) || uploadedWipFiles.length > 7) {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.classList.remove('hidden');
        
        setLoaderState('Pemeliharaan Otomatis...', 'Konsolidasi & Kompresi Data WIP Mingguan', 0, 'Mohon Tunggu');

        let oldFiles = [...uploadedWipFiles];

        // Satukan semua data WIP ke dalam satu bucket "BACKUP_MINGGUAN_WIP"
        globalWipData.forEach(w => {
            w._sourceFile = 'BACKUP_MINGGUAN_WIP';
        });

        await syncWipToCloud((pct) => {
            setLoaderState('Konsolidasi WIP...', 'Menyatukan file harian ke Cloud', pct, 'Optimasi Database');
        });

        // Hapus rekam jejak file lama dari database Firebase untuk menghemat memori
        for(let f of oldFiles) {
            if(f !== 'BACKUP_MINGGUAN_WIP') {
                db.collection("wip_dashboard").doc("wip_file_" + f + "_meta").delete().catch(()=>{});
            }
        }

        await saveDB('last_wip_consolidate', todayStr);
        renderUploadedFiles();
        showToast("Konsolidasi Mingguan WIP berhasil! Beban loading aplikasi lebih ringan.", "success");
    }
};

window.repairDatabase = async function() {
    if (typeof window.canEditSettings === 'function' && !window.canEditSettings()) return;
    if(!confirm('Jalankan Data Repair Tool? Ini akan menormalkan galat pembacaan QTY dan CCT dari file Excel.')) return;
    setLoaderState('Memperbaiki Data...', 'Menormalkan kolom QTY & CCT...', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');
    
    globalMasterData.forEach(m => {
        if(m['Qty'] !== undefined && m['QTY'] === undefined) m['QTY'] = m['Qty'];
        if(m['qty'] !== undefined && m['QTY'] === undefined) m['QTY'] = m['qty'];
        
        let qtyVal = parseFloat(m['QTY'] || 0);
        let cctVal = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
        m['TOTAL CCT'] = qtyVal * cctVal;
    });

    try {
        await syncMasterToCloud();
        await recalculateValidation();
        document.getElementById('loading-overlay').classList.add('hidden');
        showToast('Database berhasil diperbaiki!', 'success');
    } catch(e) {
        document.getElementById('loading-overlay').classList.add('hidden');
    }
};

function updateInputStats() {
    loadDB('last_wip_date').then(date => { safeSetText('info-last-sync', date ? date : '-'); });
}

function setLoaderState(title, desc, pct, rowsTxt) {
    safeSetText('loading-title', title); 
    
    // Gabungkan deskripsi dan status row agar lebih ringkas
    let subText = desc || '';
    if (rowsTxt && rowsTxt !== '') subText += ` | ${rowsTxt}`;
    safeSetText('loading-rows', subText);

    // Validasi Max 100%
    let safePct = Math.min(100, Math.max(0, Math.floor(pct)));
    
    let loadingBar = document.getElementById('loading-bar');
    if(loadingBar) loadingBar.style.width = safePct + '%'; 
    
    // Pindahkan dan update teks pada Badge Persentase
    let badge = document.getElementById('loading-badge');
    if (badge) {
        badge.style.left = safePct + '%';
        badge.innerText = safePct + '%';
    }
}

// ==========================================
// 4. MULTI-UPLOAD & PARSING LOGIC
// ==========================================
function readExcelFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve({ name: file.name, data: new Uint8Array(e.target.result) });
        reader.onerror = (e) => reject(e);
        reader.readAsArrayBuffer(file);
    });
}

function decodeExcelBytesToText(uint8Array) {
    if (!uint8Array || uint8Array.length === 0) return '';
    try {
        if (uint8Array.length >= 2 && uint8Array[0] === 0xFF && uint8Array[1] === 0xFE) {
            return new TextDecoder('utf-16le').decode(uint8Array.slice(2));
        }
        if (uint8Array.length >= 2 && uint8Array[0] === 0xFE && uint8Array[1] === 0xFF) {
            return new TextDecoder('utf-16be').decode(uint8Array.slice(2));
        }
        if (uint8Array.length >= 3 && uint8Array[0] === 0xEF && uint8Array[1] === 0xBB && uint8Array[2] === 0xBF) {
            return new TextDecoder('utf-8').decode(uint8Array.slice(3));
        }
        return new TextDecoder('utf-8').decode(uint8Array);
    } catch (e) {
        let out = '';
        for (let i = 0; i < uint8Array.length; i++) out += String.fromCharCode(uint8Array[i]);
        return out;
    }
}

function parseHtmlTableToRows(htmlStr) {
    if (!htmlStr || typeof DOMParser === 'undefined') return [];
    const doc = new DOMParser().parseFromString(htmlStr, 'text/html');
    const tables = Array.from(doc.querySelectorAll('table'));
    if (tables.length === 0) return [];

    // Pilih tabel yang memiliki baris terbanyak (atau gabungkan bila tiap bagian terpisah tabel)
    const parseSingleTable = (tableEl) => {
        const grid = [];
        const spanCarry = {};
        const trs = Array.from(tableEl.querySelectorAll('tr'));
        trs.forEach((tr, rIdx) => {
            if (!grid[rIdx]) grid[rIdx] = [];
            let cIdx = 0;
            const cells = Array.from(tr.children).filter(el => el.tagName === 'TD' || el.tagName === 'TH');
            const fillCarried = () => {
                while (spanCarry[`${rIdx}_${cIdx}`] !== undefined) {
                    grid[rIdx][cIdx] = spanCarry[`${rIdx}_${cIdx}`];
                    cIdx++;
                }
            };
            fillCarried();
            cells.forEach(cell => {
                fillCarried();
                const text = (cell.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
                const colspan = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10) || 1);
                const rowspan = Math.max(1, parseInt(cell.getAttribute('rowspan') || '1', 10) || 1);
                for (let dc = 0; dc < colspan; dc++) {
                    grid[rIdx][cIdx + dc] = dc === 0 ? text : '';
                    for (let dr = 1; dr < rowspan; dr++) {
                        spanCarry[`${rIdx + dr}_${cIdx + dc}`] = '';
                    }
                }
                cIdx += colspan;
            });
        });
        return grid;
    };

    if (tables.length === 1) return parseSingleTable(tables[0]);

    // Jika laporan ERP memisahkan tabel header/meta dan tabel detail, pilih atau gabungkan tabel utama
    const parsedTables = tables.map(t => parseSingleTable(t)).filter(g => g.length > 0);
    const nonNestedTables = parsedTables.filter(g => g.some(row => row.some(cell => cell !== '')));
    if (nonNestedTables.length === 0) return [];
    // Cek apakah tabel terbesar mengandung semua baris (termasuk nested tables)
    let largest = nonNestedTables[0];
    nonNestedTables.forEach(g => { if (g.length > largest.length) largest = g; });
    return largest;
}

function parseSpreadsheetMlXmlToRows(xmlStr) {
    if (!xmlStr || typeof DOMParser === 'undefined') return [];
    const doc = new DOMParser().parseFromString(xmlStr, 'text/xml');
    const rows = Array.from(doc.getElementsByTagNameNS('*', 'Row'));
    const rowEls = rows.length > 0 ? rows : Array.from(doc.getElementsByTagName('Row'));
    if (rowEls.length === 0) return [];

    const grid = [];
    let currentRowIdx = 0;
    rowEls.forEach(rowEl => {
        const idxAttr = rowEl.getAttribute('ss:Index') || rowEl.getAttribute('Index');
        if (idxAttr) {
            const targetIdx = parseInt(idxAttr, 10) - 1;
            while (currentRowIdx < targetIdx) {
                grid.push([]);
                currentRowIdx++;
            }
        }
        const rowArr = [];
        const cells = Array.from(rowEl.children).filter(el => el.localName === 'Cell' || el.tagName === 'Cell');
        let cIdx = 0;
        cells.forEach(cell => {
            const cAttr = cell.getAttribute('ss:Index') || cell.getAttribute('Index');
            if (cAttr) {
                const targetC = parseInt(cAttr, 10) - 1;
                while (cIdx < targetC) {
                    rowArr[cIdx] = '';
                    cIdx++;
                }
            }
            const dataEl = cell.getElementsByTagNameNS('*', 'Data')[0] || cell.getElementsByTagName('Data')[0] || cell;
            rowArr[cIdx] = (dataEl.textContent || '').trim();
            const mergeAcross = parseInt(cell.getAttribute('ss:MergeAcross') || cell.getAttribute('MergeAcross') || '0', 10) || 0;
            for (let m = 1; m <= mergeAcross; m++) rowArr[cIdx + m] = '';
            cIdx += 1 + mergeAcross;
        });
        grid.push(rowArr);
        currentRowIdx++;
    });
    return grid;
}

function parseDelimitedTextToRows(text) {
    const src = String(text || '');
    if (!src.trim()) return [];
    const firstLineEnd = src.indexOf('\n');
    const firstLine = firstLineEnd === -1 ? src.slice(0, 1024) : src.slice(0, firstLineEnd);
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    const tabCount = (firstLine.match(/\t/g) || []).length;
    let delim = ',';
    if (tabCount > commaCount && tabCount > semiCount) delim = '\t';
    else if (semiCount > commaCount) delim = ';';

    const rows = [];
    let row = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < src.length; i++) {
        const c = src[i];
        if (inQuotes) {
            if (c === '"' && src[i + 1] === '"') {
                cur += '"';
                i++;
            } else if (c === '"') {
                inQuotes = false;
            } else {
                cur += c;
            }
        } else {
            if (c === '"') {
                inQuotes = true;
            } else if (c === delim) {
                row.push(cur);
                cur = '';
            } else if (c === '\n') {
                row.push(cur);
                rows.push(row);
                row = [];
                cur = '';
            } else if (c === '\r') {
                // ignore CR
            } else {
                cur += c;
            }
        }
    }
    if (cur.length > 0 || row.length > 0) {
        row.push(cur);
        rows.push(row);
    }
    return rows;
}

function parseExcelToSheetRows(uint8Array, fileName = '') {
    if (!uint8Array || uint8Array.length === 0) return { rows: [], workbook: null };

    const isZip = uint8Array.length >= 2 && uint8Array[0] === 0x50 && uint8Array[1] === 0x4B; // PK (.xlsx/.xlsm)
    const isBiff = uint8Array.length >= 4 && uint8Array[0] === 0xD0 && uint8Array[1] === 0xCF && uint8Array[2] === 0x11 && uint8Array[3] === 0xE0; // .xls OLE2

    if (!isZip && !isBiff) {
        const text = decodeExcelBytesToText(uint8Array);
        const headSample = text.slice(0, 4096).trim();
        if (/<html|<table|<tr/i.test(headSample)) {
            const htmlRows = parseHtmlTableToRows(text);
            if (htmlRows.length > 0 && htmlRows.some(r => r.some(c => String(c || '').trim() !== ''))) {
                return { rows: htmlRows, workbook: null };
            }
            try {
                const wbHtml = XLSX.read(text, { type: 'string', raw: false });
                if (wbHtml && wbHtml.SheetNames && wbHtml.SheetNames.length > 0) {
                    const rows = XLSX.utils.sheet_to_json(wbHtml.Sheets[wbHtml.SheetNames[0]], { header: 1, defval: '' });
                    if (rows.length > 0) return { rows, workbook: wbHtml };
                }
            } catch (e) {}
        }
        if (/<\?xml|<workbook[\s>]/i.test(headSample) && /<row[\s>]/i.test(text)) {
            try {
                const wbXml = XLSX.read(text, { type: 'string', raw: false });
                if (wbXml && wbXml.SheetNames && wbXml.SheetNames.length > 0) {
                    const rows = XLSX.utils.sheet_to_json(wbXml.Sheets[wbXml.SheetNames[0]], { header: 1, defval: '' });
                    if (rows.length > 0) return { rows, workbook: wbXml };
                }
            } catch (e) {}
            const xmlRows = parseSpreadsheetMlXmlToRows(text);
            if (xmlRows.length > 0) return { rows: xmlRows, workbook: null };
        }
        if (/\.csv$/i.test(String(fileName || '').trim()) || /[,;\t]/.test(headSample)) {
            const csvRows = parseDelimitedTextToRows(text);
            if (csvRows.length > 0 && csvRows.some(r => r.length > 1)) {
                return { rows: csvRows, workbook: null };
            }
        }
        try {
            const wbTxt = XLSX.read(text, { type: 'string', raw: false });
            if (wbTxt && wbTxt.SheetNames && wbTxt.SheetNames.length > 0) {
                const rows = XLSX.utils.sheet_to_json(wbTxt.Sheets[wbTxt.SheetNames[0]], { header: 1, defval: '' });
                if (rows.length > 0) return { rows, workbook: wbTxt };
            }
        } catch (e) {}
    }

    try {
        const wb = XLSX.read(uint8Array, { type: 'array', raw: false });
        if (wb && wb.SheetNames && wb.SheetNames.length > 0) {
            const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
            if (rows && rows.length > 0) return { rows, workbook: wb };
        }
    } catch (e) {}

    // Fallback: binary string mode (sering membantu file .xls BIFF5/BIFF8 lama)
    try {
        let binStr = '';
        for (let i = 0; i < uint8Array.length; i++) {
            binStr += String.fromCharCode(uint8Array[i]);
        }
        const wbBin = XLSX.read(binStr, { type: 'binary', raw: false });
        if (wbBin && wbBin.SheetNames && wbBin.SheetNames.length > 0) {
            const rows = XLSX.utils.sheet_to_json(wbBin.Sheets[wbBin.SheetNames[0]], { header: 1, defval: '' });
            return { rows: rows || [], workbook: wbBin };
        }
    } catch (e) {
        console.warn('Binary fallback XLSX.read gagal untuk file:', fileName, e);
    }

    return { rows: [], workbook: null };
}

function mapShCategoryFromName(name) {
    const upper = String(name || '').trim().toUpperCase();
    if (!upper) return '';
    if (upper.includes('SEAL') || upper.includes('SLEEVE')) return 'Accessories';
    if (upper.includes('TERMINAL')) return 'Terminal';
    if (upper.includes('ACCESSOR')) return 'Accessories';
    if (upper.includes('WIRE')) return 'Wire';
    if (upper.includes('TUBE')) return 'Tube';
    return 'Lain-lain';
}

function extractWhereUsedMetadata(jsonData) {
    let partNo = '';
    let componentName = '';
    if (!Array.isArray(jsonData) || jsonData.length === 0) {
        return { partNo: '', componentName: '', category: '' };
    }

    const extractAfterColon = (row, startCol, regex) => {
        if (!Array.isArray(row)) return '';
        const cellText = String(row[startCol] || '').trim();
        const m = cellText.match(regex);
        if (!m) return '';
        let val = (m[1] || '').trim();
        if (!val) {
            for (let k = startCol + 1; k < Math.min(row.length, startCol + 4); k++) {
                const nextVal = String(row[k] || '').trim();
                if (nextVal && nextVal !== ':') {
                    val = nextVal.replace(/^:\s*/, '').trim();
                    break;
                }
            }
        }
        return val;
    };

    // Prioritas utama: Cell B5 (row 4, col 1) dan Cell B6 (row 5, col 1)
    if (jsonData[4]) {
        partNo = extractAfterColon(jsonData[4], 1, /component\s*item\s*:\s*(.*)/i);
    }
    if (jsonData[5]) {
        componentName = extractAfterColon(jsonData[5], 1, /component\s*name\s*:\s*(.*)/i);
    }

    // Fallback scan baris atas (row 0..15, col 0..4) bila tata letak HTML/merged cell bergeser
    if (!partNo || !componentName) {
        for (let r = 0; r < Math.min(16, jsonData.length); r++) {
            const row = jsonData[r];
            if (!Array.isArray(row)) continue;
            for (let c = 0; c < Math.min(5, row.length); c++) {
                if (!partNo) {
                    const p = extractAfterColon(row, c, /(?:component\s*item|item\s*id|part\s*no)\s*:\s*(.*)/i);
                    if (p) partNo = p;
                }
                if (!componentName) {
                    const cn = extractAfterColon(row, c, /component\s*name\s*:\s*(.*)/i);
                    if (cn) componentName = cn;
                }
            }
        }
    }

    const category = componentName ? mapShCategoryFromName(componentName) : '';
    return { partNo, componentName, category };
}

function renderUploadedFiles() {
    const masterList = document.getElementById('master-file-list');
    if(masterList) {
        if(uploadedMasterFiles.length === 0) masterList.innerHTML = '<p class="text-[10px] text-gray-400 font-medium">Belum ada file Master tergabung.</p>';
        else {
            masterList.innerHTML = uploadedMasterFiles.map(f => `
                <div class="flex items-center justify-between bg-white border border-indigo-100 px-3 py-2 rounded-lg shadow-sm hover:border-indigo-300 transition group">
                    <div class="flex items-center gap-2 truncate"><i data-lucide="file-spreadsheet" class="w-4 h-4 text-indigo-500 shrink-0"></i><span class="text-[11px] font-bold text-gray-700 truncate" title="${f}">${f}</span></div>
                    <button onclick="removeMasterFile('${f}')" title="Hapus spesifik file ini" class="text-gray-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-md transition shrink-0"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>
            `).join('');
        }
    }
    const wipList = document.getElementById('wip-file-list');
    if(wipList) {
        if(uploadedWipFiles.length === 0) wipList.innerHTML = '<p class="text-[10px] text-gray-400 font-medium">Belum ada file WIP tergabung.</p>';
        else {
            wipList.innerHTML = uploadedWipFiles.map(f => `
                <div class="flex items-center justify-between bg-white border border-brand-100 px-3 py-2 rounded-lg shadow-sm hover:border-brand-300 transition group">
                    <div class="flex items-center gap-2 truncate"><i data-lucide="file-spreadsheet" class="w-4 h-4 text-brand-500 shrink-0"></i><span class="text-[11px] font-bold text-gray-700 truncate" title="${f}">${f}</span></div>
                    <button onclick="removeWipFile('${f}')" title="Hapus spesifik file ini" class="text-gray-300 hover:text-red-500 hover:bg-red-50 p-1.5 rounded-md transition shrink-0"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>
            `).join('');
        }
    }
    window.refreshLucideIcons(masterList);
    window.refreshLucideIcons(wipList);
}

// ==========================================
// MASTER WHERE-USED ENGINE & INPUT SH (TANPA WHEREUSED)
// ==========================================
let globalWhereUsedDB = {};
let uploadedWhereUsedFiles = [];
const WU_IDB_NAME = 'ewip_cache_v1';
const WU_IDB_STORE = 'kv';
const WU_MASTER_LS_KEY = 'ewip_whereused_master_v1';
const WU_FILES_LS_KEY = 'ewip_whereused_files_v1';

function openWuIdb() {
    return new Promise((resolve) => {
        if (typeof indexedDB === 'undefined') { resolve(null); return; }
        try {
            const req = indexedDB.open(WU_IDB_NAME, 1);
            req.onupgradeneeded = (ev) => {
                const dbRef = ev.target.result;
                if (!dbRef.objectStoreNames.contains(WU_IDB_STORE)) {
                    dbRef.createObjectStore(WU_IDB_STORE);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
    });
}

async function idbGetValue(key) {
    const dbRef = await openWuIdb();
    if (!dbRef) return null;
    return new Promise((resolve) => {
        try {
            const tx = dbRef.transaction(WU_IDB_STORE, 'readonly');
            const store = tx.objectStore(WU_IDB_STORE);
            const req = store.get(key);
            req.onsuccess = () => resolve(req.result !== undefined ? req.result : null);
            req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
    });
}

async function idbSetValue(key, val) {
    const dbRef = await openWuIdb();
    if (!dbRef) return false;
    return new Promise((resolve) => {
        try {
            const tx = dbRef.transaction(WU_IDB_STORE, 'readwrite');
            const store = tx.objectStore(WU_IDB_STORE);
            const req = store.put(val, key);
            req.onsuccess = () => resolve(true);
            req.onerror = () => resolve(false);
        } catch (e) { resolve(false); }
    });
}

async function loadCachedWhereUsedMaster() {
    const fromIdb = await idbGetValue('whereused_master');
    if (fromIdb && typeof fromIdb === 'object' && !Array.isArray(fromIdb)) return fromIdb;
    try {
        const raw = localStorage.getItem(WU_MASTER_LS_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch (e) { return {}; }
}

function saveCachedWhereUsedMaster(dbObj) {
    const safeObj = (dbObj && typeof dbObj === 'object' && !Array.isArray(dbObj)) ? dbObj : {};
    idbSetValue('whereused_master', safeObj).catch(() => {});
    try {
        const str = JSON.stringify(safeObj);
        if (str.length < 1800000) localStorage.setItem(WU_MASTER_LS_KEY, str);
    } catch (e) {}
}

async function loadCachedWhereUsedFiles() {
    const fromIdb = await idbGetValue('whereused_files');
    if (Array.isArray(fromIdb)) return fromIdb;
    try {
        const raw = localStorage.getItem(WU_FILES_LS_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
}

function saveCachedWhereUsedFiles(list) {
    const safeList = Array.isArray(list) ? list : [];
    idbSetValue('whereused_files', safeList).catch(() => {});
    try { localStorage.setItem(WU_FILES_LS_KEY, JSON.stringify(safeList)); } catch (e) {}
}

function getWhereUsedStats() {
    const keys = Object.keys(globalWhereUsedDB || {});
    let totalRelations = 0;
    for (let i = 0; i < keys.length; i++) {
        const entry = globalWhereUsedDB[keys[i]];
        if (entry && entry.a && typeof entry.a === 'object') {
            totalRelations += Object.keys(entry.a).length;
        }
    }
    return { partsCount: keys.length, relationsCount: totalRelations };
}

function updateWhereUsedStats() {
    const stats = getWhereUsedStats();
    const partsEl = document.getElementById('info-whereused-parts');
    if (partsEl) partsEl.innerHTML = `${stats.partsCount.toLocaleString('id-ID')} <span class="text-xs font-bold">Part</span>`;
    const rowsEl = document.getElementById('info-whereused-rows');
    if (rowsEl) rowsEl.innerHTML = `${stats.relationsCount.toLocaleString('id-ID')} <span class="text-xs font-bold">Relasi</span>`;
    safeSetText('nwu-db-status', `${stats.partsCount.toLocaleString('id-ID')} Part • ${stats.relationsCount.toLocaleString('id-ID')} Relasi`);
}

function renderWhereUsedFiles() {
    const listEl = document.getElementById('whereused-file-list');
    if (!listEl) return;
    if (!Array.isArray(uploadedWhereUsedFiles) || uploadedWhereUsedFiles.length === 0) {
        listEl.innerHTML = '<p class="text-[10px] text-gray-400 font-medium">Belum ada file Master Where-Used terunggah.</p>';
        return;
    }
    listEl.innerHTML = uploadedWhereUsedFiles.map(item => {
        const isObj = item && typeof item === 'object';
        const fname = isObj ? (item.name || '-') : String(item || '-');
        const meta = isObj
            ? `${Number(item.partsCount || 0).toLocaleString('id-ID')} Part • ${Number(item.rowsCount || 0).toLocaleString('id-ID')} baris${item.uploadedAt ? ' • ' + item.uploadedAt : ''}`
            : 'Master Where-Used';
        return `
        <div class="flex items-center justify-between bg-white border border-amber-200/80 px-3 py-2 rounded-lg shadow-sm">
            <div class="flex items-center gap-2 min-w-0">
                <i data-lucide="file-spreadsheet" class="w-4 h-4 text-amber-500 shrink-0"></i>
                <div class="min-w-0">
                    <div class="text-[11px] font-bold text-gray-700 truncate" title="${escapeHtmlAttr(fname)}">${escapeHtmlAttr(fname)}</div>
                    <div class="text-[9px] text-gray-400 font-medium truncate">${escapeHtmlAttr(meta)}</div>
                </div>
            </div>
        </div>`;
    }).join('');
    window.refreshLucideIcons(listEl);
}

function upsertWhereUsedEntries(entries, options = {}) {
    if (!Array.isArray(entries) || entries.length === 0) return false;
    const onlyIfMissing = Boolean(options && options.onlyIfMissing);
    let changed = false;

    entries.forEach(item => {
        if (!item || !item.part) return;
        const partDisplay = String(item.part).trim();
        if (!partDisplay) return;
        const partKey = partDisplay.toUpperCase();
        const catVal = String(item.category || '').trim();
        const compName = String(item.componentName || '').trim();
        const usageMap = (item.usageMap && typeof item.usageMap === 'object') ? item.usageMap : {};
        const assyList = Array.isArray(item.assys) ? item.assys : Object.keys(usageMap);

        let existing = globalWhereUsedDB[partKey];
        if (!existing) {
            existing = {
                p: partDisplay,
                c: catVal || (compName ? mapShCategoryFromName(compName) : '') || 'Lain-lain',
                a: {}
            };
            if (compName) existing.n = compName;
            globalWhereUsedDB[partKey] = existing;
            changed = true;
        } else {
            if (!existing.a || typeof existing.a !== 'object') existing.a = {};
            if (!onlyIfMissing) {
                if (catVal && (catVal !== 'Lain-lain' || !existing.c)) {
                    if (existing.c !== catVal) { existing.c = catVal; changed = true; }
                }
                if (compName && existing.n !== compName) {
                    existing.n = compName;
                    changed = true;
                }
            }
        }

        const addAssy = (rawA, usageRaw) => {
            const cleanA = superCleanAssy(rawA);
            if (!cleanA) return;
            const parsedUsage = parseFloat(usageRaw);
            const usageVal = (!isNaN(parsedUsage) && parsedUsage > 0) ? parsedUsage : 1;
            if (onlyIfMissing && existing.a[cleanA] !== undefined) return;
            if (existing.a[cleanA] !== usageVal) {
                existing.a[cleanA] = usageVal;
                changed = true;
            }
        };

        Object.keys(usageMap).forEach(aKey => addAssy(aKey, usageMap[aKey]));
        assyList.forEach(aKey => {
            const cleanA = superCleanAssy(aKey);
            if (cleanA && existing.a[cleanA] === undefined && usageMap[aKey] === undefined) {
                addAssy(cleanA, 1);
            }
        });
    });

    if (changed) {
        saveCachedWhereUsedMaster(globalWhereUsedDB);
        if (typeof updateWhereUsedStats === 'function') updateWhereUsedStats();
        if (!options.skipCloudSave && isFirebaseActive) {
            const label = options.changeLabel || 'Database Master Where-Used diperbarui';
            saveDB('whereused_master', globalWhereUsedDB, null, label).catch(err => {
                console.warn('Background save whereused_master warning:', err);
            });
        }
    }
    return changed;
}

function hydrateWhereUsedFromShHistory() {
    if (!Array.isArray(globalShMaterials) || globalShMaterials.length === 0) return;
    const entries = [];
    globalShMaterials.forEach(sh => {
        if (!sh) return;
        const part = String(sh.partName || sh.itemId || '').trim();
        const hasAssys = Array.isArray(sh.affectedAssys) && sh.affectedAssys.length > 0;
        const hasUsageMap = sh.assyUsageMap && typeof sh.assyUsageMap === 'object' && Object.keys(sh.assyUsageMap).length > 0;
        if (!part || (!hasAssys && !hasUsageMap)) return;
        entries.push({
            part,
            category: sh.type || 'Lain-lain',
            usageMap: sh.assyUsageMap || {},
            assys: sh.affectedAssys || []
        });
    });
    if (entries.length > 0) {
        upsertWhereUsedEntries(entries, { onlyIfMissing: true, skipCloudSave: true });
    }
}

window.resetWhereUsedData = async function() {
    if (confirm("Hapus SELURUH Database Master Where-Used (SH) dari Server? Menu Input SH (Tanpa WhereUsed) akan kehilangan referensi sampai data diupload ulang.")) {
        globalWhereUsedDB = {};
        uploadedWhereUsedFiles = [];
        saveCachedWhereUsedMaster({});
        saveCachedWhereUsedFiles([]);
        updateWhereUsedStats();
        renderWhereUsedFiles();
        try {
            await saveDB('whereused_master', {}, null, 'Database Master Where-Used dikosongkan');
            await saveDB('whereused_files', []);
            showToast('Database Master Where-Used telah dikosongkan.', 'success');
        } catch (e) {
            console.warn('Reset whereused cloud warning:', e);
            showToast('Database Master Where-Used lokal dikosongkan.', 'warning');
        }
    }
};

function parseWhereUsedSheetRowsIntoMap(jsonData, targetMap) {
    if (!Array.isArray(jsonData) || jsonData.length === 0) return { valid: false, rowsCount: 0 };
    const metaInfo = extractWhereUsedMetadata(jsonData);
    let partIdx = -1, assyIdx = -1, qtyIdx = -1, nameIdx = -1;
    let startRow = -1;

    for (let r = 0; r < Math.min(40, jsonData.length); r++) {
        const row = jsonData[r];
        if (!row) continue;
        let pIdx = -1, aIdx = -1, qIdx = -1, nIdx = -1;
        for (let c = 0; c < row.length; c++) {
            const val = String(row[c] || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
            if (!val) continue;
            if (pIdx === -1 && (val === 'ITEMID' || val === 'PARTNO' || val === 'PARTID' || val === 'ITEMCODE' || val === 'ITEMNO' || val === 'COMPONENTITEM' || val.includes('ITEMID') || val.includes('PARTNO'))) pIdx = c;
            if (aIdx === -1 && (val === 'ASSYNO' || val === 'ASSY' || val === 'ASSYNUMBER' || val === 'ASSYCODE' || val.includes('ASSYNO'))) aIdx = c;
            if (qIdx === -1 && (val === 'BOMQTY' || val === 'QTY' || val === 'USAGE' || val === 'USAGEQTY' || val === 'QTYUSAGE' || val === 'NEEDQTY' || val === 'QUANTITY' || val.includes('BOMQTY'))) qIdx = c;
            if (nIdx === -1 && (val === 'COMPONENTNAME' || val === 'ITEMNAME' || val === 'PARTNAME' || val === 'MATERIALNAME' || val === 'DESC' || val === 'DESCRIPTION')) nIdx = c;
        }
        if (aIdx !== -1 && (qIdx !== -1 || pIdx !== -1 || metaInfo.partNo)) {
            partIdx = pIdx; assyIdx = aIdx; qtyIdx = qIdx; nameIdx = nIdx;
            startRow = r + 1;
            break;
        }
    }

    if (startRow === -1) return { valid: false, rowsCount: 0 };

    let rowsAdded = 0;
    for (let i = startRow; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row) continue;
        const partVal = partIdx !== -1 ? String(row[partIdx] ?? '').trim() : (metaInfo.partNo || '');
        const assyRaw = String(row[assyIdx] ?? '').trim();
        if (!partVal || !assyRaw) continue;
        const cleanAssy = superCleanAssy(assyRaw);
        if (!cleanAssy) continue;

        let usageVal = 1;
        if (qtyIdx !== -1 && row[qtyIdx] !== undefined) {
            const parsedUsage = parseFloat(String(row[qtyIdx] ?? '').trim().replace(',', '.'));
            if (!isNaN(parsedUsage) && parsedUsage > 0) usageVal = parsedUsage;
        }

        const compNameVal = nameIdx !== -1 ? String(row[nameIdx] ?? '').trim() : (metaInfo.componentName || '');
        const partKey = partVal.toUpperCase();
        if (!targetMap.has(partKey)) {
            targetMap.set(partKey, {
                part: partVal,
                category: compNameVal ? mapShCategoryFromName(compNameVal) : (metaInfo.category || ''),
                componentName: compNameVal,
                usageMap: { [cleanAssy]: usageVal },
                assys: []
            });
        } else {
            const entry = targetMap.get(partKey);
            entry.usageMap[cleanAssy] = usageVal;
            if (compNameVal && !entry.componentName) {
                entry.componentName = compNameVal;
                entry.category = mapShCategoryFromName(compNameVal);
            }
        }
        rowsAdded++;
    }
    return { valid: true, rowsCount: rowsAdded };
}

async function processWhereUsedFiles(files) {
    if (!files || files.length === 0) return;
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.classList.remove('hidden');

    let totalPartsImported = 0;
    let totalRowsImported = 0;

    try {
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            setLoaderState('Membaca Master Where-Used...', `Memproses ${file.name}`, Math.round((i / files.length) * 40), `File ${i + 1} dari ${files.length}`);
            await new Promise(r => setTimeout(r, 0));

            const fileObj = await readExcelFile(file);
            const parsed = parseExcelToSheetRows(fileObj.data, file.name);
            const parsedMap = new Map();
            let fileRows = 0;

            const sheetRes = parseWhereUsedSheetRowsIntoMap(parsed.rows || [], parsedMap);
            if (sheetRes.valid) fileRows += sheetRes.rowsCount;

            if (parsed.workbook && Array.isArray(parsed.workbook.SheetNames) && parsed.workbook.SheetNames.length > 1) {
                for (let s = 1; s < parsed.workbook.SheetNames.length; s++) {
                    const sRows = XLSX.utils.sheet_to_json(parsed.workbook.Sheets[parsed.workbook.SheetNames[s]], { header: 1, defval: '' });
                    const resS = parseWhereUsedSheetRowsIntoMap(sRows, parsedMap);
                    if (resS.valid) fileRows += resS.rowsCount;
                }
            }

            if (parsedMap.size === 0) {
                showToast(`File "${file.name}" tidak memiliki kolom Item Id / Part No & Assy No yang valid.`, 'error');
                continue;
            }

            setLoaderState('Menggabungkan Master Where-Used...', `${parsedMap.size.toLocaleString('id-ID')} Part (${fileRows.toLocaleString('id-ID')} baris) dari ${file.name}`, 65, 'Menyimpan index...');
            await new Promise(r => setTimeout(r, 0));

            const entriesArr = Array.from(parsedMap.values());
            upsertWhereUsedEntries(entriesArr, { skipCloudSave: true });

            const todayDisp = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
            uploadedWhereUsedFiles = uploadedWhereUsedFiles.filter(f => (f && f.name ? f.name : f) !== file.name);
            uploadedWhereUsedFiles.unshift({
                name: file.name,
                uploadedAt: todayDisp,
                partsCount: parsedMap.size,
                rowsCount: fileRows
            });
            totalPartsImported += parsedMap.size;
            totalRowsImported += fileRows;
        }

        if (totalPartsImported > 0) {
            saveCachedWhereUsedMaster(globalWhereUsedDB);
            saveCachedWhereUsedFiles(uploadedWhereUsedFiles);
            updateWhereUsedStats();
            renderWhereUsedFiles();

            if (isFirebaseActive) {
                setLoaderState('Menyimpan ke Cloud...', 'Sinkronisasi Master Where-Used ke Server', 75, `${totalPartsImported.toLocaleString('id-ID')} Part`);
                await saveDB('whereused_master', globalWhereUsedDB, (pct) => {
                    setLoaderState('Menyimpan ke Cloud...', 'Upload Master Where-Used...', 75 + Math.round((pct || 0) * 0.2), `${pct}%`);
                }, 'Master Where-Used diperbarui');
                await saveDB('whereused_files', uploadedWhereUsedFiles);
            }
            showToast(`Master Where-Used berhasil diperbarui (${totalPartsImported.toLocaleString('id-ID')} Part, ${totalRowsImported.toLocaleString('id-ID')} relasi)!`, 'success');
        }
    } catch (e) {
        console.error('processWhereUsedFiles error:', e);
        showToast('Gagal memproses Master Where-Used: ' + (e.message || e), 'error');
    } finally {
        if (overlay) overlay.classList.add('hidden');
        const inp = document.getElementById('file-input-whereused');
        if (inp) inp.value = '';
    }
}

const dropZoneWhereUsed = document.getElementById('drop-zone-whereused');
const fileInputWhereUsed = document.getElementById('file-input-whereused');
if (dropZoneWhereUsed && fileInputWhereUsed) {
    dropZoneWhereUsed.addEventListener('click', () => fileInputWhereUsed.click());
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(e => {
        dropZoneWhereUsed.addEventListener(e, preventD, false);
    });
    ['dragenter', 'dragover'].forEach(e => dropZoneWhereUsed.addEventListener(e, () => dropZoneWhereUsed.classList.add('drag-active'), false));
    ['dragleave', 'drop'].forEach(e => dropZoneWhereUsed.addEventListener(e, () => dropZoneWhereUsed.classList.remove('drag-active'), false));
    dropZoneWhereUsed.addEventListener('drop', (e) => {
        if (e.dataTransfer.files.length > 0) processWhereUsedFiles(e.dataTransfer.files);
    });
    fileInputWhereUsed.addEventListener('change', (e) => {
        if (e.target.files.length > 0) processWhereUsedFiles(e.target.files);
    });
}

// ---------- MODAL INPUT SH (TANPA WHEREUSED) ----------
window.tempNoWuShParts = [];
window.noWuShPeriodOptionsHtml = '';
window._noWuShValidateSeq = 0;
window._nwuActiveDropdownIdx = -1;
window._nwuDropdownMatches = [];
window._nwuSkipNextFocusDropdown = false;
window._nwuListenersBound = false;

function ensureNoWuDropdownListeners() {
    if (window._nwuListenersBound) return;
    window._nwuListenersBound = true;
    document.addEventListener('mousedown', (ev) => {
        const ddEl = document.getElementById('nwu-search-dropdown');
        const wrapEl = document.getElementById('nwu-search-wrapper');
        if (!ddEl || ddEl.classList.contains('hidden')) return;
        if (wrapEl && !wrapEl.contains(ev.target)) {
            ddEl.classList.add('hidden');
            window._nwuActiveDropdownIdx = -1;
        }
    });
}

function getNoWuDuplicateConflicts() {
    const list = window.tempNoWuShParts || [];
    const openMap = getOpenShByKeyMap();
    const keyCounts = new Map();
    list.forEach(p => {
        const k = normalizeShPartKey(p.part);
        if (k) keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    });
    const openConflictsById = new Map();
    const intraDupIds = new Set();
    const seenKeys = new Set();
    list.forEach(p => {
        const k = normalizeShPartKey(p.part);
        const matches = findOpenShConflictsForKeys(k, { openMap });
        if (matches.length > 0) openConflictsById.set(String(p.id), matches);
        if (k && (keyCounts.get(k) || 0) > 1) {
            if (seenKeys.has(k)) intraDupIds.add(String(p.id));
            else seenKeys.add(k);
        }
    });
    return { openConflictsById, intraDupIds };
}

window.removeNoWuDuplicateOpenParts = function() {
    const list = window.tempNoWuShParts || [];
    if (list.length === 0) return;
    const { openConflictsById, intraDupIds } = getNoWuDuplicateConflicts();
    const before = list.length;
    window.tempNoWuShParts = list.filter(p => {
        const sid = String(p.id);
        const blocked = openConflictsById.has(sid) || intraDupIds.has(sid);
        if (blocked) p.validateSeq = (p.validateSeq || 0) + 1;
        return !blocked;
    });
    const removed = before - window.tempNoWuShParts.length;
    renderNoWuShTable();
    if (removed > 0) showToast(`${removed} Part duplikat SH OPEN berhasil dihapus.`, 'success');
};

window.openNoWuShModal = function() {
    ensureNoWuDropdownListeners();
    const shPeriodeList = getAvailableShPeriodeWPP();
    window.noWuShPeriodOptionsHtml = shPeriodeList.map(pwKey => {
        const [per, wp] = pwKey.split('_');
        return `<option value="${pwKey}">${per} - WP ${wp}</option>`;
    }).join('');

    window.tempNoWuShParts = [];
    window._noWuShValidateSeq++;
    window._nwuActiveDropdownIdx = -1;
    window._nwuDropdownMatches = [];
    window._nwuSkipNextFocusDropdown = false;

    const searchEl = document.getElementById('nwu-part-search');
    if (searchEl) searchEl.value = '';
    const clearBtn = document.getElementById('nwu-clear-search-btn');
    if (clearBtn) clearBtn.classList.add('hidden');
    const ddEl = document.getElementById('nwu-search-dropdown');
    if (ddEl) { ddEl.innerHTML = ''; ddEl.classList.add('hidden'); }
    const dupBanner = document.getElementById('nwu-duplicate-banner');
    if (dupBanner) dupBanner.classList.add('hidden');

    updateWhereUsedStats();
    renderNoWuShTable();
    const modalEl = document.getElementById('sh-no-wu-modal');
    if (modalEl) modalEl.classList.remove('hidden');
    window.refreshLucideIcons(modalEl);
    setTimeout(() => {
        if (searchEl) {
            window._nwuSkipNextFocusDropdown = true;
            searchEl.focus();
        }
    }, 60);
};

window.closeNoWuShModal = function() {
    window._noWuShValidateSeq++;
    window._nwuActiveDropdownIdx = -1;
    const ddEl = document.getElementById('nwu-search-dropdown');
    if (ddEl) ddEl.classList.add('hidden');
    const modalEl = document.getElementById('sh-no-wu-modal');
    if (modalEl) modalEl.classList.add('hidden');
};

window.clearNoWuSearchInput = function() {
    const searchEl = document.getElementById('nwu-part-search');
    if (searchEl) {
        searchEl.value = '';
        searchEl.focus();
    }
    window._nwuActiveDropdownIdx = -1;
    window.filterNoWuSearchResults();
};

function highlightNoWuMatchText(text, query) {
    const raw = String(text || '');
    const q = String(query || '').trim();
    if (!q) return escapeHtml(raw);
    const upperRaw = raw.toUpperCase();
    const upperQ = q.toUpperCase();
    const idx = upperRaw.indexOf(upperQ);
    if (idx === -1) return escapeHtml(raw);
    const before = escapeHtml(raw.slice(0, idx));
    const match = escapeHtml(raw.slice(idx, idx + q.length));
    const after = escapeHtml(raw.slice(idx + q.length));
    return `${before}<mark class="bg-amber-200/80 text-amber-950 rounded px-0.5">${match}</mark>${after}`;
}

function findWhereUsedMatches(queryText, limit = 60) {
    const keys = Object.keys(globalWhereUsedDB || {});
    if (keys.length === 0) return [];
    const q = String(queryText || '').trim().toUpperCase();
    const exactMatches = [];
    const prefixMatches = [];
    const containsMatches = [];

    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const entry = globalWhereUsedDB[key];
        if (!entry) continue;
        const pName = String(entry.p || key).toUpperCase();
        const cName = String(entry.n || '').toUpperCase();
        if (!q) {
            prefixMatches.push(key);
            if (prefixMatches.length >= limit) break;
            continue;
        }
        if (key === q || pName === q) {
            exactMatches.push(key);
        } else if (key.startsWith(q) || pName.startsWith(q)) {
            prefixMatches.push(key);
        } else if (key.includes(q) || pName.includes(q) || (cName && cName.includes(q))) {
            containsMatches.push(key);
        }
    }
    return [...exactMatches, ...prefixMatches, ...containsMatches].slice(0, limit);
}

window.filterNoWuSearchResults = function() {
    if (window._nwuSkipNextFocusDropdown) {
        window._nwuSkipNextFocusDropdown = false;
        return;
    }
    const searchEl = document.getElementById('nwu-part-search');
    const ddEl = document.getElementById('nwu-search-dropdown');
    const clearBtn = document.getElementById('nwu-clear-search-btn');
    if (!searchEl || !ddEl) return;

    const rawQ = String(searchEl.value || '');
    if (clearBtn) {
        if (rawQ.trim().length > 0) clearBtn.classList.remove('hidden');
        else clearBtn.classList.add('hidden');
    }

    const stats = getWhereUsedStats();
    if (stats.partsCount === 0) {
        window._nwuDropdownMatches = [];
        window._nwuActiveDropdownIdx = -1;
        ddEl.innerHTML = `<div class="p-4 text-center text-xs text-gray-500">Belum ada data di <strong>Master Where-Used</strong>. Silakan upload di menu <strong>Master Data</strong> atau input Single/Batch SH terlebih dahulu.</div>`;
        ddEl.classList.remove('hidden');
        return;
    }

    const firstToken = rawQ.trim().split(/[\n,;\t]+/)[0].trim();
    const matches = findWhereUsedMatches(firstToken, 50);
    window._nwuDropdownMatches = matches;
    if (window._nwuActiveDropdownIdx >= matches.length) {
        window._nwuActiveDropdownIdx = matches.length > 0 ? 0 : -1;
    }

    if (matches.length === 0) {
        window._nwuActiveDropdownIdx = -1;
        ddEl.innerHTML = `<div class="p-3.5 text-center text-xs text-red-500 font-semibold">Part "${escapeHtml(firstToken)}" tidak ditemukan di Master Where-Used.</div>`;
        ddEl.classList.remove('hidden');
        return;
    }

    const selectedKeys = new Set((window.tempNoWuShParts || []).map(p => normalizeShPartKey(p.part)));
    const openMap = getOpenShByKeyMap();

    const html = matches.map((key, idx) => {
        const entry = globalWhereUsedDB[key];
        const partDisplay = String((entry && entry.p) || key);
        const assyCount = entry && entry.a ? Object.keys(entry.a).length : 0;
        const cat = (entry && entry.c) ? entry.c : 'Lain-lain';
        const compNote = (entry && entry.n) ? `<span class="text-[10px] text-gray-400 truncate max-w-[180px]">• ${highlightNoWuMatchText(entry.n, firstToken)}</span>` : '';
        const isSelected = selectedKeys.has(normalizeShPartKey(key)) || selectedKeys.has(normalizeShPartKey(partDisplay));
        const openConflicts = findOpenShConflictsForKeys([key, partDisplay], { openMap });
        const isOpenSh = openConflicts.length > 0;
        const isActive = idx === window._nwuActiveDropdownIdx;
        const badges = [];
        if (isSelected) badges.push('<span class="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-[9px] font-bold">Sudah Dipilih</span>');
        if (isOpenSh) badges.push('<span class="bg-red-600 text-white px-1.5 py-0.5 rounded text-[9px] font-black">SH OPEN (Ditolak)</span>');

        const stateCls = isOpenSh
            ? 'bg-red-50/70 hover:bg-red-100/70'
            : (isSelected ? 'bg-emerald-50/50 hover:bg-emerald-50' : (isActive ? 'bg-amber-100/80 ring-1 ring-inset ring-amber-400' : 'hover:bg-amber-50/70'));

        return `
        <button type="button" data-nwu-idx="${idx}" onmousedown="event.preventDefault(); addNoWuShPart('${escapeHtmlAttr(key)}');" onmouseenter="window._nwuActiveDropdownIdx=${idx}" class="nwu-search-item w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition ${stateCls}">
            <div class="flex items-center gap-2 min-w-0">
                <span class="font-bold text-xs ${isOpenSh ? 'text-red-700' : 'text-gray-800'} whitespace-nowrap">${highlightNoWuMatchText(partDisplay, firstToken)}</span>
                <span class="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0">${escapeHtml(cat)}</span>
                ${compNote}
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                ${badges.join('')}
                <span class="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">${assyCount.toLocaleString('id-ID')} Assy WU</span>
            </div>
        </button>`;
    }).join('');

    ddEl.innerHTML = html;
    ddEl.classList.remove('hidden');
};

function updateNoWuDropdownActiveHighlight() {
    const ddEl = document.getElementById('nwu-search-dropdown');
    if (!ddEl) return;
    const items = ddEl.querySelectorAll('.nwu-search-item');
    items.forEach((btn, idx) => {
        if (idx === window._nwuActiveDropdownIdx) {
            btn.classList.add('bg-amber-100/80', 'ring-1', 'ring-inset', 'ring-amber-400');
            btn.scrollIntoView({ block: 'nearest' });
        } else {
            btn.classList.remove('bg-amber-100/80', 'ring-1', 'ring-inset', 'ring-amber-400');
        }
    });
}

window.handleNoWuSearchKeydown = function(event) {
    if (!event) return;
    const ddEl = document.getElementById('nwu-search-dropdown');
    const matches = window._nwuDropdownMatches || [];

    if (event.key === 'Escape') {
        if (ddEl) ddEl.classList.add('hidden');
        window._nwuActiveDropdownIdx = -1;
        return;
    }

    if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (ddEl && ddEl.classList.contains('hidden')) {
            window.filterNoWuSearchResults();
            return;
        }
        if (matches.length > 0) {
            window._nwuActiveDropdownIdx = (window._nwuActiveDropdownIdx + 1) % matches.length;
            updateNoWuDropdownActiveHighlight();
        }
        return;
    }

    if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (matches.length > 0) {
            window._nwuActiveDropdownIdx = window._nwuActiveDropdownIdx <= 0 ? matches.length - 1 : window._nwuActiveDropdownIdx - 1;
            updateNoWuDropdownActiveHighlight();
        }
        return;
    }

    if (event.key !== 'Enter') return;
    event.preventDefault();
    const searchEl = document.getElementById('nwu-part-search');
    const rawVal = searchEl ? searchEl.value.trim() : '';
    if (!rawVal && window._nwuActiveDropdownIdx < 0) return;

    if (rawVal && /[\n,;\t]/.test(rawVal)) {
        window.addMatchingNoWuPartsBulk();
        return;
    }

    const activeIdx = window._nwuActiveDropdownIdx;
    if (activeIdx >= 0 && matches[activeIdx]) {
        window.addNoWuShPart(matches[activeIdx]);
        return;
    }

    const freshMatches = findWhereUsedMatches(rawVal, 10);
    if (freshMatches.length > 0) {
        window.addNoWuShPart(freshMatches[0]);
    } else {
        showToast(`Part "${rawVal}" tidak ditemukan di Master Where-Used.`, 'warning');
    }
};

window.addMatchingNoWuPartsBulk = function() {
    const searchEl = document.getElementById('nwu-part-search');
    const rawVal = searchEl ? searchEl.value.trim() : '';
    if (!rawVal) {
        showToast('Ketik atau paste Part Name terlebih dahulu.', 'warning');
        return;
    }
    const tokens = rawVal.split(/[\n,;\t]+/).map(t => t.trim()).filter(Boolean);
    const keysToAdd = [];
    const seen = new Set();

    if (tokens.length > 1) {
        tokens.forEach(tok => {
            const upperTok = tok.toUpperCase();
            if (globalWhereUsedDB[upperTok] && !seen.has(upperTok)) {
                seen.add(upperTok);
                keysToAdd.push(upperTok);
            } else {
                const m = findWhereUsedMatches(tok, 1);
                if (m.length > 0 && !seen.has(m[0])) {
                    seen.add(m[0]);
                    keysToAdd.push(m[0]);
                }
            }
        });
    } else {
        const matches = findWhereUsedMatches(tokens[0], 50);
        matches.forEach(k => {
            if (!seen.has(k)) { seen.add(k); keysToAdd.push(k); }
        });
    }

    if (keysToAdd.length === 0) {
        showToast('Tidak ada Part yang cocok di Master Where-Used.', 'warning');
        return;
    }

    const openMap = getOpenShByKeyMap();
    let addedCount = 0;
    const rejectedOpenNames = [];

    keysToAdd.forEach(k => {
        const entry = globalWhereUsedDB[k];
        const partDisplay = entry ? (entry.p || k) : k;
        const conflicts = findOpenShConflictsForKeys([k, partDisplay], { openMap });
        if (conflicts.length > 0) {
            rejectedOpenNames.push(partDisplay);
            return;
        }
        if (addNoWuShPartInternal(k)) addedCount++;
    });

    if (searchEl) searchEl.value = '';
    const clearBtn = document.getElementById('nwu-clear-search-btn');
    if (clearBtn) clearBtn.classList.add('hidden');
    const ddEl = document.getElementById('nwu-search-dropdown');
    if (ddEl) ddEl.classList.add('hidden');
    window._nwuActiveDropdownIdx = -1;
    renderNoWuShTable();

    const seq = window._noWuShValidateSeq;
    validateBatchPartsBulk(window.tempNoWuShParts.filter(p => !p.isValidated && p.pStart && p.pEnd), seq, () => window._noWuShValidateSeq, 'nwu');
    if (addedCount > 0 && rejectedOpenNames.length > 0) {
        showToast(`${addedCount} Part ditambahkan. Ditolak ${rejectedOpenNames.length} Part karena masih SH OPEN (${rejectedOpenNames.slice(0, 3).join(', ')}).`, 'warning');
    } else if (addedCount > 0) {
        showToast(`${addedCount} Part ditambahkan & divalidasi otomatis.`, 'success');
    } else if (rejectedOpenNames.length > 0) {
        showToast(`DITOLAK: ${rejectedOpenNames.length} Part masih berstatus SH OPEN (${rejectedOpenNames.slice(0, 3).join(', ')}).`, 'error');
    } else {
        showToast('Semua Part yang cocok sudah ada di daftar.', 'info');
    }
};

function addNoWuShPartInternal(partKey) {
    const key = normalizeShPartKey(partKey);
    const entry = globalWhereUsedDB[key];
    if (!entry) return false;

    const entryNorm = normalizeShPartKey(entry.p || key);
    const already = window.tempNoWuShParts.some(p => {
        const pk = normalizeShPartKey(p.part);
        return pk === key || pk === entryNorm;
    });
    if (already) return false;

    const usageMap = { ...(entry.a || {}) };
    const relevantAssys = Object.keys(usageMap);
    const shPeriodeList = getAvailableShPeriodeWPP();
    const defaultStart = shPeriodeList.length > 0 ? shPeriodeList[0] : '';
    const defaultEnd = defaultStart ? 'Sekarang' : '';

    if (!window.noWuShPeriodOptionsHtml && shPeriodeList.length > 0) {
        window.noWuShPeriodOptionsHtml = shPeriodeList.map(pwKey => {
            const [per, wp] = pwKey.split('_');
            return `<option value="${pwKey}">${per} - WP ${wp}</option>`;
        }).join('');
    }

    window.tempNoWuShParts.push({
        id: Date.now() * 1000 + window.tempNoWuShParts.length + Math.floor(Math.random() * 500),
        part: entry.p || key,
        partKey: key,
        cat: entry.c || 'Lain-lain',
        pStart: defaultStart,
        pEnd: defaultEnd,
        assyCount: relevantAssys.length,
        relevantAssys: relevantAssys,
        usageMap: usageMap,
        targetUids: [],
        totalNeedMaterial: 0,
        totalCct: 0,
        isValidated: false,
        isValidating: Boolean(defaultStart && defaultEnd),
        validateSeq: 0,
        errorMsg: ''
    });
    return true;
}

window.addNoWuShPart = function(partKey) {
    const key = normalizeShPartKey(partKey);
    const entry = globalWhereUsedDB[key];
    if (!entry) return;
    const partLabel = entry.p || key;

    const openConflicts = findOpenShConflictsForKeys([key, partLabel]);
    if (openConflicts.length > 0) {
        const first = openConflicts[0];
        showToast(`DITOLAK: Material [${partLabel}] masih berstatus SH OPEN (Tgl SH: ${first.tanggalSH || '-'})! Tidak dapat ditambahkan.`, 'error');
        return;
    }

    if (window.tempNoWuShParts.some(p => normalizeShPartKey(p.part) === key || normalizeShPartKey(p.part) === normalizeShPartKey(partLabel))) {
        showToast(`Part [${partLabel}] sudah dipilih di daftar.`, 'info');
        return;
    }

    addNoWuShPartInternal(key);
    renderNoWuShTable();
    const addedObj = window.tempNoWuShParts[window.tempNoWuShParts.length - 1];
    if (addedObj && addedObj.pStart && addedObj.pEnd) {
        validateSingleNoWuPart(addedObj.id);
    }

    // Reset kotak cari agar kosong lagi & tutup dropdown agar user siap mencari part berikutnya
    const searchEl = document.getElementById('nwu-part-search');
    const clearBtn = document.getElementById('nwu-clear-search-btn');
    const ddEl = document.getElementById('nwu-search-dropdown');
    window._nwuActiveDropdownIdx = -1;
    window._nwuDropdownMatches = [];
    if (clearBtn) clearBtn.classList.add('hidden');
    if (ddEl) ddEl.classList.add('hidden');
    if (searchEl) {
        searchEl.value = '';
        window._nwuSkipNextFocusDropdown = true;
        searchEl.focus();
    }
};

window.removeNoWuShPart = function(id) {
    const target = window.tempNoWuShParts.find(p => String(p.id) === String(id));
    if (target) target.validateSeq = (target.validateSeq || 0) + 1;
    window.tempNoWuShParts = window.tempNoWuShParts.filter(p => String(p.id) !== String(id));
    renderNoWuShTable();
    const ddEl = document.getElementById('nwu-search-dropdown');
    if (ddEl && !ddEl.classList.contains('hidden')) window.filterNoWuSearchResults();
};

window.updateNoWuPartCategory = function(id, newCat) {
    const partObj = window.tempNoWuShParts.find(p => String(p.id) === String(id));
    if (partObj) partObj.cat = newCat;
};

window.updateNoWuPartStart = function(id, newStart) {
    const partObj = window.tempNoWuShParts.find(p => String(p.id) === String(id));
    if (!partObj) return;
    partObj.pStart = newStart;
    if (partObj.pStart && partObj.pEnd) {
        validateSingleNoWuPart(partObj.id);
    } else {
        partObj.validateSeq = (partObj.validateSeq || 0) + 1;
        partObj.isValidating = false;
        partObj.isValidated = false;
        partObj.errorMsg = '';
        renderNoWuShRowResult(partObj);
        updateNoWuShSummary();
    }
};

window.updateNoWuPartEnd = function(id, newEnd) {
    const partObj = window.tempNoWuShParts.find(p => String(p.id) === String(id));
    if (!partObj) return;
    partObj.pEnd = newEnd;
    if (partObj.pStart && partObj.pEnd) {
        validateSingleNoWuPart(partObj.id);
    } else {
        partObj.validateSeq = (partObj.validateSeq || 0) + 1;
        partObj.isValidating = false;
        partObj.isValidated = false;
        partObj.errorMsg = '';
        renderNoWuShRowResult(partObj);
        updateNoWuShSummary();
    }
};

function updateNoWuShSummary() {
    const list = window.tempNoWuShParts || [];
    const bannerEl = document.getElementById('nwu-duplicate-banner');
    const bannerTextEl = document.getElementById('nwu-duplicate-banner-text');

    if (list.length === 0) {
        if (bannerEl) bannerEl.classList.add('hidden');
        safeSetText('nwu-validation-summary', 'Belum ada Part dipilih');
        return;
    }

    const { openConflictsById, intraDupIds } = getNoWuDuplicateConflicts();
    const dupCount = list.filter(p => openConflictsById.has(String(p.id)) || intraDupIds.has(String(p.id))).length;
    if (bannerEl) {
        if (dupCount > 0) {
            const dupNames = list
                .filter(p => openConflictsById.has(String(p.id)) || intraDupIds.has(String(p.id)))
                .slice(0, 4)
                .map(p => p.part)
                .join(', ');
            if (bannerTextEl) bannerTextEl.textContent = `DITOLAK: ${dupCount} Part masih berstatus SH OPEN / duplikat (${dupNames}${dupCount > 4 ? ', ...' : ''}).`;
            bannerEl.classList.remove('hidden');
        } else {
            bannerEl.classList.add('hidden');
        }
    }

    const validatedCount = list.filter(p => p.isValidated).length;
    const validatingCount = list.filter(p => p.isValidating).length;
    const totalAssy = list.reduce((s, p) => s + (p.targetUids ? p.targetUids.length : 0), 0);
    const totalCct = list.reduce((s, p) => s + Number(p.totalCct || 0), 0);
    let summary = `${list.length} Part dipilih • ${validatedCount}/${list.length} tervalidasi • ${totalAssy.toLocaleString('id-ID')} Assy Aktif (${totalCct.toLocaleString('id-ID')} CCT)`;
    if (validatingCount > 0) summary += ` • ${validatingCount} memproses...`;
    if (dupCount > 0) summary += ` • ${dupCount} duplikat SH OPEN (ditolak)`;
    safeSetText('nwu-validation-summary', summary);
}

function renderNoWuShRowResult(p, pct = 0, progLabel = '') {
    const assyEl = document.getElementById(`nwu-res-assy-${p.id}`);
    const needEl = document.getElementById(`nwu-res-need-${p.id}`);
    const cctEl = document.getElementById(`nwu-res-cct-${p.id}`);
    const progEl = document.getElementById(`nwu-res-prog-${p.id}`);
    if (!assyEl || !needEl || !cctEl || !progEl) return;

    if (p.isValidating) {
        const safePct = Math.min(100, Math.max(0, Math.round(pct || 0)));
        assyEl.classList.add('hidden');
        needEl.classList.add('hidden');
        cctEl.classList.add('hidden');
        progEl.classList.remove('hidden');
        progEl.innerHTML = `
            <div class="flex flex-col gap-1 min-w-[180px]">
                <div class="flex items-center justify-between text-[10px] font-bold text-amber-700">
                    <span>${progLabel || 'Memvalidasi...'}</span>
                    <span class="font-mono">${safePct}%</span>
                </div>
                <div class="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div class="h-full bg-amber-500 transition-all duration-100 rounded-full" style="width: ${safePct}%"></div>
                </div>
            </div>`;
        return;
    }

    progEl.classList.add('hidden');
    progEl.innerHTML = '';
    assyEl.classList.remove('hidden');
    needEl.classList.remove('hidden');
    cctEl.classList.remove('hidden');

    if (p.errorMsg) {
        assyEl.className = 'p-2 text-center font-bold text-red-500 text-[10px]';
        assyEl.textContent = 'Rentang Error';
        needEl.className = 'p-2 text-right font-semibold text-red-400 text-[10px]';
        needEl.textContent = '-';
        cctEl.className = 'p-2 text-right font-semibold text-red-400 text-[10px]';
        cctEl.textContent = '-';
        return;
    }

    if (p.isValidated) {
        assyEl.className = 'p-2 text-center font-bold text-gray-900';
        assyEl.textContent = `${(p.targetUids || []).length} Assy`;
        needEl.className = 'p-2 text-right text-pink-700 font-bold';
        needEl.textContent = Number(p.totalNeedMaterial || 0).toLocaleString();
        cctEl.className = 'p-2 text-right text-red-600 font-bold';
        cctEl.textContent = Number(p.totalCct || 0).toLocaleString();
    } else {
        assyEl.className = 'p-2 text-center text-gray-400 text-[10px] italic';
        assyEl.textContent = 'Pilih Rentang';
        needEl.className = 'p-2 text-right text-gray-300 font-medium';
        needEl.textContent = '-';
        cctEl.className = 'p-2 text-right text-gray-300 font-medium';
        cctEl.textContent = '-';
    }
}

function renderNoWuShTable() {
    if (!Array.isArray(window.tempNoWuShParts) || window.tempNoWuShParts.length === 0) {
        safeSetHTML('nwu-validation-tbody', '<tr><td colspan="8" class="text-center p-8 text-gray-400 font-medium">Cari &amp; pilih satu atau lebih Part di kolom pencarian atas untuk langsung memvalidasi dampak Assy.</td></tr>');
        updateNoWuShSummary();
        return;
    }

    const cats = ['Terminal', 'Accessories', 'Wire', 'Tube', 'Lain-lain'];
    const baseOpts = window.noWuShPeriodOptionsHtml || '';
    const { openConflictsById, intraDupIds } = getNoWuDuplicateConflicts();
    const html = window.tempNoWuShParts.map(p => {
        const catOpts = cats.map(c => `<option value="${c}" ${p.cat === c ? 'selected' : ''}>${c}</option>`).join('');
        const startOpts = `<option value="" ${!p.pStart ? 'selected' : ''} disabled>- Pilih Awal -</option>` + baseOpts;
        const endOpts = `<option value="" ${!p.pEnd ? 'selected' : ''} disabled>- Pilih Akhir -</option>` + baseOpts + `<option value="Sekarang" class="font-bold text-sky-600">Sekarang</option>`;
        const assyInfo = p.assyCount ? `<span class="text-[10px] font-medium text-gray-400 ml-1">(${p.assyCount} Assy WU)</span>` : '';
        const openMatches = openConflictsById.get(String(p.id)) || [];
        const isIntraDup = intraDupIds.has(String(p.id));
        const isBlocked = openMatches.length > 0 || isIntraDup;
        const rowBg = isBlocked ? 'bg-red-50/90 hover:bg-red-100/80 border-l-4 border-l-red-500' : 'hover:bg-gray-50/80';
        const dupBadge = openMatches.length > 0
            ? `<span class="inline-flex items-center gap-1 bg-red-600 text-white px-1.5 py-0.5 rounded text-[9px] font-black ml-1.5">SH OPEN (Ditolak)</span>`
            : (isIntraDup ? `<span class="inline-flex items-center gap-1 bg-amber-600 text-white px-1.5 py-0.5 rounded text-[9px] font-black ml-1.5">Duplikat List</span>` : '');

        return `
        <tr id="nwu-row-${p.id}" class="border-b border-gray-100 ${rowBg}">
            <td class="p-2 text-center">
                <button onclick="removeNoWuShPart('${p.id}')" title="Hapus Part" class="text-red-500 hover:bg-red-50 p-1 rounded transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
            </td>
            <td class="p-2 font-bold ${isBlocked ? 'text-red-800' : 'text-gray-800'} whitespace-nowrap">${escapeHtml(p.part)}${assyInfo}${dupBadge}</td>
            <td class="p-2">
                <select onchange="updateNoWuPartCategory('${p.id}', this.value)" class="w-full text-[11px] border border-gray-200 rounded px-2 py-1 bg-white text-gray-700 font-semibold focus:border-amber-500 outline-none">${catOpts}</select>
            </td>
            <td class="p-2">
                <select data-nwu-start="${p.id}" onchange="updateNoWuPartStart('${p.id}', this.value)" class="w-full text-[11px] border border-gray-200 rounded px-2 py-1 bg-white text-indigo-700 font-semibold focus:border-amber-500 outline-none">${startOpts}</select>
            </td>
            <td class="p-2">
                <select data-nwu-end="${p.id}" onchange="updateNoWuPartEnd('${p.id}', this.value)" class="w-full text-[11px] border border-gray-200 rounded px-2 py-1 bg-white text-indigo-700 font-semibold focus:border-amber-500 outline-none">${endOpts}</select>
            </td>
            <td id="nwu-res-assy-${p.id}" class="p-2 text-center text-gray-400 text-[10px] italic">Menunggu...</td>
            <td id="nwu-res-need-${p.id}" class="p-2 text-right text-gray-300 font-medium">-</td>
            <td id="nwu-res-cct-${p.id}" class="p-2 text-right text-gray-300 font-medium">-</td>
            <td colspan="3" id="nwu-res-prog-${p.id}" class="p-2 hidden"></td>
        </tr>`;
    }).join('');

    safeSetHTML('nwu-validation-tbody', html);
    window.tempNoWuShParts.forEach(p => {
        const sEl = document.querySelector(`select[data-nwu-start="${p.id}"]`);
        const eEl = document.querySelector(`select[data-nwu-end="${p.id}"]`);
        if (sEl && p.pStart) sEl.value = p.pStart;
        if (eEl && p.pEnd) eEl.value = p.pEnd;
        renderNoWuShRowResult(p);
    });
    updateNoWuShSummary();
    window.refreshLucideIcons(document.getElementById('nwu-validation-tbody'));
}

async function validateSingleNoWuPart(id) {
    const partObj = window.tempNoWuShParts.find(p => String(p.id) === String(id));
    if (!partObj || !partObj.pStart || !partObj.pEnd) return false;

    const shPeriodeList = getAvailableShPeriodeWPP();
    const findIdx = (val) => {
        const v = String(val).trim();
        let idx = shPeriodeList.indexOf(v);
        if (idx === -1 && !v.includes('_')) idx = shPeriodeList.findIndex(k => k.startsWith(v));
        return idx;
    };

    const sIdx = findIdx(partObj.pStart);
    let validKeys = [];
    if (partObj.pEnd === 'Sekarang') {
        if (sIdx === -1) {
            partObj.validateSeq = (partObj.validateSeq || 0) + 1;
            partObj.isValidating = false;
            partObj.isValidated = false;
            partObj.errorMsg = 'Rentang awal tidak valid';
            renderNoWuShRowResult(partObj);
            updateNoWuShSummary();
            showToast(`Rentang awal part [${partObj.part}] tidak valid.`, 'warning');
            return false;
        }
        validKeys = shPeriodeList.slice(sIdx);
    } else {
        const eIdx = findIdx(partObj.pEnd);
        if (sIdx === -1 || eIdx === -1 || sIdx > eIdx) {
            partObj.validateSeq = (partObj.validateSeq || 0) + 1;
            partObj.isValidating = false;
            partObj.isValidated = false;
            partObj.errorMsg = 'Rentang tidak valid (Awal > Akhir)';
            renderNoWuShRowResult(partObj);
            updateNoWuShSummary();
            showToast(`Rentang periode part [${partObj.part}] tidak valid (Awal > Akhir).`, 'warning');
            return false;
        }
        validKeys = shPeriodeList.slice(sIdx, eIdx + 1);
    }

    const rowSeq = (partObj.validateSeq || 0) + 1;
    partObj.validateSeq = rowSeq;
    const modalSeq = window._noWuShValidateSeq;

    partObj.isValidating = true;
    partObj.isValidated = false;
    partObj.errorMsg = '';
    partObj.targetUids = [];
    partObj.totalNeedMaterial = 0;
    partObj.totalCct = 0;

    const totalMaster = globalMasterData.length;
    renderNoWuShRowResult(partObj, 5, 'Memindai DB...');
    updateNoWuShSummary();
    await new Promise(r => setTimeout(r, 0));
    if (rowSeq !== partObj.validateSeq || modalSeq !== window._noWuShValidateSeq) return false;

    const validKeySet = new Set(validKeys);
    const relevantAssySet = new Set(partObj.relevantAssys || []);
    const usageMap = partObj.usageMap || {};
    const wipMap = new Map();
    globalWipData.forEach(w => wipMap.set(w._uid, w));

    let totalCct = 0;
    let totalNeed = 0;
    const uids = [];
    const chunkSize = 2000;

    for (let mIdx = 0; mIdx < totalMaster; mIdx += chunkSize) {
        if (rowSeq !== partObj.validateSeq || modalSeq !== window._noWuShValidateSeq) return false;
        const end = Math.min(mIdx + chunkSize, totalMaster);
        for (let j = mIdx; j < end; j++) {
            const m = globalMasterData[j];
            if (m._status === 'CLOSED') continue;
            const cleanA = superCleanAssy(m.ASSY);
            if (!relevantAssySet.has(cleanA)) continue;
            const mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
            if (!validKeySet.has(mPwKey)) continue;

            const w = wipMap.get(m._uid);
            totalCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));
            const usage = usageMap[cleanA] || 1;
            totalNeed += parseFloat(m['QTY'] || 0) * usage;
            uids.push(m._uid);
        }

        const pct = totalMaster > 0 ? Math.min(99, Math.round((end / totalMaster) * 100)) : 100;
        renderNoWuShRowResult(partObj, pct, `${end.toLocaleString('id-ID')} / ${totalMaster.toLocaleString('id-ID')}`);
        await new Promise(r => setTimeout(r, 0));
    }

    if (rowSeq !== partObj.validateSeq || modalSeq !== window._noWuShValidateSeq) return false;

    partObj.targetUids = uids;
    partObj.totalNeedMaterial = totalNeed;
    partObj.totalCct = totalCct;
    partObj.isValidating = false;
    partObj.isValidated = true;
    partObj.errorMsg = '';

    renderNoWuShRowResult(partObj);
    updateNoWuShSummary();
    return true;
}

window.confirmNoWuSh = async function() {
    if (!Array.isArray(window.tempNoWuShParts) || window.tempNoWuShParts.length === 0) {
        showToast('Pilih minimal 1 Part dari pencarian terlebih dahulu!', 'warning');
        return;
    }

    const { openConflictsById, intraDupIds } = getNoWuDuplicateConflicts();
    if (openConflictsById.size > 0 || intraDupIds.size > 0) {
        renderNoWuShTable();
        const conflictNames = window.tempNoWuShParts
            .filter(p => openConflictsById.has(String(p.id)) || intraDupIds.has(String(p.id)))
            .map(p => p.part);
        showToast(`DITOLAK: ${conflictNames.length} Part masih berstatus SH OPEN / duplikat (${conflictNames.slice(0, 3).join(', ')}). Hapus Part duplikat terlebih dahulu!`, 'error');
        return;
    }

    const missingParts = window.tempNoWuShParts.filter(p => !p.pStart || !p.pEnd).map(p => p.part);
    if (missingParts.length > 0) {
        showToast(`Lengkapi Rentang Awal & Akhir untuk: ${missingParts.slice(0, 3).join(', ')}`, 'warning');
        return;
    }
    const invalidParts = window.tempNoWuShParts.filter(p => p.errorMsg).map(p => p.part);
    if (invalidParts.length > 0) {
        showToast(`Perbaiki rentang tidak valid untuk: ${invalidParts.slice(0, 3).join(', ')}`, 'warning');
        return;
    }

    const btn = document.getElementById('btn-save-no-wu-sh');
    for (const p of window.tempNoWuShParts) {
        if (!p.isValidated || p.isValidating) {
            const ok = await validateSingleNoWuPart(p.id);
            if (!ok) return;
        }
    }

    const postCheck = getNoWuDuplicateConflicts();
    if (postCheck.openConflictsById.size > 0 || postCheck.intraDupIds.size > 0) {
        renderNoWuShTable();
        showToast('DITOLAK: Terdapat Part yang sudah berstatus SH OPEN di sistem. Hapus Part duplikat terlebih dahulu!', 'error');
        return;
    }

    const dateToday = getTodayDateStr().split('-').reverse().join('-');
    const baseId = Date.now() * 1000;
    const updatedCats = [];

    window.tempNoWuShParts.forEach((p, idx) => {
        globalShMaterials.push({
            partName: p.part,
            type: p.cat,
            itemId: p.part,
            startPeriod: p.pStart,
            endPeriod: p.pEnd,
            targetUids: p.targetUids || [],
            affectedAssys: p.relevantAssys || [],
            assyUsageMap: p.usageMap || {},
            totalNeedMaterial: p.totalNeedMaterial || 0,
            totalCct: p.totalCct || 0,
            tanggalSH: dateToday,
            estimasiKedatangan: null,
            remarks: null,
            id: baseId + idx,
            tanggalKedatangan: null,
            inputter: activeUserPin ? AUTH_PROFILES[activeUserPin] : 'Sistem'
        });

        const wuEntry = globalWhereUsedDB[p.partKey || String(p.part).toUpperCase()];
        if (wuEntry && p.cat && wuEntry.c !== p.cat) {
            updatedCats.push({
                part: p.part,
                category: p.cat,
                usageMap: p.usageMap || {},
                assys: p.relevantAssys || []
            });
        }
    });

    await executeSilentCRUD(async () => {
        await persistShMaterialsSafely(null, 'Data SH (Tanpa WhereUsed) ditambahkan');
        if (updatedCats.length > 0) {
            upsertWhereUsedEntries(updatedCats, { changeLabel: 'Kategori Master Where-Used diperbarui' });
        }
    }, `${window.tempNoWuShParts.length} Material Shortage Berhasil Ditetapkan!`, btn);
    closeNoWuShModal();
};

window.removeMasterFile = function(filename) {
    requireSuperAdmin(async () => {
        if(confirm(`Yakin ingin MENCABUT seluruh data yang berasal dari file: ${filename}?`)) {
            globalMasterData = globalMasterData.filter(m => m._sourceFile !== filename);
            uploadedMasterFiles = uploadedMasterFiles.filter(f => f !== filename);
            try {
                await db.collection("wip_dashboard").doc("master_file_" + filename + "_meta").delete().catch(()=>{});
                await syncMasterToCloud();
                safeSetText('info-master-count', globalMasterData.length.toLocaleString() + ' Assy');
                renderUploadedFiles();
                try { setupControlHeaders(); } catch(e){}
                await recalculateValidation();
                showToast(`Data dari file ${filename} berhasil dicabut.`, 'success');
            } catch(e) {}
        }
    });
};

async function removeWipFile(filename) {
    if(confirm(`Yakin ingin MENCABUT data WIP yang berasal dari file: ${filename}?`)) {
        if (globalWipData.length > 0) {
            const currentSnap = buildCompactWipSnapshot(globalWipData);
            if (window.__wipRemovedSinceLastUpload && Array.isArray(globalPrevWipSnapshot) && globalPrevWipSnapshot.length > 0) {
                const mergedSnapMap = new Map();
                globalPrevWipSnapshot.forEach(s => { if (s && s._cleanUid) mergedSnapMap.set(s._cleanUid, s); });
                currentSnap.forEach(s => { if (s && s._cleanUid) mergedSnapMap.set(s._cleanUid, s); });
                globalPrevWipSnapshot = Array.from(mergedSnapMap.values());
            } else {
                globalPrevWipSnapshot = currentSnap;
            }
            window.__wipRemovedSinceLastUpload = true;
        }
        globalWipData = globalWipData.filter(w => w._sourceFile !== filename);
        uploadedWipFiles = uploadedWipFiles.filter(f => f !== filename);
        try {
            if (globalPrevWipSnapshot.length > 0) {
                await saveDB('wip_prev_snapshot', globalPrevWipSnapshot);
            }
            await db.collection("wip_dashboard").doc("wip_file_" + filename + "_meta").delete().catch(()=>{});
            await syncWipToCloud();
            renderUploadedFiles();
            await recalculateValidation();
            showToast(`Data WIP dari file ${filename} berhasil dicabut.`, 'success');
        } catch(e) {}
    }
}

// ==========================================
// FUNGSI OTORISASI SUPER ADMIN KHUSUS
// ==========================================
window.requireSuperAdmin = function(callback) {
    let code = prompt("RESTRICTED AREA: Masukkan kode Super Admin untuk mengeksekusi perintah ini:");
    if (code === "EKAGANTENG2026") {
        callback();
    } else if (code !== null && code !== "") {
        showToast("Kode Super Admin Salah! Akses Ditolak.", "error");
    }
};

const dropZoneMaster = document.getElementById('drop-zone-master'); const fileInputMaster = document.getElementById('file-input-master');

// Gembok event Click
dropZoneMaster.addEventListener('click', () => requireSuperAdmin(() => fileInputMaster.click()));

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(e => { dropZoneMaster.addEventListener(e, preventD, false); document.body.addEventListener(e, preventD, false); });
['dragenter', 'dragover'].forEach(e => dropZoneMaster.addEventListener(e, () => dropZoneMaster.classList.add('drag-active'), false));
['dragleave', 'drop'].forEach(e => dropZoneMaster.addEventListener(e, () => dropZoneMaster.classList.remove('drag-active'), false));

// Gembok event Drag & Drop
dropZoneMaster.addEventListener('drop', (e) => { 
    if(e.dataTransfer.files.length > 0) {
        requireSuperAdmin(() => processMasterFiles(e.dataTransfer.files));
    }
});

fileInputMaster.addEventListener('change', (e) => { if(e.target.files.length > 0) processMasterFiles(e.target.files); });

async function processMasterFiles(files) {
    if(!isFirebaseActive) { showToast("Firebase belum aktif!", "error"); return; }
    const overlay = document.getElementById('loading-overlay'); overlay.classList.remove('hidden');
    let newAssyCount = 0; let updatedAssyCount = 0;
    
    for(let i=0; i<files.length; i++) {
        let file = files[i];
        let pct = Math.floor((i / files.length) * 100);
        setLoaderState('Membaca File Master...', `Memproses ${file.name}`, pct, `File ${i+1} dari ${files.length}`);
        
        try {
            let fileObj = await readExcelFile(file);
            let workbook = XLSX.read(fileObj.data, {type: 'array'});
            
            globalMasterData = globalMasterData.filter(m => m._sourceFile !== file.name);
            
            let totalSheets = workbook.SheetNames.length;
            let sheetsToProcess = totalSheets > 1 ? totalSheets - 1 : 1;
            
            for(let s=0; s<sheetsToProcess; s++) {
                let sheetName = workbook.SheetNames[s];
                const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {header: 1});
                
                let headerIndex = -1;
                for (let r = 0; r < jsonData.length; r++) { 
                    if (!jsonData[r] || !Array.isArray(jsonData[r])) continue;
                    let rowStr = jsonData[r].map(c => String(c).toUpperCase()).join('|');
                    if (rowStr.includes('CUSTOMER') && rowStr.includes('ASSY')) { headerIndex = r; break; } 
                }
                
                if(headerIndex !== -1) {
                    let rawHeaders = jsonData[headerIndex];
                    let mappedHeaders = rawHeaders.map(h => {
                        if (!h) return '';
                        let cleanH = String(h).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
                        if (cleanH === 'ASSY NO' || cleanH === 'ASSY NO.') return 'ASSY';
                        if (cleanH === 'TOTAL CCT ') return 'TOTAL CCT'; 
                        return cleanH;
                    });
                    mappedHeaders.forEach(h => { if(h) masterHeadersSet.add(h); });

                    for (let r = headerIndex + 1; r < jsonData.length; r++) {
                        if (r % 3000 === 0) {
                            setLoaderState('Membaca File Master...', `Memproses baris ${r.toLocaleString()} / ${jsonData.length.toLocaleString()}`, Math.floor((r/jsonData.length)*100), `File ${i+1} dari ${files.length}`);
                            await new Promise(resolve => setTimeout(resolve, 0));
                        }
                        const row = jsonData[r]; if(!row || row.length === 0) continue;
                        let obj = {};
                        mappedHeaders.forEach((h, index) => { 
                            if(h && row[index] !== undefined) {
                                let finalH = h;
                                let counter = 2;
                                while(obj[finalH] !== undefined) {
                                    finalH = h + '_' + counter;
                                    counter++;
                                }
                                let val = row[index];
                                if (isDateColumn(finalH) && typeof val === 'number' && val > 30000) obj[finalH] = formatExcelDateStr(val);
                                else obj[finalH] = val;
                            } 
                        });
                        
                        if(!obj['ASSY']) continue;
                        
                        let lineVal = String(obj['LINE'] || obj['LINE '] || '').toUpperCase();
                        if (lineVal.includes('PROTO') || /\bPT\b/.test(lineVal) || lineVal === 'LINE PT') continue;

                        let rawQty = obj['QTY'] !== undefined ? obj['QTY'] : (obj['Qty'] !== undefined ? obj['Qty'] : obj['qty']);
                        let qtyVal = parseFloat(rawQty || 0);
                        let cctVal = parseFloat(obj['CCT'] || obj['QTY CCT'] || 0);
                        obj['QTY'] = qtyVal;
                        obj['TOTAL CCT'] = qtyVal * cctVal;

                        let assyStr = String(obj['ASSY']).trim().toUpperCase();
                        let perStr = String(obj['PERIODE'] || '').trim().toUpperCase();
                        let wpStr = String(obj['WP'] || '').trim().toUpperCase();
                        let uid = `${assyStr}_${perStr}_${wpStr}`;
                        
                        obj._uid = uid; obj._sourceFile = file.name;

                        let existingIdx = globalMasterData.findIndex(m => m._uid === uid);
                        if(existingIdx !== -1) {
                            Object.assign(globalMasterData[existingIdx], obj); 
                            if(!globalMasterData[existingIdx]._status) globalMasterData[existingIdx]._status = 'CND 1';
                            updatedAssyCount++;
                        } else {
                            obj._status = 'CND 1'; globalMasterData.push(obj); newAssyCount++;
                        }
                    }
                }
            }
        } catch(err) { console.error(err); showToast(`Error pada file ${file.name}`, 'error'); }
    }
    
    masterHeaders = sanitizeHeaders(Array.from(masterHeadersSet));
    
    try {
        await saveDB('master_headers', masterHeaders);
        await syncMasterToCloud((pct) => {
            setLoaderState('Menyimpan ke Cloud...', 'Sinkronisasi Master Data', pct, 'Proses Upload Database');
        });
        
        setLoaderState('Menyelesaikan...', 'Merender tampilan UI', 99, '');
        await new Promise(resolve => setTimeout(resolve, 100));

        try { setupControlHeaders(); } catch(e){}
        updateInputStats(); updateGlobalThresholdUI(); renderUploadedFiles();
        
        document.getElementById('nav-center-menus').classList.remove('hidden'); document.getElementById('nav-center-menus').classList.add('flex');
        document.getElementById('global-threshold-bar').classList.remove('hidden');
        document.getElementById('btn-reset').classList.remove('hidden');
        
        stopLoadingNotes();
        overlay.classList.add('hidden');
        showToast(`Master Update Selesai: ${newAssyCount} Baru, ${updatedAssyCount} Ditimpa.`, 'success');
        
        if(globalWipData.length > 0) await recalculateValidation(true); // Render dari cloud, jangan diupload balik!
        else switchTab('overview');
    } catch(e) { stopLoadingNotes(); overlay.classList.add('hidden'); }
}

const dropZoneWip = document.getElementById('drop-zone-wip'); const fileInputWip = document.getElementById('file-input-wip');
dropZoneWip.addEventListener('click', () => fileInputWip.click());
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(e => { dropZoneWip.addEventListener(e, preventD, false); document.body.addEventListener(e, preventD, false); });
['dragenter', 'dragover'].forEach(e => dropZoneWip.addEventListener(e, () => dropZoneWip.classList.add('drag-active'), false));
['dragleave', 'drop'].forEach(e => dropZoneWip.addEventListener(e, () => dropZoneWip.classList.remove('drag-active'), false));
dropZoneWip.addEventListener('drop', (e) => { if(e.dataTransfer.files.length > 0) processWIPFiles(e.dataTransfer.files); });
fileInputWip.addEventListener('change', (e) => { if(e.target.files.length > 0) processWIPFiles(e.target.files); });

async function processWIPFiles(files) {
    if(!isFirebaseActive) { showToast("Firebase belum aktif!", "error"); return; }
    if(globalMasterData.length === 0) { showToast('Upload Master Data (MPP) terlebih dahulu!', 'warning'); return; }
    
    const overlay = document.getElementById('loading-overlay'); overlay.classList.remove('hidden');
    let wipCycleStr = getWipCycleDateStr();
    window.currentActiveWipCycleDate = wipCycleStr;
    window.__wipRemovedSinceLastUpload = false;

    // Tangkap daftar Assy pada Report WIP sebelumnya untuk mendeteksi item yang Closed hari ini
    const prevSourceRows = (globalWipData && globalWipData.length > 0)
        ? globalWipData
        : (Array.isArray(globalPrevWipSnapshot) ? globalPrevWipSnapshot : []);
    const prevWipMap = new Map();
    prevSourceRows.forEach(r => {
        const cleanUid = getCleanWipUid(r);
        if (cleanUid && cleanUid !== '__') prevWipMap.set(cleanUid, r);
    });

    for(let i=0; i<files.length; i++) {
        let file = files[i];
        let pct = Math.floor((i / files.length) * 100);
        setLoaderState('Menyiapkan Validasi...', `Memproses WIP: ${file.name}`, pct, `File ${i+1}/${files.length}`);

        try {
            let fileObj = await readExcelFile(file);
            let workbook = XLSX.read(fileObj.data, {type: 'array'});
            const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {header: 1});

            globalWipData = globalWipData.filter(w => w._sourceFile !== file.name);

            let headerIndex = -1;
            for (let r = 0; r < jsonData.length; r++) { 
                if (!jsonData[r] || !Array.isArray(jsonData[r])) continue;
                let rowStr = jsonData[r].map(c => String(c).toUpperCase()).join('|');
                if (rowStr.includes('CUSTOMER') && rowStr.includes('ASSY')) { headerIndex = r; break; } 
            }

            if(headerIndex !== -1) {
                let rawHeaders = jsonData[headerIndex];
                let headers = rawHeaders.map(h => {
                    if(!h) return '';
                    let cleanH = String(h).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
                    if (cleanH === 'ASSY NO' || cleanH === 'ASSY NO.') return 'ASSY';
                    return cleanH;
                });
                
                if(!headers[2] || String(headers[2]).trim() === '') headers[2] = 'LINE';
                
                for (let r = headerIndex + 1; r < jsonData.length; r++) {
                    if (r % 3000 === 0) {
                        setLoaderState('Membaca Report WIP...', `Memproses baris ${r.toLocaleString()} / ${jsonData.length.toLocaleString()}`, Math.floor((r/jsonData.length)*100), `File ${i+1}/${files.length}`);
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }
                    const row = jsonData[r]; if(!row || row.length === 0 || !row[0]) continue;
                    let obj = {}; 
                    headers.forEach((cleanH, idx) => { 
                        if(cleanH && row[idx] !== undefined) { 
                            let finalH = cleanH;
                            let counter = 2;
                            while(obj[finalH] !== undefined) {
                                finalH = cleanH + '_' + counter;
                                counter++;
                            }
                            let val = row[idx];
                            if (isDateColumn(finalH) && typeof val === 'number' && val > 30000) obj[finalH] = formatExcelDateStr(val);
                            else obj[finalH] = val;
                        } 
                    });

                    let lineVal = String(obj['LINE'] || '').toUpperCase();
                    if (lineVal.includes('PROTO') || /\bPT\b/.test(lineVal) || lineVal === 'LINE PT') continue;

                    let ppValRaw = String(obj['PP'] || '').trim();
                    if (ppValRaw === '-' || ppValRaw === '') continue; 
                    let ppVal = parseFloat(ppValRaw);
                    if(isNaN(ppVal) || ppVal <= 0) continue; 
                    
                    let cctVal = parseFloat(obj['CCT'] || obj['QTY CCT'] || 0);
                    obj['PP CCT'] = ppVal * cctVal;

                    let assy = String(obj['ASSY'] || '').trim().toUpperCase();
                    let perStr = String(obj['PERIODE'] || '').trim().toUpperCase();
                    let wpStr = String(obj['WP'] || '').trim().toUpperCase();
                    let uid = `${assy}_${perStr}_${wpStr}`;
                    
                    obj._uid = uid; obj._sourceFile = file.name;
                    
                    let existingIdx = globalWipData.findIndex(w => w._uid === uid);
                    if(existingIdx !== -1) globalWipData[existingIdx] = obj;
                    else globalWipData.push(obj);

                    let masterIdx = globalMasterData.findIndex(m => m._uid === uid);
                    if(masterIdx === -1) {
                        let wpPrefix = getWPP(wpStr);
                        let pwKey = `${perStr}_${wpPrefix}`;
                        let stwcVal = globalSTWCSettings[pwKey] || ""; 
                        
                        let newMasterObj = { ...obj, _status: 'CND 1', 'TOTAL CCT': obj['PP CCT'] || 0, STWC: stwcVal };
                        
                        let wppMatches = globalMasterData.filter(m => m.PERIODE === perStr && getWPP(String(m.WP || '').trim()) === wpPrefix);
                        
                        if (wppMatches.length > 0 && wppMatches[0].STWC) {
                            newMasterObj.STWC = wppMatches[0].STWC;
                        } else if (stwcVal) {
                            newMasterObj.STWC = stwcVal;
                        } else {
                            newMasterObj.STWC = ""; // Kosongkan agar PPIC mengatur manual
                        }
                        globalMasterData.push(newMasterObj);
                    }
                }
            } else { showToast(`Format File WIP Salah: ${file.name}`, 'error'); }
        } catch(err) { console.error(err); showToast(`Error WIP ${file.name}`, 'error'); }
    }

    try {
        // Bandingkan WIP sebelumnya vs WIP sekarang -> ambil item yang sebelumnya ada di WIP lalu sekarang sudah tidak ada
        const todayStr = getTodayDateStr();
        const currentWipUidSet = new Set();
        globalWipData.forEach(r => {
            const cUid = getCleanWipUid(r);
            if (cUid && cUid !== '__') currentWipUidSet.add(cUid);
        });

        const masterCleanMap = new Map();
        globalMasterData.forEach(m => {
            masterCleanMap.set(getCleanWipUid(m), m);
        });

        if (prevWipMap.size > 0) {
            const newlyClosedFromWip = [];
            prevWipMap.forEach((prevRow, cleanUid) => {
                if (!currentWipUidSet.has(cleanUid)) {
                    const m = masterCleanMap.get(cleanUid);
                    if (m) {
                        m._status = 'CLOSED';
                        m._closedDate = todayStr;
                    }
                    const qtyVal = parseFloat(prevRow.QTY || (m && m.QTY) || 0) || 0;
                    const cctVal = parseFloat(prevRow.CCT || prevRow['QTY CCT'] || (m && (m.CCT || m['QTY CCT'])) || 0) || 0;
                    const ppCctVal = parseFloat(prevRow['PP CCT'] || prevRow['TOTAL CCT'] || (m && m['TOTAL CCT']) || 0) || 0;
                    newlyClosedFromWip.push({
                        _uid: (m && m._uid) || prevRow._uid || cleanUid,
                        _cleanUid: cleanUid,
                        ASSY: prevRow.ASSY || (m && m.ASSY) || '-',
                        PERIODE: String(prevRow.PERIODE || (m && m.PERIODE) || '-').trim().toUpperCase(),
                        WP: prevRow.WP || (m && m.WP) || '-',
                        QTY: qtyVal,
                        CCT: cctVal,
                        'PP CCT': ppCctVal,
                        'TOTAL CCT': ppCctVal,
                        STWC: prevRow.STWC || (m && m.STWC) || '',
                        _closedDate: todayStr
                    });
                }
            });

            const existingRecordsFiltered = (globalClosedTodayRecords && Array.isArray(globalClosedTodayRecords.items))
                ? globalClosedTodayRecords.items.filter(item => !currentWipUidSet.has(item._cleanUid || getCleanWipUid(item)))
                : [];

            if (newlyClosedFromWip.length > 0) {
                const existingForToday = (globalClosedTodayRecords.date === todayStr) ? existingRecordsFiltered : [];
                const mergedClosedMap = new Map();
                existingForToday.forEach(item => {
                    mergedClosedMap.set(item._cleanUid || getCleanWipUid(item), item);
                });
                newlyClosedFromWip.forEach(item => {
                    mergedClosedMap.set(item._cleanUid, item);
                });

                globalClosedTodayRecords = {
                    date: todayStr,
                    cycleDate: wipCycleStr,
                    items: Array.from(mergedClosedMap.values())
                };
            } else if (existingRecordsFiltered.length > 0) {
                globalClosedTodayRecords = {
                    date: globalClosedTodayRecords.date || todayStr,
                    cycleDate: globalClosedTodayRecords.cycleDate || wipCycleStr,
                    items: existingRecordsFiltered
                };
            }

            if (globalClosedTodayRecords.items && globalClosedTodayRecords.items.length > 0) {
                saveCachedClosedTodayRecords(globalClosedTodayRecords);
                await saveDB('closed_today_records', globalClosedTodayRecords);
            }
        }

        // Perbarui snapshot WIP terbaru sebagai pembanding upload WIP berikutnya
        globalPrevWipSnapshot = buildCompactWipSnapshot(globalWipData);
        await saveDB('wip_prev_snapshot', globalPrevWipSnapshot);

        // Simpan WIP Harian dan pastikan selesai sebelum proses berikutnya
        await syncWipToCloud(); 
        
        await saveDB('last_wip_date', wipCycleStr);
        window.lastWipUpdateDate = wipCycleStr;
        safeSetText('info-last-sync', wipCycleStr);
        updateStaleWipBanner();
        
        updateInputStats(); renderUploadedFiles();
        
        updateWipDependencies();
        if (globalUniquePeriodeWPP.length > 0) {
            await saveDB('last_wip_periode_wpp', globalUniquePeriodeWPP);
        }
        updateGlobalThresholdUI(); 
        
        // Kalkulasi ulang status & _closedDate lalu simpan Master Konsolidasi setelah status final terbentuk
        await recalculateValidation(false);
        
        await window.checkWeeklyConsolidation();

        // Auto-Refresh Sync ke/dari Google Sheet setiap kali proses Upload WIP selesai
        try {
            if (typeof window.syncShToGsheetNow === 'function') {
                await window.syncShToGsheetNow('AutoSync Upload WIP Harian', { showFeedback: false });
            }
        } catch (shSyncErr) {
            console.warn('AutoSync SH GSheet setelah Upload WIP:', shSyncErr);
        }
        try {
            if (typeof window.syncPaylaterFromGSheet === 'function') {
                await window.syncPaylaterFromGSheet({ silent: true, autoFromWip: true });
            }
        } catch (pySyncErr) {
            console.warn('AutoSync Paylater GSheet setelah Upload WIP:', pySyncErr);
        }
        
        stopLoadingNotes();
        overlay.classList.add('hidden');
        
    } catch(e) { stopLoadingNotes(); overlay.classList.add('hidden'); }
}

// ==========================================
// STWC SETTING MODAL LOGIC
// ==========================================
function openStwcModal() {
    if (typeof window.canEditSettings === 'function' && !window.canEditSettings()) {
        showToast('Pengaturan STWC hanya tersedia untuk akun yang login.', 'info');
        return;
    }
    const tbody = document.getElementById('stwc-tbody');
    let html = '';
    
    // Re-sync Unique WPP list just in case
    updateWipDependencies();
    
    if(globalUniquePeriodeWPP.length === 0) {
        html = `<tr><td colspan="3" class="text-center p-4 text-gray-400">Belum ada data WPP terdaftar.</td></tr>`;
    } else {
        globalUniquePeriodeWPP.forEach(pwKey => {
            let [per, wpp] = pwKey.split('_');
            
            let currentStwc = globalSTWCSettings[pwKey] || '';
            if(!currentStwc) {
                let mppMatch = globalMasterData.find(m => String(m.PERIODE).trim() === String(per).trim() && parseInt(getWPP(m.WP || '')) === parseInt(wpp) && m.STWC && m.STWC !== '-' && m.STWC !== '');
                if(mppMatch) currentStwc = mppMatch.STWC;
            }

            let inputVal = '';
            if(currentStwc) {
                let parts = currentStwc.split('-');
                if(parts.length === 3) inputVal = `${parts[2]}-${parts[1]}-${parts[0]}`; // To YYYY-MM-DD for input date
            }
            html += `
            <tr class="hover:bg-gray-50 transition">
                <td class="p-2 font-bold text-gray-800">${per}</td>
                <td class="p-2 text-center font-mono text-indigo-600 font-bold">${wpp}</td>
                <td class="p-2 text-right">
                    <input type="date" id="input_stwc_${pwKey}" value="${inputVal}" class="border border-gray-300 rounded px-2 py-1 outline-none focus:border-indigo-500 text-xs text-gray-700">
                </td>
            </tr>`;
        });
    }
    tbody.innerHTML = html;
    document.getElementById('stwc-modal').classList.remove('hidden');
}

function closeStwcModal() { document.getElementById('stwc-modal').classList.add('hidden'); }

async function saveStwcSettings() {
    setLoaderState('Menyimpan Pengaturan...', 'Memperbarui seluruh STWC di Database Bersih', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');

    globalUniquePeriodeWPP.forEach(pwKey => {
        let el = document.getElementById(`input_stwc_${pwKey}`);
        if(el && el.value) {
            let parts = el.value.split('-');
            globalSTWCSettings[pwKey] = `${parts[2]}-${parts[1]}-${parts[0]}`; // Back to DD-MM-YYYY
        } else {
            delete globalSTWCSettings[pwKey];
        }
    });

    globalMasterData.forEach(m => {
        let pwKey = (m.PERIODE || '-') + '_' + getWPP(m.WP || '-');
        if (globalSTWCSettings[pwKey]) {
            m.STWC = globalSTWCSettings[pwKey];
        }
    });

    try {
        await saveDB('stwc_settings', globalSTWCSettings);
        // Kita menghapus syncMasterToCloud disini, cukup kalkulasi UI saja
        await recalculateValidation(true); 
        closeStwcModal();
        showToast('Konfigurasi STWC Berhasil Diterapkan.', 'success');
    } catch(e) { document.getElementById('loading-overlay').classList.add('hidden'); }
}

// ==========================================
// 5. DASHBOARD OVERVIEW & MULTI THRESHOLD
// ==========================================
function updateGlobalThresholdUI() {
    const selCutoff = document.getElementById('cutoff-wpp-select');
    const selDelay = document.getElementById('delay-wpp-select');
    
    let html = globalUniquePeriodeWPP.length === 0 ? `<option value="">- Data Kosong -</option>` : '';
    globalUniquePeriodeWPP.forEach(key => { 
        let [per, wp] = key.split('_'); 
        html += `<option value="${key}">Periode: ${per} - WPP: ${wp}</option>`; 
    });
    
    if(selCutoff && selDelay) {
        safeSetHTML('cutoff-wpp-select', html); safeSetHTML('delay-wpp-select', html);
        selCutoff.value = globalCutoffPWKey;
        selDelay.value = globalDelayPWKey;
    }
    if (typeof window.syncMacosSpecialDockState === 'function') window.syncMacosSpecialDockState();
}

window.attemptUpdateCutoff = function(selectEl) {
    let newVal = selectEl.value;
    // Kembalikan visual ke nilai awal sebelum proses Auth selesai
    selectEl.value = globalCutoffPWKey || selectEl.options[0].value; 
    
    requireAccess(['110603', '111111'], () => {
        selectEl.value = newVal; // Terapkan nilai baru karena auth berhasil
        updateCutoffThreshold(newVal);
    });
};

window.attemptUpdateDelay = function(selectEl) {
    let newVal = selectEl.value;
    // Kembalikan visual ke nilai awal sebelum proses Auth selesai
    selectEl.value = globalDelayPWKey || selectEl.options[0].value; 
    
    requireAccess(['110603', '111111'], () => {
        selectEl.value = newVal; // Terapkan nilai baru karena auth berhasil
        updateDelayThreshold(newVal);
    });
};

async function updateCutoffThreshold(val) { globalCutoffPWKey = val; await saveDB('global_cutoff_key', val); refreshDashboards(); }
async function updateDelayThreshold(val) { globalDelayPWKey = val; await saveDB('global_delay_key', val); refreshDashboards(); }

function refreshDashboards() {
    const isOverview = !document.getElementById('view-overview')?.classList.contains('hidden');
    if(isOverview) renderOverviewDashboard();
    const isReport = !document.getElementById('view-report')?.classList.contains('hidden');
    if(isReport) renderReportWIP();
}

async function recalculateValidation(skipMasterSync = false) {
    if(!isFirebaseActive) return;
    if (globalMasterData.length === 0) return;

    const overlay = document.getElementById('loading-overlay');
    if(overlay) overlay.classList.remove('hidden');
    setLoaderState('Menghitung Ulang...', 'Auto-Expand SH & Validasi Tanggal', 0, '');

    // ==========================================
    // SISTEM PELINDUNG & MERGE DATA SH (ANTI-RESET)
    // ==========================================
    let isShModified = false;
    try {
        let cloudShData = await loadDB('sh_materials');
        if (Array.isArray(cloudShData) && cloudShData.length > 0) {
            const prevLocalLen = Array.isArray(globalShMaterials) ? globalShMaterials.length : 0;
            globalShMaterials = mergeShMaterialArrays(cloudShData, globalShMaterials, {
                deletedIds: deletedShIdsSession,
                preferCloudManual: true
            });
            if (globalShMaterials.length !== prevLocalLen) {
                saveCachedShMaterials(globalShMaterials);
            }
        }
    } catch (e) {
        console.warn("Gagal mengambil backup Cloud SH, menggunakan memori lokal.");
    }

    // ==========================================
    // MESIN AUTO-EXPAND SH (WATCHLIST NON-EXISTENT ASSYS)
    // ==========================================
    let wipMapTemp = new Map(); globalWipData.forEach(w => wipMapTemp.set(w._uid, w));
    const shPeriodeWppList = typeof getAvailableShPeriodeWPP === 'function' ? getAvailableShPeriodeWPP() : [];
    const findShPwIdx = (val) => {
        let v = String(val || '').trim();
        if (!v) return -1;
        let idx = shPeriodeWppList.indexOf(v);
        if (idx === -1 && !v.includes('_')) idx = shPeriodeWppList.findIndex(k => k.startsWith(v));
        return idx;
    };

    globalShMaterials.forEach(sh => {
        if (sh.tanggalKedatangan === null && sh.affectedAssys && sh.affectedAssys.length > 0 && shPeriodeWppList.length > 0) {
            let startIndex = findShPwIdx(sh.startPeriod);
            let validPwKeys = [];
            if (sh.endPeriod === 'Sekarang') {
                if (startIndex !== -1) validPwKeys = shPeriodeWppList.slice(startIndex);
            } else {
                let endIndex = findShPwIdx(sh.endPeriod);
                if (startIndex !== -1 && endIndex !== -1 && startIndex <= endIndex) validPwKeys = shPeriodeWppList.slice(startIndex, endIndex + 1);
            }

            if (validPwKeys.length > 0) {
                let newUids = globalMasterData.filter(m => {
                    if (m._status === 'CLOSED') return false;
                    let mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
                    return validPwKeys.includes(mPwKey) && sh.affectedAssys.includes(superCleanAssy(m.ASSY));
                }).map(m => m._uid);

                let oldUidCount = sh.targetUids ? sh.targetUids.length : 0;
                let mergedUids = Array.from(new Set([...(sh.targetUids || []), ...newUids]));

                if (mergedUids.length > oldUidCount) { // Jika mendeteksi ada Assy target yang baru diupload!
                    sh.targetUids = mergedUids;
                    let newCct = 0;
                    let newNeed = 0;
                    sh.targetUids.forEach(uid => {
                        let m = globalMasterData.find(x => x._uid === uid);
                        if (m) {
                            let w = wipMapTemp.get(uid);
                            newCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));

                            let cleanA = superCleanAssy(m.ASSY);
                            let usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
                            let qtyDisplay = parseFloat(m['QTY'] || 0);
                            newNeed += (qtyDisplay * usage);
                        }
                    });
                    sh.totalCct = newCct;
                    sh.totalNeedMaterial = newNeed;
                    isShModified = true;
                }
            }
        }
    });
    if (isShModified) {
        await persistShMaterialsSafely(null, 'List Assy terdampak SH disinkronkan', { preferCloudManual: true });
        try { renderShMaterials(); } catch (e) {}
    }
    // ==========================================

    let today = new Date(); today.setHours(0,0,0,0);
    let todayStr = getTodayDateStr();
    let wipCycleStr = getWipCycleDateStr();
    let todayTime = today.getTime();

    let wipUidSet = new Set();
    let wipRowMap = new Map();

    globalWipData.forEach(row => {
        let assyClean = superCleanAssy(row.ASSY);
        let wpClean = superCleanAssy(row.WP);
        let per = String(row.PERIODE || '').trim().toUpperCase();
        let uid = `${assyClean}_${per}_${wpClean}`;
        wipUidSet.add(uid); 
        wipRowMap.set(uid, row);
    });

    let closedCount = 0; let cnd3Count = 0; let cnd2Count = 0; let openCount = 0;

    globalMasterData.forEach(masterRow => {
        let assyClean = superCleanAssy(masterRow.ASSY);
        let wpClean = superCleanAssy(masterRow.WP);
        let per = String(masterRow.PERIODE || '').trim().toUpperCase();
        let uidMatch = `${assyClean}_${per}_${wpClean}`;
        
        // Cek apakah Assy ini termasuk Rocket
        let actualStwc = masterRow['STWC'];
        let isRocket = false;
        let rocketMatch = globalAssyRocket.find(r => r.assy === assyClean && r.wp === wpClean && r.periode === masterRow.PERIODE);
        if(rocketMatch) {
            actualStwc = rocketMatch.stwc;
            isRocket = true;
        }

        let stwcTime = parseIndoDate(actualStwc);
        let diffDays = 0;
        if(stwcTime > 0) {
            let stwcDateObj = new Date(stwcTime);
            stwcDateObj.setHours(0,0,0,0);
            let diffTime = todayTime - stwcDateObj.getTime();
            diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        }
        
        if (globalWipData.length === 0) {
            // JIKA TIDAK ADA DATA WIP HARIAN, PERTAHANKAN STATUS SEBELUMNYA!
            if (masterRow._status === 'CLOSED') closedCount++;
            else if (masterRow._status === 'CND 3') cnd3Count++;
            else if (masterRow._status === 'CND 2') cnd2Count++;
            else openCount++;
            return;
        }

        let wipRow = wipRowMap.get(uidMatch);
        let isWipCnd3 = wipRow && String(wipRow['CND'] || '').toUpperCase().includes('CND 3');

        if (!wipUidSet.has(uidMatch)) {
            if(masterRow._status !== 'CLOSED') { masterRow._closedDate = todayStr; }
            masterRow._status = 'CLOSED';
            closedCount++;
        } else {
            if (isWipCnd3 || diffDays >= 2) {
                masterRow._status = 'CND 3'; cnd3Count++;
            } else if (diffDays === 1) {
                masterRow._status = 'CND 2'; cnd2Count++;
            } else {
                masterRow._status = 'CND 1'; openCount++;
            }
        }
    });

    let totalAct = openCount + cnd3Count + cnd2Count;
    let pctOnSched = totalAct > 0 ? (openCount / totalAct) * 100 : 0;
    let newHistoryEntry = { dateKey: wipCycleStr, label: formatWipCycleLabel(wipCycleStr), cnd3: cnd3Count + cnd2Count, open: openCount, closed: globalMasterData.filter(m=>m._status==='CLOSED').length, pct: pctOnSched, catPct: {} };
    
    let existingHistoryIdx = dailyHistory.findIndex(h => h.dateKey === wipCycleStr);
    if(existingHistoryIdx !== -1) {
        dailyHistory[existingHistoryIdx].cnd3 = cnd3Count + cnd2Count;
        dailyHistory[existingHistoryIdx].open = openCount;
        dailyHistory[existingHistoryIdx].closed = globalMasterData.filter(m=>m._status==='CLOSED').length;
        dailyHistory[existingHistoryIdx].pct = pctOnSched;
    } else {
        dailyHistory.push(newHistoryEntry);
    }

    try {
        // PENGHEMATAN KUOTA 99%: Kita hanya me-sync Master jika sedang memproses file WIP/Master baru
        if (!skipMasterSync) {
            await syncMasterToCloud((pct) => {
                setLoaderState('Update Database...', 'Sinkronisasi Override Status Master', 20 + Math.floor(pct * 0.5), 'Tahap Sinkronisasi');
            });
            await saveDB('consolidated_master', globalMasterData, (pct) => {
                setLoaderState('Optimasi Database...', 'Menyimpan Master Konsolidasi', 70 + Math.floor(pct * 0.25), 'Tahap Konsolidasi');
            });
            if (typeof window.scheduleShGsheetAutoSync === 'function') {
                window.scheduleShGsheetAutoSync('Update Status WIP Harian', 350);
            }
        }
        await saveDB('daily_history', dailyHistory);
        setLoaderState('Menyelesaikan...', 'Merender ulang UI', 99, '');
        await new Promise(r => setTimeout(r, 100));

        stopLoadingNotes();
        if(overlay) overlay.classList.add('hidden');
        refreshDashboards();
        try { renderControlOutstanding(); } catch(e){}
    } catch(e) { stopLoadingNotes(); if(overlay) overlay.classList.add('hidden'); }
}

// Context Switcher logic
window.activeOverviewSubTab = 'summary';

window.applyOverviewSubTabClasses = function() {
    const ui = window.getThemeConfig().ui;
    const btnSummary = document.getElementById('btn-ov-sub-summary');
    const btnTrend = document.getElementById('btn-ov-sub-trend');
    const panelSummary = document.getElementById('overview-panel-summary');
    const panelTrend = document.getElementById('overview-panel-trend-daily');
    const isTrend = window.activeOverviewSubTab === 'trend-daily';

    if (btnSummary) {
        btnSummary.className = `px-3 py-1.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${isTrend ? ui.catInactive : ui.catActive}`;
    }
    if (btnTrend) {
        btnTrend.className = `px-3 py-1.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${isTrend ? ui.catActive : ui.catInactive}`;
    }
    if (panelSummary) panelSummary.classList.toggle('hidden', isTrend);
    if (panelTrend) panelTrend.classList.toggle('hidden', !isTrend);
};

window.setOverviewSubTab = function(subTab) {
    window.activeOverviewSubTab = subTab === 'trend-daily' ? 'trend-daily' : 'summary';
    window.applyOverviewSubTabClasses();
    if (window.activeOverviewSubTab === 'trend-daily') {
        if (typeof window.renderTrendFifoDaily === 'function') window.renderTrendFifoDaily(false);
    } else {
        renderOverviewDashboard();
    }
    window.refreshLucideIcons(document.getElementById('view-overview'));
    if (typeof window.syncMacosSpecialDockState === 'function') window.syncMacosSpecialDockState();
};

function setOverviewCat(cat) { activeOverviewCat = cat; renderOverviewDashboard(); }
function setOverdueWPFilter(wpType) { activeOverdueWP = wpType; renderOverviewDashboard(); }
function setClosedWPFilter(wpType) { activeClosedWP = wpType; renderOverviewDashboard(); }

// PERBAIKAN EXPORT DASHBOARD OVERVIEW 
function downloadOverviewImage() {
    const source = document.getElementById('view-overview-export-wrapper');
    if(!source) return;

    setLoaderState('Menyiapkan Gambar...', 'Merender struktur grafik dan layout.', 50, ''); 
    document.getElementById('loading-overlay').classList.remove('hidden');

    const btns = document.getElementById('overview-export-buttons-hide');
    if(btns) btns.style.display = 'none';

    // Gunakan lebar resolusi desktop standar agar grid/flex sejajar dan rapi
    const targetWidth = 1440;

    const exp = window.getThemeConfig().export;
    const printBox = document.createElement('div');
    printBox.style.position = 'absolute';
    printBox.style.top = '-9999px';
    printBox.style.left = '-9999px';
    printBox.style.width = targetWidth + 'px'; 
    printBox.style.background = exp.bg;
    printBox.style.padding = '28px';
    printBox.style.border = `3px solid ${exp.border}`;
    
    const clone = source.cloneNode(true);
    const cloneBtns = clone.querySelector('#overview-export-buttons-hide');
    if(cloneBtns) cloneBtns.remove();

    printBox.appendChild(clone);
    document.body.appendChild(printBox);

    const sourceCanvases = source.querySelectorAll('canvas');
    const clonedCanvases = clone.querySelectorAll('canvas');
    sourceCanvases.forEach((canvas, index) => {
        clonedCanvases[index].width = canvas.width;
        clonedCanvases[index].height = canvas.height;
        const ctx = clonedCanvases[index].getContext('2d');
        ctx.drawImage(canvas, 0, 0);
    });

    setTimeout(() => {
        html2canvas(printBox, { 
            scale: 2, 
            useCORS: true, 
            backgroundColor: exp.bg, 
            logging: false,
            windowWidth: targetWidth
        }).then(canvas => {
            document.body.removeChild(printBox);
            document.getElementById('loading-overlay').classList.add('hidden');
            if(btns) btns.style.display = 'flex';
            const link = document.createElement('a'); link.download = `Dashboard_Executive_${new Date().toISOString().replace(/[:.]/g, '-')}.png`; link.href = canvas.toDataURL('image/png'); link.click();
        }).catch(err => { 
            document.body.removeChild(printBox); 
            document.getElementById('loading-overlay').classList.add('hidden');
            if(btns) btns.style.display = 'flex';
            showToast('Gagal Export Dashboard', 'error'); 
        });
    }, 800);
}

window.exportDrilldownXLSX = function() {
    if(!window.currentDrilldownData || window.currentDrilldownData.length === 0) {
        showToast("Tidak ada data untuk diexport", "warning"); 
        return;
    }
    const ws = XLSX.utils.json_to_sheet(window.currentDrilldownData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    
    const titleEl = document.getElementById('drilldown-title');
    const title = titleEl ? titleEl.innerText.replace(/[^a-zA-Z0-9 ]/g, "_") : "List_Assy";
    XLSX.writeFile(wb, `${title}.xlsx`);
};

window.openAdvancedDrilldown = function(mode, param1, param2, options = {}) {
    const modal = document.getElementById('drilldown-modal');
    const isRealtimeUpdate = Boolean(options && options.isRealtime && modal && !modal.classList.contains('hidden'));
    window.activeDrilldownContext = { mode, param1, param2 };
    const currentSeq = ++drilldownRefreshSeq;

    let filtered = []; let titleStr = "";

    const pwKeyToIndex = new Map();
    globalUniquePeriodeWPP.forEach((k, idx) => pwKeyToIndex.set(k, idx));
    let cutoffIndex = pwKeyToIndex.has(globalCutoffPWKey) ? pwKeyToIndex.get(globalCutoffPWKey) : 0;
    let delayIndex = pwKeyToIndex.has(globalDelayPWKey) ? pwKeyToIndex.get(globalDelayPWKey) : 0;

    let wipMap = new Map(); globalWipData.forEach(w => wipMap.set(w._uid, w));
    const { activeShUidSet, arrivedShUidSet } = buildShUidSets();
    const eligiblePaylaterUidSet = new Set();
    const eligiblePaylaterAssyWpSet = new Set();
    if (Array.isArray(globalAssyPaylater)) {
        for (let i = 0; i < globalAssyPaylater.length; i++) {
            const py = globalAssyPaylater[i];
            if (!py || py.legacyBadgeOnly || py.dorongDate !== null) continue;
            if (py.uid) eligiblePaylaterUidSet.add(py.uid);
            else eligiblePaylaterAssyWpSet.add(`${superCleanAssy(py.assy || py.rawAssy || '')}|${String(py.wp || py.rawWp || '').trim().toUpperCase()}`);
        }
    }

    if(mode === 'TOP_KPI') {
        titleStr = `List Assy - Filter Status: ${param1}`;
        filtered = globalMasterData.filter(m => {
            if (param1 === 'ALL') return m._status !== 'CLOSED';
            if (isCnd1OrOpenStatus(param1)) {
                if (!isCnd1OrOpenStatus(m._status)) return false;
            } else if (m._status !== param1) {
                return false;
            }
            if(activeOverviewCat !== 'ALL') return getCategoryName(m['WP']) === activeOverviewCat;
            return true;
        });
    }
    else if (mode === 'MID_KPI') {
        titleStr = `List Assy - Analisis Loading: ${param1} (${activeOverviewCat})`;
        filtered = globalMasterData.filter(m => {
            // 1. Pengecekan Filter Kategori & Cut-Off diterapkan di awal
            let mCat = getCategoryName(m['WP']);
            if(activeOverviewCat !== 'ALL' && mCat !== activeOverviewCat) return false;
            
            let pwKey = (m['PERIODE'] || '-') + '_' + getWPP(String(m['WP'] || '').trim());
            let wppIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;
            if(wppIndex !== -1 && wppIndex < cutoffIndex) return false;

            // 2. Filter Khusus Drilldown Paylater (Hanya yang sudah CLOSED PP di Database Bersih & belum dorong)
            if (param1 === 'PAYLATER') {
                if (m._status !== 'CLOSED') return false;
                if (eligiblePaylaterUidSet.has(m._uid)) return true;
                return eligiblePaylaterAssyWpSet.has(`${superCleanAssy(m.ASSY || '')}|${String(m.WP || '').trim().toUpperCase()}`);
            }
            
            // 3. Untuk kotak KPI lain, abaikan jika CLOSED
            if(m._status === 'CLOSED') return false;

            // 4. Kalkulasi SH & Delay
            let w = wipMap.get(m._uid);
            let isSHInSystem = activeShUidSet.has(m._uid);
            let isPotensiSH = hasWipPotensiSH(w);
            let isSH = isSHInSystem || isPotensiSH;
            let isDelay = wppIndex < delayIndex;

            let isSHArrived = arrivedShUidSet.has(m._uid);

            if (param1 === 'ALL') return true;
            if (param1 === 'SH') return isSH;
            if (param1 === 'SH_DELAY') return isSH && isDelay;
            if (param1 === 'SH_ONSCHED') return isSH && !isDelay;
            if (param1 === 'RIWAYAT_SH') return isSHArrived;
            if (param1 === 'DELAY') return !isSH && isDelay;
            if (param1 === 'ONSCHED') return !isSH && !isDelay;
            return false;
        });
    }
    else if(mode === 'WPP') {
        let [per, wpp] = param1.split('_');
        titleStr = `List Assy - WPP ${per} - ${wpp} (${param2})`;
        filtered = globalMasterData.filter(m => {
            if(m._status === 'CLOSED') return false;
            let mPer = String(m['PERIODE'] || '').trim();
            let mWppStr = String(m['WP'] || '').trim();
            if(mPer !== per || parseInt(getWPP(mWppStr)) !== parseInt(wpp)) return false;
            if(param2 !== 'ALL' && param2 !== 'GRAND' && getCategoryName(mWppStr) !== param2) return false;
            return true;
        });
    }
    else if (mode === 'MATRIX_CELL' || mode === 'MATRIX_SUMMARY') {
        const masterByUid = new Map();
        const masterByCleanUid = new Map();
        globalMasterData.forEach(m => {
            if (!m) return;
            if (m._uid) masterByUid.set(m._uid, m);
            const cUid = getCleanWipUid(m);
            if (cUid && cUid !== '__' && !masterByCleanUid.has(cUid)) masterByCleanUid.set(cUid, m);
        });

        const statusLabels = {
            OK: 'POTENSI OKE',
            SH: 'POTENSI SH',
            RIWAYAT: 'RIWAYAT SH',
            ALL: 'Semua Status'
        };

        if (mode === 'MATRIX_CELL') {
            const [targetPer, targetWpp] = String(param1 || '').split('_');
            const [targetStatus = 'ALL', targetCat = 'ALL'] = String(param2 || 'ALL|ALL').split('|');
            const statusLbl = statusLabels[targetStatus] || targetStatus;
            const catLbl = (targetCat === 'ALL' || targetCat === 'GRAND') ? 'Semua Kategori' : targetCat;
            titleStr = `Resume Matriks — ${statusLbl} · ${targetPer} WPP ${targetWpp} · ${catLbl}`;

            globalWipData.forEach(row => {
                const periode = String(row['PERIODE'] || '-').trim();
                const wpRaw = String(row['WP'] || '-').trim();
                const wppStr = getWPP(wpRaw);
                const wpCat = getCategoryName(wpRaw);
                const pwKey = periode + '_' + wppStr;
                const itemIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;

                if (itemIndex !== -1 && itemIndex < cutoffIndex) return;
                if (!CATEGORIES.includes(wpCat)) return;
                if (periode !== String(targetPer).trim()) return;
                if (String(wppStr) !== String(targetWpp) && parseInt(wppStr, 10) !== parseInt(targetWpp, 10)) return;
                if (targetCat !== 'ALL' && targetCat !== 'GRAND' && wpCat !== targetCat) return;

                const isSHActive = activeShUidSet.has(row._uid);
                const isSHArrived = arrivedShUidSet.has(row._uid);
                const isPotensiSH = hasWipPotensiSH(row);
                let rowStatusType = 'OK';
                if (isSHActive || isPotensiSH) rowStatusType = 'SH';
                else if (isSHArrived) rowStatusType = 'RIWAYAT';

                if (targetStatus !== 'ALL' && rowStatusType !== targetStatus) return;

                const resolved = masterByUid.get(row._uid) || masterByCleanUid.get(getCleanWipUid(row)) || row;
                if (resolved && resolved._uid && !wipMap.has(resolved._uid)) {
                    wipMap.set(resolved._uid, row);
                }
                filtered.push(resolved);
            });
        } else {
            const scope = String(param1 || 'TOTAL').toUpperCase();
            const targetCat = String(param2 || 'ALL').toUpperCase();
            const scopeLabel = scope === 'DELAY' ? 'DELAY' : (scope === 'ONSCHEDULE' ? 'ON SCHEDULE' : 'TOTAL LOADING');
            const catLbl = (targetCat === 'ALL' || targetCat === 'GRAND') ? 'Semua Kategori' : targetCat;
            titleStr = `Resume Matriks — ${scopeLabel} · ${catLbl}`;

            globalWipData.forEach(row => {
                const periode = String(row['PERIODE'] || '-').trim();
                const wpRaw = String(row['WP'] || '-').trim();
                const wppStr = getWPP(wpRaw);
                const wpCat = getCategoryName(wpRaw);
                const pwKey = periode + '_' + wppStr;
                const itemIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;

                if (itemIndex !== -1 && itemIndex < cutoffIndex) return;
                if (!CATEGORIES.includes(wpCat)) return;
                if (targetCat !== 'ALL' && targetCat !== 'GRAND' && wpCat !== targetCat) return;

                if (scope === 'DELAY' && !(itemIndex < delayIndex)) return;
                if (scope === 'ONSCHEDULE' && !(itemIndex >= delayIndex)) return;

                const resolved = masterByUid.get(row._uid) || masterByCleanUid.get(getCleanWipUid(row)) || row;
                if (resolved && resolved._uid && !wipMap.has(resolved._uid)) {
                    wipMap.set(resolved._uid, row);
                }
                filtered.push(resolved);
            });
        }
    }
    else if(mode === 'PIE_LEGEND') {
        titleStr = `List Assy - Kategori ${param2} (${param1})`;
        filtered = globalMasterData.filter(m => {
            if(m._status === 'CLOSED') return false;
            let mCat = getCategoryName(m['WP']);
            if(param2 !== 'ALL' && param2 !== 'GRAND' && mCat !== param2) return false;

            let pwKey = (m['PERIODE'] || '-') + '_' + getWPP(String(m['WP'] || '').trim());
            let wppIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;
            if(wppIndex !== -1 && wppIndex < cutoffIndex) return false;

            let w = wipMap.get(m._uid);
            let isSHInSystem = activeShUidSet.has(m._uid);
            let isPotensiSH = hasWipPotensiSH(w);
            let isSH = isSHInSystem || isPotensiSH;
            let isDelay = wppIndex < delayIndex;

            if (param1 === 'SH') return isSH;
            if (param1 === 'SH_DELAY') return isSH && isDelay;
            if (param1 === 'SH_ONSCHED') return isSH && !isDelay;
            if (param1 === 'DELAY') return !isSH && isDelay;
            if (param1 === 'ONSCHED') return !isSH && !isDelay;
            return true;
        });
    }
    else if(mode === 'LEGEND') {
        titleStr = `List Assy - Semua Status (${param1})`;
        filtered = globalMasterData.filter(m => {
            if(m._status === 'CLOSED') return false;
            if(param1 !== 'ALL' && param1 !== 'GRAND' && getCategoryName(m['WP']) !== param1) return false;
            return true;
        });
    }
    else if (mode === 'SINGLE') {
        let m = globalMasterData.find(x => x._uid === param1);
        if (!m && globalClosedTodayRecords && Array.isArray(globalClosedTodayRecords.items)) {
            m = globalClosedTodayRecords.items.find(x => x._uid === param1);
        }
        if(m) {
            filtered = [m];
            titleStr = `Detail Assy: ${m.ASSY}`;
        }
    }

    filtered.sort((a,b) => parseIndoDate(a['STWC']) - parseIndoDate(b['STWC']));

    const tbodyEl = document.getElementById('drilldown-tbody');
    const prevUidSet = new Set();
    const removedRows = [];
    const nextUidSet = new Set(filtered.map(m => String(m._uid)));

    if (isRealtimeUpdate && tbodyEl) {
        tbodyEl.querySelectorAll('tr.drill-row[data-uid]').forEach(tr => {
            const uid = tr.getAttribute('data-uid');
            if (uid !== null) {
                prevUidSet.add(uid);
                if (!nextUidSet.has(uid)) {
                    removedRows.push(tr);
                }
            }
        });
    }

    const buildAndCommitDrilldown = () => {
        if (currentSeq !== drilldownRefreshSeq) return;
        if (isRealtimeUpdate && (!modal || modal.classList.contains('hidden'))) return;

        let totalList = filtered.length;
        let qtyArr = []; let totalCct = 0;

        let html = '';
        window.currentDrilldownData = [];
        buildControlLookupMaps();
        const activeShNamesByUid = new Map();
        const arrivedShNamesByUid = new Map();
        if (Array.isArray(globalShMaterials)) {
            for (let i = 0; i < globalShMaterials.length; i++) {
                const sh = globalShMaterials[i];
                if (!sh || !Array.isArray(sh.targetUids)) continue;
                const map = sh.tanggalKedatangan === null ? activeShNamesByUid : arrivedShNamesByUid;
                for (let j = 0; j < sh.targetUids.length; j++) {
                    const u = sh.targetUids[j];
                    let arr = map.get(u);
                    if (!arr) { arr = []; map.set(u, arr); }
                    arr.push(sh.partName);
                }
            }
        }

        filtered.forEach(m => {
            let badge = m._status === 'CND 3' ? '<span class="bg-red-500 text-white px-2 py-0.5 rounded font-bold text-[9px] shadow-sm">CND 3</span>' : 
                        m._status === 'CND 2' ? '<span class="bg-amber-500 text-white px-2 py-0.5 rounded font-bold text-[9px] shadow-sm">CND 2</span>' :
                        (m._status === 'CLOSED' ? '<span class="bg-emerald-500 text-white px-2 py-0.5 rounded font-bold text-[9px] shadow-sm">CLOSED</span>' : '<span class="bg-blue-500 text-white px-2 py-0.5 rounded font-bold text-[9px] shadow-sm">CND 1</span>');
            
            let w = wipMap.get(m._uid);
            
            let qtyDisplay = parseFloat(m['QTY'] || 0);
            let qtyCctDisplay = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
            let cctDisplay = w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0);
            let problemBadge = getControlProblemBadgeHtmlFast(m._uid, m.ASSY);
            
            totalCct += cctDisplay; if(qtyDisplay > 0) qtyArr.push(qtyDisplay);

            let activeShNames = activeShNamesByUid.get(m._uid) || [];
            let riwayatShNames = arrivedShNamesByUid.get(m._uid) || [];
            
            let activeShStr = activeShNames.join(', ') || '-';
            let riwayatShStr = riwayatShNames.join(', ') || '-';

            window.currentDrilldownData.push({
                "STATUS": m._status,
                "ASSY NO": m.ASSY || '-',
                "WP": m.WP || '-',
                "STWC": m.STWC || '-',
                "QTY": qtyDisplay,
                "QTY CCT": qtyCctDisplay,
                "TOTAL CCT": cctDisplay,
                "ACTIVE SH": activeShStr,
                "RIWAYAT SH": riwayatShStr,
                "CUSTOMER": m.CUSTOMER || '-'
            });

            const uidStr = String(m._uid);
            const fadeInCls = (isRealtimeUpdate && prevUidSet.size > 0 && !prevUidSet.has(uidStr)) ? ' ewip-row-fade-in' : '';
            html += `<tr data-uid="${escapeHtmlAttr(uidStr)}" class="border-b border-gray-100 hover:bg-gray-50 transition drill-row${fadeInCls}"><td class="p-2.5 text-center stat-cell">${badge}</td><td class="p-2.5 font-bold text-gray-800 assy-cell">${m.ASSY||'-'}</td><td class="p-2.5 font-mono text-gray-500 wp-cell">${m.WP||'-'}</td><td class="p-2.5 text-center">${problemBadge}</td><td class="p-2.5 text-center font-bold">${m.STWC||'-'}</td><td class="p-2.5 text-center text-indigo-700 font-bold">${qtyDisplay}</td><td class="p-2.5 text-center text-purple-600 font-bold">${qtyCctDisplay}</td><td class="p-2.5 text-center font-bold text-gray-800 bg-gray-50/50">${cctDisplay}</td><td class="p-2.5 text-left text-[9px] text-red-600 font-bold max-w-[150px] truncate" title="${activeShStr}">${activeShStr}</td><td class="p-2.5 text-left text-[9px] text-emerald-600 font-bold max-w-[150px] truncate" title="${riwayatShStr}">${riwayatShStr}</td><td class="p-2.5 text-gray-600 truncate max-w-[200px] cust-cell">${m.CUSTOMER||'-'}</td></tr>`;
        });
        
        if(filtered.length === 0) html = '<tr><td colspan="11" class="text-center p-6 text-gray-400 font-medium">Tidak ada data aktif.</td></tr>';
        
        if (mode === 'SINGLE' && filtered.length > 0) {
             let m = filtered[0];
             let today = new Date(); today.setHours(0,0,0,0);
             let stwcTime = parseIndoDate(m['STWC']);
             let overdueText = "";
             
             if(m._status !== 'CLOSED' && stwcTime > 0) {
                 let diffDays = Math.round((today.getTime() - stwcTime) / 86400000);
                 if(diffDays > 0) overdueText = `<span class="bg-red-100 text-red-700 px-2 py-0.5 rounded ml-2 text-xs font-bold shadow-sm animate-pulse">⚠️ Terlambat ${diffDays} Hari dari STWC</span>`;
                 else overdueText = `<span class="bg-blue-100 text-blue-700 px-2 py-0.5 rounded ml-2 text-xs font-bold shadow-sm">⏳ On Schedule (Aman)</span>`;
             } else if(m._status === 'CLOSED') {
                 overdueText = `<span class="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded ml-2 text-xs font-bold shadow-sm">✅ Telah Selesai (Closed)</span>`;
             }
             safeSetHTML('drilldown-subtitle', `Periode: <strong class="text-gray-800">${m.PERIODE||'-'}</strong> &nbsp;|&nbsp; WPP: <strong class="text-gray-800">${getWPP(m.WP||'-')}</strong> ${overdueText}`);
        } else {
             let avgQty = getAvgQtyOutlierEliminated(qtyArr);
             safeSetHTML('drilldown-subtitle', `Total List: <strong class="text-gray-800">${totalList}</strong> &nbsp;|&nbsp; Total CCT: <strong class="text-purple-700">${Math.round(totalCct).toLocaleString()}</strong> &nbsp;|&nbsp; Total QTY Aktual: <strong class="text-indigo-700">${qtyArr.reduce((a,b)=>a+b,0).toLocaleString()}</strong> &nbsp;|&nbsp; Rata-rata QTY (Normalisasi): <strong class="text-indigo-700">${avgQty.toLocaleString()}</strong>`);
        }
        
        safeSetText('drilldown-title', titleStr);
        safeSetHTML('drilldown-tbody', html);

        if (!isRealtimeUpdate) {
            let theadHtml = `<tr><th class="w-20">STATUS</th><th class="text-left w-48">ASSY NO</th><th class="w-24 text-left">WP</th><th class="w-20 text-center">PROBLEM</th><th class="w-24 text-center">STWC</th><th class="w-20 text-center">QTY</th><th class="w-20 text-center text-purple-700">QTY CCT</th><th class="w-20 text-center">TOTAL CCT</th><th class="text-left w-32">ACTIVE SH</th><th class="text-left w-32">RIWAYAT SH</th><th class="text-left">CUSTOMER</th></tr>`;
            safeSetHTML('drilldown-thead', theadHtml);

            const thead = document.querySelector('#drilldown-modal thead');
            if(thead) {
                const oldFilterRow = thead.querySelector('.modal-filter-row');
                if(oldFilterRow) oldFilterRow.remove();

                let filterRow = document.createElement('tr');
                filterRow.className = 'modal-filter-row bg-gray-50 border-t border-gray-200';
                filterRow.innerHTML = `
                    <th class="p-1"><input type="text" data-col-idx="0" placeholder="Filter..." class="w-full text-[9px] border px-1.5 py-1 rounded font-normal outline-none focus:border-brand-500" onkeyup="applyAllDrillTableFilters()"></th>
                    <th class="p-1"><input type="text" data-col-idx="1" placeholder="Cari Assy..." class="w-full text-[9px] border px-1.5 py-1 rounded font-normal outline-none focus:border-brand-500" onkeyup="applyAllDrillTableFilters()"></th>
                    <th class="p-1"><input type="text" data-col-idx="2" placeholder="Cari WP..." class="w-full text-[9px] border px-1.5 py-1 rounded font-normal outline-none focus:border-brand-500" onkeyup="applyAllDrillTableFilters()"></th>
                    <th></th><th></th><th></th><th></th><th></th>
                    <th class="p-1"><input type="text" data-col-idx="8" placeholder="Cari Active SH..." class="w-full text-[9px] border px-1.5 py-1 rounded font-normal outline-none focus:border-brand-500" onkeyup="applyAllDrillTableFilters()"></th>
                    <th class="p-1"><input type="text" data-col-idx="9" placeholder="Cari Riwayat..." class="w-full text-[9px] border px-1.5 py-1 rounded font-normal outline-none focus:border-brand-500" onkeyup="applyAllDrillTableFilters()"></th>
                    <th class="p-1"><input type="text" data-col-idx="10" placeholder="Cari Customer..." class="w-full text-[9px] border px-1.5 py-1 rounded font-normal outline-none focus:border-brand-500" onkeyup="applyAllDrillTableFilters()"></th>
                `;
                thead.appendChild(filterRow);
            }
            if(modal) modal.classList.remove('hidden');
        } else {
            window.applyAllDrillTableFilters();
        }
    };

    if (isRealtimeUpdate && removedRows.length > 0 && !prefersReducedMotion()) {
        removedRows.forEach(tr => tr.classList.add('ewip-row-fading-out'));
        setTimeout(buildAndCommitDrilldown, 380);
    } else {
        buildAndCommitDrilldown();
    }
}

window.applyAllDrillTableFilters = function() {
    const filterInputs = document.querySelectorAll('#drilldown-modal .modal-filter-row input[data-col-idx]');
    const activeFilters = [];
    filterInputs.forEach(inp => {
        const val = (inp.value || '').trim().toUpperCase();
        if (val) activeFilters.push({ colIdx: parseInt(inp.getAttribute('data-col-idx'), 10), val });
    });
    const rows = document.querySelectorAll('#drilldown-tbody .drill-row');
    rows.forEach(r => {
        let visible = true;
        for (let i = 0; i < activeFilters.length; i++) {
            const cell = r.getElementsByTagName('td')[activeFilters[i].colIdx];
            const txt = cell ? (cell.textContent || cell.innerText || '').toUpperCase() : '';
            if (txt.indexOf(activeFilters[i].val) === -1) {
                visible = false;
                break;
            }
        }
        r.style.display = visible ? '' : 'none';
    });
};

window.filterDrillTable = function(colIdx, val) {
    window.applyAllDrillTableFilters();
}

window.closeDrilldown = function() {
    window.activeDrilldownContext = null;
    drilldownRefreshSeq++;
    const modal = document.getElementById('drilldown-modal');
    if(modal) modal.classList.add('hidden');
}

function renderOverviewDashboard() {
    const theme = window.getThemeConfig();
    const ui = theme.ui;
    const ct = theme.chart;
    const catBtnsContainer = document.getElementById('overview-cat-buttons');
    if(catBtnsContainer) {
        let btnHtml = '';
        ['ALL', ...CATEGORIES].forEach(cat => {
            let activeClass = activeOverviewCat === cat ? ui.catActive : ui.catInactive;
            btnHtml += `<button onclick="setOverviewCat('${cat}')" class="px-3 py-1 text-[10px] font-bold rounded-md transition whitespace-nowrap ${activeClass}">${cat}</button>`;
        });
        catBtnsContainer.innerHTML = btnHtml;
    }

    const pwKeyToIndex = new Map();
    globalUniquePeriodeWPP.forEach((k, idx) => pwKeyToIndex.set(k, idx));
    let cutoffIndex = pwKeyToIndex.has(globalCutoffPWKey) ? pwKeyToIndex.get(globalCutoffPWKey) : 0;
    let delayIndex = pwKeyToIndex.has(globalDelayPWKey) ? pwKeyToIndex.get(globalDelayPWKey) : 0;

    // --- STWC MISSING ALERT & FIRST-STWC MAP (SINGLE PASS) ---
    let missingStwcWpps = new Set();
    const firstStwcByPwKey = new Map();
    globalMasterData.forEach(m => {
        const p = String(m.PERIODE || '-').trim();
        const w = getWPP(String(m.WP || '-').trim());
        const stwcVal = m.STWC;
        const hasStwc = Boolean(stwcVal && stwcVal !== '-' && stwcVal !== '');
        if (!hasStwc && m._status !== 'CLOSED') {
            missingStwcWpps.add(`WP ${w} (${p})`);
        } else if (hasStwc) {
            const k = `${p}_${w}`;
            if (!firstStwcByPwKey.has(k)) firstStwcByPwKey.set(k, stwcVal);
        }
    });
    let alertEl = document.getElementById('overview-stwc-alert');
    let alertTextEl = document.getElementById('overview-stwc-alert-text');
    const canShowStwcAlert = typeof window.canEditSettings === 'function' ? window.canEditSettings() : Boolean(activeUserPin);
    if (canShowStwcAlert && missingStwcWpps.size > 0 && alertEl && alertTextEl) {
        let missingArr = Array.from(missingStwcWpps).sort();
        let text = missingArr.slice(0, 3).join(', ');
        if(missingArr.length > 3) text += ` dan ${missingArr.length - 3} lainnya`;
        alertTextEl.innerText = `Data baru terdeteksi: ${text}.`;
        alertEl.classList.remove('hidden');
    } else if (alertEl) {
        alertEl.classList.add('hidden');
    }

    // --- STANDARD FIFO LOGIC ---
    let timeline = [];
    
    // Penentuan separator WP dinamis berdasarkan Filter
    let wpSep = '/';
    if (activeOverviewCat === 'SMC') wpSep = 'S';
    else if (activeOverviewCat === 'CAT') wpSep = 'C';
    else if (activeOverviewCat === 'SMV') wpSep = '-';
    else if (activeOverviewCat === 'ADD') wpSep = 'E';

    globalUniquePeriodeWPP.forEach(pwKey => {
        let [per, wp] = pwKey.split('_');
        let stwcDateStr = globalSTWCSettings[pwKey] || firstStwcByPwKey.get(pwKey);
        if (stwcDateStr) {
            timeline.push({ pwKey, per, wp, time: parseIndoDate(stwcDateStr), dateStr: stwcDateStr });
        }
    });
    timeline.sort((a,b) => a.time - b.time);

    let todayTime = new Date().setHours(0,0,0,0);
    let currentStwcIndex = -1;
    let daysPassed = 0;
    
    for(let i = 0; i < timeline.length; i++) {
        if (timeline[i].time <= todayTime) {
            currentStwcIndex = i;
            daysPassed = getWorkdayDiff(timeline[i].time, todayTime);
        } else {
            break;
        }
    }

    let textJoint = "-", textCrimp = "-", textCut = "-";

    if (currentStwcIndex !== -1) {
        let formatLabel = (item) => {
            if (!item) return `<span class="text-xl font-black text-white/50 leading-none tracking-tight drop-shadow-sm">Menunggu Data...</span>`;
            let shortPer = item.per.length >= 6 ? item.per.slice(4,6) : item.per;
            return `<span class="text-2xl font-black text-white leading-none tracking-tight drop-shadow-sm flex items-center">WP ${item.wp}${wpSep}${shortPer} Hari Ke-${daysPassed + 1}</span>`;
        };
        textJoint = formatLabel(timeline[currentStwcIndex + 1]);
        textCrimp = formatLabel(timeline[currentStwcIndex + 2]);
        textCut   = formatLabel(timeline[currentStwcIndex + 3]);
    } else if (timeline.length > 0 && timeline[0].time > todayTime) {
        let formatLabel = (item) => {
            if (!item) return `<span class="text-xl font-black text-white/50 leading-none tracking-tight drop-shadow-sm">Menunggu Data...</span>`;
            let shortPer = item.per.length >= 6 ? item.per.slice(4,6) : item.per;
            return `<span class="text-2xl font-black text-white leading-none tracking-tight drop-shadow-sm flex items-center">WP ${item.wp}${wpSep}${shortPer} Belum Mulai</span>`;
        };
        textJoint = formatLabel(timeline[0]);
        textCrimp = formatLabel(timeline[1]);
        textCut   = formatLabel(timeline[2]);
    }

    safeSetHTML('fifo-joint', textJoint);
    safeSetHTML('fifo-crimping', textCrimp);
    safeSetHTML('fifo-cutting', textCut);

    let activeMasterData = globalMasterData.filter(m => {
        let rPer = String(m['PERIODE'] || '-').trim();
        let rWp = getWPP(String(m['WP'] || '-').trim());
        
        if (activeOverviewCat !== 'ALL') {
            if (getCategoryName(m.WP) !== activeOverviewCat) return false;
        }

        if (globalCutoffPWKey) {
            let [cutPer, cutWp] = globalCutoffPWKey.split('_');
            if (!rPer || rPer === '-' || !rWp || rWp === '-' || rWp === 'undefined') return true; 
            if (rPer < cutPer) return false;
            if (rPer === cutPer && parseInt(rWp) < parseInt(cutWp)) return false;
        }
        return true;
    });

    let tMaster = activeMasterData.length;
    let tCnd3 = 0, tCnd2 = 0, tClosed = 0, tOpen = 0;
    let overdueList = [];
    for (let i = 0; i < activeMasterData.length; i++) {
        const m = activeMasterData[i];
        const st = m._status;
        if (st === 'CND 3') { tCnd3++; overdueList.push(m); }
        else if (st === 'CND 2') { tCnd2++; overdueList.push(m); }
        else if (st === 'CLOSED') { tClosed++; }
        if (isCnd1OrOpenStatus(st)) tOpen++;
    }
    
    animateOverviewNumber('ov-master-total', tMaster);
    animateOverviewNumber('ov-master-cnd3', tCnd3);
    animateOverviewNumber('ov-master-cnd2', tCnd2);
    animateOverviewNumber('ov-master-closed', tClosed);
    animateOverviewNumber('ov-master-onsched', tOpen);

    let todayStr = getTodayDateStr();
    const matchesOverviewCutAndCat = (row) => {
        if (!row) return false;
        let rPer = String(row.PERIODE || '').trim();
        let rWp = getWPP(String(row.WP || '').trim());
        if (activeOverviewCat !== 'ALL') {
            if (getCategoryName(row.WP) !== activeOverviewCat) return false;
        }
        if (globalCutoffPWKey) {
            let [cutPer, cutWp] = globalCutoffPWKey.split('_');
            if (!rPer || rPer === '-' || !rWp || rWp === '-' || rWp === 'undefined') return true;
            if (rPer < cutPer) return false;
            if (rPer === cutPer && parseInt(rWp) < parseInt(cutWp)) return false;
        }
        return true;
    };

    const activeWipCleanUidSet = new Set();
    const wipMap = new Map();
    if (Array.isArray(globalWipData) && globalWipData.length > 0) {
        globalWipData.forEach(w => {
            wipMap.set(w._uid, w);
            const cUid = getCleanWipUid(w);
            if (cUid && cUid !== '__') activeWipCleanUidSet.add(cUid);
        });
    }

    const hasTrackedClosedRecords = Boolean(
        globalClosedTodayRecords &&
        Array.isArray(globalClosedTodayRecords.items) &&
        globalClosedTodayRecords.items.length > 0
    );

    let closedToday = [];
    if (hasTrackedClosedRecords) {
        const mergedClosedByCleanUid = new Map();
        globalClosedTodayRecords.items.forEach(item => {
            const cUid = item._cleanUid || getCleanWipUid(item);
            if (activeWipCleanUidSet.size > 0 && activeWipCleanUidSet.has(cUid)) return;
            if (matchesOverviewCutAndCat(item)) {
                mergedClosedByCleanUid.set(cUid, item);
            }
        });
        activeMasterData.forEach(m => {
            if (m._status === 'CLOSED' && m._closedDate === todayStr) {
                const cUid = getCleanWipUid(m);
                if (activeWipCleanUidSet.size > 0 && activeWipCleanUidSet.has(cUid)) return;
                if (!mergedClosedByCleanUid.has(cUid)) mergedClosedByCleanUid.set(cUid, m);
            }
        });
        closedToday = Array.from(mergedClosedByCleanUid.values());
    } else {
        closedToday = activeMasterData.filter(m => m._status === 'CLOSED' && m._closedDate === todayStr);
        if (closedToday.length === 0) {
            const latestClosedDate = getLatestClosedDateFromMaster(activeMasterData);
            if (latestClosedDate) {
                closedToday = activeMasterData.filter(m => m._status === 'CLOSED' && m._closedDate === latestClosedDate);
            }
        }
    }
    
    if(activeOverdueWP !== 'ALL') {
        overdueList = overdueList.filter(m => {
            let w = String(m['WP'] || '').toUpperCase();
            if(activeOverdueWP === 'REG') return w.includes('/');
            if(activeOverdueWP === 'SMV') return w.includes('-');
            return w.includes(activeOverdueWP);
        });
    }

    if(activeClosedWP !== 'ALL') {
        closedToday = closedToday.filter(m => {
            let w = String(m['WP'] || '').toUpperCase();
            if(activeClosedWP === 'REG') return w.includes('/');
            if(activeClosedWP === 'SMV') return w.includes('-');
            return w.includes(activeClosedWP);
        });
    }

    closedToday.sort((a, b) => parseIndoDate(a['STWC']) - parseIndoDate(b['STWC']));
    overdueList.sort((a, b) => parseIndoDate(a['STWC']) - parseIndoDate(b['STWC']));

    // Simpan ke variabel global untuk diexport
    window.currentClosedExportData = closedToday;
    window.currentOverdueExportData = overdueList;

    const ovWpFilterContainer = document.getElementById('overdue-wp-filters');
    if(ovWpFilterContainer) {
        let wpFiltersHtml = '';
        const filterBtns = [ {l:'ALL', v:'ALL'}, {l:'ADD (E/A)', v:'E'}, {l:'CAT (C)', v:'C'}, {l:'REG (/)', v:'REG'}, {l:'SMC (S)', v:'S'}, {l:'SMV (-)', v:'SMV'} ];
        filterBtns.forEach(fb => {
            let actClass = activeOverdueWP === fb.v
                ? 'bg-red-600 text-white shadow-sm border-red-500'
                : 'bg-white text-gray-600 border-gray-200 hover:border-red-300 hover:text-red-600';
            wpFiltersHtml += `<button onclick="setOverdueWPFilter('${fb.v}')" class="px-2 py-0.5 text-[8px] font-bold rounded border transition whitespace-nowrap ${actClass}">${fb.l}</button>`;
        });
        ovWpFilterContainer.innerHTML = wpFiltersHtml;
    }

    const clWpFilterContainer = document.getElementById('closed-wp-filters');
    if(clWpFilterContainer) {
        let clFiltersHtml = '';
        const filterBtns = [ {l:'ALL', v:'ALL'}, {l:'ADD (E/A)', v:'E'}, {l:'CAT (C)', v:'C'}, {l:'REG (/)', v:'REG'}, {l:'SMC (S)', v:'S'}, {l:'SMV (-)', v:'SMV'} ];
        filterBtns.forEach(fb => {
            let actClass = activeClosedWP === fb.v
                ? 'bg-emerald-600 text-white shadow-sm border-emerald-500'
                : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-300 hover:text-emerald-600';
            clFiltersHtml += `<button onclick="setClosedWPFilter('${fb.v}')" class="px-2 py-0.5 text-[8px] font-bold rounded border transition whitespace-nowrap ${actClass}">${fb.l}</button>`;
        });
        clWpFilterContainer.innerHTML = clFiltersHtml;
    }

    animateOverviewNumber('ov-closed-today-count', closedToday.length, { useLocale: false });
    const listEl = document.getElementById('overview-closed-list');
    if(listEl) {
        if(closedToday.length === 0) listEl.innerHTML = `<div class="text-center ewip-panel-sub text-[10px] mt-4 font-medium">Belum ada Assy yang selesai hari ini.</div>`;
        else {
            let logHtml = '';
            closedToday.forEach(m => {
                let w = wipMap.get(m._uid);
                let qty = parseFloat(m['QTY'] || 0);
                let qtyCct = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
                let totalCct = w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0);
                logHtml += `
                <div onclick="openAdvancedDrilldown('SINGLE', '${m._uid}')" class="p-2 border rounded-lg ${ui.closedCard} transition cursor-pointer shadow-sm hover:scale-[1.01]">
                    <div class="flex justify-between items-center w-full text-[9px]">
                        <span class="font-bold font-mono tabular-nums ${ui.closedTitle}">${m['ASSY'] || '-'} <span class="${ui.closedSub} font-normal ml-1">(${m['PERIODE']||'-'} | ${m['WP'] || '-'})</span></span>
                        <span class="${ui.closedSub} font-bold font-mono">${m._closedDate || todayStr}</span>
                    </div>
                    <div class="flex justify-between items-center w-full mt-1.5 text-[8px] font-mono">
                        <span class="${ui.closedChip} px-1.5 py-0.5 rounded border">QTY: <strong class="${ui.closedChipVal}">${qty}</strong></span>
                        <span class="${ui.closedChip} px-1.5 py-0.5 rounded border">CCT: <strong class="text-purple-600">${qtyCct}</strong></span>
                        <span class="${ui.closedChip} px-1.5 py-0.5 rounded border">TOTAL: <strong class="ewip-accent-text">${totalCct}</strong></span>
                    </div>
                </div>`;
            });
            listEl.innerHTML = logHtml;
        }
    }

    animateOverviewNumber('ov-overdue-list-count', overdueList.length, { useLocale: false });
    const listOverdueEl = document.getElementById('overview-overdue-list');
    if(listOverdueEl) {
        if(overdueList.length === 0) listOverdueEl.innerHTML = `<div class="text-center ewip-panel-sub text-[10px] mt-4 font-medium">Tidak ada Assy yang overdue.</div>`;
        else {
            let logHtml = '';
            overdueList.forEach(m => {
                let isCnd3 = m._status === 'CND 3';
                let bg = isCnd3 ? ui.cnd3Card : ui.cnd2Card;
                let w = wipMap.get(m._uid);
                let qty = parseFloat(m['QTY'] || 0);
                let qtyCct = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
                let totalCct = w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0);
                logHtml += `
                <div onclick="openAdvancedDrilldown('SINGLE', '${m._uid}')" class="p-2 border rounded-lg ${bg} transition cursor-pointer shadow-sm hover:scale-[1.01]">
                    <div class="flex justify-between items-center w-full text-[9px]">
                        <span class="font-bold font-mono tabular-nums ${ui.cndTitle}">${m['ASSY'] || '-'} <span class="font-normal ml-1 opacity-90">(${m['PERIODE']||'-'} | ${m['WP']||'-'})</span></span>
                        <span class="font-bold font-mono">${m['STWC'] || '-'}</span>
                    </div>
                    <div class="flex justify-between items-center w-full mt-1.5 text-[8px] font-mono">
                        <span class="${ui.closedChip} px-1.5 py-0.5 rounded border">QTY: <strong class="${ui.closedChipVal}">${qty}</strong></span>
                        <span class="${ui.closedChip} px-1.5 py-0.5 rounded border">CCT: <strong class="text-purple-600">${qtyCct}</strong></span>
                        <span class="${ui.closedChip} px-1.5 py-0.5 rounded border">TOTAL: <strong class="ewip-accent-text">${totalCct}</strong></span>
                    </div>
                </div>`;
            });
            listOverdueEl.innerHTML = logHtml;
        }
    }

    // Populate SH Overview List
    const shListContainer = document.getElementById('overview-sh-list');
    if(shListContainer) {
        let activeShCount = globalShMaterials.filter(sh => !sh.tanggalKedatangan).length;
        animateOverviewNumber('ov-sh-list-count', activeShCount, { useLocale: false, suffix: ' Aktif' });
        
        if(globalShMaterials.length === 0) {
            shListContainer.innerHTML = `<div class="text-center ewip-panel-sub text-[10px] mt-4 font-medium">Belum ada riwayat SH.</div>`;
        } else {
            let sortedSh = [...globalShMaterials].sort((a, b) => {
                if (a.tanggalKedatangan === null && b.tanggalKedatangan !== null) return -1;
                if (a.tanggalKedatangan !== null && b.tanggalKedatangan === null) return 1;
                return b.id - a.id; 
            });

            let shHtml = '';
            sortedSh.forEach(sh => {
                let isArrived = sh.tanggalKedatangan !== null;
                let bg = isArrived ? ui.shArrivedCard : ui.shOpenCard;
                let statusBadge = isArrived
                    ? `<span class="text-[8px] font-bold ${ui.shArrivedBadge} border px-1.5 py-0.5 rounded">Arrived</span>`
                    : `<span class="text-[8px] font-bold ${ui.shOpenBadge} border px-1.5 py-0.5 rounded">OPEN</span>`;
                let assyCount = sh.targetUids ? sh.targetUids.length : 0;
                
                shHtml += `
                <div onclick="openShDetailModal(${sh.id})" class="p-2 border rounded-lg ${bg} transition shadow-sm flex flex-col gap-1.5 cursor-pointer hover:scale-[1.015]">
                    <div class="flex justify-between items-center w-full text-[9px]">
                        <span class="font-bold font-mono ${ui.closedTitle} truncate pr-1" title="${sh.partName}">${sh.partName || '-'}</span>
                        ${statusBadge}
                    </div>
                    <div class="flex justify-between items-center w-full text-[8px] ewip-panel-sub font-mono">
                        <span><strong class="ewip-accent-text">${sh.type || '-'}</strong> | ${assyCount} Assy</span>
                        ${isArrived ? `<span class="${ui.closedSub} font-bold">${sh.tanggalKedatangan}</span>` : `<span>In: ${sh.tanggalSH}</span>`}
                    </div>
                </div>`;
            });
            shListContainer.innerHTML = shHtml;
        }
    }

    let wppSums = {}; let catSums = { ADD:{}, CAT:{}, REG:{}, SMC:{}, SMV:{} };
    let catStats = { 
        ADD: {load:0, delay:0, onsched:0, sh_delay:0, sh_onsched:0, sh:0, count_delay:0, count_onsched:0, count_sh:0, qtyArr_delay:[], qtyArr_onsched:[], qtyArr_sh:[], avg_delay:0, avg_onsched:0, avg_sh:0}, 
        CAT: {load:0, delay:0, onsched:0, sh_delay:0, sh_onsched:0, sh:0, count_delay:0, count_onsched:0, count_sh:0, qtyArr_delay:[], qtyArr_onsched:[], qtyArr_sh:[], avg_delay:0, avg_onsched:0, avg_sh:0}, 
        REG: {load:0, delay:0, onsched:0, sh_delay:0, sh_onsched:0, sh:0, count_delay:0, count_onsched:0, count_sh:0, qtyArr_delay:[], qtyArr_onsched:[], qtyArr_sh:[], avg_delay:0, avg_onsched:0, avg_sh:0}, 
        SMC: {load:0, delay:0, onsched:0, sh_delay:0, sh_onsched:0, sh:0, count_delay:0, count_onsched:0, count_sh:0, qtyArr_delay:[], qtyArr_onsched:[], qtyArr_sh:[], avg_delay:0, avg_onsched:0, avg_sh:0}, 
        SMV: {load:0, delay:0, onsched:0, sh_delay:0, sh_onsched:0, sh:0, count_delay:0, count_onsched:0, count_sh:0, qtyArr_delay:[], qtyArr_onsched:[], qtyArr_sh:[], avg_delay:0, avg_onsched:0, avg_sh:0} 
    };
    let kpiTotalLoad = 0; let kpiDelay = 0; let kpiOnSched = 0; let kpiSH = 0;
    let globalTotalLoad = 0; let globalDelay = 0; let globalOnSched = 0; let globalSH = 0;
    let stackedData = { grand: { sched: [], delay: [], sh_delay: [], sh_onsched: [] }, add: { sched: [], delay: [], sh_delay: [], sh_onsched: [] }, cat: { sched: [], delay: [], sh_delay: [], sh_onsched: [] }, reg: { sched: [], delay: [], sh_delay: [], sh_onsched: [] }, smc: { sched: [], delay: [], sh_delay: [], sh_onsched: [] }, smv: { sched: [], delay: [], sh_delay: [], sh_onsched: [] } };

    if (globalWipData.length > 0) {
        globalUniquePeriodeWPP.forEach(pwKey => { 
            wppSums[pwKey] = 0; CATEGORIES.forEach(c => catSums[c][pwKey] = 0); 
            stackedData.grand.sched.push(0); stackedData.grand.delay.push(0); stackedData.grand.sh_delay.push(0); stackedData.grand.sh_onsched.push(0);
            CATEGORIES.forEach(cat => { stackedData[cat.toLowerCase()].sched.push(0); stackedData[cat.toLowerCase()].delay.push(0); stackedData[cat.toLowerCase()].sh_delay.push(0); stackedData[cat.toLowerCase()].sh_onsched.push(0); });
        });

        const { activeShUidSet } = buildShUidSets();

        globalMasterData.forEach(m => {
            if(m._status === 'CLOSED') return;
            let pwKey = (m['PERIODE'] || '-') + '_' + getWPP(String(m['WP'] || '').trim());
            let wppIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;
            if (wppIndex !== -1 && wppIndex < cutoffIndex) return; 

            let w = wipMap.get(m._uid);
            if(!w) return;

            const ppCct = parseFloat(w['PP CCT']) || 0; 
            const qtyDisplay = parseFloat(m['QTY'] || 0); 
            const wpCat = getCategoryName(m['WP']);
            let catKey = CATEGORIES.includes(wpCat) ? wpCat : null;

            const isDelay = wppIndex < delayIndex; 
            let isSHInSystem = activeShUidSet.has(m._uid);
            let isPotensiSH = hasWipPotensiSH(w);
            let isSH = isSHInSystem || isPotensiSH;

            // Akumulasi global seluruh kategori agar snapshot dailyHistory tidak pernah terdistorsi filter kategori aktif
            globalTotalLoad += ppCct;
            if(isDelay) globalDelay += ppCct; else globalOnSched += ppCct;
            if(isSH) globalSH += ppCct;

            if (activeOverviewCat === 'ALL' || activeOverviewCat === catKey) {
                kpiTotalLoad += ppCct; 
                if(isDelay) kpiDelay += ppCct; else kpiOnSched += ppCct;
                if(isSH) kpiSH += ppCct;

                if(wppSums[pwKey] !== undefined) wppSums[pwKey] += ppCct;
                
                if(isSH && isDelay) stackedData.grand.sh_delay[wppIndex] += ppCct;
                else if(isSH && !isDelay) stackedData.grand.sh_onsched[wppIndex] += ppCct;
                else if(isDelay && !isSH) stackedData.grand.delay[wppIndex] += ppCct;
                else stackedData.grand.sched[wppIndex] += ppCct;
            }
            
            if(catKey) { 
                catStats[catKey].load += ppCct; 
                if(isDelay) catStats[catKey].delay += ppCct; else catStats[catKey].onsched += ppCct;
                
                if(isSH) {
                    catStats[catKey].sh += ppCct; catStats[catKey].count_sh++;
                    if(isDelay) catStats[catKey].sh_delay += ppCct; else catStats[catKey].sh_onsched += ppCct;
                    if(qtyDisplay > 0) catStats[catKey].qtyArr_sh.push(qtyDisplay);
                } else if(isDelay) {
                    catStats[catKey].count_delay++;
                    if(qtyDisplay > 0) catStats[catKey].qtyArr_delay.push(qtyDisplay);
                } else {
                    catStats[catKey].count_onsched++;
                    if(qtyDisplay > 0) catStats[catKey].qtyArr_onsched.push(qtyDisplay);
                }
            }
            
            if(catKey && catSums[catKey][pwKey] !== undefined) {
                catSums[catKey][pwKey] += ppCct;
                if(isSH && isDelay) stackedData[catKey.toLowerCase()].sh_delay[wppIndex] += ppCct;
                else if(isSH && !isDelay) stackedData[catKey.toLowerCase()].sh_onsched[wppIndex] += ppCct;
                else if(isDelay && !isSH) stackedData[catKey.toLowerCase()].delay[wppIndex] += ppCct;
                else stackedData[catKey.toLowerCase()].sched[wppIndex] += ppCct;
            }
        });

        CATEGORIES.forEach(c => {
            catStats[c].avg_sh = getAvgQtyOutlierEliminated(catStats[c].qtyArr_sh);
            catStats[c].avg_delay = getAvgQtyOutlierEliminated(catStats[c].qtyArr_delay);
            catStats[c].avg_onsched = getAvgQtyOutlierEliminated(catStats[c].qtyArr_onsched);
        });
    }

    // Hitung Paylater (Global + Per-Kategori + Active Filter) by unique Assy sebelum update dailyHistory
    let kpiPaylater = 0;
    let globalPaylater = 0;
    let catPaylater = { ADD: 0, CAT: 0, REG: 0, SMC: 0, SMV: 0 };

    if (globalWipData.length > 0) {
        const masterByUid = new Map();
        const masterClosedByAssyWp = new Map();
        globalMasterData.forEach(m => {
            if (!m) return;
            if (m._uid) masterByUid.set(m._uid, m);
            if (m._status === 'CLOSED' && m.ASSY) {
                const k = `${superCleanAssy(m.ASSY)}|${String(m.WP || '').trim().toUpperCase()}`;
                if (!masterClosedByAssyWp.has(k)) masterClosedByAssyWp.set(k, m);
            }
        });

        const countedPaylaterUids = new Set();
        globalAssyPaylater.forEach(py => {
            if (!py || py.legacyBadgeOnly || py.dorongDate !== null) return;
            let m = py.uid ? masterByUid.get(py.uid) : null;
            if (!m && py.assy) {
                const k = `${superCleanAssy(py.assy || py.rawAssy || '')}|${String(py.wp || py.rawWp || '').trim().toUpperCase()}`;
                m = masterClosedByAssyWp.get(k) || null;
            }
            // Hanya hitung sebagai Paylater jika di Database Bersih sudah berstatus CLOSED PP & hitung sekali per Assy UID
            if (!m || m._status !== 'CLOSED' || countedPaylaterUids.has(m._uid)) return;
            countedPaylaterUids.add(m._uid);

            let mPeriode = m.PERIODE || '-';
            let mWp = m.WP || py.wp || '-';
            let wpCat = getCategoryName(mWp);

            let pwKey = mPeriode + '_' + getWPP(String(mWp).trim());
            let wppIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;
            if (wppIndex !== -1 && wppIndex < cutoffIndex) return;

            let mTotalCct = parseFloat(m['TOTAL CCT'] || 0) || 0;
            if (!mTotalCct) {
                const q = parseFloat(m['QTY'] || 0) || 0;
                const c = parseFloat(m['CCT'] || m['QTY CCT'] || 0) || 0;
                mTotalCct = q * c;
            }
            let w = wipMap.get(m._uid);
            let ppCct = (w && w['PP CCT']) ? (parseFloat(w['PP CCT']) || 0) : mTotalCct;

            globalPaylater += ppCct;
            if (CATEGORIES.includes(wpCat)) catPaylater[wpCat] += ppCct;
            if (activeOverviewCat === 'ALL' || wpCat === activeOverviewCat) {
                kpiPaylater += ppCct;
            }
        });

        // Persist metrik harian lengkap ke dailyHistory hanya jika nilainya benar-benar berubah (anti ping-pong sync)
        let currentGlobalPct = globalTotalLoad > 0 ? (globalOnSched / globalTotalLoad) * 100 : 0;
        let currentCatPct = {};
        let currentCatMetrics = {};
        CATEGORIES.forEach(c => {
            let t = catStats[c].load;
            let pctVal = t > 0 ? (catStats[c].onsched / t) * 100 : 0;
            currentCatPct[c] = Number(pctVal.toFixed(2));
            currentCatMetrics[c] = {
                pct: Number(pctVal.toFixed(2)),
                totalLoad: Math.round(catStats[c].load),
                onSched: Math.round(catStats[c].onsched),
                delay: Math.round(catStats[c].delay),
                sh: Math.round(catStats[c].sh),
                paylater: Math.round(catPaylater[c] || 0)
            };
        });

        let wipCycleStr = getWipCycleDateStr();
        let historyDateKey = (window.lastWipUpdateDate && /^\d{4}-\d{2}-\d{2}$/.test(window.lastWipUpdateDate))
            ? window.lastWipUpdateDate
            : wipCycleStr;
        let existingHistoryIdx = dailyHistory.findIndex(h => h.dateKey === historyDateKey);
        let nextMetrics = {
            pct: Number(currentGlobalPct.toFixed(2)),
            catPct: currentCatPct,
            totalLoad: Math.round(globalTotalLoad),
            onSched: Math.round(globalOnSched),
            delay: Math.round(globalDelay),
            sh: Math.round(globalSH),
            paylater: Math.round(globalPaylater),
            catMetrics: currentCatMetrics
        };

        let historyChanged = false;
        if (existingHistoryIdx !== -1) {
            const target = dailyHistory[existingHistoryIdx];
            const prevComparable = JSON.stringify({
                pct: target.pct,
                catPct: target.catPct,
                totalLoad: target.totalLoad,
                onSched: target.onSched,
                delay: target.delay,
                sh: target.sh,
                paylater: target.paylater,
                catMetrics: target.catMetrics
            });
            const nextComparable = JSON.stringify(nextMetrics);
            if (prevComparable !== nextComparable) {
                Object.assign(target, nextMetrics);
                historyChanged = true;
            }
        } else {
            dailyHistory.push(Object.assign({
                dateKey: historyDateKey,
                label: formatWipCycleLabel(historyDateKey),
                totalMaster: tMaster,
                cnd2: tCnd2,
                cnd3Only: tCnd3,
                cnd3: tCnd3 + tCnd2,
                open: tOpen,
                closed: tClosed
            }, nextMetrics));
            historyChanged = true;
        }

        if (historyChanged && isFirebaseActive && !isApplyingRealtimeSync) {
            saveDB('daily_history', dailyHistory);
        }

        // TRIGGER PARADE BEBEK JIKA FIFO >= 90% (Dibatasi 1x setiap 25 detik agar tidak menumpuk)
        let activeDisplayPct = kpiTotalLoad > 0 ? (kpiOnSched / kpiTotalLoad) * 100 : 0;
        if (activeDisplayPct >= 90 && (Date.now() - window.lastDuckParadeTime > 25000)) {
            window.lastDuckParadeTime = Date.now();
            const capturedPct = activeDisplayPct;
            setTimeout(() => window.triggerDuckParade(capturedPct), 800);
        }
    }

    // Populate Filter Bulan & Minggu Dropdown + Hitung Rata-Rata Rentang (Senin - Minggu; Sabtu/Minggu kosong diabaikan, terisi dimasukkan)
    const trendFilterEl = document.getElementById('trend-month-filter');
    const trendWeekEl = document.getElementById('trend-week-filter');
    const todayCycleKey = getWipCycleDateStr();
    const historyMonthSet = new Set();
    dailyHistory.forEach(h => {
        if (h && h.dateKey) historyMonthSet.add(h.dateKey.substring(0, 7));
    });
    if (todayCycleKey) historyMonthSet.add(todayCycleKey.substring(0, 7));

    if (trendFilterEl) {
        const isFirstLoad = !trendFilterEl.hasAttribute('data-init');
        const currentVal = trendFilterEl.value;
        const thisMonthStr = todayCycleKey.substring(0, 7);
        const sortedMonths = Array.from(historyMonthSet).sort().reverse();

        let optHtml = `<option value="ALL">SEMUA WAKTU</option>`;
        sortedMonths.forEach(m => {
            const [yyyy, mm] = m.split('-');
            const mName = new Date(parseInt(yyyy, 10), parseInt(mm, 10) - 1, 1).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
            optHtml += `<option value="${m}">${mName}</option>`;
        });
        trendFilterEl.innerHTML = optHtml;

        if (isFirstLoad) {
            trendFilterEl.value = historyMonthSet.has(thisMonthStr) ? thisMonthStr : (sortedMonths[0] || 'ALL');
            trendFilterEl.setAttribute('data-init', 'true');
        } else if (historyMonthSet.has(currentVal) || currentVal === 'ALL') {
            trendFilterEl.value = currentVal;
        }
    }

    const activeMonth = trendFilterEl ? trendFilterEl.value : 'ALL';
    const summaryRawItems = (dailyHistory || []).filter(h => h && h.dateKey).map(h => {
        const pctVal = activeOverviewCat === 'ALL'
            ? Number(h.pct || 0)
            : (h.catPct && h.catPct[activeOverviewCat] !== undefined ? Number(h.catPct[activeOverviewCat]) : Number(h.pct || 0));
        const hasCatMetric = h.catMetrics && h.catMetrics[activeOverviewCat];
        const loadVal = activeOverviewCat === 'ALL'
            ? (h.totalLoad !== undefined ? Number(h.totalLoad) : undefined)
            : (hasCatMetric ? Number(hasCatMetric.totalLoad || 0) : undefined);
        return {
            dateKey: h.dateKey,
            label: h.label || formatWipCycleLabel(h.dateKey),
            pct: pctVal,
            totalLoad: loadVal,
            hasInput: (loadVal === undefined ? (pctVal > 0 || h.open > 0 || h.cnd3 > 0) : loadVal > 0)
        };
    }).sort((a, b) => a.dateKey.localeCompare(b.dateKey));

    const summaryWeekList = populateTrendWeekDropdown(trendWeekEl, summaryRawItems.map(x => x.dateKey), activeMonth);
    const activeWeek = trendWeekEl ? trendWeekEl.value : 'ALL';
    const activeDisplayPctLive = kpiTotalLoad > 0 ? (kpiOnSched / kpiTotalLoad) * 100 : null;
    const summaryStats = computeTrendSeriesAndStats(summaryRawItems, activeMonth, activeWeek, summaryWeekList, activeDisplayPctLive);

    const filteredHistory = summaryStats.filteredItems;
    const dailyLabels = filteredHistory.map(h => h.label);
    const pctData = filteredHistory.map(h => Number(h.pct || 0).toFixed(2));

    let n = pctData.length; let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    for (let i = 0; i < n; i++) { let y = parseFloat(pctData[i]); sumX += i; sumY += y; sumXY += i * y; sumX2 += i * i; }
    let slope = n > 1 ? (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX) : 0;
    let intercept = n > 0 ? (sumY - slope * sumX) / n : parseFloat(pctData[0] || 0);
    let trendlineData = []; for (let i = 0; i < n; i++) trendlineData.push((slope * i + intercept).toFixed(2));

    safeSetText('daily-trend-title-cat', activeOverviewCat);
    renderTrendStatusHud('chartDailyTrend', summaryStats);

    const isBeigeDaily = window.getActiveThemeId && window.getActiveThemeId() === 'beige-script';
    createOrUpdateChart('chartDailyTrend', 'line', {
        labels: dailyLabels,
        datasets: [
            { type: 'line', label: 'Trendline', data: trendlineData, borderColor: ct.trendRegression, borderDash: [6, 4], borderWidth: isBeigeDaily ? 2.2 : 2, fill: false, pointRadius: 0, tension: 0 },
            { type: 'line', label: '% On-Schedule', data: pctData, borderColor: ct.trendLine, 
              backgroundColor: (context) => { const ctx = context.chart.ctx; const gradient = ctx.createLinearGradient(0, 0, 0, 220); gradient.addColorStop(0, ct.trendAreaTop); gradient.addColorStop(1, ct.trendAreaBottom); return gradient; },
              fill: true, tension: 0.38, borderWidth: isBeigeDaily ? 2.8 : 2.5, pointBackgroundColor: ct.pointBg, pointBorderColor: ct.pointBorder, pointBorderWidth: isBeigeDaily ? 2.2 : 2, pointRadius: isBeigeDaily ? 4.5 : 4, pointHoverRadius: 6.5 }
        ]
    }, {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: isBeigeDaily ? 16 : 14, right: isBeigeDaily ? 6 : 0 } },
        plugins: { datalabels: { display: false }, tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}%` } }, legend: { display: false } },
        scales: {
            x: { grid: { display: false } },
            y: {
                min: 0,
                max: 100,
                border: { dash: [4, 4] },
                ticks: isBeigeDaily ? { stepSize: 25, callback: (val) => `${val}%` } : {}
            }
        }
    });

    if (typeof window.applyOverviewSubTabClasses === 'function') window.applyOverviewSubTabClasses();
    if (window.activeOverviewSubTab === 'trend-daily' && typeof window.renderTrendFifoDaily === 'function') {
        window.renderTrendFifoDaily(isApplyingRealtimeSync);
    }

    animateOverviewNumber('ov-kpi-load', kpiTotalLoad);
    animateOverviewNumber('ov-kpi-sh', kpiSH);
    animateOverviewNumber('ov-kpi-paylater', kpiPaylater);
    animateOverviewNumber('ov-kpi-delay', kpiDelay);
    animateOverviewNumber('ov-kpi-onsched', kpiOnSched);

    if (typeof renderOverviewKpiSparklines === 'function') {
        renderOverviewKpiSparklines({
            load: kpiTotalLoad,
            onsched: kpiOnSched,
            delay: kpiDelay,
            sh: kpiSH,
            paylater: kpiPaylater
        });
    }

    if(globalWipData.length === 0) {
        safeSetHTML('overview-charts-container', '');
        return;
    }

    // Menyimpan stat untuk tombol Copy Report Text & 1-Click Export Report (Global PP All)
    let fifoValue = kpiTotalLoad > 0 ? ((kpiTotalLoad - kpiDelay) / kpiTotalLoad * 100).toFixed(2) : 0;
    window.currentReportStats = {
        totalLoad: kpiTotalLoad,
        onSched: kpiOnSched,
        delay: kpiDelay,
        sh: kpiSH,
        paylater: kpiPaylater,
        fifoPct: fifoValue
    };
    let globalFifoValue = globalTotalLoad > 0 ? ((globalTotalLoad - globalDelay) / globalTotalLoad * 100).toFixed(2) : 0;
    window.currentGlobalReportStats = {
        totalLoad: globalTotalLoad,
        onSched: globalOnSched,
        delay: globalDelay,
        sh: globalSH,
        paylater: globalPaylater,
        fifoPct: globalFifoValue
    };

    safeSetHTML('overview-charts-container', ''); 
    const chartsContainer = document.getElementById('overview-charts-container');

    let activeLabels = globalUniquePeriodeWPP.slice(cutoffIndex).map(k => { let parts = k.split('_'); return `${parts[0]} - ${parts[1]}`; }); 
    let activeGrandDataArray = globalUniquePeriodeWPP.slice(cutoffIndex).map(k => wppSums[k]);
    
    window.__ewipTrendExportPayloads = window.__ewipTrendExportPayloads || {};

    const renderBigChart = (chartId, titleText, stats, totalArray, shDelayArray, shOnschedArray, delayArray, schedArray) => {
        let t = stats.load; 
        let pctDelay = t > 0 ? Math.round((stats.delay/t)*100) : 0; 
        let pctSched = t > 0 ? Math.round((stats.onsched/t)*100) : 0; 
        let pctSh = t > 0 ? Math.round((stats.sh/t)*100) : 0;

        window.__ewipTrendExportPayloads[chartId] = {
            chartId,
            titleText,
            stats: { ...stats },
            labels: [...activeLabels],
            totalArray: [...totalArray],
            shDelayArray: [...shDelayArray],
            shOnschedArray: [...shOnschedArray],
            delayArray: [...delayArray],
            schedArray: [...schedArray]
        };

        const cKey = (metric) => `chart-${chartId}-${metric}`;
        const chartCounters = [
            { key: cKey('total'), val: t },
            { key: cKey('onsched'), val: stats.onsched },
            { key: cKey('sh-onsched'), val: stats.sh_onsched, prefix: 'SH: ' },
            { key: cKey('cnt-onsched'), val: stats.count_onsched || 0, useLocale: false },
            { key: cKey('avg-onsched'), val: stats.avg_onsched || 0, useLocale: false },
            { key: cKey('pct-sched'), val: pctSched, useLocale: false, suffix: '%' },
            { key: cKey('delay'), val: stats.delay },
            { key: cKey('sh-delay'), val: stats.sh_delay, prefix: 'SH: ' },
            { key: cKey('cnt-delay'), val: stats.count_delay || 0, useLocale: false },
            { key: cKey('avg-delay'), val: stats.avg_delay || 0, useLocale: false },
            { key: cKey('pct-delay'), val: pctDelay, useLocale: false, suffix: '%' }
        ];
        
        let html = `
        <div class="bento-box flex flex-col w-full mt-2 overflow-hidden">
            <div class="px-4 lg:px-5 py-3 border-b ${ui.chartHeader} flex flex-wrap justify-between items-center gap-2 rounded-t-xl shrink-0">
                <div>
                    <h2 class="font-batik-display font-bold ${ui.chartTitle} text-sm flex items-center gap-2 tracking-wide"><i data-lucide="bar-chart-2" class="w-4 h-4 ewip-accent-icon"></i> ${titleText}</h2>
                    <p class="text-[10px] ${ui.chartSub} mt-0.5">${ct.legendCaption}</p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    <button type="button" onclick="event.stopPropagation(); window.exportLoadingTrendPicture('${chartId}')" class="ewip-btn-secondary px-2.5 py-1.5 rounded-md text-[10px] font-bold transition flex items-center gap-1.5 shadow-sm whitespace-nowrap" data-html2canvas-ignore="true" title="Export Gambar Tren (${chartId === 'GRAND' ? 'PP All' : chartId}) Rasio 4:3">
                        <i data-lucide="camera" class="w-3.5 h-3.5"></i> Export Picture
                    </button>
                    <div class="text-right text-[10px] font-bold ${ui.chartTotalBox} uppercase tracking-widest border px-3 py-1.5 rounded-md shadow-inner">Total Load: <span data-count-key="${cKey('total')}" class="font-mono tabular-nums text-sm ${ui.chartTotalVal} font-black ml-1">${getInitialCountDisplay(cKey('total'), t)}</span></div>
                </div>
            </div>
            
            <div class="flex flex-col xl:flex-row flex-1 p-4 lg:p-5 gap-4 lg:gap-6 items-center xl:items-stretch overflow-hidden">
                <div class="flex-[3] relative min-h-[260px] lg:min-h-[310px] w-full min-w-0 cursor-pointer hover:opacity-95 transition" title="Klik pada batang manapun untuk melihat List Assy">
                    <canvas id="chartLine_${chartId}"></canvas>
                </div>
                
                <div class="hidden xl:block w-px ${ui.chartDivider} shrink-0 self-stretch my-2"></div>
                
                <div class="flex-[1.5] w-full xl:w-auto xl:min-w-[355px] flex flex-row items-center justify-center p-3 lg:p-4 ${ui.chartLegendBox} rounded-xl border shadow-inner shrink-0 cursor-pointer transition" onclick="openAdvancedDrilldown('LEGEND', '${chartId}')">
                    <div class="w-[130px] h-[130px] lg:w-[205px] lg:h-[205px] relative shrink-0"><canvas id="chartPie_${chartId}"></canvas></div>
                    
                    <div class="flex flex-col gap-2.5 lg:gap-3 text-[10px] font-bold flex-1 ml-4 lg:ml-5 min-w-[155px]">
                        <div class="flex justify-between items-center ${ui.legendSchedCard} px-3 py-2.5 rounded-lg shadow-sm border transition cursor-pointer" onclick="event.stopPropagation(); openAdvancedDrilldown('PIE_LEGEND', 'ONSCHED', '${chartId === 'GRAND' ? 'ALL' : chartId}')">
                            <div class="flex flex-col flex-1">
                                <span class="font-batik-display ${ui.legendSchedLabel} uppercase tracking-widest text-[9px] font-bold mb-1">On Schedule</span>
                                <div class="flex items-center gap-2 mb-1.5">
                                    <span data-count-key="${cKey('onsched')}" class="font-mono tabular-nums text-base lg:text-lg ${ui.legendSchedVal} font-black leading-none">${getInitialCountDisplay(cKey('onsched'), stats.onsched)}</span>
                                    <span data-count-key="${cKey('sh-onsched')}" class="font-mono text-[9px] font-black ${ui.legendSchedSh} px-1.5 py-0.5 rounded border leading-none" title="Porsi Potensi SH">${getInitialCountDisplay(cKey('sh-onsched'), stats.sh_onsched, { prefix: 'SH: ' })}</span>
                                </div>
                                <div class="flex items-center gap-2 text-[9px] font-bold ${ui.legendMeta} font-mono">
                                    <span>Assy: <strong data-count-key="${cKey('cnt-onsched')}" class="${ui.legendSchedVal}">${getInitialCountDisplay(cKey('cnt-onsched'), stats.count_onsched || 0, { useLocale: false })}</strong></span>
                                    <span class="w-1 h-1 rounded-full bg-current opacity-40"></span>
                                    <span>Avg: <strong data-count-key="${cKey('avg-onsched')}" class="${ui.legendSchedVal}">${getInitialCountDisplay(cKey('avg-onsched'), stats.avg_onsched || 0, { useLocale: false })}</strong></span>
                                </div>
                            </div>
                            <span data-count-key="${cKey('pct-sched')}" class="font-mono tabular-nums ${ui.legendSchedPct} px-2 py-1.5 rounded text-xs font-black border shrink-0 ml-2">${getInitialCountDisplay(cKey('pct-sched'), pctSched, { useLocale: false, suffix: '%' })}</span>
                        </div>
                        
                        <div class="flex justify-between items-center ${ui.legendDelayCard} px-3 py-2.5 rounded-lg shadow-sm border transition cursor-pointer" onclick="event.stopPropagation(); openAdvancedDrilldown('PIE_LEGEND', 'DELAY', '${chartId === 'GRAND' ? 'ALL' : chartId}')">
                            <div class="flex flex-col flex-1">
                                <span class="font-batik-display ${ui.legendDelayLabel} uppercase tracking-widest text-[9px] font-bold mb-1">Delay (Outstanding)</span>
                                <div class="flex items-center gap-2 mb-1.5">
                                    <span data-count-key="${cKey('delay')}" class="font-mono tabular-nums text-base lg:text-lg ${ui.legendDelayVal} font-black leading-none">${getInitialCountDisplay(cKey('delay'), stats.delay)}</span>
                                    <span data-count-key="${cKey('sh-delay')}" class="font-mono text-[9px] font-black ${ui.legendDelaySh} px-1.5 py-0.5 rounded border leading-none" title="Porsi Delay SH">${getInitialCountDisplay(cKey('sh-delay'), stats.sh_delay, { prefix: 'SH: ' })}</span>
                                </div>
                                <div class="flex items-center gap-2 text-[9px] font-bold ${ui.legendMeta} font-mono">
                                    <span>Assy: <strong data-count-key="${cKey('cnt-delay')}" class="${ui.legendDelayVal}">${getInitialCountDisplay(cKey('cnt-delay'), stats.count_delay || 0, { useLocale: false })}</strong></span>
                                    <span class="w-1 h-1 rounded-full bg-current opacity-40"></span>
                                    <span>Avg: <strong data-count-key="${cKey('avg-delay')}" class="${ui.legendDelayVal}">${getInitialCountDisplay(cKey('avg-delay'), stats.avg_delay || 0, { useLocale: false })}</strong></span>
                                </div>
                            </div>
                            <span data-count-key="${cKey('pct-delay')}" class="font-mono tabular-nums ${ui.legendDelayPct} px-2 py-1.5 rounded text-xs font-black border shrink-0 ml-2">${getInitialCountDisplay(cKey('pct-delay'), pctDelay, { useLocale: false, suffix: '%' })}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        `;
        if(chartsContainer) {
            chartsContainer.insertAdjacentHTML('beforeend', html);
            const insertedBox = chartsContainer.lastElementChild;
            if (insertedBox) {
                chartCounters.forEach(c => {
                    const el = insertedBox.querySelector(`[data-count-key="${c.key}"]`);
                    if (el) animateOverviewNumber(el, c.val, { key: c.key, prefix: c.prefix || '', suffix: c.suffix || '', useLocale: c.useLocale !== false });
                });
            }
        }

        const sCfg = ct.series;
        const activeThemeId = window.getActiveThemeId ? window.getActiveThemeId() : 'default';
        const isBeigeChart = activeThemeId === 'beige-script';
        const isMacosChart = activeThemeId === 'macos-special';
        const isVogueChart = activeThemeId === 'vogue-magazine';
        const isNewspaperChart = activeThemeId === 'newspaper-times';
        const fillSched = theme.useBatikPatterns
            ? createBatikPattern(sCfg.sched.motif, sCfg.sched.base, sCfg.sched.stroke, sCfg.sched.accent)
            : (isBeigeChart ? createBeigeJournalBarPattern('sched', sCfg.sched.fill, sCfg.sched.border) : sCfg.sched.fill);
        const fillShOnsched = theme.useBatikPatterns
            ? createBatikPattern(sCfg.shOnsched.motif, sCfg.shOnsched.base, sCfg.shOnsched.stroke, sCfg.shOnsched.accent)
            : (isBeigeChart ? createBeigeJournalBarPattern('shOnsched', sCfg.shOnsched.fill, sCfg.shOnsched.border) : sCfg.shOnsched.fill);
        const fillDelay = theme.useBatikPatterns
            ? createBatikPattern(sCfg.delay.motif, sCfg.delay.base, sCfg.delay.stroke, sCfg.delay.accent)
            : (isBeigeChart ? createBeigeJournalBarPattern('delay', sCfg.delay.fill, sCfg.delay.border) : sCfg.delay.fill);
        const fillShDelay = theme.useBatikPatterns
            ? createBatikPattern(sCfg.shDelay.motif, sCfg.shDelay.base, sCfg.shDelay.stroke, sCfg.shDelay.accent)
            : (isBeigeChart ? createBeigeJournalBarPattern('shDelay', sCfg.shDelay.fill, sCfg.shDelay.border) : sCfg.shDelay.fill);

        const topRadius = isNewspaperChart ? 0 : (isBeigeChart ? 8 : (isMacosChart ? 7 : (isVogueChart ? 1 : 4)));
        const barBorderW = isNewspaperChart ? 1.5 : (isBeigeChart ? 1.6 : (isMacosChart ? 0 : 1));
        const barPct = isBeigeChart ? 0.72 : (isMacosChart ? 0.74 : ((isVogueChart || isNewspaperChart) ? 0.72 : 0.9));
        const catPct = isBeigeChart ? 0.84 : (isMacosChart ? 0.82 : ((isVogueChart || isNewspaperChart) ? 0.80 : 0.8));

        createOrUpdateChart(`chartLine_${chartId}`, 'bar', {
            labels: activeLabels, datasets: [
                { type: 'line', label: 'Trendline', data: totalArray, borderColor: ct.barTrend, borderWidth: isBeigeChart ? 2.6 : (isMacosChart ? 2.4 : 2.5), fill: false, tension: isBeigeChart ? 0.42 : (isMacosChart ? 0.44 : 0.38), pointBackgroundColor: ct.pointBg, pointBorderColor: ct.barTrend, pointBorderWidth: isBeigeChart ? 2.4 : 2, pointRadius: isBeigeChart ? 5 : 4, pointHoverRadius: 7 },
                { type: 'bar', label: 'Delay SH', data: shDelayArray, backgroundColor: fillShDelay, borderColor: sCfg.shDelay.border, borderWidth: barBorderW, borderRadius: {topLeft:0, topRight:0, bottomLeft:0, bottomRight:0}, barPercentage: barPct, categoryPercentage: catPct },
                { type: 'bar', label: 'Delay', data: delayArray, backgroundColor: fillDelay, borderColor: sCfg.delay.border, borderWidth: barBorderW, borderRadius: {topLeft:topRadius, topRight:topRadius, bottomLeft:0, bottomRight:0}, barPercentage: barPct, categoryPercentage: catPct },
                { type: 'bar', label: 'Potensi SH', data: shOnschedArray, backgroundColor: fillShOnsched, borderColor: sCfg.shOnsched.border, borderWidth: barBorderW, borderRadius: {topLeft:0, topRight:0, bottomLeft:0, bottomRight:0}, barPercentage: barPct, categoryPercentage: catPct },
                { type: 'bar', label: 'On Schedule', data: schedArray, backgroundColor: fillSched, borderColor: sCfg.sched.border, borderWidth: barBorderW, borderRadius: {topLeft:topRadius, topRight:topRadius, bottomLeft:0, bottomRight:0}, barPercentage: barPct, categoryPercentage: catPct }
            ]
        }, { 
            responsive: true, maintainAspectRatio: false,
            layout: (isBeigeChart || isMacosChart) ? { padding: { top: 12, right: 8, left: 4, bottom: 2 } } : {},
            plugins: { 
                datalabels: {
                    display: function(context) { return context.dataset.type === 'bar' && context.dataset.data[context.dataIndex] > 0; },
                    color: ct.datalabelText,
                    backgroundColor: ct.datalabelBg,
                    borderRadius: isBeigeChart ? 6 : (isMacosChart ? 6 : 3),
                    padding: isBeigeChart ? { top: 2, bottom: 2, left: 5, right: 5 } : (isMacosChart ? { top: 2, bottom: 2, left: 5, right: 5 } : { top: 1, bottom: 1, left: 3, right: 3 }),
                    font: { family: isBeigeChart ? '"Patrick Hand", "Nunito", sans-serif' : (isMacosChart ? '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif' : 'JetBrains Mono, monospace'), weight: isBeigeChart ? '700' : (isMacosChart ? '700' : 'bold'), size: isBeigeChart ? 11 : (isMacosChart ? 10 : 9) },
                    formatter: Math.round
                },
                legend: { display: false } 
            }, 
            scales: {
                x: {
                    stacked: true,
                    grid: { display: false },
                    ticks: isBeigeChart
                        ? { padding: 5, maxRotation: 30, font: { family: '"Patrick Hand", "Nunito", sans-serif', size: 11.5, weight: '600' } }
                        : (isMacosChart ? { padding: 5, maxRotation: 25, font: { family: '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif', size: 10.5, weight: '600' } } : {})
                },
                y: {
                    stacked: true,
                    beginAtZero: true,
                    border: { dash: [4, 4] },
                    ticks: isBeigeChart
                        ? { font: { family: '"Patrick Hand", "Nunito", sans-serif', size: 11.5, weight: '600' } }
                        : (isMacosChart ? { font: { family: '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif', size: 10.5, weight: '600' } } : {}),
                    grid: isBeigeChart ? { tickBorderDash: [4, 4] } : {}
                }
            },
            onClick: (e, elements, chart) => {
                if (!elements.length) return;
                const dataIndex = elements[0].index;
                const pwKey = globalUniquePeriodeWPP.slice(cutoffIndex)[dataIndex];
                openAdvancedDrilldown('WPP', pwKey, chartId === 'GRAND' ? 'ALL' : chartId);
            }
        });

        let cleanDelay = stats.delay - stats.sh_delay; if(cleanDelay < 0) cleanDelay = 0;
        let cleanSched = stats.onsched - stats.sh_onsched; if(cleanSched < 0) cleanSched = 0;

        createOrUpdateChart(`chartPie_${chartId}`, 'doughnut', {
            labels: ['Delay', 'Delay SH', 'On Schedule', 'Potensi SH'],
            datasets: [{
                data: [cleanDelay, stats.sh_delay, cleanSched, stats.sh_onsched],
                backgroundColor: [fillDelay, fillShDelay, fillSched, fillShOnsched],
                borderWidth: isMacosChart ? 3 : 2.5,
                borderColor: ct.sliceBorder,
                hoverBorderColor: ct.sliceHoverBorder,
                hoverOffset: 6
            }]
        }, { 
            responsive: true, maintainAspectRatio: false, 
            plugins: { 
                legend: { display: false },
                datalabels: {
                    display: function(context) {
                        let sum = context.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                        return sum > 0 && (context.dataset.data[context.dataIndex] / sum) >= 0.06;
                    },
                    formatter: (value, ctx) => { let sum = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0); return (value*100 / sum).toFixed(0)+"%"; },
                    color: ct.datalabelText,
                    backgroundColor: ct.datalabelBg,
                    borderRadius: isBeigeChart ? 6 : (isMacosChart ? 6 : 4),
                    padding: isBeigeChart ? { top: 2, bottom: 2, left: 5, right: 5 } : (isMacosChart ? { top: 2, bottom: 2, left: 5, right: 5 } : { top: 2, bottom: 2, left: 4, right: 4 }),
                    font: { family: isBeigeChart ? '"Patrick Hand", "Nunito", sans-serif' : (isMacosChart ? '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif' : 'JetBrains Mono, monospace'), weight: 'bold', size: isBeigeChart ? 12 : 11 }
                },
                tooltip: { enabled: true }
            }, 
            cutout: isBeigeChart ? '62%' : (isMacosChart ? '66%' : '58%'),
            onClick: (e, elements, chart) => {
                if (!elements.length) return;
                const dataIndex = elements[0].index;
                let statusParam = dataIndex === 0 ? 'DELAY' : (dataIndex === 1 ? 'SH_DELAY' : (dataIndex === 2 ? 'ONSCHED' : 'SH_ONSCHED'));
                openAdvancedDrilldown('PIE_LEGEND', statusParam, chartId === 'GRAND' ? 'ALL' : chartId);
            }
        });
    };

    let grandStats = {load:0, delay:0, onsched:0, sh_delay:0, sh_onsched:0, sh:0, count_delay:0, count_onsched:0, count_sh:0, qtyArr_delay:[], qtyArr_onsched:[], qtyArr_sh:[], avg_delay:0, avg_onsched:0, avg_sh:0};
    let trueGrandStats = {load:0, delay:0, onsched:0, sh_delay:0, sh_onsched:0, sh:0, count_delay:0, count_onsched:0, count_sh:0, qtyArr_delay:[], qtyArr_onsched:[], qtyArr_sh:[], avg_delay:0, avg_onsched:0, avg_sh:0};
    CATEGORIES.forEach(cat => {
        trueGrandStats.load += catStats[cat].load; trueGrandStats.delay += catStats[cat].delay; trueGrandStats.onsched += catStats[cat].onsched; trueGrandStats.sh += catStats[cat].sh;
        trueGrandStats.sh_delay += catStats[cat].sh_delay; trueGrandStats.sh_onsched += catStats[cat].sh_onsched;
        trueGrandStats.count_delay += catStats[cat].count_delay; trueGrandStats.count_onsched += catStats[cat].count_onsched; trueGrandStats.count_sh += catStats[cat].count_sh;
        trueGrandStats.qtyArr_delay = trueGrandStats.qtyArr_delay.concat(catStats[cat].qtyArr_delay);
        trueGrandStats.qtyArr_onsched = trueGrandStats.qtyArr_onsched.concat(catStats[cat].qtyArr_onsched);
        trueGrandStats.qtyArr_sh = trueGrandStats.qtyArr_sh.concat(catStats[cat].qtyArr_sh);
    });
    trueGrandStats.avg_delay = getAvgQtyOutlierEliminated(trueGrandStats.qtyArr_delay);
    trueGrandStats.avg_onsched = getAvgQtyOutlierEliminated(trueGrandStats.qtyArr_onsched);
    trueGrandStats.avg_sh = getAvgQtyOutlierEliminated(trueGrandStats.qtyArr_sh);

    if (activeOverviewCat === 'ALL') {
        grandStats = trueGrandStats;
    } else {
        grandStats = catStats[activeOverviewCat];
        const slicedPwKeys = globalUniquePeriodeWPP.slice(cutoffIndex);
        const trueGrandTotalArr = slicedPwKeys.map(k => CATEGORIES.reduce((acc, cat) => acc + (Number(catSums[cat][k]) || 0), 0));
        const sumSliceSeries = (field) => slicedPwKeys.map((_, idx) => {
            const rawIdx = cutoffIndex + idx;
            return CATEGORIES.reduce((acc, cat) => acc + (Number(stackedData[cat.toLowerCase()][field][rawIdx]) || 0), 0);
        });
        window.__ewipTrendExportPayloads['GRAND'] = {
            chartId: 'GRAND',
            titleText: 'Grand Total Loading Trend (PP CCT)',
            stats: { ...trueGrandStats },
            labels: [...activeLabels],
            totalArray: trueGrandTotalArr,
            shDelayArray: sumSliceSeries('sh_delay'),
            shOnschedArray: sumSliceSeries('sh_onsched'),
            delayArray: sumSliceSeries('delay'),
            schedArray: sumSliceSeries('sched')
        };
    }

    renderBigChart(
        activeOverviewCat === 'ALL' ? 'GRAND' : activeOverviewCat, 
        activeOverviewCat === 'ALL' ? 'Grand Total Loading Trend (PP CCT)' : `Tren Loading Kategori: ${activeOverviewCat}`, 
        grandStats, 
        activeGrandDataArray, 
        stackedData.grand.sh_delay.slice(cutoffIndex), 
        stackedData.grand.sh_onsched.slice(cutoffIndex), 
        stackedData.grand.delay.slice(cutoffIndex), 
        stackedData.grand.sched.slice(cutoffIndex)
    );

    if (activeOverviewCat === 'ALL') {
        CATEGORIES.forEach(cat => {
            let catNameLow = cat.toLowerCase();
            renderBigChart(
                cat, 
                `Tren Loading Kategori: ${cat}`, 
                catStats[cat], 
                globalUniquePeriodeWPP.slice(cutoffIndex).map(k => catSums[cat][k]), 
                stackedData[catNameLow].sh_delay.slice(cutoffIndex), 
                stackedData[catNameLow].sh_onsched.slice(cutoffIndex), 
                stackedData[catNameLow].delay.slice(cutoffIndex), 
                stackedData[catNameLow].sched.slice(cutoffIndex)
            );
        });
    }
    window.refreshLucideIcons(chartsContainer);
    if (typeof window.syncBeigeScriptOverlays === 'function') window.syncBeigeScriptOverlays();
    if (typeof window.syncDisneyPrincessOverlays === 'function') window.syncDisneyPrincessOverlays();
    if (typeof window.syncVogueMagazineOverlays === 'function') window.syncVogueMagazineOverlays();
    if (typeof window.syncNewspaperTimesOverlays === 'function') window.syncNewspaperTimesOverlays();
}

// ==========================================
// 6. RESUME MATRIX (REPORT WIP) & EXPORT STUDIO CETAK TINGKAT TINGGI
// ==========================================

window.downloadResumeImage = function(options = {}) {
    const keepOverlay = Boolean(options && options.keepOverlay);
    const silentToast = Boolean(options && options.silentToast);
    const theTable = document.getElementById('the-matrix-table');
    if (!theTable) return Promise.resolve(false);
    
    const themeCfg = window.getThemeConfig ? window.getThemeConfig() : null;
    const isBeigeScript = !!(themeCfg && themeCfg.id === 'beige-script');
    const isVogueMagazine = !!(themeCfg && themeCfg.id === 'vogue-magazine');
    const isNewspaperTimes = !!(themeCfg && themeCfg.id === 'newspaper-times');
    const exp = (themeCfg && themeCfg.export) || window.getThemeConfig().export;
    const overlay = document.getElementById('loading-overlay');
    setLoaderState('Mengekspor Matriks...', 'Menyusun Resolusi Tinggi & Font', 50, 'Mohon Tunggu');
    if (overlay) overlay.classList.remove('hidden');

    const printBox = document.createElement('div');
    printBox.style.position = 'absolute'; 
    printBox.style.top = '-9999px'; 
    printBox.style.left = '-9999px'; 
    printBox.style.background = exp.bg; 
    printBox.style.padding = '44px';
    printBox.style.border = isBeigeScript ? `4px dashed ${exp.border}` : (isNewspaperTimes ? `6px double ${exp.border}` : `4px solid ${exp.border}`);
    printBox.style.width = 'max-content';
    printBox.style.fontFamily = isBeigeScript ? "'Nunito', 'Plus Jakarta Sans', sans-serif" : (isNewspaperTimes ? "'IM Fell English', Georgia, serif" : "'Plus Jakarta Sans', 'Inter', sans-serif");
    
    const dateStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    
    const titleHtml = `
        <div style="text-align: center; margin-bottom: 40px; padding-bottom: 20px; border-bottom: ${isBeigeScript ? '3px dashed' : (isNewspaperTimes ? '4px double' : '3px solid')} ${exp.border};">
            <h1 style="font-family: ${isBeigeScript ? "'Caveat', 'Dancing Script', cursive" : (isNewspaperTimes ? "'UnifrakturMaguntia', 'Abril Fatface', Georgia, serif" : (isVogueMagazine ? "'Playfair Display', Georgia, serif" : "'Plus Jakarta Sans', 'Inter', sans-serif"))}; font-size: ${isBeigeScript ? '68px' : (isNewspaperTimes ? '66px' : '56px')}; font-weight: ${isNewspaperTimes ? '400' : '900'}; color: ${exp.title}; margin: 0; padding: 0; letter-spacing: ${isVogueMagazine ? '4px' : '1.5px'};">RESUME MATRIKS LOADING WIP</h1>
            <p style="font-size: 26px; color: ${exp.subtitle}; font-weight: 600; margin: 12px 0 0 0; text-transform: uppercase; letter-spacing: 3px;">Update: ${dateStr}</p>
        </div>
    `;
    
    const clonedTable = theTable.cloneNode(true);
    clonedTable.querySelectorAll('.sticky, .top-0, .z-10').forEach(el => el.classList.remove('sticky', 'top-0', 'z-10'));
    clonedTable.querySelectorAll('th').forEach(th => { th.style.backgroundColor = exp.thBg; th.style.color = exp.thText; });
    
    const style = document.createElement('style');
    style.innerHTML = `
        * { font-family: ${isBeigeScript ? "'Nunito', 'Plus Jakarta Sans', sans-serif" : "'Plus Jakarta Sans', 'Inter', sans-serif"} !important; }
        .excel-table { width: 100%; border-collapse: collapse; border: 2px solid ${exp.border}; background: ${exp.tableBg}; }
        .excel-table th, .excel-table td { padding: 20px 28px !important; font-size: 24px !important; line-height: 1.6 !important; border: 1px solid ${exp.cellBorder}; }
        .excel-table th { font-size: 26px !important; background-color: ${exp.thBg} !important; font-weight: 800 !important; color: ${exp.thText} !important; text-transform: uppercase; }
        .text-[9px] { font-size: 20px !important; }
        .text-[10px] { font-size: 22px !important; }
        .text-[11px] { font-size: 24px !important; }
        .text-xs { font-size: 24px !important; }
        .text-sm { font-size: 28px !important; }
        .text-xl { font-size: 42px !important; font-weight: 900 !important; }
        .font-extrabold, .font-black, .font-bold { font-weight: 800 !important; }
        .text-right { text-align: right !important; }
        .text-center { text-align: center !important; }
        .text-left { text-align: left !important; }
        .align-middle { vertical-align: middle !important; }
    `;
    
    printBox.innerHTML = titleHtml;
    printBox.appendChild(clonedTable);
    printBox.appendChild(style);
    document.body.appendChild(printBox);

    return new Promise((resolve) => {
        setTimeout(() => {
            html2canvas(printBox, { scale: 2, backgroundColor: exp.bg, logging: false }).then(canvas => {
                if (printBox.parentNode) document.body.removeChild(printBox);
                if (!keepOverlay && overlay) overlay.classList.add('hidden');
                const link = document.createElement('a');
                link.download = `Matrix_WIP_Report_${new Date().toISOString().split('T')[0]}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
                resolve(true);
            }).catch(() => {
                if (printBox.parentNode) document.body.removeChild(printBox);
                if (!keepOverlay && overlay) overlay.classList.add('hidden');
                if (!silentToast) showToast('Gagal Export', 'error');
                resolve(false);
            });
        }, 420);
    });
};

    // ==========================================
// EXPORT EXCEL UNTUK OVERDUE & CLOSED HARI INI
// ==========================================
window.helperExportOverviewList = function(dataArray, filenamePrefix) {
    if(!dataArray || dataArray.length === 0) {
        showToast("Tidak ada data untuk diexport pada filter ini.", "warning"); return;
    }
    setLoaderState('Menyiapkan Export...', 'Menyusun baris data ke Excel', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');

    setTimeout(() => {
        try {
            let wipMap = new Map(); globalWipData.forEach(w => wipMap.set(w._uid, w));
            
            let exportData = dataArray.map(m => {
                let obj = {};
                obj['STATUS'] = m._status || 'CND 1';
                if (m._closedDate) obj['CLOSED DATE'] = m._closedDate;
                obj['PERIODE'] = m.PERIODE || '-';
                obj['ASSY NO'] = m.ASSY || '-';
                obj['WP'] = m.WP || '-';
                obj['STWC'] = m.STWC || '-';
                
                let qtyDisplay = parseFloat(m['QTY'] || 0);
                let qtyCctDisplay = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
                let w = wipMap.get(m._uid);
                let cctDisplay = w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0);
                
                obj['QTY'] = qtyDisplay;
                obj['QTY CCT'] = qtyCctDisplay;
                obj['TOTAL CCT'] = cctDisplay;

                let impacts = globalShMaterials.filter(sh => sh.targetUids && sh.targetUids.includes(m._uid));
                let pyList = typeof window.getPaylaterItemsForMasterRow === 'function'
                    ? window.getPaylaterItemsForMasterRow(m._uid, m.ASSY)
                    : globalAssyPaylater.filter(py => py.uid === m._uid);
                let probs = [];
                if (impacts.length > 0) probs.push('SH');
                if (pyList.length > 0) probs.push('Py');
                obj['PROBLEM'] = probs.length > 0 ? probs.join(' & ') : '-';

                let activeShNames = [];
                let riwayatShNames = [];
                impacts.forEach(sh => {
                    if (sh.tanggalKedatangan === null) activeShNames.push(sh.partName);
                    else riwayatShNames.push(sh.partName);
                });
                
                obj["ACTIVE SH"] = activeShNames.join(', ') || '-';
                obj["RIWAYAT SH"] = riwayatShNames.join(', ') || '-';

                let pyRemarksArr = pyList.map(py => {
                    const lotTxt = py.lotInitial ? `Lot : ${py.lotInitial}` : '';
                    const msgTxt = py.remarksLog && py.remarksLog.length > 0 ? py.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ') : (py.remarks || '');
                    return [lotTxt, msgTxt].filter(Boolean).join(' - ') || '-';
                });
                obj["REMARKS PAYLATER"] = pyRemarksArr.length > 0 ? pyRemarksArr.join(' || ') : '-';
                
                obj['CUSTOMER'] = m.CUSTOMER || '-';

                return obj;
            });

            let ws = XLSX.utils.json_to_sheet(exportData);
            let wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Data");
            XLSX.writeFile(wb, `${filenamePrefix}_${getTodayDateStr()}.xlsx`);
            
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Berhasil di-export!", "success");
        } catch(e) {
            console.error(e);
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Gagal mengekspor file Excel.", "error");
        }
    }, 300);
};

window.exportOverdueToExcel = function() {
    window.helperExportOverviewList(window.currentOverdueExportData, 'Warning_Overdue_List');
};

window.exportClosedTodayToExcel = function() {
    window.helperExportOverviewList(window.currentClosedExportData, 'Closed_Hari_Ini_List');
};

function renderReportWIP() {
    let matrixData = {}; 
    let totalFooters = { TOTAL: {ADD:0,CAT:0,REG:0,SMC:0,SMV:0,GRAND:0}, DELAY: {ADD:0,CAT:0,REG:0,SMC:0,SMV:0,GRAND:0}, ONSCHEDULE: {ADD:0,CAT:0,REG:0,SMC:0,SMV:0,GRAND:0} };
    const pwKeyToIndex = new Map();
    globalUniquePeriodeWPP.forEach((k, idx) => pwKeyToIndex.set(k, idx));
    let cutoffIndex = pwKeyToIndex.has(globalCutoffPWKey) ? pwKeyToIndex.get(globalCutoffPWKey) : 0;
    let delayIndex = pwKeyToIndex.has(globalDelayPWKey) ? pwKeyToIndex.get(globalDelayPWKey) : 0;
    const { activeShUidSet, arrivedShUidSet } = buildShUidSets();

    globalWipData.forEach(row => {
        const periode = row['PERIODE'] || '-'; const wpRaw = String(row['WP'] || '-').trim(); const ppCct = parseFloat(row['PP CCT']) || 0; 
        const wppStr = getWPP(wpRaw); const wpCat = getCategoryName(wpRaw); const pwKey = periode + '_' + wppStr;
        const itemIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;

        if (itemIndex !== -1 && itemIndex < cutoffIndex) return; 

        let isSHActive = activeShUidSet.has(row._uid);
        let isSHArrived = arrivedShUidSet.has(row._uid);
        let isPotensiSH = hasWipPotensiSH(row);
        
        let statusType = 'OK';
        if (isSHActive || isPotensiSH) {
            statusType = 'SH';
        } else if (isSHArrived) {
            statusType = 'RIWAYAT';
        }

        if (!matrixData[periode]) matrixData[periode] = {};
        if (!matrixData[periode][wppStr]) matrixData[periode][wppStr] = { 
            OK: {ADD:0,CAT:0,REG:0,SMC:0,SMV:0,RowTotal:0}, 
            SH: {ADD:0,CAT:0,REG:0,SMC:0,SMV:0,RowTotal:0},
            RIWAYAT: {ADD:0,CAT:0,REG:0,SMC:0,SMV:0,RowTotal:0}
        };
        
        if (CATEGORIES.includes(wpCat)) {
            matrixData[periode][wppStr][statusType][wpCat] += ppCct; matrixData[periode][wppStr][statusType].RowTotal += ppCct;
            totalFooters.TOTAL[wpCat] += ppCct; totalFooters.TOTAL.GRAND += ppCct;
            
            if (itemIndex < delayIndex) { 
                totalFooters.DELAY[wpCat] += ppCct; totalFooters.DELAY.GRAND += ppCct; 
            } else { 
                totalFooters.ONSCHEDULE[wpCat] += ppCct; totalFooters.ONSCHEDULE.GRAND += ppCct; 
            }
        }
    });

    let delayCount = 0; let onSchedCount = 0;
    let sortedPeriods = Object.keys(matrixData).sort();
    sortedPeriods.forEach(periode => {
        let sortedWPPs = Object.keys(matrixData[periode]).sort((a,b) => parseInt(a) - parseInt(b));
        sortedWPPs.forEach(wpp => {
            let pwKey = periode + '_' + wpp; let itemIndex = pwKeyToIndex.has(pwKey) ? pwKeyToIndex.get(pwKey) : -1;
            if (itemIndex < delayIndex) delayCount++; else onSchedCount++;
        });
    });

    let currentIndex = 0;
    let pctFinalVal = totalFooters.TOTAL.GRAND > 0 ? Math.round(((totalFooters.TOTAL.GRAND - totalFooters.DELAY.GRAND) / totalFooters.TOTAL.GRAND) * 100) : 0;
    let matrixHtml = '';
    
    const buildMatrixValCell = (val, cls, per, wpp, statusType, cat, statusLabel) => {
        const num = Number(val) || 0;
        if (num <= 0) {
            return `<td class="text-right font-mono ${cls}"></td>`;
        }
        const catText = cat === 'ALL' ? 'Semua Kategori' : cat;
        const safePer = String(per).replace(/'/g, "\\'");
        const safeWpp = String(wpp).replace(/'/g, "\\'");
        return `<td class="text-right font-mono ${cls} ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_CELL', '${safePer}_${safeWpp}', '${statusType}|${cat}')" title="Klik untuk melihat detail ${statusLabel} · ${per} WPP ${wpp} · ${catText}">${num.toLocaleString()}</td>`;
    };

    const buildMatrixLabelCell = (labelText, rowTotal, cls, per, wpp, statusType) => {
        const num = Number(rowTotal) || 0;
        if (num <= 0) {
            return `<td class="${cls}">${labelText}</td>`;
        }
        const safePer = String(per).replace(/'/g, "\\'");
        const safeWpp = String(wpp).replace(/'/g, "\\'");
        return `<td class="${cls} ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_CELL', '${safePer}_${safeWpp}', '${statusType}|ALL')" title="Klik untuk melihat semua ${labelText} · ${per} WPP ${wpp}">${labelText}</td>`;
    };

    const buildFooterValCell = (val, cls, scope, cat, scopeLabel) => {
        const num = Number(val) || 0;
        if (num <= 0) {
            return `<td class="text-right font-mono ${cls}">0</td>`;
        }
        const catText = cat === 'ALL' ? 'Semua Kategori' : cat;
        return `<td class="text-right font-mono ${cls} ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_SUMMARY', '${scope}', '${cat}')" title="Klik untuk melihat detail ${scopeLabel} · ${catText}">${num.toLocaleString()}</td>`;
    };

    sortedPeriods.forEach(periode => {
        let sortedWPPs = Object.keys(matrixData[periode]).sort((a,b) => parseInt(a) - parseInt(b));
        sortedWPPs.forEach(wpp => {
            let dataOK = matrixData[periode][wpp].OK; let dataSH = matrixData[periode][wpp].SH;
            const ui = window.getThemeConfig().ui;
            let remarkHtml = ''; let pctHtml = '';
            let dataRIWAYAT = matrixData[periode][wpp].RIWAYAT;
            const safePer = String(periode).replace(/'/g, "\\'");
            const safeWpp = String(wpp).replace(/'/g, "\\'");

            if (currentIndex === 0) {
                let totalRowspan = (delayCount + onSchedCount) * 3; 
                pctHtml = `<td rowspan="${totalRowspan}" class="text-center font-black font-mono ${ui.matrixPctCell} align-middle text-xl border-l shadow-sm ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_SUMMARY', 'TOTAL', 'ALL')" title="Klik untuk melihat seluruh data aktif pada Resume Matriks">${pctFinalVal}%</td>`;
            }
            if (currentIndex === 0 && delayCount > 0) remarkHtml = `<td rowspan="${delayCount * 3}" class="text-center font-black font-mono ${ui.matrixDelayRemark} align-middle text-sm shadow-sm ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_SUMMARY', 'DELAY', 'ALL')" title="Klik untuk melihat seluruh item zona DELAY">${totalFooters.DELAY.GRAND.toLocaleString()}</td>`;
            else if (currentIndex === delayCount && onSchedCount > 0) remarkHtml = `<td rowspan="${onSchedCount * 3}" class="text-center font-black font-mono ${ui.matrixSchedRemark} align-middle text-sm shadow-sm ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_SUMMARY', 'ONSCHEDULE', 'ALL')" title="Klik untuk melihat seluruh item zona ON SCHEDULE">${totalFooters.ONSCHEDULE.GRAND.toLocaleString()}</td>`;

            matrixHtml += `
                <tr class="row-group-start transition-colors">
                    <td rowspan="3" class="text-center font-bold align-middle ${ui.matrixPeriodCell} text-sm border-b ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_CELL', '${safePer}_${safeWpp}', 'ALL|ALL')" title="Klik untuk melihat seluruh status pada ${periode} WPP ${wpp}">${periode}</td>
                    <td rowspan="3" class="text-center font-black align-middle font-mono ${ui.matrixWppCell} text-sm border-b ewip-matrix-cell-clickable" onclick="openAdvancedDrilldown('MATRIX_CELL', '${safePer}_${safeWpp}', 'ALL|ALL')" title="Klik untuk melihat seluruh status pada ${periode} WPP ${wpp}">${wpp}</td>
                    ${buildMatrixLabelCell('POTENSI OKE', dataOK.RowTotal, `font-black ${ui.matrixOkLabel} tracking-tight text-[11px] border-l`, periode, wpp, 'OK')}
                    ${buildMatrixValCell(dataOK.ADD, `font-bold ${ui.matrixOkCell}`, periode, wpp, 'OK', 'ADD', 'POTENSI OKE')}
                    ${buildMatrixValCell(dataOK.CAT, `font-bold ${ui.matrixOkCell}`, periode, wpp, 'OK', 'CAT', 'POTENSI OKE')}
                    ${buildMatrixValCell(dataOK.REG, `font-bold ${ui.matrixOkCell}`, periode, wpp, 'OK', 'REG', 'POTENSI OKE')}
                    ${buildMatrixValCell(dataOK.SMC, `font-bold ${ui.matrixOkCell}`, periode, wpp, 'OK', 'SMC', 'POTENSI OKE')}
                    ${buildMatrixValCell(dataOK.SMV, `font-bold ${ui.matrixOkCell}`, periode, wpp, 'OK', 'SMV', 'POTENSI OKE')}
                    ${buildMatrixValCell(dataOK.RowTotal, `font-black ${ui.matrixOkTotal}`, periode, wpp, 'OK', 'ALL', 'POTENSI OKE')}
                    ${remarkHtml} ${pctHtml}
                </tr>
                <tr class="transition-colors">
                    ${buildMatrixLabelCell('POTENSI SH', dataSH.RowTotal, `font-black ${ui.matrixShLabel} tracking-tight text-[11px] border-l`, periode, wpp, 'SH')}
                    ${buildMatrixValCell(dataSH.ADD, `font-bold ${ui.matrixShCell}`, periode, wpp, 'SH', 'ADD', 'POTENSI SH')}
                    ${buildMatrixValCell(dataSH.CAT, `font-bold ${ui.matrixShCell}`, periode, wpp, 'SH', 'CAT', 'POTENSI SH')}
                    ${buildMatrixValCell(dataSH.REG, `font-bold ${ui.matrixShCell}`, periode, wpp, 'SH', 'REG', 'POTENSI SH')}
                    ${buildMatrixValCell(dataSH.SMC, `font-bold ${ui.matrixShCell}`, periode, wpp, 'SH', 'SMC', 'POTENSI SH')}
                    ${buildMatrixValCell(dataSH.SMV, `font-bold ${ui.matrixShCell}`, periode, wpp, 'SH', 'SMV', 'POTENSI SH')}
                    ${buildMatrixValCell(dataSH.RowTotal, `font-black ${ui.matrixShTotal}`, periode, wpp, 'SH', 'ALL', 'POTENSI SH')}
                </tr>
                <tr class="transition-colors border-b">
                    ${buildMatrixLabelCell('RIWAYAT SH', dataRIWAYAT.RowTotal, `font-black ${ui.matrixRiwLabel} tracking-tight text-[11px] border-l`, periode, wpp, 'RIWAYAT')}
                    ${buildMatrixValCell(dataRIWAYAT.ADD, `font-bold ${ui.matrixRiwCell}`, periode, wpp, 'RIWAYAT', 'ADD', 'RIWAYAT SH')}
                    ${buildMatrixValCell(dataRIWAYAT.CAT, `font-bold ${ui.matrixRiwCell}`, periode, wpp, 'RIWAYAT', 'CAT', 'RIWAYAT SH')}
                    ${buildMatrixValCell(dataRIWAYAT.REG, `font-bold ${ui.matrixRiwCell}`, periode, wpp, 'RIWAYAT', 'REG', 'RIWAYAT SH')}
                    ${buildMatrixValCell(dataRIWAYAT.SMC, `font-bold ${ui.matrixRiwCell}`, periode, wpp, 'RIWAYAT', 'SMC', 'RIWAYAT SH')}
                    ${buildMatrixValCell(dataRIWAYAT.SMV, `font-bold ${ui.matrixRiwCell}`, periode, wpp, 'RIWAYAT', 'SMV', 'RIWAYAT SH')}
                    ${buildMatrixValCell(dataRIWAYAT.RowTotal, `font-black ${ui.matrixRiwTotal}`, periode, wpp, 'RIWAYAT', 'ALL', 'RIWAYAT SH')}
                </tr>
            `;
            currentIndex++;
        });
    });
    safeSetHTML('matrix-tbody', matrixHtml);

    const uiFooter = window.getThemeConfig().ui;
    let pctFinalAll = totalFooters.TOTAL.GRAND > 0 ? ((totalFooters.TOTAL.GRAND - totalFooters.DELAY.GRAND) / totalFooters.TOTAL.GRAND * 100).toFixed(4) : 0;
    let tfootHtml = `
        <tr class="footer-row">
            <td colspan="3" class="text-right py-1.5 font-batik-display tracking-wider">TOTAL LOADING</td>
            ${buildFooterValCell(totalFooters.TOTAL.ADD, '', 'TOTAL', 'ADD', 'TOTAL LOADING')}
            ${buildFooterValCell(totalFooters.TOTAL.CAT, '', 'TOTAL', 'CAT', 'TOTAL LOADING')}
            ${buildFooterValCell(totalFooters.TOTAL.REG, '', 'TOTAL', 'REG', 'TOTAL LOADING')}
            ${buildFooterValCell(totalFooters.TOTAL.SMC, '', 'TOTAL', 'SMC', 'TOTAL LOADING')}
            ${buildFooterValCell(totalFooters.TOTAL.SMV, '', 'TOTAL', 'SMV', 'TOTAL LOADING')}
            ${buildFooterValCell(totalFooters.TOTAL.GRAND, 'ewip-accent-text font-extrabold text-sm', 'TOTAL', 'ALL', 'TOTAL LOADING')}
            <td class="${uiFooter.matrixEmptyCell} border-none"></td><td class="${uiFooter.matrixEmptyCell} border-none"></td>
        </tr>
        <tr class="sub-footer ${uiFooter.matrixFooterSched} font-bold">
            <td colspan="3" class="text-right py-1">ON SCHEDULE</td>
            ${buildFooterValCell(totalFooters.ONSCHEDULE.ADD, '', 'ONSCHEDULE', 'ADD', 'ON SCHEDULE')}
            ${buildFooterValCell(totalFooters.ONSCHEDULE.CAT, '', 'ONSCHEDULE', 'CAT', 'ON SCHEDULE')}
            ${buildFooterValCell(totalFooters.ONSCHEDULE.REG, '', 'ONSCHEDULE', 'REG', 'ON SCHEDULE')}
            ${buildFooterValCell(totalFooters.ONSCHEDULE.SMC, '', 'ONSCHEDULE', 'SMC', 'ON SCHEDULE')}
            ${buildFooterValCell(totalFooters.ONSCHEDULE.SMV, '', 'ONSCHEDULE', 'SMV', 'ON SCHEDULE')}
            ${buildFooterValCell(totalFooters.ONSCHEDULE.GRAND, '', 'ONSCHEDULE', 'ALL', 'ON SCHEDULE')}
            <td class="${uiFooter.matrixEmptyCell} border-none"></td><td class="${uiFooter.matrixEmptyCell} border-none"></td>
        </tr>
        <tr class="sub-footer ${uiFooter.matrixFooterDelay} font-bold">
            <td colspan="3" class="text-right py-1">DELAY</td>
            ${buildFooterValCell(totalFooters.DELAY.ADD, '', 'DELAY', 'ADD', 'DELAY')}
            ${buildFooterValCell(totalFooters.DELAY.CAT, '', 'DELAY', 'CAT', 'DELAY')}
            ${buildFooterValCell(totalFooters.DELAY.REG, '', 'DELAY', 'REG', 'DELAY')}
            ${buildFooterValCell(totalFooters.DELAY.SMC, '', 'DELAY', 'SMC', 'DELAY')}
            ${buildFooterValCell(totalFooters.DELAY.SMV, '', 'DELAY', 'SMV', 'DELAY')}
            ${buildFooterValCell(totalFooters.DELAY.GRAND, '', 'DELAY', 'ALL', 'DELAY')}
            <td class="${uiFooter.matrixEmptyCell} border-none"></td><td class="${uiFooter.matrixEmptyCell} border-none"></td>
        </tr>
        <tr class="sub-footer ${uiFooter.matrixFooterPct} font-bold">
            <td colspan="8" class="text-right tracking-wider py-1.5 font-batik-display">%-TAGE BASED ON PROGRESS</td>
            <td class="text-right font-extrabold font-mono text-sm ${uiFooter.matrixFooterPctVal}">${pctFinalAll}%</td>
            <td class="${uiFooter.matrixEmptyCell} border-none"></td><td class="${uiFooter.matrixEmptyCell} border-none"></td>
        </tr>
    `;
    safeSetHTML('matrix-tfoot', tfootHtml);

    let container = document.getElementById('matrix-scroll-container');
    let oldList = document.getElementById('matrix-material-recap-box');
    if(oldList) oldList.remove();

    if(container) {
        let shItemsHtml = globalShMaterials.map(m => {
            let detailBtn = `<button onclick="window.openShDetailModal(${m.id})" class="ewip-btn-secondary px-3 py-1.5 rounded shadow-sm text-[9px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap mx-auto"><i data-lucide="list" class="w-3.5 h-3.5"></i> Lihat Detail Assy (${m.targetUids ? m.targetUids.length : 0})</button>`;
            
            return `
            <tr class="text-[11px] border-b ${uiFooter.recapRow}">
                <td class="p-2.5 font-black font-mono ${uiFooter.recapText} align-middle">${m.partName}</td>
                <td class="p-2.5 text-center ${uiFooter.recapMuted} font-bold align-middle">${m.type}</td>
                <td class="p-2.5 text-center font-bold font-mono ${uiFooter.recapMuted} align-middle">${m.tanggalSH}</td>
                <td class="p-2.5 text-center align-middle">${m.tanggalKedatangan ? `<span class="${uiFooter.shArrivedBadge} font-black px-2 py-0.5 rounded border">Arrived (${m.tanggalKedatangan})</span>` : `<span class="${uiFooter.shOpenBadge} font-black px-2 py-0.5 rounded border">OPEN / DELAY</span>`}</td>
                <td class="p-2.5 text-center align-middle">${detailBtn}</td>
                <td class="p-2.5 text-right ewip-accent-text font-black font-mono align-middle">${m.targetUids ? m.targetUids.length : 0} Assy<br><span class="text-[9px] ${uiFooter.recapMuted}">CCT: ${(m.totalCct || 0).toLocaleString()}</span></td>
                <td class="p-2.5 text-right text-pink-600 font-black font-mono align-middle">${(m.totalNeedMaterial || 0).toLocaleString()}</td>
            </tr>
        `}).join('');

        if(globalShMaterials.length === 0) {
            shItemsHtml = `<tr><td colspan="7" class="text-center p-4 ${uiFooter.recapMuted} font-medium">Tidak ada riwayat shortage material saat ini.</td></tr>`;
        }

        let recapBox = document.createElement('div');
        recapBox.id = 'matrix-material-recap-box';
        recapBox.className = 'mt-6 bento-box p-5 w-full';
        recapBox.innerHTML = `
            <div class="flex justify-between items-center mb-4" data-html2canvas-ignore>
                <h4 class="font-batik-display text-sm font-black ewip-accent-text uppercase flex items-center gap-2 tracking-wide"><i data-lucide="box" class="w-5 h-5 ewip-accent-icon"></i> Rekap Pelacakan Material Shortage (SH)</h4>
                <div class="flex gap-2">
                    <button onclick="window.exportMaterialRecapToImage()" class="ewip-btn-primary font-extrabold py-1.5 px-3 rounded shadow transition flex items-center gap-1.5 text-[10px]"><i data-lucide="image" class="w-3.5 h-3.5"></i> Export Gambar</button>
                    <button onclick="window.exportMaterialRecapToXLSX()" class="ewip-btn-secondary font-bold py-1.5 px-3 rounded shadow transition flex items-center gap-1.5 text-[10px]"><i data-lucide="download" class="w-3.5 h-3.5"></i> Export Excel</button>
                </div>
            </div>
            <div id="export-recap-container" class="${uiFooter.recapWrap} p-2 rounded-lg border">
                <div class="hidden export-only-title text-center mb-6 border-b-2 pb-4" style="border-color:var(--accent-main);">
                    <h1 class="font-batik-display text-3xl font-black ewip-accent-text tracking-wide m-0">REKAP MATERIAL SHORTAGE (SH)</h1>
                    <p class="${uiFooter.recapMuted} font-bold mt-1 text-sm">Status Update: ${getTodayDateStr()}</p>
                </div>
                <table class="w-full text-left border-collapse border" id="table-material-recap-export">
                    <thead>
                        <tr class="${uiFooter.recapTh} text-[10px] font-black uppercase border-b">
                            <th class="p-3 border">Item ID / Nama Part</th>
                            <th class="p-3 border text-center">Kategori</th>
                            <th class="p-3 border text-center">Tgl Input SH</th>
                            <th class="p-3 border text-center">Status Supply</th>
                            <th class="p-3 border">Detail Area Terdampak</th>
                            <th class="p-3 border text-right">Dampak Beban (CCT)</th>
                            <th class="p-3 border text-right text-pink-600">Need Material</th>
                        </tr>
                    </thead>
                    <tbody>${shItemsHtml}</tbody>
                </table>
            </div>
        `;
        container.appendChild(recapBox);
        window.refreshLucideIcons(recapBox);
    }
}

// HELPER: Buat Data Flat/Memanjang kebawah (Satu Part + Satu Assy)
function generateFlatAssySheet(sourceArray) {
    let flatList = [];
    sourceArray.forEach(sh => {
        if(sh.targetUids && sh.targetUids.length > 0) {
            sh.targetUids.forEach(uid => {
                let m = globalMasterData.find(x => x._uid === uid);
                if(m) {
                    let cleanA = superCleanAssy(m.ASSY);
                    let usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
                    let qty = parseFloat(m.QTY || 0);
                    let needMat = qty * usage;
                    let jmlCct = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
                    let qtyCct = qty * jmlCct; 
                    
                    flatList.push({
                        "MATERIAL / PART NAME": sh.partName || sh.itemId || '-',
                        "KATEGORI SH": sh.type || '-',
                        "STATUS SH": sh.tanggalKedatangan ? 'ARRIVED' : 'OPEN',
                        "TGL INPUT SH": sh.tanggalSH || '-',
                        "TGL KEDATANGAN": sh.tanggalKedatangan || '-',
                        "KONFIRMASI MCL": sh.konfirmasiMcl || '-',
                        "LOG INTERAKSI / REMARKS": sh.remarksLog ? sh.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ') : (sh.remarks || '-'),
                        "PIC INPUT": sh.inputter || 'Sistem',
                        "PIC CLOSED": sh.picClosed || '-',
                        "PERIODE": m.PERIODE || '-',
                        "ASSY NO": m.ASSY || '-',
                        "WP": m.WP || '-',
                        "STWC": m.STWC || '-',
                        "STATUS MASTER": m._status || 'CND 1',
                        "USAGE QTY / PCS": usage,
                        "QTY DB": qty,
                        "NEED MATERIAL": needMat,
                        "JML CCT / PCS": jmlCct,
                        "QTY CCT TOTAL": qtyCct
                    });
                }
            });
        }
    });
    // Urutkan: OPEN paling atas -> Sesuai Nama Part -> STWC Paling Tua
    flatList.sort((a,b) => {
        if(a["STATUS SH"] !== b["STATUS SH"]) return b["STATUS SH"].localeCompare(a["STATUS SH"]);
        if(a["MATERIAL / PART NAME"] !== b["MATERIAL / PART NAME"]) return a["MATERIAL / PART NAME"].localeCompare(b["MATERIAL / PART NAME"]);
        return parseIndoDate(a.STWC) - parseIndoDate(b.STWC);
    });
    
    if(flatList.length === 0) flatList.push({ "INFO": "Tidak ada Assy terdampak yang aktif di Master Database." });
    return XLSX.utils.json_to_sheet(flatList);
}

window.exportMaterialRecapToXLSX = function() {
    if(globalShMaterials.length === 0) { showToast("Tidak ada data SH untuk diexport", "warning"); return; }
    setLoaderState('Menyiapkan Export...', 'Menyusun Data Material Shortage', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');

    setTimeout(() => {
        try {
            let wb = XLSX.utils.book_new();
            
            let table = document.getElementById('table-material-recap-export');
            if(table) {
                let wsOverview = XLSX.utils.table_to_book(table);
                XLSX.utils.book_append_sheet(wb, wsOverview, "REKAP_SH_UTAMA");
            }
            
            let wsDetail = generateFlatAssySheet(globalShMaterials);
            XLSX.utils.book_append_sheet(wb, wsDetail, "DETAIL_ASSY_TERDAMPAK");

            XLSX.writeFile(wb, `Rekap_Material_Shortage_${getTodayDateStr()}.xlsx`);
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Rekap SH & Detail Assy berhasil di-export!", "success");
        } catch(e) {
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Gagal mengekspor file Excel.", "error");
        }
    }, 500);
};

window.exportTabShToExcel = function() {
    let filterType = document.getElementById('filter-sh-type') ? document.getElementById('filter-sh-type').value : 'ALL';
    let filterName = document.getElementById('filter-sh-name') ? document.getElementById('filter-sh-name').value.toLowerCase() : '';
    let filterDate = document.getElementById('filter-sh-date') ? document.getElementById('filter-sh-date').value : '';
    let filterStatus = document.getElementById('filter-sh-status') ? document.getElementById('filter-sh-status').value : 'ALL';
    let filterMcl = document.getElementById('filter-sh-mcl') ? document.getElementById('filter-sh-mcl').value : 'ALL';
    
    let filteredSh = globalShMaterials;
    
    if(filterType !== 'ALL') filteredSh = filteredSh.filter(sh => sh.type === filterType);
    if(filterName) filteredSh = filteredSh.filter(sh => (sh.partName || '').toLowerCase().includes(filterName) || (sh.itemId || '').toLowerCase().includes(filterName));
    if(filterDate) {
        let dParts = filterDate.split('-');
        if(dParts.length === 3) filteredSh = filteredSh.filter(sh => sh.tanggalSH === `${dParts[2]}-${dParts[1]}-${dParts[0]}`);
    }
    if(filterStatus !== 'ALL') {
        filteredSh = filteredSh.filter(sh => {
            if (filterStatus === 'ARRIVED') return sh.tanggalKedatangan !== null;
            if (filterStatus === 'OPEN') return sh.tanggalKedatangan === null;
            return true;
        });
    }
    if(filterMcl !== 'ALL') {
        filteredSh = filteredSh.filter(sh => {
            if (filterMcl === 'KOSONG') return !sh.konfirmasiMcl || sh.konfirmasiMcl.trim() === '';
            return sh.konfirmasiMcl === filterMcl;
        });
    }

    if(filteredSh.length === 0) { showToast("Tidak ada data SH pada filter saat ini.", "warning"); return; }

    setLoaderState('Menyiapkan Export...', 'Mengekspor List SH', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');

    setTimeout(() => {
        try {
            let wb = XLSX.utils.book_new();
            
            let overviewData = filteredSh.map(sh => ({
                "PART NAME": sh.partName || '-',
                "ITEM ID": sh.itemId || '-',
                "KATEGORI": sh.type || '-',
                "TGL INPUT": sh.tanggalSH || '-',
                "ESTIMASI KEDATANGAN": sh.estimasiKedatangan ? sh.estimasiKedatangan.split('-').reverse().join('-') : 'Belum Konfirmasi',
                "KONFIRMASI MCL": sh.konfirmasiMcl || '-',
                "STATUS": sh.tanggalKedatangan ? `ARRIVED (${sh.tanggalKedatangan})` : 'OPEN',
                "ASSY TERDAMPAK (DB)": sh.targetUids ? sh.targetUids.length : 0,
                "NEED MATERIAL (TOTAL)": sh.totalNeedMaterial || 0,
                "CCT TERTAHAN": sh.totalCct || 0,
                "LOG INTERAKSI / REMARKS": sh.remarksLog ? sh.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ') : (sh.remarks || '-'),
                "PIC INPUT": sh.inputter || 'Sistem',
                "PIC CLOSED": sh.picClosed || '-'
            }));
            let wsOverview = XLSX.utils.json_to_sheet(overviewData);
            XLSX.utils.book_append_sheet(wb, wsOverview, "LIST_MATERIAL_SH");

            let wsDetail = generateFlatAssySheet(filteredSh);
            XLSX.utils.book_append_sheet(wb, wsDetail, "DETAIL_ASSY_TERDAMPAK");

            XLSX.writeFile(wb, `Daftar_SH_Filtered_${getTodayDateStr()}.xlsx`);
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Data List SH berhasil di-export!", "success");
        } catch(e) {
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Gagal mengekspor file Excel.", "error");
        }
    }, 500);
};

window.exportMaterialRecapToImage = function() {
    const container = document.getElementById('export-recap-container');
    if(!container) return;
    
    setLoaderState('Mengekspor Gambar...', 'Menyusun Resolusi', 50, 'Mohon Tunggu');
    document.getElementById('loading-overlay').classList.remove('hidden');

    const title = container.querySelector('.export-only-title');
    if(title) title.classList.remove('hidden');

    const exp = window.getThemeConfig().export;
    setTimeout(() => {
        html2canvas(container, { scale: 2, backgroundColor: exp.bg, logging: false }).then(canvas => {
            if(title) title.classList.add('hidden');
            document.getElementById('loading-overlay').classList.add('hidden');
            const link = document.createElement('a'); link.download = `Rekap_Material_SH_${getTodayDateStr()}.png`; link.href = canvas.toDataURL('image/png'); link.click();
        }).catch(err => { 
            if(title) title.classList.add('hidden');
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast('Gagal Export Gambar', 'error'); 
        });
    }, 500);
}

// ==========================================
// 7. DATABASE BERSIH (MASTER DATA TAMPILAN)
// ==========================================
// DITAMBAHKAN PROBLEM SEBAGAI KOLOM
const targetColumnsDB = ['STATUS', 'CUSTOMER', 'ASSY', 'CCT', 'QTY', 'TOTAL CCT', 'WP', 'PERIODE', 'LINE', 'COLOR WOS', 'PROBLEM', 'STWC'];
const dropdownColumns = ['STATUS', 'CUSTOMER', 'PERIODE', 'WP', 'LINE', 'COLOR WOS', 'PROBLEM'];

document.addEventListener('click', function(e) {
    if (!e.target.closest('.filter-dropdown-container')) {
        document.querySelectorAll('.filter-dropdown-menu').forEach(el => el.classList.add('hidden'));
    }
});

function toggleFilterDropdown(colIdx) {
    const drop = document.getElementById('filter-drop-' + colIdx);
    const isHidden = drop.classList.contains('hidden');
    document.querySelectorAll('.filter-dropdown-menu').forEach(el => el.classList.add('hidden'));
    if(isHidden) drop.classList.remove('hidden');
}

function searchFilter(input, colIdx) {
    let filter = input.value.toLowerCase();
    let labels = document.getElementById('filter-list-' + colIdx).querySelectorAll('label');
    labels.forEach(label => {
        let text = label.innerText.toLowerCase();
        label.style.display = text.includes(filter) ? '' : 'none';
    });
}

function toggleAllCheckboxes(masterCb, colIdx) {
    let isChecked = masterCb.checked;
    document.querySelectorAll(`.filter-checkbox[data-col-idx="${colIdx}"]`).forEach(cb => {
        if(cb.parentElement.style.display !== 'none') cb.checked = isChecked;
    });
    updateCheckboxFilters(colIdx);
}

function updateCheckboxFilters(colIdx) {
    let colName = '';
    let checkedValues = [];
    let allChecked = true;
    document.querySelectorAll(`.filter-checkbox[data-col-idx="${colIdx}"]`).forEach(cb => {
        colName = cb.getAttribute('data-col');
        if(cb.checked) checkedValues.push(cb.value.toLowerCase());
        else allChecked = false;
    });
    let masterCb = document.querySelector(`.select-all-cb[data-col-idx="${colIdx}"]`);
    if(masterCb) masterCb.checked = allChecked;

    if(colName) {
        if(allChecked) delete controlFilters[colName]; 
        else controlFilters[colName] = checkedValues;
        renderControlOutstanding();
    }
}

function getUniqueValues(colName) {
    let values = new Set();
    if (colName === 'STATUS') {
        globalMasterData.forEach(row => { values.add(normalizeMasterStatus(row._status)); });
    } else if (colName === 'PROBLEM') {
        const { shByUid, pyByUid } = buildControlLookupMaps();
        globalMasterData.forEach(row => {
            const hasSh = shByUid.has(row._uid);
            const hasPy = pyByUid.has(row._uid);
            if (hasSh && hasPy) values.add('SH & Py');
            else if (hasSh) values.add('SH');
            else if (hasPy) values.add('Py');
            else values.add('-');
        });
    } else {
        globalMasterData.forEach(row => {
            if (row[colName] !== undefined && row[colName] !== null) values.add(String(row[colName]).trim());
        });
    }
    return Array.from(values).sort();
}

function renderControlPeriodeTabs() {
    let periodes = new Set();
    globalMasterData.forEach(m => {
        let p = String(m['PERIODE'] || '').trim();
        if(p && p !== '-') periodes.add(p);
    });
    let sortedPeriodes = Array.from(periodes).sort();
    
    let html = `<button onclick="setActivePeriodeTab('ALL')" class="px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-colors border shadow-sm ${activePeriodeTab === 'ALL' ? 'bg-brand-500 text-white border-brand-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}">SEMUA PERIODE</button>`;
    
    sortedPeriodes.forEach(p => {
        html += `<button onclick="setActivePeriodeTab('${p}')" class="px-3 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-colors border shadow-sm ${activePeriodeTab === p ? 'bg-brand-500 text-white border-brand-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}">${p}</button>`;
    });
    safeSetHTML('control-periode-tabs', html);
}

function setActivePeriodeTab(p) {
    activePeriodeTab = p;
    renderControlPeriodeTabs();
    renderControlOutstanding();
}

window.setupControlHeaders = function() {
    renderControlPeriodeTabs();
    let displayHeaders = targetColumnsDB.filter(col => {
        return masterHeaders.includes(col) || col === 'STATUS' || col === 'PROBLEM';
    });
    if (displayHeaders.length < 3) displayHeaders = targetColumnsDB; 

    let headerHtml = `<tr>`;
    displayHeaders.forEach((col, colIdx) => {
        headerHtml += `<th class="sticky top-0 z-30 px-2 py-1.5 border-r border-b border-gray-200 bg-gray-50 font-bold text-[9px] tracking-wider uppercase text-left align-top shadow-sm">
                        <div class="flex flex-col gap-1 h-full filter-dropdown-container relative">
                            <span>${col}</span>`;
        
        if (dropdownColumns.includes(col)) {
            let uniqueVals = getUniqueValues(col);
            let optionsHtml = ``;
            uniqueVals.forEach(val => {
                let safeVal = String(val).replace(/"/g, '&quot;');
                optionsHtml += `<label class="flex items-center gap-1.5 px-1.5 py-1 hover:bg-gray-100 cursor-pointer text-gray-700 whitespace-normal break-all">
                                    <input type="checkbox" class="form-checkbox h-2.5 w-2.5 text-brand-600 rounded-sm border-gray-300 filter-checkbox" data-col="${col}" data-col-idx="${colIdx}" value="${safeVal}" checked>
                                    <span class="text-[9px] font-medium truncate flex-1">${val || '(Kosong)'}</span>
                                    <span onclick="event.preventDefault(); filterThisItemOnly('${colIdx}', '${safeVal}', '${col}')" class="text-[8px] text-blue-500 hover:text-blue-700 underline z-10 cursor-pointer shrink-0 ml-1">Filter ini saja</span>
                                </label>`;
            });
            
            headerHtml += `
                <div class="relative w-full mt-auto">
                    <button onclick="toggleFilterDropdown('${colIdx}')" class="w-full text-left text-gray-800 px-1.5 py-0.5 rounded border border-gray-300 focus:outline-none focus:border-brand-500 font-normal text-[9px] bg-white flex justify-between items-center shadow-sm">
                        <span class="truncate text-gray-400">Filter...</span> <i data-lucide="chevron-down" class="w-2.5 h-2.5 shrink-0"></i>
                    </button>
                    <div id="filter-drop-${colIdx}" class="hidden absolute top-full left-0 mt-1 bg-white border border-gray-200 shadow-xl z-50 w-40 max-h-48 overflow-y-auto rounded-md py-1 filter-dropdown-menu font-normal">
                        <div class="px-1.5 py-1 border-b border-gray-100 sticky top-0 bg-white z-10">
                            <input type="text" placeholder="Cari..." class="w-full text-[9px] p-1 border rounded outline-none focus:border-brand-500" oninput="searchFilter(this, '${colIdx}')">
                        </div>
                        <div class="px-1.5 py-1 border-b border-gray-100 flex gap-2">
                            <label class="flex items-center gap-1.5 cursor-pointer text-gray-800 font-bold flex-1">
                                <input type="checkbox" class="form-checkbox h-2.5 w-2.5 select-all-cb" data-col="${col}" data-col-idx="${colIdx}" checked onchange="toggleAllCheckboxes(this, '${colIdx}')">
                                <span class="text-[9px]">Pilih Semua</span>
                            </label>
                            <button onclick="clearColumnFilter('${col}')" class="text-[8px] text-red-500 hover:underline">Hapus Filter</button>
                        </div>
                        <div id="filter-list-${colIdx}">${optionsHtml}</div>
                    </div>
                </div>
            `;
        } else {
            headerHtml += `<input type="text" placeholder="Ketik..." class="w-full text-gray-800 px-1.5 py-0.5 rounded border border-gray-300 focus:outline-none focus:border-brand-500 font-normal text-[9px] bg-white filter-input mt-auto" data-col="${col}"/>`;
        }
        headerHtml += `</div></th>`;
    });
    headerHtml += `</tr>`;
    safeSetHTML('control-thead', headerHtml);

    controlFilters = {};
    document.querySelectorAll('.filter-checkbox').forEach(cb => cb.addEventListener('change', (e) => updateCheckboxFilters(e.target.getAttribute('data-col-idx'))));
    let controlFilterDebounceTimer = null;
    document.querySelectorAll('.filter-input').forEach(input => input.addEventListener('input', (e) => {
        const colKey = e.target.getAttribute('data-col');
        const val = e.target.value.toLowerCase();
        if (val === '') delete controlFilters[colKey];
        else controlFilters[colKey] = val;
        if (controlFilterDebounceTimer) clearTimeout(controlFilterDebounceTimer);
        controlFilterDebounceTimer = setTimeout(() => {
            renderControlOutstanding();
        }, 180);
    }));
    
    renderControlOutstanding();
}

function setupControlHeaders() { window.setupControlHeaders(); }

const CONTROL_PAGE_SIZE_KEY = 'ewip_control_page_size';
const CONTROL_ALLOWED_PAGE_SIZES = [25, 50, 100, 250, 500];

function getSavedControlPageSize() {
    try {
        const saved = parseInt(localStorage.getItem(CONTROL_PAGE_SIZE_KEY), 10);
        if (CONTROL_ALLOWED_PAGE_SIZES.includes(saved)) return saved;
    } catch (e) {}
    return 50;
}

let controlCurrentPage = 1;
let controlItemsPerPage = getSavedControlPageSize();
let controlFilteredDataCache = [];
let controlLookupMaps = { shByUid: new Map(), pyByUid: new Map(), pyByCleanAssyLot: new Map(), rocketByKey: new Map() };

function buildControlLookupMaps() {
    const shByUid = new Map();
    (globalShMaterials || []).forEach(sh => {
        if (!sh || !Array.isArray(sh.targetUids)) return;
        sh.targetUids.forEach(uid => {
            let list = shByUid.get(uid);
            if (!list) { list = []; shByUid.set(uid, list); }
            list.push(sh);
        });
    });

    const pyByUid = new Map();
    const pyByCleanAssyLot = new Map();
    const masterStatusByUid = new Map();
    (globalMasterData || []).forEach(m => { if (m && m._uid) masterStatusByUid.set(m._uid, m._status); });
    (globalAssyPaylater || []).forEach(py => {
        if (!py) return;
        if (py.source !== 'GSHEET') {
            if (!py.uid) return;
            let list = pyByUid.get(py.uid);
            if (!list) { list = []; pyByUid.set(py.uid, list); }
            list.push(py);
            return;
        }
        const mStatus = py.uid ? masterStatusByUid.get(py.uid) : null;
        const isEligible = py.dorongDate !== null || mStatus === 'CLOSED';
        if (!isEligible) return;

        if (py.uid) {
            let list = pyByUid.get(py.uid);
            if (!list) { list = []; pyByUid.set(py.uid, list); }
            list.push(py);
        }
        if (py.lotInitial) {
            const cleanA = superCleanAssy(py.assy || py.rawAssy || '');
            if (cleanA) {
                let list = pyByCleanAssyLot.get(cleanA);
                if (!list) { list = []; pyByCleanAssyLot.set(cleanA, list); }
                list.push(py);
            }
        }
    });

    const rocketByKey = new Map();
    (globalAssyRocket || []).forEach(r => {
        if (!r) return;
        const key = `${r.assy}|${r.wp}|${r.periode}`;
        if (!rocketByKey.has(key)) rocketByKey.set(key, r);
    });

    controlLookupMaps = { shByUid, pyByUid, pyByCleanAssyLot, rocketByKey };
    return controlLookupMaps;
}

function getControlProblemBadgeHtmlFast(uid, assyName) {
    const impacts = controlLookupMaps.shByUid.get(uid);
    const pyDirect = controlLookupMaps.pyByUid.get(uid) || [];
    const pyLot = controlLookupMaps.pyByCleanAssyLot.get(superCleanAssy(assyName || '')) || [];
    let pyList = pyDirect;
    if (pyLot.length > 0) {
        const seen = new Set(pyDirect.map(p => p.id));
        pyList = [...pyDirect];
        pyLot.forEach(p => { if (!seen.has(p.id)) { seen.add(p.id); pyList.push(p); } });
    }
    if ((!impacts || impacts.length === 0) && pyList.length === 0) return '-';

    let html = '';
    const safeAssy = String(assyName || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    if (impacts && impacts.length > 0) {
        const isAllArrived = impacts.every(sh => sh.tanggalKedatangan !== null);
        const badgeClass = isAllArrived
            ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
            : 'bg-red-100 text-red-700 border-red-200';
        html += `<button onclick="event.stopPropagation(); window.showShDetailPopup('${uid}', '${safeAssy}')" class="px-1.5 py-0.5 rounded border text-[9px] font-bold shadow-sm hover:scale-105 transition-transform ${badgeClass} mr-1">SH</button>`;
    }
    if (pyList.length > 0) {
        const isAllDorong = pyList.every(py => py.dorongDate !== null);
        const badgeClass = isAllDorong
            ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
            : 'bg-purple-100 text-purple-700 border-purple-200';
        const lotTags = [...new Set(pyList.map(py => py.lotInitial ? `Lot : ${py.lotInitial}` : '').filter(Boolean))];
        const titleAttr = lotTags.length > 0 ? ` title="${lotTags.join(', ')}"` : '';
        html += `<button onclick="event.stopPropagation(); window.showPaylaterDetailPopup('${uid}', '${safeAssy}')"${titleAttr} class="px-1.5 py-0.5 rounded border text-[9px] font-bold shadow-sm hover:scale-105 transition-transform ${badgeClass}">Py</button>`;
    }
    return html || '-';
}

function getControlMaxPage() {
    return Math.max(1, Math.ceil(controlFilteredDataCache.length / controlItemsPerPage));
}

window.goToControlPage = function(pageNum) {
    const maxPage = getControlMaxPage();
    const target = Math.min(maxPage, Math.max(1, parseInt(pageNum, 10) || 1));
    if (target !== controlCurrentPage) {
        controlCurrentPage = target;
        renderControlTableBody();
    } else {
        const jumpEl = document.getElementById('control-page-jump');
        if (jumpEl) jumpEl.value = controlCurrentPage;
    }
};
window.firstControlPage = function() { window.goToControlPage(1); };
window.prevControlPage = function() { window.goToControlPage(controlCurrentPage - 1); };
window.nextControlPage = function() { window.goToControlPage(controlCurrentPage + 1); };
window.lastControlPage = function() { window.goToControlPage(getControlMaxPage()); };

window.changeControlPageSize = function(newSize) {
    const parsed = parseInt(newSize, 10);
    if (!CONTROL_ALLOWED_PAGE_SIZES.includes(parsed)) return;
    controlItemsPerPage = parsed;
    try { localStorage.setItem(CONTROL_PAGE_SIZE_KEY, String(parsed)); } catch (e) {}
    controlCurrentPage = 1;
    renderControlTableBody();
};

window.handleControlPageJump = function(rawVal) {
    const parsed = parseInt(rawVal, 10);
    if (isNaN(parsed)) {
        const jumpEl = document.getElementById('control-page-jump');
        if (jumpEl) jumpEl.value = controlCurrentPage;
        return;
    }
    window.goToControlPage(parsed);
};

function buildPaginationSequence(current, total) {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
}

function renderControlPaginationUI(totalItems, maxPage, startIndex, pageRowCount) {
    const isFirst = controlCurrentPage <= 1;
    const isLast = controlCurrentPage >= maxPage;

    safeSetText('control-counter', `Total ${totalItems.toLocaleString('id-ID')} Baris`);
    safeSetText('control-total-pages', maxPage.toLocaleString('id-ID'));

    if (totalItems === 0 || pageRowCount === 0) {
        safeSetText('control-range-info', 'Menampilkan 0 dari 0 baris');
    } else {
        const from = startIndex + 1;
        const to = startIndex + pageRowCount;
        safeSetText('control-range-info', `Menampilkan ${from.toLocaleString('id-ID')}–${to.toLocaleString('id-ID')} dari ${totalItems.toLocaleString('id-ID')} baris`);
    }

    const sizeSel = document.getElementById('control-page-size-select');
    if (sizeSel && String(sizeSel.value) !== String(controlItemsPerPage)) {
        sizeSel.value = String(controlItemsPerPage);
    }

    const jumpEl = document.getElementById('control-page-jump');
    if (jumpEl) {
        jumpEl.max = String(maxPage);
        jumpEl.value = String(controlCurrentPage);
    }

    ['btn-control-first', 'btn-control-prev'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = isFirst;
    });
    ['btn-control-next', 'btn-control-last'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.disabled = isLast;
    });

    const pagesEl = document.getElementById('control-page-numbers');
    if (pagesEl) {
        const seq = buildPaginationSequence(controlCurrentPage, maxPage);
        pagesEl.innerHTML = seq.map(item => {
            if (item === '...') {
                return `<span class="ewip-pg-ellipsis" aria-hidden="true">&hellip;</span>`;
            }
            const isActive = item === controlCurrentPage;
            return `<button type="button" onclick="goToControlPage(${item})" class="ewip-pg-btn ${isActive ? 'is-active' : ''}" ${isActive ? 'aria-current="page"' : ''}>${item}</button>`;
        }).join('');
    }
}

window.exportControlDataXLSX = function() {
    if(!controlFilteredDataCache || controlFilteredDataCache.length === 0) {
        showToast("Tidak ada data yang sedang difilter untuk diexport", "warning");
        return;
    }

    setLoaderState('Menyiapkan Export...', 'Menyusun baris data ke Excel', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');

    setTimeout(() => {
        try {
            let displayHeaders = targetColumnsDB.filter(col => masterHeaders.includes(col) || col === 'STATUS' || col === 'PROBLEM');
            if (displayHeaders.length < 3) displayHeaders = targetColumnsDB;

            const { shByUid, pyByUid, pyByCleanAssyLot, rocketByKey } = buildControlLookupMaps();
            const activeShNamesByUid = new Map();
            const arrivedShNamesByUid = new Map();
            (globalShMaterials || []).forEach(sh => {
                if (!sh || !Array.isArray(sh.targetUids)) return;
                const map = sh.tanggalKedatangan === null ? activeShNamesByUid : arrivedShNamesByUid;
                sh.targetUids.forEach(u => {
                    let arr = map.get(u);
                    if (!arr) { arr = []; map.set(u, arr); }
                    arr.push(sh.partName);
                });
            });

            let exportData = controlFilteredDataCache.map(row => {
                let obj = {};
                const rocketMatch = rocketByKey.get(`${superCleanAssy(row.ASSY)}|${superCleanAssy(row.WP)}|${row.PERIODE}`);
                const isRocket = !!rocketMatch;
                const impacts = shByUid.get(row._uid) || [];
                const pyDirect = pyByUid.get(row._uid) || [];
                const pyLot = pyByCleanAssyLot.get(superCleanAssy(row.ASSY || '')) || [];
                let pyList = pyDirect;
                if (pyLot.length > 0) {
                    const seen = new Set(pyDirect.map(p => p.id));
                    pyList = [...pyDirect];
                    pyLot.forEach(p => { if (!seen.has(p.id)) { seen.add(p.id); pyList.push(p); } });
                }

                displayHeaders.forEach(col => {
                    if (col === 'STATUS') {
                        obj[col] = row._status || 'CND 1';
                    } else if (col === 'PROBLEM') {
                        let probs = [];
                        if (impacts.length > 0) probs.push('SH');
                        if (pyList.length > 0) probs.push('Py');
                        obj[col] = probs.length > 0 ? probs.join(' & ') : '-';
                    } else if (col === 'STWC' && isRocket) {
                        obj[col] = rocketMatch.stwc; // Gunakan STWC Rocket
                    } else {
                        obj[col] = row[col] !== undefined ? row[col] : '-';
                    }
                });

                // Tambahan: Sisipkan Kolom ACTIVE SH & RIWAYAT SH di akhir setiap baris Export
                const activeShNames = activeShNamesByUid.get(row._uid) || [];
                const riwayatShNames = arrivedShNamesByUid.get(row._uid) || [];
                
                obj["ACTIVE SH"] = activeShNames.join(', ') || '-';
                obj["RIWAYAT SH"] = riwayatShNames.join(', ') || '-';

                // Tambahan: Kolom Remarks Paylater
                let pyRemarksArr = pyList.map(py => {
                    const lotTxt = py.lotInitial ? `Lot : ${py.lotInitial}` : '';
                    const msgTxt = py.remarksLog && py.remarksLog.length > 0 ? py.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ') : (py.remarks || '');
                    return [lotTxt, msgTxt].filter(Boolean).join(' - ') || '-';
                });
                obj["REMARKS PAYLATER"] = pyRemarksArr.length > 0 ? pyRemarksArr.join(' || ') : '-';

                return obj;
            }); 

            let ws = XLSX.utils.json_to_sheet(exportData);
            let wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Database_Bersih");

            let activeTabName = activePeriodeTab === 'ALL' ? 'Semua_Periode' : activePeriodeTab;
            let filename = `Database_Bersih_Filtered_${activeTabName}_${getTodayDateStr()}.xlsx`;
            XLSX.writeFile(wb, filename);

            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Database Bersih berhasil di-export!", "success");
        } catch(e) {
            console.error(e);
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Gagal mengekspor file Excel.", "error");
        }
    }, 300); // Beri waktu UI untuk render progress bar
};

window.renderControlOutstanding = function(preservePage = false) {
    let displayHeaders = targetColumnsDB.filter(col => {
        return masterHeaders.includes(col) || col === 'STATUS' || col === 'PROBLEM';
    });
    if (displayHeaders.length < 3) displayHeaders = targetColumnsDB;

    const { shByUid, pyByUid } = buildControlLookupMaps();
    const activeFilterCols = displayHeaders.filter(col => controlFilters[col] !== undefined && controlFilters[col] !== '');

    let filteredData = globalMasterData.filter(row => {
        if (activePeriodeTab !== 'ALL') {
            let rPer = String(row['PERIODE'] || '').trim();
            if (rPer !== activePeriodeTab) return false;
        }
        for (let i = 0; i < activeFilterCols.length; i++) {
            const col = activeFilterCols[i];
            const filterVal = controlFilters[col];
            let cellValue = '';
            if (col === 'STATUS') {
                cellValue = normalizeMasterStatus(row._status).toLowerCase().trim();
            } else if (col === 'PROBLEM') {
                const hasSh = shByUid.has(row._uid);
                const hasPy = pyByUid.has(row._uid);
                if (hasSh && hasPy) cellValue = 'sh & py';
                else if (hasSh) cellValue = 'sh';
                else if (hasPy) cellValue = 'py';
                else cellValue = '-';
            } else {
                cellValue = row[col] !== undefined ? String(row[col]).toLowerCase().trim() : '';
            }

            if (dropdownColumns.includes(col)) {
                if (Array.isArray(filterVal)) {
                    if (filterVal.length === 0 || !filterVal.includes(cellValue)) return false;
                } else if (cellValue !== filterVal) {
                    return false;
                }
            } else if (!cellValue.includes(filterVal)) {
                return false;
            }
        }
        return true;
    });

    // Pre-compute STWC sort keys once (Schwartzian transform) for fast sorting on large datasets
    const keyed = filteredData.map(row => {
        let t = parseIndoDate(row['STWC']);
        return { row, t: t === 0 ? 9999999999999 : t };
    });
    keyed.sort((a, b) => a.t - b.t);
    controlFilteredDataCache = keyed.map(item => item.row);

    if (!preservePage) controlCurrentPage = 1;
    renderControlTableBody();
};
function renderControlOutstanding(preservePage = false) { window.renderControlOutstanding(preservePage); }

const CONTROL_ROCKET_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5 text-pink-600 shrink-0"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>';

window.renderControlTableBody = function() {
    let displayHeaders = targetColumnsDB.filter(col => masterHeaders.includes(col) || col === 'STATUS' || col === 'PROBLEM');
    if (displayHeaders.length < 3) displayHeaders = targetColumnsDB;

    const totalItems = controlFilteredDataCache.length;
    const maxPage = getControlMaxPage();
    if (controlCurrentPage > maxPage) controlCurrentPage = maxPage;
    if (controlCurrentPage < 1) controlCurrentPage = 1;

    const startIndex = (controlCurrentPage - 1) * controlItemsPerPage;
    const endIndex = startIndex + controlItemsPerPage;
    const pagedData = controlFilteredDataCache.slice(startIndex, endIndex);
    const { rocketByKey } = controlLookupMaps;

    const rowsHtml = [];
    if (pagedData.length === 0) {
        rowsHtml.push(`<tr><td colspan="${displayHeaders.length}" class="text-center py-10 text-xs font-semibold text-gray-400">Tidak ada data yang sesuai dengan filter saat ini.</td></tr>`);
    } else {
        for (let i = 0; i < pagedData.length; i++) {
            const row = pagedData[i];
            const rocketKey = `${superCleanAssy(row.ASSY)}|${superCleanAssy(row.WP)}|${row.PERIODE}`;
            const rocketMatch = rocketByKey.get(rocketKey);
            const isRocket = !!rocketMatch;

            let bgClass = '';
            let badge = '';
            if (row._status === 'CLOSED') {
                bgClass = 'bg-emerald-50';
                badge = '<span class="bg-emerald-100 text-emerald-700 font-bold px-1.5 py-0.5 rounded">CLOSED PP</span>';
            } else if (row._status === 'CND 3') {
                bgClass = isRocket ? 'bg-pink-200' : 'bg-red-50';
                badge = '<span class="bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded shadow-sm">CND 3</span>';
            } else if (row._status === 'CND 2') {
                bgClass = isRocket ? 'bg-pink-200' : 'bg-amber-50';
                badge = '<span class="bg-amber-100 text-amber-700 font-bold px-1.5 py-0.5 rounded shadow-sm">CND 2</span>';
            } else {
                bgClass = isRocket ? 'bg-pink-100' : '';
                badge = '<span class="bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 rounded shadow-sm">CND 1</span>';
            }

            let rowCells = `<tr class="hover:bg-gray-200 ${bgClass} transition-colors border-b border-gray-100 cursor-context-menu" oncontextmenu="forceCloseAssy(event, '${row._uid}')" title="Klik Kanan baris ini untuk Force Close">`;
            for (let c = 0; c < displayHeaders.length; c++) {
                const col = displayHeaders[c];
                if (col === 'STATUS') {
                    rowCells += `<td class="px-2 py-1 border-r border-gray-200 text-center align-middle">${badge}</td>`;
                    continue;
                }
                let cellData = '';
                let colClass = isDateColumn(col) ? 'font-mono font-bold text-center' : '';

                if (col === 'PROBLEM') {
                    cellData = getControlProblemBadgeHtmlFast(row._uid, row.ASSY);
                    colClass = 'text-center align-middle';
                } else if (col === 'STWC' && isRocket) {
                    cellData = `<div class="flex items-center gap-1.5 justify-center">${CONTROL_ROCKET_SVG}<span class="text-pink-700 font-black">${rocketMatch.stwc}</span></div>`;
                } else {
                    cellData = row[col] !== undefined ? row[col] : '';
                }
                rowCells += `<td class="px-2 py-1 border-r border-gray-100 max-w-[200px] truncate align-middle ${colClass}">${cellData}</td>`;
            }
            rowCells += '</tr>';
            rowsHtml.push(rowCells);
        }
    }

    safeSetHTML('control-tbody', rowsHtml.join(''));
    renderControlPaginationUI(totalItems, maxPage, startIndex, pagedData.length);

    const tableContainer = document.getElementById('control-table-container');
    if (tableContainer) tableContainer.scrollTop = 0;
};
function renderControlTableBody() { window.renderControlTableBody(); }

window.forceCloseAssy = function(e, uid) {
    e.preventDefault();
    let target = globalMasterData.find(m => m._uid === uid);
    if(!target) return;
    if(target._status === 'CLOSED') { showToast('Assy ini sudah berstatus CLOSED.', 'info'); return; }
    
    if(confirm(`Yakin ingin mengubah status Assy [ ${target.ASSY || ''} ] secara paksa menjadi CLOSED?`)) {
        const closedDateStr = getTodayDateStr();
        target._status = 'CLOSED';
        target._closedDate = closedDateStr;
        target._manualClosed = true;

        const compactRec = toCompactClosedRecord(target, closedDateStr);
        const curItems = (globalClosedTodayRecords && Array.isArray(globalClosedTodayRecords.items)) ? [...globalClosedTodayRecords.items] : [];
        const recMap = new Map();
        curItems.forEach(it => recMap.set(it._cleanUid || getCleanWipUid(it), it));
        recMap.set(compactRec._cleanUid, compactRec);
        globalClosedTodayRecords = {
            date: closedDateStr,
            cycleDate: window.lastWipUpdateDate || getWipCycleDateStr(),
            items: Array.from(recMap.values())
        };
        saveCachedClosedTodayRecords(globalClosedTodayRecords);

        Promise.all([
            syncMasterToCloud(),
            saveDB('consolidated_master', globalMasterData),
            saveDB('closed_today_records', globalClosedTodayRecords)
        ]).then(() => {
            renderControlOutstanding(true);
            if(!document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard();
            showToast('Assy berhasil di-Closed secara paksa.', 'success');
        });
    }
};

// ==========================================
// 8. SH MATERIAL LOGIC & MASS INPUT ENGINE
// ==========================================
window.tempShValidatedData = [];
window.tempShAssyList = [];

window._shValidateSeq = 0;

window.openShInputModal = function() {
    window._shValidateSeq++;
    // Menggunakan pengaman (if) agar tidak error jika elemen dihapus dari HTML
    if(document.getElementById('sh-type-input')) document.getElementById('sh-type-input').value = '';
    if(document.getElementById('sh-item-id-input')) document.getElementById('sh-item-id-input').value = '';
    if(document.getElementById('sh-excel-upload')) document.getElementById('sh-excel-upload').value = '';
    if(document.getElementById('sh-manual-assy')) document.getElementById('sh-manual-assy').value = '';
    if(document.getElementById('sh-estimasi-input')) document.getElementById('sh-estimasi-input').value = '';
    
    let optHtml = '';
    const shPeriodeList = getAvailableShPeriodeWPP();
    shPeriodeList.forEach(pwKey => {
        let [per, wp] = pwKey.split('_');
        optHtml += `<option value="${pwKey}">${per} - WP ${wp}</option>`;
    });
    
    let optHtmlStart = `<option value="" disabled>- Pilih Rentang Awal -</option>` + optHtml;
    let optHtmlEnd = `<option value="" disabled>- Pilih Rentang Akhir -</option>` + optHtml + `<option value="Sekarang" class="font-bold text-sky-600">Sekarang (Seterusnya)</option>`;
    
    const defaultStart = shPeriodeList.length > 0 ? shPeriodeList[0] : '';
    const defaultEnd = defaultStart ? 'Sekarang' : '';

    let elStart = document.getElementById('sh-per-start');
    let elEnd = document.getElementById('sh-per-end');
    if(elStart) { elStart.innerHTML = optHtmlStart; elStart.value = defaultStart; }
    if(elEnd) { elEnd.innerHTML = optHtmlEnd; elEnd.value = defaultEnd; }

    safeSetHTML('sh-validation-tbody', '<tr><td colspan="9" class="text-center p-8 text-gray-400 font-medium">Upload file Excel "Where Used" di atas. Rentang Periode DB otomatis terisi dari awal hingga Sekarang untuk validasi langsung.</td></tr>');
    safeSetText('sh-validation-summary', 'Total Validasi: 0 Assy');
    window.tempShValidatedData = [];
    window.tempShAssyList = [];
    window.tempShCleanAssyList = [];
    window.tempShAssyUsageMap = {};
    window.tempShDetectedComponentName = '';
    checkSingleShOpenDuplicate('');
    document.getElementById('sh-input-modal').classList.remove('hidden');
};

function checkSingleShOpenDuplicate(itemIdVal) {
    const bannerEl = document.getElementById('sh-duplicate-open-banner');
    const msgEl = document.getElementById('sh-duplicate-open-msg');
    const saveBtn = document.getElementById('btn-save-single-sh');
    const conflicts = findOpenShConflictsForKeys(itemIdVal);
    if (bannerEl && msgEl) {
        if (conflicts.length > 0) {
            const first = conflicts[0];
            msgEl.textContent = `Material [${itemIdVal}] sudah memiliki status SH OPEN (${conflicts.length} data • Tgl SH: ${first.tanggalSH || '-'} • PIC: ${first.inputter || 'Sistem'}). Selesaikan (Closed) data lama terlebih dahulu sebelum menginput ulang.`;
            bannerEl.classList.remove('hidden');
        } else {
            msgEl.textContent = '';
            bannerEl.classList.add('hidden');
        }
    }
    if (saveBtn) {
        if (conflicts.length > 0) {
            saveBtn.classList.add('opacity-60');
        } else {
            saveBtn.classList.remove('opacity-60');
        }
    }
    return conflicts;
}

window.closeShInputModal = function() {
    window._shValidateSeq++;
    document.getElementById('sh-input-modal').classList.add('hidden');
}

window.handleShExcelUpload = async function(event) {
    let file = event.target.files[0];
    if(!file) return;

    const uploadSeq = ++window._shValidateSeq;
    renderShInlineTableProgress('sh-validation-tbody', 9, 15, 'Membaca File Where Used...', `Memproses ${file.name}...`);
    safeSetText('sh-validation-summary', 'Membaca file Where Used...');
    await new Promise(r => setTimeout(r, 0));
    
    try {
        let fileObj = await readExcelFile(file);
        if (uploadSeq !== window._shValidateSeq) return;
        renderShInlineTableProgress('sh-validation-tbody', 9, 55, 'Mengekstrak Data Where Used...', 'Mendeteksi Part No (B5), Kategori (B6), Assy No & Bom Qty...');
        await new Promise(r => setTimeout(r, 0));

        let parsed = parseExcelToSheetRows(fileObj.data, file.name);
        let jsonData = parsed.rows || [];

        const metaInfo = extractWhereUsedMetadata(jsonData);
        let assyIndex = -1;
        let qtyIndex = -1;
        let itemIndex = -1;
        let nameIndex = -1;
        let startRow = -1;
        
        for(let r=0; r<Math.min(35, jsonData.length); r++) {
            let row = jsonData[r];
            if(!row) continue;
            let aIdx = -1, qIdx = -1, iIdx = -1, nIdx = -1;
            for(let c=0; c<row.length; c++) {
                let cellVal = String(row[c] || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
                if(!cellVal) continue;
                if(aIdx === -1 && (cellVal === 'ASSYNO' || cellVal === 'ASSY' || cellVal === 'ASSYNUMBER' || cellVal === 'ASSYCODE' || cellVal.includes('ASSYNO'))) {
                    aIdx = c;
                }
                if(qIdx === -1 && (cellVal === 'BOMQTY' || cellVal === 'QTY' || cellVal === 'USAGE' || cellVal === 'USAGEQTY' || cellVal === 'QTYUSAGE' || cellVal === 'NEEDQTY' || cellVal === 'QUANTITY' || cellVal.includes('BOMQTY'))) {
                    qIdx = c;
                }
                if(iIdx === -1 && (cellVal === 'ITEMID' || cellVal === 'PARTNO' || cellVal === 'PARTID' || cellVal === 'ITEMCODE' || cellVal.includes('ITEMID') || cellVal.includes('PARTNO'))) {
                    iIdx = c;
                }
                if(nIdx === -1 && (cellVal === 'COMPONENTNAME' || cellVal === 'ITEMNAME' || cellVal === 'PARTNAME')) {
                    nIdx = c;
                }
            }
            if(aIdx !== -1) {
                assyIndex = aIdx;
                qtyIndex = qIdx;
                itemIndex = iIdx;
                nameIndex = nIdx;
                startRow = r + 1;
                break;
            }
        }

        // Auto-isi Part No dari B5 (Component Item : ...) & Kategori dari B6 (Component Name : ...)
        let detectedPartNo = metaInfo.partNo || '';
        let detectedCategory = metaInfo.category || '';
        
        if(assyIndex !== -1) {
            window.tempShAssyList = [];
            window.tempShAssyUsageMap = {};
            window.tempShValidatedData = [];
            const colItemVals = new Set();
            const colNameVals = new Set();

            for(let i=startRow; i<jsonData.length; i++) {
                if(jsonData[i]) {
                    let val = jsonData[i][assyIndex];
                    if(val !== undefined && val !== null && String(val).trim() !== '') {
                        let rawAssy = String(val).trim().toUpperCase();
                        let cleanAssy = superCleanAssy(rawAssy);
                        if(!cleanAssy) continue;
                        window.tempShAssyList.push(rawAssy);
                        
                        let usage = 1;
                        if(qtyIndex !== -1 && jsonData[i][qtyIndex] !== undefined) {
                            let parsedQty = parseFloat(String(jsonData[i][qtyIndex]).trim().replace(',', '.'));
                            if(!isNaN(parsedQty) && parsedQty > 0) usage = parsedQty;
                        }
                        window.tempShAssyUsageMap[cleanAssy] = usage;

                        if (itemIndex !== -1 && jsonData[i][itemIndex]) colItemVals.add(String(jsonData[i][itemIndex]).trim());
                        if (nameIndex !== -1 && jsonData[i][nameIndex]) colNameVals.add(String(jsonData[i][nameIndex]).trim());
                    }
                }
            }

            if (!detectedPartNo && colItemVals.size === 1) {
                detectedPartNo = Array.from(colItemVals)[0];
            }
            if (!detectedCategory && colNameVals.size === 1) {
                detectedCategory = mapShCategoryFromName(Array.from(colNameVals)[0]);
            }
            if (!detectedCategory && detectedPartNo) {
                detectedCategory = 'Lain-lain';
            }

            const itemInputEl = document.getElementById('sh-item-id-input');
            const typeInputEl = document.getElementById('sh-type-input');
            if (itemInputEl) itemInputEl.value = detectedPartNo;
            if (typeInputEl) typeInputEl.value = detectedCategory || '';
            window.tempShDetectedComponentName = metaInfo.componentName || (colNameVals.size === 1 ? Array.from(colNameVals)[0] : '');

            const elStart = document.getElementById('sh-per-start');
            const elEnd = document.getElementById('sh-per-end');
            const shPeriodeList = getAvailableShPeriodeWPP();
            if (elStart && !elStart.value && shPeriodeList.length > 0) elStart.value = shPeriodeList[0];
            if (elEnd && !elEnd.value && shPeriodeList.length > 0) elEnd.value = 'Sekarang';

            const pStartVal = elStart ? elStart.value : '';
            const pEndVal = elEnd ? elEnd.value : '';
            const dupConflicts = checkSingleShOpenDuplicate(detectedPartNo);

            if (pStartVal && pEndVal) {
                if (dupConflicts.length > 0) {
                    showToast(`DITOLAK: Material [${detectedPartNo}] masih berstatus SH OPEN! Tidak dapat menginput duplikat.`, 'error');
                } else {
                    showToast(`Deteksi Part [${detectedPartNo || '-'}] (${detectedCategory || '-'}) & ${window.tempShAssyList.length} Assy. Memvalidasi...`, 'success');
                }
                validateShData();
            } else {
                safeSetHTML('sh-validation-tbody', `<tr><td colspan="9" class="text-center p-8 text-indigo-600 font-bold">Terdeteksi Part: <span class="underline">${detectedPartNo || '-'}</span> • Kategori: <span class="underline">${detectedCategory || '-'}</span> (${window.tempShAssyList.length} Assy). Silakan isi <strong>Rentang Periode DB</strong> di atas untuk memulai validasi otomatis.</td></tr>`);
                safeSetText('sh-validation-summary', `Siap Validasi: ${window.tempShAssyList.length} Assy (${detectedPartNo || 'Part tidak terdeteksi'}).`);
                if (dupConflicts.length > 0) {
                    showToast(`DITOLAK: Material [${detectedPartNo}] masih berstatus SH OPEN!`, 'error');
                } else {
                    showToast(`Part [${detectedPartNo || '-'}] (${detectedCategory || '-'}) terdeteksi! Silakan isi Rentang Periode DB.`, 'success');
                }
            }
        } else {
            safeSetHTML('sh-validation-tbody', '<tr><td colspan="9" class="text-center p-8 text-red-500 font-bold">Gagal menemukan kolom "ASSY NO" di file Where Used.</td></tr>');
            showToast("Gagal! Tidak menemukan judul kolom 'ASSY NO' di dalam file.", "error");
        }
        event.target.value = ''; 
    } catch(e) { 
        console.error('Single SH parse error:', e);
        safeSetHTML('sh-validation-tbody', '<tr><td colspan="9" class="text-center p-8 text-red-500 font-bold">Format file tidak dapat dibaca.</td></tr>');
        showToast("Format file tidak dapat dibaca.", "error"); 
    }
};

window.validateShData = async function() {
    let combinedList = [...new Set([...window.tempShAssyList])];

    if(combinedList.length === 0) {
        showToast("Daftar Assy kosong. Harap Import file Where Used terlebih dahulu.", "warning"); return;
    }

    let itemId = document.getElementById('sh-item-id-input').value.trim();
    if(itemId) {
        const dupConflicts = checkSingleShOpenDuplicate(itemId);
        if (dupConflicts.length > 0) {
            showToast(`DITOLAK: Material [${itemId}] masih berstatus SH OPEN!`, "error");
        }
    }

    let pStart = document.getElementById('sh-per-start').value;
    let pEnd = document.getElementById('sh-per-end').value;
    
    if(!pStart || !pEnd) {
        showToast("Pilih Rentang Periode terlebih dahulu.", "warning"); return;
    }

    const shPeriodeList = getAvailableShPeriodeWPP();
    let findIdx = (val) => {
        let v = String(val).trim();
        let idx = shPeriodeList.indexOf(v);
        if(idx === -1 && !v.includes('_')) idx = shPeriodeList.findIndex(k => k.startsWith(v));
        return idx;
    };

    let startIndex = findIdx(pStart);
    let validPwKeys = [];

    if (pEnd === 'Sekarang') {
        if (startIndex === -1) { showToast("Rentang Periode-WPP Tidak Valid.", "warning"); return; }
        validPwKeys = shPeriodeList.slice(startIndex);
    } else {
        let endIndex = findIdx(pEnd);
        if (startIndex === -1 || endIndex === -1 || startIndex > endIndex) { 
            showToast("Rentang Periode-WPP Tidak Valid.", "warning"); return; 
        }
        validPwKeys = shPeriodeList.slice(startIndex, endIndex + 1);
    }

    const runSeq = ++window._shValidateSeq;
    if(!window.tempShAssyUsageMap) window.tempShAssyUsageMap = {};

    let wipMap = new Map(); globalWipData.forEach(w => wipMap.set(w._uid, w));
    window.tempShValidatedData = [];

    let cleanCombinedList = combinedList.map(a => superCleanAssy(a)).filter(Boolean);
    window.tempShCleanAssyList = cleanCombinedList;

    const cleanCombinedSet = new Set(cleanCombinedList);
    const validPwKeySet = new Set(validPwKeys);
    const totalMaster = globalMasterData.length;
    const chunkSize = 1500;

    renderShInlineTableProgress('sh-validation-tbody', 9, 5, 'Memvalidasi Rentang Periode DB...', `Memindai 0 / ${totalMaster.toLocaleString('id-ID')} data Master...`);
    safeSetText('sh-validation-summary', 'Sedang memvalidasi data...');
    await new Promise(r => setTimeout(r, 0));
    if (runSeq !== window._shValidateSeq) return;

    for (let i = 0; i < totalMaster; i += chunkSize) {
        if (runSeq !== window._shValidateSeq) return;
        const end = Math.min(i + chunkSize, totalMaster);
        for (let j = i; j < end; j++) {
            const m = globalMasterData[j];
            if (m._status === 'CLOSED') continue;

            const assyClean = superCleanAssy(m.ASSY);
            if (!cleanCombinedSet.has(assyClean)) continue;

            const mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
            if (!validPwKeySet.has(mPwKey)) continue;

            const w = wipMap.get(m._uid);
            const qtyDisplay = parseFloat(m['QTY'] || 0);
            const totalCct = w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0);
            const usage = window.tempShAssyUsageMap[assyClean] || 1;
            const needMat = qtyDisplay * usage;

            window.tempShValidatedData.push({
                uid: m._uid, periode: m.PERIODE, assy: m.ASSY, wp: m.WP, status: m._status,
                dbQty: qtyDisplay, totalCct: totalCct,
                usage: usage, needMaterial: needMat
            });
        }

        const pct = totalMaster > 0 ? Math.round((end / totalMaster) * 100) : 100;
        renderShInlineTableProgress(
            'sh-validation-tbody',
            9,
            pct,
            'Memvalidasi Rentang Periode DB...',
            `Memindai ${end.toLocaleString('id-ID')} / ${totalMaster.toLocaleString('id-ID')} data • Ditemukan ${window.tempShValidatedData.length} Assy`
        );
        await new Promise(r => setTimeout(r, 0));
    }

    if (runSeq !== window._shValidateSeq) return;

    renderShValidationTable();
    if(window.tempShValidatedData.length > 0) {
        let activeCount = window.tempShValidatedData.filter(x => x.status !== 'CLOSED').length;
        showToast(`Validasi selesai. ${activeCount} aktif dari ${cleanCombinedList.length} diminta.`, 'success');
    } else {
        showToast(`0 Assy aktif saat ini. Data (${cleanCombinedList.length} Assy) akan masuk mode Standby/Watchlist.`, 'warning');
    }
};

window.renderShValidationTable = function() {
    let html = '';
    if(window.tempShValidatedData.length === 0) {
        html = '<tr><td colspan="9" class="text-center p-8 text-red-400 font-medium">Data kosong. Pastikan Assy yang dimasukkan ada di database.</td></tr>';
    } else {
        window.tempShValidatedData.sort((a,b) => {
            let perA = String(a.periode || '');
            let perB = String(b.periode || '');
            if(perA !== perB) return perA.localeCompare(perB);
            return String(a.wp || '').localeCompare(String(b.wp || ''));
        });

        window.tempShValidatedData.forEach((d, idx) => {
            let isClosed = d.status === 'CLOSED';
            let badge = d.status === 'CND 3' ? '<span class="bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">CND 3</span>' : 
                        d.status === 'CND 2' ? '<span class="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">CND 2</span>' :
                        isClosed ? '<span class="bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded font-bold">CLOSED</span>' :
                        '<span class="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold">CND 1</span>';
            
            let bgRow = isClosed ? 'bg-gray-100 opacity-60' : 'hover:bg-amber-50';
            let actionBtn = isClosed ? `<span class="text-[8px] text-gray-400 font-bold">Abaikan</span>` : `<button onclick="removeShTempRow('${d.uid}')" class="text-gray-400 hover:text-red-600 bg-white shadow-sm border border-gray-200 px-2 py-1 rounded transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`;

            html += `
            <tr class="border-b border-gray-100 transition ${bgRow}">
                <td class="p-2 text-center">${actionBtn}</td>
                <td class="p-2 font-bold text-gray-800 text-center">${d.periode}</td>
                <td class="p-2 font-bold text-gray-800">${d.assy}</td>
                <td class="p-2 text-center text-gray-500 font-mono">${d.wp}</td>
                <td class="p-2 text-center text-xs">${badge}</td>
                <td class="p-2 text-center text-indigo-600 font-bold">${d.dbQty}</td>
                <td class="p-2 text-center text-pink-600 font-bold">${d.usage}</td>
                <td class="p-2 text-right text-pink-700 font-black">${d.needMaterial.toLocaleString()}</td>
                <td class="p-2 text-left text-red-600 font-bold">${d.totalCct.toLocaleString()}</td>
            </tr>`;
        });
    }
    safeSetHTML('sh-validation-tbody', html);
    
    let activeCount = window.tempShValidatedData.filter(x => x.status !== 'CLOSED').length;
    safeSetText('sh-validation-summary', `Total Validasi Aktif: ${activeCount} Assy Terdampak.`);
    lucide.createIcons();
}

window.removeShTempRow = function(uid) {
    window.tempShValidatedData = window.tempShValidatedData.filter(x => x.uid !== uid);
    renderShValidationTable();
}

window.saveShAsShortage = function() { window.confirmSaveSh(); };

window.confirmSaveSh = async function() {
    let activeData = window.tempShValidatedData.filter(x => x.status !== 'CLOSED');
    if(!window.tempShCleanAssyList || window.tempShCleanAssyList.length === 0) { 
        showToast("Tidak ada data Assy yang dimasukkan.", "warning"); return; 
    }
    let pType = document.getElementById('sh-type-input').value;
    if(!pType) { showToast("Kategori Part WAJIB dipilih!", "error"); return; }
    let itemId = document.getElementById('sh-item-id-input').value.trim();
    if(!itemId) { showToast("Nama Part / Item ID wajib diisi sebagai identitas.", "error"); return; }
    const openConflicts = checkSingleShOpenDuplicate(itemId);
    if (openConflicts.length > 0) {
        showToast(`DITOLAK: Material [${itemId}] masih berstatus SH OPEN! Tidak dapat menginput duplikat.`, "error");
        return;
    }
    let pStart = document.getElementById('sh-per-start').value;
    let pEnd = document.getElementById('sh-per-end').value;
    let estDate = '';
    let remarks = '';

    let uids = activeData.map(x => x.uid);
    let grandCct = activeData.reduce((sum, curr) => sum + curr.totalCct, 0);
    let grandNeed = activeData.reduce((sum, curr) => sum + curr.needMaterial, 0);

    let newSh = {
        partName: itemId, 
        type: pType, 
        itemId: itemId, 
        startPeriod: pStart, 
        endPeriod: pEnd,
        targetUids: uids, 
        affectedAssys: window.tempShCleanAssyList || [], 
        assyUsageMap: window.tempShAssyUsageMap || {},
        totalNeedMaterial: grandNeed,
        totalCct: grandCct,
        tanggalSH: getTodayDateStr().split('-').reverse().join('-'),
        estimasiKedatangan: estDate || null,
        remarks: remarks || null,
        id: Date.now(), 
        tanggalKedatangan: null,
        inputter: activeUserPin ? AUTH_PROFILES[activeUserPin] : 'Sistem'
    };

    globalShMaterials.push(newSh);
    try {
        setLoaderState('Mengunci Shortage...', 'Menyimpan relasi UID Assy', 0, '');
        document.getElementById('loading-overlay').classList.remove('hidden');
        
        await persistShMaterialsSafely((pct) => setLoaderState('Mengunci Shortage...', 'Upload data Shortage ke Cloud', pct, 'Menyimpan...'), 'Data SH diperbarui');
        if (typeof upsertWhereUsedEntries === 'function') {
            upsertWhereUsedEntries([{
                part: itemId,
                category: pType,
                componentName: window.tempShDetectedComponentName || '',
                usageMap: window.tempShAssyUsageMap || {},
                assys: window.tempShCleanAssyList || []
            }], { changeLabel: 'Auto-simpan Where-Used dari Single SH' });
        }
        setLoaderState('Memperbarui UI...', 'Merender Tabel & Dashboard', 99, '');
        await new Promise(r => setTimeout(r, 100));

        renderShMaterials();
        
        if(!document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard();
        if(!document.getElementById('view-report').classList.contains('hidden')) renderReportWIP();
        if(!document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding();

        closeShInputModal();
        document.getElementById('loading-overlay').classList.add('hidden');
        showToast("Shortage Berhasil Ditetapkan ke Dashboard!", "success");
    } catch(e) { 
        console.error(e);
        document.getElementById('loading-overlay').classList.add('hidden'); 
        showToast("Gagal menyimpan data Shortage.", "error");
    }
};

window.openEditShModal = function(id) {
    let sh = globalShMaterials.find(x => String(x.id) === String(id));
    if(!sh) return;
    document.getElementById('sh-edit-id').value = sh.id;
    document.getElementById('sh-edit-est').value = sh.estimasiKedatangan || '';
    if (document.getElementById('sh-edit-konfirm')) {
        document.getElementById('sh-edit-konfirm').value = sh.konfirmasiMcl || '';
    }
    document.getElementById('sh-edit-remarks').value = '';
    document.getElementById('sh-edit-modal').classList.remove('hidden');
};

window.closeEditShModal = function() { document.getElementById('sh-edit-modal').classList.add('hidden'); };

window.saveEditSh = function() {
    let rawId = document.getElementById('sh-edit-id').value;
    let shIndex = globalShMaterials.findIndex(x => String(x.id) === String(rawId));
    if(shIndex === -1) return;
    let id = globalShMaterials[shIndex].id;

    let estVal = document.getElementById('sh-edit-est').value || null;
    let konfirmEl = document.getElementById('sh-edit-konfirm');
    let konfirmVal = konfirmEl ? (konfirmEl.value || null) : null;
    let newRemark = document.getElementById('sh-edit-remarks').value.trim();

    // 1. Tutup modal langsung agar layar tetap bebas dipakai untuk apapun
    closeEditShModal();

    // 2. Perbarui data di state lokal dulu (Optimistic UI) agar langsung tampil tanpa loading
    globalShMaterials[shIndex].estimasiKedatangan = estVal;
    if (konfirmEl) {
        globalShMaterials[shIndex].konfirmasiMcl = konfirmVal;
    }
    
    if (newRemark) {
        if (!globalShMaterials[shIndex].remarksLog) globalShMaterials[shIndex].remarksLog = [];
        let now = new Date();
        let timeStr = now.toLocaleDateString('id-ID', {day:'numeric', month:'short'}) + ' ' + now.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
        let senderName = activeUserPin ? AUTH_PROFILES[activeUserPin] : 'Sistem';
        globalShMaterials[shIndex].remarksLog.push({ sender: senderName, senderPin: activeUserPin || null, message: newRemark, time: timeStr });
    }

    const refreshShViews = () => {
        if (typeof window.updateMclChatResponseBadge === 'function') window.updateMclChatResponseBadge();
        renderShMaterials();
        if(!document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard();
        if(!document.getElementById('view-report').classList.contains('hidden')) renderReportWIP();
        if(!document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding();
        if(!document.getElementById('sh-detail-modal').classList.contains('hidden')) {
            openShDetailModal(id);
        }
    };

    refreshShViews();
    showToast("Mengirim Remark ke server di latar belakang...", "warning");

    // 3. Kirim ke Firebase di latar belakang (non-blocking, tanpa loading screen)
    persistShMaterialsSafely(null, 'Remark SH diperbarui')
        .then(() => {
            refreshShViews();
            showToast("Remark SH tersinkron ke server!", "success");
        })
        .catch((e) => {
            console.error("Background sync SH gagal:", e);
            showToast("Gagal sinkron ke server. Cek koneksi atau refresh halaman.", "error");
        });
};

window.renderShImpactDetails = function(id, options = {}) {
    let sh = globalShMaterials.find(x => String(x.id) === String(id));
    let container = document.getElementById('sh-impact-container') || document.getElementById('sh-impact-table-wrap');
    if(!sh || !container) return;

    const buildTableHtml = () => {
        let assyList = [];
        if (sh.targetUids && sh.targetUids.length > 0) {
            sh.targetUids.forEach(uid => {
                let m = globalMasterData.find(x => x._uid === uid);
                if(m) assyList.push(m);
            });
        }
        assyList.sort((a,b) => parseIndoDate(a.STWC) - parseIndoDate(b.STWC));

        if (assyList.length === 0) {
            return `
            <div id="sh-impact-table-wrap" class="border border-gray-200 rounded-xl p-6 bg-gray-50 text-center flex flex-col items-center justify-center gap-2">
                <i data-lucide="box-select" class="w-6 h-6 text-gray-400"></i>
                <h4 class="text-xs font-black text-gray-700">0 Assy Aktif Terdampak</h4>
                <p class="text-[10px] text-gray-500 italic px-4">Tidak ada lagi Assy aktif yang terdampak shortage ini.</p>
            </div>`;
        }

        const prevUidSet = options && options.prevUidSet ? options.prevUidSet : null;
        let html = `
        <div id="sh-impact-table-wrap" class="max-h-60 overflow-y-auto border border-gray-200 rounded-lg shadow-sm w-full ${options && options.instant ? '' : 'animate-[fadeIn_0.3s_ease-out]'}">
            <table class="w-full text-[10px] text-left whitespace-nowrap">
                <thead class="bg-gray-100 sticky top-0 shadow-sm z-10">
                    <tr>
                        <th class="p-2 border-b border-gray-200">Periode</th>
                        <th class="p-2 border-b border-gray-200">Assy No</th>
                        <th class="p-2 border-b border-gray-200">WP</th>
                        <th class="p-2 border-b border-gray-200 text-center">STWC</th>
                        <th class="p-2 border-b border-gray-200 text-center">USAGE</th>
                        <th class="p-2 border-b border-gray-200 text-right">QTY DB</th>
                        <th class="p-2 border-b border-gray-200 text-right">NEED MATERIAL</th>
                    </tr>
                </thead>
                <tbody id="sh-impact-tbody" class="divide-y divide-gray-100">`;

        assyList.forEach(m => {
            let cleanA = superCleanAssy(m.ASSY);
            let usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
            let qtyDisplay = parseFloat(m.QTY || 0);
            let needMat = qtyDisplay * usage;
            const uidStr = String(m._uid);
            const fadeInCls = (prevUidSet && prevUidSet.size > 0 && !prevUidSet.has(uidStr)) ? ' ewip-row-fade-in' : '';
            html += `
                    <tr data-uid="${escapeHtmlAttr(uidStr)}" class="hover:bg-indigo-50 transition-colors${fadeInCls}">
                        <td class="p-2 font-bold text-gray-700">${m.PERIODE||'-'}</td>
                        <td class="p-2 font-black text-gray-900">${m.ASSY||'-'}</td>
                        <td class="p-2 font-mono text-gray-500">${m.WP||'-'}</td>
                        <td class="p-2 text-center font-bold text-gray-700">${m.STWC||'-'}</td>
                        <td class="p-2 text-center font-bold text-pink-600">${usage}</td>
                        <td class="p-2 text-right font-bold text-indigo-600">${qtyDisplay}</td>
                        <td class="p-2 text-right font-black text-pink-700">${needMat.toLocaleString()}</td>
                    </tr>`;
        });
        html += `</tbody></table></div>`;
        return html;
    };

    if (options && options.instant) {
        container.outerHTML = buildTableHtml();
        if (window.lucide) window.lucide.createIcons();
        return;
    }

    container.innerHTML = `<div class="text-center p-6 text-xs font-bold text-indigo-500 flex flex-col items-center justify-center gap-3"><i data-lucide="loader-2" class="w-6 h-6 animate-spin"></i> Memuat data...</div>`;
    lucide.createIcons();

    setTimeout(() => {
        const liveContainer = document.getElementById('sh-impact-container') || document.getElementById('sh-impact-table-wrap');
        if (!liveContainer) return;
        liveContainer.outerHTML = buildTableHtml();
        if (window.lucide) window.lucide.createIcons();
    }, 50);
};

window.openShDetailModal = function(id, options = {}) {
    let sh = globalShMaterials.find(x => String(x.id) === String(id));
    if(!sh) return;

    window.activeShDetailModalId = id;

    let savedDraft = '';
    if (options && options.preserveInput) {
        const existingInp = document.getElementById('sh-reply-input');
        if (existingInp) savedDraft = existingInp.value || '';
    }
    
    let isArrived = sh.tanggalKedatangan !== null && sh.tanggalKedatangan !== undefined && String(sh.tanggalKedatangan).trim() !== '';
    let statusBadge = isArrived ? `<span class="bg-emerald-100 text-emerald-700 px-2 py-1 rounded font-black border border-emerald-200">ARRIVED (${sh.tanggalKedatangan})</span>` : `<span class="bg-red-100 text-red-600 px-2 py-1 rounded font-black border border-red-200 animate-pulse">OPEN</span>`;
    let estStr = sh.estimasiKedatangan ? sh.estimasiKedatangan.split('-').reverse().join('-') : '<span class="text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded border border-red-200 animate-pulse uppercase tracking-wider">Belum Konfirmasi MCL</span>';
    const isSpectator = !activeUserPin;
    const isMclUser = activeUserPin === '050205';
    const canFullShManage = Boolean(activeUserPin && SH_ACTION_PINS.includes(activeUserPin));
    const canEditShMeta = Boolean(activeUserPin && (isMclUser || canFullShManage));
    const canManageShImpact = Boolean(activeUserPin && (isMclUser || canFullShManage));
    let editBtn = canEditShMeta
        ? `<button onclick="requireAccess(['050205', '110603', '111111'], () => openEditShModal(${sh.id}))" class="text-amber-500 hover:text-amber-700 hover:bg-amber-100 p-1 rounded transition"><i data-lucide="edit" class="w-3.5 h-3.5"></i></button>`
        : '';
    
    let impactDetailsHtml = '';
    let assyCount = sh.targetUids ? sh.targetUids.length : 0;
    let requestedCount = sh.affectedAssys ? sh.affectedAssys.length : assyCount;
    
    if (assyCount > 0) {
        impactDetailsHtml = `
        <div id="sh-impact-container" class="border border-indigo-100 rounded-xl p-6 bg-indigo-50/30 text-center flex flex-col items-center justify-center gap-3">
            <div class="bg-indigo-100 p-2.5 rounded-full border border-indigo-200"><i data-lucide="database" class="w-6 h-6 text-indigo-600"></i></div>
            <div>
                <h4 class="text-sm font-black text-gray-800">Terdapat <span class="text-indigo-600">${assyCount} Assy Aktif</span> Terdampak</h4>
                <p class="text-[10px] text-gray-500 font-medium mt-1">Dari total <strong>${requestedCount}</strong> list Assy yang diawasi (Watchlist).</p>
            </div>
            <button onclick="renderShImpactDetails(${sh.id})" class="mt-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg font-bold text-xs transition flex items-center gap-2 shadow-md transform hover:-translate-y-0.5">
                <i data-lucide="eye" class="w-4 h-4"></i> Tampilkan Daftar Assy
            </button>
        </div>`;
    } else {
        impactDetailsHtml = `
        <div id="sh-impact-container" class="border border-gray-200 rounded-xl p-6 bg-gray-50 text-center flex flex-col items-center justify-center gap-2">
            <i data-lucide="box-select" class="w-6 h-6 text-gray-400"></i>
            <h4 class="text-xs font-black text-gray-700">0 Assy Aktif Terdampak</h4>
            <p class="text-[10px] text-gray-500 italic px-4">Sistem mengawasi <strong>${requestedCount}</strong> Assy. Jika part tersebut dirilis di periode selanjutnya, statusnya akan otomatis menjadi SH.</p>
        </div>`;
    }
    
    const canUndoClosed = activeUserPin === '111111' || activeUserPin === '110603' || (activeUserPin && SH_ACTION_PINS.includes(activeUserPin));
    let btnAction = '';
    if (!isArrived) {
        btnAction = canFullShManage ? `<button onclick="confirmArrival(${sh.id})" class="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-lg shadow-md font-bold text-xs flex items-center gap-2 transition-all transform hover:-translate-y-0.5"><i data-lucide="check-square" class="w-4 h-4"></i> Konfirmasi Kedatangan</button>` : '';
    } else if (canUndoClosed) {
        btnAction = `<button onclick="undoClosedSh(${sh.id})" class="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-lg shadow-md font-bold text-xs flex items-center gap-2 transition-all transform hover:-translate-y-0.5" title="Kembalikan status SH dari Closed menjadi OPEN"><i data-lucide="rotate-ccw" class="w-4 h-4"></i> Undo Closed SH</button>`;
    }

    let chatHistoryHtml = '';
    let logs = sh.remarksLog || [];
    if (logs.length === 0 && sh.remarks) {
        logs = [{ sender: 'Catatan Lama', message: sh.remarks, time: sh.tanggalSH }];
    }

    if (logs.length === 0) {
        chatHistoryHtml = '<div class="text-center text-xs text-gray-400 italic py-4">Belum ada diskusi terkait material ini.</div>';
    } else {
        logs.forEach(log => {
            let isMe = activeUserPin && AUTH_PROFILES[activeUserPin] === log.sender;
            let alignClass = isMe ? 'items-end' : 'items-start';
            let bgClass = isMe ? 'bg-sky-100 border-sky-200' : 'bg-white border-gray-200';
            let nameColor = isMe ? 'text-sky-700' : 'text-gray-700';

            chatHistoryHtml += `
            <div class="flex flex-col ${alignClass} mb-3 w-full">
                <span class="text-[9px] font-black ${nameColor} mb-0.5 px-1">${log.sender} <span class="font-normal text-gray-400 ml-1">${log.time || ''}</span></span>
                <div class="${bgClass} border px-3 py-2 rounded-xl text-xs text-gray-800 max-w-[85%] whitespace-pre-wrap shadow-sm">${log.message}</div>
            </div>`;
        });
    }

    let chatInputHtml = '';
    if (!isSpectator) {
        const safeShId = escapeShChatHtml(sh.id);
        chatInputHtml = `
            <input type="text" id="sh-reply-input" placeholder="Ketik pesan balasan/catatan..." class="flex-1 text-xs border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-sky-500 shadow-inner" onkeydown="if(event.key === 'Enter') sendShReply('${safeShId}')">
            <button onclick="sendShReply('${safeShId}')" class="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm"><i data-lucide="send" class="w-3 h-3"></i> Kirim</button>
        `;
    } else {
        chatInputHtml = `
            <div class="w-full text-center text-[10px] text-gray-400 font-semibold py-1.5">Mode Spectator (Read-Only) — Login untuk membalas interaksi.</div>
        `;
    }

    let html = `
        <div class="flex justify-between items-start mb-6">
            <div>
                <h2 class="text-2xl font-black text-gray-800">${sh.partName}</h2>
                <p class="text-sm font-bold text-gray-500 mt-1">ID: ${sh.itemId} <span class="mx-2">|</span> Kategori: <span class="text-amber-600">${sh.type}</span></p>
            </div>
            ${statusBadge}
        </div>
        
        <div class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            <div class="bg-gray-50 p-4 rounded-xl border border-gray-200">
                <span class="text-[10px] uppercase font-bold text-gray-400 block mb-1">Rentang Periode DB</span>
                <strong class="text-sm text-gray-800">${sh.startPeriod} - ${sh.endPeriod}</strong>
            </div>
            <div class="bg-gray-50 p-4 rounded-xl border border-gray-200">
                <span class="text-[10px] uppercase font-bold text-gray-400 block mb-1">Tanggal Ditetapkan</span>
                <strong class="text-sm text-gray-800">${sh.tanggalSH}</strong>
            </div>
            <div class="bg-blue-50 p-4 rounded-xl border border-blue-200">
                <span class="text-[10px] uppercase font-bold text-blue-600 block mb-1">PIC (Inputter)</span>
                <strong class="text-sm text-blue-900 flex items-center gap-1.5"><i data-lucide="user-check" class="w-4 h-4"></i> ${sh.inputter || 'Sistem'}</strong>
            </div>
            <div class="bg-amber-50 p-4 rounded-xl border border-amber-200 relative group md:col-span-2">
                <div class="flex justify-between items-start">
                    <span class="text-[10px] uppercase font-bold text-amber-600 block mb-1">Estimasi Kedatangan</span>
                    ${editBtn}
                </div>
                <strong class="text-sm text-amber-900">${estStr}</strong>
            </div>
            <div class="bg-purple-50 p-4 rounded-xl border border-purple-200">
                <span class="text-[10px] uppercase font-bold text-purple-600 block mb-1">Total CCT Tertahan</span>
                <strong class="text-sm text-purple-900">${(sh.totalCct||0).toLocaleString()}</strong>
            </div>
            <div class="bg-pink-50 p-4 rounded-xl border border-pink-200">
                <span class="text-[10px] uppercase font-bold text-pink-600 block mb-1">Total Need Material</span>
                <strong class="text-sm text-pink-900">${(sh.totalNeedMaterial||0).toLocaleString()}</strong>
            </div>
        </div>
        
        <div class="mb-6">
            <span class="text-[10px] uppercase font-bold text-sky-600 flex items-center gap-1 mb-2"><i data-lucide="messages-square" class="w-3.5 h-3.5"></i> Log Interaksi (Feedback Produksi & MCL)</span>
            <div class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm flex flex-col">
                <div class="p-4 max-h-56 overflow-y-auto bg-gray-50/50 flex flex-col" id="sh-detail-chat-box">
                    ${chatHistoryHtml}
                </div>
                <div class="p-2 border-t border-gray-200 bg-white flex gap-2 w-full">
                    ${chatInputHtml}
                </div>
            </div>
        </div>
        
        <div class="mb-6">
            <div class="flex justify-between items-center mb-2">
                <span class="text-[10px] uppercase font-bold text-gray-400">Detail Assy Terdampak Shortage</span>
                <div class="flex gap-2">
                    <button onclick="exportShImpactDetails(${sh.id})" class="text-[9px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-1 rounded shadow-sm font-bold transition flex items-center gap-1" title="Export Excel Assy Terdampak"><i data-lucide="download" class="w-3 h-3"></i> Export Excel</button>
                    ${(isArrived || !canManageShImpact) ? '' : `<button onclick="requireAccess(['110603', '050205', '111111'], () => refreshShImpact(${sh.id}))" class="text-[9px] bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-1 rounded shadow-sm font-bold transition flex items-center gap-1" title="Sinkronkan ulang data WIP terdampak dengan File Where Used asal"><i data-lucide="refresh-cw" class="w-3 h-3"></i> Refresh Data</button>`}
                    ${(isArrived || !canManageShImpact) ? '' : `<button onclick="requireAccess(['110603', '050205', '111111'], () => openAddAssyShModal(${sh.id}))" class="text-[9px] bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2 py-1 rounded shadow-sm font-bold transition flex items-center gap-1"><i data-lucide="plus" class="w-3 h-3"></i> Edit List</button>`}
                </div>
            </div>
            <div>${impactDetailsHtml}</div>
        </div>
        
        <div class="flex justify-between items-center pt-5 mt-2 border-t border-gray-200 w-full">
            <div>
                ${canFullShManage ? `<button onclick="triggerDeleteSh(${sh.id})" class="text-gray-400 hover:text-red-600 bg-transparent hover:bg-red-50 px-3 py-2 rounded-lg font-bold text-[10px] transition-colors flex items-center gap-1.5 border border-transparent hover:border-red-200" title="Hapus seluruh data riwayat shortage ini"><i data-lucide="trash-2" class="w-4 h-4"></i> Hapus SH</button>` : ''}
            </div>
            <div class="flex items-center gap-3">
                <button onclick="closeShDetailModal()" class="text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-5 py-2.5 rounded-lg font-bold text-xs transition shadow-sm border border-gray-200">Tutup</button>
                ${btnAction}
            </div>
        </div>
    `;
    document.getElementById('sh-detail-content').innerHTML = html;
    if (savedDraft) {
        const restoredInp = document.getElementById('sh-reply-input');
        if (restoredInp) restoredInp.value = savedDraft;
    }
    if (options && options.autoExpandImpact && assyCount > 0) {
        window.renderShImpactDetails(sh.id, { instant: true, prevUidSet: options.prevUidSet || null });
    }
    lucide.createIcons();
    document.getElementById('sh-detail-modal').classList.remove('hidden');
    setTimeout(() => { let cb = document.getElementById('sh-detail-chat-box'); if(cb) cb.scrollTop = cb.scrollHeight; }, 50);
}

window.refreshOpenShDetailModalRealtime = function() {
    const modal = document.getElementById('sh-detail-modal');
    const id = window.activeShDetailModalId;
    if (!modal || modal.classList.contains('hidden') || id === null || id === undefined) return;

    const currentSeq = ++shDetailRefreshSeq;
    const sh = globalShMaterials.find(x => x.id === id);
    if (!sh) {
        window.closeShDetailModal();
        return;
    }

    const impactTbody = document.getElementById('sh-impact-tbody');
    if (impactTbody) {
        const nextUidSet = new Set();
        if (Array.isArray(sh.targetUids)) {
            sh.targetUids.forEach(uid => {
                if (globalMasterData.some(m => m._uid === uid)) nextUidSet.add(String(uid));
            });
        }
        const prevUidSet = new Set();
        const removedRows = [];
        impactTbody.querySelectorAll('tr[data-uid]').forEach(tr => {
            const uid = tr.getAttribute('data-uid');
            if (uid !== null) {
                prevUidSet.add(uid);
                if (!nextUidSet.has(uid)) removedRows.push(tr);
            }
        });

        const commitRefresh = () => {
            if (currentSeq !== shDetailRefreshSeq) return;
            if (!modal || modal.classList.contains('hidden') || window.activeShDetailModalId !== id) return;
            window.openShDetailModal(id, { preserveInput: true, autoExpandImpact: true, prevUidSet });
        };

        if (removedRows.length > 0 && !prefersReducedMotion()) {
            removedRows.forEach(tr => tr.classList.add('ewip-row-fading-out'));
            setTimeout(commitRefresh, 380);
            return;
        }
        commitRefresh();
        return;
    }

    window.openShDetailModal(id, { preserveInput: true });
};

window.closeShDetailModal = function() {
    window.activeShDetailModalId = null;
    shDetailRefreshSeq++;
    document.getElementById('sh-detail-modal').classList.add('hidden');
}

window.openAddAssyShModal = function(id) {
    let sh = globalShMaterials.find(x => x.id === id);
    if(!sh) return;
    
    let overlay = document.createElement('div');
    overlay.id = 'sh-add-assy-popup';
    overlay.className = 'fixed inset-0 bg-gray-900/60 z-[10006] flex items-center justify-center p-4 backdrop-blur-sm transition-opacity';
    overlay.innerHTML = `
        <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col scale-100 transition-transform border border-gray-200">
            <div class="px-5 py-4 border-b border-indigo-200 flex justify-between items-center bg-indigo-50 shrink-0">
                <div>
                    <h3 class="font-black text-indigo-900 tracking-tight flex items-center gap-2"><i data-lucide="list-plus" class="w-5 h-5 text-indigo-600"></i> Tambah Assy Terdampak</h3>
                    <p class="text-[10px] text-indigo-600 mt-1 font-bold">Material: <span class="text-indigo-800">${sh.partName}</span></p>
                </div>
                <button onclick="document.getElementById('sh-add-assy-popup').remove()" class="text-indigo-400 hover:text-red-500 bg-white shadow-sm border border-indigo-100 p-1.5 rounded transition"><i data-lucide="x" class="w-4 h-4"></i></button>
            </div>
            <div class="p-5 bg-white flex flex-col gap-4">
                <div class="bg-amber-50 border border-amber-200 p-3 rounded-lg flex gap-3 items-start">
                    <i data-lucide="info" class="w-4 h-4 text-amber-500 shrink-0 mt-0.5"></i>
                    <p class="text-[10px] text-amber-800 font-medium leading-relaxed">Assy yang berstatus CLOSED atau belum ada di database akan otomatis masuk ke mode <strong>Watchlist (Standby)</strong> dan akan aktif di periode selanjutnya.</p>
                </div>
                
                <div>
                    <label class="block text-[10px] font-bold text-gray-600 mb-1.5">1. Tambah Manual (Pisahkan spasi/enter)</label>
                    <textarea id="sh-add-assy-manual" class="w-full text-xs h-24 p-3 border border-gray-300 rounded-lg focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none shadow-inner" placeholder="Paste list Assy di sini..."></textarea>
                </div>
                
                <div class="border border-gray-200 rounded-lg p-3 bg-gray-50 flex items-center justify-between">
                    <div>
                        <label class="block text-[10px] font-bold text-gray-700 mb-0.5">2. Tambah via Excel/CSV</label>
                        <span class="text-[9px] text-gray-500">Otomatis mencari kolom "ASSY NO"</span>
                    </div>
                    <input type="file" id="sh-add-assy-excel" accept=".xlsx, .xls, .csv" class="text-[10px] text-gray-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-[10px] file:font-bold file:bg-indigo-100 file:text-indigo-700 hover:file:bg-indigo-200 transition cursor-pointer w-48">
                </div>
            </div>
            <div class="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                <button onclick="document.getElementById('sh-add-assy-popup').remove()" class="px-4 py-2 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-200 transition">Batal</button>
                <button onclick="executeAddAssyToSh(${sh.id})" id="btn-execute-add-assy" class="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg shadow-md text-xs font-bold flex items-center gap-2 transition"><i data-lucide="check-circle" class="w-4 h-4"></i> Simpan List Tambahan</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
    lucide.createIcons();

    document.getElementById('sh-add-assy-excel').addEventListener('change', async function(e) {
        let file = e.target.files[0];
        if(!file) return;
        try {
            let fileObj = await readExcelFile(file);
            let workbook = XLSX.read(fileObj.data, {type: 'array'});
            let jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {header: 1, defval: ""});
            
            let assyIndex = -1;
            for(let r=0; r<Math.min(20, jsonData.length); r++) {
                if(!jsonData[r]) continue;
                for(let c=0; c<jsonData[r].length; c++) {
                    let cellVal = String(jsonData[r][c] || '').toUpperCase().replace(/\s+/g, '');
                    if(cellVal.includes('ASSYNO') || cellVal === 'ASSY' || cellVal === 'PARTNO') { assyIndex = c; break; }
                }
                if(assyIndex !== -1) break;
            }
            if(assyIndex !== -1) {
                let extracted = [];
                for(let i=0; i<jsonData.length; i++) {
                    let val = jsonData[i] ? jsonData[i][assyIndex] : null;
                    if(val && String(val).trim() !== '' && !String(val).toUpperCase().includes('ASSY')) extracted.push(String(val).trim());
                }
                let ta = document.getElementById('sh-add-assy-manual');
                ta.value = ta.value + (ta.value ? '\n' : '') + extracted.join('\n');
                showToast(`Berhasil ekstrak ${extracted.length} Assy dari Excel.`, 'success');
            } else {
                showToast("Kolom 'ASSY NO' tidak ditemukan di Excel.", "error");
            }
        } catch(err) { showToast("Gagal membaca Excel.", "error"); }
        e.target.value = '';
    });
};

window.executeAddAssyToSh = async function(id) {
    let shIndex = globalShMaterials.findIndex(x => x.id === id);
    if (shIndex === -1) return;

    let manualInput = document.getElementById('sh-add-assy-manual').value;
    let manualList = manualInput.split(/[\n, ]+/).map(s => s.trim().toUpperCase()).filter(s => s);
    
    if (manualList.length === 0) {
        showToast("Daftar Assy kosong!", "warning"); return;
    }

    let btn = document.getElementById('btn-execute-add-assy');
    btn.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Memproses...';
    btn.disabled = true;
    lucide.createIcons();

    let cleanNewAssys = manualList.map(a => superCleanAssy(a));
    let currentAffected = globalShMaterials[shIndex].affectedAssys || [];
    let mergedAffected = Array.from(new Set([...currentAffected, ...cleanNewAssys]));
    
    globalShMaterials[shIndex].affectedAssys = mergedAffected;

    try {
        await recalculateValidation(true); 
        await persistShMaterialsSafely(null, 'Watchlist Assy SH diperbarui');
        document.getElementById('sh-add-assy-popup').remove();
        showToast(`${cleanNewAssys.length} Assy ditambahkan ke Watchlist SH!`, 'success');
        openShDetailModal(id);
    } catch(e) {
        showToast('Gagal memproses penambahan Assy', 'error');
        btn.innerHTML = '<i data-lucide="check-circle" class="w-4 h-4"></i> Simpan List Tambahan';
        btn.disabled = false;
        lucide.createIcons();
    }
};

window.promptCaptchaDelete = function(type, id) {
    if(type === 'SH') window.executeDeleteSh(id);
    else if(type === 'ROCKET') window.executeDeleteRocket(id);
};
window.closeCaptchaModal = function() { document.getElementById('captcha-delete-modal').classList.add('hidden'); };
window.verifyCaptcha = function() {};

window.triggerDeleteSh = function(id) {
    requireAccess(['110603', '111111'], () => { 
        closeShDetailModal();
        window.executeDeleteSh(id); 
    });
};

window.executeDeleteSh = async function(id) {
    if(!confirm("Yakin ingin menghapus / membatalkan data Shortage ini?")) return;

    let originalCount = globalShMaterials.length;
    globalShMaterials = globalShMaterials.filter(sh => String(sh.id) !== String(id) && sh.id !== Number(id));
    
    if(globalShMaterials.length === originalCount) {
        showToast("Data sudah tidak ada di memori.", "warning"); return;
    }
    deletedShIdsSession.add(String(id));

    try {
        setLoaderState('Menghapus...', 'Update Database Cloud', 50, 'Anti Quota-Exceeded');
        document.getElementById('loading-overlay').classList.remove('hidden');
        
        await persistShMaterialsSafely(null, 'Data SH dihapus');
        
        renderShMaterials();
        if(!document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard();
        if(!document.getElementById('view-report').classList.contains('hidden')) renderReportWIP();
        if(!document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding();

        document.getElementById('loading-overlay').classList.add('hidden');
        showToast("Riwayat Shortage berhasil dihapus.", "success");
    } catch(e) {
        console.error(e);
        document.getElementById('loading-overlay').classList.add('hidden');
        showToast("Gagal menghapus data ke Cloud.", "error");
    }
};

window.updateKonfirmasiMCL = async function(id, val) {
    let item = globalShMaterials.find(x => String(x.id) === String(id));
    if (item) {
        item.konfirmasiMcl = val;
        await persistShMaterialsSafely(null, 'Konfirmasi MCL SH diperbarui');
        showToast("Konfirmasi MCL diperbarui", "success");
    }
};

window.sendShReply = async function(id) {
    let inputEl = document.getElementById('sh-reply-input');
    if (!inputEl || inputEl.disabled) return;
    let msg = inputEl.value.trim();
    if (!msg) return;

    if (!activeUserPin) {
        showToast("Silakan klik Gembok Kunci/Login terlebih dahulu untuk membalas.", "warning");
        return;
    }

    let senderName = AUTH_PROFILES[activeUserPin] || 'Unknown';
    let item = globalShMaterials.find(x => String(x.id) === String(id));
    
    if (item) {
        if (!item.remarksLog) item.remarksLog = [];
        if (item.remarksLog.length === 0 && item.remarks) {
            item.remarksLog.push({ sender: 'PPC/MCL (Lama)', message: item.remarks, time: item.tanggalSH });
            item.remarks = ''; 
        }
        
        let now = new Date();
        let timeStr = now.toLocaleDateString('id-ID', {day:'numeric', month:'short'}) + ' ' + now.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
        
        let newLog = { sender: senderName, senderPin: activeUserPin || null, message: msg, time: timeStr };
        item.remarksLog.push(newLog);

        // Optimistic update badge & tabel/modal agar badge langsung hilang saat MCL membalas
        if (typeof window.updateMclChatResponseBadge === 'function') window.updateMclChatResponseBadge();
        renderShMaterials();
        
        let chatBox = document.getElementById('sh-detail-chat-box');
        if (chatBox) {
            let emptyMsg = chatBox.querySelector('.text-center.italic');
            if (emptyMsg) emptyMsg.remove();
            
            let tempId = `temp-chat-${now.getTime()}`;
            let bubbleHtml = `
            <div class="flex flex-col items-end mb-3 w-full animate-pulse" id="${tempId}">
                <span class="text-[9px] font-black text-sky-700 mb-0.5 px-1">${escapeShChatHtml(newLog.sender)} <span class="font-normal text-amber-500 ml-1">Mengirim... <i data-lucide="loader-2" class="w-3 h-3 inline animate-spin"></i></span></span>
                <div class="bg-sky-100 border-sky-200 border px-3 py-2 rounded-xl text-xs text-gray-800 max-w-[85%] whitespace-pre-wrap shadow-sm">${escapeShChatHtml(newLog.message)}</div>
            </div>`;
            
            chatBox.insertAdjacentHTML('beforeend', bubbleHtml);
            chatBox.scrollTop = chatBox.scrollHeight;
            lucide.createIcons();
        }
        
        inputEl.value = '';
        inputEl.disabled = true;

        try {
            await persistShMaterialsSafely(null, 'Catatan/Interaksi SH diperbarui');
            if (typeof window.updateMclChatResponseBadge === 'function') window.updateMclChatResponseBadge();
            const detailModal = document.getElementById('sh-detail-modal');
            if (detailModal && !detailModal.classList.contains('hidden') && String(window.activeShDetailModalId) === String(id)) {
                openShDetailModal(id);
            }
            renderShMaterials();
        } catch(e) {
            showToast('Koneksi terputus! Gagal mengirim pesan.', 'error');
            inputEl.disabled = false;
            item.remarksLog.pop();
            if (typeof window.updateMclChatResponseBadge === 'function') window.updateMclChatResponseBadge();
            renderShMaterials();
            let tempBubble = document.getElementById(`temp-chat-${now.getTime()}`);
            if(tempBubble) tempBubble.remove();
        }
    }
};

window.confirmArrival = async function(id) {
    if (activeUserPin === '050205') {
        showToast("Akses MCL tidak dapat melakukan konfirmasi kedatangan SH.", "warning");
        return;
    }
    requireAccess(['110603', '111111'], async () => {
        let dateStr = prompt("Konfirmasi kedatangan aktual untuk material ini (YYYY-MM-DD):", getTodayDateStr().split('-').reverse().join('-'));
        if(dateStr) {
            let shIndex = globalShMaterials.findIndex(x => String(x.id) === String(id));
            if(shIndex === -1) return;

            const sh = globalShMaterials[shIndex];
            const prevTanggal = sh.tanggalKedatangan;
            const prevPicClosed = sh.picClosed;
            const partLabel = sh.partName || sh.itemId || 'Material SH';

            sh.tanggalKedatangan = dateStr;
            sh.picClosed = activeUserPin ? AUTH_PROFILES[activeUserPin] : 'Sistem';

            // Tutup modal preview SH segera setelah konfirmasi agar user bebas meninggalkan layar
            closeShDetailModal();
            try { if (typeof renderShMaterials === 'function') renderShMaterials(); } catch (e) {}

            const progressToast = createProgressToast({
                title: `Menutup SH: ${partLabel}`,
                subtitle: 'Proses berjalan di latar belakang — Anda dapat meninggalkan layar ini.',
                initialStage: 'Menyiapkan konfirmasi kedatangan...'
            });

            let cloudCommitted = false;
            let settled = false;
            try {
                progressToast.setProgress(22, 'Menyelaraskan data SH dengan Cloud...');
                await persistShMaterialsSafely((pct) => {
                    progressToast.setProgress(35 + Math.round((pct || 0) * 0.55), 'Menyimpan kedatangan ke Cloud...');
                }, 'Kedatangan Material SH dikonfirmasi');
                cloudCommitted = true;

                progressToast.setProgress(95, 'Menyegarkan tampilan dashboard...');
                try { if (typeof renderShMaterials === 'function') renderShMaterials(); } catch (uiErr) { console.warn('Render SH warning:', uiErr); }
                try { if (document.getElementById('view-overview') && !document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard(); } catch (uiErr) { console.warn('Render overview warning:', uiErr); }
                try { if (document.getElementById('view-report') && !document.getElementById('view-report').classList.contains('hidden')) renderReportWIP(); } catch (uiErr) { console.warn('Render report warning:', uiErr); }
                try { if (document.getElementById('view-control') && !document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding(); } catch (uiErr) { console.warn('Render control warning:', uiErr); }

                settled = true;
                progressToast.complete(
                    'Kedatangan Material Dikonfirmasi!',
                    `${partLabel} berhasil di-Closed (${dateStr}).`
                );
            } catch (e) {
                console.error(e);
                if (!cloudCommitted) {
                    sh.tanggalKedatangan = prevTanggal;
                    sh.picClosed = prevPicClosed;
                    try { if (typeof renderShMaterials === 'function') renderShMaterials(); } catch (err) {}
                    settled = true;
                    progressToast.fail(
                        'Gagal Konfirmasi Kedatangan',
                        (e && e.message) ? e.message : 'Koneksi ke Cloud terganggu. Perubahan dibatalkan.'
                    );
                } else {
                    settled = true;
                    progressToast.complete(
                        'Kedatangan Material Dikonfirmasi!',
                        `${partLabel} telah berhasil di-Closed (${dateStr}).`
                    );
                }
            } finally {
                if (!settled && progressToast && !progressToast.isFinished()) {
                    progressToast.complete(
                        'Kedatangan Material Dikonfirmasi!',
                        `${partLabel} telah di-Closed (${dateStr}).`
                    );
                }
            }
        }
    });
};

window.undoClosedSh = async function(id) {
    requireAccess(['110603', '111111'], async () => {
        const shIndex = globalShMaterials.findIndex(x => String(x.id) === String(id));
        if (shIndex === -1) return;
        const sh = globalShMaterials[shIndex];
        if (!isShItemClosed(sh)) {
            showToast("Material SH ini sudah berstatus OPEN.", "info");
            openShDetailModal(id, { preserveInput: true });
            return;
        }
        const openConflicts = findOpenShConflictsForKeys(getShItemPartKeys(sh), { excludeId: sh.id });
        if (openConflicts.length > 0) {
            showToast(`DITOLAK: Material [${sh.partName || sh.itemId}] sudah memiliki data SH lain yang masih OPEN (Tgl SH: ${openConflicts[0].tanggalSH || '-'})!`, "error");
            return;
        }
        if (!confirm(`Yakin ingin membatalkan status CLOSED (Undo Closed SH) untuk "${sh.partName}" agar kembali menjadi OPEN?`)) return;

        sh.tanggalKedatangan = null;
        sh.picClosed = null;

        await executeSilentCRUD(async () => {
            await persistShMaterialsSafely(null, 'Undo Closed SH (dikembalikan ke OPEN)');
        }, "Status SH berhasil dikembalikan ke OPEN!", null);

        openShDetailModal(id, { preserveInput: true });
    }, { strict: true });
};

window.exportShImpactDetails = function(id) {
    let sh = globalShMaterials.find(x => String(x.id) === String(id));
    if(!sh) return;
    
    showToast("Menyiapkan Export...", "info");
    setTimeout(() => {
        try {
            let ws = generateFlatAssySheet([sh]);
            let wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "ASSY_TERDAMPAK");
            let cleanName = sh.partName.replace(/[^a-zA-Z0-9]/g, '_');
            XLSX.writeFile(wb, `Detail_SH_${cleanName}_${getTodayDateStr()}.xlsx`);
            showToast("Export List Assy Berhasil!", "success");
        } catch(e) { showToast("Gagal Export", "error"); }
    }, 300);
};

window.refreshShImpact = async function(id) {
    let shIndex = globalShMaterials.findIndex(x => String(x.id) === String(id));
    if (shIndex === -1) return;
    let sh = globalShMaterials[shIndex];
    
    const shPeriodeList = getAvailableShPeriodeWPP();
    let findIdx = (val) => {
        let v = String(val).trim();
        let idx = shPeriodeList.indexOf(v);
        if(idx === -1 && !v.includes('_')) idx = shPeriodeList.findIndex(k => k.startsWith(v));
        return idx;
    };
    
    let startIndex = findIdx(sh.startPeriod);
    let validPwKeys = [];
    
    if (sh.endPeriod === 'Sekarang') {
        if(startIndex !== -1) validPwKeys = shPeriodeList.slice(startIndex);
    } else {
        let endIndex = findIdx(sh.endPeriod);
        if(startIndex !== -1 && endIndex !== -1) validPwKeys = shPeriodeList.slice(startIndex, endIndex + 1);
    }

    if(validPwKeys.length > 0) {
        let newActiveUids = globalMasterData.filter(m => {
            if (m._status === 'CLOSED') return false;
            let mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
            return validPwKeys.includes(mPwKey) && sh.affectedAssys.includes(superCleanAssy(m.ASSY));
        }).map(m => m._uid);
        
        let newCct = 0; let newNeed = 0;
        let wipMapTemp = new Map(); globalWipData.forEach(w => wipMapTemp.set(w._uid, w));
        
        newActiveUids.forEach(uid => {
            let m = globalMasterData.find(x => x._uid === uid);
            if(m) {
                let w = wipMapTemp.get(uid);
                newCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));
                let cleanA = superCleanAssy(m.ASSY);
                let usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
                let qtyDisplay = parseFloat(m['QTY'] || 0);
                newNeed += (qtyDisplay * usage);
            }
        });
        
        globalShMaterials[shIndex].targetUids = newActiveUids;
        globalShMaterials[shIndex].totalCct = newCct;
        globalShMaterials[shIndex].totalNeedMaterial = newNeed;
        
        await executeSilentCRUD(async () => {
            await persistShMaterialsSafely(null, 'List Assy terdampak SH diperbarui');
        }, "Data Assy Terdampak berhasil disinkronisasi paksa!", null);
        
        openShDetailModal(id); // Muat ulang modal
    } else {
        showToast("Rentang periode tidak valid.", "error");
    }
};

window.refreshAllOpenShImpact = async function() {
    if(!confirm("Fitur ini akan menyinkronkan ulang data WIP terdampak untuk SELURUH Shortage berstatus OPEN dengan file Where Used asal mereka. Lanjutkan?")) return;
    let updated = 0;
    
    await executeSilentCRUD(async () => {
        let wipMapTemp = new Map(); globalWipData.forEach(w => wipMapTemp.set(w._uid, w));
        let findIdx = (val) => {
            let v = String(val).trim();
            let idx = globalUniquePeriodeWPP.indexOf(v);
            if(idx === -1 && !v.includes('_')) idx = globalUniquePeriodeWPP.findIndex(k => k.startsWith(v));
            return idx;
        };

        globalShMaterials.forEach(sh => {
            if(sh.tanggalKedatangan === null) {
                let startIndex = findIdx(sh.startPeriod);
                let validPwKeys = [];
                if (sh.endPeriod === 'Sekarang') {
                    if(startIndex !== -1) validPwKeys = globalUniquePeriodeWPP.slice(startIndex);
                } else {
                    let endIndex = findIdx(sh.endPeriod);
                    if(startIndex !== -1 && endIndex !== -1) validPwKeys = globalUniquePeriodeWPP.slice(startIndex, endIndex + 1);
                }
                
                if(validPwKeys.length > 0) {
                    let newActiveUids = globalMasterData.filter(m => {
                        if (m._status === 'CLOSED') return false;
                        let mPwKey = (m.PERIODE || '-') + '_' + getWPP(String(m.WP || '-').trim());
                        return validPwKeys.includes(mPwKey) && sh.affectedAssys.includes(superCleanAssy(m.ASSY));
                    }).map(m => m._uid);
                    
                    let newCct = 0; let newNeed = 0;
                    newActiveUids.forEach(uid => {
                        let m = globalMasterData.find(x => x._uid === uid);
                        if(m) {
                            let w = wipMapTemp.get(uid);
                            newCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));
                            let cleanA = superCleanAssy(m.ASSY);
                            let usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
                            newNeed += parseFloat(m['QTY'] || 0) * usage;
                        }
                    });
                    sh.targetUids = newActiveUids; sh.totalCct = newCct; sh.totalNeedMaterial = newNeed;
                    updated++;
                }
            }
        });
        await persistShMaterialsSafely(null, 'List Assy terdampak SH disinkronkan');
    }, `Sinkronisasi Massal ${updated} SH Berhasil!`, null);
};

window.copyToClipboardText = function(text, customMsg, options = {}) {
    const silentToast = Boolean(options && options.silentToast);
    let textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.select();
    let ok = false;
    try {
        ok = document.execCommand("copy");
        if (!silentToast) showToast(customMsg || `Nama Part disalin: ${text}`, "success");
    } catch (err) {
        if (!silentToast) showToast("Gagal menyalin teks", "error");
    }
    document.body.removeChild(textArea);
    return ok;
};

window.copyReportText = function() {
    if(!window.currentReportStats) {
        showToast("Data belum siap. Tunggu hingga loading selesai.", "warning");
        return;
    }
    
    let today = new Date();
    let options = { day: 'numeric', month: 'long', year: 'numeric' };
    let dateFormatted = today.toLocaleDateString('id-ID', options);
    
    let text = `Report WIP PP Export Tanggal ${dateFormatted}\n\n` +
               `Total Loading = ${window.currentReportStats.totalLoad.toLocaleString('id-ID')}\n` +
               `On Schedule = ${window.currentReportStats.onSched.toLocaleString('id-ID')}\n` +
               `Delay = ${window.currentReportStats.delay.toLocaleString('id-ID')}\n` +
               `Shortage = ${window.currentReportStats.sh.toLocaleString('id-ID')}\n` +
               `Paylater = ${window.currentReportStats.paylater.toLocaleString('id-ID')}\n` +
               `FIFO = ${window.currentReportStats.fifoPct}%`;
               
    window.copyToClipboardText(text, "Format Report berhasil disalin ke Clipboard!");
};

window.toggleFilterShDuplicates = function() {
    const sel = document.getElementById('filter-sh-status');
    if (!sel) return;
    sel.value = sel.value === 'DUPLIKAT_OPEN' ? 'ALL' : 'DUPLIKAT_OPEN';
    renderShMaterials();
};

window.filterShDuplicatePart = function(partName) {
    const nameEl = document.getElementById('filter-sh-name');
    const statusEl = document.getElementById('filter-sh-status');
    if (nameEl) nameEl.value = partName || '';
    if (statusEl) statusEl.value = 'DUPLIKAT_OPEN';
    renderShMaterials();
};

function updateShDuplicateAlertBanner(dupReport) {
    const bannerEl = document.getElementById('sh-duplicate-alert-banner');
    if (!bannerEl) return;
    const report = dupReport || getDuplicateOpenShReport();
    if (report.duplicatePartCount === 0) {
        bannerEl.classList.add('hidden');
        return;
    }

    const titleEl = document.getElementById('sh-dup-banner-title');
    if (titleEl) {
        titleEl.textContent = `Terdeteksi ${report.duplicatePartCount} Material dengan SH OPEN Duplikat (${report.duplicateRowCount} baris)! Klik nama Part untuk meninjau:`;
    }
    const listEl = document.getElementById('sh-dup-banner-list');
    if (listEl) {
        const chipsHtml = report.groups.slice(0, 12).map(g => `
            <button type="button" onclick="filterShDuplicatePart('${escapeHtmlAttr(g.displayName)}')" class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white hover:bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-bold transition shadow-sm" title="Filter baris duplikat untuk ${escapeHtmlAttr(g.displayName)}">
                <span>${escapeShChatHtml(g.displayName)}</span>
                <span class="bg-rose-600 text-white px-1 rounded text-[9px] font-black">${g.count}x</span>
            </button>
        `).join('');
        const extra = report.groups.length > 12
            ? `<span class="text-[10px] font-bold text-rose-700">+${report.groups.length - 12} part lainnya</span>`
            : '';
        listEl.innerHTML = chipsHtml + extra;
    }

    const statusSel = document.getElementById('filter-sh-status');
    const btnLabel = document.getElementById('btn-filter-sh-dup-label');
    if (btnLabel && statusSel) {
        btnLabel.textContent = statusSel.value === 'DUPLIKAT_OPEN' ? 'Tampilkan Semua Status' : 'Filter Duplikat OPEN';
    }
    bannerEl.classList.remove('hidden');
}

window.renderShMaterials = function() {
    const dupReport = getDuplicateOpenShReport();
    if (typeof updateShSummaryDashboard === 'function') updateShSummaryDashboard(dupReport);
    const tbody = document.getElementById('sh-table-body');
    if(!tbody) return;

    let filterType = document.getElementById('filter-sh-type') ? document.getElementById('filter-sh-type').value : 'ALL';
    let filterName = document.getElementById('filter-sh-name') ? document.getElementById('filter-sh-name').value.toLowerCase() : '';
    let filterDate = document.getElementById('filter-sh-date') ? document.getElementById('filter-sh-date').value : '';
    let filterStatus = document.getElementById('filter-sh-status') ? document.getElementById('filter-sh-status').value : 'ALL';
    let filterMcl = document.getElementById('filter-sh-mcl') ? document.getElementById('filter-sh-mcl').value : 'ALL';
    
    let filteredSh = [...(globalShMaterials || [])];
    
    if(filterType !== 'ALL') { filteredSh = filteredSh.filter(sh => sh.type === filterType); }
    if(filterName) { filteredSh = filteredSh.filter(sh => (sh.partName || '').toLowerCase().includes(filterName) || (sh.itemId || '').toLowerCase().includes(filterName)); }
    if(filterDate) {
        let dParts = filterDate.split('-');
        if(dParts.length === 3) {
            let formattedD = `${dParts[2]}-${dParts[1]}-${dParts[0]}`; 
            filteredSh = filteredSh.filter(sh => sh.tanggalSH === formattedD);
        }
    }
    if(filterStatus !== 'ALL') {
        filteredSh = filteredSh.filter(sh => {
            if (filterStatus === 'ARRIVED') return isShItemClosed(sh);
            if (filterStatus === 'OPEN' || filterStatus === 'CND 1') return isShItemOpen(sh);
            if (filterStatus === 'DUPLIKAT_OPEN') return dupReport.dupItemsSet.has(sh);
            return true;
        });
    }
    if(filterMcl !== 'ALL') {
        filteredSh = filteredSh.filter(sh => {
            if (filterMcl === 'KOSONG') return !sh.konfirmasiMcl || sh.konfirmasiMcl.trim() === '';
            return sh.konfirmasiMcl === filterMcl;
        });
    }

    if (typeof window.updateMclChatResponseBadge === 'function') window.updateMclChatResponseBadge();
    const crModalOpen = document.getElementById('sh-mcl-chat-response-modal');
    if (crModalOpen && !crModalOpen.classList.contains('hidden') && typeof window.renderMclChatResponseModalList === 'function') {
        window.renderMclChatResponseModalList();
    }

    if(filteredSh.length === 0) {
        tbody.innerHTML = `<tr><td colspan="10" class="text-center p-6 text-gray-400 font-medium">Tidak ada data SH.</td></tr>`; 
        return; 
    }

    const mclPendingIdSet = (activeUserPin === '050205' && typeof window.getMclChatResponsePendingItems === 'function')
        ? new Set(window.getMclChatResponsePendingItems().map(item => String(item.sh.id)))
        : new Set();
    
    filteredSh.sort((a,b) => {
        if (filterStatus === 'DUPLIKAT_OPEN') {
            const pA = normalizeShPartKey(a.partName || a.itemId);
            const pB = normalizeShPartKey(b.partName || b.itemId);
            if (pA !== pB) return pA.localeCompare(pB);
        }
        const aClosed = isShItemClosed(a);
        const bClosed = isShItemClosed(b);
        if (!aClosed && bClosed) return -1;
        if (aClosed && !bClosed) return 1;
        return b.id - a.id; 
    });

    let html = '';
    filteredSh.forEach(sh => {
        let isDatang = isShItemClosed(sh);
        const dupInfo = dupReport.itemToDupInfo.get(sh);
        let bgRow = isDatang
            ? 'bg-emerald-100 hover:bg-emerald-200 cursor-pointer transition'
            : (dupInfo
                ? 'bg-rose-100 hover:bg-rose-200 border-l-4 border-l-rose-600 cursor-pointer transition'
                : 'bg-red-50 hover:bg-red-100 cursor-pointer transition');
        let statBadge = isDatang ? `<span class="bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded font-black text-[9px] border border-emerald-300">ARRIVED</span>` : `<span class="bg-red-200 text-red-800 px-2 py-0.5 rounded font-black text-[9px] border border-red-300">OPEN</span>`;
        if (dupInfo) {
            statBadge += `<div class="mt-1"><span class="inline-flex items-center gap-1 bg-rose-600 text-white px-1.5 py-0.5 rounded text-[8px] font-black shadow-sm" title="Terdapat ${dupInfo.count} data SH OPEN untuk Part ini">DUPLIKAT (${dupInfo.count}x)</span></div>`;
        }
        let estStr = sh.estimasiKedatangan ? sh.estimasiKedatangan.split('-').reverse().join('-') : '<span class="bg-red-100 text-red-600 px-1.5 py-0.5 rounded text-[8px] font-bold border border-red-200">Belum Konfirmasi</span>';
        let assyCount = sh.targetUids ? sh.targetUids.length : 0;
        let cctStr = (sh.totalCct||0).toLocaleString();

        let chatLogHtml = '';
        if (sh.remarksLog && sh.remarksLog.length > 0) {
            let lastChat = sh.remarksLog[sh.remarksLog.length - 1];
            chatLogHtml = `<div class="font-bold text-sky-700 leading-tight">${escapeShChatHtml(lastChat.sender)}:</div><div class="truncate w-full text-gray-600">${escapeShChatHtml(lastChat.message)}</div>`;
            if (sh.remarksLog.length > 1) {
                chatLogHtml += `<div class="text-[8px] text-sky-500 mt-0.5 font-bold">+ ${sh.remarksLog.length - 1} balasan lainnya</div>`;
            }
        } else if (sh.remarks) {
            chatLogHtml = `<div class="truncate w-full text-gray-600">${escapeShChatHtml(sh.remarks)}</div>`; 
        } else {
            chatLogHtml = '<span class="text-gray-400 italic">Belum ada diskusi</span>';
        }
        if (mclPendingIdSet.has(String(sh.id))) {
            chatLogHtml += `<div class="mt-1"><span class="inline-flex items-center gap-1 bg-rose-100 text-rose-700 border border-rose-200 px-1.5 py-0.5 rounded text-[8px] font-black">Respon Produksi</span></div>`;
        }

        let badgeColor = sh.konfirmasiMcl ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-gray-100 text-gray-400 border-gray-200';
        let konfirmHtml = `<div class="text-[9px] font-bold border px-2 py-1 rounded shadow-sm whitespace-nowrap text-center ${badgeColor}">${sh.konfirmasiMcl || 'Waiting...'}</div>`;
        let safePartName = (sh.partName || '-').replace(/"/g, '&quot;').replace(/'/g, '\\\'');
        const dupPartBadge = dupInfo
            ? `<span class="bg-rose-600 text-white px-1.5 py-0.5 rounded text-[8px] font-black shrink-0" title="Part ini memiliki ${dupInfo.count} baris SH OPEN">DUPLIKAT OPEN ${dupInfo.count}x</span>`
            : '';

        html += `
        <tr class="border-b border-gray-100 transition ${bgRow}" ondblclick="openShDetailModal(${sh.id})" title="Klik 2x (Double-Click) baris ini untuk melihat / membalas detail material">
            <td class="p-3 align-top">
                <div class="flex items-center gap-2 flex-wrap">
                    <div class="font-black text-gray-800 text-[11px]">${sh.partName}</div>
                    <button onclick="event.stopPropagation(); copyToClipboardText('${safePartName}')" class="text-gray-400 hover:text-sky-500 bg-white border border-gray-200 shadow-sm p-1 rounded transition" title="Copy Nama Part ke Clipboard">
                        <i data-lucide="copy" class="w-3 h-3"></i>
                    </button>
                    ${dupPartBadge}
                </div>
                <div class="text-[9px] text-gray-500 font-bold mt-0.5">ID: ${sh.itemId}</div>
            </td>
            <td class="p-3 text-center font-bold text-gray-600 text-[10px] align-top">${sh.type}</td>
            <td class="p-3 text-center font-mono text-gray-700 text-[10px] align-top">${sh.tanggalSH}</td>
            <td class="p-3 text-center font-bold text-amber-700 text-[10px] align-top">${estStr}</td>
            <td class="p-3 text-center align-top">${statBadge}</td>
            <td class="p-3 text-right align-top">
                <div class="font-black text-indigo-700 text-[10px]">${assyCount} Assy</div>
                <div class="text-[9px] text-gray-500 font-bold mt-0.5 mb-0.5">CCT: ${cctStr}</div>
                <div class="text-[9px] text-pink-600 font-black">Need: ${(sh.totalNeedMaterial||0).toLocaleString()}</div>
            </td>
            <td class="p-3 text-center align-top" title="Status Khusus MCL">${konfirmHtml}</td>
            <td class="p-3 max-w-[200px] text-[9px] align-top leading-tight overflow-hidden">${chatLogHtml}</td>
            <td class="p-3 text-center align-top"><span class="bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-bold text-[9px] shadow-sm whitespace-nowrap"><i data-lucide="user" class="w-3 h-3 inline mr-0.5"></i> ${sh.inputter || 'Sistem'}</span></td>
            <td class="p-3 text-center align-top"><span class="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded font-bold text-[9px] shadow-sm whitespace-nowrap"><i data-lucide="user-check" class="w-3 h-3 inline mr-0.5"></i> ${sh.picClosed || '-'}</span></td>
        </tr>`;
    });
    tbody.innerHTML = html;
    window.refreshLucideIcons(document.getElementById('view-sh'));
}
function renderShMaterials() { window.renderShMaterials(); }

// ==========================================
// MCL CHAT RESPONSE DETECTOR (FOLLOW-UP PRODUKSI)
// ==========================================
function isMclChatSender(senderOrEntry) {
    if (senderOrEntry && typeof senderOrEntry === 'object') {
        if (String(senderOrEntry.senderPin || '') === '050205') return true;
        senderOrEntry = senderOrEntry.sender;
    }
    const s = String(senderOrEntry || '').trim().toUpperCase();
    return s === 'MCL' || s.startsWith('MCL ') || s.startsWith('MCL(');
}

function isIgnoredLegacyChatSender(sender) {
    const s = String(sender || '').trim().toUpperCase();
    return !s || s === 'PPC/MCL (LAMA)' || s === 'CATATAN LAMA' || s === 'SISTEM';
}

function escapeShChatHtml(str) {
    return String(str === null || str === undefined ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

window.getMclChatResponsePendingItems = function() {
    if (!Array.isArray(globalShMaterials)) return [];
    const results = [];
    globalShMaterials.forEach(sh => {
        const logs = Array.isArray(sh.remarksLog) ? sh.remarksLog : [];
        if (logs.length === 0) return;

        let lastMclIdx = -1;
        for (let i = 0; i < logs.length; i++) {
            if (isMclChatSender(logs[i])) {
                lastMclIdx = i;
            }
        }
        if (lastMclIdx === -1 || lastMclIdx >= logs.length - 1) return;

        const followUps = [];
        for (let j = lastMclIdx + 1; j < logs.length; j++) {
            const entry = logs[j];
            if (!entry || !String(entry.message || '').trim()) continue;
            if (isMclChatSender(entry) || isIgnoredLegacyChatSender(entry.sender)) continue;
            followUps.push(entry);
        }
        if (followUps.length === 0) return;

        results.push({
            sh,
            logs,
            lastMclIdx,
            lastMclEntry: logs[lastMclIdx],
            followUps
        });
    });

    results.sort((a, b) => {
        const aOpen = !a.sh.tanggalKedatangan ? 0 : 1;
        const bOpen = !b.sh.tanggalKedatangan ? 0 : 1;
        if (aOpen !== bOpen) return aOpen - bOpen;
        return Number(b.sh.id || 0) - Number(a.sh.id || 0);
    });
    return results;
};

window.updateMclChatResponseBadge = function() {
    const badgeEl = document.getElementById('btn-sh-chat-response-badge');
    if (!badgeEl) return;
    if (activeUserPin !== '050205') {
        badgeEl.classList.add('hidden');
        badgeEl.textContent = '0';
        return;
    }
    const count = window.getMclChatResponsePendingItems().length;
    badgeEl.textContent = String(count);
    badgeEl.classList.toggle('hidden', count === 0);
};

window.openMclChatResponseModal = function() {
    if (activeUserPin !== '050205') {
        showToast('Menu Chat Response khusus untuk login MCL (050205).', 'warning');
        return;
    }
    const searchEl = document.getElementById('mcl-cr-search');
    if (searchEl) searchEl.value = '';
    window.renderMclChatResponseModalList();
    const modal = document.getElementById('sh-mcl-chat-response-modal');
    if (modal) modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
};

window.closeMclChatResponseModal = function() {
    const modal = document.getElementById('sh-mcl-chat-response-modal');
    if (modal) modal.classList.add('hidden');
};

window.goToShMaterialFromChatResponse = function(id) {
    window.closeMclChatResponseModal();
    const target = globalShMaterials.find(x => String(x.id) === String(id));
    if (!target) {
        showToast('Data material SH tidak ditemukan.', 'warning');
        return;
    }
    openShDetailModal(target.id);
    setTimeout(() => {
        const inp = document.getElementById('sh-reply-input');
        if (inp) inp.focus();
    }, 120);
};

window.renderMclChatResponseModalList = function() {
    const container = document.getElementById('mcl-cr-list-container');
    if (!container) return;

    const allPending = window.getMclChatResponsePendingItems();
    const q = (document.getElementById('mcl-cr-search')?.value || '').toLowerCase().trim();

    const filtered = !q ? allPending : allPending.filter(item => {
        const sh = item.sh;
        const headerMatch = (sh.partName || '').toLowerCase().includes(q)
            || (sh.itemId || '').toLowerCase().includes(q)
            || (sh.type || '').toLowerCase().includes(q)
            || (sh.konfirmasiMcl || '').toLowerCase().includes(q);
        if (headerMatch) return true;
        return item.logs.some(l =>
            (l.sender || '').toLowerCase().includes(q) || (l.message || '').toLowerCase().includes(q)
        );
    });

    safeSetText('mcl-cr-count', `${filtered.length} Material Menunggu Respon MCL`);
    window.updateMclChatResponseBadge();

    if (allPending.length === 0) {
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center py-14 text-center text-gray-400">
                <div class="bg-emerald-50 text-emerald-600 p-3 rounded-full mb-3 border border-emerald-200">
                    <i data-lucide="check-circle-2" class="w-7 h-7"></i>
                </div>
                <p class="text-sm font-black text-gray-700">Semua Respon Sudah Ditindaklanjuti</p>
                <p class="text-xs text-gray-500 mt-1">Belum ada material yang sudah direspon MCL dan mendapat balasan ulang dari Produksi.</p>
            </div>`;
        if (window.lucide) lucide.createIcons();
        return;
    }

    if (filtered.length === 0) {
        container.innerHTML = `<div class="text-center text-xs text-gray-500 py-10 font-medium">Tidak ada material atau isi chat yang cocok dengan pencarian "${escapeShChatHtml(q)}".</div>`;
        return;
    }

    container.innerHTML = filtered.map(item => {
        const sh = item.sh;
        const isArrived = sh.tanggalKedatangan !== null && sh.tanggalKedatangan !== undefined && String(sh.tanggalKedatangan).trim() !== '';
        const statusBadge = isArrived
            ? `<span class="bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-black text-[9px]">ARRIVED (${escapeShChatHtml(sh.tanggalKedatangan)})</span>`
            : `<span class="bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded font-black text-[9px]">OPEN</span>`;
        const estText = sh.estimasiKedatangan ? sh.estimasiKedatangan.split('-').reverse().join('-') : 'Belum Ada Estimasi';
        const assyCount = Array.isArray(sh.targetUids) ? sh.targetUids.length : 0;

        const chatRowsHtml = item.logs.map((log, idx) => {
            const isMcl = isMclChatSender(log);
            const isNewFollowUp = idx > item.lastMclIdx && !isMcl && !isIgnoredLegacyChatSender(log.sender);
            const rowStyle = isNewFollowUp
                ? 'bg-rose-50 border-rose-200 ring-1 ring-rose-200/70'
                : (isMcl ? 'bg-sky-50 border-sky-200' : 'bg-white border-gray-200');
            const senderColor = isNewFollowUp
                ? 'text-rose-700'
                : (isMcl ? 'text-sky-700' : 'text-gray-700');
            const tagBadge = isNewFollowUp
                ? `<span class="bg-rose-600 text-white px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider">Respon Produksi</span>`
                : (isMcl ? `<span class="bg-sky-600 text-white px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider">MCL</span>` : '');

            return `
            <div class="border ${rowStyle} rounded-xl px-4 py-2.5 space-y-1">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div class="flex items-center gap-2">
                        <span class="text-[11px] font-black ${senderColor}">${escapeShChatHtml(log.sender || 'Unknown')}</span>
                        ${tagBadge}
                    </div>
                    <span class="text-[10px] text-gray-400 font-semibold">${escapeShChatHtml(log.time || '')}</span>
                </div>
                <div class="text-xs text-gray-800 whitespace-pre-wrap leading-relaxed break-words">${escapeShChatHtml(log.message || '')}</div>
            </div>`;
        }).join('');

        return `
        <div class="bg-white border border-rose-200 rounded-xl shadow-sm">
            <div class="px-5 py-3.5 bg-gradient-to-r from-rose-50/80 to-white border-b border-gray-100 rounded-t-xl flex flex-wrap items-center justify-between gap-3">
                <div class="space-y-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                        <h4 class="font-black text-sm text-gray-900">${escapeShChatHtml(sh.partName || '-')}</h4>
                        ${statusBadge}
                        <span class="bg-rose-100 text-rose-700 border border-rose-200 px-2 py-0.5 rounded font-black text-[9px]">${item.followUps.length} Balasan Baru</span>
                    </div>
                    <div class="text-[11px] text-gray-500 font-semibold flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>ID: <strong class="text-gray-700">${escapeShChatHtml(sh.itemId || '-')}</strong></span>
                        <span>•</span>
                        <span>Kategori: <strong class="text-amber-700">${escapeShChatHtml(sh.type || '-')}</strong></span>
                        <span>•</span>
                        <span>Status MCL: <strong class="text-indigo-700">${escapeShChatHtml(sh.konfirmasiMcl || '-')}</strong></span>
                        <span>•</span>
                        <span>Estimasi: <strong class="text-gray-700">${escapeShChatHtml(estText)}</strong></span>
                        <span>•</span>
                        <span>${assyCount} Assy</span>
                    </div>
                </div>
                <button onclick="goToShMaterialFromChatResponse('${escapeShChatHtml(sh.id)}')" class="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition shrink-0">
                    <i data-lucide="external-link" class="w-3.5 h-3.5"></i> Lihat Material
                </button>
            </div>
            <div class="p-4 bg-gray-50/60 rounded-b-xl space-y-2.5">
                ${chatRowsHtml}
            </div>
        </div>`;
    }).join('');

    if (window.lucide) lucide.createIcons();
};

// ==========================================
// ASSY ROCKET LOGIC
// ==========================================
window.tempRocketValidated = [];
window.openRocketModal = function() {
    document.getElementById('rocket-stwc-input').value = '';
    document.getElementById('rocket-manual-input').value = '';
    safeSetHTML('rocket-validation-tbody', '<tr><td colspan="8" class="text-center p-8 text-gray-400 font-medium">Input list Assy + WP (Pemisah Spasi), lalu klik Validasi, atau gunakan Select Assy.</td></tr>');
    safeSetText('rocket-validation-summary', 'Total Validasi: 0 Assy');
    window.tempRocketValidated = [];
    document.getElementById('rocket-input-modal').classList.remove('hidden');
}
window.closeRocketModal = function() { document.getElementById('rocket-input-modal').classList.add('hidden'); }

window.openRocketSelectModal = function() {
    document.getElementById('rs-search-assy').value = '';
    document.getElementById('rs-search-wp').value = '';
    let html = '';
    let validMaster = globalMasterData.filter(m => m._status !== 'CLOSED');
    validMaster.sort((a,b) => parseIndoDate(a.STWC) - parseIndoDate(b.STWC));

    validMaster.forEach(m => {
        let badge = m._status === 'CND 3' ? '<span class="bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold shadow-sm">CND 3</span>' : 
                    m._status === 'CND 2' ? '<span class="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold shadow-sm">CND 2</span>' :
                    '<span class="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold shadow-sm">CND 1</span>';
        
        let isSelected = window.tempRocketValidated.some(x => x.uid === m._uid);
        let btn = isSelected ? 
            `<button disabled class="bg-gray-100 text-gray-400 border border-gray-200 px-3 py-1 rounded text-[9px] font-bold shadow-sm cursor-not-allowed">Selected</button>` : 
            `<button onclick="selectAssyForRocket('${m._uid}', this)" class="bg-white hover:bg-indigo-600 text-indigo-600 hover:text-white border border-indigo-200 px-3 py-1 rounded text-[9px] font-bold transition shadow-sm">Select</button>`;

        html += `
        <tr class="rs-row hover:bg-indigo-50 transition border-b border-gray-100">
            <td class="p-2 text-center align-middle">${badge}</td>
            <td class="p-2 font-bold text-gray-800 align-middle rs-assy">${m.ASSY||'-'}</td>
            <td class="p-2 text-center font-mono text-gray-500 align-middle rs-wp">${m.WP||'-'}</td>
            <td class="p-2 text-center align-middle">${btn}</td>
        </tr>`;
    });
    if(validMaster.length === 0) html = '<tr><td colspan="4" class="text-center p-6 text-gray-400">Tidak ada data aktif.</td></tr>';
    document.getElementById('rocket-select-tbody').innerHTML = html;
    document.getElementById('rocket-select-modal').classList.remove('hidden');
}
window.closeRocketSelectModal = function() { document.getElementById('rocket-select-modal').classList.add('hidden'); }

window.filterRocketSelect = function() {
    let filterAssy = document.getElementById('rs-search-assy').value.toUpperCase();
    let filterWp = document.getElementById('rs-search-wp').value.toUpperCase();
    let rows = document.querySelectorAll('.rs-row');
    rows.forEach(r => {
        let assy = (r.querySelector('.rs-assy').innerText || '').toUpperCase();
        let wp = (r.querySelector('.rs-wp').innerText || '').toUpperCase();
        if(assy.includes(filterAssy) && wp.includes(filterWp)) r.style.display = '';
        else r.style.display = 'none';
    });
}

window.selectAssyForRocket = function(uid, btnEl) {
    let m = globalMasterData.find(x => x._uid === uid);
    if(m && !window.tempRocketValidated.some(x => x.uid === uid)) {
        let qty = parseFloat(m['QTY'] || 0);
        window.tempRocketValidated.push({
            uid: m._uid, periode: m.PERIODE, assy: m.ASSY, wp: m.WP, status: m._status, dbQty: qty, cleanAssy: superCleanAssy(m.ASSY), cleanWp: superCleanAssy(m.WP), prioritas: '', remarks: ''
        });
        if(btnEl) {
            btnEl.disabled = true;
            btnEl.className = "bg-gray-100 text-gray-400 border border-gray-200 px-3 py-1 rounded text-[9px] font-bold shadow-sm cursor-not-allowed";
            btnEl.innerText = "Selected";
        }
        renderRocketValidationTable();
        showToast(`${m.ASSY} - ${m.WP} ditambahkan!`, 'success');
    }
}

window.validateRocketData = function() {
    let manualInput = document.getElementById('rocket-manual-input').value;
    let lines = manualInput.split(/[\n]+/).filter(l => l.trim() !== '');
    if(lines.length === 0) { showToast('List Assy & WP kosong!', 'warning'); return; }

    let pairs = lines.map(l => {
        let parts = l.split(/\s+/).filter(p => p.trim() !== '');
        if(parts.length >= 2) return { a: superCleanAssy(parts[0]), w: superCleanAssy(parts[1]) };
        return null;
    }).filter(p => p !== null);

    pairs.forEach(p => {
        let matches = globalMasterData.filter(m => superCleanAssy(m.ASSY) === p.a && superCleanAssy(m.WP) === p.w);
        matches.forEach(m => {
            let qty = parseFloat(m['QTY'] || 0);
            if(!window.tempRocketValidated.some(x => x.uid === m._uid)) {
                window.tempRocketValidated.push({
                    uid: m._uid, periode: m.PERIODE, assy: m.ASSY, wp: m.WP, status: m._status, dbQty: qty, cleanAssy: p.a, cleanWp: p.w, prioritas: '', remarks: ''
                });
            }
        });
    });
    document.getElementById('rocket-manual-input').value = '';
    renderRocketValidationTable();
}

window.renderRocketValidationTable = function() {
    let html = '';
    if(window.tempRocketValidated.length === 0) {
        html = '<tr><td colspan="8" class="text-center p-8 text-gray-400 font-medium">Data kosong.</td></tr>';
    } else {
        window.tempRocketValidated.forEach((d, i) => {
            let btn = `<button onclick="removeRocketTemp('${d.uid}')" class="text-gray-400 hover:text-red-600 bg-white border px-2 py-1 rounded shadow-sm"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`;
            let badge = d.status === 'CLOSED' ? '<span class="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold text-[9px]">CLOSED</span>' : '<span class="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-bold text-[9px]">CND 1</span>';
            
            let selU = d.prioritas === 'Urgent' ? 'selected' : '';
            let selTU = d.prioritas === 'Top Urgent' ? 'selected' : '';
            let selR = d.prioritas === 'Rocket' ? 'selected' : '';

            let selectHtml = `
                <select onchange="updateTempRocketStatus(${i}, this.value)" class="w-full text-[10px] border border-gray-300 rounded px-2 py-1 outline-none focus:border-pink-500 bg-white cursor-pointer font-bold">
                    <option value="">- Pilih Status -</option>
                    <option value="Urgent" class="text-amber-600" ${selU}>Urgent</option>
                    <option value="Top Urgent" class="text-orange-600" ${selTU}>Top Urgent</option>
                    <option value="Rocket" class="text-pink-600" ${selR}>Rocket</option>
                </select>
            `;
            let remarkHtml = `<input type="text" placeholder="Remarks..." value="${d.remarks || ''}" onchange="updateTempRocketRemarks(${i}, this.value)" class="w-full text-[10px] border border-gray-300 rounded px-2 py-1 outline-none focus:border-pink-500 bg-white font-medium">`;
            html += `
            <tr class="border-b border-gray-100 hover:bg-pink-50 transition">
                <td class="p-2 text-center align-middle">${btn}</td>
                <td class="p-2 text-center align-middle">${selectHtml}</td>
                <td class="p-2 font-bold text-gray-800 text-center align-middle">${d.periode}</td>
                <td class="p-2 font-bold text-gray-800 align-middle">${d.assy}</td>
                <td class="p-2 text-center text-gray-500 font-mono align-middle">${d.wp}</td>
                <td class="p-2 text-center text-xs align-middle">${badge}</td>
                <td class="p-2 text-center text-indigo-600 font-bold align-middle">${d.dbQty}</td>
                <td class="p-2 text-center align-middle">${remarkHtml}</td>
            </tr>`;
        });
    }
    safeSetHTML('rocket-validation-tbody', html);
    safeSetText('rocket-validation-summary', `Total Validasi: ${window.tempRocketValidated.length} Assy`);
    lucide.createIcons();
}

window.updateTempRocketStatus = function(index, val) { if(window.tempRocketValidated[index]) window.tempRocketValidated[index].prioritas = val; }
window.updateTempRocketRemarks = function(index, val) { if(window.tempRocketValidated[index]) window.tempRocketValidated[index].remarks = val; }
window.removeRocketTemp = function(uid) { window.tempRocketValidated = window.tempRocketValidated.filter(x => x.uid !== uid); renderRocketValidationTable(); }

window.saveRocketData = async function() {
    if(window.tempRocketValidated.length === 0) { showToast('Tidak ada data valid', 'warning'); return; }
    let stwcInput = document.getElementById('rocket-stwc-input').value;
    if(!stwcInput) { showToast('Target STWC Wajib diisi!', 'error'); return; }
    let missingStatus = window.tempRocketValidated.some(x => !x.prioritas);
    if(missingStatus) { showToast('Semua Assy wajib dipilih Status/Prioritasnya!', 'error'); return; }

    let targetStwcFormatted = stwcInput.split('-').reverse().join('-');
    setLoaderState('Menyimpan...', 'Menyiapkan Data Rocket', 0, '');
    document.getElementById('loading-overlay').classList.remove('hidden');

    window.tempRocketValidated.forEach(r => {
        let existingIndex = globalAssyRocket.findIndex(x => x.assy === r.cleanAssy && x.wp === r.cleanWp && x.periode === r.periode);
        if(existingIndex !== -1) {
            globalAssyRocket[existingIndex].stwc = targetStwcFormatted;
            globalAssyRocket[existingIndex].prioritas = r.prioritas;
            globalAssyRocket[existingIndex].remarks = r.remarks || '';
        } else {
            globalAssyRocket.push({ id: Date.now()+Math.random(), assy: r.cleanAssy, wp: r.cleanWp, stwc: targetStwcFormatted, periode: r.periode, prioritas: r.prioritas, remarks: r.remarks || '', created: getTodayDateStr() });
        }
    });

    await saveDB('assy_rocket', globalAssyRocket, (pct) => setLoaderState('Menyimpan...', 'Upload Rocket ke Cloud', pct, 'Tahap 1 dari 2'), 'Data Assy Rocket diperbarui');
    await recalculateValidation(true); 
    renderRocketTable();
    closeRocketModal();
    document.getElementById('loading-overlay').classList.add('hidden');
    showToast('Assy Rocket berhasil ditetapkan!', 'success');
}

window.triggerDeleteRocket = function(id) { requireAccess(['110603', '010625', '111111'], () => { promptCaptchaDelete('ROCKET', id); }); };
window.executeDeleteRocket = async function(id) {
    if(!confirm("Yakin ingin mencabut status Rocket dari Assy ini?")) return;
    globalAssyRocket = globalAssyRocket.filter(r => String(r.id) !== String(id));
    setLoaderState('Menghapus...', 'Update Database Cloud', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');
    await saveDB('assy_rocket', globalAssyRocket, null, 'Data Assy Rocket dihapus');
    renderRocketTable();
    if(!document.getElementById('view-overview').classList.contains('hidden')) renderOverviewDashboard();
    if(!document.getElementById('view-control').classList.contains('hidden')) renderControlOutstanding();
    document.getElementById('loading-overlay').classList.add('hidden');
    showToast('Status Rocket berhasil dihapus', 'success');
}

window.renderRocketTable = function() {
    if (typeof updateRocketSummaryDashboard === 'function') updateRocketSummaryDashboard();
    const role = typeof window.getAccessRole === 'function' ? window.getAccessRole() : (activeUserPin ? 'staff' : 'spectator');
    const canManageRocket = role === 'ppc' || role === 'staff' || role === 'superadmin';
    const thAksi = document.getElementById('rocket-th-aksi');
    if (thAksi) thAksi.classList.toggle('hidden', !canManageRocket);

    let html = '';
    let filterVal = document.getElementById('filter-rocket-status').value;
    let filterWip = document.getElementById('filter-rocket-wip') ? document.getElementById('filter-rocket-wip').value : 'ALL';
    let activeRocket = globalAssyRocket;
    
    if(filterVal !== 'ALL') activeRocket = activeRocket.filter(r => r.prioritas === filterVal);
    if (filterWip !== 'ALL') {
        activeRocket = activeRocket.filter(r => {
            let mMatch = globalMasterData.find(m => superCleanAssy(m.ASSY) === r.assy && superCleanAssy(m.WP) === r.wp && m.PERIODE === r.periode);
            let statusWip = mMatch ? mMatch._status : 'UNKNOWN';
            if (filterWip === 'CLOSED' && statusWip !== 'CLOSED') return false;
            if (filterWip === 'OPEN' && statusWip === 'CLOSED') return false;
            return true;
        });
    }

    if(activeRocket.length === 0) {
        html = `<tr><td colspan="${canManageRocket ? 9 : 8}" class="text-center p-8 text-gray-400 font-medium">Data kosong.</td></tr>`;
    } else {
        let sorted = [...activeRocket].sort((a,b) => parseIndoDate(a.stwc) - parseIndoDate(b.stwc));
        sorted.forEach(r => {
            let mMatch = globalMasterData.find(m => superCleanAssy(m.ASSY) === r.assy && superCleanAssy(m.WP) === r.wp && m.PERIODE === r.periode);
            let dbQty = 0; let statusWip = 'UNKNOWN'; let isClosed = false;
            let dispAssy = r.assy; let dispWp = r.wp;
            if(mMatch) { dbQty = mMatch.QTY || 0; statusWip = mMatch._status; isClosed = statusWip === 'CLOSED'; dispAssy = mMatch.ASSY; dispWp = mMatch.WP; }
            
            let bgRow = isClosed ? 'bg-gray-50 opacity-60' : 'hover:bg-pink-50';
            let statBadge = isClosed ? '<span class="text-[9px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">CLOSED</span>' : `<span class="text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">${statusWip}</span>`;
            let prioritasColor = r.prioritas === 'Rocket' ? 'bg-pink-100 text-pink-700 border-pink-200' :
                                 r.prioritas === 'Top Urgent' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                 'bg-amber-100 text-amber-700 border-amber-200';
            let prioritasBadge = `<span class="text-[9px] font-bold ${prioritasColor} border px-2 py-0.5 rounded shadow-sm">${r.prioritas || 'Urgent'}</span>`;
            let aksiCell = canManageRocket
                ? `<td class="p-2 text-center align-middle"><button onclick="requireAccess(['110603', '010625', '111111'], () => executeDeleteRocket('${r.id}'))" class="text-gray-400 hover:text-red-600 bg-white border px-2 py-1 rounded shadow-sm"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button></td>`
                : '';

            html += `
            <tr class="border-b border-gray-100 transition ${bgRow}">
                ${aksiCell}
                <td class="p-2 text-center align-middle">${prioritasBadge}</td>
                <td class="p-2 text-center text-pink-700 font-black align-middle"><i data-lucide="rocket" class="w-3 h-3 inline mr-1"></i> ${r.stwc}</td>
                <td class="p-2 text-center font-bold text-gray-600 align-middle">${r.periode}</td>
                <td class="p-2 font-black text-gray-800 align-middle">${dispAssy}</td>
                <td class="p-2 text-center font-mono text-gray-600 align-middle">${dispWp}</td>
                <td class="p-2 text-right font-bold text-indigo-700 align-middle">${dbQty}</td>
                <td class="p-2 text-center align-middle">${statBadge}</td>
                <td class="p-2 text-[9px] text-gray-600 align-middle max-w-[150px] truncate" title="${r.remarks || ''}">${r.remarks || '-'}</td>
            </tr>`;
        });
    }
    safeSetHTML('rocket-table-body', html);
    lucide.createIcons();
}

// ==========================================
// PAYLATER LOGIC ENGINE (GOOGLE SHEET SYNC, VALIDASI DATABASE BERSIH & ANOMALY DETECTOR)
// ==========================================
const PAYLATER_GSHEET_EDIT_URL = 'https://docs.google.com/spreadsheets/d/1IPeMlVaYPXzCYjjqiSfHeGPO7ynI-bfZ/edit?gid=720561273#gid=720561273';
const PAYLATER_GSHEET_CSV_URLS = [
    'https://docs.google.com/spreadsheets/d/1IPeMlVaYPXzCYjjqiSfHeGPO7ynI-bfZ/export?format=csv&gid=720561273',
    'https://docs.google.com/spreadsheets/d/1IPeMlVaYPXzCYjjqiSfHeGPO7ynI-bfZ/gviz/tq?tqx=out:csv&gid=720561273'
];

function escapeHtmlPaylater(str) {
    return String(str === undefined || str === null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function parsePaylaterCsv(text) {
    const rows = [];
    let row = [];
    let cur = '';
    let inQuotes = false;
    const src = String(text || '');
    for (let i = 0; i < src.length; i++) {
        const c = src[i];
        if (inQuotes) {
            if (c === '"' && src[i + 1] === '"') {
                cur += '"';
                i++;
            } else if (c === '"') {
                inQuotes = false;
            } else {
                cur += c;
            }
        } else {
            if (c === '"') {
                inQuotes = true;
            } else if (c === ',') {
                row.push(cur);
                cur = '';
            } else if (c === '\n') {
                row.push(cur);
                rows.push(row);
                row = [];
                cur = '';
            } else if (c === '\r') {
                // ignore CR
            } else {
                cur += c;
            }
        }
    }
    if (cur.length > 0 || row.length > 0) {
        row.push(cur);
        rows.push(row);
    }
    return rows;
}

function parsePaylaterDateToMs(val) {
    if (!val) return NaN;
    const s = String(val).trim();
    if (!s || s === '-') return NaN;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        return new Date(s + 'T00:00:00').getTime();
    }
    if (/^\d{1,2}[-/]\d{1,2}[-/]\d{4}$/.test(s)) {
        const p = s.split(/[-/]/);
        return new Date(`${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}T00:00:00`).getTime();
    }
    const monthMap = {
        JAN: 0, FEB: 1, MAR: 2, APR: 3, MEI: 4, MAY: 4, JUN: 5,
        JUL: 6, AGU: 7, AUG: 7, SEP: 8, OKT: 9, OCT: 9, NOV: 10, DES: 11, DEC: 11
    };
    const m = s.match(/^(\d{1,2})[\s-]+([A-Za-z]{3,})[\s-]*(\d{2,4})?$/);
    if (m) {
        const day = parseInt(m[1], 10);
        const monKey = m[2].slice(0, 3).toUpperCase();
        const mon = monthMap[monKey];
        if (mon !== undefined) {
            let yr = m[3] ? parseInt(m[3], 10) : new Date().getFullYear();
            if (yr < 100) yr += 2000;
            return new Date(yr, mon, day).getTime();
        }
    }
    const parsed = Date.parse(s);
    return isNaN(parsed) ? NaN : parsed;
}

function parsePaylaterQtyNum(rawQty) {
    if (typeof rawQty === 'number' && !isNaN(rawQty)) return rawQty;
    const cleaned = String(rawQty || '').replace(/\./g, '').replace(',', '.');
    const match = cleaned.match(/-?\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : 0;
}

function parsePaylaterQtyAndLot(rawQty) {
    const s = String(rawQty === undefined || rawQty === null ? '' : rawQty).trim();
    const qtyNum = parsePaylaterQtyNum(s);
    let lotInitial = '';
    const suffixMatch = s.match(/^-?[\d.,]+\s*([A-Za-z]{1,2})$/);
    if (suffixMatch) {
        const cand = suffixMatch[1].toUpperCase();
        if (cand !== 'PC') lotInitial = cand;
    }
    return {
        qtyDisplay: s || '0',
        qtyNum,
        lotInitial,
        lotRemark: lotInitial ? `Lot : ${lotInitial}` : ''
    };
}

function levenshteinDistance(a, b) {
    const s1 = String(a || '');
    const s2 = String(b || '');
    const len1 = s1.length;
    const len2 = s2.length;
    if (len1 === 0) return len2;
    if (len2 === 0) return len1;
    let prev = new Array(len2 + 1);
    let curr = new Array(len2 + 1);
    for (let j = 0; j <= len2; j++) prev[j] = j;
    for (let i = 1; i <= len1; i++) {
        curr[0] = i;
        const c1 = s1.charCodeAt(i - 1);
        for (let j = 1; j <= len2; j++) {
            const cost = c1 === s2.charCodeAt(j - 1) ? 0 : 1;
            curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
        }
        const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[len2];
}

function buildPaylaterMasterIndex(masterList) {
    const byExact = new Map();
    const byCleanWp = new Map();
    const byAssy = new Map();
    const byWp = new Map();
    const byUid = new Map();
    const uniqueAssys = new Map();

    (masterList || []).forEach(m => {
        if (!m || !m.ASSY) return;
        const cleanA = superCleanAssy(m.ASSY);
        const exactW = String(m.WP || '').trim().toUpperCase();
        const cleanW = superCleanAssy(m.WP || '');
        if (m._uid) byUid.set(m._uid, m);

        const kExact = `${cleanA}|${exactW}`;
        if (!byExact.has(kExact)) byExact.set(kExact, []);
        byExact.get(kExact).push(m);

        const kCleanWp = `${cleanA}|${cleanW}`;
        if (!byCleanWp.has(kCleanWp)) byCleanWp.set(kCleanWp, []);
        byCleanWp.get(kCleanWp).push(m);

        if (!byAssy.has(cleanA)) byAssy.set(cleanA, []);
        byAssy.get(cleanA).push(m);

        if (exactW) {
            if (!byWp.has(exactW)) byWp.set(exactW, []);
            byWp.get(exactW).push(m);
        }

        if (!uniqueAssys.has(cleanA)) uniqueAssys.set(cleanA, m);
    });

    return {
        byExact,
        byCleanWp,
        byAssy,
        byWp,
        byUid,
        uniqueAssyKeys: Array.from(uniqueAssys.keys()),
        totalMaster: (masterList || []).length
    };
}

function pickBestMasterCandidate(candidates, qtyNum) {
    if (!candidates || candidates.length === 0) return null;
    if (candidates.length === 1) return candidates[0];
    const sorted = [...candidates].sort((a, b) => {
        const qA = parseFloat(a.QTY || 0) || 0;
        const qB = parseFloat(b.QTY || 0) || 0;
        const qDiffA = (qtyNum > 0) ? Math.abs(qA - qtyNum) : 0;
        const qDiffB = (qtyNum > 0) ? Math.abs(qB - qtyNum) : 0;
        if (qtyNum > 0 && qDiffA === 0 && qDiffB !== 0) return -1;
        if (qtyNum > 0 && qDiffB === 0 && qDiffA !== 0) return 1;
        const closedA = a._status === 'CLOSED' ? 0 : 1;
        const closedB = b._status === 'CLOSED' ? 0 : 1;
        if (closedA !== closedB) return closedA - closedB;
        return parseIndoDate(b.STWC || '') - parseIndoDate(a.STWC || '');
    });
    return sorted[0];
}

function formatMasterSuggestionText(m) {
    if (!m) return 'Periksa kembali penulisan Assy No & WP pada Google Sheet.';
    const st = normalizeMasterStatus(m._status);
    const ppLabel = st === 'CLOSED' ? 'CLOSED PP' : `${st} (Open WIP)`;
    return `Mungkin maksud anda Assy ${m.ASSY || '-'}, WP ${m.WP || '-'}, Qty ${m.QTY ?? 0}, Status PP ${ppLabel}, Periode ${m.PERIODE || '-'}, STWC ${m.STWC || '-'}, Line ${m.LINE || '-'}`;
}

function evaluatePaylaterMasterMatch(pyItem, masterIndex) {
    if (!masterIndex || masterIndex.totalMaster === 0) {
        return {
            match: null,
            isExact: false,
            isClosedInDb: false,
            dbStatusLabel: 'NO DB',
            anomalyReason: null,
            suggestionText: null
        };
    }

    const rawAssy = String(pyItem.rawAssy || pyItem.assy || '').trim();
    const rawWp = String(pyItem.rawWp || pyItem.wp || '').trim();
    const cleanA = superCleanAssy(rawAssy);
    const exactW = rawWp.toUpperCase();
    const cleanW = superCleanAssy(rawWp);
    const qtyNum = pyItem.qtyNum !== undefined ? pyItem.qtyNum : parsePaylaterQtyNum(pyItem.qty);

    // 1. Cocok Persis (Assy + WP identik)
    const exactMatches = masterIndex.byExact.get(`${cleanA}|${exactW}`);
    if (exactMatches && exactMatches.length > 0) {
        const best = pickBestMasterCandidate(exactMatches, qtyNum);
        const st = normalizeMasterStatus(best._status);
        return {
            match: best,
            isExact: true,
            isClosedInDb: best._status === 'CLOSED',
            dbStatusLabel: st,
            anomalyReason: null,
            suggestionText: null
        };
    }

    // 2. Assy sama & digit WP sama, namun beda separator (misal 09/11 vs 09-11)
    const cleanWpMatches = masterIndex.byCleanWp.get(`${cleanA}|${cleanW}`);
    if (cleanWpMatches && cleanWpMatches.length > 0) {
        const best = pickBestMasterCandidate(cleanWpMatches, qtyNum);
        const st = normalizeMasterStatus(best._status);
        return {
            match: best,
            isExact: false,
            isClosedInDb: best._status === 'CLOSED',
            dbStatusLabel: st,
            anomalyReason: `Format WP (${rawWp || '-'}) pada Assy ${rawAssy} berbeda dengan Database Bersih (${best.WP || '-'}).`,
            suggestionText: formatMasterSuggestionText(best)
        };
    }

    // 3. Assy sama persis, namun WP berbeda/keliru
    const sameAssyMatches = masterIndex.byAssy.get(cleanA);
    if (sameAssyMatches && sameAssyMatches.length > 0) {
        let best = sameAssyMatches[0];
        let bestScore = Infinity;
        sameAssyMatches.forEach(m => {
            const mWp = String(m.WP || '').trim().toUpperCase();
            const dWp = levenshteinDistance(exactW, mWp);
            const qDiff = qtyNum > 0 ? Math.abs((parseFloat(m.QTY || 0) || 0) - qtyNum) * 0.05 : 0;
            const score = dWp * 10 + qDiff;
            if (score < bestScore) { bestScore = score; best = m; }
        });
        return {
            match: null,
            isExact: false,
            isClosedInDb: false,
            dbStatusLabel: 'ANOMALY',
            anomalyReason: `WP "${rawWp || '-'}" untuk Assy ${rawAssy} tidak ditemukan di Database Bersih.`,
            suggestionText: formatMasterSuggestionText(best)
        };
    }

    // 4. WP sama, namun Assy No keliru 1-4 karakter
    const sameWpCandidates = masterIndex.byWp.get(exactW) || [];
    let bestCandidate = null;
    let bestDist = Infinity;
    for (let i = 0; i < sameWpCandidates.length; i++) {
        const m = sameWpCandidates[i];
        const mCleanA = superCleanAssy(m.ASSY);
        const dist = levenshteinDistance(cleanA, mCleanA);
        if (dist <= 4 && dist < bestDist) {
            bestDist = dist;
            bestCandidate = m;
        }
    }
    if (bestCandidate) {
        return {
            match: null,
            isExact: false,
            isClosedInDb: false,
            dbStatusLabel: 'ANOMALY',
            anomalyReason: `Assy "${rawAssy}" tidak ditemukan di WP ${rawWp} pada Database Bersih.`,
            suggestionText: formatMasterSuggestionText(bestCandidate)
        };
    }

    // 5. Pencarian fuzzy global di seluruh Master unik (jarak edit <= 3)
    if (cleanA.length >= 4) {
        let globalBestKey = null;
        let globalBestDist = 4; // max jarak edit = 3
        for (let i = 0; i < masterIndex.uniqueAssyKeys.length; i++) {
            const candKey = masterIndex.uniqueAssyKeys[i];
            if (Math.abs(candKey.length - cleanA.length) > 3) continue;
            const dist = levenshteinDistance(cleanA, candKey);
            if (dist < globalBestDist) {
                globalBestDist = dist;
                globalBestKey = candKey;
                if (dist === 1) break;
            }
        }
        if (globalBestKey) {
            const list = masterIndex.byAssy.get(globalBestKey) || [];
            const best = pickBestMasterCandidate(list, qtyNum);
            if (best) {
                return {
                    match: null,
                    isExact: false,
                    isClosedInDb: false,
                    dbStatusLabel: 'ANOMALY',
                    anomalyReason: `Assy "${rawAssy}" (WP: ${rawWp || '-'}) tidak ditemukan persis di Database Bersih.`,
                    suggestionText: formatMasterSuggestionText(best)
                };
            }
        }
    }

    return {
        match: null,
        isExact: false,
        isClosedInDb: false,
        dbStatusLabel: 'ANOMALY',
        anomalyReason: `Assy "${rawAssy}" dengan WP "${rawWp || '-'}" tidak ditemukan di Database Bersih.`,
        suggestionText: 'Periksa kembali penulisan Assy No & WP di Google Sheet atau pastikan Master/WIP sudah diupdate.'
    };
}

function renderPaylaterAnomalyBanner(anomalies) {
    const bannerEl = document.getElementById('paylater-anomaly-banner');
    if (!bannerEl) return;

    if (!anomalies || anomalies.length === 0) {
        bannerEl.classList.add('hidden');
        bannerEl.innerHTML = '';
        return;
    }

    const itemsHtml = anomalies.map((an, idx) => `
        <div class="bg-white/90 border border-amber-200 rounded-lg p-2.5 flex flex-col gap-1 shadow-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="bg-red-100 text-red-700 border border-red-200 px-1.5 py-0.5 rounded text-[9px] font-black">#${idx + 1}${an.sheetRow ? ` • Baris GSheet ${an.sheetRow}` : ''}</span>
                    <span class="font-mono font-black text-gray-800 text-[11px]">${escapeHtmlPaylater(an.rawAssy)} <span class="text-gray-400 font-normal">| WP:</span> ${escapeHtmlPaylater(an.rawWp || '-')} <span class="text-gray-400 font-normal">| Qty:</span> ${escapeHtmlPaylater(an.qty || '-')}</span>
                </div>
                <span class="text-[9px] font-bold text-gray-500">PIC: ${escapeHtmlPaylater(an.inputter || '-')} • Regist: ${escapeHtmlPaylater(an.tglRegist || '-')}</span>
            </div>
            <div class="text-[10px] text-red-700 font-semibold">${escapeHtmlPaylater(an.reason)}</div>
            <div class="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2 py-1 font-bold flex items-start gap-1.5">
                <i data-lucide="sparkles" class="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5"></i>
                <span>${escapeHtmlPaylater(an.suggestion)}</span>
            </div>
        </div>
    `).join('');

    bannerEl.innerHTML = `
        <div class="px-3.5 py-2.5 bg-amber-100/90 border-b border-amber-300 flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
                <div class="bg-amber-500 text-white p-1.5 rounded-lg shrink-0"><i data-lucide="alert-triangle" class="w-4 h-4"></i></div>
                <div>
                    <div class="text-xs font-black text-amber-950">Anomali Terdeteksi: ${anomalies.length} Data Assy / WP Tidak Cocok dengan Database Bersih</div>
                    <div class="text-[10px] text-amber-900 font-medium">Silakan perbaiki Assy No atau WP yang keliru langsung di Google Sheet sesuai saran di bawah, lalu klik tombol <strong>Sync GSheet</strong> kembali.</div>
                </div>
            </div>
            <a href="${PAYLATER_GSHEET_EDIT_URL}" target="_blank" rel="noopener noreferrer" class="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1.5 shadow-sm transition shrink-0">
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i> Buka GSheet untuk Perbaiki
            </a>
        </div>
        <div class="p-2.5 max-h-48 overflow-y-auto flex flex-col gap-2">
            ${itemsHtml}
        </div>
    `;
    bannerEl.classList.remove('hidden');
}

window.syncPaylaterFromGSheet = async function(options = {}) {
    const silent = Boolean(options && options.silent);
    const autoFromWip = Boolean(options && options.autoFromWip);
    if (!activeUserPin && !autoFromWip) {
        requireAccess(Object.keys(AUTH_PROFILES), () => window.syncPaylaterFromGSheet(options));
        return;
    }

    const btnEl = document.getElementById('btn-py-sync-gsheet');
    const origBtnHtml = btnEl ? btnEl.innerHTML : '';
    if (btnEl && !silent) {
        btnEl.disabled = true;
        btnEl.innerHTML = '<i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Syncing...';
        if (window.lucide) window.lucide.createIcons();
    }

    try {
        if (!silent) {
            showToast('Mengambil data Paylater terbaru dari Google Sheet...', 'info');
        }
        let csvText = '';
        let fetchError = null;
        for (const baseUrl of PAYLATER_GSHEET_CSV_URLS) {
            try {
                const sep = baseUrl.includes('?') ? '&' : '?';
                const resp = await fetch(`${baseUrl}${sep}cb=${Date.now()}`, { cache: 'no-store' });
                if (resp.ok) {
                    const txt = await resp.text();
                    if (txt && txt.includes('ASSY')) {
                        csvText = txt;
                        break;
                    }
                }
            } catch (err) {
                fetchError = err;
            }
        }

        if (!csvText) {
            throw fetchError || new Error('Gagal membaca CSV dari Google Sheet.');
        }

        const rows = parsePaylaterCsv(csvText);
        let headerRowIdx = -1;
        for (let r = 0; r < Math.min(rows.length, 15); r++) {
            const joined = rows[r].map(c => String(c || '').trim().toUpperCase()).join('|');
            if (joined.includes('TANGGAL REGIST') && joined.includes('ASSY')) {
                headerRowIdx = r;
                break;
            }
        }
        if (headerRowIdx === -1) headerRowIdx = 2;
        if (rows.length <= headerRowIdx + 1) {
            throw new Error('Header tabel Google Sheet tidak ditemukan.');
        }

        const headers = rows[headerRowIdx].map(h => String(h || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().toUpperCase());
        const findColIdx = (names, fallbackIdx) => {
            for (const nm of names) {
                const idx = headers.findIndex(h => h === nm || h.startsWith(nm));
                if (idx !== -1) return idx;
            }
            return fallbackIdx;
        };

        const colIdx = {
            tglRegist: findColIdx(['TANGGAL REGIST'], 0),
            assy: findColIdx(['ASSY'], 1),
            cct: findColIdx(['CCT'], 2),
            assyWp: findColIdx(['ASSY & WP'], 3),
            wp: findColIdx(['WP'], 4),
            qty: findColIdx(['QTY'], 5),
            lot: findColIdx(['LOT'], 6),
            totalCct: findColIdx(['TOTAL CCT'], 7),
            manPower: findColIdx(['MAN POWER'], 8),
            jenisProblem: findColIdx(['JENIS PROBLEM'], 10),
            partName: findColIdx(['PART NAME'], 11),
            partNo: findColIdx(['PART NO'], 12),
            statusMaterial: findColIdx(['STATUS MATERIAL'], 14),
            estimasiDorong: findColIdx(['ESTIMASI DORONG'], 17),
            status: findColIdx(['STATUS'], 18),
            remarks: findColIdx(['REMAKS', 'REMARKS'], 19),
            problem: findColIdx(['PROBLEM'], 20)
        };

        // Pastikan colIdx.status mengarah ke kolom S jika STATUS MATERIAL sempat terambil
        if (colIdx.status === colIdx.statusMaterial || colIdx.status < 15) {
            const exactStatusIdx = headers.findIndex((h, idx) => idx >= 15 && h === 'STATUS');
            colIdx.status = exactStatusIdx !== -1 ? exactStatusIdx : 18;
        }

        const existingGsheetByKey = new Map();
        const existingLegacyItems = [];
        const existingLegacyByAssyWp = new Map();
        (globalAssyPaylater || []).forEach(py => {
            if (!py) return;
            if (py.source === 'GSHEET' && py.gsheetKey) {
                existingGsheetByKey.set(py.gsheetKey, py);
            } else {
                existingLegacyItems.push(py);
                const lk = `${superCleanAssy(py.assy || py.rawAssy || '')}|${String(py.wp || py.rawWp || '').trim().toUpperCase()}`;
                if (!existingLegacyByAssyWp.has(lk)) existingLegacyByAssyWp.set(lk, py);
            }
        });

        const masterIndex = buildPaylaterMasterIndex(globalMasterData);
        const todayStr = getTodayDateStr();
        const occurrenceMap = new Map();
        const nextPaylaterList = [];
        const syncedCleanAssyWpSet = new Set();
        let openOrProgCount = 0;
        let newlyClosedCount = 0;
        let anomalyCount = 0;

        for (let r = headerRowIdx + 1; r < rows.length; r++) {
            const cols = rows[r];
            if (!cols || cols.length === 0) continue;

            const rawAssy = String(cols[colIdx.assy] || '').trim();
            if (!rawAssy) continue; // Lewati sub-baris lanjutan yang kosong kolom ASSY

            const rawWp = String(cols[colIdx.wp] || '').trim();
            const rawTglRegist = String(cols[colIdx.tglRegist] || '').trim();
            const rawQty = String(cols[colIdx.qty] || '').trim();
            const rawManPower = String(cols[colIdx.manPower] || '').trim();
            const rawEstDorong = String(cols[colIdx.estimasiDorong] || '').trim();
            const rawStatus = String(cols[colIdx.status] || '').trim().toUpperCase();
            const rawRemarks = String(cols[colIdx.remarks] || '').trim();
            const rawProblem = String(cols[colIdx.problem] || '').trim();
            const rawJenisProblem = String(cols[colIdx.jenisProblem] || '').trim();
            const rawPartName = String(cols[colIdx.partName] || '').trim();

            const cleanA = superCleanAssy(rawAssy);
            const wpUpper = rawWp.toUpperCase();
            const baseKey = `${cleanA}|${wpUpper}|${rawTglRegist.toUpperCase()}|${rawQty.toUpperCase()}|${rawManPower.toUpperCase()}`;
            const occ = (occurrenceMap.get(baseKey) || 0) + 1;
            occurrenceMap.set(baseKey, occ);
            const gsheetKey = `${baseKey}#${occ}`;

            const prevGsheetItem = existingGsheetByKey.get(gsheetKey) || null;
            const prevLegacyItem = existingLegacyByAssyWp.get(`${cleanA}|${wpUpper}`) || null;
            const isOpenOrProgress = rawStatus === 'OPEN' || rawStatus === 'ON PROGRESS' || rawStatus.startsWith('OPEN') || rawStatus.startsWith('ON PROGRESS');
            const isClosedInSheet = rawStatus === 'CLOSED';

            // Jaga agar baris yang sudah CLOSED di GSheet sebelum pelacakan dimulai TIDAK masuk ke tab Sudah Dorong.
            // Hanya baris yang sudah dilacak dari GSheet (source === 'GSHEET') yang akan masuk ke Sudah Dorong ketika berubah menjadi CLOSED.
            if (!isOpenOrProgress && !(prevGsheetItem && isClosedInSheet)) {
                continue;
            }

            let dorongDate = null;
            if (isClosedInSheet && prevGsheetItem) {
                if (prevGsheetItem.dorongDate) {
                    dorongDate = prevGsheetItem.dorongDate;
                } else {
                    dorongDate = todayStr;
                    newlyClosedCount++;
                }
            }
            if (isOpenOrProgress) openOrProgCount++;

            const qtyInfo = parsePaylaterQtyAndLot(rawQty);
            const qtyNum = qtyInfo.qtyNum;
            const matchEval = evaluatePaylaterMasterMatch({
                rawAssy,
                rawWp,
                qty: rawQty,
                qtyNum
            }, masterIndex);

            if (matchEval.anomalyReason) anomalyCount++;

            const matchedMaster = matchEval.match;
            const combinedRemarks = [rawRemarks, rawProblem].filter(Boolean).join(' — ');
            const inheritedRemarksLog = (prevGsheetItem && Array.isArray(prevGsheetItem.remarksLog))
                ? prevGsheetItem.remarksLog
                : ((prevLegacyItem && Array.isArray(prevLegacyItem.remarksLog)) ? prevLegacyItem.remarksLog : []);

            syncedCleanAssyWpSet.add(`${cleanA}|${wpUpper}`);
            if (matchedMaster) {
                syncedCleanAssyWpSet.add(`${superCleanAssy(matchedMaster.ASSY)}|${String(matchedMaster.WP || '').trim().toUpperCase()}`);
            }

            nextPaylaterList.push({
                id: prevGsheetItem ? prevGsheetItem.id : `${Date.now()}_${r}_${Math.random().toString(36).slice(2, 6)}`,
                source: 'GSHEET',
                gsheetKey: gsheetKey,
                sheetRow: r + 1,
                uid: matchedMaster ? matchedMaster._uid : '',
                assy: matchedMaster ? matchedMaster.ASSY : rawAssy,
                wp: matchedMaster ? matchedMaster.WP : rawWp,
                rawAssy: rawAssy,
                rawWp: rawWp,
                qty: rawQty || (matchedMaster ? String(matchedMaster.QTY ?? 0) : '0'),
                qtyNum: qtyNum || (matchedMaster ? (parseFloat(matchedMaster.QTY || 0) || 0) : 0),
                lotInitial: qtyInfo.lotInitial || '',
                lotRemark: qtyInfo.lotRemark || '',
                tglRegist: rawTglRegist || '-',
                scanoutDate: rawTglRegist || '-',
                estimasiDorong: rawEstDorong || '-',
                gsheetStatus: rawStatus,
                dorongDate: dorongDate,
                inputter: rawManPower || '-',
                remarks: combinedRemarks || rawJenisProblem || '',
                problem: rawProblem || '',
                jenisProblem: rawJenisProblem || '',
                partName: rawPartName || '',
                remarksLog: inheritedRemarksLog,
                syncedAt: todayStr,
                syncedBy: AUTH_PROFILES[activeUserPin] || 'User'
            });
        }

        // Pertahankan badge Py dari versi sebelumnya (LEGACY) yang belum tercakup oleh item GSheet baru,
        // namun ditandai legacyBadgeOnly agar tidak mengotori tabel Open/Sudah Dorong maupun double-count KPI.
        existingLegacyItems.forEach(leg => {
            const legKey = `${superCleanAssy(leg.assy || leg.rawAssy || '')}|${String(leg.wp || leg.rawWp || '').trim().toUpperCase()}`;
            if (!syncedCleanAssyWpSet.has(legKey)) {
                nextPaylaterList.push({
                    ...leg,
                    source: 'LEGACY',
                    legacyBadgeOnly: true
                });
            }
        });

        const nowSyncLabel = new Date().toLocaleString('id-ID', {
            day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        }) + ` (${AUTH_PROFILES[activeUserPin] || 'User'})`;

        globalAssyPaylater = nextPaylaterList;
        window.paylaterLastSyncText = nowSyncLabel;
        safeSetText('py-last-sync-info', `Sync GSheet: ${nowSyncLabel}`);
        try { localStorage.setItem('ewip_paylater_last_sync', nowSyncLabel); } catch (e) {}

        await saveDB('assy_paylater', globalAssyPaylater, null, 'Data Paylater disinkronkan dari GSheet');
        await saveDB('paylater_last_sync', nowSyncLabel, null, 'Waktu Sync GSheet Paylater diperbarui');

        renderPaylaterTable();
        if (!document.getElementById('view-overview')?.classList.contains('hidden')) renderOverviewDashboard();
        if (!document.getElementById('view-control')?.classList.contains('hidden')) renderControlOutstanding(true);

        const msgParts = [`${openOrProgCount} Open/On Progress`];
        if (newlyClosedCount > 0) msgParts.push(`${newlyClosedCount} baru Closed (Dorong)`);
        if (anomalyCount > 0) msgParts.push(`${anomalyCount} anomali terdeteksi`);
        if (!silent) {
            showToast(`Sync GSheet Paylater selesai: ${msgParts.join(', ')}.`, anomalyCount > 0 ? 'warning' : 'success');
        } else if (autoFromWip) {
            showToast(`Auto-Sync GSheet selesai (${msgParts.join(', ')}).`, 'success');
        }
    } catch (err) {
        console.error('GSheet Paylater sync failed:', err);
        if (!silent) {
            showToast(`Gagal Sync GSheet Paylater: ${err.message || 'Cek koneksi/akses GSheet'}`, 'error');
        }
    } finally {
        if (btnEl && !silent) {
            btnEl.disabled = false;
            btnEl.innerHTML = origBtnHtml;
            window.refreshLucideIcons(btnEl);
        }
    }
};

window.activePaylaterSubTab = window.activePaylaterSubTab || 'open';

window.switchPaylaterSubTab = function(subTab) {
    window.activePaylaterSubTab = subTab === 'closed' ? 'closed' : 'open';
    const isClosed = window.activePaylaterSubTab === 'closed';

    const openWrap = document.getElementById('paylater-open-table-wrap');
    const closedWrap = document.getElementById('paylater-closed-table-wrap');
    if (openWrap) openWrap.classList.toggle('hidden', isClosed);
    if (closedWrap) closedWrap.classList.toggle('hidden', !isClosed);

    const btnOpen = document.getElementById('btn-py-subtab-open');
    const btnClosed = document.getElementById('btn-py-subtab-closed');
    const cntOpen = document.getElementById('py-subtab-open-count');
    const cntClosed = document.getElementById('py-subtab-closed-count');

    if (btnOpen) {
        btnOpen.className = !isClosed
            ? 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-2 transition bg-purple-600 text-white shadow-sm'
            : 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-2 transition bg-white text-gray-600 hover:bg-purple-50 hover:text-purple-700 border border-gray-200';
    }
    if (cntOpen) {
        cntOpen.className = !isClosed
            ? 'px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-white/20 text-white'
            : 'px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-purple-100 text-purple-700';
    }
    if (btnClosed) {
        btnClosed.className = isClosed
            ? 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-2 transition bg-emerald-600 text-white shadow-sm'
            : 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-2 transition bg-white text-gray-600 hover:bg-emerald-50 hover:text-emerald-700 border border-gray-200';
    }
    if (cntClosed) {
        cntClosed.className = isClosed
            ? 'px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-white/20 text-white'
            : 'px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-emerald-100 text-emerald-700';
    }

    safeSetText('py-subtab-hint', isClosed
        ? 'Menampilkan Assy yang berubah CLOSED di Google Sheet sejak hari ini'
        : 'Menampilkan data Open / On Progress dari Google Sheet');

    renderPaylaterTable();
};

function getPaylaterPartitionedLists() {
    const all = Array.isArray(globalAssyPaylater) ? globalAssyPaylater : [];
    const openRows = all.filter(r => r && !r.legacyBadgeOnly && r.dorongDate === null);
    const closedRows = all.filter(r => r && r.source === 'GSHEET' && r.dorongDate !== null);
    return { openRows, closedRows };
}

window.renderPaylaterTable = function() {
    const isClosedTab = window.activePaylaterSubTab === 'closed';
    const openWrap = document.getElementById('paylater-open-table-wrap');
    const closedWrap = document.getElementById('paylater-closed-table-wrap');
    if (openWrap) openWrap.classList.toggle('hidden', isClosedTab);
    if (closedWrap) closedWrap.classList.toggle('hidden', !isClosedTab);

    const { openRows, closedRows } = getPaylaterPartitionedLists();

    const masterIndex = buildPaylaterMasterIndex(globalMasterData);
    const evalCache = new Map();
    const getEval = (r) => {
        if (!evalCache.has(r.id)) {
            evalCache.set(r.id, evaluatePaylaterMasterMatch(r, masterIndex));
        }
        return evalCache.get(r.id);
    };

    let countOpenTrue = 0;
    let countWipCnd = 0;
    const anomalies = [];

    openRows.forEach(r => {
        const ev = getEval(r);
        if (ev.match && ev.isClosedInDb) countOpenTrue++;
        else if (ev.match && !ev.isClosedInDb) countWipCnd++;
        if (ev.anomalyReason) {
            anomalies.push({
                id: r.id,
                sheetRow: r.sheetRow || null,
                rawAssy: r.rawAssy || r.assy || '-',
                rawWp: r.rawWp || r.wp || '-',
                qty: r.qty || '-',
                inputter: r.inputter || '-',
                tglRegist: r.tglRegist || r.scanoutDate || '-',
                reason: ev.anomalyReason,
                suggestion: ev.suggestionText || ''
            });
        }
    });

    const countClosed = closedRows.length;
    safeSetText('py-count-open', `Belum Dorong: ${countOpenTrue}`);
    safeSetText('py-count-closed', `Sudah Dorong: ${countClosed}`);
    safeSetText('py-subtab-open-count', String(openRows.length));
    safeSetText('py-subtab-closed-count', String(countClosed));
    const wipCndPill = document.getElementById('py-count-wip-cnd');
    if (wipCndPill) {
        wipCndPill.textContent = `Masih CND di WIP: ${countWipCnd}`;
        wipCndPill.classList.toggle('hidden', countWipCnd === 0);
    }

    if (isClosedTab) {
        const bannerEl = document.getElementById('paylater-anomaly-banner');
        if (bannerEl) { bannerEl.classList.add('hidden'); bannerEl.innerHTML = ''; }
    } else {
        renderPaylaterAnomalyBanner(anomalies);
    }
    if (typeof updatePaylaterSummaryDashboard === 'function') updatePaylaterSummaryDashboard(masterIndex, evalCache);

    const buildRowsHtml = (list, filterAssy, filterWp, emptyMsg) => {
        let activePy = [...list];
        if (filterAssy) {
            activePy = activePy.filter(r =>
                String(r.assy || '').toUpperCase().includes(filterAssy) ||
                String(r.rawAssy || '').toUpperCase().includes(filterAssy)
            );
        }
        if (filterWp) {
            activePy = activePy.filter(r =>
                String(r.wp || '').toUpperCase().includes(filterWp) ||
                String(r.rawWp || '').toUpperCase().includes(filterWp)
            );
        }

        if (activePy.length === 0) {
            return `<tr><td colspan="8" class="text-center p-8 text-gray-400 font-medium">${emptyMsg}</td></tr>`;
        }

        activePy.sort((a, b) => {
            const msB = parsePaylaterDateToMs(isClosedTab ? (b.dorongDate || b.tglRegist) : (b.tglRegist || b.scanoutDate)) || 0;
            const msA = parsePaylaterDateToMs(isClosedTab ? (a.dorongDate || a.tglRegist) : (a.tglRegist || a.scanoutDate)) || 0;
            return msB - msA;
        });

        let html = '';
        activePy.forEach(r => {
            const ev = getEval(r);
            const mMatch = ev.match;
            const dispAssy = (mMatch && mMatch.ASSY) ? mMatch.ASSY : (r.rawAssy || r.assy || '-');
            const dispWp = (mMatch && mMatch.WP) ? mMatch.WP : (r.rawWp || r.wp || '-');
            const dispQty = (r.qty !== undefined && r.qty !== '') ? r.qty : (mMatch ? (mMatch.QTY || 0) : 0);
            const regStr = r.tglRegist || r.scanoutDate || '-';
            const estStr = r.estimasiDorong || '-';

            let bgRow = 'hover:bg-purple-50 transition border-b border-gray-100';
            let statusPyHtml = '';

            if (r.dorongDate !== null) {
                bgRow = 'bg-emerald-50/20 hover:bg-emerald-50/60 transition border-b border-gray-100';
                statusPyHtml = `
                    <div class="inline-flex flex-col items-center gap-1">
                        <span class="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded font-bold shadow-sm border border-emerald-200">DORONG</span>
                        <span class="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-mono font-bold text-[9px] border border-emerald-200">Didorong: ${escapeHtmlPaylater(r.dorongDate)}</span>
                    </div>`;
            } else if (ev.anomalyReason) {
                bgRow = 'bg-amber-50/70 hover:bg-amber-100/70 transition border-b border-amber-200';
                const wipTag = (mMatch && !ev.isClosedInDb)
                    ? `<span class="text-[8px] font-bold text-amber-800">Status ${escapeHtmlPaylater(ev.dbStatusLabel)} di WIP</span>`
                    : '';
                statusPyHtml = `
                    <div class="inline-flex flex-col items-center gap-1">
                        <span class="bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold shadow-sm border border-red-200">ANOMALI DB</span>
                        ${wipTag}
                    </div>`;
            } else if (mMatch && !ev.isClosedInDb) {
                bgRow = 'bg-amber-50/40 hover:bg-amber-50 transition border-b border-gray-100';
                statusPyHtml = `
                    <div class="inline-flex flex-col items-center gap-1">
                        <span class="bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-bold shadow-sm border border-amber-300">Status ${escapeHtmlPaylater(ev.dbStatusLabel)} di WIP</span>
                        <span class="text-[8px] font-bold text-gray-500">GSheet: ${escapeHtmlPaylater(r.gsheetStatus || 'OPEN')}</span>
                    </div>`;
            } else {
                const subTag = (r.gsheetStatus && r.gsheetStatus !== 'OPEN')
                    ? `<span class="text-[8px] font-bold text-purple-600">${escapeHtmlPaylater(r.gsheetStatus)}</span>`
                    : '';
                statusPyHtml = `
                    <div class="inline-flex flex-col items-center gap-1">
                        <span class="bg-purple-200 text-purple-800 px-2 py-0.5 rounded font-bold shadow-sm border border-purple-300">BELUM DORONG</span>
                        ${subTag}
                    </div>`;
            }

            let lotTagHtml = r.lotInitial
                ? `<span class="inline-block bg-purple-100 text-purple-800 border border-purple-200 px-1.5 py-0.2 rounded font-extrabold text-[8px] mr-1">Lot : ${escapeHtmlPaylater(r.lotInitial)}</span>`
                : '';

            let chatLogHtml = '';
            if (r.remarksLog && r.remarksLog.length > 0) {
                let lastChat = r.remarksLog[r.remarksLog.length - 1];
                chatLogHtml = `${lotTagHtml}<div class="font-bold text-purple-700 leading-tight inline">${escapeHtmlPaylater(lastChat.sender)}:</div><div class="truncate w-full text-gray-600">${escapeHtmlPaylater(lastChat.message)}</div>`;
                if (r.remarksLog.length > 1) {
                    chatLogHtml += `<div class="text-[8px] text-purple-500 mt-0.5 font-bold">+ ${r.remarksLog.length - 1} balasan lainnya</div>`;
                }
            } else if (r.remarks) {
                chatLogHtml = `${lotTagHtml}<div class="truncate w-full text-gray-700" title="${escapeHtmlPaylater(r.remarks)}">${escapeHtmlPaylater(r.remarks)}</div>`;
            } else if (r.problem) {
                chatLogHtml = `${lotTagHtml}<div class="truncate w-full text-gray-700" title="${escapeHtmlPaylater(r.problem)}">${escapeHtmlPaylater(r.problem)}</div>`;
            } else if (lotTagHtml) {
                chatLogHtml = lotTagHtml;
            } else {
                chatLogHtml = '<span class="text-gray-400 italic">-</span>';
            }

            html += `
            <tr class="${bgRow} cursor-pointer" onclick="openPaylaterDetailModal('${escapeHtmlPaylater(r.id)}')" title="Klik baris ini untuk melihat detail Paylater">
                <td class="p-2 text-center align-middle">${statusPyHtml}</td>
                <td class="p-2 text-center font-bold text-gray-700 align-middle">${escapeHtmlPaylater(regStr)}</td>
                <td class="p-2 text-center font-bold ${estStr !== '-' ? 'text-indigo-700' : 'text-gray-400'} align-middle">${escapeHtmlPaylater(estStr)}</td>
                <td class="p-2 font-black text-gray-800 align-middle">
                    ${escapeHtmlPaylater(dispAssy)}
                    ${ev.anomalyReason ? '<span class="ml-1 inline-block text-[8px] bg-red-100 text-red-700 px-1 py-0.2 rounded border border-red-200 font-bold">Cek GSheet</span>' : ''}
                </td>
                <td class="p-2 text-center font-mono text-gray-700 align-middle">${escapeHtmlPaylater(dispWp)}</td>
                <td class="p-2 text-right font-bold text-indigo-700 align-middle font-mono">${escapeHtmlPaylater(dispQty)}</td>
                <td class="p-2 text-[9px] align-middle max-w-[220px] overflow-hidden leading-tight">${chatLogHtml}</td>
                <td class="p-2 text-center align-middle"><span class="bg-gray-100 text-gray-700 border border-gray-200 px-2 py-0.5 rounded font-bold text-[8px] whitespace-nowrap"><i data-lucide="user" class="w-3 h-3 inline mr-0.5"></i> ${escapeHtmlPaylater(r.inputter || '-')}</span></td>
            </tr>`;
        });
        return html;
    };

    const filterAssyOpen = document.getElementById('filter-py-assy') ? document.getElementById('filter-py-assy').value.toUpperCase() : '';
    const filterWpOpen = document.getElementById('filter-py-wp') ? document.getElementById('filter-py-wp').value.toUpperCase() : '';
    const filterAssyClosed = document.getElementById('filter-py-assy-closed') ? document.getElementById('filter-py-assy-closed').value.toUpperCase() : '';
    const filterWpClosed = document.getElementById('filter-py-wp-closed') ? document.getElementById('filter-py-wp-closed').value.toUpperCase() : '';

    safeSetHTML('paylater-table-open-body', buildRowsHtml(
        openRows,
        filterAssyOpen,
        filterWpOpen,
        'Data Paylater (Belum Dorong) kosong / Tidak ada yang cocok dengan filter. Klik Sync GSheet (setelah login) untuk menarik data dari Google Sheet.'
    ));
    safeSetHTML('paylater-table-closed-body', buildRowsHtml(
        closedRows,
        filterAssyClosed,
        filterWpClosed,
        'Belum ada data di tab Sudah Dorong. Assy akan tercatat di sini mulai hari ini ketika statusnya berubah menjadi CLOSED di Google Sheet.'
    ));
    window.refreshLucideIcons(document.getElementById('view-paylater'));
};

window.openPaylaterDetailModal = function(id, options = {}) {
    let py = globalAssyPaylater.find(x => String(x.id) === String(id));
    if (!py) return;

    window.activePaylaterDetailModalId = String(id);
    let savedDraft = '';
    if (options && options.preserveInput) {
        const existingInp = document.getElementById('py-reply-input');
        if (existingInp) savedDraft = existingInp.value || '';
    }

    const masterIndex = buildPaylaterMasterIndex(globalMasterData);
    const ev = evaluatePaylaterMasterMatch(py, masterIndex);
    const mMatch = ev.match;
    const dispAssy = (mMatch && mMatch.ASSY) ? mMatch.ASSY : (py.rawAssy || py.assy || '-');
    const dispWp = (mMatch && mMatch.WP) ? mMatch.WP : (py.rawWp || py.wp || '-');
    const dispQty = (py.qty !== undefined && py.qty !== '') ? py.qty : (mMatch ? (mMatch.QTY || 0) : 0);
    const regStr = py.tglRegist || py.scanoutDate || '-';
    const estStr = py.estimasiDorong || '-';

    let isDorong = py.dorongDate !== null;
    let statusBadge = '';
    if (isDorong) {
        statusBadge = `<div class="flex flex-col items-end gap-1">
            <span class="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-lg font-black border border-emerald-200 text-xs">DORONG</span>
            <span class="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-mono font-bold text-[10px] border border-emerald-200">Didorong: ${escapeHtmlPaylater(py.dorongDate)}</span>
        </div>`;
    } else if (mMatch && !ev.isClosedInDb) {
        statusBadge = `<span class="bg-amber-100 text-amber-800 px-3 py-1 rounded-lg font-black border border-amber-300 text-xs">Status ${escapeHtmlPaylater(ev.dbStatusLabel)} di WIP</span>`;
    } else if (ev.anomalyReason) {
        statusBadge = `<span class="bg-red-100 text-red-700 px-3 py-1 rounded-lg font-black border border-red-200 text-xs">ANOMALI DATABASE</span>`;
    } else {
        statusBadge = `<span class="bg-purple-100 text-purple-700 px-3 py-1 rounded-lg font-black border border-purple-200 animate-pulse text-xs">BELUM DORONG</span>`;
    }

    const anomalyCardHtml = ev.anomalyReason ? `
        <div class="mb-4 bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs">
            <div class="font-black text-amber-900 flex items-center gap-1.5 mb-1"><i data-lucide="alert-triangle" class="w-4 h-4 text-amber-600"></i> Anomali Terdeteksi</div>
            <p class="text-[11px] text-red-700 font-semibold mb-1.5">${escapeHtmlPaylater(ev.anomalyReason)}</p>
            <div class="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2 font-bold mb-2">${escapeHtmlPaylater(ev.suggestionText || '')}</div>
            <a href="${PAYLATER_GSHEET_EDIT_URL}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold shadow-sm transition">
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i> Buka & Perbaiki di GSheet
            </a>
        </div>` : '';

    let chatHistoryHtml = '';
    let logs = py.remarksLog || [];
    if (logs.length === 0 && py.remarks) {
        logs = [{ sender: py.inputter || 'GSheet', message: py.remarks, time: regStr }];
    }

    if (logs.length === 0 && !py.lotInitial) {
        chatHistoryHtml = '<div class="text-center text-xs text-gray-400 italic py-4">Belum ada catatan tambahan.</div>';
    } else {
        if (py.lotInitial) {
            chatHistoryHtml += `<div class="mb-2 bg-purple-50 border border-purple-200 text-purple-800 px-3 py-1.5 rounded-lg text-xs font-extrabold">Lot : ${escapeHtmlPaylater(py.lotInitial)} (Berlaku untuk keseluruhan Assy ${escapeHtmlPaylater(dispAssy)})</div>`;
        }
        logs.forEach(log => {
            let isMe = activeUserPin && AUTH_PROFILES[activeUserPin] === log.sender;
            let alignClass = isMe ? 'items-end' : 'items-start';
            let bgClass = isMe ? 'bg-purple-100 border-purple-200' : 'bg-white border-gray-200';
            let nameColor = isMe ? 'text-purple-700' : 'text-gray-700';

            chatHistoryHtml += `
            <div class="flex flex-col ${alignClass} mb-3 w-full">
                <span class="text-[9px] font-black ${nameColor} mb-0.5 px-1">${escapeHtmlPaylater(log.sender)} <span class="font-normal text-gray-400 ml-1">${escapeHtmlPaylater(log.time || '')}</span></span>
                <div class="${bgClass} border px-3 py-2 rounded-xl text-xs text-gray-800 max-w-[85%] whitespace-pre-wrap shadow-sm">${escapeHtmlPaylater(log.message)}</div>
            </div>`;
        });
    }

    let chatInputHtml = '';
    if (activeUserPin) {
        chatInputHtml = `
            <input type="text" id="py-reply-input" placeholder="Tambahkan remarks/catatan..." class="flex-1 text-xs border border-gray-300 rounded-lg px-3 py-2 outline-none focus:border-purple-500 shadow-inner" onkeydown="if(event.key === 'Enter') sendPaylaterReply('${escapeHtmlPaylater(py.id)}')">
            <button onclick="sendPaylaterReply('${escapeHtmlPaylater(py.id)}')" class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm"><i data-lucide="send" class="w-3 h-3"></i> Kirim</button>
        `;
    } else {
        chatInputHtml = `<div class="w-full text-center text-[10px] text-gray-400 font-semibold py-1.5">Mode Spectator (Read-Only) — Login untuk menambahkan remarks.</div>`;
    }

    let html = `
        <div class="flex justify-between items-start mb-4 gap-3">
            <div>
                <h2 class="text-2xl font-black text-gray-800">${escapeHtmlPaylater(dispAssy)}</h2>
                <p class="text-sm font-bold text-gray-500 mt-1">WP: <span class="text-indigo-600 font-mono">${escapeHtmlPaylater(dispWp)}</span> <span class="mx-2">|</span> Qty: <span class="text-indigo-700 font-mono">${escapeHtmlPaylater(dispQty)}</span>${py.lotInitial ? ` <span class="ml-2 bg-purple-100 text-purple-800 border border-purple-200 px-2 py-0.5 rounded text-xs font-extrabold">Lot : ${escapeHtmlPaylater(py.lotInitial)}</span>` : ''}</p>
            </div>
            ${statusBadge}
        </div>

        ${anomalyCardHtml}

        <div class="grid grid-cols-2 gap-3 mb-5">
            <div class="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <span class="text-[10px] uppercase font-bold text-gray-400 block mb-1">Tanggal Regist</span>
                <strong class="text-sm text-gray-800">${escapeHtmlPaylater(regStr)}</strong>
            </div>
            <div class="bg-gray-50 p-3.5 rounded-xl border border-gray-200">
                <span class="text-[10px] uppercase font-bold text-gray-400 block mb-1">Estimasi Dorong</span>
                <strong class="text-sm text-indigo-700">${escapeHtmlPaylater(estStr)}</strong>
            </div>
            <div class="bg-blue-50 p-3.5 rounded-xl border border-blue-200">
                <span class="text-[10px] uppercase font-bold text-blue-600 block mb-1">PIC Input (Man Power)</span>
                <strong class="text-xs text-blue-900 flex items-center gap-1.5"><i data-lucide="user" class="w-3.5 h-3.5"></i> ${escapeHtmlPaylater(py.inputter || '-')}</strong>
            </div>
            <div class="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                <span class="text-[10px] uppercase font-bold text-emerald-600 block mb-1">Tanggal Didorong (Closed GSheet)</span>
                <strong class="text-xs text-emerald-900 flex items-center gap-1.5"><i data-lucide="calendar-check" class="w-3.5 h-3.5"></i> ${escapeHtmlPaylater(py.dorongDate || 'Belum Didorong')}</strong>
            </div>
        </div>

        <div class="mb-5">
            <span class="text-[10px] uppercase font-bold text-purple-600 flex items-center gap-1 mb-2"><i data-lucide="messages-square" class="w-3.5 h-3.5"></i> Log Interaksi & Remarks Paylater</span>
            <div class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm flex flex-col">
                <div class="p-4 max-h-48 overflow-y-auto bg-gray-50/50 flex flex-col" id="py-detail-chat-box">
                    ${chatHistoryHtml}
                </div>
                <div class="p-2 border-t border-gray-200 bg-white flex gap-2 w-full" id="py-detail-chat-input-area">
                    ${chatInputHtml}
                </div>
            </div>
        </div>

        <div class="flex justify-between items-center pt-4 mt-2 border-t border-gray-200 w-full">
            <a href="${PAYLATER_GSHEET_EDIT_URL}" target="_blank" rel="noopener noreferrer" class="text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-3.5 py-2 rounded-lg font-bold text-xs transition flex items-center gap-1.5 border border-purple-200">
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i> Buka GSheet
            </a>
            <button onclick="closePaylaterDetailModal()" class="text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-5 py-2 rounded-lg font-bold text-xs transition shadow-sm border border-gray-200">Tutup</button>
        </div>
    `;
    document.getElementById('paylater-detail-content').innerHTML = html;
    if (savedDraft) {
        const restoredInp = document.getElementById('py-reply-input');
        if (restoredInp) restoredInp.value = savedDraft;
    }
    if (window.lucide) lucide.createIcons();
    document.getElementById('paylater-detail-modal').classList.remove('hidden');
    setTimeout(() => { let cb = document.getElementById('py-detail-chat-box'); if(cb) cb.scrollTop = cb.scrollHeight; }, 50);
};
window.refreshOpenPaylaterDetailModalRealtime = function() {
    const modal = document.getElementById('paylater-detail-modal');
    const id = window.activePaylaterDetailModalId;
    if (!modal || modal.classList.contains('hidden') || !id) return;
    const py = globalAssyPaylater.find(x => String(x.id) === String(id));
    if (!py) {
        window.closePaylaterDetailModal();
        return;
    }
    window.openPaylaterDetailModal(id, { preserveInput: true });
};
window.closePaylaterDetailModal = function() {
    window.activePaylaterDetailModalId = null;
    document.getElementById('paylater-detail-modal').classList.add('hidden');
};

window.sendPaylaterReply = async function(id) {
    let inputEl = document.getElementById('py-reply-input');
    let msg = inputEl.value.trim();
    if (!msg) return;

    if (!activeUserPin) {
        showToast("Silakan klik Gembok Kunci/Login terlebih dahulu.", "warning"); return;
    }

    let senderName = AUTH_PROFILES[activeUserPin] || 'Unknown';
    let item = globalAssyPaylater.find(x => String(x.id) === String(id));
    
    if (item) {
        if (!item.remarksLog) item.remarksLog = [];
        if (item.remarksLog.length === 0 && item.remarks) {
            item.remarksLog.push({ sender: item.inputter || 'GSheet', message: item.remarks, time: item.tglRegist || item.scanoutDate });
            item.remarks = ''; 
        }
        
        let now = new Date();
        let timeStr = now.toLocaleDateString('id-ID', {day:'numeric', month:'short'}) + ' ' + now.toLocaleTimeString('id-ID', {hour:'2-digit', minute:'2-digit'});
        
        let newLog = { sender: senderName, message: msg, time: timeStr };
        item.remarksLog.push(newLog);
        
        let chatBox = document.getElementById('py-detail-chat-box');
        if (chatBox) {
            let emptyMsg = chatBox.querySelector('.text-center.italic');
            if (emptyMsg) emptyMsg.remove();
            
            let tempId = `temp-chat-py-${now.getTime()}`;
            let bubbleHtml = `
            <div class="flex flex-col items-end mb-3 w-full animate-pulse" id="${tempId}">
                <span class="text-[9px] font-black text-purple-700 mb-0.5 px-1">${escapeHtmlPaylater(newLog.sender)} <span class="font-normal text-amber-500 ml-1">Mengirim... <i data-lucide="loader-2" class="w-3 h-3 inline animate-spin"></i></span></span>
                <div class="bg-purple-100 border-purple-200 border px-3 py-2 rounded-xl text-xs text-gray-800 max-w-[85%] whitespace-pre-wrap shadow-sm">${escapeHtmlPaylater(newLog.message)}</div>
            </div>`;
            
            chatBox.insertAdjacentHTML('beforeend', bubbleHtml);
            chatBox.scrollTop = chatBox.scrollHeight;
            if (window.lucide) lucide.createIcons();
        }
        
        inputEl.value = '';
        inputEl.disabled = true;

        try {
            await saveDB('assy_paylater', globalAssyPaylater, null, 'Remark Paylater diperbarui');
            openPaylaterDetailModal(id);
            renderPaylaterTable();
        } catch(e) {
            showToast('Koneksi terputus! Gagal mengirim pesan.', 'error');
            inputEl.disabled = false;
            item.remarksLog.pop(); 
            let tempBubble = document.getElementById(`temp-chat-py-${now.getTime()}`);
            if(tempBubble) tempBubble.remove();
        }
    }
};

window.exportPaylaterToExcel = function() {
    const isClosedTab = window.activePaylaterSubTab === 'closed';
    const { openRows, closedRows } = getPaylaterPartitionedLists();
    let filterAssy = isClosedTab
        ? (document.getElementById('filter-py-assy-closed') ? document.getElementById('filter-py-assy-closed').value.toUpperCase() : '')
        : (document.getElementById('filter-py-assy') ? document.getElementById('filter-py-assy').value.toUpperCase() : '');
    let filterWp = isClosedTab
        ? (document.getElementById('filter-py-wp-closed') ? document.getElementById('filter-py-wp-closed').value.toUpperCase() : '')
        : (document.getElementById('filter-py-wp') ? document.getElementById('filter-py-wp').value.toUpperCase() : '');

    let activePy = [...(isClosedTab ? closedRows : openRows)];
    if (filterAssy) {
        activePy = activePy.filter(r =>
            String(r.assy || '').toUpperCase().includes(filterAssy) ||
            String(r.rawAssy || '').toUpperCase().includes(filterAssy)
        );
    }
    if (filterWp) {
        activePy = activePy.filter(r =>
            String(r.wp || '').toUpperCase().includes(filterWp) ||
            String(r.rawWp || '').toUpperCase().includes(filterWp)
        );
    }

    if(activePy.length === 0) { 
        showToast("Tidak ada data Paylater pada subtab saat ini.", "warning"); return; 
    }

    setLoaderState('Menyiapkan Export...', 'Menyusun Data Assy Paylater', 50, '');
    document.getElementById('loading-overlay').classList.remove('hidden');

    setTimeout(() => {
        try {
            const masterIndex = buildPaylaterMasterIndex(globalMasterData);
            let wb = XLSX.utils.book_new();
            let sorted = [...activePy].sort((a,b) => {
                const msB = parsePaylaterDateToMs(isClosedTab ? (b.dorongDate || b.tglRegist) : (b.tglRegist || b.scanoutDate)) || 0;
                const msA = parsePaylaterDateToMs(isClosedTab ? (a.dorongDate || a.tglRegist) : (a.tglRegist || a.scanoutDate)) || 0;
                return msB - msA;
            });

            let exportData = sorted.map(r => {
                const ev = evaluatePaylaterMasterMatch(r, masterIndex);
                const mMatch = ev.match;
                const dispAssy = (mMatch && mMatch.ASSY) ? mMatch.ASSY : (r.rawAssy || r.assy || '-');
                const dispWp = (mMatch && mMatch.WP) ? mMatch.WP : (r.rawWp || r.wp || '-');
                const dispQty = (r.qty !== undefined && r.qty !== '') ? r.qty : (mMatch ? (mMatch.QTY || 0) : 0);

                let statusPy = '';
                if (r.dorongDate !== null) statusPy = `DORONG (${r.dorongDate})`;
                else if (ev.anomalyReason) statusPy = 'ANOMALI DATABASE';
                else if (mMatch && !ev.isClosedInDb) statusPy = `Status ${ev.dbStatusLabel} di WIP`;
                else statusPy = 'BELUM DORONG (AKTIF)';

                let regMs = parsePaylaterDateToMs(r.tglRegist || r.scanoutDate);
                let endMs = r.dorongDate !== null ? parsePaylaterDateToMs(r.dorongDate) : Date.now();
                let dayCount = (!isNaN(regMs) && !isNaN(endMs)) ? Math.max(1, Math.ceil(Math.abs(endMs - regMs) / 86400000)) : 1;

                const lotTxt = r.lotInitial ? `Lot : ${r.lotInitial}` : '';
                const rawMsg = r.remarksLog && r.remarksLog.length > 0 ? r.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ') : (r.remarks || r.problem || '');
                const fullRemarks = [lotTxt, rawMsg].filter(Boolean).join(' - ') || '-';

                return {
                    "STATUS PAYLATER": statusPy,
                    "TGL DIDORONG": r.dorongDate || '-',
                    "TERTAHAN (HARI)": dayCount,
                    "TGL REGIST": r.tglRegist || r.scanoutDate || '-',
                    "ESTIMASI DORONG": r.estimasiDorong || '-',
                    "ASSY NO": dispAssy,
                    "WP": dispWp,
                    "QTY": dispQty,
                    "REMARKS": fullRemarks,
                    "PIC INPUT (MAN POWER)": r.inputter || '-'
                };
            });

            let ws = XLSX.utils.json_to_sheet(exportData);
            XLSX.utils.book_append_sheet(wb, ws, isClosedTab ? "PAYLATER_SUDAH_DORONG" : "PAYLATER_BELUM_DORONG");

            XLSX.writeFile(wb, `Daftar_Paylater_${isClosedTab ? 'Sudah_Dorong' : 'Belum_Dorong'}_${getTodayDateStr()}.xlsx`);
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Data List Paylater berhasil di-export!", "success");
        } catch(e) {
            document.getElementById('loading-overlay').classList.add('hidden');
            showToast("Gagal mengekspor file Excel.", "error");
        }
    }, 500);
};
// ==========================================
// 10. TREND FIFO DAILY (CHART + HORIZONTAL 7-DAY-UPFRONT TABLE)
// ==========================================
let fifoDailyCachedSeries = [];
let fifoDailyObserversBound = false;

function formatDateKeyLocal(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function parseDateKeyLocal(dateKey) {
    if (!dateKey || typeof dateKey !== 'string') return null;
    const parts = dateKey.split('-');
    if (parts.length !== 3) return null;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
    return new Date(y, m - 1, d);
}

function buildContinuousDailySeries() {
    const todayStr = getWipCycleDateStr();
    const todayDate = parseDateKeyLocal(todayStr) || new Date();
    todayDate.setHours(0, 0, 0, 0);

    const historyMap = new Map();
    let earliestDate = new Date(todayDate);
    earliestDate.setDate(earliestDate.getDate() - 27); // Minimal 4 minggu (28 hari) agar bisa di-scroll ke minggu sebelumnya

    (dailyHistory || []).forEach(h => {
        if (!h || !h.dateKey) return;
        historyMap.set(h.dateKey, h);
        const dt = parseDateKeyLocal(h.dateKey);
        if (dt && dt < earliestDate) earliestDate = dt;
    });

    const series = [];
    const cursor = new Date(earliestDate);
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    while (cursor <= todayDate) {
        const key = formatDateKeyLocal(cursor);
        const raw = historyMap.get(key);
        const isToday = key === todayStr;

        let pct = 0;
        let totalLoad = 0;
        let onSched = 0;
        let delay = 0;
        let sh = 0;
        let paylater = 0;
        let hasInput = false;

        if (raw) {
            hasInput = true;
            if (activeOverviewCat === 'ALL') {
                pct = Number(raw.pct || 0);
                totalLoad = Math.round(Number(raw.totalLoad || 0));
                onSched = Math.round(Number(raw.onSched || 0));
                delay = Math.round(Number(raw.delay || 0));
                sh = Math.round(Number(raw.sh || 0));
                paylater = Math.round(Number(raw.paylater || 0));
            } else {
                const cm = raw.catMetrics && raw.catMetrics[activeOverviewCat];
                if (cm) {
                    pct = Number(cm.pct || 0);
                    totalLoad = Math.round(Number(cm.totalLoad || 0));
                    onSched = Math.round(Number(cm.onSched || 0));
                    delay = Math.round(Number(cm.delay || 0));
                    sh = Math.round(Number(cm.sh || 0));
                    paylater = Math.round(Number(cm.paylater || 0));
                } else if (raw.catPct && raw.catPct[activeOverviewCat] !== undefined) {
                    pct = Number(raw.catPct[activeOverviewCat] || 0);
                }
            }
        }

        series.push({
            dateKey: key,
            dayName: dayNames[cursor.getDay()],
            dateShort: `${cursor.getDate()} ${monthNames[cursor.getMonth()]}`,
            year: cursor.getFullYear(),
            isToday,
            hasInput,
            pct: Number(pct.toFixed(1)),
            totalLoad,
            onSched,
            delay,
            sh,
            paylater
        });

        cursor.setDate(cursor.getDate() + 1);
    }

    return series;
}

function updateFifoDailyColWidth() {
    const scrollEl = document.getElementById('fifo-daily-table-scroll');
    if (!scrollEl) return 118;
    const stickyW = window.innerWidth < 640 ? 128 : 154;
    const available = Math.max(0, scrollEl.clientWidth - stickyW);
    const colW = available > 0 ? Math.max(94, Math.floor(available / 7)) : 118;
    scrollEl.style.setProperty('--fifo-sticky-w', stickyW + 'px');
    scrollEl.style.setProperty('--fifo-day-col-w', colW + 'px');
    return colW;
}

function updateFifoDailyRangeIndicator() {
    const scrollEl = document.getElementById('fifo-daily-table-scroll');
    const infoEl = document.getElementById('fifo-daily-range-info');
    if (!scrollEl || !infoEl || fifoDailyCachedSeries.length === 0) return;

    const colW = parseFloat(getComputedStyle(scrollEl).getPropertyValue('--fifo-day-col-w')) || 118;
    const stickyW = parseFloat(getComputedStyle(scrollEl).getPropertyValue('--fifo-sticky-w')) || 154;
    const visibleCols = Math.max(1, Math.round((scrollEl.clientWidth - stickyW) / colW));
    const startIdx = Math.max(0, Math.min(fifoDailyCachedSeries.length - 1, Math.round(scrollEl.scrollLeft / colW)));
    const endIdx = Math.max(startIdx, Math.min(fifoDailyCachedSeries.length - 1, startIdx + visibleCols - 1));

    const firstDay = fifoDailyCachedSeries[startIdx];
    const lastDay = fifoDailyCachedSeries[endIdx];
    if (firstDay && lastDay) {
        infoEl.textContent = `Rentang tampil: ${firstDay.dayName}, ${firstDay.dateShort} ${firstDay.year} — ${lastDay.dayName}, ${lastDay.dateShort} ${lastDay.year} (Total ${fifoDailyCachedSeries.length} hari tersedia, scroll ke kiri untuk minggu sebelumnya).`;
    }
}

function bindFifoDailyScrollEvents() {
    if (fifoDailyObserversBound) return;
    const scrollEl = document.getElementById('fifo-daily-table-scroll');
    if (!scrollEl) return;
    fifoDailyObserversBound = true;

    scrollEl.addEventListener('scroll', () => {
        updateFifoDailyRangeIndicator();
    }, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => {
            if (window.activeOverviewSubTab === 'trend-daily') {
                updateFifoDailyColWidth();
                updateFifoDailyRangeIndicator();
            }
        });
        ro.observe(scrollEl);
    }
}

window.scrollFifoDailyTable = function(deltaDaysOrToday) {
    const scrollEl = document.getElementById('fifo-daily-table-scroll');
    if (!scrollEl) return;
    const colW = parseFloat(getComputedStyle(scrollEl).getPropertyValue('--fifo-day-col-w')) || 118;
    if (deltaDaysOrToday === 'today') {
        scrollEl.scrollTo({ left: scrollEl.scrollWidth, behavior: 'smooth' });
    } else {
        const delta = Number(deltaDaysOrToday) || 0;
        scrollEl.scrollBy({ left: delta * colW, behavior: 'smooth' });
    }
};

const TREND_MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function addDaysToDateKey(dateKey, deltaDays) {
    const dt = parseDateKeyLocal(dateKey);
    if (!dt) return dateKey;
    dt.setDate(dt.getDate() + deltaDays);
    return formatDateKeyLocal(dt);
}

function getMondayKeyForDateKey(dateKey) {
    const dt = parseDateKeyLocal(dateKey);
    if (!dt) return null;
    const dow = (dt.getDay() + 6) % 7; // Senin = 0 .. Minggu = 6
    const mon = new Date(dt);
    mon.setDate(mon.getDate() - dow);
    return formatDateKeyLocal(mon);
}

function formatDayMonthShort(dateKey) {
    const dt = parseDateKeyLocal(dateKey);
    if (!dt) return '-';
    return `${dt.getDate()} ${TREND_MONTH_SHORT_ID[dt.getMonth()]}`;
}

function getWeekBucketsForScope(dateKeys, activeMonth) {
    const todayKey = getWipCycleDateStr();
    const monMap = new Map();

    (dateKeys || []).forEach(dk => {
        if (!dk || dk > todayKey) return;
        const monKey = getMondayKeyForDateKey(dk);
        if (!monKey) return;
        const sunKey = addDaysToDateKey(monKey, 6);
        const thuKey = addDaysToDateKey(monKey, 3);
        const belongsToMonth = activeMonth === 'ALL'
            ? true
            : (thuKey.startsWith(activeMonth) || dk.startsWith(activeMonth));
        if (!belongsToMonth) return;
        if (activeMonth !== 'ALL') {
            // Jika Kamisnya milik bulan sebelah namun minggu itu sebagian di bulan aktif, tetap cek apakah minggu ini dominan di bulan ini atau tanggal aktifnya di bulan ini
            const monMonth = monKey.substring(0, 7);
            const sunMonth = sunKey.substring(0, 7);
            if (!thuKey.startsWith(activeMonth) && monMonth !== activeMonth && sunMonth !== activeMonth) return;
        }
        if (!monMap.has(monKey)) {
            monMap.set(monKey, { monKey, sunKey, thuKey });
        }
    });

    const sortedWeeks = Array.from(monMap.values()).sort((a, b) => a.monKey.localeCompare(b.monKey));
    const perMonthCounter = new Map();
    return sortedWeeks.map(w => {
        const ownerMonth = activeMonth !== 'ALL' ? activeMonth : w.thuKey.substring(0, 7);
        const nextNum = (perMonthCounter.get(ownerMonth) || 0) + 1;
        perMonthCounter.set(ownerMonth, nextNum);
        const [, mmStr] = ownerMonth.split('-');
        const mShort = TREND_MONTH_SHORT_ID[Math.max(0, Math.min(11, (parseInt(mmStr, 10) || 1) - 1))];
        const wCode = `W${nextNum}`;
        const rangeLabel = `${formatDayMonthShort(w.monKey)} - ${formatDayMonthShort(w.sunKey)}`;
        return {
            weekId: activeMonth !== 'ALL' ? wCode : `${ownerMonth}_${wCode}`,
            code: wCode,
            monthShort: mShort,
            monKey: w.monKey,
            sunKey: w.sunKey,
            rangeLabel,
            displayOption: activeMonth !== 'ALL' ? `${wCode} (${rangeLabel})` : `${mShort} ${wCode} (${rangeLabel})`,
            hudLabel: `${mShort} ${wCode}`
        };
    });
}

function populateTrendWeekDropdown(weekSelectEl, dateKeys, activeMonth) {
    const weeks = getWeekBucketsForScope(dateKeys, activeMonth);
    if (!weekSelectEl) return weeks;
    const prevVal = weekSelectEl.value || 'ALL';
    const prevMonth = weekSelectEl.getAttribute('data-month') || '';

    let html = `<option value="ALL">SEMUA MINGGU</option>`;
    weeks.forEach(w => {
        html += `<option value="${w.weekId}">${w.displayOption}</option>`;
    });
    weekSelectEl.innerHTML = html;
    weekSelectEl.setAttribute('data-month', activeMonth);

    if (prevMonth === activeMonth && weeks.some(w => w.weekId === prevVal)) {
        weekSelectEl.value = prevVal;
    } else {
        weekSelectEl.value = 'ALL';
    }
    return weeks;
}

function computeTrendSeriesAndStats(rawItems, activeMonth, activeWeek, weekList, liveTodayPct) {
    const todayKey = getWipCycleDateStr();
    const todayShort = formatDayMonthShort(todayKey);
    const selectedWeekObj = activeWeek && activeWeek !== 'ALL'
        ? (weekList || []).find(w => w.weekId === activeWeek) || null
        : null;

    let filteredItems = rawItems || [];
    if (selectedWeekObj) {
        filteredItems = filteredItems.filter(it => it.dateKey >= selectedWeekObj.monKey && it.dateKey <= selectedWeekObj.sunKey);
    } else if (activeMonth && activeMonth !== 'ALL') {
        filteredItems = filteredItems.filter(it => it.dateKey && it.dateKey.startsWith(activeMonth));
    }

    // Hitung Rata-Rata dari hari Senin - Minggu yang benar-benar diunggah WIP-nya.
    // Sabtu & Minggu yang tidak diisi (tidak diunggah / !hasInput) otomatis diabaikan; jika diisi tetap dimasukkan.
    const avgCandidates = filteredItems.filter(it => {
        const dt = parseDateKeyLocal(it.dateKey);
        if (!dt) return false;
        const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
        if (!it.hasInput) return false;
        if (isWeekend && it.totalLoad !== undefined && Number(it.totalLoad) <= 0) return false;
        return it.totalLoad === undefined || Number(it.totalLoad) > 0;
    });

    // Jika hari ini ada data live aktif & termasuk dalam rentang terpilih, sinkronkan nilainya
    const avgValues = avgCandidates.map(it => {
        if (it.dateKey === todayKey && typeof liveTodayPct === 'number' && !isNaN(liveTodayPct)) {
            return liveTodayPct;
        }
        return Number(it.pct || 0);
    });
    const avgPct = avgValues.length > 0
        ? avgValues.reduce((s, v) => s + v, 0) / avgValues.length
        : null;

    // Status WIP Hari Ini
    let todayPct = (typeof liveTodayPct === 'number' && !isNaN(liveTodayPct)) ? liveTodayPct : null;
    if (todayPct === null) {
        const todayEntry = (rawItems || []).find(it => it.dateKey === todayKey && it.hasInput);
        if (todayEntry) todayPct = Number(todayEntry.pct || 0);
    }

    let scopeLabel = 'Semua Waktu';
    if (selectedWeekObj) {
        scopeLabel = selectedWeekObj.hudLabel; // contoh: Des W1
    } else if (activeMonth && activeMonth !== 'ALL') {
        const [, mm] = activeMonth.split('-');
        scopeLabel = TREND_MONTH_SHORT_ID[Math.max(0, Math.min(11, (parseInt(mm, 10) || 1) - 1))]; // contoh: Des
    }

    return {
        filteredItems,
        todayShort,
        todayPct,
        avgPct,
        scopeLabel,
        avgSampleCount: avgValues.length
    };
}

function renderTrendStatusHud(chartId, stats) {
    if (!window.__ewipTrendHudStats) window.__ewipTrendHudStats = {};
    if (chartId && stats) {
        window.__ewipTrendHudStats[chartId] = stats;
    }
}

window.onTrendMonthFilterChange = function(source) {
    if (source === 'summary') {
        const mEl = document.getElementById('trend-month-filter');
        const wEl = document.getElementById('trend-week-filter');
        if (wEl) wEl.value = 'ALL';
        const dMEl = document.getElementById('fifo-daily-month-filter');
        const dWEl = document.getElementById('fifo-daily-week-filter');
        if (dMEl && mEl) {
            dMEl.setAttribute('data-init', 'true');
            dMEl.value = mEl.value;
        }
        if (dWEl) dWEl.value = 'ALL';
        renderOverviewDashboard();
    } else {
        const dMEl = document.getElementById('fifo-daily-month-filter');
        const dWEl = document.getElementById('fifo-daily-week-filter');
        if (dWEl) dWEl.value = 'ALL';
        const mEl = document.getElementById('trend-month-filter');
        const wEl = document.getElementById('trend-week-filter');
        if (mEl && dMEl) {
            mEl.setAttribute('data-init', 'true');
            mEl.value = dMEl.value;
        }
        if (wEl) wEl.value = 'ALL';
        window.renderTrendFifoDaily(true);
    }
};

window.onTrendWeekFilterChange = function(source) {
    if (source === 'summary') {
        const wEl = document.getElementById('trend-week-filter');
        const dWEl = document.getElementById('fifo-daily-week-filter');
        if (dWEl && wEl) dWEl.value = wEl.value;
        renderOverviewDashboard();
    } else {
        const dWEl = document.getElementById('fifo-daily-week-filter');
        const wEl = document.getElementById('trend-week-filter');
        if (wEl && dWEl) wEl.value = dWEl.value;
        window.renderTrendFifoDaily(true);
    }
};

window.fifoDailyStickySide = (() => {
    try { return localStorage.getItem('ewip_fifo_sticky_side') === 'right' ? 'right' : 'left'; }
    catch (e) { return 'left'; }
})();

window.toggleFifoDailyStickySide = function() {
    window.fifoDailyStickySide = window.fifoDailyStickySide === 'right' ? 'left' : 'right';
    try { localStorage.setItem('ewip_fifo_sticky_side', window.fifoDailyStickySide); } catch (e) {}
    window.renderTrendFifoDaily(true);
};

window.renderTrendFifoDaily = function(preserveScroll) {
    const ct = getActiveChartTheme();
    const series = buildContinuousDailySeries();
    fifoDailyCachedSeries = series;

    safeSetText('fifo-daily-title-cat', activeOverviewCat);
    safeSetText('fifo-daily-table-cat', activeOverviewCat);

    // 1. Sync dropdown bulan & minggu pada panel Trend FIFO Daily
    const monthFilterEl = document.getElementById('fifo-daily-month-filter');
    const weekFilterEl = document.getElementById('fifo-daily-week-filter');
    if (monthFilterEl) {
        const months = new Set();
        series.forEach(item => {
            if (item.dateKey) months.add(item.dateKey.substring(0, 7));
        });
        const isFirstLoad = !monthFilterEl.hasAttribute('data-init');
        const currentVal = monthFilterEl.value;
        const thisMonthStr = getWipCycleDateStr().substring(0, 7);
        const sortedMonths = Array.from(months).sort().reverse();

        let optHtml = `<option value="ALL">SEMUA WAKTU</option>`;
        sortedMonths.forEach(m => {
            const [yyyy, mm] = m.split('-');
            const mName = new Date(parseInt(yyyy, 10), parseInt(mm, 10) - 1, 1).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
            optHtml += `<option value="${m}">${mName}</option>`;
        });
        monthFilterEl.innerHTML = optHtml;

        if (isFirstLoad) {
            monthFilterEl.value = months.has(thisMonthStr) ? thisMonthStr : (sortedMonths[0] || 'ALL');
            monthFilterEl.setAttribute('data-init', 'true');
        } else if (months.has(currentVal) || currentVal === 'ALL') {
            monthFilterEl.value = currentVal;
        }
    }

    const activeMonth = monthFilterEl ? monthFilterEl.value : 'ALL';
    const weekList = populateTrendWeekDropdown(weekFilterEl, series.map(item => item.dateKey), activeMonth);
    const activeWeek = weekFilterEl ? weekFilterEl.value : 'ALL';

    const todayItem = series.find(item => item.isToday && item.hasInput);
    const liveTodayPct = todayItem ? Number(todayItem.pct) : (window.currentReportStats && activeOverviewCat === 'ALL' ? Number(window.currentReportStats.fifoPct) : null);
    const dailyStats = computeTrendSeriesAndStats(series, activeMonth, activeWeek, weekList, liveTodayPct);
    const chartSeries = dailyStats.filteredItems;

    renderTrendStatusHud('chartFifoDailyTrend', dailyStats);

    const chartLabels = chartSeries.map(item => item.dateShort);
    const pctValues = chartSeries.map(item => Number(item.pct || 0));

    // Regresi linier hanya dari hari yang memiliki input agar garis tren akurat
    const nonEmptyPts = chartSeries
        .map((item, idx) => ({ idx, val: item.pct, hasInput: item.hasInput }))
        .filter(p => p.hasInput);
    const regSrc = nonEmptyPts.length > 1 ? nonEmptyPts : chartSeries.map((item, idx) => ({ idx, val: item.pct }));
    const rn = regSrc.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    regSrc.forEach(p => { sumX += p.idx; sumY += p.val; sumXY += p.idx * p.val; sumX2 += p.idx * p.idx; });
    const denom = (rn * sumX2 - sumX * sumX);
    const slope = (rn > 1 && denom !== 0) ? (rn * sumXY - sumX * sumY) / denom : 0;
    const intercept = rn > 0 ? (sumY - slope * sumX) / rn : 0;
    const trendlineData = chartSeries.map((_, i) => Number(Math.max(0, Math.min(100, slope * i + intercept)).toFixed(2)));

    createOrUpdateChart('chartFifoDailyTrend', 'line', {
        labels: chartLabels,
        datasets: [
            {
                type: 'line',
                label: 'Trendline',
                data: trendlineData,
                borderColor: ct.trendRegression,
                borderDash: [6, 4],
                borderWidth: 2,
                fill: false,
                pointRadius: 0,
                tension: 0,
                datalabels: { display: false }
            },
            {
                type: 'line',
                label: '% FIFO (On-Sched)',
                data: pctValues,
                borderColor: ct.trendLine,
                backgroundColor: (context) => {
                    const ctx = context.chart.ctx;
                    const gradient = ctx.createLinearGradient(0, 0, 0, 260);
                    gradient.addColorStop(0, ct.trendAreaTop);
                    gradient.addColorStop(1, ct.trendAreaBottom);
                    return gradient;
                },
                fill: true,
                tension: 0.34,
                borderWidth: 2.5,
                pointBackgroundColor: ct.pointBg,
                pointBorderColor: ct.pointBorder,
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                datalabels: {
                    display: (ctx) => {
                        const v = Number(ctx.dataset.data[ctx.dataIndex] || 0);
                        return v > 0;
                    },
                    align: 'top',
                    anchor: 'end',
                    offset: 3,
                    color: ct.tickColor,
                    font: { family: 'JetBrains Mono, monospace', size: 9, weight: '700' },
                    formatter: (v) => `${Number(v).toFixed(1)}%`
                }
            }
        ]
    }, {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 18 } },
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    label: (ctx) => {
                        const row = chartSeries[ctx.dataIndex];
                        if (ctx.datasetIndex === 0) return `Trendline: ${ctx.raw}%`;
                        if (!row) return `% FIFO: ${ctx.raw}%`;
                        return [
                            `% FIFO: ${row.pct.toFixed(1)}%`,
                            `Total Loading: ${row.totalLoad.toLocaleString()}`,
                            `On Sched: ${row.onSched.toLocaleString()}`,
                            `Delay: ${row.delay.toLocaleString()}`,
                            `SH: ${row.sh.toLocaleString()}`,
                            `Paylater: ${row.paylater.toLocaleString()}`
                        ];
                    }
                }
            }
        },
        scales: {
            x: { grid: { display: false } },
            y: { min: 0, max: 100, border: { dash: [4, 4] }, ticks: { callback: (v) => v + '%' } }
        }
    });

    // 2. Render Tabel Horizontal Per-Tanggal (Metrik Harian bisa Freezed Kiri atau Freezed Kanan)
    const tableEl = document.getElementById('fifo-daily-table');
    const thead = document.getElementById('fifo-daily-thead');
    const tbody = document.getElementById('fifo-daily-tbody');
    if (!thead || !tbody) return;

    const isStickyRight = window.fifoDailyStickySide === 'right';
    if (tableEl) tableEl.classList.toggle('is-sticky-right', isStickyRight);
    safeSetText('fifo-sticky-side-label', isStickyRight ? 'Metrik: Kanan' : 'Metrik: Kiri');

    let dateThHtml = '';
    series.forEach(item => {
        const todayCls = item.isToday ? ' ewip-fifo-today-col' : '';
        const todayTag = item.isToday
            ? `<div class="text-[8px] font-black uppercase tracking-widest ewip-accent-text mt-0.5">Hari Ini</div>`
            : `<div class="text-[8px] opacity-65 font-semibold mt-0.5">${item.dayName}</div>`;
        dateThHtml += `<th class="ewip-fifo-date-col${todayCls}" title="${item.dateKey}">
            <div class="font-mono font-extrabold text-[11px] leading-tight">${item.dateShort}</div>
            ${todayTag}
        </th>`;
    });
    const stickyThHtml = `<th class="ewip-fifo-sticky-col text-left">Metrik Harian</th>`;
    thead.innerHTML = isStickyRight
        ? `<tr>${dateThHtml}${stickyThHtml}</tr>`
        : `<tr>${stickyThHtml}${dateThHtml}</tr>`;

    const metricRows = [
        { key: 'pct', label: '% FIFO (On-Sched)', isPct: true, accentClass: 'ewip-accent-text' },
        { key: 'totalLoad', label: 'Total Loading', accentClass: 'ewip-panel-title' },
        { key: 'onSched', label: 'On Sched', accentClass: 'ewip-kpi-label-closed' },
        { key: 'delay', label: 'Delay', accentClass: 'ewip-kpi-label-cnd3' },
        { key: 'sh', label: 'SH', accentClass: 'ewip-kpi-label-cnd2' },
        { key: 'paylater', label: 'Paylater', accentClass: 'ewip-kpi-label-onsched' }
    ];

    let bodyHtml = '';
    const todayAnimTargets = [];
    metricRows.forEach(row => {
        let cellsHtml = '';
        series.forEach(item => {
            const val = Number(item[row.key] || 0);
            const isZero = val === 0;
            const todayCls = item.isToday ? ' ewip-fifo-today-col' : '';
            const valCls = isZero ? 'ewip-fifo-zero' : row.accentClass;
            if (item.isToday) {
                const cKey = `fifo-daily-today-${activeOverviewCat}-${row.key}`;
                const cOpts = row.isPct
                    ? { key: cKey, decimals: isZero ? 0 : 1, useLocale: false, suffix: '%' }
                    : { key: cKey };
                const initDisp = getInitialCountDisplay(cKey, val, cOpts);
                todayAnimTargets.push({ key: cKey, val, opts: cOpts });
                cellsHtml += `<td class="ewip-fifo-date-col${todayCls} ${valCls}"><span data-count-key="${cKey}">${initDisp}</span></td>`;
            } else {
                const displayVal = row.isPct
                    ? (isZero ? '0%' : `${val.toFixed(1)}%`)
                    : val.toLocaleString();
                cellsHtml += `<td class="ewip-fifo-date-col${todayCls} ${valCls}">${displayVal}</td>`;
            }
        });
        const stickyTdHtml = `<td class="ewip-fifo-sticky-col text-left ${row.accentClass}">${row.label}</td>`;
        bodyHtml += isStickyRight
            ? `<tr>${cellsHtml}${stickyTdHtml}</tr>`
            : `<tr>${stickyTdHtml}${cellsHtml}</tr>`;
    });
    tbody.innerHTML = bodyHtml;

    todayAnimTargets.forEach(t => {
        const el = tbody.querySelector(`[data-count-key="${t.key}"]`);
        if (el) animateOverviewNumber(el, t.val, t.opts);
    });

    bindFifoDailyScrollEvents();

    requestAnimationFrame(() => {
        const scrollEl = document.getElementById('fifo-daily-table-scroll');
        if (!scrollEl) return;
        updateFifoDailyColWidth();
        if (!preserveScroll) {
            scrollEl.scrollLeft = scrollEl.scrollWidth;
        }
        updateFifoDailyRangeIndicator();
    });

    window.refreshLucideIcons(document.getElementById('overview-panel-trend-daily'));
};

window.exportLoadingTrendPicture = function(chartId, options = {}) {
    const keepOverlay = Boolean(options && options.keepOverlay);
    const silentToast = Boolean(options && options.silentToast);
    const payload = window.__ewipTrendExportPayloads && window.__ewipTrendExportPayloads[chartId];
    if (!payload) {
        if (!silentToast) showToast('Data grafik belum siap untuk diexport.', 'warning');
        return Promise.resolve(false);
    }

    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        setLoaderState('Mengekspor Gambar Trend...', 'Menyusun resolusi HD 4:3 sesuai tema', 60, 'Mohon Tunggu');
        overlay.classList.remove('hidden');
    }

    const theme = window.getThemeConfig ? window.getThemeConfig() : { id: 'default', export: {}, chart: {} };
    const ct = getActiveChartTheme();
    const exp = theme.export || {};
    const bodyCs = window.getComputedStyle(document.body);
    const cssVar = (name, fallback) => (bodyCs.getPropertyValue(name) || '').trim() || fallback;

    const isDark = theme.mode === 'dark';
    const isBeigeScript = theme.id === 'beige-script';
    const isVogueMagazine = theme.id === 'vogue-magazine';
    const isNewspaperTimes = theme.id === 'newspaper-times';
    const isBlocky = theme.id === 'windows-98' || theme.id === 'minecraft' || isNewspaperTimes;
    const fontFamily = theme.id === 'minecraft'
        ? "'JetBrains Mono', monospace"
        : (theme.id === 'windows-98'
            ? "Tahoma, 'Segoe UI', sans-serif"
            : (isNewspaperTimes ? "'IM Fell English', Georgia, serif" : (isBeigeScript ? "'Nunito', 'Plus Jakarta Sans', sans-serif" : "'Plus Jakarta Sans', 'Inter', sans-serif")));
    const monoFamily = isNewspaperTimes ? "'Special Elite', monospace" : (isBeigeScript ? "'Nunito', 'JetBrains Mono', sans-serif" : "'JetBrains Mono', ui-monospace, monospace");

    const bgMain = exp.bg || cssVar('--bg-app', isDark ? '#0f172a' : '#f8fafc');
    const surfaceCard = exp.tableBg || cssVar('--surface', isDark ? '#1e293b' : '#ffffff');
    const borderMain = exp.border || cssVar('--border-strong', isDark ? '#475569' : '#cbd5e1');
    const titleColor = exp.title || cssVar('--text-primary', isDark ? '#f8fafc' : '#0f172a');
    const subColor = exp.subtitle || cssVar('--text-secondary', isDark ? '#cbd5e1' : '#475569');
    const bodyText = exp.bodyText || cssVar('--text-primary', isDark ? '#f8fafc' : '#0f172a');
    const accentColor = cssVar('--accent-main', ct.trendLine || '#0284c7');
    const radiusLg = isBlocky ? '0px' : (isVogueMagazine ? '2px' : '16px');
    const radiusMd = isBlocky ? '0px' : (isVogueMagazine ? '2px' : '12px');

    const stats = payload.stats || { load: 0, onsched: 0, delay: 0, sh_onsched: 0, sh_delay: 0, count_onsched: 0, count_delay: 0, avg_onsched: 0, avg_delay: 0 };
    const totalVal = Number(stats.load || 0);
    const pctSched = totalVal > 0 ? Math.round((stats.onsched / totalVal) * 100) : 0;
    const pctDelay = totalVal > 0 ? Math.round((stats.delay / totalVal) * 100) : 0;
    const cleanDelay = Math.max(0, Number(stats.delay || 0) - Number(stats.sh_delay || 0));
    const cleanSched = Math.max(0, Number(stats.onsched || 0) - Number(stats.sh_onsched || 0));

    const dateStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const cutoffLabel = globalCutoffPWKey ? globalCutoffPWKey.replace('_', ' - ') : '-';
    const delayLabel = globalDelayPWKey ? globalDelayPWKey.replace('_', ' - ') : '-';
    const catTag = chartId === 'GRAND' ? 'PP ALL' : chartId;

    const sCfg = ct.series;
    const fillSched = theme.useBatikPatterns ? createBatikPattern(sCfg.sched.motif, sCfg.sched.base, sCfg.sched.stroke, sCfg.sched.accent) : sCfg.sched.fill;
    const fillShOnsched = theme.useBatikPatterns ? createBatikPattern(sCfg.shOnsched.motif, sCfg.shOnsched.base, sCfg.shOnsched.stroke, sCfg.shOnsched.accent) : sCfg.shOnsched.fill;
    const fillDelay = theme.useBatikPatterns ? createBatikPattern(sCfg.delay.motif, sCfg.delay.base, sCfg.delay.stroke, sCfg.delay.accent) : sCfg.delay.fill;
    const fillShDelay = theme.useBatikPatterns ? createBatikPattern(sCfg.shDelay.motif, sCfg.shDelay.base, sCfg.shDelay.stroke, sCfg.shDelay.accent) : sCfg.shDelay.fill;

    const swatchColor = (entry) => entry.base || entry.fill || '#64748b';

    const printBox = document.createElement('div');
    printBox.style.cssText = [
        'position: fixed',
        'top: -12000px',
        'left: -12000px',
        'width: 1600px',
        'height: 1200px',
        'padding: 28px 32px',
        'box-sizing: border-box',
        `background: ${bgMain}`,
        `border: ${isNewspaperTimes ? '6px double' : (isBeigeScript ? '4px dashed' : '4px solid')} ${borderMain}`,
        `border-radius: ${radiusLg}`,
        `color: ${bodyText}`,
        `font-family: ${fontFamily}`,
        'display: flex',
        'flex-direction: column',
        'justify-content: space-between',
        'gap: 16px',
        'overflow: hidden'
    ].join(';');

    printBox.innerHTML = `
        <!-- Header Bar (4:3 Poster) -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:20px;padding:18px 24px;background:${surfaceCard};border:2px ${isBeigeScript ? 'dashed' : 'solid'} ${borderMain};border-radius:${radiusMd};">
            <div style="display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;align-items:center;gap:10px;">
                    <span style="display:inline-block;padding:4px 10px;background:${accentColor};color:${cssVar('--accent-on', '#ffffff')};font-size:12px;font-weight:900;letter-spacing:1px;border-radius:${isBlocky ? '0px' : (isVogueMagazine ? '2px' : '6px')};text-transform:uppercase;">${catTag}</span>
                    <h1 style="margin:0;font-family:${isBeigeScript ? "'Caveat', 'Dancing Script', cursive" : (isNewspaperTimes ? "'Abril Fatface', Georgia, serif" : (isVogueMagazine ? "'Playfair Display', Georgia, serif" : fontFamily))};font-size:${isBeigeScript ? '36px' : '28px'};font-weight:${isNewspaperTimes ? '400' : '900'};color:${titleColor};letter-spacing:${isVogueMagazine ? '1.8px' : '0.4px'};line-height:1.15;">${payload.titleText}</h1>
                </div>
                <p style="margin:0;font-size:14px;font-weight:600;color:${subColor};">Update: ${dateStr} &bull; Cut-Off: ${cutoffLabel} &bull; Batas Delay: ${delayLabel}</p>
            </div>
            <div style="text-align:right;padding:12px 22px;background:${bgMain};border:2px solid ${borderMain};border-radius:${radiusMd};min-width:230px;">
                <div style="font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1.4px;color:${subColor};">Total Load</div>
                <div style="font-family:${monoFamily};font-size:32px;font-weight:900;color:${titleColor};line-height:1.1;margin-top:2px;">${Math.round(totalVal).toLocaleString('id-ID')} <span style="font-size:14px;font-weight:700;color:${subColor};">CCT</span></div>
            </div>
        </div>

        <!-- Legend Swatch Strip -->
        <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;padding:10px 20px;background:${surfaceCard};border:1.5px solid ${borderMain};border-radius:${radiusMd};font-size:13px;font-weight:800;">
            <div style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;">
                <span style="display:inline-flex;align-items:center;gap:8px;"><span style="width:16px;height:16px;display:inline-block;background:${swatchColor(sCfg.sched)};border:1.5px solid ${sCfg.sched.border};border-radius:${isBlocky ? '0px' : '4px'};"></span>On Schedule</span>
                <span style="display:inline-flex;align-items:center;gap:8px;"><span style="width:16px;height:16px;display:inline-block;background:${swatchColor(sCfg.shOnsched)};border:1.5px solid ${sCfg.shOnsched.border};border-radius:${isBlocky ? '0px' : '4px'};"></span>Potensi SH</span>
                <span style="display:inline-flex;align-items:center;gap:8px;"><span style="width:16px;height:16px;display:inline-block;background:${swatchColor(sCfg.delay)};border:1.5px solid ${sCfg.delay.border};border-radius:${isBlocky ? '0px' : '4px'};"></span>Delay (Outstanding)</span>
                <span style="display:inline-flex;align-items:center;gap:8px;"><span style="width:16px;height:16px;display:inline-block;background:${swatchColor(sCfg.shDelay)};border:1.5px solid ${sCfg.shDelay.border};border-radius:${isBlocky ? '0px' : '4px'};"></span>Delay SH</span>
                <span style="display:inline-flex;align-items:center;gap:8px;"><span style="width:22px;height:3px;display:inline-block;background:${ct.barTrend};"></span>Trendline Total</span>
            </div>
            <div style="font-size:12px;font-weight:700;color:${subColor};">${ct.legendCaption}</div>
        </div>

        <!-- Enlarged Bar Chart Container -->
        <div style="flex:1;min-height:0;background:${surfaceCard};border:2px solid ${borderMain};border-radius:${radiusMd};padding:14px 18px;display:flex;align-items:center;justify-content:center;position:relative;">
            <canvas id="export_chartLine_${chartId}" width="1496" height="590" style="width:1496px;height:590px;display:block;"></canvas>
        </div>

        <!-- Enlarged Donut + Exact Legend Cards Row -->
        <div style="height:282px;display:flex;align-items:stretch;gap:20px;background:${surfaceCard};border:2px solid ${borderMain};border-radius:${radiusMd};padding:18px 24px;box-sizing:border-box;">
            <div style="width:246px;height:246px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                <canvas id="export_chartPie_${chartId}" width="246" height="246" style="width:246px;height:246px;display:block;"></canvas>
            </div>
            <div style="width:2px;background:${borderMain};opacity:0.45;margin:6px 0;"></div>
            <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:stretch;">
                <!-- On Schedule Card -->
                <div style="display:flex;justify-content:space-between;align-items:center;padding:20px 24px;background:${bgMain};border:2px solid ${sCfg.sched.border};border-radius:${radiusMd};gap:16px;">
                    <div style="display:flex;flex-direction:column;justify-content:center;gap:8px;">
                        <div style="font-size:14px;font-weight:900;text-transform:uppercase;letter-spacing:1.4px;color:${sCfg.sched.border};">On Schedule</div>
                        <div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;">
                            <span style="font-family:${monoFamily};font-size:38px;font-weight:900;color:${titleColor};line-height:1;">${Math.round(stats.onsched || 0).toLocaleString('id-ID')}</span>
                            <span style="font-family:${monoFamily};font-size:14px;font-weight:800;padding:4px 10px;background:${swatchColor(sCfg.shOnsched)}22;border:1.5px solid ${sCfg.shOnsched.border};color:${bodyText};border-radius:${isBlocky ? '0px' : '6px'};">SH: ${Math.round(stats.sh_onsched || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div style="display:flex;align-items:center;gap:16px;font-family:${monoFamily};font-size:14px;font-weight:700;color:${subColor};">
                            <span>Assy: <strong style="color:${titleColor};">${stats.count_onsched || 0}</strong></span>
                            <span>&bull;</span>
                            <span>Avg: <strong style="color:${titleColor};">${stats.avg_onsched || 0}</strong></span>
                        </div>
                    </div>
                    <div style="font-family:${monoFamily};font-size:32px;font-weight:900;padding:14px 18px;background:${swatchColor(sCfg.sched)}22;border:2px solid ${sCfg.sched.border};color:${titleColor};border-radius:${radiusMd};min-width:96px;text-align:center;">${pctSched}%</div>
                </div>

                <!-- Delay (Outstanding) Card -->
                <div style="display:flex;justify-content:space-between;align-items:center;padding:20px 24px;background:${bgMain};border:2px solid ${sCfg.delay.border};border-radius:${radiusMd};gap:16px;">
                    <div style="display:flex;flex-direction:column;justify-content:center;gap:8px;">
                        <div style="font-size:14px;font-weight:900;text-transform:uppercase;letter-spacing:1.4px;color:${sCfg.delay.border};">Delay (Outstanding)</div>
                        <div style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;">
                            <span style="font-family:${monoFamily};font-size:38px;font-weight:900;color:${titleColor};line-height:1;">${Math.round(stats.delay || 0).toLocaleString('id-ID')}</span>
                            <span style="font-family:${monoFamily};font-size:14px;font-weight:800;padding:4px 10px;background:${swatchColor(sCfg.shDelay)}22;border:1.5px solid ${sCfg.shDelay.border};color:${bodyText};border-radius:${isBlocky ? '0px' : '6px'};">SH: ${Math.round(stats.sh_delay || 0).toLocaleString('id-ID')}</span>
                        </div>
                        <div style="display:flex;align-items:center;gap:16px;font-family:${monoFamily};font-size:14px;font-weight:700;color:${subColor};">
                            <span>Assy: <strong style="color:${titleColor};">${stats.count_delay || 0}</strong></span>
                            <span>&bull;</span>
                            <span>Avg: <strong style="color:${titleColor};">${stats.avg_delay || 0}</strong></span>
                        </div>
                    </div>
                    <div style="font-family:${monoFamily};font-size:32px;font-weight:900;padding:14px 18px;background:${swatchColor(sCfg.delay)}22;border:2px solid ${sCfg.delay.border};color:${titleColor};border-radius:${radiusMd};min-width:96px;text-align:center;">${pctDelay}%</div>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(printBox);

    let barChartTmp = null;
    let pieChartTmp = null;

    try {
        const barCanvas = document.getElementById(`export_chartLine_${chartId}`);
        const pieCanvas = document.getElementById(`export_chartPie_${chartId}`);

        barChartTmp = new Chart(barCanvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: payload.labels,
                datasets: [
                    { type: 'line', label: 'Trendline', data: payload.totalArray, borderColor: ct.barTrend, borderWidth: 3.5, fill: false, tension: 0.38, pointBackgroundColor: ct.pointBg, pointBorderColor: ct.barTrend, pointBorderWidth: 2.5, pointRadius: 5 },
                    { type: 'bar', label: 'Delay SH', data: payload.shDelayArray, backgroundColor: fillShDelay, borderColor: sCfg.shDelay.border, borderWidth: 1.5, borderRadius: 0 },
                    { type: 'bar', label: 'Delay', data: payload.delayArray, backgroundColor: fillDelay, borderColor: sCfg.delay.border, borderWidth: 1.5, borderRadius: isBlocky ? 0 : { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 } },
                    { type: 'bar', label: 'Potensi SH', data: payload.shOnschedArray, backgroundColor: fillShOnsched, borderColor: sCfg.shOnsched.border, borderWidth: 1.5, borderRadius: 0 },
                    { type: 'bar', label: 'On Schedule', data: payload.schedArray, backgroundColor: fillSched, borderColor: sCfg.sched.border, borderWidth: 1.5, borderRadius: isBlocky ? 0 : { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 } }
                ]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                animation: false,
                devicePixelRatio: 2,
                plugins: {
                    legend: { display: false },
                    datalabels: {
                        display: (ctx) => ctx.dataset.type === 'bar' && Number(ctx.dataset.data[ctx.dataIndex] || 0) > 0,
                        color: ct.datalabelText,
                        backgroundColor: ct.datalabelBg,
                        borderRadius: isBlocky ? 0 : 4,
                        padding: { top: 2, bottom: 2, left: 5, right: 5 },
                        font: { family: monoFamily, weight: 'bold', size: 13 },
                        formatter: Math.round
                    }
                },
                scales: {
                    x: {
                        stacked: true,
                        grid: { display: false },
                        ticks: { color: ct.tickColor, font: { family: monoFamily, size: 13, weight: '700' }, maxRotation: 35, autoSkip: false },
                        border: { color: ct.borderColor }
                    },
                    y: {
                        stacked: true,
                        beginAtZero: true,
                        grid: { color: ct.gridColor },
                        ticks: { color: ct.tickColor, font: { family: monoFamily, size: 13, weight: '700' } },
                        border: { color: ct.borderColor, dash: [4, 4] }
                    }
                }
            },
            plugins: [batikChartPlugin, thresholdBgPlugin]
        });

        pieChartTmp = new Chart(pieCanvas.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['Delay', 'Delay SH', 'On Schedule', 'Potensi SH'],
                datasets: [{
                    data: [cleanDelay, stats.sh_delay || 0, cleanSched, stats.sh_onsched || 0],
                    backgroundColor: [fillDelay, fillShDelay, fillSched, fillShOnsched],
                    borderWidth: 3,
                    borderColor: ct.sliceBorder
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                animation: false,
                devicePixelRatio: 2,
                cutout: '58%',
                plugins: {
                    legend: { display: false },
                    datalabels: {
                        display: (ctx) => {
                            const sum = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                            return sum > 0 && (ctx.dataset.data[ctx.dataIndex] / sum) >= 0.05;
                        },
                        formatter: (value, ctx) => {
                            const sum = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                            return sum > 0 ? Math.round((value * 100) / sum) + '%' : '0%';
                        },
                        color: ct.datalabelText,
                        backgroundColor: ct.datalabelBg,
                        borderRadius: isBlocky ? 0 : 4,
                        padding: { top: 3, bottom: 3, left: 6, right: 6 },
                        font: { family: monoFamily, weight: 'bold', size: 14 }
                    }
                }
            },
            plugins: [batikChartPlugin]
        });
    } catch (chartErr) {
        console.error('Export Loading Trend chart setup error:', chartErr);
    }

    return new Promise((resolve) => {
        setTimeout(() => {
            html2canvas(printBox, {
                scale: 2,
                width: 1600,
                height: 1200,
                useCORS: true,
                backgroundColor: bgMain,
                logging: false
            }).then(canvas => {
                if (barChartTmp) barChartTmp.destroy();
                if (pieChartTmp) pieChartTmp.destroy();
                if (printBox.parentNode) printBox.parentNode.removeChild(printBox);
                if (!keepOverlay && overlay) overlay.classList.add('hidden');
                const link = document.createElement('a');
                const safeCat = chartId === 'GRAND' ? 'PP_ALL' : chartId.replace(/[^A-Za-z0-9_-]/g, '_');
                link.download = `Loading_Trend_${safeCat}_${getTodayDateStr()}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
                if (!silentToast) showToast(`Gambar Trend ${chartId === 'GRAND' ? 'PP All' : chartId} (4:3) berhasil diexport!`, 'success');
                resolve(true);
            }).catch(err => {
                console.error('Export Loading Trend error:', err);
                if (barChartTmp) barChartTmp.destroy();
                if (pieChartTmp) pieChartTmp.destroy();
                if (printBox.parentNode) printBox.parentNode.removeChild(printBox);
                if (!keepOverlay && overlay) overlay.classList.add('hidden');
                if (!silentToast) showToast('Gagal mengekspor gambar Loading Trend.', 'error');
                resolve(false);
            });
        }, 280);
    });
};

window.exportFifoDailyToExcel = function() {
    const series = fifoDailyCachedSeries.length > 0 ? fifoDailyCachedSeries : buildContinuousDailySeries();
    if (series.length === 0) {
        showToast('Belum ada data Trend FIFO Daily untuk di-export.', 'warning');
        return;
    }
    try {
        const rows = [
            { label: '% FIFO (On-Sched)', key: 'pct', isPct: true },
            { label: 'Total Loading', key: 'totalLoad' },
            { label: 'On Sched', key: 'onSched' },
            { label: 'Delay', key: 'delay' },
            { label: 'SH', key: 'sh' },
            { label: 'Paylater', key: 'paylater' }
        ];

        const aoa = [];
        aoa.push(['Metrik', ...series.map(d => `${d.dateKey} (${d.dayName})`)]);
        rows.forEach(r => {
            aoa.push([
                r.label,
                ...series.map(d => {
                    const v = Number(d[r.key] || 0);
                    return r.isPct ? (v === 0 ? '0%' : `${v.toFixed(1)}%`) : v;
                })
            ]);
        });

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        XLSX.utils.book_append_sheet(wb, ws, 'TREND_FIFO_DAILY');
        XLSX.writeFile(wb, `Trend_FIFO_Daily_${activeOverviewCat}_${getTodayDateStr()}.xlsx`);
        showToast('Data Trend FIFO Daily berhasil di-export ke Excel!', 'success');
    } catch(e) {
        console.error(e);
        showToast('Gagal mengekspor data Trend FIFO Daily.', 'error');
    }
};

// ==========================================
// 7-DAY SPARKLINES FOR TOP-LEVEL KPI CARDS
// ==========================================
function buildKpiSparklineSvg(points, strokeColor, gradId) {
    const W = 140;
    const H = 30;
    const padX = 4;
    const padY = 4;
    const n = points.length;
    if (n === 0) return '';

    const vals = points.map(p => Number(p.value || 0));
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = maxV - minV;

    const coords = points.map((p, idx) => {
        const x = n === 1 ? W / 2 : padX + (idx / (n - 1)) * (W - padX * 2);
        const norm = span === 0 ? 0.5 : (Number(p.value || 0) - minV) / span;
        const y = H - padY - norm * (H - padY * 2);
        return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), p };
    });

    // Smooth quadratic path
    let linePath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
        const prev = coords[i - 1];
        const curr = coords[i];
        const midX = ((prev.x + curr.x) / 2).toFixed(2);
        const midY = ((prev.y + curr.y) / 2).toFixed(2);
        linePath += ` Q ${prev.x} ${prev.y}, ${midX} ${midY}`;
    }
    const last = coords[coords.length - 1];
    if (coords.length > 1) {
        linePath += ` T ${last.x} ${last.y}`;
    }

    const areaPath = `${linePath} L ${last.x} ${H} L ${coords[0].x} ${H} Z`;
    const dotsSvg = coords.map((c, idx) => {
        const isLast = idx === coords.length - 1;
        const valText = Math.round(Number(c.p.value || 0)).toLocaleString('id-ID');
        const label = c.p.label || c.p.dateKey || `H-${coords.length - 1 - idx}`;
        const r = isLast ? 2.6 : 1.7;
        const opacity = isLast ? 1 : (c.p.hasInput ? 0.65 : 0.3);
        return `<circle class="kpi-sparkline-dot" cx="${c.x}" cy="${c.y}" r="${r}" fill="${strokeColor}" fill-opacity="${opacity}"><title>${label}: ${valText}</title></circle>`;
    }).join('');

    const firstLbl = points[0] ? (points[0].dayName || '') : '';
    const lastLbl = points[n - 1] ? (points[n - 1].dayName || 'Hari ini') : '';

    return `
        <svg class="kpi-sparkline-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.32" />
                    <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.02" />
                </linearGradient>
            </defs>
            <path d="${areaPath}" fill="url(#${gradId})" stroke="none" />
            <path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
            ${dotsSvg}
        </svg>
        <div class="kpi-sparkline-caption">
            <span>${firstLbl}</span>
            <span>7 Hari</span>
            <span>${lastLbl}</span>
        </div>
    `;
}

function renderOverviewKpiSparklines(liveValues) {
    const fullSeries = typeof buildContinuousDailySeries === 'function' ? buildContinuousDailySeries() : [];
    const last7 = fullSeries.slice(-7).map(d => ({ ...d }));

    // Sinkronkan titik hari ini dengan nilai live terbaru saat WIP aktif
    if (last7.length > 0 && liveValues && globalWipData && globalWipData.length > 0) {
        const lastEntry = last7[last7.length - 1];
        lastEntry.totalLoad = Math.round(Number(liveValues.load || 0));
        lastEntry.onSched = Math.round(Number(liveValues.onsched || 0));
        lastEntry.delay = Math.round(Number(liveValues.delay || 0));
        lastEntry.sh = Math.round(Number(liveValues.sh || 0));
        lastEntry.paylater = Math.round(Number(liveValues.paylater || 0));
        lastEntry.hasInput = true;
    }

    const themeCfg = typeof window.getThemeConfig === 'function' ? window.getThemeConfig() : null;
    const ct = themeCfg && themeCfg.chart ? themeCfg.chart : {};

    const specs = [
        { key: 'totalLoad', sparkId: 'ov-spark-load', deltaId: 'ov-delta-load', color: ct.trendLine || '#d4a843', higherIsGood: null },
        { key: 'onSched', sparkId: 'ov-spark-onsched', deltaId: 'ov-delta-onsched', color: ct.onSched || '#10b981', higherIsGood: true },
        { key: 'delay', sparkId: 'ov-spark-delay', deltaId: 'ov-delta-delay', color: ct.delay || '#ef4444', higherIsGood: false },
        { key: 'sh', sparkId: 'ov-spark-sh', deltaId: 'ov-delta-sh', color: ct.sh || '#f59e0b', higherIsGood: false },
        { key: 'paylater', sparkId: 'ov-spark-paylater', deltaId: 'ov-delta-paylater', color: ct.paylater || '#a855f7', higherIsGood: false }
    ];

    specs.forEach(spec => {
        const wrap = document.getElementById(spec.sparkId);
        const deltaEl = document.getElementById(spec.deltaId);
        const pts = last7.map(d => ({
            dateKey: d.dateKey,
            label: d.label || d.dateKey,
            dayName: d.dayName || '',
            hasInput: !!d.hasInput,
            value: Number(d[spec.key] || 0)
        }));

        if (wrap) {
            wrap.innerHTML = buildKpiSparklineSvg(pts, spec.color, `grad-${spec.sparkId}`);
        }

        if (deltaEl) {
            const validPts = pts.filter(p => p.hasInput);
            if (validPts.length >= 2) {
                const prevVal = validPts[0].value;
                const currVal = validPts[validPts.length - 1].value;
                const diff = currVal - prevVal;
                let text = '0%';
                if (prevVal > 0) {
                    const pct = ((diff / prevVal) * 100);
                    const sign = pct > 0 ? '+' : '';
                    text = `${sign}${Math.abs(pct) >= 100 ? Math.round(pct) : pct.toFixed(1)}%`;
                } else if (diff !== 0) {
                    text = `${diff > 0 ? '+' : ''}${Math.round(diff).toLocaleString('id-ID')}`;
                }

                deltaEl.classList.remove('is-good', 'is-bad', 'is-neutral');
                if (diff === 0 || spec.higherIsGood === null) {
                    deltaEl.classList.add('is-neutral');
                } else {
                    const isGood = spec.higherIsGood ? diff > 0 : diff < 0;
                    deltaEl.classList.add(isGood ? 'is-good' : 'is-bad');
                }
                const arrow = diff > 0 ? '▲' : (diff < 0 ? '▼' : '•');
                deltaEl.textContent = `${arrow} ${text}`;
                deltaEl.title = `Perbandingan 7 hari: ${Math.round(prevVal).toLocaleString('id-ID')} → ${Math.round(currVal).toLocaleString('id-ID')}`;
            } else {
                deltaEl.classList.remove('is-good', 'is-bad');
                deltaEl.classList.add('is-neutral');
                deltaEl.textContent = '7H';
                deltaEl.title = 'Menunggu minimal 2 hari riwayat untuk perbandingan';
            }
        }
    });
}

// ==========================================
// RINGKASAN DASHBOARD TAB SH, PAYLATER, ROCKET
// ==========================================
function updateShSummaryDashboard(dupReportArg) {
    const list = Array.isArray(globalShMaterials) ? globalShMaterials : [];
    const total = list.length;
    const openList = list.filter(isShItemOpen);
    const closedList = list.filter(isShItemClosed);
    const openCount = openList.length;
    const closedCount = closedList.length;

    const closedRate = total > 0 ? Math.round((closedCount / total) * 100) : 0;
    const openRate = total > 0 ? Math.round((openCount / total) * 100) : 0;

    const todayIso = getTodayDateStr();
    const todayIndo = todayIso.split('-').reverse().join('-');
    const closedToday = closedList.filter(sh => {
        const d = String(sh.tanggalKedatangan || '').trim();
        return d === todayIso || d === todayIndo;
    }).length;

    const impactedUidSet = new Set();
    let totalOpenCct = 0;
    let noEtaCount = 0;
    let noMclCount = 0;

    openList.forEach(sh => {
        if (Array.isArray(sh.targetUids)) sh.targetUids.forEach(u => impactedUidSet.add(u));
        totalOpenCct += Number(sh.totalCct || 0);
        if (!sh.estimasiKedatangan || String(sh.estimasiKedatangan).trim() === '') noEtaCount++;
        if (!sh.konfirmasiMcl || String(sh.konfirmasiMcl).trim() === '') noMclCount++;
    });

    safeSetText('sh-sum-total', total.toLocaleString('id-ID'));
    safeSetText('sh-sum-rate', `${closedRate}% Arrived`);
    const barEl = document.getElementById('sh-sum-bar');
    if (barEl) barEl.style.width = `${closedRate}%`;

    safeSetText('sh-sum-open', openCount.toLocaleString('id-ID'));
    safeSetText('sh-sum-open-pct', `${openRate}%`);
    safeSetText('sh-sum-closed', closedCount.toLocaleString('id-ID'));
    safeSetText('sh-sum-closed-today', `Hari ini: ${closedToday}`);
    safeSetText('sh-sum-impact-assy', impactedUidSet.size.toLocaleString('id-ID'));
    safeSetText('sh-sum-impact-cct', `Total CCT: ${Math.round(totalOpenCct).toLocaleString('id-ID')}`);
    safeSetText('sh-sum-no-eta', noEtaCount.toLocaleString('id-ID'));
    safeSetText('sh-sum-no-mcl', `Belum Konfirm. MCL: ${noMclCount.toLocaleString('id-ID')}`);
    updateShDuplicateAlertBanner(dupReportArg);
}

window.quickFilterShStatus = function(status) {
    const sel = document.getElementById('filter-sh-status');
    if (!sel) return;
    if (status === 'OPEN') {
        sel.value = Array.from(sel.options).some(o => o.value === 'OPEN') ? 'OPEN' : 'CND 1';
    } else if (status === 'DUPLIKAT_OPEN') {
        sel.value = 'DUPLIKAT_OPEN';
    } else {
        sel.value = status;
    }
    if (typeof renderShMaterials === 'function') renderShMaterials();
};

function updatePaylaterSummaryDashboard(masterIndexArg, evalCacheArg) {
    const { openRows, closedRows } = typeof getPaylaterPartitionedLists === 'function'
        ? getPaylaterPartitionedLists()
        : { openRows: (globalAssyPaylater || []).filter(r => r && !r.legacyBadgeOnly && r.dorongDate === null), closedRows: (globalAssyPaylater || []).filter(r => r && r.source === 'GSHEET' && r.dorongDate !== null) };
    const total = openRows.length + closedRows.length;
    const masterIndex = masterIndexArg || buildPaylaterMasterIndex(globalMasterData);

    let openTrueCount = 0;
    let openCndWipCount = 0;
    let totalOpenQty = 0;
    let totalOpenCct = 0;
    let agingCount = 0;
    const nowMs = Date.now();
    const countedCctUids = new Set();

    openRows.forEach(r => {
        const ev = (evalCacheArg && evalCacheArg.has(r.id))
            ? evalCacheArg.get(r.id)
            : evaluatePaylaterMasterMatch(r, masterIndex);
        const m = ev.match;
        if (m && ev.isClosedInDb) {
            openTrueCount++;
            const q = (r.qtyNum !== undefined && r.qtyNum > 0) ? r.qtyNum : (parsePaylaterQtyNum(r.qty) || parseFloat(m['QTY'] || 0) || 0);
            totalOpenQty += q;
            if (!countedCctUids.has(m._uid)) {
                countedCctUids.add(m._uid);
                let mTotalCct = parseFloat(m['TOTAL CCT'] || 0) || 0;
                if (!mTotalCct) {
                    const mq = parseFloat(m['QTY'] || 0) || 0;
                    const mc = parseFloat(m['CCT'] || m['QTY CCT'] || 0) || 0;
                    mTotalCct = mq * mc;
                }
                totalOpenCct += mTotalCct;
            }
        } else if (m && !ev.isClosedInDb) {
            openCndWipCount++;
        }

        const regMs = parsePaylaterDateToMs(r.tglRegist || r.scanoutDate);
        if (!isNaN(regMs) && (nowMs - regMs) > 2 * 86400000) {
            agingCount++;
        }
    });

    const closedCount = closedRows.length;
    const effectiveTotal = openTrueCount + closedCount;
    const closedRate = effectiveTotal > 0 ? Math.round((closedCount / effectiveTotal) * 100) : 0;
    const openRate = effectiveTotal > 0 ? Math.round((openTrueCount / effectiveTotal) * 100) : 0;

    const todayIso = getTodayDateStr();
    const todayIndo = todayIso.split('-').reverse().join('-');
    const closedToday = closedRows.filter(r => {
        const d = String(r.dorongDate || '').trim();
        return d === todayIso || d === todayIndo;
    }).length;

    safeSetText('py-sum-total', total.toLocaleString('id-ID'));
    safeSetText('py-sum-rate', `${closedRate}% Dorong`);
    const barEl = document.getElementById('py-sum-bar');
    if (barEl) barEl.style.width = `${closedRate}%`;

    safeSetText('py-sum-open', openTrueCount.toLocaleString('id-ID'));
    safeSetText('py-sum-open-pct', `${openRate}%`);
    safeSetText('py-sum-open-sub', openCndWipCount > 0
        ? `CLOSED PP • +${openCndWipCount} masih CND di WIP`
        : 'Sudah CLOSED PP • Menunggu dorong');
    safeSetText('py-sum-closed', closedCount.toLocaleString('id-ID'));
    safeSetText('py-sum-closed-today', `Hari ini: ${closedToday}`);
    safeSetText('py-sum-open-qty', Math.round(totalOpenQty).toLocaleString('id-ID'));
    safeSetText('py-sum-open-cct', `Total CCT: ${Math.round(totalOpenCct).toLocaleString('id-ID')}`);
    safeSetText('py-sum-aging', agingCount.toLocaleString('id-ID'));
}

window.quickFilterPaylaterStatus = function(status) {
    if (typeof window.switchPaylaterSubTab === 'function') {
        window.switchPaylaterSubTab(status === 'CLOSED' ? 'closed' : 'open');
    }
};

function updateRocketSummaryDashboard() {
    const list = Array.isArray(globalAssyRocket) ? globalAssyRocket : [];
    const total = list.length;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayMs = todayStart.getTime();

    const masterByRocketKey = new Map();
    if (Array.isArray(globalMasterData)) {
        for (let i = 0; i < globalMasterData.length; i++) {
            const m = globalMasterData[i];
            if (!m) continue;
            const rk = `${superCleanAssy(m.ASSY)}|${superCleanAssy(m.WP)}|${m.PERIODE}`;
            if (!masterByRocketKey.has(rk)) masterByRocketKey.set(rk, m);
        }
    }

    let openCount = 0;
    let closedCount = 0;
    let openQty = 0;
    let prioRocket = 0;
    let prioTop = 0;
    let prioUrgent = 0;
    let overdueCount = 0;

    list.forEach(r => {
        const mMatch = masterByRocketKey.get(`${r.assy}|${r.wp}|${r.periode}`);
        const isClosed = mMatch ? mMatch._status === 'CLOSED' : false;
        if (isClosed) {
            closedCount++;
        } else {
            openCount++;
            if (mMatch) openQty += parseFloat(mMatch.QTY || 0) || 0;
            if (r.prioritas === 'Rocket') prioRocket++;
            else if (r.prioritas === 'Top Urgent') prioTop++;
            else prioUrgent++;

            if (r.stwc && typeof parseIndoDate === 'function') {
                const targetTs = parseIndoDate(r.stwc);
                if (targetTs && !isNaN(targetTs) && targetTs < todayMs) overdueCount++;
            }
        }
    });

    const closedRate = total > 0 ? Math.round((closedCount / total) * 100) : 0;
    const openRate = total > 0 ? Math.round((openCount / total) * 100) : 0;

    safeSetText('rk-sum-total', total.toLocaleString('id-ID'));
    safeSetText('rk-sum-rate', `${closedRate}% Closed`);
    const barEl = document.getElementById('rk-sum-bar');
    if (barEl) barEl.style.width = `${closedRate}%`;

    safeSetText('rk-sum-open', openCount.toLocaleString('id-ID'));
    safeSetText('rk-sum-open-pct', `${openRate}%`);
    safeSetText('rk-sum-closed', closedCount.toLocaleString('id-ID'));
    safeSetText('rk-sum-closed-pct', `${closedRate}%`);
    safeSetText('rk-sum-prio-rocket', `Rocket: ${prioRocket}`);
    safeSetText('rk-sum-prio-top', `Top: ${prioTop}`);
    safeSetText('rk-sum-prio-urgent', `Urgent: ${prioUrgent}`);
    safeSetText('rk-sum-open-qty', Math.round(openQty).toLocaleString('id-ID'));
    safeSetText('rk-sum-overdue', `Lewat target tgl: ${overdueCount}`);
}

window.quickFilterRocketWip = function(status) {
    const sel = document.getElementById('filter-rocket-wip');
    if (!sel) return;
    sel.value = status;
    if (typeof renderRocketTable === 'function') renderRocketTable();
};

window.exportRocketToExcel = function() {
    if (!globalAssyRocket || globalAssyRocket.length === 0) {
        showToast('Tidak ada data Assy Rocket untuk di-export.', 'warning');
        return;
    }
    try {
        const masterByRocketKey = new Map();
        if (Array.isArray(globalMasterData)) {
            for (let i = 0; i < globalMasterData.length; i++) {
                const m = globalMasterData[i];
                if (!m) continue;
                const rk = `${superCleanAssy(m.ASSY)}|${superCleanAssy(m.WP)}|${m.PERIODE}`;
                if (!masterByRocketKey.has(rk)) masterByRocketKey.set(rk, m);
            }
        }
        const rows = globalAssyRocket.map(r => {
            const mMatch = masterByRocketKey.get(`${r.assy}|${r.wp}|${r.periode}`);
            return {
                'Prioritas': r.prioritas || 'Urgent',
                'Target Rocket': r.stwc || '-',
                'Periode': r.periode || '-',
                'Assy No': mMatch ? mMatch.ASSY : r.assy,
                'WP': mMatch ? mMatch.WP : r.wp,
                'Sisa Qty DB': mMatch ? (mMatch.QTY || 0) : 0,
                'Status WIP': mMatch ? mMatch._status : 'UNKNOWN',
                'Remarks': r.remarks || '-'
            };
        });
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, 'ASSY_ROCKET');
        XLSX.writeFile(wb, `Assy_Rocket_${getTodayDateStr()}.xlsx`);
        showToast('Data Assy Rocket berhasil di-export ke Excel!', 'success');
    } catch (e) {
        console.error(e);
        showToast('Gagal mengekspor data Assy Rocket.', 'error');
    }
};

// ==========================================
// QUICK ACTIONS RADIAL MENU (BOTTOM-RIGHT)
// ==========================================
window.toggleQuickActionsMenu = function(forceState) {
    const root = document.getElementById('qa-radial-root');
    const btn = document.getElementById('qa-radial-toggle');
    if (!root || !btn) return;
    const nextOpen = typeof forceState === 'boolean' ? forceState : !root.classList.contains('is-open');
    root.classList.toggle('is-open', nextOpen);
    btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
};

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        const root = document.getElementById('qa-radial-root');
        if (root && root.classList.contains('is-open')) {
            window.toggleQuickActionsMenu(false);
        }
    }
});

window.qaActionCreateSh = function() {
    window.toggleQuickActionsMenu(false);
    if (typeof requireAccess === 'function' && typeof openShInputModal === 'function') {
        requireAccess(['110603', '111111'], openShInputModal);
    } else if (typeof openShInputModal === 'function') {
        openShInputModal();
    }
};

window.qaActionExportReport = async function() {
    window.toggleQuickActionsMenu(false);

    const stats = window.currentGlobalReportStats || window.currentReportStats;
    if (!stats || !Array.isArray(globalWipData) || globalWipData.length === 0) {
        showToast('Data WIP belum siap untuk diexport.', 'warning');
        return;
    }

    // Salin format Report Text secara sinkron selagi user gesture aktif
    const today = new Date();
    const dateFormatted = today.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const reportText = `Report WIP PP Export Tanggal ${dateFormatted}\n\n` +
        `Total Loading = ${Number(stats.totalLoad || 0).toLocaleString('id-ID')}\n` +
        `On Schedule = ${Number(stats.onSched || 0).toLocaleString('id-ID')}\n` +
        `Delay = ${Number(stats.delay || 0).toLocaleString('id-ID')}\n` +
        `Shortage = ${Number(stats.sh || 0).toLocaleString('id-ID')}\n` +
        `Paylater = ${Number(stats.paylater || 0).toLocaleString('id-ID')}\n` +
        `FIFO = ${stats.fifoPct}%`;
    const copiedOk = typeof window.copyToClipboardText === 'function'
        ? window.copyToClipboardText(reportText, null, { silentToast: true })
        : false;

    // Pastikan tabel Resume Analisis Matriks ter-render terbaru meskipun user belum membuka tab Report WIP
    if (typeof renderReportWIP === 'function') {
        renderReportWIP();
    }

    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        setLoaderState('Export Report Paket...', 'Mengunduh Resume Tabel & Grand Total Trend (PP CCT)', 35, 'Langkah 1/2');
        overlay.classList.remove('hidden');
    }

    try {
        const matrixOk = typeof window.downloadResumeImage === 'function'
            ? await window.downloadResumeImage({ keepOverlay: true, silentToast: true })
            : false;

        if (overlay) {
            setLoaderState('Export Report Paket...', 'Mengunduh Grand Total Loading Trend (PP CCT)', 75, 'Langkah 2/2');
        }
        await new Promise(r => setTimeout(r, 380));

        const grandOk = typeof window.exportLoadingTrendPicture === 'function'
            ? await window.exportLoadingTrendPicture('GRAND', { keepOverlay: true, silentToast: true })
            : false;

        if (overlay) overlay.classList.add('hidden');

        if (matrixOk && grandOk && copiedOk) {
            showToast('Paket Report (Tabel Resume + Grand Trend PP CCT + Copy Text) berhasil!', 'success');
        } else {
            const parts = [];
            if (matrixOk) parts.push('Tabel Resume');
            if (grandOk) parts.push('Grand Trend PP CCT');
            if (copiedOk) parts.push('Report Text');
            showToast(parts.length ? `Export sebagian selesai: ${parts.join(', ')}.` : 'Gagal mengekspor paket report.', parts.length ? 'warning' : 'error');
        }
    } catch (err) {
        console.error('Export Report bundle error:', err);
        if (overlay) overlay.classList.add('hidden');
        showToast('Gagal mengekspor paket report.', 'error');
    }
};

window.qaActionExportView = function() {
    window.toggleQuickActionsMenu(false);
    const tab = window.currentActiveTab || 'overview';
    if (tab === 'overview') {
        if (window.activeOverviewSubTab === 'trend-daily' && typeof window.exportFifoDailyToExcel === 'function') {
            window.exportFifoDailyToExcel();
        } else if (typeof downloadOverviewImage === 'function') {
            downloadOverviewImage();
        }
    } else if (tab === 'report' && typeof downloadResumeImage === 'function') {
        downloadResumeImage();
    } else if (tab === 'control' && typeof window.exportControlDataXLSX === 'function') {
        window.exportControlDataXLSX();
    } else if (tab === 'sh' && typeof window.exportTabShToExcel === 'function') {
        window.exportTabShToExcel();
    } else if (tab === 'paylater' && typeof window.exportPaylaterToExcel === 'function') {
        window.exportPaylaterToExcel();
    } else if (tab === 'rocket' && typeof window.exportRocketToExcel === 'function') {
        window.exportRocketToExcel();
    } else if (typeof window.exportControlDataXLSX === 'function') {
        window.exportControlDataXLSX();
    } else {
        showToast('Tidak ada fitur export untuk tampilan ini.', 'info');
    }
};

window.qaActionRefreshDatabase = async function() {
    window.toggleQuickActionsMenu(false);
    const iconEl = document.getElementById('qa-refresh-icon');
    if (iconEl) iconEl.classList.add('qa-spinning');

    try {
        showToast('Menyegarkan database dari Server Cloud...', 'info');
        const [
            consolidatedMaster,
            upMasterFiles,
            upWipFiles,
            stwc,
            shMat,
            hist,
            paylater,
            rocket,
            cutoffKey,
            delayKey,
            lastWipDate,
            lastWipPeriodeWpp,
            closedTodayRec,
            prevWipSnap,
            pyLastSync,
            wuMaster,
            wuFiles
        ] = await Promise.all([
            loadDB('consolidated_master'),
            loadDB('uploaded_master_files'),
            loadDB('uploaded_wip_files'),
            loadDB('stwc_settings'),
            loadDB('sh_materials'),
            loadDB('daily_history'),
            loadDB('assy_paylater'),
            loadDB('assy_rocket'),
            loadDB('global_cutoff_key'),
            loadDB('global_delay_key'),
            loadDB('last_wip_date'),
            loadDB('last_wip_periode_wpp'),
            loadDB('closed_today_records'),
            loadDB('wip_prev_snapshot'),
            loadDB('paylater_last_sync'),
            loadDB('whereused_master'),
            loadDB('whereused_files')
        ]);

        if (Array.isArray(consolidatedMaster) && consolidatedMaster.length > 0) {
            globalMasterData = consolidatedMaster;
        }
        uploadedMasterFiles = Array.isArray(upMasterFiles) ? upMasterFiles : uploadedMasterFiles;
        uploadedWipFiles = Array.isArray(upWipFiles) ? upWipFiles : [];

        if (uploadedWipFiles.length > 0) {
            const wipResults = await Promise.all(uploadedWipFiles.map(f => loadDB('wip_file_' + f)));
            const merged = [];
            wipResults.forEach(arr => { if (Array.isArray(arr) && arr.length > 0) merged.push(...arr); });
            globalWipData = merged;
        } else {
            globalWipData = [];
        }

        globalSTWCSettings = stwc || {};
        if (Array.isArray(shMat)) {
            globalShMaterials = shMat;
            saveCachedShMaterials(globalShMaterials);
        }
        if (wuMaster && typeof wuMaster === 'object' && !Array.isArray(wuMaster)) {
            globalWhereUsedDB = wuMaster;
            saveCachedWhereUsedMaster(globalWhereUsedDB);
        }
        if (Array.isArray(wuFiles)) {
            uploadedWhereUsedFiles = wuFiles;
            saveCachedWhereUsedFiles(uploadedWhereUsedFiles);
        }
        if (typeof hydrateWhereUsedFromShHistory === 'function') {
            hydrateWhereUsedFromShHistory();
        }
        dailyHistory = Array.isArray(hist) ? hist : [];
        globalAssyPaylater = Array.isArray(paylater) ? paylater : [];
        if (pyLastSync) {
            window.paylaterLastSyncText = pyLastSync;
            safeSetText('py-last-sync-info', `Sync GSheet: ${pyLastSync}`);
            try { localStorage.setItem('ewip_paylater_last_sync', pyLastSync); } catch (e) {}
        }
        globalAssyRocket = Array.isArray(rocket) ? rocket : [];
        globalCutoffPWKey = cutoffKey || globalCutoffPWKey;
        globalDelayPWKey = delayKey || globalDelayPWKey;

        if (Array.isArray(lastWipPeriodeWpp) && lastWipPeriodeWpp.length > 0) {
            globalLastUniquePeriodeWPP = lastWipPeriodeWpp;
            saveCachedLastPeriodeWpp(globalLastUniquePeriodeWPP);
        }

        if (closedTodayRec && Array.isArray(closedTodayRec.items) && closedTodayRec.items.length > 0) {
            globalClosedTodayRecords = normalizeClosedTodayRecords(closedTodayRec);
            saveCachedClosedTodayRecords(globalClosedTodayRecords);
        }
        if (Array.isArray(prevWipSnap)) {
            globalPrevWipSnapshot = prevWipSnap;
        }

        window.lastWipUpdateDate = lastWipDate || null;
        safeSetText('info-last-sync', lastWipDate ? lastWipDate : '-');
        updateStaleWipBanner();

        updateWipDependencies();
        updateInputStats();
        updateGlobalThresholdUI();
        renderUploadedFiles();
        if (typeof updateWhereUsedStats === 'function') updateWhereUsedStats();
        if (typeof renderWhereUsedFiles === 'function') renderWhereUsedFiles();

        const activeTab = window.currentActiveTab || 'overview';
        markOtherTabsDirty(activeTab);
        if (activeTab === 'overview' && typeof renderOverviewDashboard === 'function') renderOverviewDashboard();
        else if (activeTab === 'report' && typeof renderReportWIP === 'function') renderReportWIP();
        else if (activeTab === 'control') {
            if (typeof renderControlPeriodeTabs === 'function') renderControlPeriodeTabs();
            if (typeof renderControlOutstanding === 'function') renderControlOutstanding(true);
        } else if (activeTab === 'sh' && typeof renderShMaterials === 'function') renderShMaterials();
        else if (activeTab === 'paylater' && typeof renderPaylaterTable === 'function') renderPaylaterTable();
        else if (activeTab === 'rocket' && typeof renderRocketTable === 'function') renderRocketTable();
        window.refreshLucideIcons(document.getElementById(`view-${activeTab}`));

        showToast('Database berhasil disegarkan!', 'success');
    } catch (err) {
        console.error('Refresh database failed:', err);
        showToast('Gagal menyegarkan database dari server.', 'error');
    } finally {
        if (iconEl) iconEl.classList.remove('qa-spinning');
    }
};

// ==========================================
// INDIKATOR TERAKHIR DIPERBAHARUI (GRADASI BAWAH LAYAR)
// ==========================================
function formatIndonesianLongDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return '-';
    const parts = dateStr.trim().split('-');
    if (parts.length === 3) {
        const dt = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        if (!isNaN(dt.getTime())) {
            return dt.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            });
        }
    }
    return dateStr;
}

function updateStaleWipBanner() {
    const footerEl = document.getElementById('ewip-stale-wip-footer');
    const dateEl = document.getElementById('ewip-stale-wip-date');
    if (!footerEl || !dateEl) return;

    const currentCycle = getWipCycleDateStr();
    const lastDate = window.lastWipUpdateDate ? String(window.lastWipUpdateDate).trim() : '';
    const hasWip = Array.isArray(globalWipData) && globalWipData.length > 0;

    // Tampil HANYA jika ada data WIP dari hari sebelumnya yang belum diperbarui hari ini
    if (hasWip && lastDate && lastDate !== currentCycle) {
        dateEl.textContent = formatIndonesianLongDate(lastDate);
        footerEl.classList.remove('hidden');
    } else {
        footerEl.classList.add('hidden');
    }
}


