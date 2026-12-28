// ==========================================
// AI-WIP — ASISTEN AGENT OTOMATIS E-WIP
// Menggantikan Manajemen Review & Komunikasi
// ==========================================
(function() {
    'use strict';

    const ALLOWED_ACTIONS = new Set([
        'export_daily_report_bundle',
        'export_resume_matrix_image',
        'export_overview_image',
        'export_trend_image',
        'export_sh_recap_image',
        'export_sh_excel',
        'export_assy_excel',
        'export_fifo_daily_excel',
        'export_paylater_excel',
        'export_rocket_excel',
        'copy_report_text',
        'display_data',
        'input_sh',
        'close_sh',
        'navigate_tab',
        'open_sh_detail',
    ]);

    const QUICK_STARTER_PROMPTS = [
        {
            icon: 'file-down',
            label: 'Export Gambar Matrix Report Harian',
            prompt: 'Export gambar matrix report harian',
            sub: 'Resume Matrix + Grand Total Trend PP + Copy Text'
        },
        {
            icon: 'trending-up',
            label: 'Export Trend PP Kategori REG',
            prompt: 'Export gambar total loading trend PP kategori REG',
            sub: 'Download grafik loading trend PNG'
        },
        {
            icon: 'table',
            label: 'Tampilkan Semua SH OPEN',
            prompt: 'Tampilkan semua data SH yang masih OPEN dalam bentuk teks siap copy',
            sub: 'Display langsung tanpa download Excel'
        },
        {
            icon: 'shield-alert',
            label: 'Cek Duplikat SH OPEN',
            prompt: 'Cek apakah ada duplikat material SH yang masih OPEN',
            sub: 'Audit otomatis daftar SH OPEN'
        },
        {
            icon: 'clipboard-list',
            label: 'Ringkasan Report WIP Hari Ini',
            prompt: 'Tampilkan ringkasan angka report WIP harian hari ini',
            sub: 'Loading, On Schedule, Delay, SH, FIFO%'
        },
        {
            icon: 'file-spreadsheet',
            label: 'Export Excel Data SH OPEN',
            prompt: 'Export excel semua data SH yang masih OPEN',
            sub: 'Sheet List SH + Detail Assy Terdampak'
        }
    ];

    const AI_WIP_EXCLUDED_PINS = new Set(['050205', '010625']); // MCL & PPIC (PPC)

    let aiWipMessages = [];
    let aiWipBusy = false;
    let aiWipOpen = false;
    let aiWipMaximized = false;
    let aiWipHasUnreadResult = false;
    let aiWipPanelPos = null; // { left, top } saat digeser di mode floating
    let aiWipPanelDragBound = false;
    let aiWipLiveStatusText = '';
    let aiWipCopyRegistry = new Map();
    let aiWipCopySeq = 1;

    function getAiWipAccessState() {
        const pin = (typeof activeUserPin !== 'undefined' && activeUserPin) ? String(activeUserPin).trim() : '';
        if (!pin) return 'logged_out';
        if (AI_WIP_EXCLUDED_PINS.has(pin)) return 'blocked';
        const profileName = (typeof AUTH_PROFILES !== 'undefined' && AUTH_PROFILES && AUTH_PROFILES[pin])
            ? String(AUTH_PROFILES[pin]).trim().toUpperCase()
            : '';
        if (profileName === 'MCL' || profileName === 'PPC' || profileName === 'PPIC') {
            return 'blocked';
        }
        return 'allowed';
    }

    window.canAccessAiWip = function() {
        return getAiWipAccessState() === 'allowed';
    };

    function esc(str) {
        if (typeof escapeHtml === 'function') return escapeHtml(str);
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escAttr(str) {
        if (typeof escapeHtmlAttr === 'function') return escapeHtmlAttr(str);
        return esc(str).replace(/`/g, '&#96;');
    }

    function formatSafeInlineMarkdown(rawText) {
        const safe = esc(String(rawText || ''));
        return safe
            .replace(/`([^`\n]+)`/g, '<code class="ai-wip-inline-code">$1</code>')
            .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
    }

    function registerCopyPayload(text) {
        const id = 'cp_' + (aiWipCopySeq++);
        aiWipCopyRegistry.set(id, String(text || ''));
        return id;
    }

    window.copyAiWipPayload = function(payloadId, btnEl, label) {
        const text = aiWipCopyRegistry.get(payloadId);
        if (text === undefined) {
            if (typeof showToast === 'function') showToast('Teks tidak tersedia untuk disalin.', 'warning');
            return;
        }
        if (typeof window.copyToClipboardText === 'function') {
            window.copyToClipboardText(text, label || 'Berhasil disalin ke Clipboard!');
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(() => {});
            if (typeof showToast === 'function') showToast(label || 'Berhasil disalin ke Clipboard!', 'success');
        }
        if (btnEl) {
            const orig = btnEl.dataset.origHtml || btnEl.innerHTML;
            btnEl.dataset.origHtml = orig;
            btnEl.innerHTML = '<i data-lucide="check" class="w-3.5 h-3.5"></i><span>Tersalin</span>';
            if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(btnEl);
            clearTimeout(btnEl._copyTimer);
            btnEl._copyTimer = setTimeout(() => {
                btnEl.innerHTML = orig;
                if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(btnEl);
            }, 1600);
        }
    };

    function refreshIconsInModal() {
        const modal = document.getElementById('chat-modal');
        if (!modal) return;
        if (typeof window.refreshLucideIcons === 'function') {
            window.refreshLucideIcons(modal);
        } else if (typeof lucide !== 'undefined' && lucide.createIcons) {
            lucide.createIcons();
        }
    }

    function scrollAiWipToBottom() {
        const feed = document.getElementById('ai-wip-messages');
        if (!feed) return;
        requestAnimationFrame(() => {
            feed.scrollTop = feed.scrollHeight;
        });
    }

    window.autoResizeAiWipInput = function(el) {
        if (!el) return;
        el.style.height = 'auto';
        const next = Math.min(el.scrollHeight, 160);
        el.style.height = Math.max(next, 28) + 'px';
    };

    window.handleAiWipInputKeydown = function(event) {
        if (!event) return;
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            window.sendAiWipPrompt();
        }
    };

    function clampFloatingPanelPosition(left, top, shellEl) {
        const rect = shellEl.getBoundingClientRect();
        const w = rect.width || 430;
        const h = rect.height || 540;
        const pad = 10;
        const maxLeft = Math.max(pad, window.innerWidth - w - pad);
        const maxTop = Math.max(pad, window.innerHeight - h - pad);
        return {
            left: Math.min(Math.max(pad, left), maxLeft),
            top: Math.min(Math.max(pad, top), maxTop)
        };
    }

    function applyFloatingPanelPosition() {
        const shellEl = document.getElementById('ai-wip-shell');
        if (!shellEl) return;
        if (aiWipMaximized) {
            shellEl.style.left = '';
            shellEl.style.top = '';
            shellEl.style.right = '';
            shellEl.style.bottom = '';
            return;
        }
        if (aiWipPanelPos && typeof aiWipPanelPos.left === 'number' && typeof aiWipPanelPos.top === 'number') {
            const clamped = clampFloatingPanelPosition(aiWipPanelPos.left, aiWipPanelPos.top, shellEl);
            aiWipPanelPos = clamped;
            shellEl.style.left = clamped.left + 'px';
            shellEl.style.top = clamped.top + 'px';
            shellEl.style.right = 'auto';
            shellEl.style.bottom = 'auto';
        } else {
            shellEl.style.left = '';
            shellEl.style.top = '';
            shellEl.style.right = '';
            shellEl.style.bottom = '';
        }
    }

    function bindFloatingPanelDrag() {
        if (aiWipPanelDragBound) return;
        const headerEl = document.getElementById('ai-wip-header-drag');
        const shellEl = document.getElementById('ai-wip-shell');
        if (!headerEl || !shellEl) return;
        aiWipPanelDragBound = true;

        let dragging = false;
        let startX = 0;
        let startY = 0;
        let origLeft = 0;
        let origTop = 0;
        let activePointerId = null;

        headerEl.addEventListener('pointerdown', (e) => {
            if (aiWipMaximized) return;
            if (e.button !== undefined && e.button !== 0) return;
            if (e.target && e.target.closest && e.target.closest('.ai-wip-header-controls')) return;

            const rect = shellEl.getBoundingClientRect();
            dragging = true;
            activePointerId = e.pointerId;
            startX = e.clientX;
            startY = e.clientY;
            origLeft = rect.left;
            origTop = rect.top;

            shellEl.style.left = origLeft + 'px';
            shellEl.style.top = origTop + 'px';
            shellEl.style.right = 'auto';
            shellEl.style.bottom = 'auto';
            shellEl.classList.add('is-dragging');
            try { headerEl.setPointerCapture(e.pointerId); } catch (err) {}
        });

        headerEl.addEventListener('pointermove', (e) => {
            if (!dragging || e.pointerId !== activePointerId) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const next = clampFloatingPanelPosition(origLeft + dx, origTop + dy, shellEl);
            aiWipPanelPos = next;
            shellEl.style.left = next.left + 'px';
            shellEl.style.top = next.top + 'px';
        });

        const finishDrag = (e) => {
            if (!dragging || (activePointerId !== null && e.pointerId !== activePointerId)) return;
            dragging = false;
            activePointerId = null;
            shellEl.classList.remove('is-dragging');
            try { headerEl.releasePointerCapture(e.pointerId); } catch (err) {}
        };

        headerEl.addEventListener('pointerup', finishDrag);
        headerEl.addEventListener('pointercancel', finishDrag);

        window.addEventListener('resize', () => {
            if (aiWipOpen && !aiWipMaximized && aiWipPanelPos) {
                applyFloatingPanelPosition();
            }
        });
    }

    function syncAiWipModeUI() {
        const accessState = getAiWipAccessState();
        const modal = document.getElementById('chat-modal');
        const sizeBtn = document.getElementById('btn-toggle-ai-wip-size');
        const fab = document.getElementById('ai-wip-fab');
        const sideItem = document.getElementById('ewip-macos-side-ai-wip');

        // Jika belum login atau akun MCL/PPIC, pastikan panel AI-WIP tertutup rapat
        if (accessState !== 'allowed' && aiWipOpen) {
            aiWipOpen = false;
            aiWipMaximized = false;
            if (modal) modal.classList.add('hidden');
        }

        if (modal) {
            modal.classList.toggle('is-maximized', aiWipMaximized);
            modal.classList.toggle('is-floating', !aiWipMaximized);
        }

        if (sizeBtn) {
            if (aiWipMaximized) {
                sizeBtn.title = 'Kecilkan jadi panel chat floating di kanan';
                sizeBtn.innerHTML = '<i data-lucide="minimize-2" class="w-3.5 h-3.5"></i><span class="ai-wip-size-label">Minimize</span>';
            } else {
                sizeBtn.title = 'Perlebar tampilan AI-WIP';
                sizeBtn.innerHTML = '<i data-lucide="maximize-2" class="w-3.5 h-3.5"></i><span class="ai-wip-size-label">Maximize</span>';
            }
            if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(sizeBtn);
        }

        if (sideItem) {
            sideItem.classList.toggle('hidden', accessState !== 'allowed');
        }

        if (fab) {
            if (accessState === 'blocked') {
                // Login sebagai MCL / PPIC -> sembunyikan tombol sepenuhnya
                fab.classList.add('hidden');
                fab.classList.remove('is-open', 'is-busy', 'has-unread', 'is-locked');
            } else if (accessState === 'logged_out') {
                // Belum login -> tampil sebagai tombol Gembok Login
                fab.classList.remove('hidden', 'is-open', 'is-busy', 'has-unread');
                fab.classList.add('is-locked');
                fab.setAttribute('aria-label', 'Login untuk akses AI-WIP');
                fab.title = 'Login (Gembok) untuk masuk & akses AI-WIP';
                if (fab.dataset.fabMode !== 'locked') {
                    fab.dataset.fabMode = 'locked';
                    fab.innerHTML = '<i data-lucide="lock" class="w-5 h-5 ai-wip-fab-icon"></i><span class="ai-wip-fab-label">Login</span><span id="ai-wip-fab-dot" class="ai-wip-fab-dot hidden"></span>';
                    if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(fab);
                }
            } else {
                // Sudah login (bukan MCL/PPIC) -> tampil sebagai tombol AI-WIP
                fab.classList.remove('hidden', 'is-locked');
                fab.setAttribute('aria-label', 'Buka AI-WIP Agent');
                if (fab.dataset.fabMode !== 'ai') {
                    fab.dataset.fabMode = 'ai';
                    fab.innerHTML = '<i data-lucide="sparkles" class="w-5 h-5 ai-wip-fab-icon"></i><span class="ai-wip-fab-label">AI-WIP</span><span id="ai-wip-fab-dot" class="ai-wip-fab-dot hidden"></span>';
                    if (typeof window.refreshLucideIcons === 'function') window.refreshLucideIcons(fab);
                }
                fab.classList.toggle('is-open', aiWipOpen);
                fab.classList.toggle('is-busy', aiWipBusy);
                fab.classList.toggle('has-unread', !aiWipOpen && !aiWipBusy && aiWipHasUnreadResult);
                fab.title = aiWipBusy
                    ? `AI-WIP sedang memproses: ${aiWipLiveStatusText || '...'}`
                    : (aiWipOpen ? 'Tutup panel AI-WIP' : 'Buka AI-WIP — Asisten Otomatis');

                const fabDot = document.getElementById('ai-wip-fab-dot');
                if (fabDot) {
                    fabDot.classList.toggle('hidden', aiWipOpen || (!aiWipBusy && !aiWipHasUnreadResult));
                    fabDot.classList.toggle('is-busy', aiWipBusy);
                }
            }
        }

        applyFloatingPanelPosition();
    }

    window.updateAiWipAccessUI = function() {
        syncAiWipModeUI();
    };

    function updateFloatingDockUI() {
        syncAiWipModeUI();
    }

    window.handleAiWipFabClick = function() {
        const accessState = getAiWipAccessState();
        if (accessState === 'blocked') {
            syncAiWipModeUI();
            return;
        }
        if (accessState === 'logged_out') {
            if (typeof requireAccess === 'function' && typeof AUTH_PROFILES !== 'undefined') {
                requireAccess(Object.keys(AUTH_PROFILES), () => {
                    syncAiWipModeUI();
                    if (typeof window.canAccessTab === 'function' && !window.canAccessTab(window.currentActiveTab)) {
                        if (typeof switchTab === 'function' && typeof window.getDefaultTabForRole === 'function') {
                            switchTab(window.getDefaultTabForRole());
                        }
                    } else if (typeof switchTab === 'function' && window.currentActiveTab) {
                        switchTab(window.currentActiveTab);
                    }
                    if (getAiWipAccessState() === 'allowed') {
                        window.openAiWipModal();
                    }
                }, {
                    title: 'Login Akses Akun',
                    description: 'Masukkan kode PIN Anda untuk keluar dari Mode Spectator dan membuka akses akun.'
                });
            }
            return;
        }
        window.toggleAiWipModal();
    };

    window.openAiWipModal = function() {
        const accessState = getAiWipAccessState();
        if (accessState === 'logged_out') {
            window.handleAiWipFabClick();
            return;
        }
        if (accessState === 'blocked') {
            window.closeAiWipModal();
            if (typeof showToast === 'function') {
                showToast('Fitur AI-WIP tidak tersedia untuk akun MCL / PPIC.', 'info');
            }
            return;
        }

        const modal = document.getElementById('chat-modal');
        if (!modal) return;
        bindFloatingPanelDrag();
        aiWipOpen = true;
        aiWipHasUnreadResult = false;
        modal.classList.remove('hidden');
        syncAiWipModeUI();
        renderAiWipMessages();
        setTimeout(() => {
            scrollAiWipToBottom();
            const input = document.getElementById('ai-wip-input');
            if (input && !aiWipBusy) input.focus();
        }, 60);
    };

    window.toggleAiWipModal = function() {
        const accessState = getAiWipAccessState();
        if (accessState !== 'allowed') {
            window.handleAiWipFabClick();
            return;
        }
        if (aiWipOpen) {
            window.closeAiWipModal();
        } else {
            window.openAiWipModal();
        }
    };

    window.minimizeAiWipModal = function() {
        if (getAiWipAccessState() !== 'allowed') {
            window.closeAiWipModal();
            return;
        }
        aiWipMaximized = false;
        if (!aiWipOpen) {
            window.openAiWipModal();
        } else {
            syncAiWipModeUI();
            scrollAiWipToBottom();
        }
    };

    window.maximizeAiWipModal = function() {
        if (getAiWipAccessState() !== 'allowed') {
            window.closeAiWipModal();
            return;
        }
        aiWipMaximized = true;
        if (!aiWipOpen) {
            window.openAiWipModal();
        } else {
            syncAiWipModeUI();
            scrollAiWipToBottom();
        }
    };

    window.toggleAiWipMaximize = function() {
        if (aiWipMaximized) window.minimizeAiWipModal();
        else window.maximizeAiWipModal();
    };

    window.restoreAiWipModal = function() {
        window.openAiWipModal();
    };

    window.handleAiWipBackdropClick = function() {
        // Di mode maximized, klik area luar otomatis mengecilkan kembali ke floating panel vertikal di kanan
        if (aiWipMaximized) {
            window.minimizeAiWipModal();
        }
    };

    window.closeAiWipModal = function() {
        const modal = document.getElementById('chat-modal');
        if (modal) modal.classList.add('hidden');
        aiWipOpen = false;
        syncAiWipModeUI();
    };

    window.resetAiWipChat = function() {
        if (aiWipBusy) return;
        aiWipMessages = [];
        aiWipCopyRegistry.clear();
        aiWipHasUnreadResult = false;
        renderAiWipMessages();
        syncAiWipModeUI();
        const input = document.getElementById('ai-wip-input');
        if (input) {
            input.value = '';
            window.autoResizeAiWipInput(input);
            input.focus();
        }
    };

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('chat-modal');
            const authModal = document.getElementById('auth-modal');
            const authOpen = authModal && !authModal.classList.contains('hidden');
            if (modal && !modal.classList.contains('hidden') && !authOpen) {
                if (aiWipMaximized) window.minimizeAiWipModal();
                else window.closeAiWipModal();
            }
        }
    });

    // ==========================================
    // KONTEKS LIVE APLIKASI UNTUK AI
    // ==========================================
    function buildAiWipContext() {
        const shList = Array.isArray(globalShMaterials) ? globalShMaterials : [];
        const openSh = shList.filter(m => typeof isShItemOpen === 'function' ? isShItemOpen(m) : m.tanggalKedatangan === null);
        const closedSh = shList.filter(m => typeof isShItemClosed === 'function' ? isShItemClosed(m) : m.tanggalKedatangan !== null);
        const dupReport = typeof getDuplicateOpenShReport === 'function' ? getDuplicateOpenShReport() : { duplicatePartCount: 0 };
        const periods = typeof getAvailableShPeriodeWPP === 'function' ? getAvailableShPeriodeWPP() : [];
        const wuCount = globalWhereUsedDB ? Object.keys(globalWhereUsedDB).length : 0;
        const paylaterOpen = Array.isArray(globalAssyPaylater)
            ? globalAssyPaylater.filter(p => !p.status || String(p.status).toUpperCase() !== 'CLOSED').length
            : 0;

        return {
            activeTab: window.currentActiveTab || 'overview',
            todayDate: typeof getTodayDateStr === 'function' ? getTodayDateStr() : new Date().toISOString().slice(0, 10),
            cutoffKey: globalCutoffPWKey || '',
            delayKey: globalDelayPWKey || '',
            categories: Array.isArray(CATEGORIES) ? CATEGORIES : ['ADD', 'CAT', 'REG', 'SMC', 'SMV'],
            availablePeriods: periods.slice(0, 40),
            shOpenCount: openSh.length,
            shClosedCount: closedSh.length,
            shDuplicateOpenCount: dupReport.duplicatePartCount || 0,
            whereUsedPartsCount: wuCount,
            masterCount: Array.isArray(globalMasterData) ? globalMasterData.length : 0,
            wipCount: Array.isArray(globalWipData) ? globalWipData.length : 0,
            paylaterOpenCount: paylaterOpen,
            rocketCount: Array.isArray(globalAssyRocket) ? globalAssyRocket.length : 0,
            sampleOpenShParts: openSh.slice(0, 25).map(m => m.partName || m.itemId || '').filter(Boolean)
        };
    }

    // ==========================================
    // PARSER & FILTER HELPER (TYPO-TOLERAN)
    // ==========================================
    function cleanPartTokens(rawArr) {
        const tokens = [];
        const list = Array.isArray(rawArr) ? rawArr : (rawArr ? [rawArr] : []);
        list.forEach(entry => {
            String(entry || '')
                .split(/[\r\n,;|\t]+/)
                .forEach(piece => {
                    const cleaned = piece
                        .replace(/^\s*(?:[-*•]+|\d+[.)])\s+/, '')
                        .trim();
                    if (cleaned) tokens.push(cleaned);
                });
        });
        return tokens;
    }

    function normalizeKey(str) {
        if (typeof normalizeShPartKey === 'function') return normalizeShPartKey(str);
        return String(str || '').trim().replace(/\s+/g, ' ').toUpperCase();
    }

    function normalizeCompact(str) {
        return String(str || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    }

    function parseWpSpec(wpList) {
        const raw = Array.isArray(wpList) ? wpList : (wpList ? [wpList] : []);
        const exactUpper = new Set();
        const numbers = new Set();
        const ranges = [];

        raw.forEach(item => {
            const s = String(item || '')
                .toUpperCase()
                .replace(/\bWP\b/g, '')
                .replace(/\s*(?:SAMPAI|DAMPAI|SMPE|SD|S\/D|HINGGA|TO)\s*/g, '-')
                .trim();
            if (!s) return;

            s.split(/[,;/\s]+/).forEach(part => {
                const tok = part.trim();
                if (!tok) return;

                const rangeMatch = tok.match(/^(\d{1,3})[A-Z]*-(\d{1,3})[A-Z]*$/);
                if (rangeMatch) {
                    const a = parseInt(rangeMatch[1], 10);
                    const b = parseInt(rangeMatch[2], 10);
                    if (!Number.isNaN(a) && !Number.isNaN(b)) {
                        ranges.push([Math.min(a, b), Math.max(a, b)]);
                        return;
                    }
                }

                const pwMatch = tok.match(/^\d{4}_(\d{1,3}[A-Z]*)$/);
                const candidate = pwMatch ? pwMatch[1] : tok;

                if (/^\d{1,3}$/.test(candidate)) {
                    numbers.add(parseInt(candidate, 10));
                } else {
                    exactUpper.add(candidate);
                    const numM = candidate.match(/^(\d{1,3})/);
                    if (numM && !/[A-Z]/.test(candidate)) {
                        numbers.add(parseInt(numM[1], 10));
                    }
                }
            });
        });

        const active = exactUpper.size > 0 || numbers.size > 0 || ranges.length > 0;
        return { active, exactUpper, numbers, ranges };
    }

    function matchesWpSpec(wpVal, spec) {
        if (!spec || !spec.active) return true;
        const rawUpper = String(wpVal || '').trim().toUpperCase();
        if (!rawUpper) return false;
        const wpp = typeof getWPP === 'function' ? String(getWPP(rawUpper)).toUpperCase() : rawUpper;

        if (spec.exactUpper.has(rawUpper) || spec.exactUpper.has(wpp)) return true;

        const numMatch = rawUpper.match(/(\d{1,3})/);
        if (numMatch) {
            const n = parseInt(numMatch[1], 10);
            if (spec.numbers.has(n)) return true;
            for (let i = 0; i < spec.ranges.length; i++) {
                if (n >= spec.ranges[i][0] && n <= spec.ranges[i][1]) return true;
            }
        }
        return false;
    }

    function resolvePeriodRangeKeys(periodStart, periodEnd) {
        const allKeys = typeof getAvailableShPeriodeWPP === 'function' ? getAvailableShPeriodeWPP() : [];
        const rawStart = String(periodStart || '').trim();
        const rawEnd = String(periodEnd || '').trim();

        if (!rawStart && !rawEnd) return { active: false, keySet: null, resolvedStart: '', resolvedEnd: '' };
        if (allKeys.length === 0) return { active: false, keySet: null, resolvedStart: rawStart, resolvedEnd: rawEnd };

        const normalizePeriodToken = (v) => String(v || '').trim().replace(/[\/\-]+/g, '_').toUpperCase();
        const isNow = (v) => /^(sekarang|now|latest|terbaru|akhir)$/i.test(String(v || '').trim());

        const findStartIdx = (val) => {
            if (!val) return 0;
            const norm = normalizePeriodToken(val);
            let idx = allKeys.findIndex(k => k.toUpperCase() === norm);
            if (idx !== -1) return idx;
            idx = allKeys.findIndex(k => k.toUpperCase().startsWith(norm));
            if (idx !== -1) return idx;
            // Coba match hanya WP jika user tulis angka WP
            const wpOnly = norm.replace(/^WP_?/, '');
            idx = allKeys.findIndex(k => k.toUpperCase().endsWith('_' + wpOnly));
            return idx;
        };

        const findEndIdx = (val) => {
            if (!val || isNow(val)) return allKeys.length - 1;
            const norm = normalizePeriodToken(val);
            let idx = allKeys.findIndex(k => k.toUpperCase() === norm);
            if (idx !== -1) return idx;
            for (let i = allKeys.length - 1; i >= 0; i--) {
                if (allKeys[i].toUpperCase().startsWith(norm)) return i;
            }
            const wpOnly = norm.replace(/^WP_?/, '');
            for (let i = allKeys.length - 1; i >= 0; i--) {
                if (allKeys[i].toUpperCase().endsWith('_' + wpOnly)) return i;
            }
            return -1;
        };

        let sIdx = findStartIdx(rawStart);
        let eIdx = findEndIdx(rawEnd);
        if (sIdx === -1 && eIdx === -1) {
            return { active: true, keySet: new Set(), resolvedStart: rawStart, resolvedEnd: rawEnd, notFound: true };
        }
        if (sIdx === -1) sIdx = 0;
        if (eIdx === -1) eIdx = allKeys.length - 1;
        if (sIdx > eIdx) {
            const tmp = sIdx;
            sIdx = eIdx;
            eIdx = tmp;
        }

        const slice = allKeys.slice(sIdx, eIdx + 1);
        return {
            active: true,
            keySet: new Set(slice),
            resolvedStart: slice[0] || rawStart,
            resolvedEnd: isNow(rawEnd) ? 'Sekarang' : (slice[slice.length - 1] || rawEnd)
        };
    }

    function getMasterPwKey(row) {
        return (row.PERIODE || '-') + '_' + (typeof getWPP === 'function' ? getWPP(String(row.WP || '-').trim()) : String(row.WP || '-').trim());
    }

    function matchesMaterialTokens(sh, tokens) {
        if (!tokens || tokens.length === 0) return true;
        const pNorm = normalizeKey(sh.partName || '');
        const iNorm = normalizeKey(sh.itemId || '');
        const pComp = normalizeCompact(sh.partName || '');
        const iComp = normalizeCompact(sh.itemId || '');

        return tokens.some(tok => {
            const tNorm = normalizeKey(tok);
            const tComp = normalizeCompact(tok);
            if (!tNorm) return false;
            return (
                pNorm === tNorm ||
                iNorm === tNorm ||
                pNorm.includes(tNorm) ||
                iNorm.includes(tNorm) ||
                (tComp.length >= 4 && (pComp.includes(tComp) || iComp.includes(tComp)))
            );
        });
    }

    function buildMasterMapByUid() {
        const map = new Map();
        (globalMasterData || []).forEach(m => {
            if (m && m._uid !== undefined) map.set(m._uid, m);
        });
        return map;
    }

    function filterShItems(action) {
        const tokens = cleanPartTokens(action.materials);
        const statusFilter = String(action.status || 'ALL').trim().toUpperCase();
        const catFilter = String(action.category || '').trim().toUpperCase();
        const periodSpec = resolvePeriodRangeKeys(action.periodStart, action.periodEnd);
        const wpSpec = parseWpSpec(action.wpList);
        const dupReport = statusFilter === 'DUPLIKAT_OPEN' && typeof getDuplicateOpenShReport === 'function'
            ? getDuplicateOpenShReport()
            : null;
        const masterMap = (periodSpec.active || wpSpec.active) ? buildMasterMapByUid() : null;

        let list = Array.isArray(globalShMaterials) ? [...globalShMaterials] : [];

        if (tokens.length > 0) {
            list = list.filter(sh => matchesMaterialTokens(sh, tokens));
        }

        if (catFilter && catFilter !== 'ALL') {
            list = list.filter(sh => String(sh.type || '').toUpperCase().includes(catFilter));
        }

        if (statusFilter === 'OPEN') {
            list = list.filter(sh => typeof isShItemOpen === 'function' ? isShItemOpen(sh) : sh.tanggalKedatangan === null);
        } else if (statusFilter === 'ARRIVED' || statusFilter === 'CLOSED') {
            list = list.filter(sh => typeof isShItemClosed === 'function' ? isShItemClosed(sh) : sh.tanggalKedatangan !== null);
        } else if (statusFilter === 'DUPLIKAT_OPEN' && dupReport) {
            list = list.filter(sh => dupReport.duplicateIds.has(String(sh.id)));
        }

        if (periodSpec.active || wpSpec.active) {
            list = list.filter(sh => {
                const uids = Array.isArray(sh.targetUids) ? sh.targetUids : [];
                if (uids.length > 0 && masterMap) {
                    const anyAssyMatch = uids.some(uid => {
                        const m = masterMap.get(uid);
                        if (!m) return false;
                        if (periodSpec.active && !periodSpec.keySet.has(getMasterPwKey(m))) return false;
                        if (wpSpec.active && !matchesWpSpec(m.WP, wpSpec)) return false;
                        return true;
                    });
                    if (anyAssyMatch) return true;
                }
                // Fallback cek startPeriod/endPeriod jika tidak ada uids match
                if (periodSpec.active && !wpSpec.active && sh.startPeriod) {
                    return periodSpec.keySet.has(sh.startPeriod) || (sh.endPeriod && periodSpec.keySet.has(sh.endPeriod));
                }
                return false;
            });
        }

        return { list, periodSpec, wpSpec, tokens };
    }

    function buildFilteredShFlatRows(shList, periodSpec, wpSpec, assyQuery) {
        const masterMap = buildMasterMapByUid();
        const assyQ = String(assyQuery || '').trim().toUpperCase();
        const assyQClean = typeof superCleanAssy === 'function' ? superCleanAssy(assyQ) : assyQ;
        const rows = [];

        shList.forEach(sh => {
            const uids = Array.isArray(sh.targetUids) ? sh.targetUids : [];
            uids.forEach(uid => {
                const m = masterMap.get(uid);
                if (!m) return;
                if (periodSpec && periodSpec.active && !periodSpec.keySet.has(getMasterPwKey(m))) return;
                if (wpSpec && wpSpec.active && !matchesWpSpec(m.WP, wpSpec)) return;
                if (assyQ) {
                    const rawA = String(m.ASSY || '').toUpperCase();
                    const cleanA = typeof superCleanAssy === 'function' ? superCleanAssy(m.ASSY) : rawA;
                    if (!rawA.includes(assyQ) && !cleanA.includes(assyQClean)) return;
                }

                const cleanA = typeof superCleanAssy === 'function' ? superCleanAssy(m.ASSY) : String(m.ASSY || '');
                const usage = (sh.assyUsageMap && sh.assyUsageMap[cleanA]) ? sh.assyUsageMap[cleanA] : 1;
                const qty = parseFloat(m.QTY || 0);
                const needMat = qty * usage;
                const jmlCct = parseFloat(m['CCT'] || m['QTY CCT'] || 0);
                const qtyCct = qty * jmlCct;

                rows.push({
                    "MATERIAL / PART NAME": sh.partName || sh.itemId || '-',
                    "KATEGORI SH": sh.type || '-',
                    "STATUS SH": sh.tanggalKedatangan ? 'ARRIVED' : 'OPEN',
                    "TGL INPUT SH": sh.tanggalSH || '-',
                    "TGL KEDATANGAN": sh.tanggalKedatangan || '-',
                    "KONFIRMASI MCL": sh.konfirmasiMcl || '-',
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
            });
        });

        rows.sort((a, b) => {
            if (a["STATUS SH"] !== b["STATUS SH"]) return b["STATUS SH"].localeCompare(a["STATUS SH"]);
            if (a["MATERIAL / PART NAME"] !== b["MATERIAL / PART NAME"]) return a["MATERIAL / PART NAME"].localeCompare(b["MATERIAL / PART NAME"]);
            if (typeof parseIndoDate === 'function') return parseIndoDate(a.STWC) - parseIndoDate(b.STWC);
            return String(a.PERIODE).localeCompare(String(b.PERIODE));
        });

        return rows;
    }

    function filterMasterAssyRows(action) {
        const wpSpec = parseWpSpec(action.wpList);
        const periodSpec = resolvePeriodRangeKeys(action.periodStart, action.periodEnd);
        const catFilter = String(action.category || '').trim().toUpperCase();
        const statusFilter = String(action.status || '').trim().toUpperCase();
        const custFilter = String(action.customer || '').trim().toUpperCase();
        const lineFilter = String(action.line || '').trim().toUpperCase();
        const assyQ = String(action.assyQuery || '').trim().toUpperCase();
        const matTokens = cleanPartTokens(action.materials);

        const lookup = typeof buildControlLookupMaps === 'function' ? buildControlLookupMaps() : {
            shByUid: new Map(),
            pyByUid: new Map(),
            pyByCleanAssyLot: new Map(),
            rocketByKey: new Map()
        };

        let matUidSet = null;
        if (matTokens.length > 0) {
            matUidSet = new Set();
            (globalShMaterials || []).forEach(sh => {
                if (matchesMaterialTokens(sh, matTokens) && Array.isArray(sh.targetUids)) {
                    sh.targetUids.forEach(u => matUidSet.add(u));
                }
            });
        }

        const allKeys = typeof getAvailableShPeriodeWPP === 'function' ? getAvailableShPeriodeWPP() : [];
        const delayIdx = globalDelayPWKey ? allKeys.indexOf(globalDelayPWKey) : -1;

        const rows = (globalMasterData || []).filter(row => {
            if (!row) return false;
            if (wpSpec.active && !matchesWpSpec(row.WP, wpSpec)) return false;
            if (periodSpec.active && !periodSpec.keySet.has(getMasterPwKey(row))) return false;

            if (catFilter && catFilter !== 'ALL') {
                const rowCat = typeof getCategoryName === 'function' ? String(getCategoryName(row) || '').toUpperCase() : '';
                if (rowCat !== catFilter) return false;
            }

            if (statusFilter && statusFilter !== 'ALL') {
                const rowSt = String(row._status || 'CND 1').toUpperCase();
                if (statusFilter === 'DELAY') {
                    if (rowSt === 'CLOSED') return false;
                    const idx = allKeys.indexOf(getMasterPwKey(row));
                    if (delayIdx === -1 || idx === -1 || idx > delayIdx) return false;
                } else if (statusFilter === 'ONSCHED' || statusFilter === 'ON SCHEDULE') {
                    if (rowSt === 'CLOSED') return false;
                    const idx = allKeys.indexOf(getMasterPwKey(row));
                    if (delayIdx !== -1 && idx !== -1 && idx <= delayIdx) return false;
                } else if (rowSt !== statusFilter) {
                    return false;
                }
            }

            if (custFilter) {
                const c = String(row.CUSTOMER || row.CUST || row['CUSTOMER NAME'] || '').toUpperCase();
                if (!c.includes(custFilter)) return false;
            }

            if (lineFilter) {
                const l = String(row.LINE || row['LINE NO'] || '').toUpperCase();
                if (!l.includes(lineFilter)) return false;
            }

            if (assyQ) {
                const a = String(row.ASSY || '').toUpperCase();
                const ca = typeof superCleanAssy === 'function' ? superCleanAssy(row.ASSY) : a;
                const cq = typeof superCleanAssy === 'function' ? superCleanAssy(assyQ) : assyQ;
                if (!a.includes(assyQ) && !ca.includes(cq)) return false;
            }

            if (matUidSet && !matUidSet.has(row._uid)) return false;

            if (action.onlySh) {
                const impacts = lookup.shByUid.get(row._uid) || [];
                if (impacts.length === 0) return false;
            }

            if (action.onlyPaylater) {
                const pyDirect = lookup.pyByUid.get(row._uid) || [];
                const cleanA = typeof superCleanAssy === 'function' ? superCleanAssy(row.ASSY || '') : '';
                const pyLot = lookup.pyByCleanAssyLot.get(cleanA) || [];
                if (pyDirect.length === 0 && pyLot.length === 0) return false;
            }

            return true;
        });

        return { rows, lookup };
    }

    // ==========================================
    // FORMATTER TEKS & TABEL SIAP COPY
    // ==========================================
    function formatColumnsAscii(headers, rowMatrix, maxPreviewRows = 100) {
        const previewRows = rowMatrix.slice(0, maxPreviewRows);
        const widths = headers.map((h, colIdx) => {
            let maxW = String(h).length;
            previewRows.forEach(r => {
                const len = String(r[colIdx] ?? '').length;
                if (len > maxW) maxW = len;
            });
            return Math.min(maxW, 34);
        });

        const padCell = (val, w) => {
            const s = String(val ?? '');
            const clipped = s.length > w ? s.slice(0, Math.max(1, w - 1)) + '…' : s;
            return clipped.padEnd(w, ' ');
        };

        const headerLine = headers.map((h, i) => padCell(h, widths[i])).join(' | ');
        const sepLine = widths.map(w => '-'.repeat(w)).join('-+-');
        const bodyLines = previewRows.map(r => r.map((v, i) => padCell(v, widths[i])).join(' | '));
        const fullBodyLines = rowMatrix.map(r => r.map((v, i) => padCell(v, widths[i])).join(' | '));

        return {
            previewText: [headerLine, sepLine, ...bodyLines].join('\n'),
            fullText: [headerLine, sepLine, ...fullBodyLines].join('\n'),
            tsvText: [headers.join('\t'), ...rowMatrix.map(r => r.map(v => String(v ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t'))].join('\n'),
            truncated: rowMatrix.length > maxPreviewRows,
            shownCount: previewRows.length,
            totalCount: rowMatrix.length
        };
    }

    function buildDailyReportTextString() {
        const stats = window.currentGlobalReportStats || window.currentReportStats;
        if (!stats) return '';
        const today = new Date();
        const dateFormatted = today.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        return [
            `Report WIP PP Export Tanggal ${dateFormatted}`,
            '',
            `Total Loading = ${Math.round(stats.totalLoad || 0).toLocaleString('id-ID')}`,
            `On Schedule = ${Math.round(stats.onSched || 0).toLocaleString('id-ID')}`,
            `Delay = ${Math.round(stats.delay || 0).toLocaleString('id-ID')}`,
            `Shortage = ${Math.round(stats.sh || 0).toLocaleString('id-ID')}`,
            `Paylater = ${Math.round(stats.paylater || 0).toLocaleString('id-ID')}`,
            `FIFO = ${stats.fifoPct ?? 0}%`
        ].join('\n');
    }

    // ==========================================
    // HELPER: PIN OTORISASI UNTUK MUTASI SH
    // ==========================================
    function ensureShMutationAccess() {
        const allowedPins = ['110603', '111111'];
        if (typeof activeUserPin !== 'undefined' && allowedPins.includes(activeUserPin)) {
            return Promise.resolve(true);
        }
        if (typeof requireAccess !== 'function') {
            return Promise.resolve(true);
        }

        return new Promise((resolve) => {
            let done = false;
            const finish = (ok) => {
                if (done) return;
                done = true;
                resolve(ok);
            };

            requireAccess(allowedPins, () => finish(true));

            const authModal = document.getElementById('auth-modal');
            if (authModal) {
                const obs = new MutationObserver(() => {
                    if (authModal.classList.contains('hidden')) {
                        obs.disconnect();
                        setTimeout(() => {
                            const granted = typeof activeUserPin !== 'undefined' && allowedPins.includes(activeUserPin);
                            finish(granted);
                        }, 60);
                    }
                });
                obs.observe(authModal, { attributes: true, attributeFilter: ['class'] });
            }
        });
    }

    // ==========================================
    // HELPER: SEMBUNYIKAN PANEL SEMENTARA SAAT CAPTURE GAMBAR
    // ==========================================
    async function withModalTemporarilyHidden(fn) {
        const modal = document.getElementById('chat-modal');
        const wasOpen = modal && !modal.classList.contains('hidden');
        if (wasOpen) modal.classList.add('hidden');
        try {
            await new Promise(r => setTimeout(r, 90));
            return await fn();
        } finally {
            if (wasOpen && modal && aiWipOpen) {
                modal.classList.remove('hidden');
                syncAiWipModeUI();
                scrollAiWipToBottom();
            }
        }
    }

    function refreshAllVisibleDashboards() {
        try { if (typeof renderShMaterials === 'function') renderShMaterials(); } catch (e) {}
        try {
            const v = document.getElementById('view-overview');
            if (v && !v.classList.contains('hidden') && typeof renderOverviewDashboard === 'function') renderOverviewDashboard();
        } catch (e) {}
        try {
            const v = document.getElementById('view-report');
            if (v && !v.classList.contains('hidden') && typeof renderReportWIP === 'function') renderReportWIP();
        } catch (e) {}
        try {
            const v = document.getElementById('view-control');
            if (v && !v.classList.contains('hidden') && typeof renderControlOutstanding === 'function') renderControlOutstanding();
        } catch (e) {}
    }

    // ==========================================
    // EKSEKUTOR AKSI: INPUT SH (SINGLE / BULK PASTE)
    // ==========================================
    async function executeAiInputSh(action) {
        const tokens = cleanPartTokens(action.materials);
        if (tokens.length === 0) {
            return {
                status: 'warning',
                title: 'Input SH Material',
                summary: 'Tidak ada nama part / item ID yang terdeteksi dari pesan Anda.'
            };
        }

        const hasAccess = await ensureShMutationAccess();
        if (!hasAccess) {
            return {
                status: 'warning',
                title: 'Otorisasi PIN Dibatalkan',
                summary: 'Input SH membutuhkan validasi PIN terlebih dahulu. Tidak ada data yang diubah.'
            };
        }

        const wuDb = globalWhereUsedDB || {};
        const wuKeys = Object.keys(wuDb);
        if (wuKeys.length === 0) {
            return {
                status: 'error',
                title: 'Master Where-Used Masih Kosong',
                summary: 'Database Master Where-Used belum memiliki data. Upload file Where-Used di menu Master Data (MPP) atau gunakan fitur Input SH (Batch / Single) terlebih dahulu.'
            };
        }

        const shPeriodeList = typeof getAvailableShPeriodeWPP === 'function' ? getAvailableShPeriodeWPP() : [];
        if (shPeriodeList.length === 0) {
            return {
                status: 'error',
                title: 'Data Periode WIP Belum Tersedia',
                summary: 'Periode WIP belum tersedia di Master/WIP Database sehingga perhitungan dampak SH tidak dapat dilakukan.'
            };
        }

        // Default rentang awal = paling awal, akhir = Sekarang
        let pStart = shPeriodeList[0];
        let pEnd = 'Sekarang';
        let validKeys = [...shPeriodeList];
        if (action.periodStart || action.periodEnd) {
            const pRange = resolvePeriodRangeKeys(action.periodStart || shPeriodeList[0], action.periodEnd || 'Sekarang');
            if (pRange.active && pRange.keySet && pRange.keySet.size > 0) {
                pStart = pRange.resolvedStart || shPeriodeList[0];
                pEnd = pRange.resolvedEnd || 'Sekarang';
                validKeys = Array.from(pRange.keySet);
            }
        }
        const validKeySet = new Set(validKeys);

        // Bangun index Where-Used (exact normalized & compact)
        const wuByNorm = new Map();
        const wuByCompact = new Map();
        wuKeys.forEach(k => {
            const entry = wuDb[k];
            if (!entry) return;
            const kn = normalizeKey(k);
            const pn = normalizeKey(entry.p || k);
            wuByNorm.set(kn, k);
            wuByNorm.set(pn, k);
            const pc = normalizeCompact(entry.p || k);
            if (pc) {
                if (!wuByCompact.has(pc)) wuByCompact.set(pc, []);
                wuByCompact.get(pc).push(k);
            }
        });

        const openMap = typeof getOpenShByKeyMap === 'function' ? getOpenShByKeyMap() : null;
        const wipMap = new Map();
        (globalWipData || []).forEach(w => wipMap.set(w._uid, w));

        const seenInBatch = new Set();
        const validItems = [];
        const invalidItems = [];

        for (const rawTok of tokens) {
            const normTok = normalizeKey(rawTok);
            const compTok = normalizeCompact(rawTok);

            let matchedWuKey = wuByNorm.get(normTok) || null;
            if (!matchedWuKey && compTok) {
                const cands = wuByCompact.get(compTok) || [];
                if (cands.length === 1) matchedWuKey = cands[0];
            }

            if (!matchedWuKey) {
                // Coba cek apakah ada kandidat partial mirip untuk saran koreksi
                const similar = typeof findWhereUsedMatches === 'function' ? findWhereUsedMatches(rawTok, 3) : [];
                const hint = similar.length > 0
                    ? ` (Mirip di Where-Used: ${similar.map(k => (wuDb[k] && wuDb[k].p) || k).join(', ')})`
                    : '';
                invalidItems.push({
                    part: rawTok,
                    reason: `Belum terdaftar di Master Where-Used${hint}`
                });
                continue;
            }

            const entry = wuDb[matchedWuKey];
            const partDisplay = (entry && entry.p) ? entry.p : matchedWuKey;
            const canonicalKey = normalizeKey(partDisplay);

            if (seenInBatch.has(canonicalKey)) {
                invalidItems.push({
                    part: rawTok,
                    reason: `Duplikat di daftar paste yang sama (${partDisplay})`
                });
                continue;
            }
            seenInBatch.add(canonicalKey);

            // Deteksi duplikat SH OPEN
            const conflicts = typeof findOpenShConflictsForKeys === 'function'
                ? findOpenShConflictsForKeys([matchedWuKey, partDisplay], openMap ? { openMap } : {})
                : (globalShMaterials || []).filter(m => m.tanggalKedatangan === null && normalizeKey(m.partName) === canonicalKey);

            if (conflicts.length > 0) {
                const firstC = conflicts[0];
                invalidItems.push({
                    part: rawTok,
                    reason: `Ditolak: Sudah berstatus SH OPEN (Tgl Input: ${firstC.tanggalSH || '-'})`
                });
                continue;
            }

            const usageMap = { ...(entry.a || {}) };
            const relevantAssys = Object.keys(usageMap);
            if (relevantAssys.length === 0) {
                invalidItems.push({
                    part: rawTok,
                    reason: 'Data Where-Used part ini tidak memiliki daftar Assy.'
                });
                continue;
            }

            const relevantAssySet = new Set(relevantAssys);
            let totalCct = 0;
            let totalNeed = 0;
            const uids = [];

            for (let j = 0; j < (globalMasterData || []).length; j++) {
                const m = globalMasterData[j];
                if (m._status === 'CLOSED') continue;
                const cleanA = typeof superCleanAssy === 'function' ? superCleanAssy(m.ASSY) : String(m.ASSY || '');
                if (!relevantAssySet.has(cleanA)) continue;
                if (!validKeySet.has(getMasterPwKey(m))) continue;

                const w = wipMap.get(m._uid);
                totalCct += (w && w['PP CCT'] ? parseFloat(w['PP CCT']) : parseFloat(m['TOTAL CCT'] || 0));
                const usage = usageMap[cleanA] || 1;
                totalNeed += parseFloat(m['QTY'] || 0) * usage;
                uids.push(m._uid);
            }

            validItems.push({
                part: partDisplay,
                cat: (action.category && ['Terminal', 'Accessories', 'Wire', 'Tube', 'Lain-lain'].includes(action.category))
                    ? action.category
                    : (entry.c || 'Lain-lain'),
                pStart,
                pEnd,
                targetUids: uids,
                relevantAssys,
                usageMap,
                totalNeedMaterial: totalNeed,
                totalCct
            });
        }

        if (validItems.length === 0) {
            return {
                status: 'warning',
                title: `Input SH Dibatalkan (0 Valid, ${invalidItems.length} Invalid)`,
                summary: 'Tidak ada part valid yang dapat ditambahkan ke modul SH Material.',
                shReport: {
                    kind: 'input_sh',
                    succeeded: [],
                    invalid: invalidItems
                }
            };
        }

        const dateToday = (typeof getTodayDateStr === 'function' ? getTodayDateStr() : new Date().toISOString().slice(0, 10))
            .split('-').reverse().join('-');
        const baseId = Date.now() * 1000;
        const addedRecords = [];

        validItems.forEach((p, idx) => {
            const rec = {
                partName: p.part,
                type: p.cat,
                itemId: p.part,
                startPeriod: p.pStart,
                endPeriod: p.pEnd,
                targetUids: p.targetUids,
                affectedAssys: p.relevantAssys,
                assyUsageMap: p.usageMap,
                totalNeedMaterial: p.totalNeedMaterial,
                totalCct: p.totalCct,
                tanggalSH: dateToday,
                estimasiKedatangan: null,
                remarks: null,
                id: baseId + idx,
                tanggalKedatangan: null,
                inputter: (typeof activeUserPin !== 'undefined' && activeUserPin && AUTH_PROFILES[activeUserPin])
                    ? AUTH_PROFILES[activeUserPin]
                    : 'AI-WIP'
            };
            globalShMaterials.push(rec);
            addedRecords.push(rec);
        });

        try {
            if (typeof persistShMaterialsSafely === 'function') {
                await persistShMaterialsSafely(null, `Input ${addedRecords.length} Material SH via AI-WIP`);
            }
            refreshAllVisibleDashboards();
            if (typeof showToast === 'function') {
                showToast(`${addedRecords.length} Material SH berhasil diinput via AI-WIP!`, 'success');
            }
        } catch (err) {
            // Rollback jika gagal simpan ke Cloud
            const addedIds = new Set(addedRecords.map(r => r.id));
            globalShMaterials = globalShMaterials.filter(m => !addedIds.has(m.id));
            refreshAllVisibleDashboards();
            return {
                status: 'error',
                title: 'Gagal Menyimpan Input SH ke Cloud',
                summary: (err && err.message) ? err.message : 'Koneksi ke Cloud terganggu saat menyimpan data SH.'
            };
        }

        return {
            status: invalidItems.length > 0 ? 'warning' : 'success',
            title: `Input SH Selesai (${addedRecords.length} Berhasil${invalidItems.length > 0 ? `, ${invalidItems.length} Invalid` : ''})`,
            summary: `Rentang cut-off otomatis: ${pStart} s/d ${pEnd}.`,
            shReport: {
                kind: 'input_sh',
                succeeded: addedRecords.map(r => ({
                    part: r.partName,
                    detail: `${r.type} • ${r.targetUids.length} Assy • Need ${Math.round(r.totalNeedMaterial).toLocaleString('id-ID')} • ${Math.round(r.totalCct).toLocaleString('id-ID')} CCT`
                })),
                invalid: invalidItems
            }
        };
    }

    // ==========================================
    // EKSEKUTOR AKSI: CLOSE SH (SINGLE / BULK PASTE)
    // ==========================================
    function formatArrivalDateDDMMYYYY(rawDate) {
        const s = String(rawDate || '').trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
            return s.split('-').reverse().join('-');
        }
        if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
            return s;
        }
        const today = typeof getTodayDateStr === 'function' ? getTodayDateStr() : new Date().toISOString().slice(0, 10);
        return today.split('-').reverse().join('-');
    }

    async function executeAiCloseSh(action) {
        const tokens = cleanPartTokens(action.materials);
        if (tokens.length === 0) {
            return {
                status: 'warning',
                title: 'Close Material SH',
                summary: 'Tidak ada nama part / item ID yang terdeteksi untuk di-close.'
            };
        }

        const hasAccess = await ensureShMutationAccess();
        if (!hasAccess) {
            return {
                status: 'warning',
                title: 'Otorisasi PIN Dibatalkan',
                summary: 'Konfirmasi kedatangan (Close SH) membutuhkan validasi PIN. Tidak ada data yang diubah.'
            };
        }

        const formattedDate = formatArrivalDateDDMMYYYY(action.arrivalDate);
        const allSh = Array.isArray(globalShMaterials) ? globalShMaterials : [];
        const picName = (typeof activeUserPin !== 'undefined' && activeUserPin && AUTH_PROFILES[activeUserPin])
            ? AUTH_PROFILES[activeUserPin]
            : 'AI-WIP';

        const prevStates = [];
        const closedIds = new Set();
        const succeededItems = [];
        const invalidItems = [];

        for (const rawTok of tokens) {
            const normTok = normalizeKey(rawTok);
            const compTok = normalizeCompact(rawTok);

            // 1. Cari exact match
            let matches = allSh.filter(sh => {
                const pn = normalizeKey(sh.partName || '');
                const inorm = normalizeKey(sh.itemId || '');
                return pn === normTok || inorm === normTok;
            });

            // 2. Fallback compact match (beda spasi/strip)
            if (matches.length === 0 && compTok) {
                matches = allSh.filter(sh => {
                    const pc = normalizeCompact(sh.partName || '');
                    const ic = normalizeCompact(sh.itemId || '');
                    return pc === compTok || ic === compTok;
                });
            }

            // 3. Fallback partial match jika unambiguous (hanya 1 nama part unik)
            if (matches.length === 0 && normTok.length >= 4) {
                const partials = allSh.filter(sh => {
                    const pn = normalizeKey(sh.partName || '');
                    const inorm = normalizeKey(sh.itemId || '');
                    return pn.includes(normTok) || inorm.includes(normTok);
                });
                const uniquePartNames = Array.from(new Set(partials.map(p => normalizeKey(p.partName || p.itemId))));
                if (uniquePartNames.length === 1) {
                    matches = partials;
                } else if (uniquePartNames.length > 1) {
                    const sampleNames = Array.from(new Set(partials.map(p => p.partName || p.itemId))).slice(0, 4).join(', ');
                    invalidItems.push({
                        part: rawTok,
                        reason: `Ambigu — cocok dengan ${uniquePartNames.length} part berbeda (${sampleNames}). Tulis kode part lengkap.`
                    });
                    continue;
                }
            }

            if (matches.length === 0) {
                invalidItems.push({
                    part: rawTok,
                    reason: 'Tidak ditemukan di modul SH Material'
                });
                continue;
            }

            const openMatches = matches.filter(sh =>
                (typeof isShItemOpen === 'function' ? isShItemOpen(sh) : sh.tanggalKedatangan === null) &&
                !closedIds.has(sh.id)
            );

            if (openMatches.length === 0) {
                const alreadyInBatch = matches.some(sh => closedIds.has(sh.id));
                if (alreadyInBatch) {
                    invalidItems.push({
                        part: rawTok,
                        reason: 'Duplikat di daftar paste yang sama (sudah masuk antrean close)'
                    });
                } else {
                    const closedRef = matches[0];
                    invalidItems.push({
                        part: rawTok,
                        reason: `Sudah berstatus ARRIVED / Closed (Tgl Datang: ${closedRef.tanggalKedatangan || '-'})`
                    });
                }
                continue;
            }

            openMatches.forEach(sh => {
                prevStates.push({
                    sh,
                    tanggalKedatangan: sh.tanggalKedatangan,
                    picClosed: sh.picClosed
                });
                sh.tanggalKedatangan = formattedDate;
                sh.picClosed = picName;
                closedIds.add(sh.id);
            });

            succeededItems.push({
                part: openMatches[0].partName || rawTok,
                detail: `${openMatches.length > 1 ? openMatches.length + ' baris OPEN ditutup • ' : ''}Closed Tgl ${formattedDate} (Input: ${openMatches[0].tanggalSH || '-'})`
            });
        }

        if (prevStates.length === 0) {
            return {
                status: 'warning',
                title: `Close SH Dibatalkan (0 Valid, ${invalidItems.length} Invalid)`,
                summary: 'Tidak ada material SH OPEN yang cocok untuk di-close.',
                shReport: {
                    kind: 'close_sh',
                    succeeded: [],
                    invalid: invalidItems
                }
            };
        }

        try {
            if (typeof persistShMaterialsSafely === 'function') {
                await persistShMaterialsSafely(null, `Close ${prevStates.length} Material SH via AI-WIP`);
            }
            refreshAllVisibleDashboards();
            if (typeof showToast === 'function') {
                showToast(`${prevStates.length} baris Material SH berhasil di-Close (${formattedDate})!`, 'success');
            }
        } catch (err) {
            // Rollback bersih jika Cloud gagal
            prevStates.forEach(st => {
                st.sh.tanggalKedatangan = st.tanggalKedatangan;
                st.sh.picClosed = st.picClosed;
            });
            refreshAllVisibleDashboards();
            return {
                status: 'error',
                title: 'Gagal Menyimpan Close SH ke Cloud',
                summary: (err && err.message) ? err.message : 'Koneksi ke Cloud terganggu saat konfirmasi kedatangan.'
            };
        }

        return {
            status: invalidItems.length > 0 ? 'warning' : 'success',
            title: `Close SH Selesai (${succeededItems.length} Part Berhasil${invalidItems.length > 0 ? `, ${invalidItems.length} Invalid` : ''})`,
            summary: `Tanggal kedatangan tercatat: ${formattedDate}. Seluruh tampilan dashboard telah disegarkan.`,
            shReport: {
                kind: 'close_sh',
                succeeded: succeededItems,
                invalid: invalidItems
            }
        };
    }

    // ==========================================
    // EKSEKUTOR AKSI: DISPLAY DATA (SIAP COPY)
    // ==========================================
    function executeAiDisplayData(action) {
        const target = String(action.target || 'sh_list').trim().toLowerCase();
        const preferTsv = String(action.format || '').toLowerCase() === 'tsv';

        if (target === 'report_summary') {
            const text = buildDailyReportTextString();
            if (!text) {
                return {
                    status: 'warning',
                    title: 'Ringkasan Report WIP',
                    summary: 'Data statistik WIP belum siap. Pastikan Master & WIP sudah dimuat.'
                };
            }
            return {
                status: 'success',
                title: 'Ringkasan Report WIP Harian',
                summary: 'Siap disalin langsung ke WhatsApp / laporan harian.',
                copyCard: {
                    title: 'Report WIP PP Export',
                    meta: 'Ringkasan Harian',
                    previewText: text,
                    fullText: text,
                    tsvText: text
                }
            };
        }

        if (target === 'sh_duplicates') {
            const dup = typeof getDuplicateOpenShReport === 'function'
                ? getDuplicateOpenShReport()
                : { duplicatePartCount: 0, duplicateRowCount: 0, groups: [] };

            if (dup.duplicatePartCount === 0) {
                return {
                    status: 'success',
                    title: 'Audit Duplikat SH OPEN: Bersih',
                    summary: 'Tidak ditemukan material SH OPEN yang duplikat saat ini.'
                };
            }

            const headers = ['PART NAME', 'JUMLAH OPEN', 'TGL INPUT', 'KATEGORI'];
            const matrix = dup.groups.map(g => [
                g.displayName,
                `${g.count}x`,
                (g.items || []).map(x => x.tanggalSH || '-').join(', '),
                (g.items || []).map(x => x.type || '-').filter((v, i, a) => a.indexOf(v) === i).join(', ')
            ]);
            const formatted = formatColumnsAscii(headers, matrix, 120);
            return {
                status: 'warning',
                title: `Terdeteksi ${dup.duplicatePartCount} Part Duplikat SH OPEN (${dup.duplicateRowCount} baris)`,
                summary: 'Gunakan tombol Copy di bawah atau buka tab SH Material untuk meninjau.',
                copyCard: {
                    title: 'Daftar Duplikat SH OPEN',
                    meta: `${dup.duplicatePartCount} Part (${dup.duplicateRowCount} baris)`,
                    previewText: preferTsv ? formatted.tsvText : formatted.previewText,
                    fullText: preferTsv ? formatted.tsvText : formatted.fullText,
                    tsvText: formatted.tsvText,
                    truncated: formatted.truncated,
                    shownCount: formatted.shownCount,
                    totalCount: formatted.totalCount
                }
            };
        }

        if (target === 'sh_assy') {
            const { list, periodSpec, wpSpec } = filterShItems(action);
            const flatRows = buildFilteredShFlatRows(list, periodSpec, wpSpec, action.assyQuery);
            if (flatRows.length === 0) {
                return {
                    status: 'warning',
                    title: 'Data SH Assy Tidak Ditemukan',
                    summary: 'Tidak ada data Assy terdampak SH yang cocok dengan filter tersebut.'
                };
            }

            const headers = ['MATERIAL', 'STATUS SH', 'PERIODE', 'WP', 'ASSY NO', 'STWC', 'QTY', 'USAGE', 'NEED MAT', 'CCT'];
            const matrix = flatRows.map(r => [
                r['MATERIAL / PART NAME'],
                r['STATUS SH'],
                r['PERIODE'],
                r['WP'],
                r['ASSY NO'],
                r['STWC'],
                r['QTY DB'],
                r['USAGE QTY / PCS'],
                Math.round(r['NEED MATERIAL']),
                Math.round(r['QTY CCT TOTAL'])
            ]);
            const formatted = formatColumnsAscii(headers, matrix, 100);
            return {
                status: 'success',
                title: `Data SH Assy Terdampak (${flatRows.length.toLocaleString('id-ID')} baris)`,
                summary: `${list.length} Material SH cocok dengan filter.`,
                copyCard: {
                    title: 'Detail SH Assy Terdampak',
                    meta: `${flatRows.length.toLocaleString('id-ID')} baris`,
                    previewText: preferTsv ? formatted.tsvText.split('\n').slice(0, 101).join('\n') : formatted.previewText,
                    fullText: preferTsv ? formatted.tsvText : formatted.fullText,
                    tsvText: formatted.tsvText,
                    truncated: formatted.truncated,
                    shownCount: formatted.shownCount,
                    totalCount: formatted.totalCount
                }
            };
        }

        if (target === 'sh_list') {
            const { list } = filterShItems(action);
            if (list.length === 0) {
                return {
                    status: 'warning',
                    title: 'Data List SH Tidak Ditemukan',
                    summary: 'Tidak ada material SH yang cocok dengan kriteria filter.'
                };
            }

            const headers = ['PART NAME', 'KATEGORI', 'STATUS', 'TGL SH', 'ETA', 'ASSY', 'NEED MAT', 'CCT'];
            const matrix = list.map(sh => [
                sh.partName || sh.itemId || '-',
                sh.type || '-',
                sh.tanggalKedatangan ? `ARRIVED (${sh.tanggalKedatangan})` : 'OPEN',
                sh.tanggalSH || '-',
                sh.estimasiKedatangan ? sh.estimasiKedatangan.split('-').reverse().join('-') : '-',
                sh.targetUids ? sh.targetUids.length : 0,
                Math.round(sh.totalNeedMaterial || 0),
                Math.round(sh.totalCct || 0)
            ]);
            const formatted = formatColumnsAscii(headers, matrix, 120);
            return {
                status: 'success',
                title: `Daftar Material SH (${list.length.toLocaleString('id-ID')} material)`,
                summary: 'Klik Copy Teks atau Copy Excel (TSV) untuk menyalin seluruh daftar.',
                copyCard: {
                    title: 'List Material SH',
                    meta: `${list.length.toLocaleString('id-ID')} material`,
                    previewText: preferTsv ? formatted.tsvText.split('\n').slice(0, 121).join('\n') : formatted.previewText,
                    fullText: preferTsv ? formatted.tsvText : formatted.fullText,
                    tsvText: formatted.tsvText,
                    truncated: formatted.truncated,
                    shownCount: formatted.shownCount,
                    totalCount: formatted.totalCount
                }
            };
        }

        if (target === 'assy_list') {
            const { rows, lookup } = filterMasterAssyRows(action);
            if (rows.length === 0) {
                return {
                    status: 'warning',
                    title: 'Data Assy Tidak Ditemukan',
                    summary: 'Tidak ada baris Assy di Database Bersih yang cocok dengan filter tersebut.'
                };
            }

            const headers = ['PERIODE', 'WP', 'ASSY NO', 'KAT', 'STATUS', 'STWC', 'QTY', 'TOTAL CCT', 'PROBLEM'];
            const matrix = rows.map(row => {
                const impacts = lookup.shByUid.get(row._uid) || [];
                const pyDirect = lookup.pyByUid.get(row._uid) || [];
                const probs = [];
                if (impacts.length > 0) probs.push('SH');
                if (pyDirect.length > 0) probs.push('Py');
                return [
                    row.PERIODE || '-',
                    row.WP || '-',
                    row.ASSY || '-',
                    typeof getCategoryName === 'function' ? (getCategoryName(row) || '-') : '-',
                    row._status || 'CND 1',
                    row.STWC || '-',
                    row.QTY || 0,
                    Math.round(parseFloat(row['TOTAL CCT'] || 0)),
                    probs.join(' & ') || '-'
                ];
            });
            const formatted = formatColumnsAscii(headers, matrix, 100);
            return {
                status: 'success',
                title: `Data Assy Database Bersih (${rows.length.toLocaleString('id-ID')} baris)`,
                summary: 'Seluruh baris dapat disalin dalam format Teks maupun TSV (siap paste Excel).',
                copyCard: {
                    title: 'Daftar Assy Terfilter',
                    meta: `${rows.length.toLocaleString('id-ID')} baris`,
                    previewText: preferTsv ? formatted.tsvText.split('\n').slice(0, 101).join('\n') : formatted.previewText,
                    fullText: preferTsv ? formatted.tsvText : formatted.fullText,
                    tsvText: formatted.tsvText,
                    truncated: formatted.truncated,
                    shownCount: formatted.shownCount,
                    totalCount: formatted.totalCount
                }
            };
        }

        if (target === 'paylater_list') {
            const list = Array.isArray(globalAssyPaylater) ? globalAssyPaylater : [];
            const statusF = String(action.status || '').toUpperCase();
            const filtered = list.filter(p => {
                if (statusF === 'OPEN') return !p.status || String(p.status).toUpperCase() !== 'CLOSED';
                if (statusF === 'CLOSED') return String(p.status || '').toUpperCase() === 'CLOSED';
                return true;
            });
            if (filtered.length === 0) {
                return { status: 'warning', title: 'Data Assy Paylater', summary: 'Tidak ada data Assy Paylater yang cocok.' };
            }
            const headers = ['ASSY NO', 'LOT', 'STATUS', 'REMARKS'];
            const matrix = filtered.map(p => [
                p.assyNo || p.assy || '-',
                p.lotInitial || '-',
                p.status || 'OPEN',
                p.remarks || '-'
            ]);
            const formatted = formatColumnsAscii(headers, matrix, 100);
            return {
                status: 'success',
                title: `Data Assy Paylater (${filtered.length} item)`,
                summary: 'Siap disalin sebagai teks atau tabel Excel.',
                copyCard: {
                    title: 'Assy Paylater',
                    meta: `${filtered.length} item`,
                    previewText: formatted.previewText,
                    fullText: formatted.fullText,
                    tsvText: formatted.tsvText,
                    truncated: formatted.truncated,
                    shownCount: formatted.shownCount,
                    totalCount: formatted.totalCount
                }
            };
        }

        if (target === 'rocket_list') {
            const list = Array.isArray(globalAssyRocket) ? globalAssyRocket : [];
            if (list.length === 0) {
                return { status: 'warning', title: 'Data Assy Rocket', summary: 'Belum ada data Assy Rocket saat ini.' };
            }
            const headers = ['PERIODE', 'WP', 'ASSY NO', 'STWC OVERRIDE'];
            const matrix = list.map(r => [r.periode || '-', r.wp || '-', r.assy || '-', r.stwc || '-']);
            const formatted = formatColumnsAscii(headers, matrix, 100);
            return {
                status: 'success',
                title: `Data Assy Rocket (${list.length} item)`,
                summary: 'Siap disalin sebagai teks atau tabel Excel.',
                copyCard: {
                    title: 'Assy Rocket',
                    meta: `${list.length} item`,
                    previewText: formatted.previewText,
                    fullText: formatted.fullText,
                    tsvText: formatted.tsvText,
                    truncated: formatted.truncated,
                    shownCount: formatted.shownCount,
                    totalCount: formatted.totalCount
                }
            };
        }

        return {
            status: 'warning',
            title: 'Target Display Tidak Dikenali',
            summary: `Target "${target}" belum didukung untuk mode display.`
        };
    }

    // ==========================================
    // EKSEKUTOR AKSI: EXPORT EXCEL TERFILTER
    // ==========================================
    function executeAiExportShExcel(action) {
        const { list, periodSpec, wpSpec } = filterShItems(action);
        if (list.length === 0) {
            return {
                status: 'warning',
                title: 'Export Excel SH',
                summary: 'Tidak ada data SH yang cocok dengan filter yang diminta.'
            };
        }

        const wb = XLSX.utils.book_new();
        const overviewData = list.map(sh => ({
            "PART NAME": sh.partName || '-',
            "ITEM ID": sh.itemId || '-',
            "KATEGORI": sh.type || '-',
            "TGL INPUT": sh.tanggalSH || '-',
            "RENTANG AWAL": sh.startPeriod || '-',
            "RENTANG AKHIR": sh.endPeriod || '-',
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
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overviewData), "LIST_MATERIAL_SH");

        const flatRows = buildFilteredShFlatRows(list, periodSpec, wpSpec, action.assyQuery);
        const wsDetail = XLSX.utils.json_to_sheet(
            flatRows.length > 0 ? flatRows : [{ INFO: 'Tidak ada Assy terdampak yang cocok dengan filter.' }]
        );
        XLSX.utils.book_append_sheet(wb, wsDetail, "DETAIL_ASSY_TERDAMPAK");

        const dateStr = typeof getTodayDateStr === 'function' ? getTodayDateStr() : new Date().toISOString().slice(0, 10);
        const suffix = (action.materials && action.materials.length === 1)
            ? '_' + String(action.materials[0]).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20)
            : (periodSpec.active ? `_${periodSpec.resolvedStart}_sd_${periodSpec.resolvedEnd}`.replace(/[^a-zA-Z0-9_-]/g, '') : '');
        const fileName = `Data_SH${suffix}_${dateStr}.xlsx`;
        XLSX.writeFile(wb, fileName);

        return {
            status: 'success',
            title: 'Export Excel Data SH Berhasil',
            summary: `File ${fileName} diunduh (${list.length} material SH, ${flatRows.length.toLocaleString('id-ID')} baris Assy terdampak).`
        };
    }

    function executeAiExportAssyExcel(action) {
        const { rows, lookup } = filterMasterAssyRows(action);
        if (rows.length === 0) {
            return {
                status: 'warning',
                title: 'Export Excel Data Assy',
                summary: 'Tidak ada data Assy di Database Bersih yang cocok dengan filter yang diminta.'
            };
        }

        const baseHeaders = Array.isArray(targetColumnsDB) ? targetColumnsDB : ['PERIODE', 'WP', 'ASSY', 'QTY', 'STWC', 'STATUS', 'PROBLEM'];
        let displayHeaders = baseHeaders.filter(col => (masterHeaders || []).includes(col) || col === 'STATUS' || col === 'PROBLEM');
        if (displayHeaders.length < 3) displayHeaders = baseHeaders;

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

        const exportData = rows.map(row => {
            const obj = {};
            const cleanAssy = typeof superCleanAssy === 'function' ? superCleanAssy(row.ASSY) : String(row.ASSY || '');
            const cleanWp = typeof superCleanAssy === 'function' ? superCleanAssy(row.WP) : String(row.WP || '');
            const rocketMatch = lookup.rocketByKey.get(`${cleanAssy}|${cleanWp}|${row.PERIODE}`);
            const isRocket = !!rocketMatch;
            const impacts = lookup.shByUid.get(row._uid) || [];
            const pyDirect = lookup.pyByUid.get(row._uid) || [];
            const pyLot = lookup.pyByCleanAssyLot.get(cleanAssy) || [];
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
                    const probs = [];
                    if (impacts.length > 0) probs.push('SH');
                    if (pyList.length > 0) probs.push('Py');
                    obj[col] = probs.length > 0 ? probs.join(' & ') : '-';
                } else if (col === 'STWC' && isRocket) {
                    obj[col] = rocketMatch.stwc;
                } else {
                    obj[col] = row[col] !== undefined ? row[col] : '-';
                }
            });

            obj["ACTIVE SH"] = (activeShNamesByUid.get(row._uid) || []).join(', ') || '-';
            obj["RIWAYAT SH"] = (arrivedShNamesByUid.get(row._uid) || []).join(', ') || '-';
            const pyRemarksArr = pyList.map(py => {
                const lotTxt = py.lotInitial ? `Lot : ${py.lotInitial}` : '';
                const msgTxt = py.remarksLog && py.remarksLog.length > 0
                    ? py.remarksLog.map(l => `[${l.sender}]: ${l.message}`).join(' | ')
                    : (py.remarks || '');
                return [lotTxt, msgTxt].filter(Boolean).join(' - ') || '-';
            });
            obj["REMARKS PAYLATER"] = pyRemarksArr.length > 0 ? pyRemarksArr.join(' || ') : '-';
            return obj;
        });

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(exportData), "Data_Assy_Filtered");
        const dateStr = typeof getTodayDateStr === 'function' ? getTodayDateStr() : new Date().toISOString().slice(0, 10);
        const wpSuffix = (action.wpList && action.wpList.length > 0)
            ? '_WP_' + action.wpList.join('-').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)
            : '';
        const fileName = `Data_Assy${wpSuffix}_${dateStr}.xlsx`;
        XLSX.writeFile(wb, fileName);

        return {
            status: 'success',
            title: 'Export Excel Data Assy Berhasil',
            summary: `File ${fileName} diunduh (${rows.length.toLocaleString('id-ID')} baris Assy).`
        };
    }

    // ==========================================
    // EKSEKUTOR AKSI: EXPORT GAMBAR & TREND
    // ==========================================
    async function executeAiExportTrendImage(action) {
        const rawChartId = String(action.chartId || 'GRAND').trim().toUpperCase();
        const cats = Array.isArray(CATEGORIES) ? CATEGORIES : ['ADD', 'CAT', 'REG', 'SMC', 'SMV'];
        const targets = rawChartId === 'ALL_CATEGORIES' || rawChartId === 'ALL'
            ? ['GRAND', ...cats]
            : [rawChartId === 'PP ALL' || rawChartId === 'TOTAL' ? 'GRAND' : rawChartId];

        // Pastikan payload grafik sudah terisi
        const hasMissing = () => targets.some(id => !(window.__ewipTrendExportPayloads && window.__ewipTrendExportPayloads[id]));
        if (hasMissing() && typeof renderOverviewDashboard === 'function') {
            try { renderOverviewDashboard(); } catch (e) {}
            await new Promise(r => setTimeout(r, 150));
        }

        const exported = [];
        const failed = [];
        for (let i = 0; i < targets.length; i++) {
            const id = targets[i];
            if (typeof window.exportLoadingTrendPicture === 'function') {
                const ok = await window.exportLoadingTrendPicture(id, { silentToast: targets.length > 1 });
                if (ok) exported.push(id === 'GRAND' ? 'Grand Total (PP All)' : id);
                else failed.push(id);
                if (i < targets.length - 1) await new Promise(r => setTimeout(r, 420));
            }
        }

        if (exported.length === 0) {
            return {
                status: 'warning',
                title: 'Export Gambar Trend PP',
                summary: `Data grafik trend untuk (${targets.join(', ')}) belum tersedia. Pastikan data WIP sudah dimuat di Overview.`
            };
        }

        return {
            status: failed.length > 0 ? 'warning' : 'success',
            title: `Export Gambar Loading Trend PP (${exported.length} file)`,
            summary: `Berhasil diunduh: ${exported.join(', ')}${failed.length > 0 ? ` • Tidak tersedia: ${failed.join(', ')}` : ''}.`
        };
    }

    // ==========================================
    // DISPATCHER AKSI UTAMA (ALLOWLIST KETAT)
    // ==========================================
    async function executeAiWipAction(action) {
        if (!action || typeof action !== 'object' || !ALLOWED_ACTIONS.has(action.type)) {
            return {
                status: 'error',
                title: 'Aksi Diblokir',
                summary: 'Aksi ini tidak termasuk dalam daftar aksi aman AI-WIP.'
            };
        }

        switch (action.type) {
            case 'export_daily_report_bundle': {
                const reportText = buildDailyReportTextString();
                if (typeof window.qaActionExportReport === 'function') {
                    await withModalTemporarilyHidden(async () => {
                        await window.qaActionExportReport();
                    });
                    return {
                        status: 'success',
                        title: 'Paket Report Harian Diekspor',
                        summary: 'Resume Tabel Matrix (PNG) + Grand Total Loading Trend PP (PNG) diunduh & Report Text disalin ke Clipboard.',
                        copyCard: reportText ? {
                            title: 'Report Text Harian (Sudah Disalin)',
                            meta: 'Siap Paste',
                            previewText: reportText,
                            fullText: reportText,
                            tsvText: reportText
                        } : null
                    };
                }
                return { status: 'error', title: 'Export Report Harian', summary: 'Fungsi Export Report tidak ditemukan.' };
            }

            case 'export_resume_matrix_image': {
                if (typeof renderReportWIP === 'function') {
                    try { renderReportWIP(); } catch (e) {}
                }
                const ok = await withModalTemporarilyHidden(async () => {
                    return typeof window.downloadResumeImage === 'function' ? await window.downloadResumeImage() : false;
                });
                return {
                    status: ok ? 'success' : 'warning',
                    title: 'Export Gambar Resume Matrix',
                    summary: ok ? 'Gambar Resume Analisis / Matrix berhasil diunduh.' : 'Tabel Resume Matrix belum siap untuk diunduh.'
                };
            }

            case 'export_overview_image': {
                if (typeof switchTab === 'function') switchTab('overview');
                await withModalTemporarilyHidden(async () => {
                    if (typeof window.downloadOverviewImage === 'function') {
                        await window.downloadOverviewImage();
                    }
                });
                return {
                    status: 'success',
                    title: 'Export Gambar Dashboard Overview',
                    summary: 'Gambar Dashboard Overview sedang diunduh.'
                };
            }

            case 'export_trend_image':
                return await executeAiExportTrendImage(action);

            case 'export_sh_recap_image': {
                if (typeof renderReportWIP === 'function') {
                    try { renderReportWIP(); } catch (e) {}
                }
                await withModalTemporarilyHidden(async () => {
                    if (typeof window.exportMaterialRecapToImage === 'function') {
                        await window.exportMaterialRecapToImage();
                    }
                });
                return {
                    status: 'success',
                    title: 'Export Gambar Rekap SH',
                    summary: 'Gambar Rekap Material Shortage sedang diunduh.'
                };
            }

            case 'export_sh_excel':
                return executeAiExportShExcel(action);

            case 'export_assy_excel':
                return executeAiExportAssyExcel(action);

            case 'export_fifo_daily_excel': {
                if (typeof window.exportFifoDailyToExcel === 'function') {
                    window.exportFifoDailyToExcel();
                    return { status: 'success', title: 'Export Excel FIFO Daily', summary: 'File Excel Trend FIFO Daily sedang diunduh.' };
                }
                return { status: 'warning', title: 'Export FIFO Daily', summary: 'Fitur export FIFO Daily tidak tersedia.' };
            }

            case 'export_paylater_excel': {
                if (typeof window.exportPaylaterToExcel === 'function') {
                    window.exportPaylaterToExcel();
                    return { status: 'success', title: 'Export Excel Assy Paylater', summary: 'File Excel Assy Paylater sedang diunduh.' };
                }
                return { status: 'warning', title: 'Export Assy Paylater', summary: 'Fitur export Assy Paylater tidak tersedia.' };
            }

            case 'export_rocket_excel': {
                if (typeof window.exportRocketToExcel === 'function') {
                    window.exportRocketToExcel();
                    return { status: 'success', title: 'Export Excel Assy Rocket', summary: 'File Excel Assy Rocket sedang diunduh.' };
                }
                return { status: 'warning', title: 'Export Assy Rocket', summary: 'Fitur export Assy Rocket tidak tersedia.' };
            }

            case 'copy_report_text': {
                const text = buildDailyReportTextString();
                if (!text) {
                    return { status: 'warning', title: 'Copy Report Text', summary: 'Data statistik belum siap.' };
                }
                if (typeof window.copyToClipboardText === 'function') {
                    window.copyToClipboardText(text, 'Format Report berhasil disalin ke Clipboard!');
                }
                return {
                    status: 'success',
                    title: 'Report Text Disalin ke Clipboard',
                    summary: 'Anda juga dapat menyalin ulang dari kotak di bawah.',
                    copyCard: {
                        title: 'Report WIP PP Export',
                        meta: 'Clipboard',
                        previewText: text,
                        fullText: text,
                        tsvText: text
                    }
                };
            }

            case 'display_data':
                return executeAiDisplayData(action);

            case 'input_sh':
                return await executeAiInputSh(action);

            case 'close_sh':
                return await executeAiCloseSh(action);

            case 'navigate_tab': {
                const allowedTabs = ['overview', 'report', 'control', 'sh', 'paylater', 'rocket'];
                const targetTab = String(action.tab || '').toLowerCase();
                if (!allowedTabs.includes(targetTab)) {
                    return { status: 'warning', title: 'Navigasi Tab', summary: `Tab "${targetTab}" tidak tersedia lewat AI-WIP.` };
                }
                if (typeof switchTab === 'function') {
                    switchTab(targetTab);
                    window.closeAiWipModal();
                }
                return { status: 'success', title: `Buka Modul ${targetTab.toUpperCase()}`, summary: `Berpindah ke tab ${targetTab}.` };
            }

            case 'open_sh_detail': {
                const tokens = cleanPartTokens(action.materials);
                if (tokens.length === 0) {
                    return { status: 'warning', title: 'Buka Detail SH', summary: 'Sebutkan nama material SH yang ingin dibuka detailnya.' };
                }
                const found = (globalShMaterials || []).find(sh => matchesMaterialTokens(sh, tokens));
                if (!found) {
                    return { status: 'warning', title: 'Detail SH Tidak Ditemukan', summary: `Material "${tokens[0]}" tidak ditemukan di modul SH Material.` };
                }
                if (typeof window.openShDetailModal === 'function') {
                    window.closeAiWipModal();
                    window.openShDetailModal(found.id);
                }
                return { status: 'success', title: `Detail SH: ${found.partName}`, summary: `Membuka detail Assy terdampak untuk ${found.partName}.` };
            }

            default:
                return { status: 'error', title: 'Aksi Tidak Didukung', summary: 'Aksi tidak dikenali.' };
        }
    }

    // ==========================================
    // RENDERER UI CHAT AI-WIP
    // ==========================================
    function renderActionResultCard(res) {
        const tone = res.status === 'error' ? 'is-error' : (res.status === 'warning' ? 'is-warning' : 'is-success');
        const iconName = res.status === 'error' ? 'x-circle' : (res.status === 'warning' ? 'alert-triangle' : 'check-circle-2');

        let extraHtml = '';

        // SH Mutation Breakdown Card (Input SH / Close SH)
        if (res.shReport) {
            const okList = res.shReport.succeeded || [];
            const invList = res.shReport.invalid || [];
            const okTitle = res.shReport.kind === 'close_sh' ? 'Berhasil Di-Close' : 'Berhasil Diinput';

            if (okList.length > 0) {
                const okRows = okList.map(item => `
                    <li class="ai-wip-sh-row is-ok">
                        <span class="ai-wip-sh-part font-mono">${esc(item.part)}</span>
                        <span class="ai-wip-sh-meta">${esc(item.detail)}</span>
                    </li>
                `).join('');
                extraHtml += `
                    <div class="ai-wip-sh-section is-ok">
                        <div class="ai-wip-sh-section-title">
                            <i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i>
                            <span>${okTitle} (${okList.length})</span>
                        </div>
                        <ul class="ai-wip-sh-list">${okRows}</ul>
                    </div>
                `;
            }

            if (invList.length > 0) {
                const invRows = invList.map(item => `
                    <li class="ai-wip-sh-row is-invalid">
                        <span class="ai-wip-sh-part font-mono">${esc(item.part)}</span>
                        <span class="ai-wip-sh-reason">${esc(item.reason)}</span>
                    </li>
                `).join('');
                const invalidCopyText = invList.map(i => `${i.part}\t${i.reason}`).join('\n');
                const invCopyId = registerCopyPayload(invalidCopyText);
                extraHtml += `
                    <div class="ai-wip-sh-section is-invalid">
                        <div class="ai-wip-sh-section-title justify-between">
                            <span class="flex items-center gap-1.5">
                                <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i>
                                <span>Invalid / Ditolak (${invList.length})</span>
                            </span>
                            <button type="button" onclick="copyAiWipPayload('${invCopyId}', this, 'Daftar invalid disalin!')" class="ai-wip-mini-copy-btn">
                                <i data-lucide="copy" class="w-3 h-3"></i>
                                <span>Copy Invalid</span>
                            </button>
                        </div>
                        <ul class="ai-wip-sh-list">${invRows}</ul>
                    </div>
                `;
            }
        }

        // Copyable Data Card (Display Data / Report Text)
        if (res.copyCard) {
            const card = res.copyCard;
            const textId = registerCopyPayload(card.fullText || card.previewText || '');
            const tsvId = card.tsvText && card.tsvText !== card.fullText ? registerCopyPayload(card.tsvText) : null;
            const truncNote = card.truncated
                ? `<div class="ai-wip-copy-note">Menampilkan ${card.shownCount} dari ${card.totalCount.toLocaleString('id-ID')} baris. Tombol Copy menyalin seluruh ${card.totalCount.toLocaleString('id-ID')} baris.</div>`
                : '';

            extraHtml += `
                <div class="ai-wip-copy-card">
                    <div class="ai-wip-copy-card-head">
                        <div class="min-w-0">
                            <span class="ai-wip-copy-card-title">${esc(card.title || 'Data Siap Copy')}</span>
                            ${card.meta ? `<span class="ai-wip-copy-card-meta">${esc(card.meta)}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <button type="button" onclick="copyAiWipPayload('${textId}', this, 'Teks data berhasil disalin!')" class="ai-wip-copy-btn">
                                <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                                <span>Copy Teks</span>
                            </button>
                            ${tsvId ? `
                                <button type="button" onclick="copyAiWipPayload('${tsvId}', this, 'Format tabel Excel (TSV) disalin!')" class="ai-wip-copy-btn is-tsv">
                                    <i data-lucide="sheet" class="w-3.5 h-3.5"></i>
                                    <span>Copy Excel</span>
                                </button>
                            ` : ''}
                        </div>
                    </div>
                    <pre class="ai-wip-copy-pre font-mono">${esc(card.previewText || '')}</pre>
                    ${truncNote}
                </div>
            `;
        }

        return `
            <div class="ai-wip-result-card ${tone}">
                <div class="ai-wip-result-head">
                    <i data-lucide="${iconName}" class="w-4 h-4 shrink-0"></i>
                    <div class="min-w-0 flex-1">
                        <div class="ai-wip-result-title">${esc(res.title || 'Hasil Eksekusi')}</div>
                        ${res.summary ? `<div class="ai-wip-result-summary">${esc(res.summary)}</div>` : ''}
                    </div>
                </div>
                ${extraHtml}
            </div>
        `;
    }

    function renderAiWipMessages() {
        const feed = document.getElementById('ai-wip-messages');
        if (!feed) return;

        if (aiWipMessages.length === 0) {
            const cardsHtml = QUICK_STARTER_PROMPTS.map(item => `
                <button type="button" onclick="sendAiWipPrompt('${escAttr(item.prompt)}')" class="ai-wip-starter-card text-left">
                    <div class="ai-wip-starter-icon"><i data-lucide="${item.icon}" class="w-4 h-4"></i></div>
                    <div class="min-w-0">
                        <div class="ai-wip-starter-label">${esc(item.label)}</div>
                        <div class="ai-wip-starter-sub">${esc(item.sub)}</div>
                    </div>
                </button>
            `).join('');

            feed.innerHTML = `
                <div class="ai-wip-empty">
                    <div class="ai-wip-empty-hero">
                        <div class="ai-wip-empty-orb"><i data-lucide="sparkles" class="w-6 h-6"></i></div>
                        <h4 class="ai-wip-empty-title">Halo! Saya AI-WIP</h4>
                        <p class="ai-wip-empty-desc">Ketik perintah dengan bahasa santai (aman terhadap typo) atau paste daftar part SH banyak sekaligus. Saya bisa export gambar/Excel, tampilkan data siap copy, hingga input &amp; close SH otomatis.</p>
                    </div>
                    <div class="ai-wip-starter-grid">${cardsHtml}</div>
                </div>
            `;
            refreshIconsInModal();
            return;
        }

        const html = aiWipMessages.map(msg => {
            if (msg.role === 'user') {
                return `
                    <div class="ai-wip-msg-row is-user">
                        <div class="ai-wip-bubble is-user">
                            <div class="whitespace-pre-wrap break-words">${esc(msg.text)}</div>
                            <span class="ai-wip-time">${esc(msg.time || '')}</span>
                        </div>
                    </div>
                `;
            }

            if (msg.loading) {
                const steps = Array.isArray(msg.steps) ? msg.steps : [];
                const activeIdx = typeof msg.activeStepIdx === 'number' ? msg.activeStepIdx : 0;
                const elapsedSec = msg.startedAt ? ((Date.now() - msg.startedAt) / 1000).toFixed(1) : '0.0';
                const stepsHtml = steps.map((label, idx) => {
                    const state = idx < activeIdx ? 'is-done' : (idx === activeIdx ? 'is-active' : 'is-pending');
                    const icon = state === 'is-done'
                        ? '<i data-lucide="check-circle-2" class="w-3.5 h-3.5 shrink-0"></i>'
                        : (state === 'is-active'
                            ? '<i data-lucide="loader-2" class="w-3.5 h-3.5 shrink-0 animate-spin"></i>'
                            : '<i data-lucide="circle-dashed" class="w-3.5 h-3.5 shrink-0"></i>');
                    return `
                        <div class="ai-wip-step-item ${state}">
                            ${icon}
                            <span>${esc(label)}</span>
                        </div>
                    `;
                }).join('');

                return `
                    <div class="ai-wip-msg-row is-assistant">
                        <div class="ai-wip-bot-avatar"><i data-lucide="sparkles" class="w-4 h-4"></i></div>
                        <div class="ai-wip-bubble is-assistant">
                            <div class="ai-wip-stepper" id="ai-wip-active-stepper">
                                <div class="ai-wip-stepper-head">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <span class="ai-wip-stepper-pulse"></span>
                                        <span class="ai-wip-stepper-title">${esc(msg.headline || 'AI-WIP sedang menganalisis perintah...')}</span>
                                    </div>
                                    <span class="ai-wip-stepper-timer" id="ai-wip-stepper-timer">${elapsedSec} dtk</span>
                                </div>
                                <div class="ai-wip-stepper-list">${stepsHtml}</div>
                            </div>
                        </div>
                    </div>
                `;
            }

            const intentLine = msg.understoodIntent
                ? `<div class="ai-wip-intent-line"><i data-lucide="corner-down-right" class="w-3 h-3 shrink-0"></i><span>${esc(msg.understoodIntent)}</span></div>`
                : '';

            const traceBadge = msg.durationLabel
                ? `<span class="ai-wip-duration-pill"><i data-lucide="zap" class="w-2.5 h-2.5"></i>${esc(msg.durationLabel)}</span>`
                : '';

            const resultsHtml = Array.isArray(msg.results) && msg.results.length > 0
                ? `<div class="ai-wip-results-stack">${msg.results.map(renderActionResultCard).join('')}</div>`
                : '';

            const suggestionsHtml = Array.isArray(msg.suggestions) && msg.suggestions.length > 0
                ? `<div class="ai-wip-suggestions">
                    <div class="ai-wip-suggestions-label">Pilih maksud yang sesuai (klik 1x untuk jalankan):</div>
                    <div class="ai-wip-suggestions-wrap">
                        ${msg.suggestions.map(s => `
                            <button type="button" onclick="sendAiWipPrompt('${escAttr(s.prompt)}')" class="ai-wip-suggestion-chip" title="${escAttr(s.description || s.prompt)}">
                                <i data-lucide="zap" class="w-3 h-3 shrink-0"></i>
                                <span>${esc(s.label)}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>`
                : '';

            return `
                <div class="ai-wip-msg-row is-assistant">
                    <div class="ai-wip-bot-avatar"><i data-lucide="sparkles" class="w-4 h-4"></i></div>
                    <div class="ai-wip-bubble is-assistant ${msg.isError ? 'is-error-bubble' : ''}">
                        ${intentLine}
                        <div class="ai-wip-reply-text">${formatSafeInlineMarkdown(msg.text)}</div>
                        ${resultsHtml}
                        ${suggestionsHtml}
                        <div class="flex items-center justify-between gap-2 mt-0.5">
                            <div>${traceBadge}</div>
                            <span class="ai-wip-time">${esc(msg.time || '')}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        feed.innerHTML = html;
        refreshIconsInModal();
        scrollAiWipToBottom();
    }

    function getCurrentTimeLabel() {
        return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }

    function setComposerBusy(busy) {
        aiWipBusy = busy;
        const btn = document.getElementById('btn-send-ai-wip');
        const input = document.getElementById('ai-wip-input');
        if (btn) {
            btn.disabled = busy;
            btn.innerHTML = busy
                ? '<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i><span>Proses...</span>'
                : '<i data-lucide="send" class="w-3.5 h-3.5"></i><span>Kirim</span>';
            refreshIconsInModal();
        }
        if (input) input.disabled = busy;
        updateFloatingDockUI();
    }

    function buildContextualAnalysisSteps(messageText) {
        const lower = String(messageText || '').toLowerCase();
        const lineCount = String(messageText || '').split(/\r?\n/).filter(l => l.trim()).length;

        if (/(close|klose|tutup|datang|arrived|konfirmasi)/i.test(lower) && /(sh|shortage|material|part)/i.test(lower)) {
            return {
                headline: 'Menganalisis perintah Close SH Material...',
                steps: [
                    lineCount >= 2 ? `Membaca & memecah ${lineCount} baris daftar material SH...` : 'Membaca kode part & tanggal kedatangan...',
                    'Menyinkronkan daftar SH OPEN aktif di modul SH Material...',
                    'Mencocokkan kode part & mengecek status OPEN / ARRIVED...',
                    'Menyiapkan eksekusi konfirmasi kedatangan aman...'
                ]
            };
        }

        if (/(input|tambah|buat|masuk|daftarkan)/i.test(lower) && /(sh|shortage|material|part)/i.test(lower)) {
            return {
                headline: 'Menganalisis perintah Input SH Material...',
                steps: [
                    lineCount >= 2 ? `Membaca & memecah ${lineCount} baris part yang dipaste...` : 'Membaca kode part & parameter rentang SH...',
                    'Mencocokkan part dengan Database Master Where-Used...',
                    'Memeriksa anti-duplikat terhadap daftar SH OPEN...',
                    'Menyiapkan kalkulasi dampak Assy, Need Material, & CCT...'
                ]
            };
        }

        if (/(export|eksport|expor|download|unduh|gmbr|gambar|trend|matrik|matrix|report)/i.test(lower)) {
            return {
                headline: 'Menganalisis permintaan Export & Laporan...',
                steps: [
                    'Memahami jenis laporan / grafik & koreksi typo...',
                    'Mencocokkan kategori, filter WP, & rentang periode aktif...',
                    'Memetakan modul export otomatis E-WIP...',
                    'Menyiapkan berkas / gambar untuk diunduh...'
                ]
            };
        }

        if (/(tampil|lihat|liatin|berikan|kasih|cek|list|display|duplikat|ringkasan)/i.test(lower)) {
            return {
                headline: 'Menganalisis pencarian & tampilan data...',
                steps: [
                    'Membaca perintah & memeriksa koreksi typo...',
                    'Menyinkronkan konteks live WIP, SH, & Master Database...',
                    'Memetakan filter WP, periode, kategori, & material...',
                    'Menyusun tabel teks siap copy...'
                ]
            };
        }

        return {
            headline: 'AI-WIP sedang menganalisis perintah Anda...',
            steps: [
                'Membaca maksud kalimat & toleransi typo...',
                'Menyinkronkan konteks live E-WIP (SH, WIP, Periode)...',
                'Menentukan aksi otomatis atau pilihan saran terbaik...',
                'Memverifikasi batas keamanan aksi...'
            ]
        };
    }

    function describeActionExecutionStep(action) {
        const labels = {
            export_daily_report_bundle: 'Menjalankan Export Paket Report Harian (Matrix + Trend PP + Copy Text)...',
            export_resume_matrix_image: 'Merender & mengunduh gambar Resume Matrix...',
            export_overview_image: 'Merender & mengunduh gambar Dashboard Overview...',
            export_trend_image: `Merender grafik Loading Trend PP (${action.chartId || 'GRAND'})...`,
            export_sh_recap_image: 'Merender & mengunduh gambar Rekap Material SH...',
            export_sh_excel: 'Menyaring & menyusun workbook Excel Data SH...',
            export_assy_excel: 'Menyaring & menyusun workbook Excel Data Assy...',
            export_fifo_daily_excel: 'Menyiapkan file Excel Trend FIFO Daily...',
            export_paylater_excel: 'Menyiapkan file Excel Assy Paylater...',
            export_rocket_excel: 'Menyiapkan file Excel Assy Rocket...',
            copy_report_text: 'Menyalin format Report Harian ke Clipboard...',
            display_data: 'Menyaring data & memformat tabel siap copy...',
            input_sh: 'Memvalidasi Master Where-Used, cek duplikat, & menyimpan Input SH...',
            close_sh: 'Mencocokkan SH OPEN & menyimpan konfirmasi kedatangan...',
            navigate_tab: `Membuka modul ${(action.tab || '').toUpperCase()}...`,
            open_sh_detail: 'Membuka detail Assy terdampak material SH...'
        };
        return labels[action.type] || 'Menjalankan aksi otomatis di aplikasi...';
    }

    function getAiWipApiEndpoint() {
        if (typeof window.EWIP_AI_ENDPOINT === 'string' && window.EWIP_AI_ENDPOINT.trim()) {
            return window.EWIP_AI_ENDPOINT.trim();
        }
        const host = String(window.location && window.location.hostname ? window.location.hostname : '').toLowerCase();
        if (host.endsWith('.github.io')) {
            return 'https://wip-ekagumelar.netlify.app/api/ai-wip/chat';
        }
        return '/api/ai-wip/chat';
    }

    // ==========================================
    // KIRIM PROMPT KE BACKEND AI-WIP & EKSEKUSI
    // ==========================================
    window.sendAiWipPrompt = async function(optionalPrompt) {
        if (getAiWipAccessState() !== 'allowed') {
            window.openAiWipModal();
            return;
        }
        if (aiWipBusy) return;

        const inputEl = document.getElementById('ai-wip-input');
        const messageText = typeof optionalPrompt === 'string'
            ? optionalPrompt.trim()
            : (inputEl ? inputEl.value.trim() : '');

        if (!messageText) {
            if (inputEl) inputEl.focus();
            return;
        }

        if (inputEl && typeof optionalPrompt !== 'string') {
            inputEl.value = '';
            window.autoResizeAiWipInput(inputEl);
        }

        const historyPayload = aiWipMessages
            .filter(m => !m.loading && m.text)
            .slice(-6)
            .map(m => ({ role: m.role, text: m.text }));

        aiWipMessages.push({
            role: 'user',
            text: messageText,
            time: getCurrentTimeLabel()
        });

        const analysisPlan = buildContextualAnalysisSteps(messageText);
        const startedAt = Date.now();
        const loadingEntry = {
            role: 'assistant',
            loading: true,
            headline: analysisPlan.headline,
            steps: [...analysisPlan.steps],
            activeStepIdx: 0,
            startedAt
        };
        aiWipMessages.push(loadingEntry);
        aiWipLiveStatusText = loadingEntry.steps[0];
        renderAiWipMessages();
        setComposerBusy(true);

        // Animasikan progres langkah analisis & timer selama AI berpikir
        const stepTicker = setInterval(() => {
            if (loadingEntry.activeStepIdx < loadingEntry.steps.length - 1) {
                loadingEntry.activeStepIdx += 1;
                aiWipLiveStatusText = loadingEntry.steps[loadingEntry.activeStepIdx];
                updateFloatingDockUI();
                if (aiWipOpen) renderAiWipMessages();
            }
        }, 620);

        const timerTicker = setInterval(() => {
            const timerEl = document.getElementById('ai-wip-stepper-timer');
            if (timerEl) {
                timerEl.textContent = ((Date.now() - startedAt) / 1000).toFixed(1) + ' dtk';
            }
        }, 120);

        try {
            const resp = await fetch(getAiWipApiEndpoint(), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: messageText,
                    history: historyPayload,
                    context: buildAiWipContext()
                })
            });

            clearInterval(stepTicker);
            const data = await resp.json().catch(() => ({}));

            if (!resp.ok || !data.ok || !data.plan) {
                clearInterval(timerTicker);
                const loadingIdx = aiWipMessages.indexOf(loadingEntry);
                if (loadingIdx !== -1) aiWipMessages.splice(loadingIdx, 1);

                aiWipMessages.push({
                    role: 'assistant',
                    isError: true,
                    text: data.error || 'AI-WIP tidak dapat merespons saat ini. Silakan coba lagi beberapa saat.',
                    time: getCurrentTimeLabel()
                });
                if (!aiWipOpen) aiWipHasUnreadResult = true;
                renderAiWipMessages();
                return;
            }

            const plan = data.plan;
            const actions = Array.isArray(plan.actions) ? plan.actions : [];
            const suggestions = Array.isArray(plan.suggestions) ? plan.suggestions.filter(s => s && s.label && s.prompt) : [];
            const results = [];

            if (plan.mode === 'execute' && actions.length > 0) {
                // Tandai seluruh langkah analisis selesai, lalu tampilkan langkah eksekusi nyata
                loadingEntry.headline = 'Mengeksekusi aksi otomatis di E-WIP...';
                for (let i = 0; i < actions.length; i++) {
                    const execLabel = describeActionExecutionStep(actions[i]);
                    loadingEntry.steps.push(execLabel);
                    loadingEntry.activeStepIdx = loadingEntry.steps.length - 1;
                    aiWipLiveStatusText = execLabel;
                    updateFloatingDockUI();
                    if (aiWipOpen) renderAiWipMessages();

                    try {
                        const res = await executeAiWipAction(actions[i]);
                        if (res) results.push(res);
                    } catch (execErr) {
                        console.error('AI-WIP action error:', execErr);
                        results.push({
                            status: 'error',
                            title: 'Gagal Menjalankan Aksi',
                            summary: (execErr && execErr.message) ? execErr.message : 'Terjadi kendala saat mengeksekusi perintah di aplikasi.'
                        });
                    }
                }
            }

            clearInterval(timerTicker);
            const loadingIdx = aiWipMessages.indexOf(loadingEntry);
            if (loadingIdx !== -1) aiWipMessages.splice(loadingIdx, 1);

            const totalSec = ((Date.now() - startedAt) / 1000).toFixed(1);
            aiWipMessages.push({
                role: 'assistant',
                text: plan.reply || 'Perintah selesai diproses.',
                understoodIntent: plan.mode === 'suggest' || plan.mode === 'execute' ? (plan.understoodIntent || '') : '',
                durationLabel: `Selesai ${totalSec} dtk`,
                results,
                suggestions,
                time: getCurrentTimeLabel()
            });
            if (!aiWipOpen) {
                aiWipHasUnreadResult = true;
                if (typeof showToast === 'function') {
                    showToast('AI-WIP selesai memproses! Klik tombol AI-WIP di kanan bawah untuk melihat hasil.', 'success');
                }
            }
            renderAiWipMessages();
        } catch (netErr) {
            clearInterval(stepTicker);
            clearInterval(timerTicker);
            const loadingIdx = aiWipMessages.indexOf(loadingEntry);
            if (loadingIdx !== -1) aiWipMessages.splice(loadingIdx, 1);
            aiWipMessages.push({
                role: 'assistant',
                isError: true,
                text: 'Koneksi ke server AI-WIP terputus. Periksa jaringan lalu coba kirim ulang.',
                time: getCurrentTimeLabel()
            });
            if (!aiWipOpen) aiWipHasUnreadResult = true;
            renderAiWipMessages();
        } finally {
            clearInterval(stepTicker);
            clearInterval(timerTicker);
            setComposerBusy(false);
            if (aiWipOpen && inputEl) inputEl.focus();
        }
    };

    // Sinkronkan tampilan tombol Gembok/AI-WIP saat halaman pertama kali dimuat
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => syncAiWipModeUI());
    } else {
        syncAiWipModeUI();
    }
})();
