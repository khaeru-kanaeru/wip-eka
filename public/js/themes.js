/* =========================================================================
   E-WIP THEME REGISTRY & LIVE SWITCHER ENGINE (PURE JAVASCRIPT)
   Manages 8 built-in themes + smooth transitions + localStorage + live Chart/UI sync
   ========================================================================= */

(function () {
    const STORAGE_KEY = 'ewip_active_theme';
    const DEFAULT_THEME_ID = 'macos-glass';

    const EWIP_THEMES = {
        'default': {
            id: 'default',
            name: 'Default Terang',
            shortName: 'Default',
            subtitle: 'Klasik bersih & terang — kontras tinggi siang hari',
            badge: 'Light',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#f3f5f9', '#ffffff', '#4f46e5', '#10b981'],
            chart: {
                plotBgTop: 'rgba(248, 250, 252, 0.55)',
                plotBgBottom: 'rgba(241, 245, 249, 0.35)',
                plotWatermark: null,
                plotCorners: null,
                gridColor: 'rgba(148, 163, 184, 0.24)',
                borderColor: 'rgba(148, 163, 184, 0.45)',
                tickColor: '#475569',
                tooltipBg: 'rgba(15, 23, 42, 0.94)',
                tooltipBorder: '#4f46e5',
                tooltipTitle: '#f8fafc',
                tooltipBody: '#e2e8f0',
                delayZoneBg: 'rgba(239, 68, 68, 0.09)',
                delayZoneHatch: 'rgba(239, 68, 68, 0.12)',
                delayDivider: '#ef4444',
                delayLabel: '#dc2626',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(148, 163, 184, 0.38)',
                donutRingInner: 'rgba(148, 163, 184, 0.22)',
                donutRays: null,
                donutPctColor: '#0f172a',
                donutSubColor: '#64748b',
                trendLine: '#4f46e5',
                trendAreaTop: 'rgba(79, 70, 229, 0.24)',
                trendAreaBottom: 'rgba(79, 70, 229, 0.01)',
                trendRegression: '#f97316',
                barTrend: '#1e293b',
                pointBg: '#ffffff',
                pointBorder: '#4f46e5',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#1e293b',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(15, 23, 42, 0.72)',
                series: {
                    sched: { fill: '#3b82f6', border: '#2563eb' },
                    shOnsched: { fill: '#f59e0b', border: '#d97706' },
                    delay: { fill: '#ef4444', border: '#dc2626' },
                    shDelay: { fill: '#991b1b', border: '#7f1d1d' }
                },
                legendCaption: 'Biru = On-Sched • Oranye = Potensi SH • Merah = Delay • Marun = Delay SH'
            },
            export: {
                bg: '#f8fafc',
                border: '#cbd5e1',
                title: '#0f172a',
                subtitle: '#475569',
                thBg: '#f1f5f9',
                thText: '#334155',
                bodyText: '#0f172a',
                tableBg: '#ffffff',
                cellBorder: '#cbd5e1'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-slate-600 hover:text-indigo-700 hover:bg-white border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-slate-600 hover:text-purple-700 hover:bg-white border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-slate-600 hover:text-pink-700 hover:bg-white border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-indigo-600 text-white shadow-sm border border-indigo-700 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-purple-600 text-white shadow-sm border border-purple-700 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-pink-600 text-white shadow-sm border border-pink-700 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-indigo-600 hover:bg-indigo-700 border border-indigo-700 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-indigo-700 shadow-md border border-indigo-800 flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-indigo-600 text-white shadow-sm border border-indigo-700 font-bold',
                catInactive: 'text-slate-600 hover:text-indigo-700 hover:bg-white border border-transparent',
                closedCard: 'border-emerald-200 bg-emerald-50/70 hover:border-emerald-400 hover:bg-emerald-50',
                closedTitle: 'text-slate-900',
                closedSub: 'text-emerald-700',
                closedChip: 'bg-white border-emerald-200 text-slate-600',
                closedChipVal: 'text-slate-900',
                cnd3Card: 'bg-red-50/80 border-red-200 text-red-700 hover:border-red-400',
                cnd2Card: 'bg-amber-50/80 border-amber-200 text-amber-700 hover:border-amber-400',
                cndTitle: 'text-slate-900',
                shArrivedCard: 'bg-slate-50 border-slate-200 opacity-75 hover:opacity-100',
                shOpenCard: 'bg-amber-50 border-amber-300 hover:border-amber-500',
                shArrivedBadge: 'text-emerald-700 bg-emerald-100 border-emerald-300',
                shOpenBadge: 'text-red-700 bg-red-100 border-red-300',
                chartHeader: 'bg-slate-50 border-slate-200',
                chartTitle: 'text-slate-800',
                chartSub: 'text-slate-500',
                chartTotalBox: 'text-slate-600 border-slate-200 bg-white',
                chartTotalVal: 'text-indigo-700',
                chartDivider: 'bg-slate-200',
                chartLegendBox: 'bg-slate-50 border-slate-200 hover:border-indigo-300',
                legendSchedCard: 'text-blue-700 bg-blue-50 border-blue-200 hover:border-blue-400',
                legendSchedLabel: 'text-blue-600',
                legendSchedVal: 'text-blue-950',
                legendSchedSh: 'bg-amber-100 text-amber-800 border-amber-300',
                legendSchedPct: 'bg-white text-blue-700 border-blue-200',
                legendDelayCard: 'text-red-700 bg-red-50 border-red-200 hover:border-red-400',
                legendDelayLabel: 'text-red-600',
                legendDelayVal: 'text-red-950',
                legendDelaySh: 'bg-red-100 text-red-800 border-red-300',
                legendDelayPct: 'bg-white text-red-700 border-red-200',
                legendMeta: 'text-slate-500',
                matrixPctCell: 'text-indigo-800 bg-slate-50 border-slate-300',
                matrixDelayRemark: 'text-red-900 bg-red-100',
                matrixSchedRemark: 'text-blue-900 bg-blue-100',
                matrixPeriodCell: 'text-slate-600 bg-slate-50 border-slate-200',
                matrixWppCell: 'text-slate-900 bg-slate-100 border-slate-200',
                matrixOkLabel: 'text-blue-900 bg-blue-50 border-blue-200',
                matrixOkCell: 'text-slate-800 bg-white',
                matrixOkTotal: 'bg-blue-100 text-blue-950',
                matrixShLabel: 'text-red-900 bg-red-50 border-red-200',
                matrixShCell: 'text-red-700 bg-red-50/40',
                matrixShTotal: 'bg-red-200 text-red-950',
                matrixRiwLabel: 'text-amber-900 bg-amber-50 border-amber-200',
                matrixRiwCell: 'text-amber-800 bg-amber-50/40',
                matrixRiwTotal: 'bg-amber-200 text-amber-950',
                matrixFooterSched: 'text-emerald-800 bg-emerald-50',
                matrixFooterDelay: 'text-red-800 bg-red-50',
                matrixFooterPct: 'text-indigo-900 bg-indigo-50',
                matrixFooterPctVal: 'bg-indigo-100 text-indigo-950',
                matrixEmptyCell: 'bg-slate-50',
                recapWrap: 'bg-white border-slate-200',
                recapTh: 'bg-slate-100 text-slate-700 border-slate-200',
                recapRow: 'border-slate-200 hover:bg-slate-50',
                recapText: 'text-slate-800',
                recapMuted: 'text-slate-500'
            }
        },

        'royal-batik': {
            id: 'royal-batik',
            name: 'Royal Batik Sogan',
            shortName: 'Royal Batik',
            subtitle: 'Coklat sogan gelap & emas prada keraton + motif batik',
            badge: 'Batik',
            mode: 'dark',
            useBatikPatterns: true,
            showGunungan: true,
            swatches: ['#120a05', '#27170e', '#d4a843', '#96211e'],
            chart: {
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
                donutSubColor: '#cbb184',
                trendLine: '#f4d47c',
                trendAreaTop: 'rgba(212, 168, 67, 0.44)',
                trendAreaBottom: 'rgba(212, 168, 67, 0.02)',
                trendRegression: '#e07b47',
                barTrend: '#fce49c',
                pointBg: '#1a0e07',
                pointBorder: '#f7dc88',
                sliceBorder: '#170d07',
                sliceHoverBorder: '#f4d47c',
                datalabelText: '#fff8e1',
                datalabelBg: 'rgba(20, 11, 5, 0.70)',
                series: {
                    sched: { motif: 'kawung', base: '#b3811e', stroke: '#f8de93', accent: '#291608', border: 'rgba(248,222,147,0.75)' },
                    shOnsched: { motif: 'nitik', base: '#bd641a', stroke: '#fde293', accent: '#fff4cc', border: 'rgba(253,226,147,0.55)' },
                    delay: { motif: 'parang', base: '#96211e', stroke: '#eab354', accent: '#f8d77f', border: 'rgba(244,212,124,0.5)' },
                    shDelay: { motif: 'ceplok', base: '#541115', stroke: '#d99e3a', accent: '#f5d47a', border: 'rgba(217,158,58,0.55)' }
                },
                legendCaption: 'Motif Batik Kawung (Emas) = On-Sched • Nitik (Tembaga) = Potensi SH • Parang (Marun) = Delay • Ceplok = Delay SH'
            },
            export: {
                bg: '#140b06',
                border: '#d4a843',
                title: '#f4d47c',
                subtitle: '#cbb184',
                thBg: '#2c190d',
                thText: '#f4d47c',
                bodyText: '#f7ebd4',
                tableBg: '#1c1008',
                cellBorder: 'rgba(212,168,67,0.4)'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#d6be93] hover:text-[#f4d47c] border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#d6be93] hover:text-[#dfb4ff] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#d6be93] hover:text-[#f9a8d4] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#1a0e06] bg-gradient-to-r from-[#c9952a] via-[#f6d983] to-[#c9952a] border border-[#fff2bf]/70 shadow-md whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#3b1c54] shadow-sm text-[#dfb4ff] border border-[#c084fc]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#4e182e] shadow-sm text-[#f9a8d4] border border-[#f472b6]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#f4d47c] bg-[#2c1a0e] hover:bg-[#3d2514] border border-[#d4a843]/50 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#1a0e06] bg-gradient-to-r from-[#c7942a] via-[#f0cb6e] to-[#c7942a] hover:brightness-110 border border-[#fff2bf]/60 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#1a0e06] bg-gradient-to-r from-[#c9952a] via-[#f6d983] to-[#c9952a] shadow-md border border-[#fff2bf]/70 flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#c7942a] via-[#f0cb6e] to-[#c7942a] text-[#1a0e06] shadow border border-[#fff2bf]/70 font-extrabold',
                catInactive: 'text-[#d6be93] hover:text-[#f4d47c] hover:bg-[#2c1a0e] border border-transparent',
                closedCard: 'border-[#34d399]/30 bg-[#14271c] hover:border-[#34d399]/70 hover:bg-[#193324]',
                closedTitle: 'text-[#f7ebd4]',
                closedSub: 'text-[#6ee7b7]',
                closedChip: 'bg-[#120a05]/80 border-[#d4a843]/25 text-[#cbb184]',
                closedChipVal: 'text-[#f7ebd4]',
                cnd3Card: 'bg-[#2d1312] border-[#ef4444]/40 text-[#fda4af] hover:border-[#f87171]',
                cnd2Card: 'bg-[#2e1e0d] border-[#f59e0b]/40 text-[#fcd34d] hover:border-[#fbbf24]',
                cndTitle: 'text-[#f7ebd4]',
                shArrivedCard: 'bg-[#1a1009] border-[#d4a843]/20 opacity-70 hover:opacity-100',
                shOpenCard: 'bg-[#2c1c0c] border-[#f4d47c]/40 hover:border-[#f4d47c]',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#11422e] border-[#34d399]/40',
                shOpenBadge: 'text-[#fecdd3] bg-[#7f1d1d] border-[#f87171]/50',
                chartHeader: 'bg-[#1e1108] border-[#d4a843]/30',
                chartTitle: 'text-[#f4d47c]',
                chartSub: 'text-[#ab8f63]',
                chartTotalBox: 'text-[#cbb184] border-[#d4a843]/45 bg-[#150c06]',
                chartTotalVal: 'text-[#f4d47c]',
                chartDivider: 'bg-[#d4a843]/25',
                chartLegendBox: 'bg-[#170d07] border-[#d4a843]/35 hover:border-[#f4d47c]/70',
                legendSchedCard: 'text-[#f4d47c] bg-[#2a1c0b] border-[#d4a843]/45 hover:border-[#f4d47c] hover:bg-[#36230d]',
                legendSchedLabel: 'text-[#cbb184]',
                legendSchedVal: 'text-[#fff3c4]',
                legendSchedSh: 'bg-[#4d2c0f] text-[#fde08d] border-[#e09f3e]/50',
                legendSchedPct: 'bg-[#150c06] text-[#f4d47c] border-[#d4a843]/50',
                legendDelayCard: 'text-[#fda4af] bg-[#2d1312] border-[#ef4444]/45 hover:border-[#f87171] hover:bg-[#3d1917]',
                legendDelayLabel: 'text-[#e5a3a8]',
                legendDelayVal: 'text-[#ffe4e6]',
                legendDelaySh: 'bg-[#4c1518] text-[#fde08d] border-[#f87171]/45',
                legendDelayPct: 'bg-[#150c06] text-[#fda4af] border-[#ef4444]/50',
                legendMeta: 'text-[#ab8f63]',
                matrixPctCell: 'text-[#f4d47c] bg-[#1c1008] border-[#d4a843]/40',
                matrixDelayRemark: 'text-[#fecdd3] bg-[#4a1616]',
                matrixSchedRemark: 'text-[#fce49c] bg-[#3d280d]',
                matrixPeriodCell: 'text-[#d6be93] bg-[#1d1109] border-[#d4a843]/35',
                matrixWppCell: 'text-[#f4d47c] bg-[#28170c] border-[#d4a843]/35',
                matrixOkLabel: 'text-[#fce49c] bg-[#3f2a0f] border-[#d4a843]/45',
                matrixOkCell: 'text-[#f7ebd4] bg-[#2a1c0d]',
                matrixOkTotal: 'bg-[#4a3212] text-[#fff2bf]',
                matrixShLabel: 'text-[#fecdd3] bg-[#541717] border-[#ef4444]/45',
                matrixShCell: 'text-[#fda4af] bg-[#331313]',
                matrixShTotal: 'bg-[#691c1c] text-[#ffe4e6]',
                matrixRiwLabel: 'text-[#fde68a] bg-[#4c2e0e] border-[#f59e0b]/45',
                matrixRiwCell: 'text-[#fcd34d] bg-[#2e1d0b]',
                matrixRiwTotal: 'bg-[#633c11] text-[#fef3c7]',
                matrixFooterSched: 'text-[#6ee7b7] bg-[#13291e]',
                matrixFooterDelay: 'text-[#fda4af] bg-[#361313]',
                matrixFooterPct: 'text-[#f4d47c] bg-[#3a2510]',
                matrixFooterPctVal: 'bg-[#4f3414] text-[#fff3c4]',
                matrixEmptyCell: 'bg-[#1b1008]',
                recapWrap: 'bg-[#190e07] border-[#d4a843]/25',
                recapTh: 'bg-[#2c1a0e] text-[#f4d47c] border-[#d4a843]/30',
                recapRow: 'border-[#d4a843]/20 hover:bg-[#2d1c10]',
                recapText: 'text-[#f7ebd4]',
                recapMuted: 'text-[#cbb184]'
            }
        },

        'batik-ivory': {
            id: 'batik-ivory',
            name: 'Batik Keraton Pagi',
            shortName: 'Batik Pagi',
            subtitle: 'Krem gading hangat & coklat sogan — batik versi terang',
            badge: 'Batik Light',
            mode: 'light',
            useBatikPatterns: true,
            showGunungan: true,
            swatches: ['#f6efe0', '#fffdf7', '#8c5a12', '#9e2620'],
            chart: {
                plotBgTop: 'rgba(255, 251, 240, 0.72)',
                plotBgBottom: 'rgba(246, 236, 214, 0.55)',
                plotWatermark: 'rgba(140, 90, 24, 0.065)',
                plotCorners: 'rgba(166, 111, 25, 0.45)',
                gridColor: 'rgba(160, 114, 42, 0.16)',
                borderColor: 'rgba(160, 114, 42, 0.35)',
                tickColor: '#5c3c22',
                tooltipBg: 'rgba(42, 24, 11, 0.95)',
                tooltipBorder: '#d4a843',
                tooltipTitle: '#f5d882',
                tooltipBody: '#fff8e8',
                delayZoneBg: 'rgba(168, 36, 30, 0.11)',
                delayZoneHatch: 'rgba(168, 36, 30, 0.13)',
                delayDivider: '#b91c1c',
                delayLabel: '#991b1b',
                donutCenterBg: '#fffdf7',
                donutRingOuter: 'rgba(166, 111, 25, 0.55)',
                donutRingInner: 'rgba(166, 111, 25, 0.3)',
                donutRays: 'rgba(181, 129, 36, 0.35)',
                donutPctColor: '#4f2e10',
                donutSubColor: '#846243',
                trendLine: '#9a6614',
                trendAreaTop: 'rgba(181, 129, 36, 0.28)',
                trendAreaBottom: 'rgba(181, 129, 36, 0.02)',
                trendRegression: '#c2410c',
                barTrend: '#4f2e10',
                pointBg: '#fffdf7',
                pointBorder: '#9a6614',
                sliceBorder: '#fffdf7',
                sliceHoverBorder: '#5c330c',
                datalabelText: '#fffdf7',
                datalabelBg: 'rgba(42, 24, 11, 0.74)',
                series: {
                    sched: { motif: 'kawung', base: '#a67418', stroke: '#fce6a6', accent: '#3d2409', border: 'rgba(140,90,18,0.85)' },
                    shOnsched: { motif: 'nitik', base: '#c46418', stroke: '#fde4a3', accent: '#fff4d4', border: 'rgba(180,83,9,0.7)' },
                    delay: { motif: 'parang', base: '#a32220', stroke: '#f2c46d', accent: '#fae09e', border: 'rgba(153,27,27,0.75)' },
                    shDelay: { motif: 'ceplok', base: '#611418', stroke: '#e5b254', accent: '#fae09e', border: 'rgba(97,20,24,0.85)' }
                },
                legendCaption: 'Batik Kawung (Emas Sogan) = On-Sched • Nitik (Tembaga) = Potensi SH • Parang (Marun) = Delay • Ceplok = Delay SH'
            },
            export: {
                bg: '#f6efe0',
                border: '#b58124',
                title: '#4f2e10',
                subtitle: '#7a542e',
                thBg: '#efe2c8',
                thText: '#4f2e10',
                bodyText: '#2a180b',
                tableBg: '#fffdf7',
                cellBorder: 'rgba(160,114,42,0.38)'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#6e4b2b] hover:text-[#3d2108] hover:bg-[#fffdf7] border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#6e4b2b] hover:text-purple-800 hover:bg-[#fffdf7] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#6e4b2b] hover:text-pink-800 hover:bg-[#fffdf7] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#fce7a8] bg-gradient-to-r from-[#5c3513] to-[#3f220a] border border-[#b58124] shadow-sm whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-purple-800 text-purple-50 shadow-sm border border-purple-900 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-pink-800 text-pink-50 shadow-sm border border-pink-900 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#5c330c] bg-[#fffdf7] hover:bg-[#f5e7c9] border border-[#b58124]/50 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fce7a8] bg-gradient-to-r from-[#6b3f16] to-[#47280d] hover:brightness-110 border border-[#b58124] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#fce7a8] bg-gradient-to-r from-[#5c3513] to-[#3a1f09] shadow-md border border-[#d4a843] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-[#5c3513] text-[#fce7a8] shadow-sm border border-[#b58124] font-bold',
                catInactive: 'text-[#6e4b2b] hover:text-[#3d2108] hover:bg-[#fffdf7] border border-transparent',
                closedCard: 'border-emerald-300/70 bg-emerald-50/80 hover:border-emerald-500',
                closedTitle: 'text-[#2a180b]',
                closedSub: 'text-emerald-800',
                closedChip: 'bg-[#fffdf7] border-emerald-200 text-[#5c3c22]',
                closedChipVal: 'text-[#2a180b]',
                cnd3Card: 'bg-[#fceceb] border-red-300 text-red-800 hover:border-red-500',
                cnd2Card: 'bg-[#fef3dc] border-amber-300 text-amber-800 hover:border-amber-500',
                cndTitle: 'text-[#2a180b]',
                shArrivedCard: 'bg-[#f6efe0] border-[#b58124]/25 opacity-75 hover:opacity-100',
                shOpenCard: 'bg-[#fcf1d8] border-[#b58124]/50 hover:border-[#8c5a12]',
                shArrivedBadge: 'text-emerald-800 bg-emerald-100 border-emerald-300',
                shOpenBadge: 'text-red-800 bg-red-100 border-red-300',
                chartHeader: 'bg-[#faf2e1] border-[#b58124]/30',
                chartTitle: 'text-[#4f2e10]',
                chartSub: 'text-[#846243]',
                chartTotalBox: 'text-[#785430] border-[#b58124]/45 bg-[#fffdf7]',
                chartTotalVal: 'text-[#5c330c]',
                chartDivider: 'bg-[#b58124]/25',
                chartLegendBox: 'bg-[#faf2e1] border-[#b58124]/32 hover:border-[#8c5a12]',
                legendSchedCard: 'text-[#6e4514] bg-[#fcf3db] border-[#b58124]/45 hover:border-[#8c5a12]',
                legendSchedLabel: 'text-[#846243]',
                legendSchedVal: 'text-[#3d2108]',
                legendSchedSh: 'bg-[#f5dfa9] text-[#6e3b09] border-[#c48d2a]',
                legendSchedPct: 'bg-[#fffdf7] text-[#6e4514] border-[#b58124]/50',
                legendDelayCard: 'text-red-800 bg-[#fceceb] border-red-300 hover:border-red-500',
                legendDelayLabel: 'text-red-700',
                legendDelayVal: 'text-red-950',
                legendDelaySh: 'bg-red-100 text-red-900 border-red-300',
                legendDelayPct: 'bg-[#fffdf7] text-red-800 border-red-300',
                legendMeta: 'text-[#785430]',
                matrixPctCell: 'text-[#5c330c] bg-[#faf2e1] border-[#b58124]/40',
                matrixDelayRemark: 'text-red-900 bg-[#f8d7d5]',
                matrixSchedRemark: 'text-[#5c3905] bg-[#f5e3b8]',
                matrixPeriodCell: 'text-[#6e4b2b] bg-[#faf2e1] border-[#b58124]/30',
                matrixWppCell: 'text-[#4f2e10] bg-[#f3e5c7] border-[#b58124]/30',
                matrixOkLabel: 'text-[#5c3905] bg-[#f7e7c0] border-[#b58124]/40',
                matrixOkCell: 'text-[#2a180b] bg-[#fffdf7]',
                matrixOkTotal: 'bg-[#efd8a3] text-[#3d2108]',
                matrixShLabel: 'text-red-900 bg-[#fadbd9] border-red-300',
                matrixShCell: 'text-red-800 bg-[#fdf3f2]',
                matrixShTotal: 'bg-[#f4bdbc] text-red-950',
                matrixRiwLabel: 'text-amber-900 bg-[#fae7bf] border-amber-300',
                matrixRiwCell: 'text-amber-900 bg-[#fdf7ea]',
                matrixRiwTotal: 'bg-[#f2d08c] text-amber-950',
                matrixFooterSched: 'text-emerald-900 bg-[#e2f5ea]',
                matrixFooterDelay: 'text-red-900 bg-[#fbe4e3]',
                matrixFooterPct: 'text-[#5c330c] bg-[#f3e4c3]',
                matrixFooterPctVal: 'bg-[#e6cc95] text-[#3d2108]',
                matrixEmptyCell: 'bg-[#f6efe0]',
                recapWrap: 'bg-[#fffdf7] border-[#b58124]/30',
                recapTh: 'bg-[#f3e5c7] text-[#4f2e10] border-[#b58124]/35',
                recapRow: 'border-[#b58124]/22 hover:bg-[#faf2e1]',
                recapText: 'text-[#2a180b]',
                recapMuted: 'text-[#785430]'
            }
        },

        'industrial-dark': {
            id: 'industrial-dark',
            name: 'Industrial Dark Slate',
            shortName: 'Dark Slate',
            subtitle: 'Minimalis ruang kontrol pabrik — modern, tajam, fokus data',
            badge: 'Dark',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#0b1120', '#131c31', '#38bdf8', '#f43f5e'],
            chart: {
                plotBgTop: 'rgba(15, 23, 42, 0.55)',
                plotBgBottom: 'rgba(11, 17, 32, 0.72)',
                plotWatermark: null,
                plotCorners: null,
                gridColor: 'rgba(148, 163, 184, 0.14)',
                borderColor: 'rgba(148, 163, 184, 0.28)',
                tickColor: '#94a3b8',
                tooltipBg: 'rgba(15, 23, 42, 0.96)',
                tooltipBorder: '#38bdf8',
                tooltipTitle: '#7dd3fc',
                tooltipBody: '#f1f5f9',
                delayZoneBg: 'rgba(244, 63, 94, 0.16)',
                delayZoneHatch: 'rgba(244, 63, 94, 0.12)',
                delayDivider: '#fb7185',
                delayLabel: '#fda4af',
                donutCenterBg: '#0f172a',
                donutRingOuter: 'rgba(56, 189, 248, 0.55)',
                donutRingInner: 'rgba(148, 163, 184, 0.28)',
                donutRays: null,
                donutPctColor: '#7dd3fc',
                donutSubColor: '#94a3b8',
                trendLine: '#38bdf8',
                trendAreaTop: 'rgba(56, 189, 248, 0.34)',
                trendAreaBottom: 'rgba(56, 189, 248, 0.01)',
                trendRegression: '#f59e0b',
                barTrend: '#e0f2fe',
                pointBg: '#0b1120',
                pointBorder: '#38bdf8',
                sliceBorder: '#0f172a',
                sliceHoverBorder: '#7dd3fc',
                datalabelText: '#f8fafc',
                datalabelBg: 'rgba(11, 17, 32, 0.74)',
                series: {
                    sched: { fill: '#0ea5e9', border: '#38bdf8' },
                    shOnsched: { fill: '#f59e0b', border: '#fbbf24' },
                    delay: { fill: '#e11d48', border: '#fb7185' },
                    shDelay: { fill: '#881337', border: '#f43f5e' }
                },
                legendCaption: 'Cyan = On-Sched • Amber = Potensi SH • Crimson = Delay • Dark Rose = Delay SH'
            },
            export: {
                bg: '#0b1120',
                border: '#38bdf8',
                title: '#7dd3fc',
                subtitle: '#94a3b8',
                thBg: '#1e293b',
                thText: '#93c5fd',
                bodyText: '#f1f5f9',
                tableBg: '#131c31',
                cellBorder: 'rgba(148,163,184,0.3)'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-slate-300 hover:text-sky-300 border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-slate-300 hover:text-purple-300 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-slate-300 hover:text-pink-300 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-slate-950 bg-sky-400 border border-sky-300 shadow-md whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-purple-900/90 text-purple-200 border border-purple-400/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-pink-900/90 text-pink-200 border border-pink-400/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-sky-300 bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-gradient-to-r from-sky-500 to-blue-600 hover:brightness-110 border border-sky-400/60 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-slate-950 bg-sky-400 shadow-md border border-sky-200 flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-sky-400 text-slate-950 shadow border border-sky-200 font-extrabold',
                catInactive: 'text-slate-300 hover:text-sky-300 hover:bg-slate-800 border border-transparent',
                closedCard: 'border-emerald-500/35 bg-emerald-950/60 hover:border-emerald-400',
                closedTitle: 'text-slate-100',
                closedSub: 'text-emerald-300',
                closedChip: 'bg-slate-950/80 border-slate-700 text-slate-300',
                closedChipVal: 'text-slate-100',
                cnd3Card: 'bg-rose-950/70 border-rose-500/40 text-rose-300 hover:border-rose-400',
                cnd2Card: 'bg-amber-950/60 border-amber-500/40 text-amber-300 hover:border-amber-400',
                cndTitle: 'text-slate-100',
                shArrivedCard: 'bg-slate-900 border-slate-700/60 opacity-70 hover:opacity-100',
                shOpenCard: 'bg-amber-950/50 border-amber-500/45 hover:border-amber-400',
                shArrivedBadge: 'text-emerald-300 bg-emerald-950 border-emerald-500/40',
                shOpenBadge: 'text-rose-200 bg-rose-900 border-rose-400/50',
                chartHeader: 'bg-slate-900/90 border-slate-700/70',
                chartTitle: 'text-sky-300',
                chartSub: 'text-slate-400',
                chartTotalBox: 'text-slate-300 border-slate-700 bg-slate-950',
                chartTotalVal: 'text-sky-300',
                chartDivider: 'bg-slate-700/60',
                chartLegendBox: 'bg-slate-950/80 border-slate-700/70 hover:border-sky-400/60',
                legendSchedCard: 'text-sky-300 bg-sky-950/70 border-sky-500/40 hover:border-sky-400',
                legendSchedLabel: 'text-sky-300',
                legendSchedVal: 'text-sky-50',
                legendSchedSh: 'bg-amber-950 text-amber-300 border-amber-500/45',
                legendSchedPct: 'bg-slate-950 text-sky-300 border-sky-500/45',
                legendDelayCard: 'text-rose-300 bg-rose-950/70 border-rose-500/40 hover:border-rose-400',
                legendDelayLabel: 'text-rose-300',
                legendDelayVal: 'text-rose-50',
                legendDelaySh: 'bg-rose-900/80 text-amber-200 border-rose-400/45',
                legendDelayPct: 'bg-slate-950 text-rose-300 border-rose-500/45',
                legendMeta: 'text-slate-400',
                matrixPctCell: 'text-sky-300 bg-slate-950 border-slate-700',
                matrixDelayRemark: 'text-rose-200 bg-rose-950',
                matrixSchedRemark: 'text-sky-200 bg-sky-950',
                matrixPeriodCell: 'text-slate-300 bg-slate-900 border-slate-700',
                matrixWppCell: 'text-sky-300 bg-slate-800 border-slate-700',
                matrixOkLabel: 'text-sky-200 bg-sky-950 border-sky-700',
                matrixOkCell: 'text-slate-100 bg-slate-900/90',
                matrixOkTotal: 'bg-sky-900 text-sky-100',
                matrixShLabel: 'text-rose-200 bg-rose-950 border-rose-700',
                matrixShCell: 'text-rose-300 bg-rose-950/50',
                matrixShTotal: 'bg-rose-900 text-rose-100',
                matrixRiwLabel: 'text-amber-200 bg-amber-950 border-amber-700',
                matrixRiwCell: 'text-amber-300 bg-amber-950/40',
                matrixRiwTotal: 'bg-amber-900 text-amber-100',
                matrixFooterSched: 'text-emerald-300 bg-emerald-950/70',
                matrixFooterDelay: 'text-rose-300 bg-rose-950/70',
                matrixFooterPct: 'text-sky-300 bg-sky-950/70',
                matrixFooterPctVal: 'bg-sky-900 text-sky-100',
                matrixEmptyCell: 'bg-slate-950',
                recapWrap: 'bg-slate-950 border-slate-800',
                recapTh: 'bg-slate-800 text-sky-300 border-slate-700',
                recapRow: 'border-slate-800 hover:bg-slate-800/60',
                recapText: 'text-slate-100',
                recapMuted: 'text-slate-400'
            }
        },

        'emerald-nusantara': {
            id: 'emerald-nusantara',
            name: 'Nusantara Zamrud',
            shortName: 'Zamrud',
            subtitle: 'Hijau zamrud gelap & emas sampanye — adem untuk shift panjang',
            badge: 'Batik Dark',
            mode: 'dark',
            useBatikPatterns: true,
            showGunungan: true,
            swatches: ['#071612', '#112a21', '#e6c35c', '#10b981'],
            chart: {
                plotBgTop: 'rgba(14, 38, 30, 0.58)',
                plotBgBottom: 'rgba(7, 22, 18, 0.74)',
                plotWatermark: 'rgba(230, 195, 92, 0.06)',
                plotCorners: 'rgba(244, 216, 124, 0.38)',
                gridColor: 'rgba(230, 195, 92, 0.13)',
                borderColor: 'rgba(230, 195, 92, 0.28)',
                tickColor: '#b7d7c8',
                tooltipBg: 'rgba(7, 22, 18, 0.96)',
                tooltipBorder: '#e6c35c',
                tooltipTitle: '#f4d87c',
                tooltipBody: '#ecf7f1',
                delayZoneBg: 'rgba(153, 27, 27, 0.24)',
                delayZoneHatch: 'rgba(230, 195, 92, 0.13)',
                delayDivider: '#e6c35c',
                delayLabel: '#fda4af',
                donutCenterBg: '#091b15',
                donutRingOuter: 'rgba(244, 216, 124, 0.6)',
                donutRingInner: 'rgba(52, 211, 153, 0.35)',
                donutRays: 'rgba(244, 216, 124, 0.4)',
                donutPctColor: '#f4d87c',
                donutSubColor: '#9cc4b3',
                trendLine: '#34d399',
                trendAreaTop: 'rgba(52, 211, 153, 0.36)',
                trendAreaBottom: 'rgba(52, 211, 153, 0.02)',
                trendRegression: '#f4d87c',
                barTrend: '#f4d87c',
                pointBg: '#071612',
                pointBorder: '#6ee7b7',
                sliceBorder: '#091b15',
                sliceHoverBorder: '#f4d87c',
                datalabelText: '#f4fff9',
                datalabelBg: 'rgba(7, 22, 18, 0.72)',
                series: {
                    sched: { motif: 'kawung', base: '#127a57', stroke: '#f4d87c', accent: '#07241a', border: 'rgba(110,231,183,0.7)' },
                    shOnsched: { motif: 'nitik', base: '#b8831e', stroke: '#fef0b8', accent: '#fff8db', border: 'rgba(244,216,124,0.6)' },
                    delay: { motif: 'parang', base: '#962228', stroke: '#eab85c', accent: '#fae09e', border: 'rgba(244,216,124,0.5)' },
                    shDelay: { motif: 'ceplok', base: '#541218', stroke: '#d9a441', accent: '#f5d47a', border: 'rgba(217,164,65,0.55)' }
                },
                legendCaption: 'Batik Kawung (Zamrud) = On-Sched • Nitik (Emas) = Potensi SH • Parang (Marun) = Delay • Ceplok = Delay SH'
            },
            export: {
                bg: '#071612',
                border: '#dfb74c',
                title: '#f4d87c',
                subtitle: '#9cc4b3',
                thBg: '#15382c',
                thText: '#f4d87c',
                bodyText: '#ecf7f1',
                tableBg: '#0e241d',
                cellBorder: 'rgba(230,195,92,0.34)'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#b7d7c8] hover:text-[#f4d87c] border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#b7d7c8] hover:text-[#dfb4ff] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#b7d7c8] hover:text-[#f9a8d4] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#071913] bg-gradient-to-r from-[#c79a2e] via-[#f2d478] to-[#c79a2e] border border-[#fff2bf]/70 shadow-md whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#3b1c54] text-[#dfb4ff] border border-[#c084fc]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#4e182e] text-[#f9a8d4] border border-[#f472b6]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#f4d87c] bg-[#133127] hover:bg-[#1a4335] border border-[#e6c35c]/45 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#071913] bg-gradient-to-r from-[#c79a2e] via-[#f2d478] to-[#c79a2e] hover:brightness-110 border border-[#fff2bf]/60 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#071913] bg-gradient-to-r from-[#c79a2e] via-[#f2d478] to-[#c79a2e] shadow-md border border-[#fff2bf]/70 flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#c79a2e] via-[#f2d478] to-[#c79a2e] text-[#071913] shadow border border-[#fff2bf]/70 font-extrabold',
                catInactive: 'text-[#b7d7c8] hover:text-[#f4d87c] hover:bg-[#133127] border border-transparent',
                closedCard: 'border-[#34d399]/35 bg-[#0e2d22] hover:border-[#34d399]/75',
                closedTitle: 'text-[#ecf7f1]',
                closedSub: 'text-[#6ee7b7]',
                closedChip: 'bg-[#071612]/80 border-[#e6c35c]/25 text-[#9cc4b3]',
                closedChipVal: 'text-[#ecf7f1]',
                cnd3Card: 'bg-[#281418] border-[#ef4444]/40 text-[#fda4af] hover:border-[#f87171]',
                cnd2Card: 'bg-[#262110] border-[#f59e0b]/40 text-[#fcd34d] hover:border-[#fbbf24]',
                cndTitle: 'text-[#ecf7f1]',
                shArrivedCard: 'bg-[#0b1f19] border-[#e6c35c]/20 opacity-70 hover:opacity-100',
                shOpenCard: 'bg-[#242110] border-[#f4d87c]/40 hover:border-[#f4d87c]',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#0f4c36] border-[#34d399]/40',
                shOpenBadge: 'text-[#fecdd3] bg-[#7f1d1d] border-[#f87171]/50',
                chartHeader: 'bg-[#0d241c] border-[#e6c35c]/28',
                chartTitle: 'text-[#f4d87c]',
                chartSub: 'text-[#7da695]',
                chartTotalBox: 'text-[#9cc4b3] border-[#e6c35c]/40 bg-[#071612]',
                chartTotalVal: 'text-[#f4d87c]',
                chartDivider: 'bg-[#e6c35c]/22',
                chartLegendBox: 'bg-[#091a14] border-[#e6c35c]/30 hover:border-[#f4d87c]/65',
                legendSchedCard: 'text-[#6ee7b7] bg-[#0e2e23] border-[#34d399]/40 hover:border-[#6ee7b7]',
                legendSchedLabel: 'text-[#9cc4b3]',
                legendSchedVal: 'text-[#ecfdf5]',
                legendSchedSh: 'bg-[#3d300d] text-[#fde08d] border-[#e6c35c]/45',
                legendSchedPct: 'bg-[#071612] text-[#f4d87c] border-[#e6c35c]/45',
                legendDelayCard: 'text-[#fda4af] bg-[#281418] border-[#ef4444]/42 hover:border-[#f87171]',
                legendDelayLabel: 'text-[#e5a3a8]',
                legendDelayVal: 'text-[#ffe4e6]',
                legendDelaySh: 'bg-[#4c1518] text-[#fde08d] border-[#f87171]/45',
                legendDelayPct: 'bg-[#071612] text-[#fda4af] border-[#ef4444]/45',
                legendMeta: 'text-[#7da695]',
                matrixPctCell: 'text-[#f4d87c] bg-[#0a1c16] border-[#e6c35c]/35',
                matrixDelayRemark: 'text-[#fecdd3] bg-[#4a1618]',
                matrixSchedRemark: 'text-[#d1fae5] bg-[#10402f]',
                matrixPeriodCell: 'text-[#b7d7c8] bg-[#0d231b] border-[#e6c35c]/28',
                matrixWppCell: 'text-[#f4d87c] bg-[#123026] border-[#e6c35c]/28',
                matrixOkLabel: 'text-[#d1fae5] bg-[#123d2e] border-[#34d399]/40',
                matrixOkCell: 'text-[#ecf7f1] bg-[#0e2920]',
                matrixOkTotal: 'bg-[#16523d] text-[#ecfdf5]',
                matrixShLabel: 'text-[#fecdd3] bg-[#54171a] border-[#ef4444]/45',
                matrixShCell: 'text-[#fda4af] bg-[#331315]',
                matrixShTotal: 'bg-[#691c20] text-[#ffe4e6]',
                matrixRiwLabel: 'text-[#fde68a] bg-[#45340f] border-[#f59e0b]/45',
                matrixRiwCell: 'text-[#fcd34d] bg-[#2a210c]',
                matrixRiwTotal: 'bg-[#5c4514] text-[#fef3c7]',
                matrixFooterSched: 'text-[#6ee7b7] bg-[#0f3024]',
                matrixFooterDelay: 'text-[#fda4af] bg-[#361316]',
                matrixFooterPct: 'text-[#f4d87c] bg-[#15382c]',
                matrixFooterPctVal: 'bg-[#205442] text-[#fff3c4]',
                matrixEmptyCell: 'bg-[#0a1c16]',
                recapWrap: 'bg-[#091a14] border-[#e6c35c]/25',
                recapTh: 'bg-[#143429] text-[#f4d87c] border-[#e6c35c]/30',
                recapRow: 'border-[#e6c35c]/18 hover:bg-[#133127]',
                recapText: 'text-[#ecf7f1]',
                recapMuted: 'text-[#9cc4b3]'
            }
        },

        'macos-glass': {
            id: 'macos-glass',
            name: 'macOS Liquid Glass',
            shortName: 'macOS Glass',
            subtitle: 'Minimalis modern, kaca transparan buram ala macOS terbaru',
            badge: 'Glass',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#eef3fb', '#ffffff', '#007aff', '#af52de'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.55)',
                plotBgBottom: 'rgba(238, 243, 251, 0.35)',
                plotWatermark: null,
                plotCorners: null,
                gridColor: 'rgba(148, 163, 184, 0.22)',
                borderColor: 'rgba(148, 163, 184, 0.35)',
                tickColor: '#475569',
                tooltipBg: 'rgba(15, 23, 42, 0.88)',
                tooltipBorder: 'rgba(255, 255, 255, 0.35)',
                tooltipTitle: '#ffffff',
                tooltipBody: '#e2e8f0',
                delayZoneBg: 'rgba(255, 59, 48, 0.08)',
                delayZoneHatch: 'rgba(255, 59, 48, 0.10)',
                delayDivider: '#ff3b30',
                delayLabel: '#dc2626',
                donutCenterBg: 'rgba(255, 255, 255, 0.85)',
                donutRingOuter: 'rgba(0, 122, 255, 0.28)',
                donutRingInner: 'rgba(148, 163, 184, 0.20)',
                donutRays: null,
                donutPctColor: '#0f172a',
                donutSubColor: '#64748b',
                trendLine: '#007aff',
                trendAreaTop: 'rgba(0, 122, 255, 0.24)',
                trendAreaBottom: 'rgba(0, 122, 255, 0.01)',
                trendRegression: '#af52de',
                barTrend: '#1e293b',
                pointBg: '#ffffff',
                pointBorder: '#007aff',
                sliceBorder: 'rgba(255, 255, 255, 0.92)',
                sliceHoverBorder: '#007aff',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(15, 23, 42, 0.68)',
                series: {
                    sched: { fill: '#007aff', border: '#0062cc' },
                    shOnsched: { fill: '#ff9500', border: '#e08600' },
                    delay: { fill: '#ff3b30', border: '#d92d20' },
                    shDelay: { fill: '#b42318', border: '#912018' }
                },
                legendCaption: 'Biru = On-Sched • Oranye = Potensi SH • Merah = Delay • Marun = Delay SH'
            },
            export: {
                bg: '#eef3fb',
                border: '#cbd5e1',
                title: '#0f172a',
                subtitle: '#475569',
                thBg: '#e8effa',
                thText: '#334155',
                bodyText: '#0f172a',
                tableBg: '#ffffff',
                cellBorder: '#cbd5e1'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-full text-xs font-semibold transition text-slate-600 hover:text-[#007aff] hover:bg-white/80 border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-full text-xs font-semibold transition text-slate-600 hover:text-purple-700 hover:bg-white/80 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-full text-xs font-semibold transition text-slate-600 hover:text-pink-700 hover:bg-white/80 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-full text-xs font-bold transition bg-[#007aff] text-white shadow-sm border border-white/50 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-full text-xs font-bold transition bg-[#af52de] text-white shadow-sm border border-white/50 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-full text-xs font-bold transition bg-[#ff2d55] text-white shadow-sm border border-white/50 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-full text-xs font-bold transition text-slate-700 bg-white/75 hover:bg-white border border-white/90 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-full text-xs font-bold transition text-white bg-[#007aff] hover:bg-[#0066d6] border border-white/40 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-full text-xs font-extrabold transition text-white bg-[#005bb5] shadow-md border border-white/50 flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-[#007aff] text-white shadow-sm border border-white/45 font-bold rounded-full',
                catInactive: 'text-slate-600 hover:text-[#007aff] hover:bg-white/80 border border-transparent rounded-full',
                closedCard: 'border-emerald-200/80 bg-white/65 hover:border-emerald-400 hover:bg-white/90',
                closedTitle: 'text-slate-900',
                closedSub: 'text-emerald-700',
                closedChip: 'bg-white/80 border-slate-200/80 text-slate-600',
                closedChipVal: 'text-slate-900',
                cnd3Card: 'bg-red-50/75 border-red-200/80 text-red-700 hover:border-red-400',
                cnd2Card: 'bg-amber-50/75 border-amber-200/80 text-amber-700 hover:border-amber-400',
                cndTitle: 'text-slate-900',
                shArrivedCard: 'bg-white/50 border-slate-200/70 opacity-75 hover:opacity-100',
                shOpenCard: 'bg-amber-50/75 border-amber-300/80 hover:border-amber-500',
                shArrivedBadge: 'text-emerald-700 bg-emerald-100/80 border-emerald-300',
                shOpenBadge: 'text-red-700 bg-red-100/80 border-red-300',
                chartHeader: 'bg-white/50 border-white/80',
                chartTitle: 'text-slate-900',
                chartSub: 'text-slate-500',
                chartTotalBox: 'text-slate-600 border-white/90 bg-white/70',
                chartTotalVal: 'text-[#007aff]',
                chartDivider: 'bg-slate-300/50',
                chartLegendBox: 'bg-white/50 border-white/80 hover:border-[#007aff]/40',
                legendSchedCard: 'text-[#007aff] bg-blue-50/70 border-blue-200/80 hover:border-[#007aff]',
                legendSchedLabel: 'text-[#007aff]',
                legendSchedVal: 'text-slate-950',
                legendSchedSh: 'bg-amber-100/85 text-amber-800 border-amber-300',
                legendSchedPct: 'bg-white/90 text-[#007aff] border-blue-200',
                legendDelayCard: 'text-red-700 bg-red-50/70 border-red-200/80 hover:border-red-400',
                legendDelayLabel: 'text-red-600',
                legendDelayVal: 'text-red-950',
                legendDelaySh: 'bg-red-100/85 text-red-800 border-red-300',
                legendDelayPct: 'bg-white/90 text-red-700 border-red-200',
                legendMeta: 'text-slate-500',
                matrixPctCell: 'text-[#0051a8] bg-white/75 border-slate-300/70',
                matrixDelayRemark: 'text-red-900 bg-red-100/80',
                matrixSchedRemark: 'text-blue-900 bg-blue-100/80',
                matrixPeriodCell: 'text-slate-600 bg-white/70 border-slate-200/80',
                matrixWppCell: 'text-slate-900 bg-slate-100/80 border-slate-200/80',
                matrixOkLabel: 'text-blue-900 bg-blue-50/80 border-blue-200',
                matrixOkCell: 'text-slate-800 bg-white/80',
                matrixOkTotal: 'bg-blue-100/85 text-blue-950',
                matrixShLabel: 'text-red-900 bg-red-50/80 border-red-200',
                matrixShCell: 'text-red-700 bg-red-50/40',
                matrixShTotal: 'bg-red-200/80 text-red-950',
                matrixRiwLabel: 'text-amber-900 bg-amber-50/80 border-amber-200',
                matrixRiwCell: 'text-amber-800 bg-amber-50/40',
                matrixRiwTotal: 'bg-amber-200/80 text-amber-950',
                matrixFooterSched: 'text-emerald-800 bg-emerald-50/80',
                matrixFooterDelay: 'text-red-800 bg-red-50/80',
                matrixFooterPct: 'text-[#0051a8] bg-blue-50/85',
                matrixFooterPctVal: 'bg-blue-100/90 text-[#004085]',
                matrixEmptyCell: 'bg-white/50',
                recapWrap: 'bg-white/70 border-white/85',
                recapTh: 'bg-slate-100/80 text-slate-700 border-slate-200/80',
                recapRow: 'border-slate-200/70 hover:bg-white/85',
                recapText: 'text-slate-900',
                recapMuted: 'text-slate-500'
            }
        },

        'windows-98': {
            id: 'windows-98',
            name: 'Windows 98 Classic',
            shortName: 'Win98',
            subtitle: 'Retro autentik 1998 — desktop teal, tombol 3D bevel, titlebar biru',
            badge: 'Retro',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#008080', '#c0c0c0', '#000080', '#1084d0'],
            chart: {
                plotBgTop: '#ffffff',
                plotBgBottom: '#ffffff',
                plotWatermark: null,
                plotCorners: null,
                gridColor: '#c0c0c0',
                borderColor: '#808080',
                tickColor: '#000000',
                tooltipBg: '#ffffe1',
                tooltipBorder: '#000000',
                tooltipTitle: '#000080',
                tooltipBody: '#000000',
                delayZoneBg: 'rgba(128, 0, 0, 0.10)',
                delayZoneHatch: 'rgba(128, 0, 0, 0.14)',
                delayDivider: '#800000',
                delayLabel: '#800000',
                donutCenterBg: '#ffffff',
                donutRingOuter: '#808080',
                donutRingInner: '#c0c0c0',
                donutRays: null,
                donutPctColor: '#000080',
                donutSubColor: '#404040',
                trendLine: '#000080',
                trendAreaTop: 'rgba(0, 0, 128, 0.22)',
                trendAreaBottom: 'rgba(0, 0, 128, 0.02)',
                trendRegression: '#800000',
                barTrend: '#000000',
                pointBg: '#ffffff',
                pointBorder: '#000080',
                sliceBorder: '#000000',
                sliceHoverBorder: '#000080',
                datalabelText: '#ffffff',
                datalabelBg: '#000080',
                series: {
                    sched: { fill: '#000080', border: '#000000' },
                    shOnsched: { fill: '#808000', border: '#000000' },
                    delay: { fill: '#c00000', border: '#000000' },
                    shDelay: { fill: '#800000', border: '#000000' }
                },
                legendCaption: 'Navy = On-Sched • Olive = Potensi SH • Merah = Delay • Marun = Delay SH'
            },
            export: {
                bg: '#c0c0c0',
                border: '#000000',
                title: '#000080',
                subtitle: '#000000',
                thBg: '#c0c0c0',
                thText: '#000000',
                bodyText: '#000000',
                tableBg: '#ffffff',
                cellBorder: '#808080'
            },
            ui: {
                navInactive: 'px-3 py-1.5 text-xs font-bold transition text-black bg-[#c0c0c0] hover:bg-[#d4d0c8] border border-black shadow-[inset_1.5px_1.5px_0_#fff,inset_-1.5px_-1.5px_0_#808080] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 text-xs font-bold transition text-black bg-[#c0c0c0] hover:bg-[#d4d0c8] border border-black shadow-[inset_1.5px_1.5px_0_#fff,inset_-1.5px_-1.5px_0_#808080] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 text-xs font-bold transition text-black bg-[#c0c0c0] hover:bg-[#d4d0c8] border border-black shadow-[inset_1.5px_1.5px_0_#fff,inset_-1.5px_-1.5px_0_#808080] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 text-xs font-bold transition bg-[#000080] text-white border border-black shadow-[inset_1.5px_1.5px_0_#808080,inset_-1.5px_-1.5px_0_#fff] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 text-xs font-bold transition bg-[#800080] text-white border border-black shadow-[inset_1.5px_1.5px_0_#808080,inset_-1.5px_-1.5px_0_#fff] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 text-xs font-bold transition bg-[#800000] text-white border border-black shadow-[inset_1.5px_1.5px_0_#808080,inset_-1.5px_-1.5px_0_#fff] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 text-xs font-bold transition text-black bg-[#c0c0c0] hover:bg-[#d4d0c8] border border-black shadow-[inset_1.5px_1.5px_0_#fff,inset_-1.5px_-1.5px_0_#808080] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 text-xs font-bold transition text-black bg-[#c0c0c0] hover:bg-[#d4d0c8] border border-black shadow-[inset_1.5px_1.5px_0_#fff,inset_-1.5px_-1.5px_0_#808080] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 text-xs font-bold transition text-white bg-[#000080] border border-black shadow-[inset_1.5px_1.5px_0_#808080,inset_-1.5px_-1.5px_0_#fff] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-[#000080] text-white border border-black font-bold',
                catInactive: 'text-black bg-[#c0c0c0] hover:bg-[#d4d0c8] border border-[#808080]',
                closedCard: 'border-[#808080] bg-white hover:bg-[#f0fff0]',
                closedTitle: 'text-black',
                closedSub: 'text-[#006600]',
                closedChip: 'bg-[#dfdfdf] border-[#808080] text-black',
                closedChipVal: 'text-black',
                cnd3Card: 'bg-[#fff0f0] border-[#800000] text-[#800000]',
                cnd2Card: 'bg-[#ffffe1] border-[#808000] text-[#804000]',
                cndTitle: 'text-black',
                shArrivedCard: 'bg-[#dfdfdf] border-[#808080] opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#ffffe1] border-[#808000]',
                shArrivedBadge: 'text-white bg-[#008000] border-black',
                shOpenBadge: 'text-white bg-[#800000] border-black',
                chartHeader: 'bg-gradient-to-r from-[#000080] to-[#1084d0] border-black',
                chartTitle: 'text-white',
                chartSub: 'text-[#e2e8f0]',
                chartTotalBox: 'text-black border-black bg-[#c0c0c0]',
                chartTotalVal: 'text-[#000080]',
                chartDivider: 'bg-[#808080]',
                chartLegendBox: 'bg-white border-[#808080]',
                legendSchedCard: 'text-[#000080] bg-[#e8eef7] border-[#000080]',
                legendSchedLabel: 'text-[#000080]',
                legendSchedVal: 'text-black',
                legendSchedSh: 'bg-[#ffffe1] text-[#804000] border-[#808000]',
                legendSchedPct: 'bg-white text-[#000080] border-[#808080]',
                legendDelayCard: 'text-[#800000] bg-[#fff0f0] border-[#800000]',
                legendDelayLabel: 'text-[#800000]',
                legendDelayVal: 'text-black',
                legendDelaySh: 'bg-[#ffdada] text-[#800000] border-[#800000]',
                legendDelayPct: 'bg-white text-[#800000] border-[#808080]',
                legendMeta: 'text-black',
                matrixPctCell: 'text-[#000080] bg-[#dfdfdf] border-[#808080]',
                matrixDelayRemark: 'text-white bg-[#800000]',
                matrixSchedRemark: 'text-white bg-[#000080]',
                matrixPeriodCell: 'text-black bg-[#dfdfdf] border-[#808080]',
                matrixWppCell: 'text-[#000080] bg-[#c0c0c0] border-[#808080]',
                matrixOkLabel: 'text-[#000080] bg-[#d9e6f6] border-[#808080]',
                matrixOkCell: 'text-black bg-white',
                matrixOkTotal: 'bg-[#c0d6f0] text-black',
                matrixShLabel: 'text-[#800000] bg-[#f6d9d9] border-[#808080]',
                matrixShCell: 'text-[#800000] bg-[#fff5f5]',
                matrixShTotal: 'bg-[#f0bcbc] text-black',
                matrixRiwLabel: 'text-[#804000] bg-[#ffffe1] border-[#808080]',
                matrixRiwCell: 'text-[#804000] bg-[#fffff2]',
                matrixRiwTotal: 'bg-[#f0e6a8] text-black',
                matrixFooterSched: 'text-[#006600] bg-[#e2f5e2]',
                matrixFooterDelay: 'text-[#800000] bg-[#fbe4e4]',
                matrixFooterPct: 'text-[#000080] bg-[#d9e6f6]',
                matrixFooterPctVal: 'bg-[#000080] text-white',
                matrixEmptyCell: 'bg-[#efefef]',
                recapWrap: 'bg-white border-[#808080]',
                recapTh: 'bg-[#c0c0c0] text-black border-[#808080]',
                recapRow: 'border-[#c0c0c0] hover:bg-[#e8eef7]',
                recapText: 'text-black',
                recapMuted: 'text-[#404040]'
            }
        },

        'imperial-japan': {
            id: 'imperial-japan',
            name: 'Imperial Kyoto',
            shortName: 'Kyoto',
            subtitle: 'Royal Jepang — merah marun lacquer, emas & krim washi beraksen Kumo/Uzumaki',
            badge: 'Royal JP',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#6b101d', '#d4a644', '#faf3e4', '#8a1c26'],
            chart: {
                plotBgTop: 'rgba(255, 252, 244, 0.92)',
                plotBgBottom: 'rgba(247, 236, 214, 0.78)',
                plotWatermark: 'rgba(197, 147, 46, 0.14)',
                plotWatermarkStyle: 'uzumaki',
                plotCorners: 'rgba(197, 147, 46, 0.65)',
                gridColor: 'rgba(138, 28, 38, 0.10)',
                borderColor: 'rgba(197, 147, 46, 0.52)',
                tickColor: '#5c232b',
                tooltipBg: 'rgba(67, 7, 16, 0.96)',
                tooltipBorder: '#d4a644',
                tooltipTitle: '#fae19c',
                tooltipBody: '#fff8e7',
                delayZoneBg: 'rgba(138, 28, 38, 0.11)',
                delayZoneHatch: 'rgba(197, 147, 46, 0.18)',
                delayDivider: '#8a1c26',
                delayLabel: '#7a1220',
                donutCenterBg: '#fffdf7',
                donutRingOuter: 'rgba(197, 147, 46, 0.78)',
                donutRingInner: 'rgba(138, 28, 38, 0.35)',
                donutRays: 'rgba(197, 147, 46, 0.45)',
                donutPctColor: '#6b101d',
                donutSubColor: '#8a5a4e',
                trendLine: '#8a1c26',
                trendAreaTop: 'rgba(197, 147, 46, 0.30)',
                trendAreaBottom: 'rgba(250, 243, 228, 0.02)',
                trendRegression: '#c5932e',
                barTrend: '#540914',
                pointBg: '#fffdf7',
                pointBorder: '#8a1c26',
                sliceBorder: '#fffdf7',
                sliceHoverBorder: '#d4a644',
                datalabelText: '#fff8e7',
                datalabelBg: 'rgba(99, 12, 24, 0.88)',
                series: {
                    sched: { fill: '#c5932e', border: '#9c7019' },
                    shOnsched: { fill: '#d97706', border: '#a85704' },
                    delay: { fill: '#8a1c26', border: '#5c0b17' },
                    shDelay: { fill: '#4e0812', border: '#2e040a' }
                },
                legendCaption: 'Emas = On-Sched • Amber = Potensi SH • Marun = Delay • Lacquer Gelap = Delay SH'
            },
            export: {
                bg: '#faf3e4',
                border: '#c5932e',
                title: '#6b101d',
                subtitle: '#7e5247',
                thBg: '#6b101d',
                thText: '#fae19c',
                bodyText: '#2d0c11',
                tableBg: '#fffdf7',
                cellBorder: '#e2cca3'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f5e3be] hover:text-[#fffdf7] hover:bg-[#8a1c26]/45 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f8d7de] hover:text-[#fffdf7] hover:bg-[#8a1c26]/45 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fae19c] hover:text-[#fffdf7] hover:bg-[#8a1c26]/45 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#e0b85c] to-[#b98521] text-[#3a050c] shadow-md border border-[#fff0bd]/70 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#9c1d37] to-[#680f23] text-[#fff8e7] shadow-md border border-[#e0b85c]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#b4232c] to-[#74101a] text-[#fae19c] shadow-md border border-[#f5d882]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fae19c] bg-[#440710]/85 hover:bg-[#6b101d] border border-[#d4a644]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#3a050c] bg-gradient-to-r from-[#e5be63] to-[#c9962f] hover:from-[#f2d07b] hover:to-[#d9a63c] border border-[#fff0bd]/70 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fff8e7] bg-[#8a1c26] border border-[#f5d882] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#8a1c26] to-[#630c18] text-[#fff8e7] border border-[#d4a644] shadow-sm font-bold',
                catInactive: 'text-[#6b101d] hover:text-[#3d0b12] hover:bg-[#fffdf7] border border-transparent',
                closedCard: 'border-[#246346]/25 bg-[#f7faf7] hover:bg-[#ecf5ee]',
                closedTitle: 'text-[#1b4733]',
                closedSub: 'text-[#2d6a4f]',
                closedChip: 'bg-[#fffdf7] border-[#c5932e]/35 text-[#5c232b]',
                closedChipVal: 'text-[#2d0c11]',
                cnd3Card: 'bg-[#fdf1f0] border-[#8a1c26]/35 text-[#7a1220]',
                cnd2Card: 'bg-[#fcf5e4] border-[#c5932e]/45 text-[#8c5a0d]',
                cndTitle: 'text-[#3d0b12]',
                shArrivedCard: 'bg-[#f6efe1] border-[#c5932e]/35 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#fcf3df] border-[#c5932e]/60',
                shArrivedBadge: 'text-[#1e573b] bg-[#e6f3ec] border-[#246346]/35',
                shOpenBadge: 'text-[#fff8e7] bg-[#8a1c26] border-[#d4a644]',
                chartHeader: 'bg-gradient-to-r from-[#630c18] via-[#7c1423] to-[#520813] border-[#d4a644]/60',
                chartTitle: 'text-[#fae19c]',
                chartSub: 'text-[#f0d8a8]',
                chartTotalBox: 'text-[#fae19c] border-[#d4a644]/55 bg-[#3d060e]/70',
                chartTotalVal: 'text-[#fffaf0]',
                chartDivider: 'bg-[#c5932e]/30',
                chartLegendBox: 'bg-[#faf3e4]/85 border-[#c5932e]/42',
                legendSchedCard: 'text-[#75500d] bg-[#fbf3df] border-[#c5932e]/55',
                legendSchedLabel: 'text-[#8c6314]',
                legendSchedVal: 'text-[#3d0b12]',
                legendSchedSh: 'bg-[#f7e5be] text-[#854d0e] border-[#c5932e]/50',
                legendSchedPct: 'bg-[#fffdf7] text-[#7a520e] border-[#c5932e]/50',
                legendDelayCard: 'text-[#7a1220] bg-[#fbeae8] border-[#8a1c26]/38',
                legendDelayLabel: 'text-[#8a1c26]',
                legendDelayVal: 'text-[#4a0811]',
                legendDelaySh: 'bg-[#f5d4d2] text-[#6b101d] border-[#8a1c26]/40',
                legendDelayPct: 'bg-[#fffdf7] text-[#7a1220] border-[#8a1c26]/40',
                legendMeta: 'text-[#5c232b]',
                matrixPctCell: 'text-[#6b101d] bg-[#f7ebd3] border-[#c5932e]/45',
                matrixDelayRemark: 'text-[#fff8e7] bg-[#8a1c26]',
                matrixSchedRemark: 'text-[#3a050c] bg-[#e0b85c]',
                matrixPeriodCell: 'text-[#3d0b12] bg-[#f5e7ca] border-[#c5932e]/45',
                matrixWppCell: 'text-[#6b101d] bg-[#faefd9] border-[#c5932e]/45',
                matrixOkLabel: 'text-[#7a520e] bg-[#fbf1d9] border-[#c5932e]/45',
                matrixOkCell: 'text-[#2d0c11] bg-[#fffdf7]',
                matrixOkTotal: 'bg-[#f3e1b8] text-[#4a0811]',
                matrixShLabel: 'text-[#8a1c26] bg-[#f9e5e3] border-[#8a1c26]/30',
                matrixShCell: 'text-[#7a1220] bg-[#fff8f7]',
                matrixShTotal: 'bg-[#f3d1cf] text-[#5c0b17]',
                matrixRiwLabel: 'text-[#92400e] bg-[#fcf0d6] border-[#c5932e]/45',
                matrixRiwCell: 'text-[#7c370b] bg-[#fffbf2]',
                matrixRiwTotal: 'bg-[#f4dfb1] text-[#542407]',
                matrixFooterSched: 'text-[#1e573b] bg-[#ebf4ee]',
                matrixFooterDelay: 'text-[#7a1220] bg-[#f9e6e4]',
                matrixFooterPct: 'text-[#6b101d] bg-[#f7ebd3]',
                matrixFooterPctVal: 'bg-[#6b101d] text-[#fae19c]',
                matrixEmptyCell: 'bg-[#f6ecda]',
                recapWrap: 'bg-[#fffdf7] border-[#c5932e]/45',
                recapTh: 'bg-[#6b101d] text-[#fae19c] border-[#d4a644]/40',
                recapRow: 'border-[#c5932e]/25 hover:bg-[#f9efd9]',
                recapText: 'text-[#2d0c11]',
                recapMuted: 'text-[#7e5247]'
            }
        },

        'sun-moon': {
            id: 'sun-moon',
            name: 'Sun & Moon',
            shortName: 'Celestial',
            subtitle: 'Kontras surya emas & bulan indigo — langit fajar yang elegan dan jernih',
            badge: 'Celestial',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#151e42', '#f5b942', '#f7f5ee', '#4f46e5'],
            chart: {
                plotBgTop: 'rgba(255, 253, 247, 0.94)',
                plotBgBottom: 'rgba(235, 240, 252, 0.80)',
                plotWatermark: 'rgba(217, 140, 28, 0.16)',
                plotWatermarkStyle: 'celestial',
                plotCorners: 'rgba(79, 70, 229, 0.45)',
                gridColor: 'rgba(30, 41, 89, 0.09)',
                borderColor: 'rgba(217, 140, 28, 0.48)',
                tickColor: '#25305c',
                tooltipBg: 'rgba(18, 26, 58, 0.96)',
                tooltipBorder: '#f5b942',
                tooltipTitle: '#fde68a',
                tooltipBody: '#f8fafc',
                delayZoneBg: 'rgba(79, 70, 229, 0.09)',
                delayZoneHatch: 'rgba(217, 140, 28, 0.15)',
                delayDivider: '#4f46e5',
                delayLabel: '#312e81',
                donutCenterBg: '#fffdf8',
                donutRingOuter: 'rgba(245, 185, 66, 0.85)',
                donutRingInner: 'rgba(79, 70, 229, 0.35)',
                donutRays: 'rgba(245, 185, 66, 0.50)',
                donutPctColor: '#151e42',
                donutSubColor: '#54618a',
                trendLine: '#d98c1c',
                trendAreaTop: 'rgba(245, 185, 66, 0.32)',
                trendAreaBottom: 'rgba(79, 70, 229, 0.04)',
                trendRegression: '#4f46e5',
                barTrend: '#1e2b5c',
                pointBg: '#fffdf8',
                pointBorder: '#d98c1c',
                sliceBorder: '#fffdf8',
                sliceHoverBorder: '#f5b942',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(21, 30, 66, 0.86)',
                series: {
                    sched: { fill: '#e09a24', border: '#b37412' },
                    shOnsched: { fill: '#f59e0b', border: '#c27405' },
                    delay: { fill: '#4338ca', border: '#312e81' },
                    shDelay: { fill: '#1e1b4b', border: '#0f172a' }
                },
                legendCaption: 'Surya Emas = On-Sched • Amber = Potensi SH • Indigo Bulan = Delay • Malam = Delay SH'
            },
            export: {
                bg: '#f7f5ee',
                border: '#d99a26',
                title: '#151e42',
                subtitle: '#4d5b86',
                thBg: '#172148',
                thText: '#fde68a',
                bodyText: '#171e3b',
                tableBg: '#ffffff',
                cellBorder: '#d9dff0'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#dce3fb] hover:text-white hover:bg-[#31407a]/60 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e0d4ff] hover:text-white hover:bg-[#31407a]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#31407a]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#fcd067] to-[#d9921e] text-[#141c3d] shadow-md border border-[#fff2bd]/80 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#6366f1] to-[#4338ca] text-white shadow-md border border-[#c7d2fe]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#f59e0b] to-[#b45309] text-white shadow-md border border-[#fde68a]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fde68a] bg-[#0e1532]/90 hover:bg-[#1e2b5c] border border-[#f5b942]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#141c3d] bg-gradient-to-r from-[#fcd067] to-[#e5a229] hover:from-[#fde08d] hover:to-[#f5b942] border border-[#fff3c4]/75 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-[#4338ca] border border-[#fcd067] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#18234d] to-[#2c3a7a] text-[#fde68a] border border-[#f5b942] shadow-sm font-bold',
                catInactive: 'text-[#283566] hover:text-[#141c3d] hover:bg-white border border-transparent',
                closedCard: 'border-[#0f766e]/25 bg-[#f2fbf9] hover:bg-[#e6f7f3]',
                closedTitle: 'text-[#115e59]',
                closedSub: 'text-[#0f766e]',
                closedChip: 'bg-white border-[#d99a26]/35 text-[#25305c]',
                closedChipVal: 'text-[#141c3d]',
                cnd3Card: 'bg-[#eef0ff] border-[#4338ca]/35 text-[#312e81]',
                cnd2Card: 'bg-[#fef7e6] border-[#d99a26]/45 text-[#92580c]',
                cndTitle: 'text-[#151e42]',
                shArrivedCard: 'bg-[#f4f6fc] border-[#4f46e5]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#fef6e4] border-[#d99a26]/55',
                shArrivedBadge: 'text-[#115e59] bg-[#e6f7f3] border-[#0f766e]/30',
                shOpenBadge: 'text-[#141c3d] bg-[#fcd067] border-[#d9921e]',
                chartHeader: 'bg-gradient-to-r from-[#121a3a] via-[#1f2d61] to-[#26356e] border-[#f5b942]/60',
                chartTitle: 'text-[#fde68a]',
                chartSub: 'text-[#cbd5f5]',
                chartTotalBox: 'text-[#fde68a] border-[#f5b942]/50 bg-[#0c1229]/75',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#d99a26]/30',
                chartLegendBox: 'bg-[#f8f6f0]/90 border-[#d99a26]/40',
                legendSchedCard: 'text-[#8c590c] bg-[#fef7e6] border-[#e09a24]/50',
                legendSchedLabel: 'text-[#a1660e]',
                legendSchedVal: 'text-[#151e42]',
                legendSchedSh: 'bg-[#fde9bd] text-[#854d0e] border-[#e09a24]/45',
                legendSchedPct: 'bg-white text-[#8c590c] border-[#e09a24]/45',
                legendDelayCard: 'text-[#312e81] bg-[#eef0ff] border-[#4f46e5]/35',
                legendDelayLabel: 'text-[#4338ca]',
                legendDelayVal: 'text-[#1e1b4b]',
                legendDelaySh: 'bg-[#dde2ff] text-[#312e81] border-[#4f46e5]/38',
                legendDelayPct: 'bg-white text-[#312e81] border-[#4f46e5]/38',
                legendMeta: 'text-[#475580]',
                matrixPctCell: 'text-[#172148] bg-[#fef4dc] border-[#d99a26]/45',
                matrixDelayRemark: 'text-white bg-[#4338ca]',
                matrixSchedRemark: 'text-[#141c3d] bg-[#fcd067]',
                matrixPeriodCell: 'text-[#151e42] bg-[#eef2fb] border-[#4f46e5]/25',
                matrixWppCell: 'text-[#312e81] bg-[#f5f7fd] border-[#4f46e5]/25',
                matrixOkLabel: 'text-[#8c590c] bg-[#fef6e4] border-[#e09a24]/40',
                matrixOkCell: 'text-[#151e42] bg-white',
                matrixOkTotal: 'bg-[#fae8bc] text-[#452804]',
                matrixShLabel: 'text-[#3730a3] bg-[#eef0ff] border-[#4f46e5]/30',
                matrixShCell: 'text-[#312e81] bg-[#f8f9ff]',
                matrixShTotal: 'bg-[#dce1ff] text-[#1e1b4b]',
                matrixRiwLabel: 'text-[#9a5409] bg-[#fff4db] border-[#d99a26]/40',
                matrixRiwCell: 'text-[#7c4308] bg-[#fffcf4]',
                matrixRiwTotal: 'bg-[#fae1a8] text-[#4c2804]',
                matrixFooterSched: 'text-[#115e59] bg-[#eaf8f5]',
                matrixFooterDelay: 'text-[#312e81] bg-[#eef0ff]',
                matrixFooterPct: 'text-[#172148] bg-[#fef4dc]',
                matrixFooterPctVal: 'bg-[#172148] text-[#fde68a]',
                matrixEmptyCell: 'bg-[#f4f5fa]',
                recapWrap: 'bg-white border-[#d99a26]/40',
                recapTh: 'bg-[#172148] text-[#fde68a] border-[#f5b942]/40',
                recapRow: 'border-[#d9dff0] hover:bg-[#f5f7fd]',
                recapText: 'text-[#151e42]',
                recapMuted: 'text-[#55638c]'
            }
        },

        'doodle-paint': {
            id: 'doodle-paint',
            name: 'Doodle Scribble Paint',
            shortName: 'Doodle',
            subtitle: 'Kertas sketsa cerah, garis tinta komik & cipratan warna cat ekspresif',
            badge: 'Creative',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#2563eb', '#f43f5e', '#f59e0b', '#fffdf5'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.96)',
                plotBgBottom: 'rgba(255, 252, 238, 0.88)',
                plotWatermark: 'rgba(37, 99, 235, 0.14)',
                plotWatermarkStyle: 'doodle',
                plotCorners: 'rgba(30, 41, 59, 0.72)',
                gridColor: 'rgba(30, 41, 59, 0.11)',
                borderColor: '#1e293b',
                tickColor: '#1e293b',
                tooltipBg: 'rgba(15, 23, 42, 0.96)',
                tooltipBorder: '#fbbf24',
                tooltipTitle: '#fde047',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(244, 63, 94, 0.10)',
                delayZoneHatch: 'rgba(244, 63, 94, 0.22)',
                delayDivider: '#f43f5e',
                delayLabel: '#be123c',
                donutCenterBg: '#ffffff',
                donutRingOuter: '#1e293b',
                donutRingInner: 'rgba(37, 99, 235, 0.45)',
                donutRays: 'rgba(245, 158, 11, 0.55)',
                donutPctColor: '#1e293b',
                donutSubColor: '#475569',
                trendLine: '#2563eb',
                trendAreaTop: 'rgba(37, 99, 235, 0.26)',
                trendAreaBottom: 'rgba(251, 191, 36, 0.05)',
                trendRegression: '#f43f5e',
                barTrend: '#1e293b',
                pointBg: '#fde047',
                pointBorder: '#1e293b',
                sliceBorder: '#1e293b',
                sliceHoverBorder: '#f59e0b',
                datalabelText: '#ffffff',
                datalabelBg: '#1e293b',
                series: {
                    sched: { fill: '#10b981', border: '#1e293b' },
                    shOnsched: { fill: '#f59e0b', border: '#1e293b' },
                    delay: { fill: '#f43f5e', border: '#1e293b' },
                    shDelay: { fill: '#8b5cf6', border: '#1e293b' }
                },
                legendCaption: 'Cat Mint = On-Sched • Kuning = Potensi SH • Koral = Delay • Ungu = Delay SH'
            },
            export: {
                bg: '#fffdf5',
                border: '#1e293b',
                title: '#1e293b',
                subtitle: '#475569',
                thBg: '#2563eb',
                thText: '#ffffff',
                bodyText: '#141926',
                tableBg: '#ffffff',
                cellBorder: '#cbd5e1'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-lg text-xs font-bold transition text-[#1e293b] hover:bg-[#fef08a] border-2 border-transparent hover:border-[#1e293b] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-lg text-xs font-bold transition text-[#7c3aed] hover:bg-[#ede9fe] border-2 border-transparent hover:border-[#1e293b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-lg text-xs font-bold transition text-[#e11d48] hover:bg-[#ffe4e6] border-2 border-transparent hover:border-[#1e293b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-lg text-xs font-black transition bg-[#2563eb] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-lg text-xs font-black transition bg-[#8b5cf6] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-lg text-xs font-black transition bg-[#f43f5e] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-lg text-xs font-black transition text-[#1e293b] bg-[#fef08a] hover:bg-[#fde047] border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-lg text-xs font-black transition text-white bg-[#10b981] hover:bg-[#059669] border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-lg text-xs font-black transition text-white bg-[#1e293b] border-2 border-[#1e293b] shadow-[2px_2px_0_#f59e0b] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-[#2563eb] text-white border-2 border-[#1e293b] shadow-[2px_2px_0_#1e293b] font-black',
                catInactive: 'text-[#1e293b] hover:bg-[#fef08a] border-2 border-transparent font-bold',
                closedCard: 'border-2 border-[#1e293b] bg-[#ecfdf5] hover:bg-[#d1fae5]',
                closedTitle: 'text-[#065f46]',
                closedSub: 'text-[#047857]',
                closedChip: 'bg-white border-2 border-[#1e293b] text-[#1e293b]',
                closedChipVal: 'text-[#1e293b]',
                cnd3Card: 'bg-[#fff1f2] border-2 border-[#1e293b] text-[#be123c]',
                cnd2Card: 'bg-[#fefce8] border-2 border-[#1e293b] text-[#b45309]',
                cndTitle: 'text-[#1e293b]',
                shArrivedCard: 'bg-[#f1f5f9] border-2 border-[#1e293b]/50 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fef9c3] border-2 border-[#1e293b]',
                shArrivedBadge: 'text-[#065f46] bg-[#d1fae5] border border-[#1e293b]',
                shOpenBadge: 'text-white bg-[#f43f5e] border border-[#1e293b]',
                chartHeader: 'bg-gradient-to-r from-[#fef08a] via-[#fffdf5] to-[#dbeafe] border-b-2 border-[#1e293b]',
                chartTitle: 'text-[#1e293b]',
                chartSub: 'text-[#334155]',
                chartTotalBox: 'text-[#1e293b] border-2 border-[#1e293b] bg-white shadow-[2px_2px_0_#1e293b]',
                chartTotalVal: 'text-[#2563eb]',
                chartDivider: 'bg-[#1e293b]/25',
                chartLegendBox: 'bg-[#fffdf5] border-2 border-dashed border-[#1e293b]/55',
                legendSchedCard: 'text-[#065f46] bg-[#d1fae5] border-2 border-[#1e293b]',
                legendSchedLabel: 'text-[#047857]',
                legendSchedVal: 'text-[#1e293b]',
                legendSchedSh: 'bg-[#fef08a] text-[#92400e] border border-[#1e293b]',
                legendSchedPct: 'bg-white text-[#065f46] border border-[#1e293b]',
                legendDelayCard: 'text-[#be123c] bg-[#ffe4e6] border-2 border-[#1e293b]',
                legendDelayLabel: 'text-[#e11d48]',
                legendDelayVal: 'text-[#1e293b]',
                legendDelaySh: 'bg-[#ede9fe] text-[#6d28d9] border border-[#1e293b]',
                legendDelayPct: 'bg-white text-[#be123c] border border-[#1e293b]',
                legendMeta: 'text-[#334155]',
                matrixPctCell: 'text-[#1e293b] bg-[#fef08a] border-[#1e293b]/40',
                matrixDelayRemark: 'text-white bg-[#f43f5e]',
                matrixSchedRemark: 'text-[#1e293b] bg-[#34d399]',
                matrixPeriodCell: 'text-[#1e293b] bg-[#dbeafe] border-[#1e293b]/35',
                matrixWppCell: 'text-[#1d4ed8] bg-[#eff6ff] border-[#1e293b]/35',
                matrixOkLabel: 'text-[#065f46] bg-[#d1fae5] border-[#1e293b]/30',
                matrixOkCell: 'text-[#1e293b] bg-white',
                matrixOkTotal: 'bg-[#a7f3d0] text-[#064e3b]',
                matrixShLabel: 'text-[#be123c] bg-[#ffe4e6] border-[#1e293b]/30',
                matrixShCell: 'text-[#9f1239] bg-[#fff5f6]',
                matrixShTotal: 'bg-[#fecdd3] text-[#881337]',
                matrixRiwLabel: 'text-[#92400e] bg-[#fef3c7] border-[#1e293b]/30',
                matrixRiwCell: 'text-[#78350f] bg-[#fffbeb]',
                matrixRiwTotal: 'bg-[#fde68a] text-[#451a03]',
                matrixFooterSched: 'text-[#065f46] bg-[#d1fae5]',
                matrixFooterDelay: 'text-[#be123c] bg-[#ffe4e6]',
                matrixFooterPct: 'text-[#1e293b] bg-[#fef08a]',
                matrixFooterPctVal: 'bg-[#2563eb] text-white',
                matrixEmptyCell: 'bg-[#f8fafc]',
                recapWrap: 'bg-white border-2 border-[#1e293b]',
                recapTh: 'bg-[#2563eb] text-white border-[#1e293b]',
                recapRow: 'border-[#cbd5e1] hover:bg-[#fefce8]',
                recapText: 'text-[#1e293b]',
                recapMuted: 'text-[#475569]'
            }
        },

        'deep-space': {
            id: 'deep-space',
            name: 'Deep Space',
            shortName: 'Space',
            subtitle: 'Galaksi obsidian gelap, bintang sian & aksen nebula violet kosmik',
            badge: 'Cosmic',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#060918', '#38bdf8', '#a78bfa', '#111b3a'],
            chart: {
                plotBgTop: 'rgba(13, 21, 48, 0.92)',
                plotBgBottom: 'rgba(6, 9, 24, 0.88)',
                plotWatermark: 'rgba(56, 189, 248, 0.16)',
                plotWatermarkStyle: 'stars',
                plotCorners: 'rgba(56, 189, 248, 0.55)',
                gridColor: 'rgba(148, 163, 184, 0.13)',
                borderColor: 'rgba(56, 189, 248, 0.38)',
                tickColor: '#cbd5e1',
                tooltipBg: 'rgba(8, 13, 32, 0.96)',
                tooltipBorder: '#38bdf8',
                tooltipTitle: '#7dd3fc',
                tooltipBody: '#f1f5f9',
                delayZoneBg: 'rgba(167, 139, 250, 0.13)',
                delayZoneHatch: 'rgba(244, 63, 94, 0.18)',
                delayDivider: '#f43f5e',
                delayLabel: '#fda4af',
                donutCenterBg: '#0b1228',
                donutRingOuter: 'rgba(56, 189, 248, 0.72)',
                donutRingInner: 'rgba(167, 139, 250, 0.40)',
                donutRays: 'rgba(56, 189, 248, 0.42)',
                donutPctColor: '#7dd3fc',
                donutSubColor: '#94a3b8',
                trendLine: '#38bdf8',
                trendAreaTop: 'rgba(56, 189, 248, 0.30)',
                trendAreaBottom: 'rgba(167, 139, 250, 0.03)',
                trendRegression: '#a78bfa',
                barTrend: '#38bdf8',
                pointBg: '#060918',
                pointBorder: '#38bdf8',
                sliceBorder: '#0b1228',
                sliceHoverBorder: '#7dd3fc',
                datalabelText: '#f8fafc',
                datalabelBg: 'rgba(6, 9, 24, 0.85)',
                series: {
                    sched: { fill: '#38bdf8', border: '#0284c7' },
                    shOnsched: { fill: '#f59e0b', border: '#d97706' },
                    delay: { fill: '#f43f5e', border: '#be123c' },
                    shDelay: { fill: '#a78bfa', border: '#7c3aed' }
                },
                legendCaption: 'Sian Kosmik = On-Sched • Amber = Potensi SH • Supernova = Delay • Nebula = Delay SH'
            },
            export: {
                bg: '#080d22',
                border: '#38bdf8',
                title: '#7dd3fc',
                subtitle: '#94a3b8',
                thBg: '#121e42',
                thText: '#7dd3fc',
                bodyText: '#f1f5f9',
                tableBg: '#0d1530',
                cellBorder: '#243563'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#cbd5e1] hover:text-[#7dd3fc] hover:bg-[#16234d] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#d8b4fe] hover:text-white hover:bg-[#2a1d4f] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fda4af] hover:text-white hover:bg-[#3d1629] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-r from-[#0284c7] to-[#38bdf8] text-[#050816] shadow-[0_0_14px_rgba(56,189,248,0.4)] border border-[#bae6fd]/70 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-r from-[#7c3aed] to-[#a78bfa] text-white shadow-[0_0_14px_rgba(167,139,250,0.4)] border border-[#ddd6fe]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-r from-[#e11d48] to-[#fb7185] text-white shadow-[0_0_14px_rgba(244,63,94,0.4)] border border-[#fecdd3]/60 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#7dd3fc] bg-[#0e1736] hover:bg-[#162452] border border-[#38bdf8]/45 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#050816] bg-gradient-to-r from-[#38bdf8] to-[#818cf8] hover:brightness-110 border border-[#bae6fd]/60 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-[#7c3aed] border border-[#38bdf8] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#0284c7] to-[#6366f1] text-white border border-[#7dd3fc]/70 shadow-sm font-bold',
                catInactive: 'text-[#94a3b8] hover:text-[#e2e8f0] hover:bg-[#131f44] border border-transparent',
                closedCard: 'border-[#10b981]/30 bg-[#0b2323] hover:bg-[#0f2f2e]',
                closedTitle: 'text-[#6ee7b7]',
                closedSub: 'text-[#34d399]',
                closedChip: 'bg-[#091229] border-[#38bdf8]/30 text-[#cbd5e1]',
                closedChipVal: 'text-white',
                cnd3Card: 'bg-[#2a1020] border-[#f43f5e]/45 text-[#fda4af]',
                cnd2Card: 'bg-[#281e10] border-[#f59e0b]/45 text-[#fcd34d]',
                cndTitle: 'text-[#f1f5f9]',
                shArrivedCard: 'bg-[#0e1733] border-[#38bdf8]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#261e12] border-[#f59e0b]/50',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#0c2d26] border-[#10b981]/40',
                shOpenBadge: 'text-[#fff1f2] bg-[#be123c] border-[#fb7185]/60',
                chartHeader: 'bg-gradient-to-r from-[#091129] via-[#121f47] to-[#1a1642] border-[#38bdf8]/35',
                chartTitle: 'text-[#7dd3fc]',
                chartSub: 'text-[#94a3b8]',
                chartTotalBox: 'text-[#7dd3fc] border-[#38bdf8]/45 bg-[#060918]/85',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#38bdf8]/25',
                chartLegendBox: 'bg-[#0a122a] border-[#38bdf8]/28',
                legendSchedCard: 'text-[#7dd3fc] bg-[#0c223b] border-[#38bdf8]/40',
                legendSchedLabel: 'text-[#38bdf8]',
                legendSchedVal: 'text-white',
                legendSchedSh: 'bg-[#2d2110] text-[#fcd34d] border-[#f59e0b]/45',
                legendSchedPct: 'bg-[#060918] text-[#7dd3fc] border-[#38bdf8]/40',
                legendDelayCard: 'text-[#fda4af] bg-[#2a1020] border-[#f43f5e]/45',
                legendDelayLabel: 'text-[#fb7185]',
                legendDelayVal: 'text-[#ffe4e6]',
                legendDelaySh: 'bg-[#231542] text-[#d8b4fe] border-[#a78bfa]/45',
                legendDelayPct: 'bg-[#060918] text-[#fda4af] border-[#f43f5e]/45',
                legendMeta: 'text-[#94a3b8]',
                matrixPctCell: 'text-[#7dd3fc] bg-[#0f1d40] border-[#38bdf8]/35',
                matrixDelayRemark: 'text-white bg-[#be123c]',
                matrixSchedRemark: 'text-[#050816] bg-[#38bdf8]',
                matrixPeriodCell: 'text-[#e2e8f0] bg-[#101a38] border-[#38bdf8]/25',
                matrixWppCell: 'text-[#7dd3fc] bg-[#132044] border-[#38bdf8]/25',
                matrixOkLabel: 'text-[#7dd3fc] bg-[#0c223b] border-[#38bdf8]/30',
                matrixOkCell: 'text-[#e2e8f0] bg-[#0b1228]',
                matrixOkTotal: 'bg-[#122d4d] text-[#bae6fd]',
                matrixShLabel: 'text-[#fda4af] bg-[#2a1020] border-[#f43f5e]/35',
                matrixShCell: 'text-[#fecdd3] bg-[#190c18]',
                matrixShTotal: 'bg-[#3d1428] text-[#ffe4e6]',
                matrixRiwLabel: 'text-[#fcd34d] bg-[#291e0e] border-[#f59e0b]/35',
                matrixRiwCell: 'text-[#fde68a] bg-[#1a150c]',
                matrixRiwTotal: 'bg-[#3c2a10] text-[#fef3c7]',
                matrixFooterSched: 'text-[#6ee7b7] bg-[#0c2624]',
                matrixFooterDelay: 'text-[#fda4af] bg-[#2a1020]',
                matrixFooterPct: 'text-[#7dd3fc] bg-[#0f1d40]',
                matrixFooterPctVal: 'bg-[#38bdf8] text-[#050816]',
                matrixEmptyCell: 'bg-[#090f22]',
                recapWrap: 'bg-[#0b1228] border-[#38bdf8]/35',
                recapTh: 'bg-[#121f45] text-[#7dd3fc] border-[#38bdf8]/35',
                recapRow: 'border-[#1e2d57] hover:bg-[#132044]',
                recapText: 'text-[#f1f5f9]',
                recapMuted: 'text-[#94a3b8]'
            }
        },

        'ramadhan-kareem': {
            id: 'ramadhan-kareem',
            name: 'Ramadhan Kareem',
            shortName: 'Ramadhan',
            subtitle: 'Zamrud malam teduh, lentera fanous emas, bulan sabit & bintang geometris',
            badge: 'Kareem',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#08241b', '#e6bc53', '#155e46', '#faf3e0'],
            chart: {
                plotBgTop: 'rgba(13, 44, 34, 0.92)',
                plotBgBottom: 'rgba(6, 24, 18, 0.88)',
                plotWatermark: 'rgba(230, 188, 83, 0.16)',
                plotWatermarkStyle: 'arabesque',
                plotCorners: 'rgba(230, 188, 83, 0.65)',
                gridColor: 'rgba(230, 188, 83, 0.13)',
                borderColor: 'rgba(230, 188, 83, 0.42)',
                tickColor: '#e6dec8',
                tooltipBg: 'rgba(6, 26, 20, 0.97)',
                tooltipBorder: '#e6bc53',
                tooltipTitle: '#f8df8c',
                tooltipBody: '#fbf5e6',
                delayZoneBg: 'rgba(220, 38, 38, 0.12)',
                delayZoneHatch: 'rgba(230, 188, 83, 0.16)',
                delayDivider: '#f87171',
                delayLabel: '#fca5a5',
                donutCenterBg: '#09221a',
                donutRingOuter: 'rgba(230, 188, 83, 0.80)',
                donutRingInner: 'rgba(52, 211, 153, 0.35)',
                donutRays: 'rgba(248, 223, 140, 0.45)',
                donutPctColor: '#f8df8c',
                donutSubColor: '#a7cbbd',
                trendLine: '#e6bc53',
                trendAreaTop: 'rgba(230, 188, 83, 0.32)',
                trendAreaBottom: 'rgba(16, 185, 129, 0.04)',
                trendRegression: '#34d399',
                barTrend: '#e6bc53',
                pointBg: '#082018',
                pointBorder: '#f8df8c',
                sliceBorder: '#082018',
                sliceHoverBorder: '#f8df8c',
                datalabelText: '#fbf5e6',
                datalabelBg: 'rgba(6, 24, 18, 0.88)',
                series: {
                    sched: { fill: '#10b981', border: '#047857' },
                    shOnsched: { fill: '#e6bc53', border: '#b58824' },
                    delay: { fill: '#dc2626', border: '#991b1b' },
                    shDelay: { fill: '#9f1239', border: '#6b0b25' }
                },
                legendCaption: 'Zamrud = On-Sched • Emas Lentera = Potensi SH • Merah = Delay • Delima Gelap = Delay SH'
            },
            export: {
                bg: '#08221a',
                border: '#e6bc53',
                title: '#f8df8c',
                subtitle: '#a7cbbd',
                thBg: '#0f382b',
                thText: '#f8df8c',
                bodyText: '#fbf5e6',
                tableBg: '#0b2b21',
                cellBorder: '#235947'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#d4eadf] hover:text-[#f8df8c] hover:bg-[#123d2f] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e9d5ff] hover:text-[#f8df8c] hover:bg-[#123d2f] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#123d2f] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#f0cf70] to-[#c6952c] text-[#071c15] shadow-md border border-[#fff2bd]/75 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#1e5c4a] to-[#0f382b] text-[#f8df8c] shadow-md border border-[#e6bc53]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#b45309] to-[#78350f] text-[#fef3c7] shadow-md border border-[#f8df8c]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#f8df8c] bg-[#0a2a20] hover:bg-[#134233] border border-[#e6bc53]/50 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#071c15] bg-gradient-to-r from-[#f2d478] to-[#cf9e32] hover:brightness-110 border border-[#fff2bd]/70 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#071c15] bg-[#f8df8c] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#d4a53a] to-[#b0801e] text-[#071c15] border border-[#f8df8c] shadow-sm font-bold',
                catInactive: 'text-[#a9cdbf] hover:text-[#f8df8c] hover:bg-[#10382b] border border-transparent',
                closedCard: 'border-[#34d399]/35 bg-[#0d2f24] hover:bg-[#123f31]',
                closedTitle: 'text-[#6ee7b7]',
                closedSub: 'text-[#34d399]',
                closedChip: 'bg-[#082018] border-[#e6bc53]/35 text-[#e6dec8]',
                closedChipVal: 'text-[#fbf5e6]',
                cnd3Card: 'bg-[#2a1216] border-[#f87171]/40 text-[#fecaca]',
                cnd2Card: 'bg-[#29220e] border-[#e6bc53]/45 text-[#f8df8c]',
                cndTitle: 'text-[#fbf5e6]',
                shArrivedCard: 'bg-[#0c2920] border-[#e6bc53]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#29220e] border-[#e6bc53]/55',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#0c3528] border-[#34d399]/40',
                shOpenBadge: 'text-[#071c15] bg-[#e6bc53] border-[#fff0ba]',
                chartHeader: 'bg-gradient-to-r from-[#071d16] via-[#0e362a] to-[#0a271e] border-[#e6bc53]/45',
                chartTitle: 'text-[#f8df8c]',
                chartSub: 'text-[#a7cbbd]',
                chartTotalBox: 'text-[#f8df8c] border-[#e6bc53]/45 bg-[#061812]/80',
                chartTotalVal: 'text-[#fbf5e6]',
                chartDivider: 'bg-[#e6bc53]/28',
                chartLegendBox: 'bg-[#09211a] border-[#e6bc53]/32',
                legendSchedCard: 'text-[#6ee7b7] bg-[#0c2f24] border-[#34d399]/38',
                legendSchedLabel: 'text-[#34d399]',
                legendSchedVal: 'text-[#fbf5e6]',
                legendSchedSh: 'bg-[#2a230e] text-[#f8df8c] border-[#e6bc53]/45',
                legendSchedPct: 'bg-[#061812] text-[#6ee7b7] border-[#34d399]/40',
                legendDelayCard: 'text-[#fca5a5] bg-[#2a1216] border-[#f87171]/40',
                legendDelayLabel: 'text-[#f87171]',
                legendDelayVal: 'text-[#fee2e2]',
                legendDelaySh: 'bg-[#36111c] text-[#fda4af] border-[#fb7185]/40',
                legendDelayPct: 'bg-[#061812] text-[#fca5a5] border-[#f87171]/40',
                legendMeta: 'text-[#a7cbbd]',
                matrixPctCell: 'text-[#f8df8c] bg-[#10382b] border-[#e6bc53]/40',
                matrixDelayRemark: 'text-white bg-[#b91c1c]',
                matrixSchedRemark: 'text-[#071c15] bg-[#e6bc53]',
                matrixPeriodCell: 'text-[#fbf5e6] bg-[#0e3327] border-[#e6bc53]/30',
                matrixWppCell: 'text-[#f8df8c] bg-[#123d2f] border-[#e6bc53]/30',
                matrixOkLabel: 'text-[#6ee7b7] bg-[#0c2f24] border-[#34d399]/30',
                matrixOkCell: 'text-[#fbf5e6] bg-[#09221a]',
                matrixOkTotal: 'bg-[#124233] text-[#d1fae5]',
                matrixShLabel: 'text-[#fca5a5] bg-[#2a1216] border-[#f87171]/35',
                matrixShCell: 'text-[#fecaca] bg-[#1b0d10]',
                matrixShTotal: 'bg-[#3d151b] text-[#fee2e2]',
                matrixRiwLabel: 'text-[#f8df8c] bg-[#2a230e] border-[#e6bc53]/35',
                matrixRiwCell: 'text-[#fde68a] bg-[#1a1609]',
                matrixRiwTotal: 'bg-[#3d3212] text-[#fef3c7]',
                matrixFooterSched: 'text-[#6ee7b7] bg-[#0d3226]',
                matrixFooterDelay: 'text-[#fca5a5] bg-[#2a1216]',
                matrixFooterPct: 'text-[#f8df8c] bg-[#10382b]',
                matrixFooterPctVal: 'bg-[#e6bc53] text-[#071c15]',
                matrixEmptyCell: 'bg-[#081d16]',
                recapWrap: 'bg-[#09221a] border-[#e6bc53]/38',
                recapTh: 'bg-[#0f382b] text-[#f8df8c] border-[#e6bc53]/40',
                recapRow: 'border-[#1d4c3c] hover:bg-[#113a2c]',
                recapText: 'text-[#fbf5e6]',
                recapMuted: 'text-[#a7cbbd]'
            }
        },

        'christmas-festive': {
            id: 'christmas-festive',
            name: 'Christmas',
            shortName: 'Christmas',
            subtitle: 'Salju krim Nordik, cemara hijau pinus, merah holly & kilau emas natal',
            badge: 'Festive',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#113f2c', '#b4202e', '#d4a23e', '#fbfaf6'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.95)',
                plotBgBottom: 'rgba(244, 248, 245, 0.84)',
                plotWatermark: 'rgba(17, 63, 44, 0.13)',
                plotWatermarkStyle: 'snowflakes',
                plotCorners: 'rgba(212, 162, 62, 0.65)',
                gridColor: 'rgba(17, 63, 44, 0.10)',
                borderColor: 'rgba(17, 63, 44, 0.35)',
                tickColor: '#1d3c2e',
                tooltipBg: 'rgba(15, 56, 39, 0.96)',
                tooltipBorder: '#d4a23e',
                tooltipTitle: '#fae09e',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(180, 32, 46, 0.09)',
                delayZoneHatch: 'rgba(180, 32, 46, 0.16)',
                delayDivider: '#b4202e',
                delayLabel: '#991b27',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(212, 162, 62, 0.82)',
                donutRingInner: 'rgba(17, 63, 44, 0.35)',
                donutRays: 'rgba(212, 162, 62, 0.45)',
                donutPctColor: '#113f2c',
                donutSubColor: '#4c6b5d',
                trendLine: '#156343',
                trendAreaTop: 'rgba(21, 99, 67, 0.24)',
                trendAreaBottom: 'rgba(251, 250, 246, 0.02)',
                trendRegression: '#b4202e',
                barTrend: '#113f2c',
                pointBg: '#ffffff',
                pointBorder: '#b4202e',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#d4a23e',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(17, 63, 44, 0.88)',
                series: {
                    sched: { fill: '#156343', border: '#0d422c' },
                    shOnsched: { fill: '#d4a23e', border: '#a67b24' },
                    delay: { fill: '#b4202e', border: '#871420' },
                    shDelay: { fill: '#6e101c', border: '#4a0912' }
                },
                legendCaption: 'Cemara = On-Sched • Emas Natal = Potensi SH • Holly = Delay • Crimson Gelap = Delay SH'
            },
            export: {
                bg: '#fbfaf6',
                border: '#156343',
                title: '#113f2c',
                subtitle: '#4c6b5d',
                thBg: '#113f2c',
                thText: '#fae09e',
                bodyText: '#142920',
                tableBg: '#ffffff',
                cellBorder: '#d3dfd8'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e2f2ea] hover:text-white hover:bg-[#1e5c42]/70 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde2e4] hover:text-white hover:bg-[#1e5c42]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fae09e] hover:text-white hover:bg-[#1e5c42]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#c92838] to-[#991825] text-white shadow-md border border-[#fae09e]/75 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#e0b85c] to-[#b58622] text-[#0e3223] shadow-md border border-[#fff2bd]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#d93040] to-[#991825] text-[#fae09e] shadow-md border border-[#fae09e]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fae09e] bg-[#0b2a1d] hover:bg-[#18523a] border border-[#d4a23e]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-gradient-to-r from-[#c92838] to-[#a11b28] hover:brightness-110 border border-[#fae09e]/75 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#0e3223] bg-[#fae09e] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#113f2c] to-[#1a593f] text-[#fae09e] border border-[#d4a23e] shadow-sm font-bold',
                catInactive: 'text-[#1d4534] hover:text-[#113f2c] hover:bg-white border border-transparent',
                closedCard: 'border-[#156343]/25 bg-[#f2f9f5] hover:bg-[#e5f4ec]',
                closedTitle: 'text-[#113f2c]',
                closedSub: 'text-[#156343]',
                closedChip: 'bg-white border-[#d4a23e]/40 text-[#1d4534]',
                closedChipVal: 'text-[#113f2c]',
                cnd3Card: 'bg-[#fdf2f3] border-[#b4202e]/35 text-[#991b27]',
                cnd2Card: 'bg-[#fdf7e7] border-[#d4a23e]/45 text-[#92620f]',
                cndTitle: 'text-[#142920]',
                shArrivedCard: 'bg-[#f4f7f5] border-[#156343]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#fdf5e2] border-[#d4a23e]/55',
                shArrivedBadge: 'text-[#113f2c] bg-[#e5f4ec] border-[#156343]/30',
                shOpenBadge: 'text-white bg-[#b4202e] border-[#d4a23e]',
                chartHeader: 'bg-gradient-to-r from-[#0e3625] via-[#175138] to-[#0f3a28] border-[#d4a23e]/60',
                chartTitle: 'text-[#fae09e]',
                chartSub: 'text-[#d1e8dc]',
                chartTotalBox: 'text-[#fae09e] border-[#d4a23e]/55 bg-[#092418]/75',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#d4a23e]/30',
                chartLegendBox: 'bg-[#fbfaf6] border-[#d4a23e]/42',
                legendSchedCard: 'text-[#113f2c] bg-[#edf7f1] border-[#156343]/35',
                legendSchedLabel: 'text-[#156343]',
                legendSchedVal: 'text-[#0d2e20]',
                legendSchedSh: 'bg-[#f9ebd0] text-[#8c5b0e] border-[#d4a23e]/50',
                legendSchedPct: 'bg-white text-[#113f2c] border-[#156343]/35',
                legendDelayCard: 'text-[#991b27] bg-[#fdf1f2] border-[#b4202e]/35',
                legendDelayLabel: 'text-[#b4202e]',
                legendDelayVal: 'text-[#6e101c]',
                legendDelaySh: 'bg-[#f8d8dc] text-[#871420] border-[#b4202e]/38',
                legendDelayPct: 'bg-white text-[#991b27] border-[#b4202e]/38',
                legendMeta: 'text-[#4c6b5d]',
                matrixPctCell: 'text-[#113f2c] bg-[#f7ebd1] border-[#d4a23e]/45',
                matrixDelayRemark: 'text-white bg-[#b4202e]',
                matrixSchedRemark: 'text-white bg-[#156343]',
                matrixPeriodCell: 'text-[#113f2c] bg-[#eaf3ee] border-[#156343]/30',
                matrixWppCell: 'text-[#156343] bg-[#f3f9f6] border-[#156343]/25',
                matrixOkLabel: 'text-[#113f2c] bg-[#e9f5ee] border-[#156343]/30',
                matrixOkCell: 'text-[#142920] bg-white',
                matrixOkTotal: 'bg-[#cfe8db] text-[#0d3223]',
                matrixShLabel: 'text-[#991b27] bg-[#fceced] border-[#b4202e]/30',
                matrixShCell: 'text-[#871420] bg-[#fff8f8]',
                matrixShTotal: 'bg-[#f6d0d4] text-[#6e101c]',
                matrixRiwLabel: 'text-[#8c5b0e] bg-[#fbf0d8] border-[#d4a23e]/40',
                matrixRiwCell: 'text-[#734a08] bg-[#fffcf4]',
                matrixRiwTotal: 'bg-[#f5dfa9] text-[#4a2f04]',
                matrixFooterSched: 'text-[#113f2c] bg-[#e7f4ed]',
                matrixFooterDelay: 'text-[#991b27] bg-[#fceced]',
                matrixFooterPct: 'text-[#113f2c] bg-[#f7ebd1]',
                matrixFooterPctVal: 'bg-[#b4202e] text-white',
                matrixEmptyCell: 'bg-[#f4f6f4]',
                recapWrap: 'bg-white border-[#156343]/35',
                recapTh: 'bg-[#113f2c] text-[#fae09e] border-[#d4a23e]/45',
                recapRow: 'border-[#dce6e0] hover:bg-[#f2f8f4]',
                recapText: 'text-[#142920]',
                recapMuted: 'text-[#4c6b5d]'
            }
        },

        'season-spring': {
            id: 'season-spring',
            name: 'Spring Blossom',
            shortName: 'Spring',
            subtitle: 'Kelopak sakura lembut, padang mint segar & embun pagi pastel',
            badge: 'Season',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#8c2d52', '#e05a8d', '#2d8a64', '#fdf7f9'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.96)',
                plotBgBottom: 'rgba(253, 242, 248, 0.82)',
                plotWatermark: 'rgba(224, 90, 141, 0.14)',
                plotWatermarkStyle: 'petals',
                plotCorners: 'rgba(224, 90, 141, 0.55)',
                gridColor: 'rgba(140, 45, 82, 0.09)',
                borderColor: 'rgba(140, 45, 82, 0.28)',
                tickColor: '#5c2640',
                tooltipBg: 'rgba(92, 30, 56, 0.96)',
                tooltipBorder: '#f9a8d4',
                tooltipTitle: '#fce7f3',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(225, 29, 72, 0.08)',
                delayZoneHatch: 'rgba(225, 29, 72, 0.14)',
                delayDivider: '#be123c',
                delayLabel: '#9f1239',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(224, 90, 141, 0.72)',
                donutRingInner: 'rgba(45, 138, 100, 0.35)',
                donutRays: 'rgba(249, 168, 212, 0.48)',
                donutPctColor: '#7a2346',
                donutSubColor: '#7c5366',
                trendLine: '#2d8a64',
                trendAreaTop: 'rgba(45, 138, 100, 0.22)',
                trendAreaBottom: 'rgba(253, 247, 249, 0.02)',
                trendRegression: '#e05a8d',
                barTrend: '#8c2d52',
                pointBg: '#ffffff',
                pointBorder: '#e05a8d',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#f472b6',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(122, 35, 70, 0.86)',
                series: {
                    sched: { fill: '#2d8a64', border: '#1e6346' },
                    shOnsched: { fill: '#f59e0b', border: '#c27803' },
                    delay: { fill: '#e11d48', border: '#9f1239' },
                    shDelay: { fill: '#881337', border: '#5c0c24' }
                },
                legendCaption: 'Mint Meadow = On-Sched • Pollen Gold = Potensi SH • Rose = Delay • Berry = Delay SH'
            },
            export: {
                bg: '#fdf7f9',
                border: '#e05a8d',
                title: '#8c2d52',
                subtitle: '#7c5366',
                thBg: '#8c2d52',
                thText: '#fce7f3',
                bodyText: '#3b1829',
                tableBg: '#ffffff',
                cellBorder: '#f3d6e2'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fce7f3] hover:text-white hover:bg-[#a63a64]/70 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#a63a64]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#bbf7d0] hover:text-white hover:bg-[#a63a64]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#f472b6] to-[#db2777] text-white shadow-md border border-[#fbcfe8]/80 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#fbbf24] to-[#d97706] text-[#3b1829] shadow-md border border-[#fef3c7] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#34d399] to-[#059669] text-white shadow-md border border-[#a7f3d0] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fce7f3] bg-[#661e3a] hover:bg-[#992f59] border border-[#f9a8d4]/50 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-gradient-to-r from-[#2d8a64] to-[#1e6c4c] hover:brightness-110 border border-[#a7f3d0]/70 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#7a2346] bg-[#fce7f3] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#8c2d52] to-[#be3b6e] text-white border border-[#f9a8d4] shadow-sm font-bold',
                catInactive: 'text-[#7a2346] hover:text-[#8c2d52] hover:bg-white border border-transparent',
                closedCard: 'border-[#2d8a64]/25 bg-[#eefaf4] hover:bg-[#dff4e9]',
                closedTitle: 'text-[#1e5c42]',
                closedSub: 'text-[#2d8a64]',
                closedChip: 'bg-white border-[#f472b6]/30 text-[#5c2640]',
                closedChipVal: 'text-[#7a2346]',
                cnd3Card: 'bg-[#fff1f5] border-[#e11d48]/35 text-[#be123c]',
                cnd2Card: 'bg-[#fffbeb] border-[#f59e0b]/45 text-[#b45309]',
                cndTitle: 'text-[#3b1829]',
                shArrivedCard: 'bg-[#f4fbf7] border-[#2d8a64]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#fff7ed] border-[#f59e0b]/50',
                shArrivedBadge: 'text-[#1e5c42] bg-[#dff4e9] border-[#2d8a64]/30',
                shOpenBadge: 'text-white bg-[#db2777] border-[#f9a8d4]',
                chartHeader: 'bg-gradient-to-r from-[#782245] via-[#9e325d] to-[#7f2549] border-[#f9a8d4]/50',
                chartTitle: 'text-[#fce7f3]',
                chartSub: 'text-[#fbcfe8]',
                chartTotalBox: 'text-[#fce7f3] border-[#f9a8d4]/55 bg-[#591833]/75',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#e05a8d]/25',
                chartLegendBox: 'bg-[#fdf7f9] border-[#f472b6]/35',
                legendSchedCard: 'text-[#1e5c42] bg-[#eefaf4] border-[#2d8a64]/30',
                legendSchedLabel: 'text-[#2d8a64]',
                legendSchedVal: 'text-[#144732]',
                legendSchedSh: 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/45',
                legendSchedPct: 'bg-white text-[#1e5c42] border-[#2d8a64]/35',
                legendDelayCard: 'text-[#be123c] bg-[#fff1f5] border-[#e11d48]/35',
                legendDelayLabel: 'text-[#e11d48]',
                legendDelayVal: 'text-[#881337]',
                legendDelaySh: 'bg-[#ffe4e6] text-[#9f1239] border-[#e11d48]/35',
                legendDelayPct: 'bg-white text-[#be123c] border-[#e11d48]/35',
                legendMeta: 'text-[#7c5366]',
                matrixPctCell: 'text-[#8c2d52] bg-[#fce7f3] border-[#f472b6]/40',
                matrixDelayRemark: 'text-white bg-[#e11d48]',
                matrixSchedRemark: 'text-white bg-[#2d8a64]',
                matrixPeriodCell: 'text-[#8c2d52] bg-[#fdf2f8] border-[#e05a8d]/30',
                matrixWppCell: 'text-[#2d8a64] bg-[#eefaf4] border-[#2d8a64]/25',
                matrixOkLabel: 'text-[#1e5c42] bg-[#eefaf4] border-[#2d8a64]/30',
                matrixOkCell: 'text-[#3b1829] bg-white',
                matrixOkTotal: 'bg-[#d1fae5] text-[#14532d]',
                matrixShLabel: 'text-[#be123c] bg-[#fff1f5] border-[#e11d48]/30',
                matrixShCell: 'text-[#9f1239] bg-[#fff8fa]',
                matrixShTotal: 'bg-[#fecdd3] text-[#881337]',
                matrixRiwLabel: 'text-[#92400e] bg-[#fef3c7] border-[#f59e0b]/40',
                matrixRiwCell: 'text-[#78350f] bg-[#fffdf5]',
                matrixRiwTotal: 'bg-[#fde68a] text-[#451a03]',
                matrixFooterSched: 'text-[#1e5c42] bg-[#eefaf4]',
                matrixFooterDelay: 'text-[#be123c] bg-[#fff1f5]',
                matrixFooterPct: 'text-[#8c2d52] bg-[#fce7f3]',
                matrixFooterPctVal: 'bg-[#db2777] text-white',
                matrixEmptyCell: 'bg-[#fbf4f7]',
                recapWrap: 'bg-white border-[#e05a8d]/35',
                recapTh: 'bg-[#8c2d52] text-[#fce7f3] border-[#f9a8d4]/40',
                recapRow: 'border-[#f5dce7] hover:bg-[#fdf2f8]',
                recapText: 'text-[#3b1829]',
                recapMuted: 'text-[#7c5366]'
            }
        },

        'season-summer': {
            id: 'season-summer',
            name: 'Summer Tropics',
            shortName: 'Summer',
            subtitle: 'Pasir hangat cerah, laguna biru toska & sinar mentari tropis',
            badge: 'Season',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#086972', '#f97316', '#0ea5e9', '#fffbf2'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.96)',
                plotBgBottom: 'rgba(240, 253, 250, 0.84)',
                plotWatermark: 'rgba(8, 105, 114, 0.13)',
                plotWatermarkStyle: 'waves',
                plotCorners: 'rgba(249, 115, 22, 0.58)',
                gridColor: 'rgba(8, 105, 114, 0.10)',
                borderColor: 'rgba(8, 105, 114, 0.30)',
                tickColor: '#134e4a',
                tooltipBg: 'rgba(8, 79, 86, 0.96)',
                tooltipBorder: '#fb923c',
                tooltipTitle: '#fef08a',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(234, 88, 12, 0.09)',
                delayZoneHatch: 'rgba(234, 88, 12, 0.15)',
                delayDivider: '#ea580c',
                delayLabel: '#c2410c',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(249, 115, 22, 0.78)',
                donutRingInner: 'rgba(8, 105, 114, 0.35)',
                donutRays: 'rgba(251, 191, 36, 0.48)',
                donutPctColor: '#086972',
                donutSubColor: '#476b6d',
                trendLine: '#0d9488',
                trendAreaTop: 'rgba(13, 148, 136, 0.24)',
                trendAreaBottom: 'rgba(255, 251, 242, 0.02)',
                trendRegression: '#f97316',
                barTrend: '#086972',
                pointBg: '#ffffff',
                pointBorder: '#f97316',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#f97316',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(8, 105, 114, 0.88)',
                series: {
                    sched: { fill: '#0d9488', border: '#0f766e' },
                    shOnsched: { fill: '#f59e0b', border: '#b45309' },
                    delay: { fill: '#ea580c', border: '#c2410c' },
                    shDelay: { fill: '#9a3412', border: '#7c2d12' }
                },
                legendCaption: 'Lagoon Teal = On-Sched • Sun Gold = Potensi SH • Sunset Coral = Delay • Deep Coral = Delay SH'
            },
            export: {
                bg: '#fffbf2',
                border: '#086972',
                title: '#086972',
                subtitle: '#476b6d',
                thBg: '#086972',
                thText: '#fef08a',
                bodyText: '#0f2f33',
                tableBg: '#ffffff',
                cellBorder: '#cde7e5'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#ccfbf1] hover:text-white hover:bg-[#0e838e]/70 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fed7aa] hover:text-white hover:bg-[#0e838e]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fef08a] hover:text-white hover:bg-[#0e838e]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#fb923c] to-[#ea580c] text-white shadow-md border border-[#fde68a]/80 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#fde047] to-[#eab308] text-[#0f2f33] shadow-md border border-[#fef9c3] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white shadow-md border border-[#bae6fd] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fef08a] bg-[#064e55] hover:bg-[#0b7a85] border border-[#fb923c]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-gradient-to-r from-[#f97316] to-[#ea580c] hover:brightness-110 border border-[#fef08a]/75 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#064e55] bg-[#fef08a] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#086972] to-[#0d9488] text-[#fef9c3] border border-[#fb923c] shadow-sm font-bold',
                catInactive: 'text-[#0f5c63] hover:text-[#086972] hover:bg-white border border-transparent',
                closedCard: 'border-[#0d9488]/25 bg-[#f0fdfa] hover:bg-[#ccfbf1]/60',
                closedTitle: 'text-[#086972]',
                closedSub: 'text-[#0d9488]',
                closedChip: 'bg-white border-[#fb923c]/35 text-[#134e4a]',
                closedChipVal: 'text-[#086972]',
                cnd3Card: 'bg-[#fff7ed] border-[#ea580c]/35 text-[#c2410c]',
                cnd2Card: 'bg-[#fefce8] border-[#eab308]/45 text-[#a16207]',
                cndTitle: 'text-[#0f2f33]',
                shArrivedCard: 'bg-[#f0fdfa] border-[#0d9488]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#fefce8] border-[#f59e0b]/50',
                shArrivedBadge: 'text-[#086972] bg-[#ccfbf1] border-[#0d9488]/30',
                shOpenBadge: 'text-white bg-[#f97316] border-[#fef08a]',
                chartHeader: 'bg-gradient-to-r from-[#064e55] via-[#086972] to-[#0a7a85] border-[#fb923c]/55',
                chartTitle: 'text-[#fef08a]',
                chartSub: 'text-[#ccfbf1]',
                chartTotalBox: 'text-[#fef08a] border-[#fb923c]/55 bg-[#04393e]/75',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#fb923c]/30',
                chartLegendBox: 'bg-[#fffbf2] border-[#f59e0b]/35',
                legendSchedCard: 'text-[#086972] bg-[#f0fdfa] border-[#0d9488]/30',
                legendSchedLabel: 'text-[#0d9488]',
                legendSchedVal: 'text-[#064e55]',
                legendSchedSh: 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/45',
                legendSchedPct: 'bg-white text-[#086972] border-[#0d9488]/35',
                legendDelayCard: 'text-[#c2410c] bg-[#fff7ed] border-[#ea580c]/35',
                legendDelayLabel: 'text-[#ea580c]',
                legendDelayVal: 'text-[#9a3412]',
                legendDelaySh: 'bg-[#ffedd5] text-[#9a3412] border-[#ea580c]/35',
                legendDelayPct: 'bg-white text-[#c2410c] border-[#ea580c]/35',
                legendMeta: 'text-[#476b6d]',
                matrixPctCell: 'text-[#086972] bg-[#fef3c7] border-[#f59e0b]/40',
                matrixDelayRemark: 'text-white bg-[#ea580c]',
                matrixSchedRemark: 'text-white bg-[#0d9488]',
                matrixPeriodCell: 'text-[#086972] bg-[#ecfeff] border-[#0891b2]/30',
                matrixWppCell: 'text-[#0d9488] bg-[#f0fdfa] border-[#0d9488]/25',
                matrixOkLabel: 'text-[#086972] bg-[#f0fdfa] border-[#0d9488]/30',
                matrixOkCell: 'text-[#0f2f33] bg-white',
                matrixOkTotal: 'bg-[#ccfbf1] text-[#115e59]',
                matrixShLabel: 'text-[#c2410c] bg-[#fff7ed] border-[#ea580c]/30',
                matrixShCell: 'text-[#9a3412] bg-[#fffaf5]',
                matrixShTotal: 'bg-[#fed7aa] text-[#7c2d12]',
                matrixRiwLabel: 'text-[#a16207] bg-[#fefce8] border-[#eab308]/40',
                matrixRiwCell: 'text-[#854d0e] bg-[#fffef5]',
                matrixRiwTotal: 'bg-[#fef08a] text-[#422006]',
                matrixFooterSched: 'text-[#086972] bg-[#f0fdfa]',
                matrixFooterDelay: 'text-[#c2410c] bg-[#fff7ed]',
                matrixFooterPct: 'text-[#086972] bg-[#fef3c7]',
                matrixFooterPctVal: 'bg-[#f97316] text-white',
                matrixEmptyCell: 'bg-[#f8f7f2]',
                recapWrap: 'bg-white border-[#086972]/30',
                recapTh: 'bg-[#086972] text-[#fef08a] border-[#fb923c]/40',
                recapRow: 'border-[#d5ecea] hover:bg-[#f0fdfa]',
                recapText: 'text-[#0f2f33]',
                recapMuted: 'text-[#476b6d]'
            }
        },

        'season-fall': {
            id: 'season-fall',
            name: 'Autumn Maple',
            shortName: 'Fall',
            subtitle: 'Krem hangat panen, daun maple terakota, amber keemasan & kayu ek',
            badge: 'Season',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#5c2414', '#c8511b', '#d99220', '#fcf6ee'],
            chart: {
                plotBgTop: 'rgba(255, 253, 249, 0.96)',
                plotBgBottom: 'rgba(252, 241, 227, 0.84)',
                plotWatermark: 'rgba(180, 74, 24, 0.14)',
                plotWatermarkStyle: 'leaves',
                plotCorners: 'rgba(217, 146, 32, 0.62)',
                gridColor: 'rgba(92, 36, 20, 0.10)',
                borderColor: 'rgba(92, 36, 20, 0.34)',
                tickColor: '#5c2d19',
                tooltipBg: 'rgba(72, 27, 14, 0.96)',
                tooltipBorder: '#e0a23b',
                tooltipTitle: '#fde68a',
                tooltipBody: '#fff8ef',
                delayZoneBg: 'rgba(185, 28, 28, 0.09)',
                delayZoneHatch: 'rgba(185, 28, 28, 0.16)',
                delayDivider: '#b91c1c',
                delayLabel: '#991b1b',
                donutCenterBg: '#fffdf9',
                donutRingOuter: 'rgba(200, 81, 27, 0.78)',
                donutRingInner: 'rgba(77, 124, 79, 0.38)',
                donutRays: 'rgba(217, 146, 32, 0.45)',
                donutPctColor: '#5c2414',
                donutSubColor: '#7c5540',
                trendLine: '#4d7c4f',
                trendAreaTop: 'rgba(77, 124, 79, 0.24)',
                trendAreaBottom: 'rgba(252, 246, 238, 0.02)',
                trendRegression: '#c8511b',
                barTrend: '#5c2414',
                pointBg: '#fffdf9',
                pointBorder: '#c8511b',
                sliceBorder: '#fffdf9',
                sliceHoverBorder: '#d99220',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(92, 36, 20, 0.88)',
                series: {
                    sched: { fill: '#4d7c4f', border: '#355937' },
                    shOnsched: { fill: '#d99220', border: '#a36b10' },
                    delay: { fill: '#c8511b', border: '#94380f' },
                    shDelay: { fill: '#7f1d1d', border: '#591212' }
                },
                legendCaption: 'Autumn Sage = On-Sched • Harvest Amber = Potensi SH • Terracotta = Delay • Maple Crimson = Delay SH'
            },
            export: {
                bg: '#fcf6ee',
                border: '#c8511b',
                title: '#5c2414',
                subtitle: '#7c5540',
                thBg: '#5c2414',
                thText: '#fde68a',
                bodyText: '#33170d',
                tableBg: '#ffffff',
                cellBorder: '#e8d5c2'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f6dfd0] hover:text-white hover:bg-[#7a341e]/75 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#7a341e]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fdba74] hover:text-white hover:bg-[#7a341e]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#d96126] to-[#b44312] text-white shadow-md border border-[#fde68a]/75 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#e5a93b] to-[#bc7e15] text-[#33170d] shadow-md border border-[#fef3c7] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#5d9360] to-[#3f6b42] text-white shadow-md border border-[#bbf7d0]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fde68a] bg-[#3f160a] hover:bg-[#6e2c18] border border-[#d99220]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-gradient-to-r from-[#c8511b] to-[#9a3810] hover:brightness-110 border border-[#fde68a]/75 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#45180b] bg-[#fde68a] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#5c2414] to-[#8a351c] text-[#fde68a] border border-[#d99220] shadow-sm font-bold',
                catInactive: 'text-[#6e341c] hover:text-[#5c2414] hover:bg-white border border-transparent',
                closedCard: 'border-[#4d7c4f]/28 bg-[#f2f7f1] hover:bg-[#e5f0e4]',
                closedTitle: 'text-[#355937]',
                closedSub: 'text-[#4d7c4f]',
                closedChip: 'bg-white border-[#d99220]/40 text-[#5c2d19]',
                closedChipVal: 'text-[#5c2414]',
                cnd3Card: 'bg-[#fdf2ee] border-[#c8511b]/38 text-[#9a3810]',
                cnd2Card: 'bg-[#fef7e6] border-[#d99220]/48 text-[#925d0c]',
                cndTitle: 'text-[#33170d]',
                shArrivedCard: 'bg-[#f4f7f3] border-[#4d7c4f]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#fef5e2] border-[#d99220]/55',
                shArrivedBadge: 'text-[#355937] bg-[#e5f0e4] border-[#4d7c4f]/30',
                shOpenBadge: 'text-white bg-[#c8511b] border-[#fde68a]',
                chartHeader: 'bg-gradient-to-r from-[#45190d] via-[#6b2b18] to-[#4e1d0f] border-[#d99220]/55',
                chartTitle: 'text-[#fde68a]',
                chartSub: 'text-[#f3d9c6]',
                chartTotalBox: 'text-[#fde68a] border-[#d99220]/55 bg-[#2e0f07]/75',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#d99220]/30',
                chartLegendBox: 'bg-[#fcf6ee] border-[#d99220]/40',
                legendSchedCard: 'text-[#355937] bg-[#f1f7f0] border-[#4d7c4f]/32',
                legendSchedLabel: 'text-[#4d7c4f]',
                legendSchedVal: 'text-[#254027]',
                legendSchedSh: 'bg-[#faebd0] text-[#8a570a] border-[#d99220]/48',
                legendSchedPct: 'bg-white text-[#355937] border-[#4d7c4f]/35',
                legendDelayCard: 'text-[#9a3810] bg-[#fdf1eb] border-[#c8511b]/35',
                legendDelayLabel: 'text-[#c8511b]',
                legendDelayVal: 'text-[#6e2408]',
                legendDelaySh: 'bg-[#fad8c8] text-[#8a2e0b] border-[#c8511b]/38',
                legendDelayPct: 'bg-white text-[#9a3810] border-[#c8511b]/38',
                legendMeta: 'text-[#7c5540]',
                matrixPctCell: 'text-[#5c2414] bg-[#faebd0] border-[#d99220]/45',
                matrixDelayRemark: 'text-white bg-[#c8511b]',
                matrixSchedRemark: 'text-white bg-[#4d7c4f]',
                matrixPeriodCell: 'text-[#5c2414] bg-[#f8ece0] border-[#c8511b]/28',
                matrixWppCell: 'text-[#4d7c4f] bg-[#f1f7f0] border-[#4d7c4f]/25',
                matrixOkLabel: 'text-[#355937] bg-[#f1f7f0] border-[#4d7c4f]/30',
                matrixOkCell: 'text-[#33170d] bg-white',
                matrixOkTotal: 'bg-[#d9ebd7] text-[#254027]',
                matrixShLabel: 'text-[#9a3810] bg-[#fdf1eb] border-[#c8511b]/30',
                matrixShCell: 'text-[#7f2b0b] bg-[#fff8f5]',
                matrixShTotal: 'bg-[#f8d0bd] text-[#5c1e06]',
                matrixRiwLabel: 'text-[#8a570a] bg-[#fef5e2] border-[#d99220]/40',
                matrixRiwCell: 'text-[#734606] bg-[#fffcf4]',
                matrixRiwTotal: 'bg-[#f6dca3] text-[#452803]',
                matrixFooterSched: 'text-[#355937] bg-[#eff6ee]',
                matrixFooterDelay: 'text-[#9a3810] bg-[#fdf1eb]',
                matrixFooterPct: 'text-[#5c2414] bg-[#faebd0]',
                matrixFooterPctVal: 'bg-[#c8511b] text-white',
                matrixEmptyCell: 'bg-[#f7f2ec]',
                recapWrap: 'bg-white border-[#c8511b]/32',
                recapTh: 'bg-[#5c2414] text-[#fde68a] border-[#d99220]/42',
                recapRow: 'border-[#ead9ca] hover:bg-[#fbf3ea]',
                recapText: 'text-[#33170d]',
                recapMuted: 'text-[#7c5540]'
            }
        },

        'season-winter': {
            id: 'season-winter',
            name: 'Winter Frost',
            shortName: 'Winter',
            subtitle: 'Salju glasial biru es, langit arktik navy & kristal embun beku',
            badge: 'Season',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#132a4a', '#0284c7', '#7dd3fc', '#f2f7fc'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.96)',
                plotBgBottom: 'rgba(235, 245, 255, 0.85)',
                plotWatermark: 'rgba(2, 132, 199, 0.14)',
                plotWatermarkStyle: 'snowflakes',
                plotCorners: 'rgba(56, 189, 248, 0.65)',
                gridColor: 'rgba(19, 42, 74, 0.09)',
                borderColor: 'rgba(19, 42, 74, 0.30)',
                tickColor: '#1e3a5f',
                tooltipBg: 'rgba(15, 34, 62, 0.96)',
                tooltipBorder: '#7dd3fc',
                tooltipTitle: '#bae6fd',
                tooltipBody: '#f8fafc',
                delayZoneBg: 'rgba(190, 18, 60, 0.08)',
                delayZoneHatch: 'rgba(190, 18, 60, 0.14)',
                delayDivider: '#be123c',
                delayLabel: '#9f1239',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(56, 189, 248, 0.78)',
                donutRingInner: 'rgba(19, 42, 74, 0.34)',
                donutRays: 'rgba(125, 211, 252, 0.50)',
                donutPctColor: '#132a4a',
                donutSubColor: '#4c6584',
                trendLine: '#0284c7',
                trendAreaTop: 'rgba(2, 132, 199, 0.24)',
                trendAreaBottom: 'rgba(242, 247, 252, 0.02)',
                trendRegression: '#6366f1',
                barTrend: '#132a4a',
                pointBg: '#ffffff',
                pointBorder: '#0284c7',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#38bdf8',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(19, 42, 74, 0.88)',
                series: {
                    sched: { fill: '#0284c7', border: '#0369a1' },
                    shOnsched: { fill: '#6366f1', border: '#4338ca' },
                    delay: { fill: '#be123c', border: '#881337' },
                    shDelay: { fill: '#4c1d95', border: '#2e1065' }
                },
                legendCaption: 'Glacier Blue = On-Sched • Aurora Indigo = Potensi SH • Winter Berry = Delay • Deep Frost = Delay SH'
            },
            export: {
                bg: '#f2f7fc',
                border: '#0284c7',
                title: '#132a4a',
                subtitle: '#4c6584',
                thBg: '#132a4a',
                thText: '#bae6fd',
                bodyText: '#0f1f38',
                tableBg: '#ffffff',
                cellBorder: '#cfe0f0'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#dbeafe] hover:text-white hover:bg-[#1e3f6e]/75 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#c7d2fe] hover:text-white hover:bg-[#1e3f6e]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#7dd3fc] hover:text-white hover:bg-[#1e3f6e]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white shadow-md border border-[#bae6fd]/80 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#818cf8] to-[#4f46e5] text-white shadow-md border border-[#e0e7ff] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#7dd3fc] to-[#0ea5e9] text-[#0b1c36] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#bae6fd] bg-[#0b1c36] hover:bg-[#1b3a66] border border-[#7dd3fc]/50 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-gradient-to-r from-[#0284c7] to-[#0369a1] hover:brightness-110 border border-[#bae6fd]/75 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#0b1c36] bg-[#bae6fd] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#132a4a] to-[#1e467a] text-[#bae6fd] border border-[#38bdf8] shadow-sm font-bold',
                catInactive: 'text-[#1e3a5f] hover:text-[#132a4a] hover:bg-white border border-transparent',
                closedCard: 'border-[#0284c7]/25 bg-[#f0f9ff] hover:bg-[#e0f2fe]',
                closedTitle: 'text-[#0c4a6e]',
                closedSub: 'text-[#0284c7]',
                closedChip: 'bg-white border-[#7dd3fc]/50 text-[#1e3a5f]',
                closedChipVal: 'text-[#132a4a]',
                cnd3Card: 'bg-[#fff1f4] border-[#be123c]/32 text-[#9f1239]',
                cnd2Card: 'bg-[#eef2ff] border-[#6366f1]/40 text-[#4338ca]',
                cndTitle: 'text-[#0f1f38]',
                shArrivedCard: 'bg-[#f0f9ff] border-[#0284c7]/25 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#eef2ff] border-[#6366f1]/48',
                shArrivedBadge: 'text-[#0c4a6e] bg-[#e0f2fe] border-[#0284c7]/30',
                shOpenBadge: 'text-white bg-[#4f46e5] border-[#c7d2fe]',
                chartHeader: 'bg-gradient-to-r from-[#0d1f3a] via-[#16345c] to-[#11294a] border-[#7dd3fc]/50',
                chartTitle: 'text-[#e0f2fe]',
                chartSub: 'text-[#bae6fd]',
                chartTotalBox: 'text-[#e0f2fe] border-[#7dd3fc]/50 bg-[#081529]/75',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#38bdf8]/28',
                chartLegendBox: 'bg-[#f2f7fc] border-[#7dd3fc]/45',
                legendSchedCard: 'text-[#0c4a6e] bg-[#f0f9ff] border-[#0284c7]/30',
                legendSchedLabel: 'text-[#0284c7]',
                legendSchedVal: 'text-[#082f49]',
                legendSchedSh: 'bg-[#e0e7ff] text-[#3730a3] border-[#6366f1]/42',
                legendSchedPct: 'bg-white text-[#0c4a6e] border-[#0284c7]/35',
                legendDelayCard: 'text-[#9f1239] bg-[#fff1f4] border-[#be123c]/32',
                legendDelayLabel: 'text-[#be123c]',
                legendDelayVal: 'text-[#881337]',
                legendDelaySh: 'bg-[#ede9fe] text-[#5b21b6] border-[#7c3aed]/35',
                legendDelayPct: 'bg-white text-[#9f1239] border-[#be123c]/35',
                legendMeta: 'text-[#4c6584]',
                matrixPctCell: 'text-[#132a4a] bg-[#e0f2fe] border-[#38bdf8]/45',
                matrixDelayRemark: 'text-white bg-[#be123c]',
                matrixSchedRemark: 'text-white bg-[#0284c7]',
                matrixPeriodCell: 'text-[#132a4a] bg-[#eaf4fc] border-[#0284c7]/28',
                matrixWppCell: 'text-[#0284c7] bg-[#f0f9ff] border-[#0284c7]/25',
                matrixOkLabel: 'text-[#0c4a6e] bg-[#f0f9ff] border-[#0284c7]/30',
                matrixOkCell: 'text-[#0f1f38] bg-white',
                matrixOkTotal: 'bg-[#bae6fd] text-[#0c4a6e]',
                matrixShLabel: 'text-[#9f1239] bg-[#fff1f4] border-[#be123c]/30',
                matrixShCell: 'text-[#881337] bg-[#fff8fa]',
                matrixShTotal: 'bg-[#fecdd3] text-[#881337]',
                matrixRiwLabel: 'text-[#3730a3] bg-[#eef2ff] border-[#6366f1]/40',
                matrixRiwCell: 'text-[#312e81] bg-[#f8faff]',
                matrixRiwTotal: 'bg-[#c7d2fe] text-[#1e1b4b]',
                matrixFooterSched: 'text-[#0c4a6e] bg-[#e8f5fe]',
                matrixFooterDelay: 'text-[#9f1239] bg-[#fff1f4]',
                matrixFooterPct: 'text-[#132a4a] bg-[#e0f2fe]',
                matrixFooterPctVal: 'bg-[#0284c7] text-white',
                matrixEmptyCell: 'bg-[#eff5fb]',
                recapWrap: 'bg-white border-[#0284c7]/32',
                recapTh: 'bg-[#132a4a] text-[#bae6fd] border-[#7dd3fc]/42',
                recapRow: 'border-[#d3e3f2] hover:bg-[#f0f9ff]',
                recapText: 'text-[#0f1f38]',
                recapMuted: 'text-[#4c6584]'
            }
        },

        'cute-duck': {
            id: 'cute-duck',
            name: 'Bebek Lucu (Quack Edition)',
            shortName: 'Bebek Lucu',
            subtitle: 'Kuning bebek ceria, paruh oranye, pipi merona & overlay grafis wajah bebek lucu',
            badge: 'Cute Duck',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            showDuckOverlays: true,
            swatches: ['#facc15', '#f97316', '#38bdf8', '#fffbeb'],
            chart: {
                plotBgTop: 'rgba(255, 254, 245, 0.97)',
                plotBgBottom: 'rgba(254, 243, 199, 0.86)',
                plotWatermark: 'rgba(234, 88, 12, 0.16)',
                plotWatermarkStyle: 'duckfaces',
                plotCorners: 'rgba(249, 115, 22, 0.72)',
                gridColor: 'rgba(146, 64, 14, 0.11)',
                borderColor: 'rgba(234, 88, 12, 0.38)',
                tickColor: '#78350f',
                tooltipBg: 'rgba(69, 26, 3, 0.96)',
                tooltipBorder: '#facc15',
                tooltipTitle: '#fef08a',
                tooltipBody: '#fffbeb',
                delayZoneBg: 'rgba(244, 63, 94, 0.10)',
                delayZoneHatch: 'rgba(249, 115, 22, 0.16)',
                delayDivider: '#e11d48',
                delayLabel: '#be123c',
                donutCenterBg: '#fffef7',
                donutRingOuter: 'rgba(250, 204, 21, 0.88)',
                donutRingInner: 'rgba(249, 115, 22, 0.42)',
                donutRays: 'rgba(251, 146, 60, 0.48)',
                donutPctColor: '#78350f',
                donutSubColor: '#b45309',
                trendLine: '#0284c7',
                trendAreaTop: 'rgba(56, 189, 248, 0.28)',
                trendAreaBottom: 'rgba(254, 249, 195, 0.04)',
                trendRegression: '#f97316',
                barTrend: '#78350f',
                pointBg: '#fef08a',
                pointBorder: '#ea580c',
                sliceBorder: '#fffbeb',
                sliceHoverBorder: '#f97316',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(120, 53, 15, 0.88)',
                series: {
                    sched: { fill: '#16a34a', border: '#15803d' },
                    shOnsched: { fill: '#f59e0b', border: '#b45309' },
                    delay: { fill: '#f97316', border: '#c2410c' },
                    shDelay: { fill: '#e11d48', border: '#9f1239' }
                },
                legendCaption: 'Sprout Green = On-Sched • Duckling Gold = Potensi SH • Duck Bill Orange = Delay • Rosy Cheek = Delay SH'
            },
            export: {
                bg: '#fffbeb',
                border: '#f97316',
                title: '#78350f',
                subtitle: '#b45309',
                thBg: '#f59e0b',
                thText: '#451a03',
                bodyText: '#451a03',
                tableBg: '#ffffff',
                cellBorder: '#fde68a'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#78350f] hover:text-[#451a03] hover:bg-[#fef08a]/80 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#9a3412] hover:text-[#451a03] hover:bg-[#fef08a]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#be123c] hover:text-[#451a03] hover:bg-[#fef08a]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#f97316] to-[#ea580c] text-white shadow-md border-2 border-[#fef08a] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-white shadow-md border-2 border-[#fef08a] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#fb7185] to-[#e11d48] text-white shadow-md border-2 border-[#fef08a] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#78350f] bg-[#fef08a] hover:bg-[#fde047] border-2 border-[#f59e0b] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-gradient-to-r from-[#f97316] to-[#ea580c] hover:brightness-105 border-2 border-[#fef08a] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#451a03] bg-[#fde047] border-2 border-[#ea580c] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#f97316] to-[#ea580c] text-white border-2 border-[#fde047] shadow-sm font-extrabold',
                catInactive: 'text-[#78350f] hover:text-[#451a03] hover:bg-[#fef9c3] border border-transparent font-bold',
                closedCard: 'border-[#16a34a]/35 bg-[#f0fdf4] hover:bg-[#dcfce7]',
                closedTitle: 'text-[#166534]',
                closedSub: 'text-[#15803d]',
                closedChip: 'bg-white border-[#facc15] text-[#78350f]',
                closedChipVal: 'text-[#ea580c]',
                cnd3Card: 'bg-[#fff1f2] border-[#fb7185]/50 text-[#be123c]',
                cnd2Card: 'bg-[#fffbeb] border-[#f59e0b]/55 text-[#b45309]',
                cndTitle: 'text-[#451a03]',
                shArrivedCard: 'bg-[#f0fdf4] border-[#22c55e]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fef9c3] border-[#f97316]/55',
                shArrivedBadge: 'text-[#166534] bg-[#dcfce7] border-[#22c55e]/40',
                shOpenBadge: 'text-white bg-[#f97316] border-[#fef08a]',
                chartHeader: 'bg-gradient-to-r from-[#fef08a] via-[#fde047] to-[#fed7aa] border-[#f97316]/55',
                chartTitle: 'text-[#78350f]',
                chartSub: 'text-[#9a3412]',
                chartTotalBox: 'text-[#78350f] border-[#f97316]/55 bg-white/90',
                chartTotalVal: 'text-[#ea580c]',
                chartDivider: 'bg-[#f97316]/30',
                chartLegendBox: 'bg-[#fffbeb] border-[#facc15]',
                legendSchedCard: 'text-[#166534] bg-[#f0fdf4] border-[#22c55e]/40',
                legendSchedLabel: 'text-[#15803d]',
                legendSchedVal: 'text-[#14532d]',
                legendSchedSh: 'bg-[#fef08a] text-[#854d0e] border-[#f59e0b]/50',
                legendSchedPct: 'bg-white text-[#166534] border-[#22c55e]/40',
                legendDelayCard: 'text-[#9a3412] bg-[#fff7ed] border-[#f97316]/45',
                legendDelayLabel: 'text-[#ea580c]',
                legendDelayVal: 'text-[#7c2d12]',
                legendDelaySh: 'bg-[#ffe4e6] text-[#9f1239] border-[#fb7185]/50',
                legendDelayPct: 'bg-white text-[#c2410c] border-[#f97316]/45',
                legendMeta: 'text-[#92400e]',
                matrixPctCell: 'text-[#78350f] bg-[#fef08a] border-[#f59e0b]/55',
                matrixDelayRemark: 'text-white bg-[#f97316]',
                matrixSchedRemark: 'text-white bg-[#16a34a]',
                matrixPeriodCell: 'text-[#78350f] bg-[#fef9c3] border-[#f59e0b]/40',
                matrixWppCell: 'text-[#15803d] bg-[#f0fdf4] border-[#22c55e]/35',
                matrixOkLabel: 'text-[#166534] bg-[#f0fdf4] border-[#22c55e]/35',
                matrixOkCell: 'text-[#451a03] bg-white',
                matrixOkTotal: 'bg-[#bbf7d0] text-[#14532d]',
                matrixShLabel: 'text-[#9a3412] bg-[#fff7ed] border-[#f97316]/40',
                matrixShCell: 'text-[#7c2d12] bg-[#fffaf5]',
                matrixShTotal: 'bg-[#fed7aa] text-[#7c2d12]',
                matrixRiwLabel: 'text-[#854d0e] bg-[#fef9c3] border-[#eab308]/50',
                matrixRiwCell: 'text-[#713f12] bg-[#fffef5]',
                matrixRiwTotal: 'bg-[#fef08a] text-[#451a03]',
                matrixFooterSched: 'text-[#166534] bg-[#dcfce7]',
                matrixFooterDelay: 'text-[#9a3412] bg-[#ffedd5]',
                matrixFooterPct: 'text-[#78350f] bg-[#fef08a]',
                matrixFooterPctVal: 'bg-[#f97316] text-white',
                matrixEmptyCell: 'bg-[#fffdf2]',
                recapWrap: 'bg-white border-[#f59e0b]/45',
                recapTh: 'bg-[#fde047] text-[#451a03] border-[#f97316]/45',
                recapRow: 'border-[#fde68a] hover:bg-[#fef9c3]/65',
                recapText: 'text-[#451a03]',
                recapMuted: 'text-[#92400e]'
            }
        },

        'minecraft': {
            id: 'minecraft',
            name: 'Minecraft (Voxel Craft)',
            shortName: 'Minecraft',
            subtitle: 'Blok piksel grass-block, batu cobblestone, papan oak & berlian diamond',
            badge: 'Voxel',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#5d8c32', '#79553a', '#4de2d1', '#262626'],
            chart: {
                plotBgTop: 'rgba(34, 34, 38, 0.96)',
                plotBgBottom: 'rgba(24, 24, 28, 0.96)',
                plotWatermark: 'rgba(93, 140, 50, 0.16)',
                plotWatermarkStyle: 'blocks',
                plotCorners: 'rgba(77, 226, 209, 0.72)',
                gridColor: 'rgba(255, 255, 255, 0.10)',
                borderColor: 'rgba(139, 139, 139, 0.55)',
                tickColor: '#e5e7eb',
                tooltipBg: 'rgba(16, 0, 16, 0.96)',
                tooltipBorder: '#5000ff',
                tooltipTitle: '#55ffff',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(185, 28, 28, 0.22)',
                delayZoneHatch: 'rgba(239, 68, 68, 0.18)',
                delayDivider: '#ff5555',
                delayLabel: '#ff7b7b',
                donutCenterBg: '#1e1e22',
                donutRingOuter: 'rgba(93, 140, 50, 0.85)',
                donutRingInner: 'rgba(77, 226, 209, 0.45)',
                donutRays: 'rgba(255, 215, 0, 0.4)',
                donutPctColor: '#55ffff',
                donutSubColor: '#c6c6c6',
                trendLine: '#55ff55',
                trendAreaTop: 'rgba(85, 255, 85, 0.26)',
                trendAreaBottom: 'rgba(24, 24, 28, 0.02)',
                trendRegression: '#55ffff',
                barTrend: '#ffff55',
                pointBg: '#1f1f24',
                pointBorder: '#55ffff',
                sliceBorder: '#16161a',
                sliceHoverBorder: '#ffff55',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(24, 24, 28, 0.88)',
                series: {
                    sched: { fill: '#5d8c32', border: '#87c440' },
                    shOnsched: { fill: '#f2b705', border: '#fde047' },
                    delay: { fill: '#c43b3b', border: '#ff6b6b' },
                    shDelay: { fill: '#7e22ce', border: '#c084fc' }
                },
                legendCaption: 'Emerald Grass = On-Sched • Gold Ingot = Potensi SH • Redstone = Delay • Obsidian Portal = Delay SH'
            },
            export: {
                bg: '#1e1e22',
                border: '#5d8c32',
                title: '#55ffff',
                subtitle: '#c6c6c6',
                thBg: '#3a3a40',
                thText: '#ffff55',
                bodyText: '#f3f4f6',
                tableBg: '#2b2b30',
                cellBorder: '#4b4b54'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-none text-xs font-mono font-bold transition text-[#e5e7eb] hover:text-[#ffff55] hover:bg-[#3f3f46] border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-none text-xs font-mono font-bold transition text-[#d8b4fe] hover:text-white hover:bg-[#3f3f46] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-none text-xs font-mono font-bold transition text-[#55ffff] hover:text-white hover:bg-[#3f3f46] border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-none text-xs font-mono font-extrabold transition bg-[#5d8c32] text-white border-2 border-[#87c440] shadow-md whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-none text-xs font-mono font-extrabold transition bg-[#7e22ce] text-[#f3e8ff] border-2 border-[#c084fc] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-none text-xs font-mono font-extrabold transition bg-[#0891b2] text-[#ecfeff] border-2 border-[#55ffff] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-none text-xs font-mono font-bold transition text-[#ffff55] bg-[#4a3525] hover:bg-[#5e4430] border-2 border-[#9a6b42] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-none text-xs font-mono font-extrabold transition text-white bg-[#5d8c32] hover:bg-[#6ea43c] border-2 border-[#a3e635] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-none text-xs font-mono font-extrabold transition text-[#111827] bg-[#55ffff] border-2 border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#5d8c32] text-white border-2 border-[#a3e635] shadow-sm font-mono font-extrabold rounded-none',
                catInactive: 'text-[#d4d4d8] hover:text-[#ffff55] hover:bg-[#3f3f46] border border-transparent font-mono font-bold rounded-none',
                closedCard: 'border-[#5d8c32] bg-[#1c2b18] hover:border-[#87c440]',
                closedTitle: 'text-[#d9f99d]',
                closedSub: 'text-[#86efac]',
                closedChip: 'bg-[#18181b] border-[#52525b] text-[#d4d4d8]',
                closedChipVal: 'text-[#55ffff]',
                cnd3Card: 'bg-[#361618] border-[#ef4444]/60 text-[#fca5a5]',
                cnd2Card: 'bg-[#332712] border-[#f59e0b]/60 text-[#fde047]',
                cndTitle: 'text-[#f4f4f5]',
                shArrivedCard: 'bg-[#1b2919] border-[#5d8c32]/60 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#362614] border-[#eab308]/70',
                shArrivedBadge: 'text-[#86efac] bg-[#14532d] border-[#4ade80]/50',
                shOpenBadge: 'text-white bg-[#b91c1c] border-[#fca5a5]',
                chartHeader: 'bg-[#38271a] border-[#79553a]',
                chartTitle: 'text-[#ffff55]',
                chartSub: 'text-[#d6c2b0]',
                chartTotalBox: 'text-[#55ffff] border-[#55ffff]/50 bg-[#18181b]',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#79553a]/55',
                chartLegendBox: 'bg-[#1f1f24] border-[#52525b]',
                legendSchedCard: 'text-[#86efac] bg-[#1a2e19] border-[#5d8c32]',
                legendSchedLabel: 'text-[#a3e635]',
                legendSchedVal: 'text-[#ecfccb]',
                legendSchedSh: 'bg-[#3b2f0e] text-[#fde047] border-[#eab308]/60',
                legendSchedPct: 'bg-[#18181b] text-[#55ffff] border-[#55ffff]/50',
                legendDelayCard: 'text-[#fca5a5] bg-[#361618] border-[#ef4444]/60',
                legendDelayLabel: 'text-[#f87171]',
                legendDelayVal: 'text-[#fee2e2]',
                legendDelaySh: 'bg-[#3b1554] text-[#e9d5ff] border-[#c084fc]/60',
                legendDelayPct: 'bg-[#18181b] text-[#fca5a5] border-[#ef4444]/60',
                legendMeta: 'text-[#a1a1aa]',
                matrixPctCell: 'text-[#55ffff] bg-[#1e293b] border-[#55ffff]/45',
                matrixDelayRemark: 'text-white bg-[#b91c1c]',
                matrixSchedRemark: 'text-white bg-[#4d7c2b]',
                matrixPeriodCell: 'text-[#fde68a] bg-[#38271a] border-[#79553a]',
                matrixWppCell: 'text-[#a3e635] bg-[#1e2d18] border-[#5d8c32]/60',
                matrixOkLabel: 'text-[#bbf7d0] bg-[#1c3318] border-[#5d8c32]',
                matrixOkCell: 'text-[#f4f4f5] bg-[#242429]',
                matrixOkTotal: 'bg-[#365314] text-[#ecfccb]',
                matrixShLabel: 'text-[#fecaca] bg-[#45181a] border-[#ef4444]/60',
                matrixShCell: 'text-[#fca5a5] bg-[#2c1719]',
                matrixShTotal: 'bg-[#7f1d1d] text-[#fee2e2]',
                matrixRiwLabel: 'text-[#fde047] bg-[#3f3112] border-[#eab308]/60',
                matrixRiwCell: 'text-[#fef08a] bg-[#2b2312]',
                matrixRiwTotal: 'bg-[#713f12] text-[#fef9c3]',
                matrixFooterSched: 'text-[#86efac] bg-[#1b3317]',
                matrixFooterDelay: 'text-[#fca5a5] bg-[#3f1619]',
                matrixFooterPct: 'text-[#55ffff] bg-[#1f2937]',
                matrixFooterPctVal: 'bg-[#5d8c32] text-white',
                matrixEmptyCell: 'bg-[#1b1b1f]',
                recapWrap: 'bg-[#242429] border-[#52525b]',
                recapTh: 'bg-[#38271a] text-[#ffff55] border-[#79553a]',
                recapRow: 'border-[#3f3f46] hover:bg-[#32323a]',
                recapText: 'text-[#f4f4f5]',
                recapMuted: 'text-[#a1a1aa]'
            }
        },

        'royal-burgundy': {
            id: 'royal-burgundy',
            name: 'Royal Burgundy (Velvet Gold)',
            shortName: 'Burgundy',
            subtitle: 'Beludru merah anggur bangsawan, emas sampanye & aksen ruby kerajaan',
            badge: 'Royal',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#4a0e1f', '#881337', '#e5c158', '#1b070d'],
            chart: {
                plotBgTop: 'rgba(34, 10, 18, 0.96)',
                plotBgBottom: 'rgba(20, 6, 11, 0.96)',
                plotWatermark: 'rgba(229, 193, 88, 0.14)',
                plotWatermarkStyle: 'diamonds',
                plotCorners: 'rgba(229, 193, 88, 0.72)',
                gridColor: 'rgba(229, 193, 88, 0.12)',
                borderColor: 'rgba(229, 193, 88, 0.34)',
                tickColor: '#f5dce3',
                tooltipBg: 'rgba(26, 7, 13, 0.97)',
                tooltipBorder: '#e5c158',
                tooltipTitle: '#f7df94',
                tooltipBody: '#fdf2f5',
                delayZoneBg: 'rgba(225, 29, 72, 0.22)',
                delayZoneHatch: 'rgba(229, 193, 88, 0.12)',
                delayDivider: '#fb7185',
                delayLabel: '#fda4af',
                donutCenterBg: '#240a13',
                donutRingOuter: 'rgba(229, 193, 88, 0.75)',
                donutRingInner: 'rgba(190, 18, 60, 0.45)',
                donutRays: 'rgba(247, 223, 148, 0.45)',
                donutPctColor: '#f7df94',
                donutSubColor: '#e0b8c5',
                trendLine: '#e5c158',
                trendAreaTop: 'rgba(229, 193, 88, 0.30)',
                trendAreaBottom: 'rgba(27, 7, 13, 0.02)',
                trendRegression: '#fb7185',
                barTrend: '#f7df94',
                pointBg: '#240a13',
                pointBorder: '#f7df94',
                sliceBorder: '#1c070e',
                sliceHoverBorder: '#f7df94',
                datalabelText: '#fff8fa',
                datalabelBg: 'rgba(32, 8, 16, 0.86)',
                series: {
                    sched: { fill: '#10b981', border: '#6ee7b7' },
                    shOnsched: { fill: '#d9a441', border: '#f7df94' },
                    delay: { fill: '#be123c', border: '#fda4af' },
                    shDelay: { fill: '#6b122b', border: '#f43f5e' }
                },
                legendCaption: 'Imperial Emerald = On-Sched • Champagne Gold = Potensi SH • Ruby Wine = Delay • Deep Velvet = Delay SH'
            },
            export: {
                bg: '#1c070e',
                border: '#e5c158',
                title: '#f7df94',
                subtitle: '#e0b8c5',
                thBg: '#4a0e1f',
                thText: '#f7df94',
                bodyText: '#fdf2f5',
                tableBg: '#2a0b15',
                cellBorder: 'rgba(229, 193, 88, 0.32)'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f2cdd7] hover:text-[#f7df94] hover:bg-[#5e1429]/70 border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f5d0fe] hover:text-white hover:bg-[#5e1429]/70 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#5e1429]/70 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#2a0711] bg-gradient-to-r from-[#c79a2e] via-[#f7df94] to-[#c79a2e] border border-[#fff5cf] shadow-md whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#581c87] text-[#f3e8ff] border border-[#d8b4fe]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#9f1239] text-[#ffe4e6] border border-[#fda4af]/70 flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#f7df94] bg-[#3a0b19] hover:bg-[#591227] border border-[#e5c158]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#2a0711] bg-gradient-to-r from-[#c79a2e] via-[#f7df94] to-[#c79a2e] hover:brightness-110 border border-[#fff5cf] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#2a0711] bg-[#f7df94] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#c79a2e] via-[#f7df94] to-[#c79a2e] text-[#2a0711] border border-[#fff5cf] shadow-sm font-extrabold',
                catInactive: 'text-[#f2cdd7] hover:text-[#f7df94] hover:bg-[#4a0e1f] border border-transparent',
                closedCard: 'border-[#34d399]/35 bg-[#122a22] hover:border-[#34d399]/75',
                closedTitle: 'text-[#ecfdf5]',
                closedSub: 'text-[#6ee7b7]',
                closedChip: 'bg-[#1c070e]/85 border-[#e5c158]/30 text-[#e0b8c5]',
                closedChipVal: 'text-[#f7df94]',
                cnd3Card: 'bg-[#3f0c1d] border-[#fb7185]/45 text-[#fda4af]',
                cnd2Card: 'bg-[#38230f] border-[#e5c158]/45 text-[#fde68a]',
                cndTitle: 'text-[#fdf2f5]',
                shArrivedCard: 'bg-[#1e1017] border-[#e5c158]/25 opacity-75 hover:opacity-100',
                shOpenCard: 'bg-[#3d171f] border-[#e5c158]/55',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#113d2e] border-[#34d399]/40',
                shOpenBadge: 'text-[#2a0711] bg-[#f7df94] border-white',
                chartHeader: 'bg-gradient-to-r from-[#380b18] via-[#591227] to-[#380b18] border-[#e5c158]/45',
                chartTitle: 'text-[#f7df94]',
                chartSub: 'text-[#e8c3ce]',
                chartTotalBox: 'text-[#f7df94] border-[#e5c158]/50 bg-[#1c070e]/80',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#e5c158]/28',
                chartLegendBox: 'bg-[#240a13] border-[#e5c158]/35',
                legendSchedCard: 'text-[#6ee7b7] bg-[#112d23] border-[#34d399]/40',
                legendSchedLabel: 'text-[#a7f3d0]',
                legendSchedVal: 'text-[#ecfdf5]',
                legendSchedSh: 'bg-[#3f2c0d] text-[#f7df94] border-[#e5c158]/48',
                legendSchedPct: 'bg-[#1c070e] text-[#f7df94] border-[#e5c158]/45',
                legendDelayCard: 'text-[#fda4af] bg-[#3f0c1d] border-[#fb7185]/45',
                legendDelayLabel: 'text-[#fecdd3]',
                legendDelayVal: 'text-[#fff1f2]',
                legendDelaySh: 'bg-[#5c1129] text-[#f7df94] border-[#fb7185]/45',
                legendDelayPct: 'bg-[#1c070e] text-[#fda4af] border-[#fb7185]/45',
                legendMeta: 'text-[#d4a5b4]',
                matrixPctCell: 'text-[#f7df94] bg-[#2e0b16] border-[#e5c158]/40',
                matrixDelayRemark: 'text-white bg-[#be123c]',
                matrixSchedRemark: 'text-white bg-[#059669]',
                matrixPeriodCell: 'text-[#f2cdd7] bg-[#380d1b] border-[#e5c158]/30',
                matrixWppCell: 'text-[#f7df94] bg-[#4a1023] border-[#e5c158]/32',
                matrixOkLabel: 'text-[#d1fae5] bg-[#12382b] border-[#34d399]/40',
                matrixOkCell: 'text-[#fdf2f5] bg-[#240b13]',
                matrixOkTotal: 'bg-[#16523d] text-[#ecfdf5]',
                matrixShLabel: 'text-[#fecdd3] bg-[#591228] border-[#fb7185]/45',
                matrixShCell: 'text-[#fda4af] bg-[#380c19]',
                matrixShTotal: 'bg-[#881337] text-[#ffe4e6]',
                matrixRiwLabel: 'text-[#fde68a] bg-[#452e0f] border-[#e5c158]/45',
                matrixRiwCell: 'text-[#f7df94] bg-[#2e1e0c]',
                matrixRiwTotal: 'bg-[#6b4714] text-[#fef3c7]',
                matrixFooterSched: 'text-[#6ee7b7] bg-[#123026]',
                matrixFooterDelay: 'text-[#fda4af] bg-[#4a0e20]',
                matrixFooterPct: 'text-[#f7df94] bg-[#3a0c1b]',
                matrixFooterPctVal: 'bg-[#c79a2e] text-[#2a0711]',
                matrixEmptyCell: 'bg-[#1e0810]',
                recapWrap: 'bg-[#240a13] border-[#e5c158]/32',
                recapTh: 'bg-[#4a0e1f] text-[#f7df94] border-[#e5c158]/40',
                recapRow: 'border-[#e5c158]/18 hover:bg-[#3d0e1c]',
                recapText: 'text-[#fdf2f5]',
                recapMuted: 'text-[#d4a5b4]'
            }
        },

        'sakura-blossom': {
            id: 'sakura-blossom',
            name: 'Sakura Blossom (Hanami)',
            shortName: 'Sakura',
            subtitle: 'Kelopak bunga sakura merah muda lembut, krem hanami & ranting plum Jepang',
            badge: 'Floral',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#f472b6', '#be185d', '#fbcfe8', '#fff7fa'],
            chart: {
                plotBgTop: 'rgba(255, 252, 254, 0.97)',
                plotBgBottom: 'rgba(252, 231, 243, 0.85)',
                plotWatermark: 'rgba(219, 39, 119, 0.16)',
                plotWatermarkStyle: 'petals',
                plotCorners: 'rgba(244, 114, 182, 0.72)',
                gridColor: 'rgba(157, 23, 77, 0.09)',
                borderColor: 'rgba(219, 39, 119, 0.34)',
                tickColor: '#831843',
                tooltipBg: 'rgba(80, 7, 36, 0.96)',
                tooltipBorder: '#f9a8d4',
                tooltipTitle: '#fbcfe8',
                tooltipBody: '#fff5f9',
                delayZoneBg: 'rgba(225, 29, 72, 0.09)',
                delayZoneHatch: 'rgba(244, 114, 182, 0.18)',
                delayDivider: '#e11d48',
                delayLabel: '#be123c',
                donutCenterBg: '#fffafc',
                donutRingOuter: 'rgba(244, 114, 182, 0.82)',
                donutRingInner: 'rgba(190, 24, 93, 0.35)',
                donutRays: 'rgba(249, 168, 212, 0.55)',
                donutPctColor: '#831843',
                donutSubColor: '#9d174d',
                trendLine: '#db2777',
                trendAreaTop: 'rgba(244, 114, 182, 0.30)',
                trendAreaBottom: 'rgba(255, 247, 250, 0.02)',
                trendRegression: '#10b981',
                barTrend: '#831843',
                pointBg: '#ffffff',
                pointBorder: '#db2777',
                sliceBorder: '#fffafc',
                sliceHoverBorder: '#f472b6',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(131, 24, 67, 0.88)',
                series: {
                    sched: { fill: '#22a06b', border: '#15803d' },
                    shOnsched: { fill: '#f59e0b', border: '#d97706' },
                    delay: { fill: '#ec4899', border: '#be185d' },
                    shDelay: { fill: '#9f1239', border: '#881337' }
                },
                legendCaption: 'Matcha Leaf = On-Sched • Golden Pollen = Potensi SH • Sakura Pink = Delay • Berry Plum = Delay SH'
            },
            export: {
                bg: '#fff7fa',
                border: '#f472b6',
                title: '#831843',
                subtitle: '#9d174d',
                thBg: '#be185d',
                thText: '#fce7f3',
                bodyText: '#4c0519',
                tableBg: '#ffffff',
                cellBorder: '#fbcfe8'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fce7f3] hover:text-white hover:bg-[#9d174d]/75 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f5d0fe] hover:text-white hover:bg-[#9d174d]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#9d174d]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#fbcfe8] to-[#f472b6] text-[#500724] shadow-md border border-white whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#e879f9] to-[#c026d3] text-white shadow-md border border-[#fae8ff] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#fb7185] to-[#e11d48] text-white shadow-md border border-[#ffe4e6] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fce7f3] bg-[#70123b] hover:bg-[#9d174d] border border-[#f9a8d4]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#500724] bg-gradient-to-r from-[#fce7f3] to-[#f9a8d4] hover:brightness-105 border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#500724] bg-[#fbcfe8] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#db2777] to-[#be185d] text-white border border-[#fbcfe8] shadow-sm font-bold',
                catInactive: 'text-[#831843] hover:text-[#500724] hover:bg-white border border-transparent',
                closedCard: 'border-[#22a06b]/30 bg-[#f0fdf7] hover:bg-[#dcfce7]',
                closedTitle: 'text-[#14532d]',
                closedSub: 'text-[#15803d]',
                closedChip: 'bg-white border-[#f9a8d4] text-[#831843]',
                closedChipVal: 'text-[#be185d]',
                cnd3Card: 'bg-[#fff1f2] border-[#f43f5e]/40 text-[#be123c]',
                cnd2Card: 'bg-[#fdf2f8] border-[#f472b6]/50 text-[#be185d]',
                cndTitle: 'text-[#500724]',
                shArrivedCard: 'bg-[#f0fdf7] border-[#22a06b]/30 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fce7f3] border-[#f472b6]/60',
                shArrivedBadge: 'text-[#166534] bg-[#dcfce7] border-[#22c55e]/35',
                shOpenBadge: 'text-white bg-[#db2777] border-[#fbcfe8]',
                chartHeader: 'bg-gradient-to-r from-[#9d174d] via-[#be185d] to-[#db2777] border-[#f9a8d4]/60',
                chartTitle: 'text-[#fff5f9]',
                chartSub: 'text-[#fbcfe8]',
                chartTotalBox: 'text-[#fce7f3] border-[#f9a8d4]/60 bg-[#500724]/65',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#f9a8d4]/40',
                chartLegendBox: 'bg-[#fff7fa] border-[#f9a8d4]',
                legendSchedCard: 'text-[#166534] bg-[#f0fdf7] border-[#22a06b]/35',
                legendSchedLabel: 'text-[#15803d]',
                legendSchedVal: 'text-[#14532d]',
                legendSchedSh: 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/45',
                legendSchedPct: 'bg-white text-[#166534] border-[#22a06b]/35',
                legendDelayCard: 'text-[#be185d] bg-[#fdf2f8] border-[#f472b6]/45',
                legendDelayLabel: 'text-[#db2777]',
                legendDelayVal: 'text-[#831843]',
                legendDelaySh: 'bg-[#ffe4e6] text-[#9f1239] border-[#fb7185]/45',
                legendDelayPct: 'bg-white text-[#be185d] border-[#f472b6]/45',
                legendMeta: 'text-[#9d174d]',
                matrixPctCell: 'text-[#831843] bg-[#fce7f3] border-[#f472b6]/45',
                matrixDelayRemark: 'text-white bg-[#db2777]',
                matrixSchedRemark: 'text-white bg-[#22a06b]',
                matrixPeriodCell: 'text-[#831843] bg-[#fdf2f8] border-[#f472b6]/35',
                matrixWppCell: 'text-[#15803d] bg-[#f0fdf7] border-[#22a06b]/30',
                matrixOkLabel: 'text-[#166534] bg-[#f0fdf7] border-[#22a06b]/30',
                matrixOkCell: 'text-[#500724] bg-white',
                matrixOkTotal: 'bg-[#bbf7d0] text-[#14532d]',
                matrixShLabel: 'text-[#be185d] bg-[#fdf2f8] border-[#f472b6]/35',
                matrixShCell: 'text-[#831843] bg-[#fff5fa]',
                matrixShTotal: 'bg-[#fbcfe8] text-[#831843]',
                matrixRiwLabel: 'text-[#92400e] bg-[#fffbeb] border-[#f59e0b]/40',
                matrixRiwCell: 'text-[#78350f] bg-[#fffef5]',
                matrixRiwTotal: 'bg-[#fde68a] text-[#451a03]',
                matrixFooterSched: 'text-[#166534] bg-[#dcfce7]',
                matrixFooterDelay: 'text-[#be185d] bg-[#fce7f3]',
                matrixFooterPct: 'text-[#831843] bg-[#fbcfe8]',
                matrixFooterPctVal: 'bg-[#db2777] text-white',
                matrixEmptyCell: 'bg-[#fff9fb]',
                recapWrap: 'bg-white border-[#f472b6]/40',
                recapTh: 'bg-[#be185d] text-[#fce7f3] border-[#f9a8d4]/45',
                recapRow: 'border-[#fbcfe8] hover:bg-[#fdf2f8]',
                recapText: 'text-[#500724]',
                recapMuted: 'text-[#9d174d]'
            }
        },

        'sunflower-bloom': {
            id: 'sunflower-bloom',
            name: 'Sunflower Bloom (Golden)',
            shortName: 'Sunflower',
            subtitle: 'Kelopak bunga matahari kuning cerah, cokelat biji hangat & daun hijau segar',
            badge: 'Floral',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#facc15', '#422006', '#16a34a', '#fffdf0'],
            chart: {
                plotBgTop: 'rgba(255, 254, 245, 0.97)',
                plotBgBottom: 'rgba(254, 249, 195, 0.85)',
                plotWatermark: 'rgba(202, 138, 4, 0.16)',
                plotWatermarkStyle: 'sunflowers',
                plotCorners: 'rgba(234, 179, 8, 0.78)',
                gridColor: 'rgba(66, 32, 6, 0.09)',
                borderColor: 'rgba(161, 98, 7, 0.36)',
                tickColor: '#422006',
                tooltipBg: 'rgba(54, 26, 6, 0.96)',
                tooltipBorder: '#facc15',
                tooltipTitle: '#fef08a',
                tooltipBody: '#fffef2',
                delayZoneBg: 'rgba(220, 38, 38, 0.08)',
                delayZoneHatch: 'rgba(217, 119, 6, 0.15)',
                delayDivider: '#c2410c',
                delayLabel: '#9a3412',
                donutCenterBg: '#fffef5',
                donutRingOuter: 'rgba(234, 179, 8, 0.85)',
                donutRingInner: 'rgba(22, 163, 74, 0.42)',
                donutRays: 'rgba(250, 204, 21, 0.55)',
                donutPctColor: '#422006',
                donutSubColor: '#854d0e',
                trendLine: '#15803d',
                trendAreaTop: 'rgba(22, 163, 74, 0.26)',
                trendAreaBottom: 'rgba(254, 249, 195, 0.03)',
                trendRegression: '#d97706',
                barTrend: '#422006',
                pointBg: '#fef08a',
                pointBorder: '#422006',
                sliceBorder: '#fffef5',
                sliceHoverBorder: '#eab308',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(66, 32, 6, 0.88)',
                series: {
                    sched: { fill: '#15803d', border: '#14532d' },
                    shOnsched: { fill: '#eab308', border: '#a16207' },
                    delay: { fill: '#d97706', border: '#92400e' },
                    shDelay: { fill: '#991b1b', border: '#7f1d1d' }
                },
                legendCaption: 'Meadow Leaf = On-Sched • Sun Petal = Potensi SH • Roasted Amber = Delay • Crimson Seed = Delay SH'
            },
            export: {
                bg: '#fffdf0',
                border: '#eab308',
                title: '#422006',
                subtitle: '#854d0e',
                thBg: '#422006',
                thText: '#fef08a',
                bodyText: '#422006',
                tableBg: '#ffffff',
                cellBorder: '#fde68a'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fef3c7] hover:text-white hover:bg-[#5c300c]/80 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#bbf7d0] hover:text-white hover:bg-[#5c300c]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde047] hover:text-white hover:bg-[#5c300c]/80 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#fde047] to-[#eab308] text-[#422006] shadow-md border border-[#fef9c3] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#22c55e] to-[#15803d] text-white shadow-md border border-[#bbf7d0] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#fb923c] to-[#ea580c] text-white shadow-md border border-[#ffedd5] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fef08a] bg-[#2e1604] hover:bg-[#5c300c] border border-[#facc15]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#422006] bg-gradient-to-r from-[#fde047] to-[#facc15] hover:brightness-105 border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#15803d] border border-[#bbf7d0] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#422006] to-[#713f12] text-[#fef08a] border border-[#facc15] shadow-sm font-bold',
                catInactive: 'text-[#713f12] hover:text-[#422006] hover:bg-white border border-transparent',
                closedCard: 'border-[#15803d]/30 bg-[#f0fdf4] hover:bg-[#dcfce7]',
                closedTitle: 'text-[#14532d]',
                closedSub: 'text-[#15803d]',
                closedChip: 'bg-white border-[#eab308]/55 text-[#713f12]',
                closedChipVal: 'text-[#422006]',
                cnd3Card: 'bg-[#fef2f2] border-[#dc2626]/38 text-[#991b1b]',
                cnd2Card: 'bg-[#fefce8] border-[#eab308]/55 text-[#854d0e]',
                cndTitle: 'text-[#422006]',
                shArrivedCard: 'bg-[#f0fdf4] border-[#15803d]/30 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fef9c3] border-[#eab308]/60',
                shArrivedBadge: 'text-[#166534] bg-[#dcfce7] border-[#22c55e]/35',
                shOpenBadge: 'text-[#422006] bg-[#facc15] border-[#a16207]',
                chartHeader: 'bg-gradient-to-r from-[#422006] via-[#66360e] to-[#422006] border-[#facc15]/60',
                chartTitle: 'text-[#fef08a]',
                chartSub: 'text-[#fde68a]',
                chartTotalBox: 'text-[#fef08a] border-[#facc15]/55 bg-[#291203]/80',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#facc15]/35',
                chartLegendBox: 'bg-[#fffdf0] border-[#eab308]/45',
                legendSchedCard: 'text-[#14532d] bg-[#f0fdf4] border-[#15803d]/35',
                legendSchedLabel: 'text-[#15803d]',
                legendSchedVal: 'text-[#14532d]',
                legendSchedSh: 'bg-[#fef08a] text-[#713f12] border-[#eab308]/50',
                legendSchedPct: 'bg-white text-[#15803d] border-[#15803d]/35',
                legendDelayCard: 'text-[#9a3412] bg-[#fff7ed] border-[#d97706]/40',
                legendDelayLabel: 'text-[#c2410c]',
                legendDelayVal: 'text-[#7c2d12]',
                legendDelaySh: 'bg-[#fee2e2] text-[#991b1b] border-[#ef4444]/40',
                legendDelayPct: 'bg-white text-[#9a3412] border-[#d97706]/40',
                legendMeta: 'text-[#854d0e]',
                matrixPctCell: 'text-[#422006] bg-[#fef08a] border-[#eab308]/55',
                matrixDelayRemark: 'text-white bg-[#c2410c]',
                matrixSchedRemark: 'text-white bg-[#15803d]',
                matrixPeriodCell: 'text-[#422006] bg-[#fef9c3] border-[#eab308]/40',
                matrixWppCell: 'text-[#15803d] bg-[#f0fdf4] border-[#15803d]/30',
                matrixOkLabel: 'text-[#14532d] bg-[#f0fdf4] border-[#15803d]/30',
                matrixOkCell: 'text-[#422006] bg-white',
                matrixOkTotal: 'bg-[#bbf7d0] text-[#14532d]',
                matrixShLabel: 'text-[#9a3412] bg-[#fff7ed] border-[#d97706]/35',
                matrixShCell: 'text-[#7c2d12] bg-[#fffaf5]',
                matrixShTotal: 'bg-[#fed7aa] text-[#7c2d12]',
                matrixRiwLabel: 'text-[#854d0e] bg-[#fefce8] border-[#eab308]/45',
                matrixRiwCell: 'text-[#713f12] bg-[#fffef5]',
                matrixRiwTotal: 'bg-[#fef08a] text-[#422006]',
                matrixFooterSched: 'text-[#14532d] bg-[#dcfce7]',
                matrixFooterDelay: 'text-[#9a3412] bg-[#ffedd5]',
                matrixFooterPct: 'text-[#422006] bg-[#fef08a]',
                matrixFooterPctVal: 'bg-[#eab308] text-[#422006]',
                matrixEmptyCell: 'bg-[#fffef4]',
                recapWrap: 'bg-white border-[#eab308]/45',
                recapTh: 'bg-[#422006] text-[#fef08a] border-[#facc15]/45',
                recapRow: 'border-[#fde68a] hover:bg-[#fefce8]',
                recapText: 'text-[#422006]',
                recapMuted: 'text-[#854d0e]'
            }
        },

        'klepon-cake': {
            id: 'klepon-cake',
            name: 'Klepon Cake (Pandan Gula Merah)',
            shortName: 'Klepon Cake',
            subtitle: 'Hijau pandan wangi, karamel gula merah pekat & taburan kelapa parut lembut',
            badge: 'Dessert',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#228b4e', '#8b4513', '#dcfce7', '#f7fdf8'],
            chart: {
                plotBgTop: 'rgba(250, 255, 251, 0.97)',
                plotBgBottom: 'rgba(220, 252, 231, 0.82)',
                plotWatermark: 'rgba(34, 139, 78, 0.16)',
                plotWatermarkStyle: 'klepon',
                plotCorners: 'rgba(139, 69, 19, 0.58)',
                gridColor: 'rgba(22, 101, 52, 0.09)',
                borderColor: 'rgba(34, 139, 78, 0.34)',
                tickColor: '#14532d',
                tooltipBg: 'rgba(67, 29, 9, 0.96)',
                tooltipBorder: '#86efac',
                tooltipTitle: '#bbf7d0',
                tooltipBody: '#f7fdf8',
                delayZoneBg: 'rgba(139, 69, 19, 0.10)',
                delayZoneHatch: 'rgba(180, 83, 9, 0.16)',
                delayDivider: '#9a3412',
                delayLabel: '#7c2d12',
                donutCenterBg: '#fbfffc',
                donutRingOuter: 'rgba(34, 139, 78, 0.80)',
                donutRingInner: 'rgba(139, 69, 19, 0.44)',
                donutRays: 'rgba(134, 239, 172, 0.52)',
                donutPctColor: '#14532d',
                donutSubColor: '#7c3f18',
                trendLine: '#228b4e',
                trendAreaTop: 'rgba(34, 139, 78, 0.28)',
                trendAreaBottom: 'rgba(247, 253, 248, 0.03)',
                trendRegression: '#8b4513',
                barTrend: '#5c2d12',
                pointBg: '#ffffff',
                pointBorder: '#8b4513',
                sliceBorder: '#fbfffc',
                sliceHoverBorder: '#228b4e',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(67, 29, 9, 0.88)',
                series: {
                    sched: { fill: '#228b4e', border: '#14532d' },
                    shOnsched: { fill: '#d97706', border: '#92400e' },
                    delay: { fill: '#8b4513', border: '#5c2d12' },
                    shDelay: { fill: '#9f1239', border: '#7f1d1d' }
                },
                legendCaption: 'Pandan Leaf = On-Sched • Palm Caramel = Potensi SH • Gula Merah = Delay • Deep Syrup = Delay SH'
            },
            export: {
                bg: '#f5fcf6',
                border: '#228b4e',
                title: '#14532d',
                subtitle: '#7c3f18',
                thBg: '#1e6f43',
                thText: '#f0fdf4',
                bodyText: '#1c2b21',
                tableBg: '#ffffff',
                cellBorder: '#bbf7d0'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#dcfce7] hover:text-white hover:bg-[#14532d]/75 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#14532d]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fed7aa] hover:text-white hover:bg-[#14532d]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-b from-[#a0522d] to-[#7c3f18] text-[#fffbeb] shadow-md border border-[#fde68a]/75 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#f59e0b] to-[#b45309] text-white shadow-md border border-[#fef3c7] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-b from-[#4ade80] to-[#16a34a] text-[#052e16] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fef3c7] bg-[#5c2d12] hover:bg-[#7c3f18] border border-[#fed7aa]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#fffbeb] bg-gradient-to-r from-[#8b4513] to-[#6b3410] hover:brightness-110 border border-[#fde68a]/80 flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#14532d] bg-[#dcfce7] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#228b4e] to-[#15803d] text-white border border-[#bbf7d0] shadow-sm font-bold',
                catInactive: 'text-[#14532d] hover:text-[#052e16] hover:bg-white border border-transparent',
                closedCard: 'border-[#228b4e]/32 bg-[#ecfdf3] hover:bg-[#dcfce7]',
                closedTitle: 'text-[#14532d]',
                closedSub: 'text-[#16a34a]',
                closedChip: 'bg-white border-[#86efac] text-[#14532d]',
                closedChipVal: 'text-[#7c3f18]',
                cnd3Card: 'bg-[#fdf2ee] border-[#9a3412]/40 text-[#7c2d12]',
                cnd2Card: 'bg-[#fef7e6] border-[#d97706]/45 text-[#92400e]',
                cndTitle: 'text-[#1c2b21]',
                shArrivedCard: 'bg-[#f0fdf4] border-[#228b4e]/30 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fdf4ea] border-[#8b4513]/50',
                shArrivedBadge: 'text-[#166534] bg-[#dcfce7] border-[#22c55e]/35',
                shOpenBadge: 'text-white bg-[#8b4513] border-[#fde68a]',
                chartHeader: 'bg-gradient-to-r from-[#14532d] via-[#1f7a44] to-[#166534] border-[#86efac]/55',
                chartTitle: 'text-[#f0fdf4]',
                chartSub: 'text-[#bbf7d0]',
                chartTotalBox: 'text-[#fef3c7] border-[#fde68a]/55 bg-[#5c2d12]/80',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#86efac]/35',
                chartLegendBox: 'bg-[#f5fcf6] border-[#86efac]',
                legendSchedCard: 'text-[#14532d] bg-[#ecfdf3] border-[#228b4e]/35',
                legendSchedLabel: 'text-[#16a34a]',
                legendSchedVal: 'text-[#052e16]',
                legendSchedSh: 'bg-[#fef3c7] text-[#92400e] border-[#d97706]/45',
                legendSchedPct: 'bg-white text-[#14532d] border-[#228b4e]/35',
                legendDelayCard: 'text-[#7c2d12] bg-[#fdf4ea] border-[#8b4513]/40',
                legendDelayLabel: 'text-[#8b4513]',
                legendDelayVal: 'text-[#431407]',
                legendDelaySh: 'bg-[#ffe4e6] text-[#9f1239] border-[#fb7185]/45',
                legendDelayPct: 'bg-white text-[#7c2d12] border-[#8b4513]/40',
                legendMeta: 'text-[#5c3d28]',
                matrixPctCell: 'text-[#14532d] bg-[#dcfce7] border-[#228b4e]/45',
                matrixDelayRemark: 'text-white bg-[#8b4513]',
                matrixSchedRemark: 'text-white bg-[#228b4e]',
                matrixPeriodCell: 'text-[#5c2d12] bg-[#fdf4ea] border-[#8b4513]/32',
                matrixWppCell: 'text-[#14532d] bg-[#ecfdf3] border-[#228b4e]/32',
                matrixOkLabel: 'text-[#14532d] bg-[#ecfdf3] border-[#228b4e]/32',
                matrixOkCell: 'text-[#1c2b21] bg-white',
                matrixOkTotal: 'bg-[#bbf7d0] text-[#052e16]',
                matrixShLabel: 'text-[#7c2d12] bg-[#fdf4ea] border-[#8b4513]/35',
                matrixShCell: 'text-[#5c2d12] bg-[#fffaf5]',
                matrixShTotal: 'bg-[#fed7aa] text-[#431407]',
                matrixRiwLabel: 'text-[#92400e] bg-[#fffbeb] border-[#d97706]/40',
                matrixRiwCell: 'text-[#78350f] bg-[#fffef5]',
                matrixRiwTotal: 'bg-[#fde68a] text-[#451a03]',
                matrixFooterSched: 'text-[#14532d] bg-[#dcfce7]',
                matrixFooterDelay: 'text-[#7c2d12] bg-[#ffedd5]',
                matrixFooterPct: 'text-[#14532d] bg-[#bbf7d0]',
                matrixFooterPctVal: 'bg-[#8b4513] text-white',
                matrixEmptyCell: 'bg-[#f6fbf7]',
                recapWrap: 'bg-white border-[#228b4e]/38',
                recapTh: 'bg-[#1e6f43] text-[#f0fdf4] border-[#86efac]/45',
                recapRow: 'border-[#d1fae5] hover:bg-[#ecfdf3]',
                recapText: 'text-[#1c2b21]',
                recapMuted: 'text-[#5c3d28]'
            }
        },

        'shining-diamond': {
            id: 'shining-diamond',
            name: 'Shining Diamond (Crystal)',
            shortName: 'Diamond',
            subtitle: 'Kilau berlian prisma kristal, putih platinum, cyan es & kilap safir mewah',
            badge: 'Crystal',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#e0f2fe', '#06b6d4', '#6366f1', '#ffffff'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.98)',
                plotBgBottom: 'rgba(224, 242, 254, 0.78)',
                plotWatermark: 'rgba(6, 182, 212, 0.17)',
                plotWatermarkStyle: 'diamonds',
                plotCorners: 'rgba(99, 102, 241, 0.68)',
                gridColor: 'rgba(14, 116, 144, 0.09)',
                borderColor: 'rgba(6, 182, 212, 0.38)',
                tickColor: '#1e3a5f',
                tooltipBg: 'rgba(15, 23, 42, 0.95)',
                tooltipBorder: '#67e8f9',
                tooltipTitle: '#a5f3fc',
                tooltipBody: '#f8fafc',
                delayZoneBg: 'rgba(225, 29, 72, 0.08)',
                delayZoneHatch: 'rgba(139, 92, 246, 0.14)',
                delayDivider: '#e11d48',
                delayLabel: '#be123c',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(6, 182, 212, 0.85)',
                donutRingInner: 'rgba(99, 102, 241, 0.45)',
                donutRays: 'rgba(103, 232, 249, 0.65)',
                donutPctColor: '#0f172a',
                donutSubColor: '#0e7490',
                trendLine: '#06b6d4',
                trendAreaTop: 'rgba(6, 182, 212, 0.28)',
                trendAreaBottom: 'rgba(224, 242, 254, 0.03)',
                trendRegression: '#8b5cf6',
                barTrend: '#0e7490',
                pointBg: '#ffffff',
                pointBorder: '#06b6d4',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#38bdf8',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(15, 23, 42, 0.84)',
                series: {
                    sched: { fill: '#06b6d4', border: '#0891b2' },
                    shOnsched: { fill: '#8b5cf6', border: '#6d28d9' },
                    delay: { fill: '#f43f5e', border: '#be123c' },
                    shDelay: { fill: '#4338ca', border: '#312e81' }
                },
                legendCaption: 'Diamond Cyan = On-Sched • Amethyst Prism = Potensi SH • Ruby Cut = Delay • Royal Sapphire = Delay SH'
            },
            export: {
                bg: '#f5faff',
                border: '#06b6d4',
                title: '#0f172a',
                subtitle: '#0e7490',
                thBg: '#0f2942',
                thText: '#a5f3fc',
                bodyText: '#0f172a',
                tableBg: '#ffffff',
                cellBorder: '#bae6fd'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#0f2942] hover:text-[#0891b2] hover:bg-white/85 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#4338ca] hover:text-[#312e81] hover:bg-white/85 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#be123c] hover:text-[#9f1239] hover:bg-white/85 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-r from-[#06b6d4] via-[#3b82f6] to-[#6366f1] text-white shadow-md border border-white whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-r from-[#8b5cf6] to-[#6366f1] text-white shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-r from-[#ec4899] to-[#8b5cf6] text-white shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#0e7490] bg-white/95 hover:bg-[#ecfeff] border border-[#67e8f9] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-gradient-to-r from-[#06b6d4] to-[#2563eb] hover:brightness-110 border border-[#cffafe] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#0f172a] bg-[#cffafe] border border-[#06b6d4] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#06b6d4] to-[#3b82f6] text-white border border-[#cffafe] shadow-sm font-bold',
                catInactive: 'text-[#0e7490] hover:text-[#0f172a] hover:bg-white border border-transparent',
                closedCard: 'border-[#06b6d4]/35 bg-[#ecfeff] hover:bg-[#cffafe]',
                closedTitle: 'text-[#155e75]',
                closedSub: 'text-[#0891b2]',
                closedChip: 'bg-white border-[#a5f3fc] text-[#0f2942]',
                closedChipVal: 'text-[#0284c7]',
                cnd3Card: 'bg-[#fff1f2] border-[#fb7185]/42 text-[#be123c]',
                cnd2Card: 'bg-[#f5f3ff] border-[#a78bfa]/50 text-[#5b21b6]',
                cndTitle: 'text-[#0f172a]',
                shArrivedCard: 'bg-[#ecfeff] border-[#06b6d4]/30 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#f5f3ff] border-[#8b5cf6]/50',
                shArrivedBadge: 'text-[#155e75] bg-[#cffafe] border-[#22d3ee]/45',
                shOpenBadge: 'text-white bg-[#6366f1] border-[#e0e7ff]',
                chartHeader: 'bg-gradient-to-r from-[#ecfeff] via-[#e0f2fe] to-[#ede9fe] border-[#67e8f9]/75',
                chartTitle: 'text-[#0f172a]',
                chartSub: 'text-[#0e7490]',
                chartTotalBox: 'text-[#0e7490] border-[#67e8f9] bg-white/95',
                chartTotalVal: 'text-[#2563eb]',
                chartDivider: 'bg-[#38bdf8]/35',
                chartLegendBox: 'bg-[#f8fcff] border-[#bae6fd]',
                legendSchedCard: 'text-[#155e75] bg-[#ecfeff] border-[#06b6d4]/40',
                legendSchedLabel: 'text-[#0891b2]',
                legendSchedVal: 'text-[#164e63]',
                legendSchedSh: 'bg-[#ede9fe] text-[#5b21b6] border-[#8b5cf6]/45',
                legendSchedPct: 'bg-white text-[#0891b2] border-[#06b6d4]/40',
                legendDelayCard: 'text-[#be123c] bg-[#fff1f2] border-[#fb7185]/40',
                legendDelayLabel: 'text-[#e11d48]',
                legendDelayVal: 'text-[#881337]',
                legendDelaySh: 'bg-[#e0e7ff] text-[#3730a3] border-[#6366f1]/45',
                legendDelayPct: 'bg-white text-[#be123c] border-[#fb7185]/40',
                legendMeta: 'text-[#475569]',
                matrixPctCell: 'text-[#0e7490] bg-[#ecfeff] border-[#22d3ee]/50',
                matrixDelayRemark: 'text-white bg-[#e11d48]',
                matrixSchedRemark: 'text-white bg-[#0891b2]',
                matrixPeriodCell: 'text-[#0f2942] bg-[#f0f9ff] border-[#38bdf8]/40',
                matrixWppCell: 'text-[#4338ca] bg-[#eef2ff] border-[#818cf8]/40',
                matrixOkLabel: 'text-[#155e75] bg-[#ecfeff] border-[#22d3ee]/40',
                matrixOkCell: 'text-[#0f172a] bg-white',
                matrixOkTotal: 'bg-[#cffafe] text-[#155e75]',
                matrixShLabel: 'text-[#be123c] bg-[#fff1f2] border-[#fb7185]/40',
                matrixShCell: 'text-[#881337] bg-[#fff8fa]',
                matrixShTotal: 'bg-[#fecdd3] text-[#881337]',
                matrixRiwLabel: 'text-[#5b21b6] bg-[#f5f3ff] border-[#a78bfa]/45',
                matrixRiwCell: 'text-[#4c1d95] bg-[#faf8ff]',
                matrixRiwTotal: 'bg-[#ddd6fe] text-[#3b0764]',
                matrixFooterSched: 'text-[#155e75] bg-[#ecfeff]',
                matrixFooterDelay: 'text-[#be123c] bg-[#fff1f2]',
                matrixFooterPct: 'text-[#0f2942] bg-[#e0f2fe]',
                matrixFooterPctVal: 'bg-[#06b6d4] text-white',
                matrixEmptyCell: 'bg-[#f8fbff]',
                recapWrap: 'bg-white border-[#38bdf8]/45',
                recapTh: 'bg-[#0f2942] text-[#a5f3fc] border-[#38bdf8]/45',
                recapRow: 'border-[#e0f2fe] hover:bg-[#ecfeff]',
                recapText: 'text-[#0f172a]',
                recapMuted: 'text-[#475569]'
            }
        },

        'bali-beach': {
            id: 'bali-beach',
            name: 'Bali Beach (Tropical Sunset)',
            shortName: 'Bali Beach',
            subtitle: 'Laut biru pirus Bali, pasir pantai hangat, senja koral & bunga kamboja',
            badge: 'Tropical',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#0891b2', '#f97316', '#fde68a', '#fffaf0'],
            chart: {
                plotBgTop: 'rgba(255, 252, 245, 0.97)',
                plotBgBottom: 'rgba(224, 247, 250, 0.80)',
                plotWatermark: 'rgba(8, 145, 178, 0.16)',
                plotWatermarkStyle: 'waves',
                plotCorners: 'rgba(249, 115, 22, 0.68)',
                gridColor: 'rgba(14, 116, 144, 0.09)',
                borderColor: 'rgba(8, 145, 178, 0.34)',
                tickColor: '#134e4a',
                tooltipBg: 'rgba(17, 58, 69, 0.96)',
                tooltipBorder: '#fb923c',
                tooltipTitle: '#fde68a',
                tooltipBody: '#fffaf0',
                delayZoneBg: 'rgba(249, 115, 22, 0.10)',
                delayZoneHatch: 'rgba(251, 113, 133, 0.15)',
                delayDivider: '#ea580c',
                delayLabel: '#c2410c',
                donutCenterBg: '#fffcf5',
                donutRingOuter: 'rgba(8, 145, 178, 0.82)',
                donutRingInner: 'rgba(249, 115, 22, 0.45)',
                donutRays: 'rgba(253, 224, 71, 0.55)',
                donutPctColor: '#0e7490',
                donutSubColor: '#c2410c',
                trendLine: '#0891b2',
                trendAreaTop: 'rgba(6, 182, 212, 0.28)',
                trendAreaBottom: 'rgba(255, 250, 240, 0.03)',
                trendRegression: '#f97316',
                barTrend: '#0e7490',
                pointBg: '#fef08a',
                pointBorder: '#f97316',
                sliceBorder: '#fffcf5',
                sliceHoverBorder: '#f97316',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(14, 116, 144, 0.88)',
                series: {
                    sched: { fill: '#0891b2', border: '#0e7490' },
                    shOnsched: { fill: '#f59e0b', border: '#d97706' },
                    delay: { fill: '#f97316', border: '#c2410c' },
                    shDelay: { fill: '#e11d48', border: '#9f1239' }
                },
                legendCaption: 'Bali Lagoon = On-Sched • Kamboja Gold = Potensi SH • Sunset Coral = Delay • Hibiscus Red = Delay SH'
            },
            export: {
                bg: '#fffaf0',
                border: '#0891b2',
                title: '#0e7490',
                subtitle: '#c2410c',
                thBg: '#0e7490',
                thText: '#fef08a',
                bodyText: '#13313a',
                tableBg: '#ffffff',
                cellBorder: '#bae6fd'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e0f2fe] hover:text-white hover:bg-[#155e75]/75 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fef08a] hover:text-white hover:bg-[#155e75]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fed7aa] hover:text-white hover:bg-[#155e75]/75 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-r from-[#fb923c] to-[#f97316] text-white shadow-md border border-[#fef08a] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-r from-[#facc15] to-[#eab308] text-[#422006] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-gradient-to-r from-[#fb7185] to-[#e11d48] text-white shadow-md border border-[#ffe4e6] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#fef08a] bg-[#0c4a6e] hover:bg-[#155e75] border border-[#67e8f9]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-gradient-to-r from-[#f97316] to-[#ea580c] hover:brightness-110 border border-[#fef08a] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#0e7490] bg-[#fef08a] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#0891b2] to-[#0e7490] text-[#fef08a] border border-[#67e8f9] shadow-sm font-bold',
                catInactive: 'text-[#0e7490] hover:text-[#164e63] hover:bg-white border border-transparent',
                closedCard: 'border-[#0891b2]/30 bg-[#ecfeff] hover:bg-[#cffafe]',
                closedTitle: 'text-[#155e75]',
                closedSub: 'text-[#0891b2]',
                closedChip: 'bg-white border-[#fed7aa] text-[#9a3412]',
                closedChipVal: 'text-[#0e7490]',
                cnd3Card: 'bg-[#fff1f2] border-[#fb7185]/42 text-[#be123c]',
                cnd2Card: 'bg-[#fff7ed] border-[#fb923c]/50 text-[#c2410c]',
                cndTitle: 'text-[#13313a]',
                shArrivedCard: 'bg-[#ecfeff] border-[#0891b2]/30 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fff7ed] border-[#f97316]/55',
                shArrivedBadge: 'text-[#155e75] bg-[#cffafe] border-[#22d3ee]/40',
                shOpenBadge: 'text-white bg-[#f97316] border-[#fef08a]',
                chartHeader: 'bg-gradient-to-r from-[#0e7490] via-[#0891b2] to-[#ea580c] border-[#fde68a]/65',
                chartTitle: 'text-[#fffbeb]',
                chartSub: 'text-[#cffafe]',
                chartTotalBox: 'text-[#fef08a] border-[#fde68a]/60 bg-[#083344]/75',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#fde68a]/40',
                chartLegendBox: 'bg-[#fffaf0] border-[#bae6fd]',
                legendSchedCard: 'text-[#155e75] bg-[#ecfeff] border-[#0891b2]/35',
                legendSchedLabel: 'text-[#0891b2]',
                legendSchedVal: 'text-[#164e63]',
                legendSchedSh: 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/45',
                legendSchedPct: 'bg-white text-[#0e7490] border-[#0891b2]/35',
                legendDelayCard: 'text-[#c2410c] bg-[#fff7ed] border-[#f97316]/40',
                legendDelayLabel: 'text-[#ea580c]',
                legendDelayVal: 'text-[#7c2d12]',
                legendDelaySh: 'bg-[#ffe4e6] text-[#9f1239] border-[#fb7185]/45',
                legendDelayPct: 'bg-white text-[#c2410c] border-[#f97316]/40',
                legendMeta: 'text-[#5c6f73]',
                matrixPctCell: 'text-[#0e7490] bg-[#fef3c7] border-[#f59e0b]/45',
                matrixDelayRemark: 'text-white bg-[#f97316]',
                matrixSchedRemark: 'text-white bg-[#0891b2]',
                matrixPeriodCell: 'text-[#0e7490] bg-[#ecfeff] border-[#0891b2]/35',
                matrixWppCell: 'text-[#c2410c] bg-[#fff7ed] border-[#fb923c]/35',
                matrixOkLabel: 'text-[#155e75] bg-[#ecfeff] border-[#0891b2]/35',
                matrixOkCell: 'text-[#13313a] bg-white',
                matrixOkTotal: 'bg-[#cffafe] text-[#155e75]',
                matrixShLabel: 'text-[#c2410c] bg-[#fff7ed] border-[#f97316]/35',
                matrixShCell: 'text-[#9a3412] bg-[#fffaf5]',
                matrixShTotal: 'bg-[#fed7aa] text-[#7c2d12]',
                matrixRiwLabel: 'text-[#92400e] bg-[#fefce8] border-[#eab308]/45',
                matrixRiwCell: 'text-[#78350f] bg-[#fffef5]',
                matrixRiwTotal: 'bg-[#fef08a] text-[#451a03]',
                matrixFooterSched: 'text-[#155e75] bg-[#ecfeff]',
                matrixFooterDelay: 'text-[#c2410c] bg-[#fff7ed]',
                matrixFooterPct: 'text-[#0e7490] bg-[#fef3c7]',
                matrixFooterPctVal: 'bg-[#f97316] text-white',
                matrixEmptyCell: 'bg-[#fffcf5]',
                recapWrap: 'bg-white border-[#0891b2]/38',
                recapTh: 'bg-[#0e7490] text-[#fef08a] border-[#fb923c]/45',
                recapRow: 'border-[#e0f2fe] hover:bg-[#ecfeff]',
                recapText: 'text-[#13313a]',
                recapMuted: 'text-[#5c6f73]'
            }
        },

        'whatsapp': {
            id: 'whatsapp',
            name: 'WhatsApp (Emerald Chat UI)',
            shortName: 'WhatsApp',
            subtitle: 'Hijau zamrud khas WhatsApp, gelembung mint & wallpaper obrolan klasik',
            badge: 'Brand UI',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#075E54', '#25D366', '#D9FDD3', '#EFEAE2'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.96)',
                plotBgBottom: 'rgba(239, 234, 226, 0.72)',
                plotWatermark: 'rgba(0, 168, 132, 0.14)',
                plotWatermarkStyle: 'chatbubbles',
                plotCorners: 'rgba(37, 211, 102, 0.65)',
                gridColor: 'rgba(17, 27, 33, 0.08)',
                borderColor: 'rgba(0, 168, 132, 0.34)',
                tickColor: '#111b21',
                tooltipBg: 'rgba(11, 20, 26, 0.96)',
                tooltipBorder: '#25D366',
                tooltipTitle: '#d9fdd3',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(234, 0, 56, 0.08)',
                delayZoneHatch: 'rgba(234, 0, 56, 0.14)',
                delayDivider: '#dc2626',
                delayLabel: '#b91c1c',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(0, 168, 132, 0.85)',
                donutRingInner: 'rgba(37, 211, 102, 0.45)',
                donutRays: 'rgba(52, 183, 241, 0.45)',
                donutPctColor: '#075E54',
                donutSubColor: '#008069',
                trendLine: '#008069',
                trendAreaTop: 'rgba(37, 211, 102, 0.28)',
                trendAreaBottom: 'rgba(217, 253, 211, 0.04)',
                trendRegression: '#34B7F1',
                barTrend: '#075E54',
                pointBg: '#d9fdd3',
                pointBorder: '#008069',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#075E54',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(7, 94, 84, 0.9)',
                series: {
                    sched: { fill: '#00A884', border: '#075E54' },
                    shOnsched: { fill: '#34B7F1', border: '#0284c7' },
                    delay: { fill: '#ef4444', border: '#b91c1c' },
                    shDelay: { fill: '#f59e0b', border: '#b45309' }
                },
                legendCaption: 'Emerald WA = On-Sched • Double-Tick Blue = Potensi SH • Crimson = Delay • Amber = Delay SH'
            },
            export: {
                bg: '#efeae2',
                border: '#008069',
                title: '#075E54',
                subtitle: '#54656f',
                thBg: '#075E54',
                thText: '#d9fdd3',
                bodyText: '#111b21',
                tableBg: '#ffffff',
                cellBorder: '#d1d7db'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#d9fdd3] hover:text-white hover:bg-[#005c4b] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#005c4b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#7dd3fc] hover:text-white hover:bg-[#005c4b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-[#25D366] text-[#0b141a] shadow-md border border-[#d9fdd3] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#f59e0b] text-[#111b21] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#34B7F1] text-[#0b141a] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#d9fdd3] bg-[#0b3d35] hover:bg-[#005c4b] border border-[#25D366]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#0b141a] bg-[#25D366] hover:bg-[#2be470] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#075E54] bg-[#d9fdd3] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#008069] text-white border border-[#25D366] shadow-sm font-bold',
                catInactive: 'text-[#54656f] hover:text-[#075E54] hover:bg-white border border-transparent',
                closedCard: 'border-[#00a884]/35 bg-[#e7fce3] hover:bg-[#d9fdd3]',
                closedTitle: 'text-[#075E54]',
                closedSub: 'text-[#008069]',
                closedChip: 'bg-white border-[#86efac] text-[#111b21]',
                closedChipVal: 'text-[#008069]',
                cnd3Card: 'bg-[#fff1f2] border-[#fca5a5] text-[#b91c1c]',
                cnd2Card: 'bg-[#fffbeb] border-[#fcd34d] text-[#b45309]',
                cndTitle: 'text-[#111b21]',
                shArrivedCard: 'bg-[#e7fce3] border-[#00a884]/30 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fffbeb] border-[#f59e0b]/50',
                shArrivedBadge: 'text-[#075E54] bg-[#d9fdd3] border-[#25D366]/50',
                shOpenBadge: 'text-[#78350f] bg-[#fde68a] border-[#f59e0b]',
                chartHeader: 'bg-gradient-to-r from-[#075E54] to-[#008069] border-[#25D366]/55',
                chartTitle: 'text-white',
                chartSub: 'text-[#d9fdd3]',
                chartTotalBox: 'text-[#d9fdd3] border-[#25D366]/65 bg-[#0b141a]/40',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#25D366]/35',
                chartLegendBox: 'bg-[#f7f5f0] border-[#d1d7db]',
                legendSchedCard: 'text-[#075E54] bg-[#e7fce3] border-[#00a884]/40',
                legendSchedLabel: 'text-[#008069]',
                legendSchedVal: 'text-[#075E54]',
                legendSchedSh: 'bg-[#e0f2fe] text-[#0369a1] border-[#38bdf8]/45',
                legendSchedPct: 'bg-white text-[#075E54] border-[#00a884]/40',
                legendDelayCard: 'text-[#b91c1c] bg-[#fff1f2] border-[#fca5a5]',
                legendDelayLabel: 'text-[#dc2626]',
                legendDelayVal: 'text-[#7f1d1d]',
                legendDelaySh: 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/45',
                legendDelayPct: 'bg-white text-[#b91c1c] border-[#fca5a5]',
                legendMeta: 'text-[#54656f]',
                matrixPctCell: 'text-[#075E54] bg-[#d9fdd3] border-[#25D366]/45',
                matrixDelayRemark: 'text-white bg-[#dc2626]',
                matrixSchedRemark: 'text-white bg-[#008069]',
                matrixPeriodCell: 'text-[#075E54] bg-[#e7fce3] border-[#00a884]/35',
                matrixWppCell: 'text-[#0369a1] bg-[#e0f2fe] border-[#38bdf8]/40',
                matrixOkLabel: 'text-[#075E54] bg-[#e7fce3] border-[#00a884]/35',
                matrixOkCell: 'text-[#111b21] bg-white',
                matrixOkTotal: 'bg-[#d9fdd3] text-[#075E54]',
                matrixShLabel: 'text-[#b91c1c] bg-[#fff1f2] border-[#fca5a5]',
                matrixShCell: 'text-[#991b1b] bg-[#fff8f9]',
                matrixShTotal: 'bg-[#fecaca] text-[#7f1d1d]',
                matrixRiwLabel: 'text-[#0369a1] bg-[#e0f2fe] border-[#38bdf8]/40',
                matrixRiwCell: 'text-[#075985] bg-[#f0f9ff]',
                matrixRiwTotal: 'bg-[#bae6fd] text-[#0c4a6e]',
                matrixFooterSched: 'text-[#075E54] bg-[#e7fce3]',
                matrixFooterDelay: 'text-[#b91c1c] bg-[#fff1f2]',
                matrixFooterPct: 'text-[#075E54] bg-[#d9fdd3]',
                matrixFooterPctVal: 'bg-[#008069] text-white',
                matrixEmptyCell: 'bg-[#f7f5f0]',
                recapWrap: 'bg-white border-[#d1d7db]',
                recapTh: 'bg-[#075E54] text-[#d9fdd3] border-[#00a884]',
                recapRow: 'border-[#e9edef] hover:bg-[#e7fce3]',
                recapText: 'text-[#111b21]',
                recapMuted: 'text-[#54656f]'
            }
        },

        'facebook': {
            id: 'facebook',
            name: 'Facebook (Meta Blue UI)',
            shortName: 'Facebook',
            subtitle: 'Biru klasik Meta #1877F2, kartu feed bersih & aksen reaksi positif',
            badge: 'Brand UI',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#1877F2', '#E7F3FF', '#42B72A', '#F0F2F5'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.98)',
                plotBgBottom: 'rgba(240, 242, 245, 0.85)',
                plotWatermark: 'rgba(24, 119, 242, 0.12)',
                plotWatermarkStyle: 'thumbs',
                plotCorners: 'rgba(24, 119, 242, 0.65)',
                gridColor: 'rgba(28, 30, 33, 0.08)',
                borderColor: 'rgba(24, 119, 242, 0.34)',
                tickColor: '#1c1e21',
                tooltipBg: 'rgba(24, 25, 26, 0.96)',
                tooltipBorder: '#1877F2',
                tooltipTitle: '#93c5fd',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(240, 40, 73, 0.08)',
                delayZoneHatch: 'rgba(240, 40, 73, 0.14)',
                delayDivider: '#f02849',
                delayLabel: '#c81e3a',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(24, 119, 242, 0.85)',
                donutRingInner: 'rgba(66, 183, 42, 0.45)',
                donutRays: 'rgba(147, 197, 253, 0.5)',
                donutPctColor: '#1877F2',
                donutSubColor: '#36a420',
                trendLine: '#1877F2',
                trendAreaTop: 'rgba(24, 119, 242, 0.26)',
                trendAreaBottom: 'rgba(231, 243, 255, 0.04)',
                trendRegression: '#42B72A',
                barTrend: '#0f5ad1',
                pointBg: '#ffffff',
                pointBorder: '#1877F2',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#1877F2',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(24, 119, 242, 0.9)',
                series: {
                    sched: { fill: '#1877F2', border: '#145dbf' },
                    shOnsched: { fill: '#42B72A', border: '#2f941c' },
                    delay: { fill: '#f02849', border: '#be123c' },
                    shDelay: { fill: '#f59e0b', border: '#b45309' }
                },
                legendCaption: 'Meta Blue = On-Sched • FB Green = Potensi SH • Crimson = Delay • Amber = Delay SH'
            },
            export: {
                bg: '#f0f2f5',
                border: '#1877F2',
                title: '#1877F2',
                subtitle: '#65676b',
                thBg: '#1877F2',
                thText: '#ffffff',
                bodyText: '#1c1e21',
                tableBg: '#ffffff',
                cellBorder: '#dddfe2'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e7f3ff] hover:text-white hover:bg-[#145dbf] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fef08a] hover:text-white hover:bg-[#145dbf] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#bbf7d0] hover:text-white hover:bg-[#145dbf] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-white text-[#1877F2] shadow-md border border-[#93c5fd] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#facc15] text-[#1c1e21] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#42B72A] text-white shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-[#104ba3] hover:bg-[#145dbf] border border-[#93c5fd]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#42B72A] hover:bg-[#36a420] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#1877F2] bg-[#e7f3ff] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#1877F2] text-white border border-[#145dbf] shadow-sm font-bold',
                catInactive: 'text-[#65676b] hover:text-[#1877F2] hover:bg-white border border-transparent',
                closedCard: 'border-[#1877F2]/30 bg-[#e7f3ff] hover:bg-[#dbeafe]',
                closedTitle: 'text-[#145dbf]',
                closedSub: 'text-[#1877F2]',
                closedChip: 'bg-white border-[#bfdbfe] text-[#1c1e21]',
                closedChipVal: 'text-[#1877F2]',
                cnd3Card: 'bg-[#fff1f2] border-[#fda4af] text-[#be123c]',
                cnd2Card: 'bg-[#fffbeb] border-[#fcd34d] text-[#b45309]',
                cndTitle: 'text-[#1c1e21]',
                shArrivedCard: 'bg-[#f0fdf4] border-[#42B72A]/40 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fffbeb] border-[#f59e0b]/50',
                shArrivedBadge: 'text-[#166534] bg-[#dcfce7] border-[#42B72A]/45',
                shOpenBadge: 'text-[#92400e] bg-[#fef3c7] border-[#f59e0b]',
                chartHeader: 'bg-gradient-to-r from-[#1877F2] to-[#0f5ad1] border-[#93c5fd]/55',
                chartTitle: 'text-white',
                chartSub: 'text-[#dbeafe]',
                chartTotalBox: 'text-[#e7f3ff] border-white/40 bg-[#0c3c8c]/55',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-white/30',
                chartLegendBox: 'bg-[#f7f8fa] border-[#dddfe2]',
                legendSchedCard: 'text-[#145dbf] bg-[#e7f3ff] border-[#1877F2]/35',
                legendSchedLabel: 'text-[#1877F2]',
                legendSchedVal: 'text-[#1e3a8a]',
                legendSchedSh: 'bg-[#dcfce7] text-[#166534] border-[#42B72A]/45',
                legendSchedPct: 'bg-white text-[#1877F2] border-[#1877F2]/35',
                legendDelayCard: 'text-[#be123c] bg-[#fff1f2] border-[#fda4af]',
                legendDelayLabel: 'text-[#f02849]',
                legendDelayVal: 'text-[#881337]',
                legendDelaySh: 'bg-[#fef3c7] text-[#92400e] border-[#f59e0b]/45',
                legendDelayPct: 'bg-white text-[#be123c] border-[#fda4af]',
                legendMeta: 'text-[#65676b]',
                matrixPctCell: 'text-[#145dbf] bg-[#e7f3ff] border-[#1877F2]/35',
                matrixDelayRemark: 'text-white bg-[#f02849]',
                matrixSchedRemark: 'text-white bg-[#1877F2]',
                matrixPeriodCell: 'text-[#145dbf] bg-[#e7f3ff] border-[#93c5fd]',
                matrixWppCell: 'text-[#166534] bg-[#dcfce7] border-[#86efac]',
                matrixOkLabel: 'text-[#145dbf] bg-[#e7f3ff] border-[#93c5fd]',
                matrixOkCell: 'text-[#1c1e21] bg-white',
                matrixOkTotal: 'bg-[#dbeafe] text-[#1e40af]',
                matrixShLabel: 'text-[#be123c] bg-[#fff1f2] border-[#fda4af]',
                matrixShCell: 'text-[#881337] bg-[#fff8f9]',
                matrixShTotal: 'bg-[#fecdd3] text-[#881337]',
                matrixRiwLabel: 'text-[#166534] bg-[#f0fdf4] border-[#86efac]',
                matrixRiwCell: 'text-[#14532d] bg-[#f7fee7]',
                matrixRiwTotal: 'bg-[#bbf7d0] text-[#14532d]',
                matrixFooterSched: 'text-[#145dbf] bg-[#e7f3ff]',
                matrixFooterDelay: 'text-[#be123c] bg-[#fff1f2]',
                matrixFooterPct: 'text-[#145dbf] bg-[#dbeafe]',
                matrixFooterPctVal: 'bg-[#1877F2] text-white',
                matrixEmptyCell: 'bg-[#f7f8fa]',
                recapWrap: 'bg-white border-[#dddfe2]',
                recapTh: 'bg-[#1877F2] text-white border-[#60a5fa]',
                recapRow: 'border-[#ebedf0] hover:bg-[#e7f3ff]',
                recapText: 'text-[#1c1e21]',
                recapMuted: 'text-[#65676b]'
            }
        },

        'instagram': {
            id: 'instagram',
            name: 'Instagram (Story Gradient UI)',
            shortName: 'Instagram',
            subtitle: 'Gradasi ikonik IG Sunset (Ungu, Magenta & Amber) dengan feed galeri bersih',
            badge: 'Brand UI',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#833AB4', '#E1306C', '#F77737', '#FAFAFA'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.98)',
                plotBgBottom: 'rgba(253, 242, 248, 0.72)',
                plotWatermark: 'rgba(225, 48, 108, 0.13)',
                plotWatermarkStyle: 'camera',
                plotCorners: 'rgba(131, 58, 180, 0.62)',
                gridColor: 'rgba(38, 38, 38, 0.08)',
                borderColor: 'rgba(225, 48, 108, 0.34)',
                tickColor: '#262626',
                tooltipBg: 'rgba(38, 16, 48, 0.96)',
                tooltipBorder: '#E1306C',
                tooltipTitle: '#fbcfe8',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(237, 73, 86, 0.08)',
                delayZoneHatch: 'rgba(247, 119, 55, 0.14)',
                delayDivider: '#ed4956',
                delayLabel: '#be123c',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(225, 48, 108, 0.85)',
                donutRingInner: 'rgba(131, 58, 180, 0.45)',
                donutRays: 'rgba(253, 186, 116, 0.55)',
                donutPctColor: '#C13584',
                donutSubColor: '#833AB4',
                trendLine: '#C13584',
                trendAreaTop: 'rgba(225, 48, 108, 0.25)',
                trendAreaBottom: 'rgba(252, 231, 243, 0.04)',
                trendRegression: '#833AB4',
                barTrend: '#833AB4',
                pointBg: '#fdf2f8',
                pointBorder: '#E1306C',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#833AB4',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(193, 53, 132, 0.9)',
                series: {
                    sched: { fill: '#0095F6', border: '#0369a1' },
                    shOnsched: { fill: '#833AB4', border: '#6b21a8' },
                    delay: { fill: '#E1306C', border: '#be123c' },
                    shDelay: { fill: '#F77737', border: '#c2410c' }
                },
                legendCaption: 'IG Blue = On-Sched • Story Violet = Potensi SH • IG Pink = Delay • Sunset Orange = Delay SH'
            },
            export: {
                bg: '#fafafa',
                border: '#C13584',
                title: '#833AB4',
                subtitle: '#737373',
                thBg: '#C13584',
                thText: '#ffffff',
                bodyText: '#262626',
                tableBg: '#ffffff',
                cellBorder: '#fbcfe8'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-white/90 hover:text-white hover:bg-white/20 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fef08a] hover:text-white hover:bg-white/20 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#bae6fd] hover:text-white hover:bg-white/20 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-white text-[#C13584] shadow-md border border-[#fbcfe8] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#FCAF45] text-[#262626] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#0095F6] text-white shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-black/25 hover:bg-black/40 border border-white/40 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#0095F6] hover:bg-[#1877f2] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#833AB4] bg-[#fef08a] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] text-white border border-[#fbcfe8] shadow-sm font-bold',
                catInactive: 'text-[#737373] hover:text-[#C13584] hover:bg-white border border-transparent',
                closedCard: 'border-[#0095F6]/30 bg-[#f0f9ff] hover:bg-[#e0f2fe]',
                closedTitle: 'text-[#0369a1]',
                closedSub: 'text-[#0095F6]',
                closedChip: 'bg-white border-[#bae6fd] text-[#262626]',
                closedChipVal: 'text-[#0369a1]',
                cnd3Card: 'bg-[#fff1f2] border-[#f43f5e]/45 text-[#be123c]',
                cnd2Card: 'bg-[#fff7ed] border-[#fb923c]/50 text-[#c2410c]',
                cndTitle: 'text-[#262626]',
                shArrivedCard: 'bg-[#f5f3ff] border-[#833AB4]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fff7ed] border-[#F77737]/50',
                shArrivedBadge: 'text-[#6b21a8] bg-[#ede9fe] border-[#c4b5fd]',
                shOpenBadge: 'text-[#9a3412] bg-[#ffedd5] border-[#fdba74]',
                chartHeader: 'bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] border-[#fbcfe8]/65',
                chartTitle: 'text-white',
                chartSub: 'text-[#fdf2f8]',
                chartTotalBox: 'text-[#fef08a] border-white/45 bg-black/30',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-white/30',
                chartLegendBox: 'bg-[#fafafa] border-[#dbdbdb]',
                legendSchedCard: 'text-[#0369a1] bg-[#f0f9ff] border-[#0095F6]/35',
                legendSchedLabel: 'text-[#0095F6]',
                legendSchedVal: 'text-[#0c4a6e]',
                legendSchedSh: 'bg-[#f5f3ff] text-[#6b21a8] border-[#c4b5fd]',
                legendSchedPct: 'bg-white text-[#0369a1] border-[#0095F6]/35',
                legendDelayCard: 'text-[#be123c] bg-[#fdf2f8] border-[#E1306C]/35',
                legendDelayLabel: 'text-[#E1306C]',
                legendDelayVal: 'text-[#831843]',
                legendDelaySh: 'bg-[#fff7ed] text-[#c2410c] border-[#fdba74]',
                legendDelayPct: 'bg-white text-[#be123c] border-[#E1306C]/35',
                legendMeta: 'text-[#737373]',
                matrixPctCell: 'text-[#833AB4] bg-[#fdf2f8] border-[#f472b6]/40',
                matrixDelayRemark: 'text-white bg-[#E1306C]',
                matrixSchedRemark: 'text-white bg-[#0095F6]',
                matrixPeriodCell: 'text-[#0369a1] bg-[#f0f9ff] border-[#7dd3fc]',
                matrixWppCell: 'text-[#6b21a8] bg-[#f5f3ff] border-[#c4b5fd]',
                matrixOkLabel: 'text-[#0369a1] bg-[#f0f9ff] border-[#7dd3fc]',
                matrixOkCell: 'text-[#262626] bg-white',
                matrixOkTotal: 'bg-[#e0f2fe] text-[#0369a1]',
                matrixShLabel: 'text-[#be123c] bg-[#fdf2f8] border-[#f9a8d4]',
                matrixShCell: 'text-[#831843] bg-[#fff8fb]',
                matrixShTotal: 'bg-[#fbcfe8] text-[#831843]',
                matrixRiwLabel: 'text-[#6b21a8] bg-[#f5f3ff] border-[#c4b5fd]',
                matrixRiwCell: 'text-[#581c87] bg-[#faf5ff]',
                matrixRiwTotal: 'bg-[#ddd6fe] text-[#4c1d95]',
                matrixFooterSched: 'text-[#0369a1] bg-[#f0f9ff]',
                matrixFooterDelay: 'text-[#be123c] bg-[#fdf2f8]',
                matrixFooterPct: 'text-[#833AB4] bg-[#f5f3ff]',
                matrixFooterPctVal: 'bg-[#C13584] text-white',
                matrixEmptyCell: 'bg-[#fafafa]',
                recapWrap: 'bg-white border-[#dbdbdb]',
                recapTh: 'bg-[#833AB4] text-white border-[#f472b6]',
                recapRow: 'border-[#efefef] hover:bg-[#fdf2f8]',
                recapText: 'text-[#262626]',
                recapMuted: 'text-[#737373]'
            }
        },

        'snapchat': {
            id: 'snapchat',
            name: 'Snapchat (Snap Yellow UI)',
            shortName: 'Snapchat',
            subtitle: 'Kuning ikonik Snap #FFFC00, garis kontras tegas & aksen Bitmoji biru',
            badge: 'Brand UI',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#FFFC00', '#111111', '#0FADFF', '#FFFFFF'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.98)',
                plotBgBottom: 'rgba(255, 252, 0, 0.14)',
                plotWatermark: 'rgba(17, 17, 17, 0.10)',
                plotWatermarkStyle: 'snaps',
                plotCorners: 'rgba(17, 17, 17, 0.65)',
                gridColor: 'rgba(17, 17, 17, 0.09)',
                borderColor: 'rgba(17, 17, 17, 0.45)',
                tickColor: '#111111',
                tooltipBg: 'rgba(17, 17, 17, 0.96)',
                tooltipBorder: '#FFFC00',
                tooltipTitle: '#FFFC00',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(242, 60, 87, 0.09)',
                delayZoneHatch: 'rgba(242, 60, 87, 0.16)',
                delayDivider: '#e11d48',
                delayLabel: '#be123c',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(17, 17, 17, 0.85)',
                donutRingInner: 'rgba(15, 173, 255, 0.55)',
                donutRays: 'rgba(255, 252, 0, 0.75)',
                donutPctColor: '#111111',
                donutSubColor: '#0284c7',
                trendLine: '#0284c7',
                trendAreaTop: 'rgba(255, 252, 0, 0.38)',
                trendAreaBottom: 'rgba(255, 255, 255, 0.05)',
                trendRegression: '#111111',
                barTrend: '#111111',
                pointBg: '#FFFC00',
                pointBorder: '#111111',
                sliceBorder: '#111111',
                sliceHoverBorder: '#FFFC00',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(17, 17, 17, 0.9)',
                series: {
                    sched: { fill: '#0FADFF', border: '#0369a1' },
                    shOnsched: { fill: '#eab308', border: '#854d0e' },
                    delay: { fill: '#f23c57', border: '#9f1239' },
                    shDelay: { fill: '#9333ea', border: '#6b21a8' }
                },
                legendCaption: 'Snap Blue = On-Sched • Snap Gold = Potensi SH • Snap Red = Delay • Story Purple = Delay SH'
            },
            export: {
                bg: '#fffef2',
                border: '#111111',
                title: '#111111',
                subtitle: '#4b5563',
                thBg: '#111111',
                thText: '#FFFC00',
                bodyText: '#111111',
                tableBg: '#ffffff',
                cellBorder: '#d4d4d8'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#111111] hover:bg-black/10 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#9a3412] hover:bg-black/10 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#0369a1] hover:bg-black/10 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-black transition bg-[#111111] text-[#FFFC00] shadow-md border border-[#111111] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-black transition bg-[#f97316] text-white shadow-md border border-[#111111] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-black transition bg-[#0FADFF] text-[#111111] shadow-md border border-[#111111] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#111111] bg-white/85 hover:bg-white border border-[#111111] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-black transition text-[#FFFC00] bg-[#111111] hover:bg-[#27272a] border border-[#111111] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-black transition text-[#111111] bg-[#0FADFF] border border-[#111111] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#111111] text-[#FFFC00] border border-[#111111] shadow-sm font-black',
                catInactive: 'text-[#3f3f46] hover:text-[#111111] hover:bg-white border border-transparent',
                closedCard: 'border-[#0FADFF] bg-[#f0f9ff] hover:bg-[#e0f2fe]',
                closedTitle: 'text-[#0369a1]',
                closedSub: 'text-[#0284c7]',
                closedChip: 'bg-white border-[#111111]/30 text-[#111111]',
                closedChipVal: 'text-[#0369a1]',
                cnd3Card: 'bg-[#fff1f2] border-[#f23c57] text-[#be123c]',
                cnd2Card: 'bg-[#fefce8] border-[#eab308] text-[#854d0e]',
                cndTitle: 'text-[#111111]',
                shArrivedCard: 'bg-[#f0f9ff] border-[#0FADFF]/60 opacity-90 hover:opacity-100',
                shOpenCard: 'bg-[#fef9c3] border-[#111111]/50',
                shArrivedBadge: 'text-[#0369a1] bg-[#e0f2fe] border-[#0FADFF]',
                shOpenBadge: 'text-[#111111] bg-[#FFFC00] border-[#111111]',
                chartHeader: 'bg-[#111111] border-[#FFFC00]',
                chartTitle: 'text-[#FFFC00]',
                chartSub: 'text-[#e4e4e7]',
                chartTotalBox: 'text-[#111111] border-[#111111] bg-[#FFFC00]',
                chartTotalVal: 'text-[#111111]',
                chartDivider: 'bg-[#FFFC00]/50',
                chartLegendBox: 'bg-[#fffef2] border-[#111111]/25',
                legendSchedCard: 'text-[#0369a1] bg-[#f0f9ff] border-[#0FADFF]',
                legendSchedLabel: 'text-[#0284c7]',
                legendSchedVal: 'text-[#111111]',
                legendSchedSh: 'bg-[#fef9c3] text-[#854d0e] border-[#eab308]',
                legendSchedPct: 'bg-[#FFFC00] text-[#111111] border-[#111111]',
                legendDelayCard: 'text-[#be123c] bg-[#fff1f2] border-[#f23c57]',
                legendDelayLabel: 'text-[#e11d48]',
                legendDelayVal: 'text-[#881337]',
                legendDelaySh: 'bg-[#f3e8ff] text-[#6b21a8] border-[#a855f7]',
                legendDelayPct: 'bg-white text-[#be123c] border-[#f23c57]',
                legendMeta: 'text-[#52525b]',
                matrixPctCell: 'text-[#111111] bg-[#FFFC00] border-[#111111]',
                matrixDelayRemark: 'text-white bg-[#f23c57]',
                matrixSchedRemark: 'text-white bg-[#0284c7]',
                matrixPeriodCell: 'text-[#111111] bg-[#fef9c3] border-[#111111]/40',
                matrixWppCell: 'text-[#0369a1] bg-[#e0f2fe] border-[#0FADFF]',
                matrixOkLabel: 'text-[#0369a1] bg-[#f0f9ff] border-[#0FADFF]',
                matrixOkCell: 'text-[#111111] bg-white',
                matrixOkTotal: 'bg-[#e0f2fe] text-[#0369a1]',
                matrixShLabel: 'text-[#be123c] bg-[#fff1f2] border-[#f23c57]',
                matrixShCell: 'text-[#881337] bg-[#fff8f9]',
                matrixShTotal: 'bg-[#fecdd3] text-[#881337]',
                matrixRiwLabel: 'text-[#6b21a8] bg-[#f5f3ff] border-[#a855f7]',
                matrixRiwCell: 'text-[#581c87] bg-[#faf5ff]',
                matrixRiwTotal: 'bg-[#e9d5ff] text-[#581c87]',
                matrixFooterSched: 'text-[#0369a1] bg-[#e0f2fe]',
                matrixFooterDelay: 'text-[#be123c] bg-[#fff1f2]',
                matrixFooterPct: 'text-[#111111] bg-[#fef9c3]',
                matrixFooterPctVal: 'bg-[#111111] text-[#FFFC00]',
                matrixEmptyCell: 'bg-[#fffef5]',
                recapWrap: 'bg-white border-[#111111]',
                recapTh: 'bg-[#111111] text-[#FFFC00] border-[#3f3f46]',
                recapRow: 'border-[#e4e4e7] hover:bg-[#fefce8]',
                recapText: 'text-[#111111]',
                recapMuted: 'text-[#52525b]'
            }
        },

        'tiktok': {
            id: 'tiktok',
            name: 'TikTok (Neon Dark UI)',
            shortName: 'TikTok',
            subtitle: 'Gelap studio #0b0b0f beraksen glitch dua warna Cyan #25F4EE & Magenta #FE2C55',
            badge: 'Dark Brand',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#0B0B0F', '#25F4EE', '#FE2C55', '#FFFFFF'],
            chart: {
                plotBgTop: 'rgba(20, 20, 26, 0.96)',
                plotBgBottom: 'rgba(11, 11, 15, 0.98)',
                plotWatermark: 'rgba(37, 244, 238, 0.14)',
                plotWatermarkStyle: 'musicnotes',
                plotCorners: 'rgba(254, 44, 85, 0.75)',
                gridColor: 'rgba(255, 255, 255, 0.08)',
                borderColor: 'rgba(37, 244, 238, 0.38)',
                tickColor: '#e4e4e7',
                tooltipBg: 'rgba(12, 12, 16, 0.98)',
                tooltipBorder: '#25F4EE',
                tooltipTitle: '#25F4EE',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(254, 44, 85, 0.12)',
                delayZoneHatch: 'rgba(254, 44, 85, 0.18)',
                delayDivider: '#FE2C55',
                delayLabel: '#fda4af',
                donutCenterBg: '#121218',
                donutRingOuter: 'rgba(37, 244, 238, 0.85)',
                donutRingInner: 'rgba(254, 44, 85, 0.55)',
                donutRays: 'rgba(255, 255, 255, 0.25)',
                donutPctColor: '#25F4EE',
                donutSubColor: '#FE2C55',
                trendLine: '#25F4EE',
                trendAreaTop: 'rgba(37, 244, 238, 0.28)',
                trendAreaBottom: 'rgba(11, 11, 15, 0.05)',
                trendRegression: '#FE2C55',
                barTrend: '#ffffff',
                pointBg: '#0b0b0f',
                pointBorder: '#25F4EE',
                sliceBorder: '#0b0b0f',
                sliceHoverBorder: '#ffffff',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(18, 18, 24, 0.92)',
                series: {
                    sched: { fill: '#25F4EE', border: '#25F4EE' },
                    shOnsched: { fill: '#a855f7', border: '#c084fc' },
                    delay: { fill: '#FE2C55', border: '#FE2C55' },
                    shDelay: { fill: '#facc15', border: '#fde047' }
                },
                legendCaption: 'Cyan = On-Sched • Neon Violet = Potensi SH • TikTok Red = Delay • Gold = Delay SH'
            },
            export: {
                bg: '#0b0b0f',
                border: '#25F4EE',
                title: '#ffffff',
                subtitle: '#25F4EE',
                thBg: '#181820',
                thText: '#25F4EE',
                bodyText: '#f4f4f5',
                tableBg: '#14141b',
                cellBorder: '#272733'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#d4d4d8] hover:text-[#25F4EE] hover:bg-white/10 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde047] hover:text-white hover:bg-white/10 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fb7185] hover:text-white hover:bg-white/10 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-black transition bg-[#FE2C55] text-white shadow-md border border-[#25F4EE] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#facc15] text-[#0b0b0f] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#25F4EE] text-[#0b0b0f] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#25F4EE] bg-[#181820] hover:bg-[#272733] border border-[#25F4EE]/50 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#FE2C55] hover:bg-[#ff4267] border border-[#25F4EE] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#0b0b0f] bg-[#25F4EE] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#FE2C55] text-white border border-[#25F4EE] shadow-sm font-bold',
                catInactive: 'text-[#a1a1aa] hover:text-[#25F4EE] hover:bg-[#1e1e28] border border-transparent',
                closedCard: 'border-[#25F4EE]/35 bg-[#121c22] hover:bg-[#162730]',
                closedTitle: 'text-[#25F4EE]',
                closedSub: 'text-[#a5f3fc]',
                closedChip: 'bg-[#181820] border-[#25F4EE]/35 text-[#f4f4f5]',
                closedChipVal: 'text-[#25F4EE]',
                cnd3Card: 'bg-[#2a121b] border-[#FE2C55]/60 text-[#fda4af]',
                cnd2Card: 'bg-[#292010] border-[#facc15]/50 text-[#fde047]',
                cndTitle: 'text-white',
                shArrivedCard: 'bg-[#14141d] border-[#25F4EE]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#2a121b] border-[#FE2C55]/60',
                shArrivedBadge: 'text-[#25F4EE] bg-[#0f2429] border-[#25F4EE]/45',
                shOpenBadge: 'text-white bg-[#FE2C55] border-[#fda4af]',
                chartHeader: 'bg-gradient-to-r from-[#121218] via-[#1c101b] to-[#102026] border-[#25F4EE]/55',
                chartTitle: 'text-white',
                chartSub: 'text-[#25F4EE]',
                chartTotalBox: 'text-[#25F4EE] border-[#FE2C55]/75 bg-[#0b0b0f]',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#25F4EE]/35',
                chartLegendBox: 'bg-[#14141b] border-[#272733]',
                legendSchedCard: 'text-[#25F4EE] bg-[#102226] border-[#25F4EE]/40',
                legendSchedLabel: 'text-[#25F4EE]',
                legendSchedVal: 'text-white',
                legendSchedSh: 'bg-[#271838] text-[#e9d5ff] border-[#a855f7]/50',
                legendSchedPct: 'bg-[#0b0b0f] text-[#25F4EE] border-[#25F4EE]/50',
                legendDelayCard: 'text-[#fda4af] bg-[#2a121b] border-[#FE2C55]/50',
                legendDelayLabel: 'text-[#FE2C55]',
                legendDelayVal: 'text-white',
                legendDelaySh: 'bg-[#292010] text-[#fde047] border-[#facc15]/50',
                legendDelayPct: 'bg-[#0b0b0f] text-[#FE2C55] border-[#FE2C55]/55',
                legendMeta: 'text-[#a1a1aa]',
                matrixPctCell: 'text-[#25F4EE] bg-[#102226] border-[#25F4EE]/45',
                matrixDelayRemark: 'text-white bg-[#FE2C55]',
                matrixSchedRemark: 'text-[#0b0b0f] bg-[#25F4EE]',
                matrixPeriodCell: 'text-[#25F4EE] bg-[#14141d] border-[#25F4EE]/35',
                matrixWppCell: 'text-[#e9d5ff] bg-[#1f162b] border-[#a855f7]/45',
                matrixOkLabel: 'text-[#25F4EE] bg-[#102226] border-[#25F4EE]/35',
                matrixOkCell: 'text-[#f4f4f5] bg-[#14141b]',
                matrixOkTotal: 'bg-[#14333a] text-[#25F4EE]',
                matrixShLabel: 'text-[#fda4af] bg-[#2a121b] border-[#FE2C55]/45',
                matrixShCell: 'text-[#fecdd3] bg-[#1b1116]',
                matrixShTotal: 'bg-[#4c1324] text-[#fda4af]',
                matrixRiwLabel: 'text-[#e9d5ff] bg-[#1f162b] border-[#a855f7]/45',
                matrixRiwCell: 'text-[#d8b4fe] bg-[#181322]',
                matrixRiwTotal: 'bg-[#3b1c5e] text-[#f3e8ff]',
                matrixFooterSched: 'text-[#25F4EE] bg-[#102226]',
                matrixFooterDelay: 'text-[#fda4af] bg-[#2a121b]',
                matrixFooterPct: 'text-white bg-[#181822]',
                matrixFooterPctVal: 'bg-[#FE2C55] text-white',
                matrixEmptyCell: 'bg-[#101016]',
                recapWrap: 'bg-[#14141b] border-[#272733]',
                recapTh: 'bg-[#181822] text-[#25F4EE] border-[#FE2C55]/45',
                recapRow: 'border-[#272733] hover:bg-[#1e1e2a]',
                recapText: 'text-[#f4f4f5]',
                recapMuted: 'text-[#a1a1aa]'
            }
        },

        'pinterest': {
            id: 'pinterest',
            name: 'Pinterest (Pinboard Crimson UI)',
            shortName: 'Pinterest',
            subtitle: 'Merah pinboard ikonik #E60023, kartu editorial bersih & aksen emerald',
            badge: 'Brand UI',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#E60023', '#FFE0E4', '#111111', '#FFF9F9'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.98)',
                plotBgBottom: 'rgba(255, 240, 242, 0.65)',
                plotWatermark: 'rgba(230, 0, 35, 0.11)',
                plotWatermarkStyle: 'pins',
                plotCorners: 'rgba(230, 0, 35, 0.65)',
                gridColor: 'rgba(17, 17, 17, 0.08)',
                borderColor: 'rgba(230, 0, 35, 0.34)',
                tickColor: '#111111',
                tooltipBg: 'rgba(17, 17, 17, 0.96)',
                tooltipBorder: '#E60023',
                tooltipTitle: '#ffe0e4',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(230, 0, 35, 0.08)',
                delayZoneHatch: 'rgba(230, 0, 35, 0.14)',
                delayDivider: '#E60023',
                delayLabel: '#ad081b',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(230, 0, 35, 0.85)',
                donutRingInner: 'rgba(15, 118, 110, 0.45)',
                donutRays: 'rgba(253, 164, 175, 0.55)',
                donutPctColor: '#E60023',
                donutSubColor: '#0f766e',
                trendLine: '#E60023',
                trendAreaTop: 'rgba(230, 0, 35, 0.22)',
                trendAreaBottom: 'rgba(255, 240, 242, 0.04)',
                trendRegression: '#111111',
                barTrend: '#111111',
                pointBg: '#ffffff',
                pointBorder: '#E60023',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#111111',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(230, 0, 35, 0.9)',
                series: {
                    sched: { fill: '#0f766e', border: '#115e59' },
                    shOnsched: { fill: '#3b82f6', border: '#1d4ed8' },
                    delay: { fill: '#E60023', border: '#990017' },
                    shDelay: { fill: '#f59e0b', border: '#b45309' }
                },
                legendCaption: 'Pin Emerald = On-Sched • Cobalt = Potensi SH • Pin Red = Delay • Amber = Delay SH'
            },
            export: {
                bg: '#fff9f9',
                border: '#E60023',
                title: '#111111',
                subtitle: '#5f5f5f',
                thBg: '#E60023',
                thText: '#ffffff',
                bodyText: '#111111',
                tableBg: '#ffffff',
                cellBorder: '#f1d9dc'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#ffe4e6] hover:text-white hover:bg-[#ad081b] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fef08a] hover:text-white hover:bg-[#ad081b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#a5f3fc] hover:text-white hover:bg-[#ad081b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-white text-[#E60023] shadow-md border border-[#fecdd3] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#facc15] text-[#111111] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#111111] text-white shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-white bg-[#7f0013] hover:bg-[#ad081b] border border-[#fda4af]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#111111] hover:bg-[#27272a] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#E60023] bg-[#ffe0e4] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#E60023] text-white border border-[#ad081b] shadow-sm font-bold',
                catInactive: 'text-[#5f5f5f] hover:text-[#E60023] hover:bg-white border border-transparent',
                closedCard: 'border-[#0f766e]/30 bg-[#f0fdfa] hover:bg-[#ccfbf1]',
                closedTitle: 'text-[#115e59]',
                closedSub: 'text-[#0f766e]',
                closedChip: 'bg-white border-[#99f6e4] text-[#111111]',
                closedChipVal: 'text-[#0f766e]',
                cnd3Card: 'bg-[#fff1f2] border-[#E60023]/45 text-[#ad081b]',
                cnd2Card: 'bg-[#fffbeb] border-[#f59e0b]/45 text-[#b45309]',
                cndTitle: 'text-[#111111]',
                shArrivedCard: 'bg-[#f0fdfa] border-[#0f766e]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fff1f2] border-[#E60023]/50',
                shArrivedBadge: 'text-[#115e59] bg-[#ccfbf1] border-[#5eead4]',
                shOpenBadge: 'text-white bg-[#E60023] border-[#fecdd3]',
                chartHeader: 'bg-gradient-to-r from-[#E60023] to-[#b8001b] border-[#fecdd3]/60',
                chartTitle: 'text-white',
                chartSub: 'text-[#ffe4e6]',
                chartTotalBox: 'text-[#ffe4e6] border-white/45 bg-black/30',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-white/30',
                chartLegendBox: 'bg-[#fff9f9] border-[#f1d9dc]',
                legendSchedCard: 'text-[#115e59] bg-[#f0fdfa] border-[#0f766e]/35',
                legendSchedLabel: 'text-[#0f766e]',
                legendSchedVal: 'text-[#134e4a]',
                legendSchedSh: 'bg-[#eff6ff] text-[#1d4ed8] border-[#93c5fd]',
                legendSchedPct: 'bg-white text-[#115e59] border-[#0f766e]/35',
                legendDelayCard: 'text-[#ad081b] bg-[#fff1f2] border-[#E60023]/35',
                legendDelayLabel: 'text-[#E60023]',
                legendDelayVal: 'text-[#7f0013]',
                legendDelaySh: 'bg-[#fef3c7] text-[#92400e] border-[#fcd34d]',
                legendDelayPct: 'bg-white text-[#ad081b] border-[#E60023]/35',
                legendMeta: 'text-[#5f5f5f]',
                matrixPctCell: 'text-[#E60023] bg-[#ffe0e4] border-[#fda4af]',
                matrixDelayRemark: 'text-white bg-[#E60023]',
                matrixSchedRemark: 'text-white bg-[#0f766e]',
                matrixPeriodCell: 'text-[#115e59] bg-[#f0fdfa] border-[#5eead4]',
                matrixWppCell: 'text-[#1d4ed8] bg-[#eff6ff] border-[#93c5fd]',
                matrixOkLabel: 'text-[#115e59] bg-[#f0fdfa] border-[#5eead4]',
                matrixOkCell: 'text-[#111111] bg-white',
                matrixOkTotal: 'bg-[#ccfbf1] text-[#115e59]',
                matrixShLabel: 'text-[#ad081b] bg-[#fff1f2] border-[#fda4af]',
                matrixShCell: 'text-[#7f0013] bg-[#fff8f9]',
                matrixShTotal: 'bg-[#fecdd3] text-[#7f0013]',
                matrixRiwLabel: 'text-[#1d4ed8] bg-[#eff6ff] border-[#93c5fd]',
                matrixRiwCell: 'text-[#1e40af] bg-[#f8faff]',
                matrixRiwTotal: 'bg-[#dbeafe] text-[#1e3a8a]',
                matrixFooterSched: 'text-[#115e59] bg-[#f0fdfa]',
                matrixFooterDelay: 'text-[#ad081b] bg-[#fff1f2]',
                matrixFooterPct: 'text-[#111111] bg-[#ffe0e4]',
                matrixFooterPctVal: 'bg-[#E60023] text-white',
                matrixEmptyCell: 'bg-[#fff9f9]',
                recapWrap: 'bg-white border-[#f1d9dc]',
                recapTh: 'bg-[#111111] text-white border-[#E60023]',
                recapRow: 'border-[#f5e6e8] hover:bg-[#fff1f2]',
                recapText: 'text-[#111111]',
                recapMuted: 'text-[#5f5f5f]'
            }
        },

        'ferrari': {
            id: 'ferrari',
            name: 'Ferrari (Scuderia Rosso Corsa UI)',
            shortName: 'Ferrari',
            subtitle: 'Merah balap ikonik Rosso Corsa, aksen Giallo Modena & garis karbon',
            badge: 'Luxury Auto',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#D40000', '#FACC15', '#141414', '#FFF7F5'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.98)',
                plotBgBottom: 'rgba(254, 226, 226, 0.45)',
                plotWatermark: 'rgba(212, 0, 0, 0.11)',
                plotWatermarkStyle: 'ferrari-stripes',
                plotCorners: 'rgba(212, 0, 0, 0.72)',
                gridColor: 'rgba(20, 20, 20, 0.08)',
                borderColor: 'rgba(212, 0, 0, 0.38)',
                tickColor: '#141414',
                tooltipBg: 'rgba(20, 20, 20, 0.96)',
                tooltipBorder: '#FACC15',
                tooltipTitle: '#FACC15',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(212, 0, 0, 0.08)',
                delayZoneHatch: 'rgba(212, 0, 0, 0.15)',
                delayDivider: '#D40000',
                delayLabel: '#991b1b',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(212, 0, 0, 0.85)',
                donutRingInner: 'rgba(250, 204, 21, 0.75)',
                donutRays: 'rgba(254, 202, 202, 0.55)',
                donutPctColor: '#D40000',
                donutSubColor: '#141414',
                trendLine: '#D40000',
                trendAreaTop: 'rgba(212, 0, 0, 0.22)',
                trendAreaBottom: 'rgba(250, 204, 21, 0.05)',
                trendRegression: '#141414',
                barTrend: '#141414',
                pointBg: '#FACC15',
                pointBorder: '#D40000',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#141414',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(20, 20, 20, 0.88)',
                series: {
                    sched: { fill: '#15803d', border: '#14532d' },
                    shOnsched: { fill: '#eab308', border: '#a16207' },
                    delay: { fill: '#D40000', border: '#7f1d1d' },
                    shDelay: { fill: '#ea580c', border: '#9a3412' }
                },
                legendCaption: 'Emerald = On-Sched • Giallo = Potensi SH • Rosso = Delay • Arancio = Delay SH'
            },
            export: {
                bg: '#fff7f5',
                border: '#D40000',
                title: '#141414',
                subtitle: '#7f1d1d',
                thBg: '#141414',
                thText: '#FACC15',
                bodyText: '#141414',
                tableBg: '#ffffff',
                cellBorder: '#fecaca'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fee2e2] hover:text-white hover:bg-[#990000] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fef08a] hover:text-white hover:bg-[#990000] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e5e7eb] hover:text-white hover:bg-[#990000] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-[#141414] text-[#FACC15] shadow-md border border-[#FACC15] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#FACC15] text-[#141414] shadow-md border border-[#141414] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-white text-[#D40000] shadow-md border border-[#141414] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#FACC15] bg-[#141414] hover:bg-[#262626] border border-[#FACC15]/70 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#141414] bg-[#FACC15] hover:bg-[#fde047] border border-[#141414] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#990000] border border-[#FACC15] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#D40000] text-white border border-[#141414] shadow-sm font-bold',
                catInactive: 'text-[#525252] hover:text-[#D40000] hover:bg-white border border-transparent',
                closedCard: 'border-[#15803d]/30 bg-[#f0fdf4] hover:bg-[#dcfce7]',
                closedTitle: 'text-[#14532d]',
                closedSub: 'text-[#15803d]',
                closedChip: 'bg-white border-[#86efac] text-[#141414]',
                closedChipVal: 'text-[#15803d]',
                cnd3Card: 'bg-[#fef2f2] border-[#D40000]/45 text-[#991b1b]',
                cnd2Card: 'bg-[#fefce8] border-[#eab308]/55 text-[#854d0e]',
                cndTitle: 'text-[#141414]',
                shArrivedCard: 'bg-[#f0fdf4] border-[#15803d]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fef2f2] border-[#D40000]/55',
                shArrivedBadge: 'text-[#14532d] bg-[#dcfce7] border-[#86efac]',
                shOpenBadge: 'text-[#FACC15] bg-[#141414] border-[#D40000]',
                chartHeader: 'bg-gradient-to-r from-[#141414] via-[#7f0000] to-[#D40000] border-[#FACC15]/65',
                chartTitle: 'text-white',
                chartSub: 'text-[#fef08a]',
                chartTotalBox: 'text-[#fef08a] border-[#FACC15]/60 bg-black/40',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#FACC15]/35',
                chartLegendBox: 'bg-[#fff8f6] border-[#fecaca]',
                legendSchedCard: 'text-[#14532d] bg-[#f0fdf4] border-[#15803d]/35',
                legendSchedLabel: 'text-[#15803d]',
                legendSchedVal: 'text-[#14532d]',
                legendSchedSh: 'bg-[#fefce8] text-[#854d0e] border-[#facc15]',
                legendSchedPct: 'bg-white text-[#14532d] border-[#15803d]/35',
                legendDelayCard: 'text-[#991b1b] bg-[#fef2f2] border-[#D40000]/40',
                legendDelayLabel: 'text-[#D40000]',
                legendDelayVal: 'text-[#7f1d1d]',
                legendDelaySh: 'bg-[#fff7ed] text-[#c2410c] border-[#fdba74]',
                legendDelayPct: 'bg-white text-[#991b1b] border-[#D40000]/40',
                legendMeta: 'text-[#525252]',
                matrixPctCell: 'text-[#141414] bg-[#fef08a] border-[#eab308]',
                matrixDelayRemark: 'text-white bg-[#D40000]',
                matrixSchedRemark: 'text-white bg-[#15803d]',
                matrixPeriodCell: 'text-[#141414] bg-[#f4f4f5] border-[#d4d4d8]',
                matrixWppCell: 'text-[#991b1b] bg-[#fef2f2] border-[#fca5a5]',
                matrixOkLabel: 'text-[#14532d] bg-[#f0fdf4] border-[#86efac]',
                matrixOkCell: 'text-[#141414] bg-white',
                matrixOkTotal: 'bg-[#dcfce7] text-[#14532d]',
                matrixShLabel: 'text-[#991b1b] bg-[#fef2f2] border-[#fca5a5]',
                matrixShCell: 'text-[#7f1d1d] bg-[#fff5f5]',
                matrixShTotal: 'bg-[#fecaca] text-[#7f1d1d]',
                matrixRiwLabel: 'text-[#854d0e] bg-[#fefce8] border-[#fde047]',
                matrixRiwCell: 'text-[#713f12] bg-[#fefdf0]',
                matrixRiwTotal: 'bg-[#fef08a] text-[#713f12]',
                matrixFooterSched: 'text-[#14532d] bg-[#dcfce7]',
                matrixFooterDelay: 'text-[#991b1b] bg-[#fee2e2]',
                matrixFooterPct: 'text-[#FACC15] bg-[#141414]',
                matrixFooterPctVal: 'bg-[#D40000] text-white',
                matrixEmptyCell: 'bg-[#fff7f5]',
                recapWrap: 'bg-white border-[#fecaca]',
                recapTh: 'bg-[#141414] text-[#FACC15] border-[#D40000]',
                recapRow: 'border-[#fee2e2] hover:bg-[#fef2f2]',
                recapText: 'text-[#141414]',
                recapMuted: 'text-[#525252]'
            }
        },

        'lamborghini': {
            id: 'lamborghini',
            name: 'Lamborghini (Carbon Giallo Stealth UI)',
            shortName: 'Lamborghini',
            subtitle: 'Kokpit karbon matte gelap dengan garis heksagonal Giallo Orion & Arancio',
            badge: 'Luxury Auto',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#0B0C10', '#FFD100', '#FF6B00', '#1A1D24'],
            chart: {
                plotBgTop: 'rgba(17, 19, 25, 0.96)',
                plotBgBottom: 'rgba(11, 12, 16, 0.99)',
                plotWatermark: 'rgba(255, 209, 0, 0.11)',
                plotWatermarkStyle: 'lambo-hex',
                plotCorners: 'rgba(255, 209, 0, 0.72)',
                gridColor: 'rgba(255, 255, 255, 0.08)',
                borderColor: 'rgba(255, 209, 0, 0.4)',
                tickColor: '#e5e7eb',
                tooltipBg: 'rgba(11, 12, 16, 0.97)',
                tooltipBorder: '#FFD100',
                tooltipTitle: '#FFD100',
                tooltipBody: '#f8fafc',
                delayZoneBg: 'rgba(255, 107, 0, 0.12)',
                delayZoneHatch: 'rgba(255, 107, 0, 0.22)',
                delayDivider: '#FF6B00',
                delayLabel: '#fdba74',
                donutCenterBg: '#12141a',
                donutRingOuter: 'rgba(255, 209, 0, 0.85)',
                donutRingInner: 'rgba(255, 107, 0, 0.55)',
                donutRays: 'rgba(255, 209, 0, 0.24)',
                donutPctColor: '#FFD100',
                donutSubColor: '#34d399',
                trendLine: '#FFD100',
                trendAreaTop: 'rgba(255, 209, 0, 0.26)',
                trendAreaBottom: 'rgba(255, 107, 0, 0.03)',
                trendRegression: '#22d3ee',
                barTrend: '#22d3ee',
                pointBg: '#0b0c10',
                pointBorder: '#FFD100',
                sliceBorder: '#12141a',
                sliceHoverBorder: '#FFD100',
                datalabelText: '#0b0c10',
                datalabelBg: 'rgba(255, 209, 0, 0.92)',
                series: {
                    sched: { fill: '#10b981', border: '#34d399' },
                    shOnsched: { fill: '#FFD100', border: '#fef08a' },
                    delay: { fill: '#ef4444', border: '#fca5a5' },
                    shDelay: { fill: '#FF6B00', border: '#fdba74' }
                },
                legendCaption: 'Emerald = On-Sched • Giallo = Potensi SH • Rosso = Delay • Arancio = Delay SH'
            },
            export: {
                bg: '#0b0c10',
                border: '#FFD100',
                title: '#FFD100',
                subtitle: '#cbd5e1',
                thBg: '#1a1d24',
                thText: '#FFD100',
                bodyText: '#f8fafc',
                tableBg: '#12141a',
                cellBorder: '#2a2f3a'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#cbd5e1] hover:text-[#FFD100] hover:bg-[#1e222b] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fdba74] hover:text-[#FFD100] hover:bg-[#1e222b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#67e8f9] hover:text-white hover:bg-[#1e222b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-[#FFD100] text-[#0b0c10] shadow-md border border-white/60 whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#FF6B00] text-white shadow-md border border-[#FFD100] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#22d3ee] text-[#0b0c10] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#FFD100] bg-[#1a1d24] hover:bg-[#262b36] border border-[#FFD100]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#0b0c10] bg-gradient-to-r from-[#FFD100] to-[#FF6B00] hover:brightness-110 border border-[#fef08a] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#FF6B00] border border-[#FFD100] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#FFD100] text-[#0b0c10] border border-[#fef08a] shadow-sm font-black',
                catInactive: 'text-[#9ca3af] hover:text-[#FFD100] hover:bg-[#1a1d24] border border-transparent',
                closedCard: 'border-[#10b981]/40 bg-[#0d221c] hover:bg-[#133329]',
                closedTitle: 'text-[#6ee7b7]',
                closedSub: 'text-[#34d399]',
                closedChip: 'bg-[#0b0c10] border-[#10b981]/45 text-[#f8fafc]',
                closedChipVal: 'text-[#34d399]',
                cnd3Card: 'bg-[#2a1215] border-[#ef4444]/50 text-[#fecaca]',
                cnd2Card: 'bg-[#291d0e] border-[#FF6B00]/55 text-[#fed7aa]',
                cndTitle: 'text-white',
                shArrivedCard: 'bg-[#0d221c] border-[#10b981]/40 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#291d0e] border-[#FFD100]/50',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#064e3b] border-[#34d399]',
                shOpenBadge: 'text-[#0b0c10] bg-[#FFD100] border-[#fef08a]',
                chartHeader: 'bg-gradient-to-r from-[#1a1d24] via-[#262316] to-[#111318] border-[#FFD100]/55',
                chartTitle: 'text-[#FFD100]',
                chartSub: 'text-[#e5e7eb]',
                chartTotalBox: 'text-[#FFD100] border-[#FFD100]/45 bg-[#0b0c10]/80',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#FFD100]/30',
                chartLegendBox: 'bg-[#12141a] border-[#2a2f3a]',
                legendSchedCard: 'text-[#6ee7b7] bg-[#0d221c] border-[#10b981]/45',
                legendSchedLabel: 'text-[#34d399]',
                legendSchedVal: 'text-white',
                legendSchedSh: 'bg-[#2a240c] text-[#FFD100] border-[#FFD100]/55',
                legendSchedPct: 'bg-[#0b0c10] text-[#34d399] border-[#10b981]/50',
                legendDelayCard: 'text-[#fecaca] bg-[#2a1215] border-[#ef4444]/45',
                legendDelayLabel: 'text-[#f87171]',
                legendDelayVal: 'text-white',
                legendDelaySh: 'bg-[#2c160b] text-[#fdba74] border-[#FF6B00]/55',
                legendDelayPct: 'bg-[#0b0c10] text-[#f87171] border-[#ef4444]/50',
                legendMeta: 'text-[#9ca3af]',
                matrixPctCell: 'text-[#0b0c10] bg-[#FFD100] border-[#fef08a]',
                matrixDelayRemark: 'text-white bg-[#dc2626]',
                matrixSchedRemark: 'text-[#0b0c10] bg-[#34d399]',
                matrixPeriodCell: 'text-[#FFD100] bg-[#1a1d24] border-[#3f4654]',
                matrixWppCell: 'text-[#fdba74] bg-[#26160b] border-[#FF6B00]/50',
                matrixOkLabel: 'text-[#6ee7b7] bg-[#0d221c] border-[#10b981]/40',
                matrixOkCell: 'text-[#f8fafc] bg-[#12141a]',
                matrixOkTotal: 'bg-[#064e3b] text-[#6ee7b7]',
                matrixShLabel: 'text-[#fecaca] bg-[#2a1215] border-[#ef4444]/40',
                matrixShCell: 'text-[#fecaca] bg-[#1d1114]',
                matrixShTotal: 'bg-[#7f1d1d] text-[#fecaca]',
                matrixRiwLabel: 'text-[#FFD100] bg-[#26200c] border-[#FFD100]/45',
                matrixRiwCell: 'text-[#fef08a] bg-[#1a1811]',
                matrixRiwTotal: 'bg-[#42340b] text-[#FFD100]',
                matrixFooterSched: 'text-[#34d399] bg-[#0d221c]',
                matrixFooterDelay: 'text-[#f87171] bg-[#2a1215]',
                matrixFooterPct: 'text-[#FFD100] bg-[#1a1d24]',
                matrixFooterPctVal: 'bg-[#FFD100] text-[#0b0c10]',
                matrixEmptyCell: 'bg-[#0e1015]',
                recapWrap: 'bg-[#12141a] border-[#2a2f3a]',
                recapTh: 'bg-[#1a1d24] text-[#FFD100] border-[#FFD100]/45',
                recapRow: 'border-[#2a2f3a] hover:bg-[#1e222b]',
                recapText: 'text-[#f8fafc]',
                recapMuted: 'text-[#9ca3af]'
            }
        },

        'gucci': {
            id: 'gucci',
            name: 'Gucci (Florentine Web Heritage UI)',
            shortName: 'Gucci',
            subtitle: 'Kanvas gading klasik Italia dengan pita Web Hijau-Merah & emas antik',
            badge: 'Luxury Fashion',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#006847', '#A81B25', '#C59B3B', '#FAF6EE'],
            chart: {
                plotBgTop: 'rgba(255, 253, 248, 0.98)',
                plotBgBottom: 'rgba(246, 239, 224, 0.62)',
                plotWatermark: 'rgba(0, 104, 71, 0.11)',
                plotWatermarkStyle: 'gucci-web',
                plotCorners: 'rgba(197, 155, 59, 0.78)',
                gridColor: 'rgba(20, 38, 28, 0.08)',
                borderColor: 'rgba(197, 155, 59, 0.5)',
                tickColor: '#14261c',
                tooltipBg: 'rgba(13, 38, 28, 0.96)',
                tooltipBorder: '#C59B3B',
                tooltipTitle: '#f5deb3',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(168, 27, 37, 0.08)',
                delayZoneHatch: 'rgba(168, 27, 37, 0.16)',
                delayDivider: '#A81B25',
                delayLabel: '#88131d',
                donutCenterBg: '#fffdf8',
                donutRingOuter: 'rgba(0, 104, 71, 0.8)',
                donutRingInner: 'rgba(197, 155, 59, 0.72)',
                donutRays: 'rgba(232, 211, 162, 0.6)',
                donutPctColor: '#006847',
                donutSubColor: '#A81B25',
                trendLine: '#006847',
                trendAreaTop: 'rgba(0, 104, 71, 0.22)',
                trendAreaBottom: 'rgba(197, 155, 59, 0.04)',
                trendRegression: '#A81B25',
                barTrend: '#8a621c',
                pointBg: '#fffdf8',
                pointBorder: '#006847',
                sliceBorder: '#fffdf8',
                sliceHoverBorder: '#14261c',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(0, 104, 71, 0.9)',
                series: {
                    sched: { fill: '#006847', border: '#004730' },
                    shOnsched: { fill: '#C59B3B', border: '#8a621c' },
                    delay: { fill: '#A81B25', border: '#741118' },
                    shDelay: { fill: '#d97706', border: '#92400e' }
                },
                legendCaption: 'Emerald Web = On-Sched • Antique Gold = Potensi SH • Crimson Web = Delay • Amber = Delay SH'
            },
            export: {
                bg: '#faf6ee',
                border: '#C59B3B',
                title: '#14261c',
                subtitle: '#741118',
                thBg: '#006847',
                thText: '#f9e7b2',
                bodyText: '#14261c',
                tableBg: '#ffffff',
                cellBorder: '#e5dac3'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e8f5ee] hover:text-white hover:bg-[#004d34] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#004d34] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fecdd3] hover:text-white hover:bg-[#004d34] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-[#faf6ee] text-[#006847] shadow-md border border-[#C59B3B] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#C59B3B] text-[#14261c] shadow-md border border-[#fffdf8] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#A81B25] text-white shadow-md border border-[#f5deb3] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#f5deb3] bg-[#00432d] hover:bg-[#00593c] border border-[#C59B3B]/65 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#A81B25] hover:bg-[#88131d] border border-[#C59B3B] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#00432d] bg-[#f5deb3] border border-[#C59B3B] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#006847] text-white border border-[#C59B3B] shadow-sm font-bold',
                catInactive: 'text-[#5b5343] hover:text-[#006847] hover:bg-white border border-transparent',
                closedCard: 'border-[#006847]/35 bg-[#eef7f3] hover:bg-[#dcf0e6]',
                closedTitle: 'text-[#004d34]',
                closedSub: 'text-[#006847]',
                closedChip: 'bg-white border-[#a7d7c5] text-[#14261c]',
                closedChipVal: 'text-[#006847]',
                cnd3Card: 'bg-[#fdf2f2] border-[#A81B25]/45 text-[#88131d]',
                cnd2Card: 'bg-[#fbf6ea] border-[#C59B3B]/55 text-[#7c5812]',
                cndTitle: 'text-[#14261c]',
                shArrivedCard: 'bg-[#eef7f3] border-[#006847]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fdf2f2] border-[#A81B25]/50',
                shArrivedBadge: 'text-[#004d34] bg-[#d1fae5] border-[#6ee7b7]',
                shOpenBadge: 'text-white bg-[#A81B25] border-[#fecdd3]',
                chartHeader: 'bg-gradient-to-r from-[#005238] via-[#7a161e] to-[#005238] border-[#C59B3B]/70',
                chartTitle: 'text-[#fbf4e4]',
                chartSub: 'text-[#f3dc9f]',
                chartTotalBox: 'text-[#f3dc9f] border-[#C59B3B]/55 bg-black/30',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#C59B3B]/40',
                chartLegendBox: 'bg-[#faf6ee] border-[#e5dac3]',
                legendSchedCard: 'text-[#004d34] bg-[#eef7f3] border-[#006847]/35',
                legendSchedLabel: 'text-[#006847]',
                legendSchedVal: 'text-[#003b27]',
                legendSchedSh: 'bg-[#fbf6ea] text-[#7c5812] border-[#C59B3B]',
                legendSchedPct: 'bg-white text-[#004d34] border-[#006847]/35',
                legendDelayCard: 'text-[#88131d] bg-[#fdf2f2] border-[#A81B25]/35',
                legendDelayLabel: 'text-[#A81B25]',
                legendDelayVal: 'text-[#660e15]',
                legendDelaySh: 'bg-[#fff7ed] text-[#9a3412] border-[#fdba74]',
                legendDelayPct: 'bg-white text-[#88131d] border-[#A81B25]/35',
                legendMeta: 'text-[#5b5343]',
                matrixPctCell: 'text-[#004d34] bg-[#f5deb3] border-[#C59B3B]',
                matrixDelayRemark: 'text-white bg-[#A81B25]',
                matrixSchedRemark: 'text-white bg-[#006847]',
                matrixPeriodCell: 'text-[#004d34] bg-[#eef7f3] border-[#a7d7c5]',
                matrixWppCell: 'text-[#88131d] bg-[#fdf2f2] border-[#f5b7bc]',
                matrixOkLabel: 'text-[#004d34] bg-[#eef7f3] border-[#a7d7c5]',
                matrixOkCell: 'text-[#14261c] bg-white',
                matrixOkTotal: 'bg-[#d4ece1] text-[#004d34]',
                matrixShLabel: 'text-[#88131d] bg-[#fdf2f2] border-[#f5b7bc]',
                matrixShCell: 'text-[#741118] bg-[#fef7f7]',
                matrixShTotal: 'bg-[#f8d7da] text-[#741118]',
                matrixRiwLabel: 'text-[#7c5812] bg-[#fbf6ea] border-[#e3c782]',
                matrixRiwCell: 'text-[#63450c] bg-[#fdfaf2]',
                matrixRiwTotal: 'bg-[#f5e7c2] text-[#63450c]',
                matrixFooterSched: 'text-[#004d34] bg-[#dcf0e6]',
                matrixFooterDelay: 'text-[#88131d] bg-[#fbe3e5]',
                matrixFooterPct: 'text-[#14261c] bg-[#f3e5c3]',
                matrixFooterPctVal: 'bg-[#006847] text-[#f5deb3]',
                matrixEmptyCell: 'bg-[#faf6ee]',
                recapWrap: 'bg-white border-[#e5dac3]',
                recapTh: 'bg-[#004d34] text-[#f5deb3] border-[#C59B3B]',
                recapRow: 'border-[#efe6d5] hover:bg-[#eef7f3]',
                recapText: 'text-[#14261c]',
                recapMuted: 'text-[#5b5343]'
            }
        },

        'louis-vuitton': {
            id: 'louis-vuitton',
            name: 'Louis Vuitton (Monogram Ébène Gold UI)',
            shortName: 'Louis Vuitton',
            subtitle: 'Kulit Damier Ébène espresso mewah dengan monogram empat kelopak emas',
            badge: 'Luxury Fashion',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#23170F', '#D4A259', '#F5E6CC', '#5C3A21'],
            chart: {
                plotBgTop: 'rgba(38, 25, 17, 0.96)',
                plotBgBottom: 'rgba(20, 13, 8, 0.99)',
                plotWatermark: 'rgba(212, 162, 89, 0.12)',
                plotWatermarkStyle: 'lv-monogram',
                plotCorners: 'rgba(240, 202, 134, 0.72)',
                gridColor: 'rgba(245, 230, 204, 0.08)',
                borderColor: 'rgba(212, 162, 89, 0.45)',
                tickColor: '#f5e6cc',
                tooltipBg: 'rgba(24, 15, 9, 0.97)',
                tooltipBorder: '#D4A259',
                tooltipTitle: '#f5e6cc',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(220, 38, 38, 0.12)',
                delayZoneHatch: 'rgba(220, 38, 38, 0.22)',
                delayDivider: '#f87171',
                delayLabel: '#fecaca',
                donutCenterBg: '#1c120c',
                donutRingOuter: 'rgba(212, 162, 89, 0.85)',
                donutRingInner: 'rgba(245, 230, 204, 0.45)',
                donutRays: 'rgba(212, 162, 89, 0.24)',
                donutPctColor: '#f0ca86',
                donutSubColor: '#34d399',
                trendLine: '#D4A259',
                trendAreaTop: 'rgba(212, 162, 89, 0.28)',
                trendAreaBottom: 'rgba(35, 23, 15, 0.03)',
                trendRegression: '#f5e6cc',
                barTrend: '#f0ca86',
                pointBg: '#18100a',
                pointBorder: '#f0ca86',
                sliceBorder: '#1c120c',
                sliceHoverBorder: '#f5e6cc',
                datalabelText: '#18100a',
                datalabelBg: 'rgba(240, 202, 134, 0.92)',
                series: {
                    sched: { fill: '#D4A259', border: '#f5e6cc' },
                    shOnsched: { fill: '#10b981', border: '#6ee7b7' },
                    delay: { fill: '#b91c1c', border: '#fca5a5' },
                    shDelay: { fill: '#ea580c', border: '#fdba74' }
                },
                legendCaption: 'Monogram Gold = On-Sched • Emerald = Potensi SH • Crimson = Delay • Cognac = Delay SH'
            },
            export: {
                bg: '#18100a',
                border: '#D4A259',
                title: '#f5e6cc',
                subtitle: '#d4a259',
                thBg: '#2b1c12',
                thText: '#f0ca86',
                bodyText: '#fbf2e3',
                tableBg: '#23170f',
                cellBorder: '#47301f'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e8d2b0] hover:text-white hover:bg-[#382517] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f0ca86] hover:text-white hover:bg-[#382517] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fdba74] hover:text-white hover:bg-[#382517] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-[#D4A259] text-[#18100a] shadow-md border border-[#f5e6cc] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#f5e6cc] text-[#23170f] shadow-md border border-[#D4A259] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#b45309] text-white shadow-md border border-[#f0ca86] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#f0ca86] bg-[#2e1e13] hover:bg-[#422c1d] border border-[#D4A259]/55 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#18100a] bg-gradient-to-r from-[#f0ca86] to-[#D4A259] hover:brightness-110 border border-[#fff8eb] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#18100a] bg-[#f5e6cc] border border-[#D4A259] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#D4A259] text-[#18100a] border border-[#f5e6cc] shadow-sm font-black',
                catInactive: 'text-[#c9b18f] hover:text-[#f0ca86] hover:bg-[#2e1e13] border border-transparent',
                closedCard: 'border-[#10b981]/35 bg-[#10261d] hover:bg-[#163629]',
                closedTitle: 'text-[#6ee7b7]',
                closedSub: 'text-[#34d399]',
                closedChip: 'bg-[#18100a] border-[#10b981]/45 text-[#fbf2e3]',
                closedChipVal: 'text-[#34d399]',
                cnd3Card: 'bg-[#331414] border-[#f87171]/45 text-[#fecaca]',
                cnd2Card: 'bg-[#332212] border-[#D4A259]/55 text-[#f5e6cc]',
                cndTitle: 'text-[#fbf2e3]',
                shArrivedCard: 'bg-[#10261d] border-[#10b981]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#332212] border-[#D4A259]/55',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#064e3b] border-[#34d399]',
                shOpenBadge: 'text-[#18100a] bg-[#f0ca86] border-[#fff8eb]',
                chartHeader: 'bg-gradient-to-r from-[#2e1e13] via-[#4a301d] to-[#23170f] border-[#D4A259]/55',
                chartTitle: 'text-[#f5e6cc]',
                chartSub: 'text-[#d4a259]',
                chartTotalBox: 'text-[#f0ca86] border-[#D4A259]/45 bg-[#140d08]/75',
                chartTotalVal: 'text-[#fff8eb]',
                chartDivider: 'bg-[#D4A259]/35',
                chartLegendBox: 'bg-[#1f140d] border-[#47301f]',
                legendSchedCard: 'text-[#f5e6cc] bg-[#2c1e14] border-[#D4A259]/45',
                legendSchedLabel: 'text-[#f0ca86]',
                legendSchedVal: 'text-white',
                legendSchedSh: 'bg-[#10261d] text-[#6ee7b7] border-[#10b981]/45',
                legendSchedPct: 'bg-[#18100a] text-[#f0ca86] border-[#D4A259]/50',
                legendDelayCard: 'text-[#fecaca] bg-[#331414] border-[#ef4444]/45',
                legendDelayLabel: 'text-[#fca5a5]',
                legendDelayVal: 'text-white',
                legendDelaySh: 'bg-[#331f0f] text-[#fdba74] border-[#ea580c]/50',
                legendDelayPct: 'bg-[#18100a] text-[#fca5a5] border-[#ef4444]/50',
                legendMeta: 'text-[#c9b18f]',
                matrixPctCell: 'text-[#18100a] bg-[#f0ca86] border-[#D4A259]',
                matrixDelayRemark: 'text-white bg-[#b91c1c]',
                matrixSchedRemark: 'text-[#18100a] bg-[#D4A259]',
                matrixPeriodCell: 'text-[#f0ca86] bg-[#2b1c12] border-[#5c3a21]',
                matrixWppCell: 'text-[#f5e6cc] bg-[#3b2618] border-[#D4A259]/45',
                matrixOkLabel: 'text-[#f0ca86] bg-[#2b1c12] border-[#D4A259]/40',
                matrixOkCell: 'text-[#fbf2e3] bg-[#23170f]',
                matrixOkTotal: 'bg-[#47301f] text-[#f5e6cc]',
                matrixShLabel: 'text-[#fecaca] bg-[#331414] border-[#ef4444]/40',
                matrixShCell: 'text-[#fecaca] bg-[#281313]',
                matrixShTotal: 'bg-[#7f1d1d] text-[#fecaca]',
                matrixRiwLabel: 'text-[#6ee7b7] bg-[#10261d] border-[#10b981]/40',
                matrixRiwCell: 'text-[#a7f3d0] bg-[#13211a]',
                matrixRiwTotal: 'bg-[#065f46] text-[#d1fae5]',
                matrixFooterSched: 'text-[#f0ca86] bg-[#2b1c12]',
                matrixFooterDelay: 'text-[#fca5a5] bg-[#331414]',
                matrixFooterPct: 'text-[#f5e6cc] bg-[#23170f]',
                matrixFooterPctVal: 'bg-[#D4A259] text-[#18100a]',
                matrixEmptyCell: 'bg-[#1b120b]',
                recapWrap: 'bg-[#23170f] border-[#47301f]',
                recapTh: 'bg-[#2e1e13] text-[#f0ca86] border-[#D4A259]/45',
                recapRow: 'border-[#3b2618] hover:bg-[#2e1e13]',
                recapText: 'text-[#fbf2e3]',
                recapMuted: 'text-[#c9b18f]'
            }
        },

        'burberry': {
            id: 'burberry',
            name: 'Burberry (Nova Check Trench UI)',
            shortName: 'Burberry',
            subtitle: 'Kain trench camel hangat dengan motif kotak tartan Inggris & merah crimson',
            badge: 'Luxury Fashion',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#C8A472', '#141414', '#B91C1C', '#F4EAD9'],
            chart: {
                plotBgTop: 'rgba(255, 252, 247, 0.98)',
                plotBgBottom: 'rgba(244, 234, 217, 0.65)',
                plotWatermark: 'rgba(140, 109, 70, 0.12)',
                plotWatermarkStyle: 'burberry-check',
                plotCorners: 'rgba(20, 20, 20, 0.65)',
                gridColor: 'rgba(20, 20, 20, 0.08)',
                borderColor: 'rgba(140, 109, 70, 0.44)',
                tickColor: '#141414',
                tooltipBg: 'rgba(20, 20, 20, 0.96)',
                tooltipBorder: '#C8A472',
                tooltipTitle: '#f5e3c6',
                tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(185, 28, 28, 0.08)',
                delayZoneHatch: 'rgba(185, 28, 28, 0.15)',
                delayDivider: '#B91C1C',
                delayLabel: '#991b1b',
                donutCenterBg: '#fffcf7',
                donutRingOuter: 'rgba(140, 109, 70, 0.85)',
                donutRingInner: 'rgba(20, 20, 20, 0.4)',
                donutRays: 'rgba(200, 164, 114, 0.45)',
                donutPctColor: '#141414',
                donutSubColor: '#B91C1C',
                trendLine: '#141414',
                trendAreaTop: 'rgba(200, 164, 114, 0.34)',
                trendAreaBottom: 'rgba(244, 234, 217, 0.04)',
                trendRegression: '#B91C1C',
                barTrend: '#B91C1C',
                pointBg: '#fffcf7',
                pointBorder: '#141414',
                sliceBorder: '#fffcf7',
                sliceHoverBorder: '#141414',
                datalabelText: '#ffffff',
                datalabelBg: 'rgba(20, 20, 20, 0.88)',
                series: {
                    sched: { fill: '#15803d', border: '#14532d' },
                    shOnsched: { fill: '#C8A472', border: '#8c6d46' },
                    delay: { fill: '#B91C1C', border: '#7f1d1d' },
                    shDelay: { fill: '#d97706', border: '#92400e' }
                },
                legendCaption: 'Forest = On-Sched • Trench Camel = Potensi SH • Crimson = Delay • Amber = Delay SH'
            },
            export: {
                bg: '#f4ead9',
                border: '#141414',
                title: '#141414',
                subtitle: '#6e5230',
                thBg: '#141414',
                thText: '#f5e3c6',
                bodyText: '#141414',
                tableBg: '#fffcf7',
                cellBorder: '#decbb0'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f5e3c6] hover:text-white hover:bg-[#2b2520] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fde68a] hover:text-white hover:bg-[#2b2520] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#fca5a5] hover:text-white hover:bg-[#2b2520] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-[#f4ead9] text-[#141414] shadow-md border border-[#C8A472] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#C8A472] text-[#141414] shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#B91C1C] text-white shadow-md border border-white flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#f5e3c6] bg-[#362c22] hover:bg-[#4d3f31] border border-[#C8A472]/60 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-white bg-[#B91C1C] hover:bg-[#991b1b] border border-[#f5e3c6] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#141414] bg-[#C8A472] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#141414] text-[#f5e3c6] border border-[#C8A472] shadow-sm font-bold',
                catInactive: 'text-[#6e5230] hover:text-[#141414] hover:bg-white border border-transparent',
                closedCard: 'border-[#15803d]/30 bg-[#f0fdf4] hover:bg-[#dcfce7]',
                closedTitle: 'text-[#14532d]',
                closedSub: 'text-[#15803d]',
                closedChip: 'bg-white border-[#86efac] text-[#141414]',
                closedChipVal: 'text-[#15803d]',
                cnd3Card: 'bg-[#fef2f2] border-[#B91C1C]/45 text-[#991b1b]',
                cnd2Card: 'bg-[#faf2e4] border-[#C8A472]/65 text-[#6e5230]',
                cndTitle: 'text-[#141414]',
                shArrivedCard: 'bg-[#f0fdf4] border-[#15803d]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fef2f2] border-[#B91C1C]/50',
                shArrivedBadge: 'text-[#14532d] bg-[#dcfce7] border-[#86efac]',
                shOpenBadge: 'text-white bg-[#B91C1C] border-[#fecaca]',
                chartHeader: 'bg-gradient-to-r from-[#141414] via-[#4a3723] to-[#141414] border-[#C8A472]/65',
                chartTitle: 'text-[#fffcf7]',
                chartSub: 'text-[#e8d5b7]',
                chartTotalBox: 'text-[#f5e3c6] border-[#C8A472]/55 bg-black/35',
                chartTotalVal: 'text-white',
                chartDivider: 'bg-[#C8A472]/40',
                chartLegendBox: 'bg-[#faf4e8] border-[#decbb0]',
                legendSchedCard: 'text-[#14532d] bg-[#f0fdf4] border-[#15803d]/35',
                legendSchedLabel: 'text-[#15803d]',
                legendSchedVal: 'text-[#14532d]',
                legendSchedSh: 'bg-[#faf2e4] text-[#6e5230] border-[#C8A472]',
                legendSchedPct: 'bg-white text-[#14532d] border-[#15803d]/35',
                legendDelayCard: 'text-[#991b1b] bg-[#fef2f2] border-[#B91C1C]/35',
                legendDelayLabel: 'text-[#B91C1C]',
                legendDelayVal: 'text-[#7f1d1d]',
                legendDelaySh: 'bg-[#fff7ed] text-[#9a3412] border-[#fdba74]',
                legendDelayPct: 'bg-white text-[#991b1b] border-[#B91C1C]/35',
                legendMeta: 'text-[#6e5230]',
                matrixPctCell: 'text-[#141414] bg-[#e8d5b7] border-[#8c6d46]',
                matrixDelayRemark: 'text-white bg-[#B91C1C]',
                matrixSchedRemark: 'text-white bg-[#15803d]',
                matrixPeriodCell: 'text-[#141414] bg-[#f4ead9] border-[#C8A472]',
                matrixWppCell: 'text-[#991b1b] bg-[#fef2f2] border-[#fca5a5]',
                matrixOkLabel: 'text-[#14532d] bg-[#f0fdf4] border-[#86efac]',
                matrixOkCell: 'text-[#141414] bg-[#fffcf7]',
                matrixOkTotal: 'bg-[#dcfce7] text-[#14532d]',
                matrixShLabel: 'text-[#991b1b] bg-[#fef2f2] border-[#fca5a5]',
                matrixShCell: 'text-[#7f1d1d] bg-[#fff5f5]',
                matrixShTotal: 'bg-[#fecaca] text-[#7f1d1d]',
                matrixRiwLabel: 'text-[#6e5230] bg-[#faf2e4] border-[#C8A472]',
                matrixRiwCell: 'text-[#523b21] bg-[#fcf8f0]',
                matrixRiwTotal: 'bg-[#ecd9ba] text-[#523b21]',
                matrixFooterSched: 'text-[#14532d] bg-[#dcfce7]',
                matrixFooterDelay: 'text-[#991b1b] bg-[#fee2e2]',
                matrixFooterPct: 'text-[#f5e3c6] bg-[#141414]',
                matrixFooterPctVal: 'bg-[#B91C1C] text-white',
                matrixEmptyCell: 'bg-[#f8f1e4]',
                recapWrap: 'bg-[#fffcf7] border-[#decbb0]',
                recapTh: 'bg-[#141414] text-[#f5e3c6] border-[#C8A472]',
                recapRow: 'border-[#eee2ce] hover:bg-[#f4ead9]',
                recapText: 'text-[#141414]',
                recapMuted: 'text-[#6e5230]'
            }
        },

        'rolls-royce': {
            id: 'rolls-royce',
            name: 'Rolls Royce (Starlight Bespoke Chrome UI)',
            shortName: 'Rolls Royce',
            subtitle: 'Kabin hitam bintang Starlight Headliner, krom Spirit of Ecstasy & emas sampanye',
            badge: 'Luxury Auto',
            mode: 'dark',
            useBatikPatterns: false,
            showGunungan: false,
            swatches: ['#090B12', '#E2E8F0', '#D8B878', '#151B2B'],
            chart: {
                plotBgTop: 'rgba(17, 21, 32, 0.96)',
                plotBgBottom: 'rgba(8, 10, 16, 0.99)',
                plotWatermark: 'rgba(226, 232, 240, 0.10)',
                plotWatermarkStyle: 'rr-pantheon',
                plotCorners: 'rgba(216, 184, 120, 0.72)',
                gridColor: 'rgba(226, 232, 240, 0.08)',
                borderColor: 'rgba(203, 213, 225, 0.36)',
                tickColor: '#e2e8f0',
                tooltipBg: 'rgba(9, 11, 18, 0.97)',
                tooltipBorder: '#D8B878',
                tooltipTitle: '#f1f5f9',
                tooltipBody: '#D8B878',
                delayZoneBg: 'rgba(190, 18, 60, 0.12)',
                delayZoneHatch: 'rgba(190, 18, 60, 0.22)',
                delayDivider: '#fb7185',
                delayLabel: '#fecdd3',
                donutCenterBg: '#0f131e',
                donutRingOuter: 'rgba(226, 232, 240, 0.8)',
                donutRingInner: 'rgba(216, 184, 120, 0.65)',
                donutRays: 'rgba(203, 213, 225, 0.24)',
                donutPctColor: '#f8fafc',
                donutSubColor: '#D8B878',
                trendLine: '#E2E8F0',
                trendAreaTop: 'rgba(226, 232, 240, 0.22)',
                trendAreaBottom: 'rgba(216, 184, 120, 0.03)',
                trendRegression: '#D8B878',
                barTrend: '#D8B878',
                pointBg: '#090b12',
                pointBorder: '#E2E8F0',
                sliceBorder: '#0f131e',
                sliceHoverBorder: '#D8B878',
                datalabelText: '#090b12',
                datalabelBg: 'rgba(226, 232, 240, 0.92)',
                series: {
                    sched: { fill: '#cbd5e1', border: '#ffffff' },
                    shOnsched: { fill: '#D8B878', border: '#fef3c7' },
                    delay: { fill: '#be123c', border: '#fda4af' },
                    shDelay: { fill: '#8b5cf6', border: '#ddd6fe' }
                },
                legendCaption: 'Bespoke Silver = On-Sched • Champagne = Potensi SH • Velvet Crimson = Delay • Royal Violet = Delay SH'
            },
            export: {
                bg: '#090b12',
                border: '#cbd5e1',
                title: '#f8fafc',
                subtitle: '#D8B878',
                thBg: '#151b2b',
                thText: '#f1f5f9',
                bodyText: '#f1f5f9',
                tableBg: '#111520',
                cellBorder: '#2a3347'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#cbd5e1] hover:text-white hover:bg-[#1e263b] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#e9d5ff] hover:text-white hover:bg-[#1e263b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-md text-xs font-semibold transition text-[#f3e1b6] hover:text-white hover:bg-[#1e263b] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-gradient-to-r from-[#e2e8f0] to-[#cbd5e1] text-[#090b12] shadow-md border border-white whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#D8B878] text-[#090b12] shadow-md border border-[#fef3c7] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-md text-xs font-bold transition bg-[#7c3aed] text-white shadow-md border border-[#ddd6fe] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-md text-xs font-bold transition text-[#e2e8f0] bg-[#151b2b] hover:bg-[#222c45] border border-[#cbd5e1]/50 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#090b12] bg-gradient-to-r from-[#f8fafc] via-[#e2e8f0] to-[#D8B878] hover:brightness-110 border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[#090b12] bg-[#D8B878] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0',
                catActive: 'bg-[#e2e8f0] text-[#090b12] border border-[#D8B878] shadow-sm font-black',
                catInactive: 'text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#1a2234] border border-transparent',
                closedCard: 'border-[#34d399]/35 bg-[#0d221c] hover:bg-[#133329]',
                closedTitle: 'text-[#6ee7b7]',
                closedSub: 'text-[#34d399]',
                closedChip: 'bg-[#090b12] border-[#34d399]/45 text-[#f1f5f9]',
                closedChipVal: 'text-[#34d399]',
                cnd3Card: 'bg-[#2a1019] border-[#fb7185]/45 text-[#fecdd3]',
                cnd2Card: 'bg-[#251f12] border-[#D8B878]/50 text-[#f3e1b6]',
                cndTitle: 'text-[#f8fafc]',
                shArrivedCard: 'bg-[#0d221c] border-[#34d399]/35 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#251f12] border-[#D8B878]/50',
                shArrivedBadge: 'text-[#6ee7b7] bg-[#064e3b] border-[#34d399]',
                shOpenBadge: 'text-[#090b12] bg-[#D8B878] border-[#fef3c7]',
                chartHeader: 'bg-gradient-to-r from-[#111520] via-[#1c2336] to-[#111520] border-[#cbd5e1]/45',
                chartTitle: 'text-[#f8fafc]',
                chartSub: 'text-[#D8B878]',
                chartTotalBox: 'text-[#e2e8f0] border-[#cbd5e1]/40 bg-[#090b12]/80',
                chartTotalVal: 'text-[#f8fafc]',
                chartDivider: 'bg-[#cbd5e1]/30',
                chartLegendBox: 'bg-[#111520] border-[#2a3347]',
                legendSchedCard: 'text-[#e2e8f0] bg-[#161c2c] border-[#cbd5e1]/40',
                legendSchedLabel: 'text-[#cbd5e1]',
                legendSchedVal: 'text-white',
                legendSchedSh: 'bg-[#251f12] text-[#f3e1b6] border-[#D8B878]/55',
                legendSchedPct: 'bg-[#090b12] text-[#f8fafc] border-[#cbd5e1]/50',
                legendDelayCard: 'text-[#fecdd3] bg-[#2a1019] border-[#fb7185]/40',
                legendDelayLabel: 'text-[#fda4af]',
                legendDelayVal: 'text-white',
                legendDelaySh: 'bg-[#201633] text-[#ddd6fe] border-[#8b5cf6]/50',
                legendDelayPct: 'bg-[#090b12] text-[#fda4af] border-[#fb7185]/50',
                legendMeta: 'text-[#94a3b8]',
                matrixPctCell: 'text-[#090b12] bg-[#e2e8f0] border-[#D8B878]',
                matrixDelayRemark: 'text-white bg-[#be123c]',
                matrixSchedRemark: 'text-[#090b12] bg-[#e2e8f0]',
                matrixPeriodCell: 'text-[#e2e8f0] bg-[#161c2c] border-[#334155]',
                matrixWppCell: 'text-[#f3e1b6] bg-[#251f12] border-[#D8B878]/45',
                matrixOkLabel: 'text-[#e2e8f0] bg-[#161c2c] border-[#cbd5e1]/35',
                matrixOkCell: 'text-[#f1f5f9] bg-[#111520]',
                matrixOkTotal: 'bg-[#232c42] text-[#f8fafc]',
                matrixShLabel: 'text-[#fecdd3] bg-[#2a1019] border-[#fb7185]/40',
                matrixShCell: 'text-[#fecdd3] bg-[#211017]',
                matrixShTotal: 'bg-[#881337] text-[#fecdd3]',
                matrixRiwLabel: 'text-[#f3e1b6] bg-[#251f12] border-[#D8B878]/45',
                matrixRiwCell: 'text-[#f3e1b6] bg-[#1d1910]',
                matrixRiwTotal: 'bg-[#4d3f21] text-[#fef3c7]',
                matrixFooterSched: 'text-[#e2e8f0] bg-[#161c2c]',
                matrixFooterDelay: 'text-[#fda4af] bg-[#2a1019]',
                matrixFooterPct: 'text-[#D8B878] bg-[#111520]',
                matrixFooterPctVal: 'bg-[#D8B878] text-[#090b12]',
                matrixEmptyCell: 'bg-[#0b0e16]',
                recapWrap: 'bg-[#111520] border-[#2a3347]',
                recapTh: 'bg-[#151b2b] text-[#e2e8f0] border-[#D8B878]/45',
                recapRow: 'border-[#232c42] hover:bg-[#1a2234]',
                recapText: 'text-[#f1f5f9]',
                recapMuted: 'text-[#94a3b8]'
            }
        },

        'beige-script': {
            id: 'beige-script',
            name: 'Aesthetic Script Sans Beige',
            shortName: 'Beige Script',
            subtitle: 'Jurnal linen beige estetik, tipografi script tulisan tangan, layout editorial & ikon stempel',
            badge: 'Special',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            showBeigeScriptOverlays: true,
            swatches: ['#F4ECE0', '#B86343', '#5F7A58', '#38281D'],
            chart: {
                plotBgTop: 'rgba(253, 249, 242, 0.98)',
                plotBgBottom: 'rgba(244, 234, 218, 0.92)',
                plotWatermark: 'rgba(140, 102, 72, 0.11)',
                plotWatermarkStyle: 'botanical-script',
                plotCorners: 'rgba(184, 99, 67, 0.58)',
                gridColor: 'rgba(139, 107, 79, 0.14)',
                borderColor: '#bfa688',
                tickColor: '#4e392a',
                tooltipBg: 'rgba(56, 40, 29, 0.96)',
                tooltipBorder: '#d9b88c',
                tooltipTitle: '#fdf9f2',
                tooltipBody: '#f3dfc1',
                delayZoneBg: 'rgba(181, 73, 73, 0.08)',
                delayZoneHatch: 'rgba(181, 73, 73, 0.17)',
                delayDivider: '#b54949',
                delayLabel: '#8f3030',
                donutCenterBg: '#fdf9f2',
                donutRingOuter: 'rgba(184, 99, 67, 0.72)',
                donutRingInner: 'rgba(95, 122, 88, 0.55)',
                donutRays: 'rgba(199, 143, 70, 0.22)',
                donutPctColor: '#38281d',
                donutSubColor: '#7a604b',
                trendLine: '#b86343',
                trendAreaTop: 'rgba(184, 99, 67, 0.24)',
                trendAreaBottom: 'rgba(239, 227, 208, 0.04)',
                trendRegression: '#5f7a58',
                barTrend: '#38281d',
                pointBg: '#fdf9f2',
                pointBorder: '#b86343',
                sliceBorder: '#fdf9f2',
                sliceHoverBorder: '#38281d',
                datalabelText: '#38281d',
                datalabelBg: 'rgba(253, 249, 242, 0.92)',
                series: {
                    sched: { fill: '#719168', border: '#3e5438' },
                    shOnsched: { fill: '#dba24f', border: '#8c5f1f' },
                    delay: { fill: '#c65e56', border: '#7d2e28' },
                    shDelay: { fill: '#8e6d91', border: '#523954' }
                },
                legendCaption: 'Komposisi WPP per periode • klik batang untuk lihat daftar Assy'
            },
            export: {
                bg: '#f4ece0',
                border: '#bfa688',
                title: '#38281d',
                subtitle: '#6b5442',
                thBg: '#38281d',
                thText: '#fdf9f2',
                bodyText: '#38281d',
                tableBg: '#fdf9f2',
                cellBorder: '#dfd0ba'
            },
            ui: {
                navInactive: 'px-3.5 py-1.5 rounded-full text-xs font-bold transition text-[#5c4534] hover:text-[#38281d] hover:bg-[#efe3d0] border border-transparent hover:border-[#d3bea2] whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3.5 py-1.5 rounded-full text-xs font-bold transition text-[#715575] hover:text-[#4e3852] hover:bg-[#f2eaf4] border border-transparent hover:border-[#cbb8cf] flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3.5 py-1.5 rounded-full text-xs font-bold transition text-[#9d4833] hover:text-[#732f1f] hover:bg-[#f8e9e3] border border-transparent hover:border-[#deb9aa] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition bg-[#38281d] text-[#fdf9f2] shadow-sm border border-[#bfa688] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition bg-[#7e6685] text-[#fdf9f2] shadow-sm border border-[#cbb8cf] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition bg-[#b86343] text-[#fdf9f2] shadow-sm border border-[#e3c3b4] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3.5 py-1.5 rounded-full text-xs font-bold transition text-[#38281d] bg-[#efe3d0] hover:bg-[#e5d4ba] border border-dashed border-[#bfa688] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition text-[#fdf9f2] bg-[#b86343] hover:bg-[#a15235] border border-[#8c4328] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navActionActive: 'px-3.5 py-1.5 rounded-full text-xs font-extrabold transition text-[#fdf9f2] bg-[#5f7a58] border border-[#44593e] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                catActive: 'bg-[#38281d] text-[#fdf9f2] border border-[#bfa688] shadow-sm font-extrabold',
                catInactive: 'text-[#6b5442] hover:text-[#38281d] hover:bg-[#efe3d0] border border-transparent font-bold',
                closedCard: 'border-[#c4d3be] bg-[#f4f7f1] hover:bg-[#eaf0e5]',
                closedTitle: 'text-[#3d5437]',
                closedSub: 'text-[#55704e]',
                closedChip: 'bg-[#fdf9f2] border-[#c4d3be] text-[#38281d]',
                closedChipVal: 'text-[#4e6b46]',
                cnd3Card: 'bg-[#faecea] border-[#dfb2ac] text-[#8f3030]',
                cnd2Card: 'bg-[#fbf3e4] border-[#dfc49b] text-[#8a5b24]',
                cndTitle: 'text-[#38281d]',
                shArrivedCard: 'bg-[#f4f7f1] border-[#c4d3be] opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fbf3e4] border-[#d9b68a]',
                shArrivedBadge: 'text-[#3d5437] bg-[#e3ecde] border-[#9bb592]',
                shOpenBadge: 'text-[#fdf9f2] bg-[#b86343] border-[#964b30]',
                chartHeader: 'bg-gradient-to-r from-[#f7efe2] via-[#fdf9f2] to-[#efe3d0] border-[#d6c3ab]',
                chartTitle: 'text-[#38281d]',
                chartSub: 'text-[#7a604b]',
                chartTotalBox: 'text-[#38281d] border-[#bfa688] bg-[#fdf9f2]',
                chartTotalVal: 'text-[#b86343]',
                chartDivider: 'bg-[#bfa688]/45',
                chartLegendBox: 'bg-[#f7efe2] border-[#cbb292]',
                legendSchedCard: 'text-[#3d5437] bg-[#f1f5ed] border-[#b8cab0]',
                legendSchedLabel: 'text-[#526e4a]',
                legendSchedVal: 'text-[#2b3d26]',
                legendSchedSh: 'bg-[#fbf1df] text-[#8a5b24] border-[#d9b88c]',
                legendSchedPct: 'bg-[#fdf9f2] text-[#3d5437] border-[#b8cab0]',
                legendDelayCard: 'text-[#8f3030] bg-[#faecea] border-[#dfb2ac]',
                legendDelayLabel: 'text-[#a8423f]',
                legendDelayVal: 'text-[#632020]',
                legendDelaySh: 'bg-[#f3ebf5] text-[#664b6d] border-[#cbb8cf]',
                legendDelayPct: 'bg-[#fdf9f2] text-[#8f3030] border-[#dfb2ac]',
                legendMeta: 'text-[#6b5442]',
                matrixPctCell: 'text-[#38281d] bg-[#f4e6cf] border-[#bfa688]',
                matrixDelayRemark: 'text-[#fdf9f2] bg-[#b54949]',
                matrixSchedRemark: 'text-[#fdf9f2] bg-[#5f7a58]',
                matrixPeriodCell: 'text-[#38281d] bg-[#efe3d0] border-[#d6c3ab]',
                matrixWppCell: 'text-[#8c4328] bg-[#faeee7] border-[#deb9aa]',
                matrixOkLabel: 'text-[#3d5437] bg-[#eef3ea] border-[#c4d3be]',
                matrixOkCell: 'text-[#38281d] bg-[#fdf9f2]',
                matrixOkTotal: 'bg-[#e3ecde] text-[#2b3d26]',
                matrixShLabel: 'text-[#8f3030] bg-[#faecea] border-[#dfb2ac]',
                matrixShCell: 'text-[#7a2929] bg-[#fdf4f2]',
                matrixShTotal: 'bg-[#f4d7d4] text-[#632020]',
                matrixRiwLabel: 'text-[#8a5b24] bg-[#fbf3e4] border-[#dfc49b]',
                matrixRiwCell: 'text-[#6e4618] bg-[#fdf8ef]',
                matrixRiwTotal: 'bg-[#f3dfc1] text-[#4e3110]',
                matrixFooterSched: 'text-[#38281d] bg-[#f7efe2]',
                matrixFooterDelay: 'text-[#8f3030] bg-[#faecea]',
                matrixFooterPct: 'text-[#6b5442] bg-[#efe3d0]',
                matrixFooterPctVal: 'bg-[#38281d] text-[#fdf9f2]',
                matrixEmptyCell: 'bg-[#f9f4eb]',
                recapWrap: 'bg-[#fdf9f2] border-[#d6c3ab]',
                recapTh: 'bg-[#38281d] text-[#fdf9f2] border-[#bfa688]',
                recapRow: 'border-[#eadcc9] hover:bg-[#f7efe2]',
                recapText: 'text-[#38281d]',
                recapMuted: 'text-[#7a604b]'
            }
        },

        'macos-special': {
            id: 'macos-special',
            name: 'macOS Special',
            shortName: 'macOS OS',
            subtitle: 'Apple Sequoia — Translucent Sidebar, Bento Cockpit, Inspector & Spotlight',
            badge: 'Special',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            showMacosSpecialOverlays: true,
            swatches: ['#e9eef6', '#ffffff', '#007aff', '#1d1d1f'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.88)',
                plotBgBottom: 'rgba(244, 247, 252, 0.72)',
                plotWatermark: null,
                plotCorners: null,
                gridColor: 'rgba(15, 23, 42, 0.065)',
                borderColor: 'rgba(15, 23, 42, 0.14)',
                tickColor: '#515966',
                tooltipBg: 'rgba(28, 28, 30, 0.90)',
                tooltipBorder: 'rgba(255, 255, 255, 0.22)',
                tooltipTitle: '#ffffff',
                tooltipBody: '#e5e5ea',
                delayZoneBg: 'rgba(255, 59, 48, 0.055)',
                delayZoneHatch: null,
                delayDivider: '#ff3b30',
                delayLabel: '#d70015',
                donutCenterBg: 'rgba(255, 255, 255, 0.96)',
                donutRingOuter: 'rgba(0, 122, 255, 0.22)',
                donutRingInner: 'rgba(142, 142, 147, 0.20)',
                donutRays: null,
                donutPctColor: '#1d1d1f',
                donutSubColor: '#6e6e73',
                trendLine: '#007aff',
                trendAreaTop: 'rgba(0, 122, 255, 0.22)',
                trendAreaBottom: 'rgba(0, 122, 255, 0.01)',
                trendRegression: '#af52de',
                barTrend: '#1d1d1f',
                pointBg: '#ffffff',
                pointBorder: '#007aff',
                sliceBorder: 'rgba(255, 255, 255, 0.96)',
                sliceHoverBorder: '#007aff',
                datalabelText: '#1d1d1f',
                datalabelBg: 'rgba(255, 255, 255, 0.90)',
                series: {
                    sched: { fill: '#34c759', border: '#248a3d' },
                    shOnsched: { fill: '#ff9f0a', border: '#c97a00' },
                    delay: { fill: '#ff3b30', border: '#c92a22' },
                    shDelay: { fill: '#af52de', border: '#8944ab' }
                },
                legendCaption: 'Swift Charts View • Hijau On-Sched • Amber Potensi SH • Merah Delay • Ungu Delay SH'
            },
            export: {
                bg: '#f2f5fa',
                border: '#d2d7e0',
                title: '#1d1d1f',
                subtitle: '#6e6e73',
                thBg: '#f5f5f7',
                thText: '#1d1d1f',
                bodyText: '#1d1d1f',
                tableBg: '#ffffff',
                cellBorder: '#e5e5ea'
            },
            ui: {
                navInactive: 'px-3 py-1 rounded-full text-xs font-medium transition text-[#1d1d1f]/75 hover:text-[#1d1d1f] hover:bg-black/5 border border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1 rounded-full text-xs font-medium transition text-[#1d1d1f]/75 hover:text-[#8944ab] hover:bg-black/5 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1 rounded-full text-xs font-medium transition text-[#1d1d1f]/75 hover:text-[#d70015] hover:bg-black/5 border border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1 rounded-full text-xs font-semibold transition bg-[#007aff] text-white shadow-sm border border-[#0066d6] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1 rounded-full text-xs font-semibold transition bg-[#af52de] text-white shadow-sm border border-[#8944ab] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1 rounded-full text-xs font-semibold transition bg-[#ff2d55] text-white shadow-sm border border-[#d70015] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-2.5 py-1 rounded-full text-[11px] font-semibold transition text-[#1d1d1f] bg-white/80 hover:bg-white border border-black/10 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1 rounded-full text-[11px] font-semibold transition text-white bg-[#007aff] hover:bg-[#0062cc] border border-[#005bb5]/40 flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1 rounded-full text-[11px] font-bold transition text-white bg-[#1d1d1f] shadow-md border border-black/20 flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-white text-[#1d1d1f] shadow-sm border border-black/10 font-semibold rounded-full',
                catInactive: 'text-[#6e6e73] hover:text-[#1d1d1f] hover:bg-white/55 border border-transparent rounded-full font-medium',
                closedCard: 'border-black/8 bg-white/75 hover:border-[#34c759]/50 hover:bg-white',
                closedTitle: 'text-[#1d1d1f]',
                closedSub: 'text-[#248a3d]',
                closedChip: 'bg-[#f5f5f7] border-black/8 text-[#6e6e73]',
                closedChipVal: 'text-[#1d1d1f]',
                cnd3Card: 'bg-[#fff5f4] border-[#ff3b30]/25 text-[#d70015] hover:border-[#ff3b30]/55',
                cnd2Card: 'bg-[#fffaf0] border-[#ff9f0a]/30 text-[#b25000] hover:border-[#ff9f0a]/60',
                cndTitle: 'text-[#1d1d1f]',
                shArrivedCard: 'bg-white/65 border-black/8 opacity-80 hover:opacity-100',
                shOpenCard: 'bg-[#fffaf0] border-[#ff9f0a]/35 hover:border-[#ff9f0a]',
                shArrivedBadge: 'text-[#248a3d] bg-[#e8f8ed] border-[#34c759]/35',
                shOpenBadge: 'text-[#d70015] bg-[#ffeceb] border-[#ff3b30]/35',
                chartHeader: 'bg-white/55 border-black/8',
                chartTitle: 'text-[#1d1d1f]',
                chartSub: 'text-[#6e6e73]',
                chartTotalBox: 'text-[#6e6e73] border-black/10 bg-white/85',
                chartTotalVal: 'text-[#007aff]',
                chartDivider: 'bg-black/10',
                chartLegendBox: 'bg-[#f5f7fa]/85 border-black/8 hover:border-[#007aff]/35',
                legendSchedCard: 'text-[#248a3d] bg-white/90 border-black/8 hover:border-[#34c759]',
                legendSchedLabel: 'text-[#248a3d]',
                legendSchedVal: 'text-[#1d1d1f]',
                legendSchedSh: 'bg-[#fff4e0] text-[#b25000] border-[#ff9f0a]/35',
                legendSchedPct: 'bg-[#e8f8ed] text-[#248a3d] border-[#34c759]/30',
                legendDelayCard: 'text-[#d70015] bg-white/90 border-black/8 hover:border-[#ff3b30]',
                legendDelayLabel: 'text-[#d70015]',
                legendDelayVal: 'text-[#1d1d1f]',
                legendDelaySh: 'bg-[#f6ebfc] text-[#8944ab] border-[#af52de]/35',
                legendDelayPct: 'bg-[#ffeceb] text-[#d70015] border-[#ff3b30]/30',
                legendMeta: 'text-[#6e6e73]',
                matrixPctCell: 'text-[#0051a8] bg-[#f5f7fa] border-black/10',
                matrixDelayRemark: 'text-[#ffffff] bg-[#ff3b30]',
                matrixSchedRemark: 'text-[#ffffff] bg-[#34c759]',
                matrixPeriodCell: 'text-[#6e6e73] bg-[#f5f5f7] border-black/8',
                matrixWppCell: 'text-[#1d1d1f] bg-[#eef2f8] border-black/8',
                matrixOkLabel: 'text-[#248a3d] bg-[#eef9f1] border-[#34c759]/30',
                matrixOkCell: 'text-[#1d1d1f] bg-white',
                matrixOkTotal: 'bg-[#e3f6e8] text-[#14532d]',
                matrixShLabel: 'text-[#d70015] bg-[#fff1f0] border-[#ff3b30]/30',
                matrixShCell: 'text-[#d70015] bg-[#fff8f7]',
                matrixShTotal: 'bg-[#ffd8d6] text-[#991b1b]',
                matrixRiwLabel: 'text-[#b25000] bg-[#fff7e8] border-[#ff9f0a]/30',
                matrixRiwCell: 'text-[#9a4400] bg-[#fffaf2]',
                matrixRiwTotal: 'bg-[#ffe8c2] text-[#7c2d12]',
                matrixFooterSched: 'text-[#248a3d] bg-[#eef9f1]',
                matrixFooterDelay: 'text-[#d70015] bg-[#fff1f0]',
                matrixFooterPct: 'text-[#0051a8] bg-[#edf4ff]',
                matrixFooterPctVal: 'bg-[#007aff] text-white',
                matrixEmptyCell: 'bg-[#f8f9fb]',
                recapWrap: 'bg-white/85 border-black/10',
                recapTh: 'bg-[#f5f5f7] text-[#1d1d1f] border-black/10',
                recapRow: 'border-black/8 hover:bg-[#f0f4fa]',
                recapText: 'text-[#1d1d1f]',
                recapMuted: 'text-[#6e6e73]'
            }
        },

        'vogue-magazine': {
            id: 'vogue-magazine',
            name: 'VOGUE Magazine',
            shortName: 'VOGUE',
            subtitle: 'Haute Couture Editorial — Crisp White, Champagne Gold, Serif & Script',
            badge: 'Special',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            showVogueOverlays: true,
            swatches: ['#ffffff', '#faf8f4', '#b8923a', '#11100f'],
            chart: {
                plotBgTop: 'rgba(255, 255, 255, 0.96)',
                plotBgBottom: 'rgba(250, 248, 244, 0.92)',
                plotWatermark: null,
                plotCorners: 'rgba(184, 146, 58, 0.42)',
                gridColor: 'rgba(184, 146, 58, 0.14)',
                borderColor: 'rgba(17, 16, 15, 0.22)',
                tickColor: '#4a433b',
                tooltipBg: 'rgba(17, 16, 15, 0.95)',
                tooltipBorder: 'rgba(212, 175, 55, 0.65)',
                tooltipTitle: '#f3dfb0',
                tooltipBody: '#faf8f4',
                delayZoneBg: 'rgba(142, 27, 34, 0.045)',
                delayZoneHatch: 'rgba(184, 146, 58, 0.11)',
                delayDivider: '#b8923a',
                delayLabel: '#8e1b22',
                donutCenterBg: '#ffffff',
                donutRingOuter: 'rgba(184, 146, 58, 0.42)',
                donutRingInner: 'rgba(17, 16, 15, 0.14)',
                donutRays: null,
                donutPctColor: '#11100f',
                donutSubColor: '#8e6b20',
                trendLine: '#b8923a',
                trendAreaTop: 'rgba(184, 146, 58, 0.22)',
                trendAreaBottom: 'rgba(255, 255, 255, 0.01)',
                trendRegression: '#11100f',
                barTrend: '#11100f',
                pointBg: '#ffffff',
                pointBorder: '#b8923a',
                sliceBorder: '#ffffff',
                sliceHoverBorder: '#b8923a',
                datalabelText: '#11100f',
                datalabelBg: 'rgba(255, 255, 255, 0.94)',
                series: {
                    sched: { fill: '#23533d', border: '#173a2a' },
                    shOnsched: { fill: '#c9a24b', border: '#8e6b20' },
                    delay: { fill: '#8e1b22', border: '#611016' },
                    shDelay: { fill: '#5b3256', border: '#3d1f3a' }
                },
                legendCaption: 'VOGUE Editorial Plate • Emerald On-Sched • Gold Potensi SH • Crimson Delay • Plum Delay SH'
            },
            export: {
                bg: '#faf8f4',
                border: '#b8923a',
                title: '#11100f',
                subtitle: '#746b60',
                thBg: '#11100f',
                thText: '#f3dfb0',
                bodyText: '#11100f',
                tableBg: '#ffffff',
                cellBorder: '#e6dcc8'
            },
            ui: {
                navInactive: 'px-3 py-1.5 rounded-[2px] text-[11px] font-semibold uppercase tracking-[0.14em] transition text-[#574f46] hover:text-[#11100f] border-b-2 border-transparent whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1.5 rounded-[2px] text-[11px] font-semibold uppercase tracking-[0.14em] transition text-[#574f46] hover:text-[#5b3256] border-b-2 border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1.5 rounded-[2px] text-[11px] font-semibold uppercase tracking-[0.14em] transition text-[#574f46] hover:text-[#8e1b22] border-b-2 border-transparent flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1.5 rounded-[2px] text-[11px] font-bold uppercase tracking-[0.16em] transition bg-transparent text-[#11100f] border-b-2 border-[#b8923a] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1.5 rounded-[2px] text-[11px] font-bold uppercase tracking-[0.16em] transition bg-transparent text-[#5b3256] border-b-2 border-[#b8923a] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1.5 rounded-[2px] text-[11px] font-bold uppercase tracking-[0.16em] transition bg-transparent text-[#8e1b22] border-b-2 border-[#b8923a] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-3 py-1.5 rounded-[2px] text-[10px] font-bold uppercase tracking-[0.14em] transition text-[#11100f] bg-white hover:bg-[#faf6ec] border border-[#11100f]/25 hover:border-[#b8923a] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navInputIdle: 'px-3.5 py-1.5 rounded-[2px] text-[10px] font-bold uppercase tracking-[0.15em] transition text-[#faf8f4] bg-[#11100f] hover:bg-[#2a2521] border border-[#b8923a] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navActionActive: 'px-3.5 py-1.5 rounded-[2px] text-[10px] font-bold uppercase tracking-[0.15em] transition text-[#11100f] bg-[#f5ebd2] border border-[#b8923a] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-[#11100f] text-[#f3dfb0] border border-[#b8923a] font-bold rounded-[2px]',
                catInactive: 'text-[#574f46] hover:text-[#11100f] hover:bg-[#faf6ec] border border-transparent rounded-[2px] font-semibold',
                closedCard: 'border-[#e6dcc8] bg-white hover:border-[#b8923a] hover:bg-[#fdfbf7]',
                closedTitle: 'text-[#11100f]',
                closedSub: 'text-[#23533d]',
                closedChip: 'bg-[#faf8f4] border-[#e6dcc8] text-[#746b60]',
                closedChipVal: 'text-[#11100f]',
                cnd3Card: 'bg-[#fff9f9] border-[#8e1b22]/30 text-[#8e1b22] hover:border-[#8e1b22]',
                cnd2Card: 'bg-[#fdfaf2] border-[#b8923a]/40 text-[#8e6b20] hover:border-[#b8923a]',
                cndTitle: 'text-[#11100f]',
                shArrivedCard: 'bg-[#faf8f4] border-[#e6dcc8] opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#fdfaf2] border-[#b8923a]/45 hover:border-[#b8923a]',
                shArrivedBadge: 'text-[#23533d] bg-[#edf6f1] border-[#23533d]/30',
                shOpenBadge: 'text-[#8e1b22] bg-[#fdf1f1] border-[#8e1b22]/30',
                chartHeader: 'bg-white border-[#e6dcc8]',
                chartTitle: 'text-[#11100f]',
                chartSub: 'text-[#8e6b20]',
                chartTotalBox: 'text-[#746b60] border-[#b8923a]/55 bg-[#fdfbf7]',
                chartTotalVal: 'text-[#11100f]',
                chartDivider: 'bg-[#b8923a]/35',
                chartLegendBox: 'bg-[#fdfbf7] border-[#e6dcc8] hover:border-[#b8923a]',
                legendSchedCard: 'text-[#23533d] bg-white border-[#e6dcc8] hover:border-[#23533d]',
                legendSchedLabel: 'text-[#23533d]',
                legendSchedVal: 'text-[#11100f]',
                legendSchedSh: 'bg-[#fbf5e6] text-[#8e6b20] border-[#b8923a]/45',
                legendSchedPct: 'bg-[#edf6f1] text-[#23533d] border-[#23533d]/30',
                legendDelayCard: 'text-[#8e1b22] bg-white border-[#e6dcc8] hover:border-[#8e1b22]',
                legendDelayLabel: 'text-[#8e1b22]',
                legendDelayVal: 'text-[#11100f]',
                legendDelaySh: 'bg-[#f6eff5] text-[#5b3256] border-[#5b3256]/35',
                legendDelayPct: 'bg-[#fdf1f1] text-[#8e1b22] border-[#8e1b22]/30',
                legendMeta: 'text-[#746b60]',
                matrixPctCell: 'text-[#8e6b20] bg-[#fdfbf7] border-[#e6dcc8]',
                matrixDelayRemark: 'text-[#ffffff] bg-[#8e1b22]',
                matrixSchedRemark: 'text-[#ffffff] bg-[#23533d]',
                matrixPeriodCell: 'text-[#574f46] bg-[#faf8f4] border-[#e6dcc8]',
                matrixWppCell: 'text-[#11100f] bg-[#f7f2e7] border-[#e6dcc8]',
                matrixOkLabel: 'text-[#23533d] bg-[#edf6f1] border-[#23533d]/30',
                matrixOkCell: 'text-[#11100f] bg-white',
                matrixOkTotal: 'bg-[#e3f1ea] text-[#173a2a]',
                matrixShLabel: 'text-[#8e1b22] bg-[#fdf1f1] border-[#8e1b22]/30',
                matrixShCell: 'text-[#8e1b22] bg-[#fffafa]',
                matrixShTotal: 'bg-[#f7dada] text-[#611016]',
                matrixRiwLabel: 'text-[#8e6b20] bg-[#fbf5e6] border-[#b8923a]/40',
                matrixRiwCell: 'text-[#755616] bg-[#fdfaf2]',
                matrixRiwTotal: 'bg-[#f4e6c2] text-[#5c420e]',
                matrixFooterSched: 'text-[#23533d] bg-[#edf6f1]',
                matrixFooterDelay: 'text-[#8e1b22] bg-[#fdf1f1]',
                matrixFooterPct: 'text-[#8e6b20] bg-[#fbf5e6]',
                matrixFooterPctVal: 'bg-[#11100f] text-[#f3dfb0]',
                matrixEmptyCell: 'bg-[#faf8f4]',
                recapWrap: 'bg-white border-[#e6dcc8]',
                recapTh: 'bg-[#11100f] text-[#f3dfb0] border-[#b8923a]/45',
                recapRow: 'border-[#eee6d8] hover:bg-[#fdfaf2]',
                recapText: 'text-[#11100f]',
                recapMuted: 'text-[#746b60]'
            }
        },

        'newspaper-times': {
            id: 'newspaper-times',
            name: 'NEWSPAPER TIMES',
            shortName: 'The Times',
            subtitle: 'Antique Broadsheet — Old Newsprint Paper, Blackletter Masthead & Press Columns',
            badge: 'Special',
            mode: 'light',
            useBatikPatterns: false,
            showGunungan: false,
            showNewspaperOverlays: true,
            swatches: ['#efe8d8', '#f6f1e3', '#161411', '#8b1e1b'],
            chart: {
                plotBgTop: 'rgba(246, 241, 227, 0.96)',
                plotBgBottom: 'rgba(235, 226, 206, 0.92)',
                plotWatermark: null,
                plotCorners: 'rgba(22, 20, 17, 0.45)',
                gridColor: 'rgba(22, 20, 17, 0.14)',
                borderColor: 'rgba(22, 20, 17, 0.72)',
                tickColor: '#26221c',
                tooltipBg: 'rgba(22, 20, 17, 0.96)',
                tooltipBorder: '#c9bca0',
                tooltipTitle: '#f4ecd8',
                tooltipBody: '#e8dec6',
                delayZoneBg: 'rgba(139, 30, 27, 0.08)',
                delayZoneHatch: 'rgba(22, 20, 17, 0.12)',
                delayDivider: '#8b1e1b',
                delayLabel: '#8b1e1b',
                donutCenterBg: '#f6f1e3',
                donutRingOuter: 'rgba(22, 20, 17, 0.65)',
                donutRingInner: 'rgba(22, 20, 17, 0.25)',
                donutRays: null,
                donutPctColor: '#161411',
                donutSubColor: '#5c5243',
                trendLine: '#161411',
                trendAreaTop: 'rgba(22, 20, 17, 0.16)',
                trendAreaBottom: 'rgba(239, 232, 216, 0.02)',
                trendRegression: '#8b1e1b',
                barTrend: '#161411',
                pointBg: '#f6f1e3',
                pointBorder: '#161411',
                sliceBorder: '#f6f1e3',
                sliceHoverBorder: '#161411',
                datalabelText: '#161411',
                datalabelBg: 'rgba(246, 241, 227, 0.94)',
                series: {
                    sched: { fill: '#2d4739', border: '#161411' },
                    shOnsched: { fill: '#a67b36', border: '#161411' },
                    delay: { fill: '#8b1e1b', border: '#161411' },
                    shDelay: { fill: '#4a3d4f', border: '#161411' }
                },
                legendCaption: 'PRESS ENGRAVING • Ink Forest On-Sched • Sepia Ochre Potensi SH • Press Crimson Delay • Charcoal Plum Delay SH'
            },
            export: {
                bg: '#efe8d8',
                border: '#161411',
                title: '#161411',
                subtitle: '#4d4437',
                thBg: '#e2d7be',
                thText: '#161411',
                bodyText: '#161411',
                tableBg: '#f6f1e3',
                cellBorder: '#26221c'
            },
            ui: {
                navInactive: 'px-3 py-1 rounded-none text-[11px] font-bold uppercase tracking-[0.12em] transition text-[#3d362c] hover:text-[#161411] hover:bg-[#e5dbc4] border-r border-[#161411]/25 whitespace-nowrap shrink-0',
                navInactivePaylater: 'px-3 py-1 rounded-none text-[11px] font-bold uppercase tracking-[0.12em] transition text-[#3d362c] hover:text-[#4a3d4f] hover:bg-[#e5dbc4] border-r border-[#161411]/25 flex items-center gap-1 whitespace-nowrap shrink-0',
                navInactiveRocket: 'px-3 py-1 rounded-none text-[11px] font-bold uppercase tracking-[0.12em] transition text-[#3d362c] hover:text-[#8b1e1b] hover:bg-[#e5dbc4] border-r border-[#161411]/25 flex items-center gap-1 whitespace-nowrap shrink-0',
                navActive: 'px-3 py-1 rounded-none text-[11px] font-black uppercase tracking-[0.13em] transition bg-[#161411] text-[#f5efe1] border-r border-[#161411] whitespace-nowrap shrink-0',
                navActivePaylater: 'px-3 py-1 rounded-none text-[11px] font-black uppercase tracking-[0.13em] transition bg-[#4a3d4f] text-[#f5efe1] border-r border-[#161411] flex items-center gap-1 whitespace-nowrap shrink-0',
                navActiveRocket: 'px-3 py-1 rounded-none text-[11px] font-black uppercase tracking-[0.13em] transition bg-[#8b1e1b] text-[#f5efe1] border-r border-[#161411] flex items-center gap-1 whitespace-nowrap shrink-0',
                navMasterIdle: 'px-2.5 py-1 rounded-none text-[10px] font-bold uppercase tracking-[0.12em] transition text-[#161411] bg-[#f6f1e3] hover:bg-[#e4dac2] border border-[#161411] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navInputIdle: 'px-3 py-1 rounded-none text-[10px] font-black uppercase tracking-[0.13em] transition text-[#f6f1e3] bg-[#161411] hover:bg-[#2f2a23] border border-[#161411] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                navActionActive: 'px-3 py-1 rounded-none text-[10px] font-black uppercase tracking-[0.13em] transition text-[#f6f1e3] bg-[#8b1e1b] border border-[#161411] flex items-center gap-1.5 whitespace-nowrap shrink-0',
                catActive: 'bg-[#161411] text-[#f6f1e3] border border-[#161411] font-bold rounded-none',
                catInactive: 'text-[#3d362c] hover:text-[#161411] hover:bg-[#e5dbc4] border border-transparent rounded-none font-bold',
                closedCard: 'border-[#161411]/35 bg-[#f6f1e3] hover:border-[#161411] hover:bg-[#ece4d0]',
                closedTitle: 'text-[#161411]',
                closedSub: 'text-[#2d4739]',
                closedChip: 'bg-[#ece4d0] border-[#161411]/30 text-[#4d4437]',
                closedChipVal: 'text-[#161411]',
                cnd3Card: 'bg-[#f7ece7] border-[#8b1e1b]/60 text-[#8b1e1b] hover:border-[#8b1e1b]',
                cnd2Card: 'bg-[#f5ecd9] border-[#8c6421]/55 text-[#6e4c14] hover:border-[#6e4c14]',
                cndTitle: 'text-[#161411]',
                shArrivedCard: 'bg-[#ede5d2] border-[#161411]/25 opacity-85 hover:opacity-100',
                shOpenCard: 'bg-[#f6eedc] border-[#8c6421]/60 hover:border-[#161411]',
                shArrivedBadge: 'text-[#2d4739] bg-[#e2ece4] border-[#2d4739]/50',
                shOpenBadge: 'text-[#8b1e1b] bg-[#f5e3e1] border-[#8b1e1b]/55',
                chartHeader: 'bg-[#ece4d0] border-[#161411]',
                chartTitle: 'text-[#161411]',
                chartSub: 'text-[#4d4437]',
                chartTotalBox: 'text-[#4d4437] border-[#161411] bg-[#f6f1e3]',
                chartTotalVal: 'text-[#161411]',
                chartDivider: 'bg-[#161411]',
                chartLegendBox: 'bg-[#efe8d8] border-[#161411]',
                legendSchedCard: 'text-[#2d4739] bg-[#f6f1e3] border-[#161411]/45 hover:border-[#161411]',
                legendSchedLabel: 'text-[#2d4739]',
                legendSchedVal: 'text-[#161411]',
                legendSchedSh: 'bg-[#f2e6cc] text-[#6e4c14] border-[#6e4c14]/50',
                legendSchedPct: 'bg-[#2d4739] text-[#f6f1e3] border-[#161411]',
                legendDelayCard: 'text-[#8b1e1b] bg-[#f6f1e3] border-[#161411]/45 hover:border-[#8b1e1b]',
                legendDelayLabel: 'text-[#8b1e1b]',
                legendDelayVal: 'text-[#161411]',
                legendDelaySh: 'bg-[#eae2ec] text-[#4a3d4f] border-[#4a3d4f]/50',
                legendDelayPct: 'bg-[#8b1e1b] text-[#f6f1e3] border-[#161411]',
                legendMeta: 'text-[#4d4437]',
                matrixPctCell: 'text-[#161411] bg-[#ece4d0] border-[#161411]/45',
                matrixDelayRemark: 'text-[#f6f1e3] bg-[#8b1e1b]',
                matrixSchedRemark: 'text-[#f6f1e3] bg-[#2d4739]',
                matrixPeriodCell: 'text-[#3d362c] bg-[#ece4d0] border-[#161411]/40',
                matrixWppCell: 'text-[#161411] bg-[#e5dbc4] border-[#161411]/45',
                matrixOkLabel: 'text-[#2d4739] bg-[#e6eee7] border-[#2d4739]/45',
                matrixOkCell: 'text-[#161411] bg-[#f6f1e3]',
                matrixOkTotal: 'bg-[#dce7de] text-[#1c3326]',
                matrixShLabel: 'text-[#8b1e1b] bg-[#f5e4e2] border-[#8b1e1b]/45',
                matrixShCell: 'text-[#8b1e1b] bg-[#f8efec]',
                matrixShTotal: 'bg-[#edd2ce] text-[#5e100e]',
                matrixRiwLabel: 'text-[#6e4c14] bg-[#f3e9d2] border-[#6e4c14]/45',
                matrixRiwCell: 'text-[#5c3e0d] bg-[#f7f0df]',
                matrixRiwTotal: 'bg-[#e8d9b5] text-[#422c07]',
                matrixFooterSched: 'text-[#2d4739] bg-[#e4ede5]',
                matrixFooterDelay: 'text-[#8b1e1b] bg-[#f4e2e0]',
                matrixFooterPct: 'text-[#161411] bg-[#e5dbc4]',
                matrixFooterPctVal: 'bg-[#161411] text-[#f6f1e3]',
                matrixEmptyCell: 'bg-[#efe8d8]',
                recapWrap: 'bg-[#f6f1e3] border-[#161411]',
                recapTh: 'bg-[#e2d7be] text-[#161411] border-[#161411]',
                recapRow: 'border-[#161411]/25 hover:bg-[#eae0c9]',
                recapText: 'text-[#161411]',
                recapMuted: 'text-[#4d4437]'
            }
        }
    };

    function createPrincessChart(c) {
        return {
            plotBgTop: c.plotBgTop,
            plotBgBottom: c.plotBgBottom,
            plotWatermark: c.plotWatermark,
            plotWatermarkStyle: c.watermarkStyle,
            plotCorners: c.plotCorners,
            gridColor: c.gridColor,
            borderColor: c.borderColor,
            tickColor: c.tickColor,
            tooltipBg: c.tooltipBg,
            tooltipBorder: c.tooltipBorder,
            tooltipTitle: c.tooltipTitle,
            tooltipBody: c.tooltipBody,
            delayZoneBg: c.delayZoneBg,
            delayZoneHatch: c.delayZoneHatch,
            delayDivider: c.delayDivider,
            delayLabel: c.delayLabel,
            donutCenterBg: c.donutCenterBg,
            donutRingOuter: c.donutRingOuter,
            donutRingInner: c.donutRingInner,
            donutRays: c.donutRays,
            donutPctColor: c.donutPctColor,
            donutSubColor: c.donutSubColor,
            trendLine: c.trendLine,
            trendAreaTop: c.trendAreaTop,
            trendAreaBottom: c.trendAreaBottom,
            trendRegression: c.trendRegression,
            barTrend: c.barTrend,
            pointBg: c.pointBg,
            pointBorder: c.pointBorder,
            sliceBorder: c.sliceBorder,
            sliceHoverBorder: c.sliceHoverBorder,
            datalabelText: c.datalabelText,
            datalabelBg: c.datalabelBg,
            series: c.series,
            legendCaption: c.legendCaption
        };
    }

    function createPrincessUi(p) {
        const isDark = p.mode === 'dark';
        return {
            navInactive: `px-3 py-1.5 rounded-md text-xs font-semibold transition text-[${p.navText}] hover:text-[${p.navHoverText}] hover:bg-[${p.navHoverBg}] whitespace-nowrap shrink-0`,
            navInactivePaylater: `px-3 py-1.5 rounded-md text-xs font-semibold transition text-[${p.navSubGold}] hover:text-white hover:bg-[${p.navHoverBg}] flex items-center gap-1 whitespace-nowrap shrink-0`,
            navInactiveRocket: `px-3 py-1.5 rounded-md text-xs font-semibold transition text-[${p.navSubRose}] hover:text-white hover:bg-[${p.navHoverBg}] flex items-center gap-1 whitespace-nowrap shrink-0`,
            navActive: `px-3 py-1.5 rounded-md text-xs font-extrabold transition bg-[${p.navActiveBg}] text-[${p.navActiveText}] shadow-md border border-[${p.navActiveBorder}] whitespace-nowrap shrink-0`,
            navActivePaylater: `px-3 py-1.5 rounded-md text-xs font-bold transition bg-[${p.payBg}] text-[${p.payText}] shadow-md border border-[${p.navActiveBorder}] flex items-center gap-1 whitespace-nowrap shrink-0`,
            navActiveRocket: `px-3 py-1.5 rounded-md text-xs font-bold transition bg-[${p.rocketBg}] text-[${p.rocketText}] shadow-md border border-[${p.navActiveBorder}] flex items-center gap-1 whitespace-nowrap shrink-0`,
            navMasterIdle: `px-3 py-1.5 rounded-md text-xs font-bold transition text-[${p.navText}] bg-[${p.navIdleBg}] hover:bg-[${p.navHoverBg}] border border-[${p.navIdleBorder}] flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0`,
            navInputIdle: `px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[${p.inputText}] bg-[${p.inputBg}] hover:brightness-110 border border-[${p.navActiveBorder}] flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0`,
            navActionActive: `px-3 py-1.5 rounded-md text-xs font-extrabold transition text-[${p.navActiveText}] bg-[${p.navActiveBg}] border border-white flex items-center gap-1.5 shadow-md whitespace-nowrap shrink-0`,
            catActive: `bg-[${p.accentSolid}] text-[${p.accentOn}] border border-[${p.accentBorder}] shadow-sm font-bold`,
            catInactive: isDark
                ? `text-[${p.textMuted}] hover:text-[${p.textPrimary}] hover:bg-[${p.surfaceHover}] border border-transparent`
                : `text-[${p.textSecondary}] hover:text-[${p.textPrimary}] hover:bg-white border border-transparent`,
            closedCard: isDark
                ? `border-[${p.okBorder}]/40 bg-[${p.okSurface}] hover:bg-[${p.okSurfaceHover}]`
                : `border-[${p.okBorder}]/35 bg-[${p.okSurface}] hover:bg-[${p.okSurfaceHover}]`,
            closedTitle: `text-[${p.okTitle}]`,
            closedSub: `text-[${p.okSub}]`,
            closedChip: isDark
                ? `bg-[${p.surfaceInset}] border-[${p.okBorder}]/45 text-[${p.textPrimary}]`
                : `bg-white border-[${p.borderStrong}] text-[${p.textSecondary}]`,
            closedChipVal: `text-[${p.okTitle}]`,
            cnd3Card: `bg-[${p.delaySurface}] border-[${p.delayBorder}]/45 text-[${p.delayTitle}]`,
            cnd2Card: `bg-[${p.warnSurface}] border-[${p.warnBorder}]/50 text-[${p.warnTitle}]`,
            cndTitle: `text-[${p.textPrimary}]`,
            shArrivedCard: `bg-[${p.okSurface}] border-[${p.okBorder}]/35 opacity-85 hover:opacity-100`,
            shOpenCard: `bg-[${p.warnSurface}] border-[${p.warnBorder}]/55`,
            shArrivedBadge: `text-[${p.okBadgeText}] bg-[${p.okBadgeBg}] border-[${p.okBorder}]`,
            shOpenBadge: `text-[${p.shBadgeText}] bg-[${p.shBadgeBg}] border-[${p.warnBorder}]`,
            chartHeader: `bg-[${p.chartHeadBg}] border-[${p.borderStrong}]/55`,
            chartTitle: `text-[${p.chartHeadTitle}]`,
            chartSub: `text-[${p.chartHeadSub}]`,
            chartTotalBox: `text-[${p.chartTotalText}] border-[${p.chartHeadSub}]/55 bg-[${p.chartTotalBg}]`,
            chartTotalVal: `text-[${p.chartTotalVal}]`,
            chartDivider: `bg-[${p.borderStrong}]/35`,
            chartLegendBox: `bg-[${p.surface2}] border-[${p.borderSubtle}]`,
            legendSchedCard: `text-[${p.schedText}] bg-[${p.schedBg}] border-[${p.schedBorder}]/45`,
            legendSchedLabel: `text-[${p.schedLabel}]`,
            legendSchedVal: `text-[${p.schedVal}]`,
            legendSchedSh: `bg-[${p.warnSurface}] text-[${p.warnTitle}] border-[${p.warnBorder}]/50`,
            legendSchedPct: isDark
                ? `bg-[${p.surfaceInset}] text-[${p.schedVal}] border-[${p.schedBorder}]/55`
                : `bg-white text-[${p.schedVal}] border-[${p.schedBorder}]/45`,
            legendDelayCard: `text-[${p.delayTitle}] bg-[${p.delaySurface}] border-[${p.delayBorder}]/45`,
            legendDelayLabel: `text-[${p.delaySub}]`,
            legendDelayVal: `text-[${p.delayVal}]`,
            legendDelaySh: `bg-[${p.shDelayBg}] text-[${p.shDelayText}] border-[${p.shDelayBorder}]/50`,
            legendDelayPct: isDark
                ? `bg-[${p.surfaceInset}] text-[${p.delaySub}] border-[${p.delayBorder}]/55`
                : `bg-white text-[${p.delayTitle}] border-[${p.delayBorder}]/45`,
            legendMeta: `text-[${p.textMuted}]`,
            matrixPctCell: `text-[${p.accentOn}] bg-[${p.accentSolid}] border-[${p.accentBorder}]`,
            matrixDelayRemark: `text-white bg-[${p.delayStrongBg}]`,
            matrixSchedRemark: `text-[${p.schedBadgeText}] bg-[${p.schedStrongBg}]`,
            matrixPeriodCell: `text-[${p.textPrimary}] bg-[${p.surface2}] border-[${p.borderSubtle}]`,
            matrixWppCell: `text-[${p.accentText}] bg-[${p.surfaceInset}] border-[${p.borderStrong}]`,
            matrixOkLabel: `text-[${p.okTitle}] bg-[${p.okSurface}] border-[${p.okBorder}]/40`,
            matrixOkCell: `text-[${p.textPrimary}] bg-[${p.surface}]`,
            matrixOkTotal: `bg-[${p.okBadgeBg}] text-[${p.okBadgeText}]`,
            matrixShLabel: `text-[${p.delayTitle}] bg-[${p.delaySurface}] border-[${p.delayBorder}]/40`,
            matrixShCell: `text-[${p.delayTitle}] bg-[${p.delayCellBg}]`,
            matrixShTotal: `bg-[${p.delayTotalBg}] text-[${p.delayTotalText}]`,
            matrixRiwLabel: `text-[${p.warnTitle}] bg-[${p.warnSurface}] border-[${p.warnBorder}]/45`,
            matrixRiwCell: `text-[${p.warnTitle}] bg-[${p.warnCellBg}]`,
            matrixRiwTotal: `bg-[${p.warnTotalBg}] text-[${p.warnTotalText}]`,
            matrixFooterSched: `text-[${p.okTitle}] bg-[${p.okSurface}]`,
            matrixFooterDelay: `text-[${p.delayTitle}] bg-[${p.delaySurface}]`,
            matrixFooterPct: `text-[${p.textPrimary}] bg-[${p.surface2}]`,
            matrixFooterPctVal: `bg-[${p.accentSolid}] text-[${p.accentOn}]`,
            matrixEmptyCell: `bg-[${p.surfaceInset}]`,
            recapWrap: `bg-[${p.surface}] border-[${p.borderSubtle}]`,
            recapTh: `bg-[${p.thBg}] text-[${p.thText}] border-[${p.borderStrong}]/45`,
            recapRow: `border-[${p.borderSubtle}] hover:bg-[${p.surfaceHover}]`,
            recapText: `text-[${p.textPrimary}]`,
            recapMuted: `text-[${p.textMuted}]`
        };
    }

    function registerPrincessTheme(spec) {
        EWIP_THEMES[spec.id] = {
            id: spec.id,
            name: spec.name,
            shortName: spec.shortName,
            subtitle: spec.subtitle,
            badge: spec.badge,
            category: 'Disney Princess',
            mode: spec.mode,
            useBatikPatterns: false,
            showGunungan: false,
            showPrincessOverlays: true,
            swatches: spec.swatches,
            chart: createPrincessChart(spec.chart),
            export: spec.export,
            ui: createPrincessUi(spec.ui)
        };
    }

    const DISNEY_PRINCESS_SPECS = [
        {
            id: 'princess-elsa',
            name: 'Princess Elsa (Frozen • Ice Palace)',
            shortName: 'Elsa',
            subtitle: 'Kristal es Arendelle, biru glasial & aurora berkilau (Frozen)',
            badge: 'Elsa • Ice',
            mode: 'light',
            swatches: ['#0284c7', '#7dd3fc', '#0c2442', '#eef7ff'],
            chart: {
                plotBgTop: 'rgba(248, 252, 255, 0.97)', plotBgBottom: 'rgba(224, 242, 254, 0.85)',
                plotWatermark: 'rgba(2, 132, 199, 0.14)', watermarkStyle: 'snowflakes', plotCorners: 'rgba(56, 189, 248, 0.72)',
                gridColor: 'rgba(12, 74, 110, 0.09)', borderColor: 'rgba(2, 132, 199, 0.34)', tickColor: '#0c4a6e',
                tooltipBg: 'rgba(12, 36, 66, 0.96)', tooltipBorder: '#7dd3fc', tooltipTitle: '#bae6fd', tooltipBody: '#f0f9ff',
                delayZoneBg: 'rgba(225, 29, 72, 0.08)', delayZoneHatch: 'rgba(225, 29, 72, 0.14)', delayDivider: '#e11d48', delayLabel: '#be123c',
                donutCenterBg: '#f8fcff', donutRingOuter: 'rgba(56, 189, 248, 0.78)', donutRingInner: 'rgba(2, 132, 199, 0.32)', donutRays: 'rgba(125, 211, 252, 0.55)',
                donutPctColor: '#0c2442', donutSubColor: '#0369a1',
                trendLine: '#0284c7', trendAreaTop: 'rgba(56, 189, 248, 0.28)', trendAreaBottom: 'rgba(224, 242, 254, 0.02)', trendRegression: '#06b6d4', barTrend: '#0c2442',
                pointBg: '#ffffff', pointBorder: '#0284c7', sliceBorder: '#ffffff', sliceHoverBorder: '#0284c7',
                datalabelText: '#ffffff', datalabelBg: 'rgba(12, 36, 66, 0.88)',
                series: { sched: { fill: '#0284c7', border: '#0369a1' }, shOnsched: { fill: '#38bdf8', border: '#0284c7' }, delay: { fill: '#e11d48', border: '#be123c' }, shDelay: { fill: '#7c3aed', border: '#6d28d9' } },
                legendCaption: 'Glacial Blue = On-Sched • Aurora Frost = Potensi SH • Crimson = Delay • Royal Violet = Delay SH'
            },
            export: { bg: '#eef7ff', border: '#38bdf8', title: '#0c2442', subtitle: '#0369a1', thBg: '#0c2442', thText: '#e0f2fe', bodyText: '#0f172a', tableBg: '#ffffff', cellBorder: '#bae6fd' },
            ui: {
                mode: 'light', navText: '#e0f2fe', navHoverText: '#ffffff', navHoverBg: '#075985', navSubGold: '#bae6fd', navSubRose: '#c4b5fd',
                navActiveBg: '#7dd3fc', navActiveText: '#0c2442', navActiveBorder: '#ffffff',
                payBg: '#6366f1', payText: '#ffffff', rocketBg: '#0284c7', rocketText: '#ffffff',
                navIdleBg: '#103561', navIdleBorder: '#7dd3fc', inputBg: '#bae6fd', inputText: '#0c2442',
                accentSolid: '#0284c7', accentOn: '#ffffff', accentBorder: '#7dd3fc', accentText: '#0369a1',
                textPrimary: '#0c2442', textSecondary: '#0369a1', textMuted: '#3b6a8c',
                surface: '#ffffff', surface2: '#f0f9ff', surfaceHover: '#e0f2fe', surfaceInset: '#f5faff',
                borderSubtle: '#bae6fd', borderStrong: '#38bdf8', thBg: '#0c2442', thText: '#e0f2fe',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fff1f2', delayBorder: '#f43f5e', delayTitle: '#9f1239', delaySub: '#be123c', delayVal: '#881337', delayCellBg: '#fff5f7', delayTotalBg: '#fecdd3', delayTotalText: '#881337', delayStrongBg: '#be123c',
                warnSurface: '#e0f2fe', warnBorder: '#0284c7', warnTitle: '#0c4a6e', warnCellBg: '#f0f9ff', warnTotalBg: '#bae6fd', warnTotalText: '#0c2442',
                shBadgeBg: '#0284c7', shBadgeText: '#ffffff',
                shDelayBg: '#ede9fe', shDelayText: '#5b21b6', shDelayBorder: '#8b5cf6',
                chartHeadBg: '#0c2442', chartHeadTitle: '#f0f9ff', chartHeadSub: '#7dd3fc', chartTotalBg: '#071830', chartTotalText: '#bae6fd', chartTotalVal: '#ffffff',
                schedBg: '#e0f2fe', schedBorder: '#0284c7', schedText: '#0369a1', schedLabel: '#0284c7', schedVal: '#0c2442', schedStrongBg: '#0284c7', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-rapunzel',
            name: 'Princess Rapunzel (Tangled • Floating Lantern)',
            shortName: 'Rapunzel',
            subtitle: 'Ungu lavender Corona & cahaya lentera emas mengambang (Tangled)',
            badge: 'Rapunzel',
            mode: 'light',
            swatches: ['#7e22ce', '#f59e0b', '#e9d5ff', '#faf5ff'],
            chart: {
                plotBgTop: 'rgba(255, 252, 255, 0.97)', plotBgBottom: 'rgba(243, 232, 255, 0.85)',
                plotWatermark: 'rgba(126, 34, 206, 0.13)', watermarkStyle: 'stars', plotCorners: 'rgba(245, 158, 11, 0.72)',
                gridColor: 'rgba(88, 28, 135, 0.09)', borderColor: 'rgba(126, 34, 206, 0.34)', tickColor: '#581c87',
                tooltipBg: 'rgba(59, 7, 100, 0.96)', tooltipBorder: '#fbbf24', tooltipTitle: '#fef3c7', tooltipBody: '#f3e8ff',
                delayZoneBg: 'rgba(225, 29, 72, 0.08)', delayZoneHatch: 'rgba(225, 29, 72, 0.14)', delayDivider: '#e11d48', delayLabel: '#be123c',
                donutCenterBg: '#fdfaff', donutRingOuter: 'rgba(168, 85, 247, 0.78)', donutRingInner: 'rgba(245, 158, 11, 0.45)', donutRays: 'rgba(251, 191, 36, 0.5)',
                donutPctColor: '#3b0764', donutSubColor: '#7e22ce',
                trendLine: '#7e22ce', trendAreaTop: 'rgba(168, 85, 247, 0.28)', trendAreaBottom: 'rgba(250, 245, 255, 0.02)', trendRegression: '#f59e0b', barTrend: '#3b0764',
                pointBg: '#ffffff', pointBorder: '#7e22ce', sliceBorder: '#ffffff', sliceHoverBorder: '#f59e0b',
                datalabelText: '#ffffff', datalabelBg: 'rgba(59, 7, 100, 0.88)',
                series: { sched: { fill: '#7e22ce', border: '#6b21a8' }, shOnsched: { fill: '#f59e0b', border: '#d97706' }, delay: { fill: '#e11d48', border: '#be123c' }, shDelay: { fill: '#4c1d95', border: '#3b0764' } },
                legendCaption: 'Corona Violet = On-Sched • Lantern Gold = Potensi SH • Crimson = Delay • Midnight Plum = Delay SH'
            },
            export: { bg: '#faf5ff', border: '#c084fc', title: '#3b0764', subtitle: '#7e22ce', thBg: '#581c87', thText: '#fef3c7', bodyText: '#3b0764', tableBg: '#ffffff', cellBorder: '#e9d5ff' },
            ui: {
                mode: 'light', navText: '#f3e8ff', navHoverText: '#ffffff', navHoverBg: '#6b21a8', navSubGold: '#fde68a', navSubRose: '#fbcfe8',
                navActiveBg: '#fbbf24', navActiveText: '#3b0764', navActiveBorder: '#ffffff',
                payBg: '#9333ea', payText: '#ffffff', rocketBg: '#db2777', rocketText: '#ffffff',
                navIdleBg: '#4c1d95', navIdleBorder: '#d8b4fe', inputBg: '#fde68a', inputText: '#3b0764',
                accentSolid: '#7e22ce', accentOn: '#ffffff', accentBorder: '#fbbf24', accentText: '#6b21a8',
                textPrimary: '#3b0764', textSecondary: '#6b21a8', textMuted: '#7e22ce',
                surface: '#ffffff', surface2: '#faf5ff', surfaceHover: '#f3e8ff', surfaceInset: '#fdfaff',
                borderSubtle: '#e9d5ff', borderStrong: '#c084fc', thBg: '#581c87', thText: '#fef3c7',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fff1f2', delayBorder: '#f43f5e', delayTitle: '#9f1239', delaySub: '#be123c', delayVal: '#881337', delayCellBg: '#fff5f7', delayTotalBg: '#fecdd3', delayTotalText: '#881337', delayStrongBg: '#be123c',
                warnSurface: '#fef3c7', warnBorder: '#f59e0b', warnTitle: '#92400e', warnCellBg: '#fffbeb', warnTotalBg: '#fde68a', warnTotalText: '#451a03',
                shBadgeBg: '#d97706', shBadgeText: '#ffffff',
                shDelayBg: '#f3e8ff', shDelayText: '#581c87', shDelayBorder: '#a855f7',
                chartHeadBg: '#4c1d95', chartHeadTitle: '#faf5ff', chartHeadSub: '#fde68a', chartTotalBg: '#3b0764', chartTotalText: '#f3e8ff', chartTotalVal: '#fef3c7',
                schedBg: '#f3e8ff', schedBorder: '#9333ea', schedText: '#6b21a8', schedLabel: '#7e22ce', schedVal: '#3b0764', schedStrongBg: '#7e22ce', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-vanellope',
            name: 'Vanellope (Wreck-It Ralph • Sugar Rush)',
            shortName: 'Vanellope',
            subtitle: 'Mint permen Sugar Rush, frosting pink cerah & kilau pixel arcade',
            badge: 'Vanellope',
            mode: 'light',
            swatches: ['#0d9488', '#ec4899', '#99f6e4', '#ecfdf9'],
            chart: {
                plotBgTop: 'rgba(248, 255, 253, 0.97)', plotBgBottom: 'rgba(204, 251, 241, 0.80)',
                plotWatermark: 'rgba(13, 148, 136, 0.14)', watermarkStyle: 'diamonds', plotCorners: 'rgba(236, 72, 153, 0.72)',
                gridColor: 'rgba(15, 118, 110, 0.10)', borderColor: 'rgba(13, 148, 136, 0.36)', tickColor: '#115e59',
                tooltipBg: 'rgba(15, 41, 38, 0.96)', tooltipBorder: '#5eead4', tooltipTitle: '#f9a8d4', tooltipBody: '#f0fdfa',
                delayZoneBg: 'rgba(236, 72, 153, 0.09)', delayZoneHatch: 'rgba(236, 72, 153, 0.18)', delayDivider: '#db2777', delayLabel: '#9d174d',
                donutCenterBg: '#f8fffd', donutRingOuter: 'rgba(20, 184, 166, 0.80)', donutRingInner: 'rgba(236, 72, 153, 0.48)', donutRays: 'rgba(94, 234, 212, 0.55)',
                donutPctColor: '#0f2926', donutSubColor: '#0f766e',
                trendLine: '#0d9488', trendAreaTop: 'rgba(20, 184, 166, 0.28)', trendAreaBottom: 'rgba(236, 253, 245, 0.02)', trendRegression: '#ec4899', barTrend: '#0f2926',
                pointBg: '#ffffff', pointBorder: '#ec4899', sliceBorder: '#ffffff', sliceHoverBorder: '#0d9488',
                datalabelText: '#ffffff', datalabelBg: 'rgba(15, 41, 38, 0.88)',
                series: { sched: { fill: '#0d9488', border: '#0f766e' }, shOnsched: { fill: '#f59e0b', border: '#d97706' }, delay: { fill: '#ec4899', border: '#be185d' }, shDelay: { fill: '#8b5cf6', border: '#6d28d9' } },
                legendCaption: 'Sugar Mint = On-Sched • Caramel Gold = Potensi SH • Candy Pink = Delay • Gummy Violet = Delay SH'
            },
            export: { bg: '#ecfdf9', border: '#14b8a6', title: '#0f2926', subtitle: '#0f766e', thBg: '#0f766e', thText: '#f0fdfa', bodyText: '#0f2926', tableBg: '#ffffff', cellBorder: '#99f6e4' },
            ui: {
                mode: 'light', navText: '#f0fdfa', navHoverText: '#ffffff', navHoverBg: '#115e59', navSubGold: '#fde68a', navSubRose: '#fbcfe8',
                navActiveBg: '#ec4899', navActiveText: '#ffffff', navActiveBorder: '#ffffff',
                payBg: '#8b5cf6', payText: '#ffffff', rocketBg: '#f43f5e', rocketText: '#ffffff',
                navIdleBg: '#134e4a', navIdleBorder: '#5eead4', inputBg: '#99f6e4', inputText: '#0f2926',
                accentSolid: '#0d9488', accentOn: '#ffffff', accentBorder: '#5eead4', accentText: '#0f766e',
                textPrimary: '#0f2926', textSecondary: '#0f766e', textMuted: '#115e59',
                surface: '#ffffff', surface2: '#f0fdfa', surfaceHover: '#ccfbf1', surfaceInset: '#f5fffd',
                borderSubtle: '#99f6e4', borderStrong: '#14b8a6', thBg: '#0f766e', thText: '#f0fdfa',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fdf2f8', delayBorder: '#ec4899', delayTitle: '#9d174d', delaySub: '#be185d', delayVal: '#831843', delayCellBg: '#fff5fa', delayTotalBg: '#fbcfe8', delayTotalText: '#831843', delayStrongBg: '#db2777',
                warnSurface: '#fef3c7', warnBorder: '#f59e0b', warnTitle: '#92400e', warnCellBg: '#fffbeb', warnTotalBg: '#fde68a', warnTotalText: '#451a03',
                shBadgeBg: '#ec4899', shBadgeText: '#ffffff',
                shDelayBg: '#ede9fe', shDelayText: '#5b21b6', shDelayBorder: '#8b5cf6',
                chartHeadBg: '#0f766e', chartHeadTitle: '#ffffff', chartHeadSub: '#f9a8d4', chartTotalBg: '#0f2926', chartTotalText: '#99f6e4', chartTotalVal: '#ffffff',
                schedBg: '#f0fdfa', schedBorder: '#0d9488', schedText: '#0f766e', schedLabel: '#0d9488', schedVal: '#0f2926', schedStrongBg: '#0d9488', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-snow-white',
            name: 'Princess Snow White (Apple & Royal Gold)',
            shortName: 'Snow White',
            subtitle: 'Putih porselen, biru safir kerajaan, pita apel merah & emas klasik',
            badge: 'Snow White',
            mode: 'light',
            swatches: ['#1d4ed8', '#dc2626', '#f59e0b', '#fffdf7'],
            chart: {
                plotBgTop: 'rgba(255, 253, 247, 0.97)', plotBgBottom: 'rgba(239, 246, 255, 0.85)',
                plotWatermark: 'rgba(29, 78, 216, 0.11)', watermarkStyle: 'diamonds', plotCorners: 'rgba(220, 38, 38, 0.65)',
                gridColor: 'rgba(30, 58, 138, 0.09)', borderColor: 'rgba(29, 78, 216, 0.34)', tickColor: '#1e3a8a',
                tooltipBg: 'rgba(23, 37, 84, 0.96)', tooltipBorder: '#fbbf24', tooltipTitle: '#fef3c7', tooltipBody: '#eff6ff',
                delayZoneBg: 'rgba(220, 38, 38, 0.09)', delayZoneHatch: 'rgba(220, 38, 38, 0.16)', delayDivider: '#dc2626', delayLabel: '#b91c1c',
                donutCenterBg: '#fffdf7', donutRingOuter: 'rgba(29, 78, 216, 0.78)', donutRingInner: 'rgba(245, 158, 11, 0.45)', donutRays: 'rgba(251, 191, 36, 0.48)',
                donutPctColor: '#172554', donutSubColor: '#1d4ed8',
                trendLine: '#1d4ed8', trendAreaTop: 'rgba(37, 99, 235, 0.26)', trendAreaBottom: 'rgba(255, 253, 247, 0.02)', trendRegression: '#dc2626', barTrend: '#172554',
                pointBg: '#ffffff', pointBorder: '#dc2626', sliceBorder: '#fffdf7', sliceHoverBorder: '#f59e0b',
                datalabelText: '#ffffff', datalabelBg: 'rgba(23, 37, 84, 0.88)',
                series: { sched: { fill: '#1d4ed8', border: '#1e40af' }, shOnsched: { fill: '#f59e0b', border: '#d97706' }, delay: { fill: '#dc2626', border: '#b91c1c' }, shDelay: { fill: '#7f1d1d', border: '#450a0a' } },
                legendCaption: 'Royal Sapphire = On-Sched • Golden Cape = Potensi SH • Crimson Apple = Delay • Berry = Delay SH'
            },
            export: { bg: '#fffdf7', border: '#3b82f6', title: '#172554', subtitle: '#1d4ed8', thBg: '#1e3a8a', thText: '#fef3c7', bodyText: '#1e293b', tableBg: '#ffffff', cellBorder: '#dbeafe' },
            ui: {
                mode: 'light', navText: '#eff6ff', navHoverText: '#ffffff', navHoverBg: '#1d4ed8', navSubGold: '#fde68a', navSubRose: '#fecaca',
                navActiveBg: '#fbbf24', navActiveText: '#172554', navActiveBorder: '#ffffff',
                payBg: '#dc2626', payText: '#ffffff', rocketBg: '#be123c', rocketText: '#ffffff',
                navIdleBg: '#172554', navIdleBorder: '#93c5fd', inputBg: '#dc2626', inputText: '#ffffff',
                accentSolid: '#1d4ed8', accentOn: '#ffffff', accentBorder: '#fbbf24', accentText: '#1e40af',
                textPrimary: '#172554', textSecondary: '#1e40af', textMuted: '#475569',
                surface: '#ffffff', surface2: '#fffdf7', surfaceHover: '#fef9c3', surfaceInset: '#f8fafc',
                borderSubtle: '#dbeafe', borderStrong: '#f59e0b', thBg: '#1e3a8a', thText: '#fef3c7',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fef2f2', delayBorder: '#dc2626', delayTitle: '#991b1b', delaySub: '#dc2626', delayVal: '#7f1d1d', delayCellBg: '#fff5f5', delayTotalBg: '#fecaca', delayTotalText: '#7f1d1d', delayStrongBg: '#dc2626',
                warnSurface: '#fef3c7', warnBorder: '#f59e0b', warnTitle: '#92400e', warnCellBg: '#fffbeb', warnTotalBg: '#fde68a', warnTotalText: '#451a03',
                shBadgeBg: '#dc2626', shBadgeText: '#ffffff',
                shDelayBg: '#fee2e2', shDelayText: '#7f1d1d', shDelayBorder: '#ef4444',
                chartHeadBg: '#1e3a8a', chartHeadTitle: '#fffdf7', chartHeadSub: '#fde68a', chartTotalBg: '#172554', chartTotalText: '#dbeafe', chartTotalVal: '#fef3c7',
                schedBg: '#eff6ff', schedBorder: '#2563eb', schedText: '#1e40af', schedLabel: '#1d4ed8', schedVal: '#172554', schedStrongBg: '#1d4ed8', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-belle',
            name: 'Princess Belle (Enchanted Rose & Gold)',
            shortName: 'Belle',
            subtitle: 'Ballroom biru malam, gaun emas berkilau & mawar merah abadi',
            badge: 'Belle • Dark',
            mode: 'dark',
            swatches: ['#0b1224', '#eab308', '#e11d48', '#17223b'],
            chart: {
                plotBgTop: 'rgba(19, 29, 54, 0.96)', plotBgBottom: 'rgba(11, 18, 36, 0.99)',
                plotWatermark: 'rgba(234, 179, 8, 0.12)', watermarkStyle: 'stars', plotCorners: 'rgba(250, 204, 21, 0.72)',
                gridColor: 'rgba(254, 240, 138, 0.08)', borderColor: 'rgba(234, 179, 8, 0.36)', tickColor: '#fef08a',
                tooltipBg: 'rgba(11, 18, 36, 0.97)', tooltipBorder: '#eab308', tooltipTitle: '#fef08a', tooltipBody: '#fffbeb',
                delayZoneBg: 'rgba(225, 29, 72, 0.14)', delayZoneHatch: 'rgba(225, 29, 72, 0.24)', delayDivider: '#fb7185', delayLabel: '#fecdd3',
                donutCenterBg: '#101930', donutRingOuter: 'rgba(234, 179, 8, 0.80)', donutRingInner: 'rgba(225, 29, 72, 0.50)', donutRays: 'rgba(250, 204, 21, 0.32)',
                donutPctColor: '#fef9c3', donutSubColor: '#fde047',
                trendLine: '#facc15', trendAreaTop: 'rgba(234, 179, 8, 0.24)', trendAreaBottom: 'rgba(234, 179, 8, 0.02)', trendRegression: '#fb7185', barTrend: '#fde047',
                pointBg: '#0b1224', pointBorder: '#facc15', sliceBorder: '#101930', sliceHoverBorder: '#fde047',
                datalabelText: '#0b1224', datalabelBg: 'rgba(250, 204, 21, 0.94)',
                series: { sched: { fill: '#eab308', border: '#fef08a' }, shOnsched: { fill: '#38bdf8', border: '#bae6fd' }, delay: { fill: '#e11d48', border: '#fda4af' }, shDelay: { fill: '#9333ea', border: '#e9d5ff' } },
                legendCaption: 'Ballroom Gold = On-Sched • Starlight = Potensi SH • Enchanted Rose = Delay • Royal Velvet = Delay SH'
            },
            export: { bg: '#0b1224', border: '#eab308', title: '#fef9c3', subtitle: '#fde047', thBg: '#17223b', thText: '#fef08a', bodyText: '#fefce8', tableBg: '#111a30', cellBorder: '#2a3759' },
            ui: {
                mode: 'dark', navText: '#fef9c3', navHoverText: '#ffffff', navHoverBg: '#1f2d4d', navSubGold: '#fde047', navSubRose: '#fda4af',
                navActiveBg: '#eab308', navActiveText: '#0b1224', navActiveBorder: '#fef9c3',
                payBg: '#7c3aed', payText: '#ffffff', rocketBg: '#e11d48', rocketText: '#ffffff',
                navIdleBg: '#17223b', navIdleBorder: '#eab308', inputBg: '#facc15', inputText: '#0b1224',
                accentSolid: '#eab308', accentOn: '#0b1224', accentBorder: '#fef08a', accentText: '#fde047',
                textPrimary: '#fefce8', textSecondary: '#fde047', textMuted: '#cbd5e1',
                surface: '#111a30', surface2: '#17223b', surfaceHover: '#1f2d4d', surfaceInset: '#0b1224',
                borderSubtle: '#2a3759', borderStrong: '#eab308', thBg: '#17223b', thText: '#fef08a',
                okSurface: '#0d261f', okSurfaceHover: '#13382e', okBorder: '#34d399', okTitle: '#6ee7b7', okSub: '#34d399', okBadgeBg: '#064e3b', okBadgeText: '#a7f3d0',
                delaySurface: '#2e101c', delayBorder: '#fb7185', delayTitle: '#fecdd3', delaySub: '#fda4af', delayVal: '#ffffff', delayCellBg: '#230d17', delayTotalBg: '#881337', delayTotalText: '#ffe4e6', delayStrongBg: '#be123c',
                warnSurface: '#29200b', warnBorder: '#eab308', warnTitle: '#fef08a', warnCellBg: '#1f1809', warnTotalBg: '#713f12', warnTotalText: '#fef9c3',
                shBadgeBg: '#eab308', shBadgeText: '#0b1224',
                shDelayBg: '#24143a', shDelayText: '#e9d5ff', shDelayBorder: '#a855f7',
                chartHeadBg: '#17223b', chartHeadTitle: '#fefce8', chartHeadSub: '#fde047', chartTotalBg: '#0b1224', chartTotalText: '#fef08a', chartTotalVal: '#ffffff',
                schedBg: '#182440', schedBorder: '#eab308', schedText: '#fef08a', schedLabel: '#fde047', schedVal: '#ffffff', schedStrongBg: '#eab308', schedBadgeText: '#0b1224'
            }
        },
        {
            id: 'princess-jasmine',
            name: 'Princess Jasmine (Agrabah • Peacock Gold)',
            shortName: 'Jasmine',
            subtitle: 'Pirus merak Agrabah, langit malam Arab & emas istana sultan',
            badge: 'Jasmine • Dark',
            mode: 'dark',
            swatches: ['#041f24', '#14b8a6', '#f59e0b', '#0a333b'],
            chart: {
                plotBgTop: 'rgba(10, 51, 59, 0.96)', plotBgBottom: 'rgba(4, 31, 36, 0.99)',
                plotWatermark: 'rgba(45, 212, 191, 0.12)', watermarkStyle: 'arabesque', plotCorners: 'rgba(245, 158, 11, 0.72)',
                gridColor: 'rgba(153, 246, 228, 0.08)', borderColor: 'rgba(20, 184, 166, 0.36)', tickColor: '#99f6e4',
                tooltipBg: 'rgba(4, 31, 36, 0.97)', tooltipBorder: '#f59e0b', tooltipTitle: '#fde68a', tooltipBody: '#ecfeff',
                delayZoneBg: 'rgba(225, 29, 72, 0.14)', delayZoneHatch: 'rgba(225, 29, 72, 0.24)', delayDivider: '#fb7185', delayLabel: '#fecdd3',
                donutCenterBg: '#06262c', donutRingOuter: 'rgba(45, 212, 191, 0.80)', donutRingInner: 'rgba(245, 158, 11, 0.55)', donutRays: 'rgba(94, 234, 212, 0.28)',
                donutPctColor: '#ecfeff', donutSubColor: '#fcd34d',
                trendLine: '#2dd4bf', trendAreaTop: 'rgba(45, 212, 191, 0.24)', trendAreaBottom: 'rgba(20, 184, 166, 0.02)', trendRegression: '#fbbf24', barTrend: '#fcd34d',
                pointBg: '#041f24', pointBorder: '#2dd4bf', sliceBorder: '#06262c', sliceHoverBorder: '#fcd34d',
                datalabelText: '#041f24', datalabelBg: 'rgba(94, 234, 212, 0.94)',
                series: { sched: { fill: '#14b8a6', border: '#99f6e4' }, shOnsched: { fill: '#f59e0b', border: '#fde68a' }, delay: { fill: '#f43f5e', border: '#fecdd3' }, shDelay: { fill: '#a855f7', border: '#e9d5ff' } },
                legendCaption: 'Peacock Teal = On-Sched • Palace Gold = Potensi SH • Ruby = Delay • Amethyst = Delay SH'
            },
            export: { bg: '#041f24', border: '#2dd4bf', title: '#ecfeff', subtitle: '#fcd34d', thBg: '#0a333b', thText: '#99f6e4', bodyText: '#ecfeff', tableBg: '#072a30', cellBorder: '#164e59' },
            ui: {
                mode: 'dark', navText: '#ccfbf1', navHoverText: '#ffffff', navHoverBg: '#134e59', navSubGold: '#fcd34d', navSubRose: '#e9d5ff',
                navActiveBg: '#2dd4bf', navActiveText: '#041f24', navActiveBorder: '#fef3c7',
                payBg: '#9333ea', payText: '#ffffff', rocketBg: '#f59e0b', rocketText: '#041f24',
                navIdleBg: '#0a333b', navIdleBorder: '#2dd4bf', inputBg: '#f59e0b', inputText: '#041f24',
                accentSolid: '#2dd4bf', accentOn: '#041f24', accentBorder: '#fcd34d', accentText: '#5eead4',
                textPrimary: '#ecfeff', textSecondary: '#5eead4', textMuted: '#94d2bd',
                surface: '#072a30', surface2: '#0a333b', surfaceHover: '#11454f', surfaceInset: '#041f24',
                borderSubtle: '#164e59', borderStrong: '#2dd4bf', thBg: '#0a333b', thText: '#99f6e4',
                okSurface: '#072e24', okSurfaceHover: '#0d4234', okBorder: '#34d399', okTitle: '#6ee7b7', okSub: '#34d399', okBadgeBg: '#064e3b', okBadgeText: '#a7f3d0',
                delaySurface: '#2e101c', delayBorder: '#fb7185', delayTitle: '#fecdd3', delaySub: '#fda4af', delayVal: '#ffffff', delayCellBg: '#230d17', delayTotalBg: '#881337', delayTotalText: '#ffe4e6', delayStrongBg: '#e11d48',
                warnSurface: '#291e09', warnBorder: '#f59e0b', warnTitle: '#fde68a', warnCellBg: '#1f1707', warnTotalBg: '#78350f', warnTotalText: '#fef3c7',
                shBadgeBg: '#f59e0b', shBadgeText: '#041f24',
                shDelayBg: '#28143d', shDelayText: '#e9d5ff', shDelayBorder: '#a855f7',
                chartHeadBg: '#0a333b', chartHeadTitle: '#ecfeff', chartHeadSub: '#fcd34d', chartTotalBg: '#041f24', chartTotalText: '#99f6e4', chartTotalVal: '#ffffff',
                schedBg: '#0a3840', schedBorder: '#2dd4bf', schedText: '#99f6e4', schedLabel: '#5eead4', schedVal: '#ffffff', schedStrongBg: '#2dd4bf', schedBadgeText: '#041f24'
            }
        },
        {
            id: 'princess-ariel',
            name: 'Princess Ariel (Atlantica • Seafoam & Coral)',
            shortName: 'Ariel',
            subtitle: 'Biru laguna Atlantica, aksen rambut koral cerah & kerang ungu laut',
            badge: 'Ariel • Ocean',
            mode: 'light',
            swatches: ['#0891b2', '#e11d48', '#7c3aed', '#ecfeff'],
            chart: {
                plotBgTop: 'rgba(244, 254, 255, 0.97)', plotBgBottom: 'rgba(207, 250, 254, 0.82)',
                plotWatermark: 'rgba(8, 145, 178, 0.13)', watermarkStyle: 'waves', plotCorners: 'rgba(225, 29, 72, 0.65)',
                gridColor: 'rgba(14, 116, 144, 0.09)', borderColor: 'rgba(8, 145, 178, 0.34)', tickColor: '#155e75',
                tooltipBg: 'rgba(22, 78, 99, 0.96)', tooltipBorder: '#67e8f9', tooltipTitle: '#cffafe', tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(225, 29, 72, 0.08)', delayZoneHatch: 'rgba(225, 29, 72, 0.15)', delayDivider: '#e11d48', delayLabel: '#be123c',
                donutCenterBg: '#f6feff', donutRingOuter: 'rgba(6, 182, 212, 0.78)', donutRingInner: 'rgba(124, 58, 237, 0.35)', donutRays: 'rgba(103, 232, 249, 0.5)',
                donutPctColor: '#083344', donutSubColor: '#0e7490',
                trendLine: '#0891b2', trendAreaTop: 'rgba(6, 182, 212, 0.28)', trendAreaBottom: 'rgba(236, 254, 255, 0.02)', trendRegression: '#e11d48', barTrend: '#083344',
                pointBg: '#ffffff', pointBorder: '#e11d48', sliceBorder: '#ffffff', sliceHoverBorder: '#7c3aed',
                datalabelText: '#ffffff', datalabelBg: 'rgba(22, 78, 99, 0.88)',
                series: { sched: { fill: '#0891b2', border: '#0e7490' }, shOnsched: { fill: '#7c3aed', border: '#6d28d9' }, delay: { fill: '#e11d48', border: '#be123c' }, shDelay: { fill: '#9f1239', border: '#881337' } },
                legendCaption: 'Atlantica Aqua = On-Sched • Seashell Violet = Potensi SH • Coral Red = Delay • Deep Reef = Delay SH'
            },
            export: { bg: '#ecfeff', border: '#06b6d4', title: '#083344', subtitle: '#0e7490', thBg: '#0e7490', thText: '#ecfeff', bodyText: '#083344', tableBg: '#ffffff', cellBorder: '#a5f3fc' },
            ui: {
                mode: 'light', navText: '#ecfeff', navHoverText: '#ffffff', navHoverBg: '#155e75', navSubGold: '#fde68a', navSubRose: '#fecdd3',
                navActiveBg: '#67e8f9', navActiveText: '#083344', navActiveBorder: '#ffffff',
                payBg: '#7c3aed', payText: '#ffffff', rocketBg: '#e11d48', rocketText: '#ffffff',
                navIdleBg: '#164e63', navIdleBorder: '#67e8f9', inputBg: '#e11d48', inputText: '#ffffff',
                accentSolid: '#0891b2', accentOn: '#ffffff', accentBorder: '#67e8f9', accentText: '#0e7490',
                textPrimary: '#083344', textSecondary: '#0e7490', textMuted: '#155e75',
                surface: '#ffffff', surface2: '#ecfeff', surfaceHover: '#cffafe', surfaceInset: '#f4feff',
                borderSubtle: '#a5f3fc', borderStrong: '#22d3ee', thBg: '#0e7490', thText: '#ecfeff',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fff1f2', delayBorder: '#e11d48', delayTitle: '#9f1239', delaySub: '#be123c', delayVal: '#881337', delayCellBg: '#fff5f7', delayTotalBg: '#fecdd3', delayTotalText: '#881337', delayStrongBg: '#e11d48',
                warnSurface: '#f3e8ff', warnBorder: '#9333ea', warnTitle: '#581c87', warnCellBg: '#faf5ff', warnTotalBg: '#e9d5ff', warnTotalText: '#3b0764',
                shBadgeBg: '#7c3aed', shBadgeText: '#ffffff',
                shDelayBg: '#ffe4e6', shDelayText: '#9f1239', shDelayBorder: '#fb7185',
                chartHeadBg: '#0e7490', chartHeadTitle: '#ffffff', chartHeadSub: '#a5f3fc', chartTotalBg: '#083344', chartTotalText: '#cffafe', chartTotalVal: '#ffffff',
                schedBg: '#ecfeff', schedBorder: '#0891b2', schedText: '#0e7490', schedLabel: '#0891b2', schedVal: '#083344', schedStrongBg: '#0891b2', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-cinderella',
            name: 'Princess Cinderella (Glass Slipper Blue)',
            shortName: 'Cinderella',
            subtitle: 'Biru gaun pesta tengah malam, perak tiara & kilau sepatu kaca',
            badge: 'Cinderella',
            mode: 'light',
            swatches: ['#2563eb', '#93c5fd', '#0f1f44', '#f1f6ff'],
            chart: {
                plotBgTop: 'rgba(248, 250, 255, 0.97)', plotBgBottom: 'rgba(219, 234, 254, 0.85)',
                plotWatermark: 'rgba(37, 99, 235, 0.12)', watermarkStyle: 'snowflakes', plotCorners: 'rgba(96, 165, 250, 0.72)',
                gridColor: 'rgba(30, 58, 138, 0.08)', borderColor: 'rgba(37, 99, 235, 0.34)', tickColor: '#1e3a8a',
                tooltipBg: 'rgba(15, 31, 68, 0.96)', tooltipBorder: '#93c5fd', tooltipTitle: '#dbeafe', tooltipBody: '#ffffff',
                delayZoneBg: 'rgba(225, 29, 72, 0.08)', delayZoneHatch: 'rgba(225, 29, 72, 0.14)', delayDivider: '#e11d48', delayLabel: '#be123c',
                donutCenterBg: '#f8faff', donutRingOuter: 'rgba(59, 130, 246, 0.78)', donutRingInner: 'rgba(147, 197, 253, 0.5)', donutRays: 'rgba(191, 219, 254, 0.6)',
                donutPctColor: '#0f1f44', donutSubColor: '#1d4ed8',
                trendLine: '#2563eb', trendAreaTop: 'rgba(59, 130, 246, 0.28)', trendAreaBottom: 'rgba(239, 246, 255, 0.02)', trendRegression: '#06b6d4', barTrend: '#0f1f44',
                pointBg: '#ffffff', pointBorder: '#2563eb', sliceBorder: '#ffffff', sliceHoverBorder: '#1d4ed8',
                datalabelText: '#ffffff', datalabelBg: 'rgba(15, 31, 68, 0.88)',
                series: { sched: { fill: '#2563eb', border: '#1d4ed8' }, shOnsched: { fill: '#60a5fa', border: '#3b82f6' }, delay: { fill: '#e11d48', border: '#be123c' }, shDelay: { fill: '#4f46e5', border: '#4338ca' } },
                legendCaption: 'Ballgown Blue = On-Sched • Glass Sparkle = Potensi SH • Midnight Rose = Delay • Indigo = Delay SH'
            },
            export: { bg: '#f1f6ff', border: '#60a5fa', title: '#0f1f44', subtitle: '#1d4ed8', thBg: '#1e3a8a', thText: '#eff6ff', bodyText: '#0f172a', tableBg: '#ffffff', cellBorder: '#bfdbfe' },
            ui: {
                mode: 'light', navText: '#eff6ff', navHoverText: '#ffffff', navHoverBg: '#1d4ed8', navSubGold: '#fde68a', navSubRose: '#c7d2fe',
                navActiveBg: '#dbeafe', navActiveText: '#0f1f44', navActiveBorder: '#ffffff',
                payBg: '#4f46e5', payText: '#ffffff', rocketBg: '#0284c7', rocketText: '#ffffff',
                navIdleBg: '#172554', navIdleBorder: '#93c5fd', inputBg: '#93c5fd', inputText: '#0f1f44',
                accentSolid: '#2563eb', accentOn: '#ffffff', accentBorder: '#93c5fd', accentText: '#1d4ed8',
                textPrimary: '#0f1f44', textSecondary: '#1d4ed8', textMuted: '#3b5998',
                surface: '#ffffff', surface2: '#f1f6ff', surfaceHover: '#dbeafe', surfaceInset: '#f8faff',
                borderSubtle: '#bfdbfe', borderStrong: '#60a5fa', thBg: '#1e3a8a', thText: '#eff6ff',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fff1f2', delayBorder: '#f43f5e', delayTitle: '#9f1239', delaySub: '#be123c', delayVal: '#881337', delayCellBg: '#fff5f7', delayTotalBg: '#fecdd3', delayTotalText: '#881337', delayStrongBg: '#be123c',
                warnSurface: '#e0f2fe', warnBorder: '#38bdf8', warnTitle: '#0369a1', warnCellBg: '#f0f9ff', warnTotalBg: '#bae6fd', warnTotalText: '#0c2442',
                shBadgeBg: '#2563eb', shBadgeText: '#ffffff',
                shDelayBg: '#e0e7ff', shDelayText: '#3730a3', shDelayBorder: '#6366f1',
                chartHeadBg: '#1e3a8a', chartHeadTitle: '#ffffff', chartHeadSub: '#bfdbfe', chartTotalBg: '#0f1f44', chartTotalText: '#dbeafe', chartTotalVal: '#ffffff',
                schedBg: '#eff6ff', schedBorder: '#3b82f6', schedText: '#1d4ed8', schedLabel: '#2563eb', schedVal: '#0f1f44', schedStrongBg: '#2563eb', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-mulan',
            name: 'Mulan (Imperial Magnolia • Jade & Crimson)',
            shortName: 'Mulan',
            subtitle: 'Batu giok kekaisaran, merah perisai ksatria & kelopak bunga magnolia',
            badge: 'Mulan • Jade',
            mode: 'light',
            swatches: ['#047857', '#b91c1c', '#d97706', '#fcf8f2'],
            chart: {
                plotBgTop: 'rgba(252, 248, 242, 0.97)', plotBgBottom: 'rgba(236, 253, 245, 0.80)',
                plotWatermark: 'rgba(4, 120, 87, 0.12)', watermarkStyle: 'petals', plotCorners: 'rgba(185, 28, 28, 0.65)',
                gridColor: 'rgba(6, 95, 70, 0.09)', borderColor: 'rgba(4, 120, 87, 0.34)', tickColor: '#064e3b',
                tooltipBg: 'rgba(6, 78, 59, 0.96)', tooltipBorder: '#fbbf24', tooltipTitle: '#fef3c7', tooltipBody: '#ecfdf5',
                delayZoneBg: 'rgba(185, 28, 28, 0.09)', delayZoneHatch: 'rgba(185, 28, 28, 0.16)', delayDivider: '#b91c1c', delayLabel: '#991b1b',
                donutCenterBg: '#fcf8f2', donutRingOuter: 'rgba(4, 120, 87, 0.78)', donutRingInner: 'rgba(217, 119, 6, 0.45)', donutRays: 'rgba(251, 191, 36, 0.45)',
                donutPctColor: '#064e3b', donutSubColor: '#b91c1c',
                trendLine: '#047857', trendAreaTop: 'rgba(16, 185, 129, 0.25)', trendAreaBottom: 'rgba(252, 248, 242, 0.02)', trendRegression: '#b91c1c', barTrend: '#064e3b',
                pointBg: '#ffffff', pointBorder: '#b91c1c', sliceBorder: '#fcf8f2', sliceHoverBorder: '#d97706',
                datalabelText: '#ffffff', datalabelBg: 'rgba(6, 78, 59, 0.88)',
                series: { sched: { fill: '#047857', border: '#065f46' }, shOnsched: { fill: '#d97706', border: '#b45309' }, delay: { fill: '#b91c1c', border: '#991b1b' }, shDelay: { fill: '#881337', border: '#4c0519' } },
                legendCaption: 'Imperial Jade = On-Sched • Blossom Gold = Potensi SH • Warrior Crimson = Delay • Plum = Delay SH'
            },
            export: { bg: '#fcf8f2', border: '#059669', title: '#064e3b', subtitle: '#b91c1c', thBg: '#065f46', thText: '#fef3c7', bodyText: '#1e293b', tableBg: '#ffffff', cellBorder: '#a7f3d0' },
            ui: {
                mode: 'light', navText: '#ecfdf5', navHoverText: '#ffffff', navHoverBg: '#047857', navSubGold: '#fde68a', navSubRose: '#fecaca',
                navActiveBg: '#fef3c7', navActiveText: '#064e3b', navActiveBorder: '#fbbf24',
                payBg: '#b91c1c', payText: '#ffffff', rocketBg: '#d97706', rocketText: '#ffffff',
                navIdleBg: '#064e3b', navIdleBorder: '#6ee7b7', inputBg: '#b91c1c', inputText: '#ffffff',
                accentSolid: '#047857', accentOn: '#ffffff', accentBorder: '#d97706', accentText: '#065f46',
                textPrimary: '#064e3b', textSecondary: '#047857', textMuted: '#4b5563',
                surface: '#ffffff', surface2: '#fcf8f2', surfaceHover: '#ecfdf5', surfaceInset: '#f7f3eb',
                borderSubtle: '#d1fae5', borderStrong: '#d97706', thBg: '#065f46', thText: '#fef3c7',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#059669', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fef2f2', delayBorder: '#b91c1c', delayTitle: '#991b1b', delaySub: '#b91c1c', delayVal: '#7f1d1d', delayCellBg: '#fff5f5', delayTotalBg: '#fecaca', delayTotalText: '#7f1d1d', delayStrongBg: '#b91c1c',
                warnSurface: '#fef3c7', warnBorder: '#d97706', warnTitle: '#92400e', warnCellBg: '#fffbeb', warnTotalBg: '#fde68a', warnTotalText: '#451a03',
                shBadgeBg: '#b91c1c', shBadgeText: '#ffffff',
                shDelayBg: '#ffe4e6', shDelayText: '#881337', shDelayBorder: '#fb7185',
                chartHeadBg: '#065f46', chartHeadTitle: '#fcf8f2', chartHeadSub: '#fde68a', chartTotalBg: '#042f24', chartTotalText: '#d1fae5', chartTotalVal: '#fef3c7',
                schedBg: '#ecfdf5', schedBorder: '#059669', schedText: '#065f46', schedLabel: '#047857', schedVal: '#064e3b', schedStrongBg: '#047857', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-moana',
            name: 'Moana (Motunui • Reef & Hibiscus)',
            shortName: 'Moana',
            subtitle: 'Samudra hijau Motunui, bunga kembang sepatu koral & pasir tapa hangat',
            badge: 'Moana • Ocean',
            mode: 'light',
            swatches: ['#0d9488', '#ea580c', '#eab308', '#fef9f0'],
            chart: {
                plotBgTop: 'rgba(254, 249, 240, 0.97)', plotBgBottom: 'rgba(204, 251, 241, 0.78)',
                plotWatermark: 'rgba(13, 148, 136, 0.13)', watermarkStyle: 'waves', plotCorners: 'rgba(234, 88, 12, 0.68)',
                gridColor: 'rgba(17, 94, 89, 0.09)', borderColor: 'rgba(13, 148, 136, 0.34)', tickColor: '#115e59',
                tooltipBg: 'rgba(17, 94, 89, 0.96)', tooltipBorder: '#fdba74', tooltipTitle: '#fef3c7', tooltipBody: '#f0fdfa',
                delayZoneBg: 'rgba(234, 88, 12, 0.09)', delayZoneHatch: 'rgba(234, 88, 12, 0.16)', delayDivider: '#ea580c', delayLabel: '#c2410c',
                donutCenterBg: '#fef9f0', donutRingOuter: 'rgba(13, 148, 136, 0.78)', donutRingInner: 'rgba(234, 88, 12, 0.45)', donutRays: 'rgba(253, 186, 116, 0.5)',
                donutPctColor: '#134e4a', donutSubColor: '#c2410c',
                trendLine: '#0d9488', trendAreaTop: 'rgba(20, 184, 166, 0.28)', trendAreaBottom: 'rgba(254, 249, 240, 0.02)', trendRegression: '#ea580c', barTrend: '#134e4a',
                pointBg: '#ffffff', pointBorder: '#ea580c', sliceBorder: '#fef9f0', sliceHoverBorder: '#ea580c',
                datalabelText: '#ffffff', datalabelBg: 'rgba(17, 94, 89, 0.88)',
                series: { sched: { fill: '#0d9488', border: '#0f766e' }, shOnsched: { fill: '#eab308', border: '#ca8a04' }, delay: { fill: '#ea580c', border: '#c2410c' }, shDelay: { fill: '#b91c1c', border: '#991b1b' } },
                legendCaption: 'Te Fiti Lagoon = On-Sched • Sunlit Sand = Potensi SH • Hibiscus Coral = Delay • Lava Red = Delay SH'
            },
            export: { bg: '#fef9f0', border: '#0d9488', title: '#134e4a', subtitle: '#c2410c', thBg: '#115e59', thText: '#fef9f0', bodyText: '#134e4a', tableBg: '#ffffff', cellBorder: '#99f6e4' },
            ui: {
                mode: 'light', navText: '#f0fdfa', navHoverText: '#ffffff', navHoverBg: '#0f766e', navSubGold: '#fde68a', navSubRose: '#fed7aa',
                navActiveBg: '#fed7aa', navActiveText: '#431407', navActiveBorder: '#ffffff',
                payBg: '#ea580c', payText: '#ffffff', rocketBg: '#ca8a04', rocketText: '#ffffff',
                navIdleBg: '#134e4a', navIdleBorder: '#5eead4', inputBg: '#ea580c', inputText: '#ffffff',
                accentSolid: '#0d9488', accentOn: '#ffffff', accentBorder: '#ea580c', accentText: '#0f766e',
                textPrimary: '#134e4a', textSecondary: '#0f766e', textMuted: '#475569',
                surface: '#ffffff', surface2: '#fef9f0', surfaceHover: '#f0fdfa', surfaceInset: '#fdf5e6',
                borderSubtle: '#fed7aa', borderStrong: '#0d9488', thBg: '#115e59', thText: '#fef9f0',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fff7ed', delayBorder: '#ea580c', delayTitle: '#9a3412', delaySub: '#c2410c', delayVal: '#7c2d12', delayCellBg: '#fffaf5', delayTotalBg: '#fed7aa', delayTotalText: '#7c2d12', delayStrongBg: '#ea580c',
                warnSurface: '#fef3c7', warnBorder: '#eab308', warnTitle: '#854d0e', warnCellBg: '#fffbeb', warnTotalBg: '#fef08a', warnTotalText: '#422006',
                shBadgeBg: '#ea580c', shBadgeText: '#ffffff',
                shDelayBg: '#fee2e2', shDelayText: '#991b1b', shDelayBorder: '#ef4444',
                chartHeadBg: '#115e59', chartHeadTitle: '#fef9f0', chartHeadSub: '#fed7aa', chartTotalBg: '#0a3834', chartTotalText: '#ccfbf1', chartTotalVal: '#fef3c7',
                schedBg: '#f0fdfa', schedBorder: '#0d9488', schedText: '#0f766e', schedLabel: '#0d9488', schedVal: '#134e4a', schedStrongBg: '#0d9488', schedBadgeText: '#ffffff'
            }
        },
        {
            id: 'princess-tiana',
            name: 'Princess Tiana (Bayou Waterlily • Emerald)',
            shortName: 'Tiana',
            subtitle: 'Zamrud rawa kunang-kunang New Orleans, teratai & emas Jazz klasik',
            badge: 'Tiana • Dark',
            mode: 'dark',
            swatches: ['#061a14', '#10b981', '#eab308', '#0c2b21'],
            chart: {
                plotBgTop: 'rgba(12, 43, 33, 0.96)', plotBgBottom: 'rgba(6, 26, 20, 0.99)',
                plotWatermark: 'rgba(16, 185, 129, 0.13)', watermarkStyle: 'petals', plotCorners: 'rgba(234, 179, 8, 0.72)',
                gridColor: 'rgba(167, 243, 208, 0.08)', borderColor: 'rgba(16, 185, 129, 0.36)', tickColor: '#a7f3d0',
                tooltipBg: 'rgba(6, 26, 20, 0.97)', tooltipBorder: '#eab308', tooltipTitle: '#fde68a', tooltipBody: '#ecfdf5',
                delayZoneBg: 'rgba(225, 29, 72, 0.14)', delayZoneHatch: 'rgba(225, 29, 72, 0.24)', delayDivider: '#fb7185', delayLabel: '#fecdd3',
                donutCenterBg: '#082119', donutRingOuter: 'rgba(52, 211, 153, 0.80)', donutRingInner: 'rgba(234, 179, 8, 0.50)', donutRays: 'rgba(167, 243, 208, 0.28)',
                donutPctColor: '#ecfdf5', donutSubColor: '#fde047',
                trendLine: '#34d399', trendAreaTop: 'rgba(16, 185, 129, 0.26)', trendAreaBottom: 'rgba(16, 185, 129, 0.02)', trendRegression: '#facc15', barTrend: '#fde047',
                pointBg: '#061a14', pointBorder: '#34d399', sliceBorder: '#082119', sliceHoverBorder: '#fde047',
                datalabelText: '#061a14', datalabelBg: 'rgba(110, 231, 183, 0.94)',
                series: { sched: { fill: '#10b981', border: '#a7f3d0' }, shOnsched: { fill: '#eab308', border: '#fef08a' }, delay: { fill: '#f43f5e', border: '#fecdd3' }, shDelay: { fill: '#a855f7', border: '#e9d5ff' } },
                legendCaption: 'Bayou Emerald = On-Sched • Firefly Gold = Potensi SH • Crimson = Delay • Jazz Violet = Delay SH'
            },
            export: { bg: '#061a14', border: '#34d399', title: '#ecfdf5', subtitle: '#fde047', thBg: '#0c2b21', thText: '#a7f3d0', bodyText: '#ecfdf5', tableBg: '#09241b', cellBorder: '#164d3b' },
            ui: {
                mode: 'dark', navText: '#d1fae5', navHoverText: '#ffffff', navHoverBg: '#134031', navSubGold: '#fde047', navSubRose: '#f9a8d4',
                navActiveBg: '#34d399', navActiveText: '#061a14', navActiveBorder: '#fef08a',
                payBg: '#eab308', payText: '#061a14', rocketBg: '#ec4899', rocketText: '#ffffff',
                navIdleBg: '#0c2b21', navIdleBorder: '#34d399', inputBg: '#eab308', inputText: '#061a14',
                accentSolid: '#34d399', accentOn: '#061a14', accentBorder: '#fde047', accentText: '#6ee7b7',
                textPrimary: '#ecfdf5', textSecondary: '#fde047', textMuted: '#86efac',
                surface: '#09241b', surface2: '#0c2b21', surfaceHover: '#134031', surfaceInset: '#061a14',
                borderSubtle: '#164d3b', borderStrong: '#34d399', thBg: '#0c2b21', thText: '#a7f3d0',
                okSurface: '#0a2e22', okSurfaceHover: '#114534', okBorder: '#34d399', okTitle: '#6ee7b7', okSub: '#34d399', okBadgeBg: '#064e3b', okBadgeText: '#a7f3d0',
                delaySurface: '#2e101c', delayBorder: '#fb7185', delayTitle: '#fecdd3', delaySub: '#fda4af', delayVal: '#ffffff', delayCellBg: '#230d17', delayTotalBg: '#881337', delayTotalText: '#ffe4e6', delayStrongBg: '#e11d48',
                warnSurface: '#29200b', warnBorder: '#eab308', warnTitle: '#fef08a', warnCellBg: '#1f1809', warnTotalBg: '#713f12', warnTotalText: '#fef9c3',
                shBadgeBg: '#eab308', shBadgeText: '#061a14',
                shDelayBg: '#24143a', shDelayText: '#e9d5ff', shDelayBorder: '#a855f7',
                chartHeadBg: '#0c2b21', chartHeadTitle: '#ecfdf5', chartHeadSub: '#fde047', chartTotalBg: '#061a14', chartTotalText: '#a7f3d0', chartTotalVal: '#ffffff',
                schedBg: '#0e3629', schedBorder: '#34d399', schedText: '#a7f3d0', schedLabel: '#6ee7b7', schedVal: '#ffffff', schedStrongBg: '#34d399', schedBadgeText: '#061a14'
            }
        },
        {
            id: 'princess-aurora',
            name: 'Princess Aurora (Briar Rose • Pink & Blue)',
            shortName: 'Aurora',
            subtitle: 'Mawar merah muda, biru sihir peri & mahkota emas Sleeping Beauty',
            badge: 'Aurora',
            mode: 'light',
            swatches: ['#db2777', '#4f46e5', '#f59e0b', '#fff5f8'],
            chart: {
                plotBgTop: 'rgba(255, 248, 251, 0.97)', plotBgBottom: 'rgba(252, 231, 243, 0.85)',
                plotWatermark: 'rgba(219, 39, 119, 0.12)', watermarkStyle: 'stars', plotCorners: 'rgba(79, 70, 229, 0.65)',
                gridColor: 'rgba(131, 24, 67, 0.08)', borderColor: 'rgba(219, 39, 119, 0.34)', tickColor: '#831843',
                tooltipBg: 'rgba(80, 7, 36, 0.96)', tooltipBorder: '#f9a8d4', tooltipTitle: '#fbcfe8', tooltipBody: '#fff5f9',
                delayZoneBg: 'rgba(225, 29, 72, 0.08)', delayZoneHatch: 'rgba(225, 29, 72, 0.15)', delayDivider: '#e11d48', delayLabel: '#be123c',
                donutCenterBg: '#fff8fb', donutRingOuter: 'rgba(219, 39, 119, 0.78)', donutRingInner: 'rgba(79, 70, 229, 0.42)', donutRays: 'rgba(249, 168, 212, 0.55)',
                donutPctColor: '#500724', donutSubColor: '#4f46e5',
                trendLine: '#db2777', trendAreaTop: 'rgba(219, 39, 119, 0.25)', trendAreaBottom: 'rgba(255, 245, 248, 0.02)', trendRegression: '#4f46e5', barTrend: '#500724',
                pointBg: '#ffffff', pointBorder: '#4f46e5', sliceBorder: '#fff8fb', sliceHoverBorder: '#4f46e5',
                datalabelText: '#ffffff', datalabelBg: 'rgba(80, 7, 36, 0.88)',
                series: { sched: { fill: '#4f46e5', border: '#4338ca' }, shOnsched: { fill: '#f59e0b', border: '#d97706' }, delay: { fill: '#db2777', border: '#be185d' }, shDelay: { fill: '#9f1239', border: '#881337' } },
                legendCaption: 'Fairy Blue = On-Sched • Crown Gold = Potensi SH • Briar Rose Pink = Delay • Crimson = Delay SH'
            },
            export: { bg: '#fff5f8', border: '#f472b6', title: '#500724', subtitle: '#4f46e5', thBg: '#831843', thText: '#fce7f3', bodyText: '#500724', tableBg: '#ffffff', cellBorder: '#fbcfe8' },
            ui: {
                mode: 'light', navText: '#fce7f3', navHoverText: '#ffffff', navHoverBg: '#9d174d', navSubGold: '#fde68a', navSubRose: '#c7d2fe',
                navActiveBg: '#fbcfe8', navActiveText: '#500724', navActiveBorder: '#ffffff',
                payBg: '#4f46e5', payText: '#ffffff', rocketBg: '#db2777', rocketText: '#ffffff',
                navIdleBg: '#70123b', navIdleBorder: '#f9a8d4', inputBg: '#4f46e5', inputText: '#ffffff',
                accentSolid: '#db2777', accentOn: '#ffffff', accentBorder: '#4f46e5', accentText: '#be185d',
                textPrimary: '#500724', textSecondary: '#831843', textMuted: '#9d174d',
                surface: '#ffffff', surface2: '#fff5f8', surfaceHover: '#fce7f3', surfaceInset: '#fff9fb',
                borderSubtle: '#fbcfe8', borderStrong: '#f472b6', thBg: '#831843', thText: '#fce7f3',
                okSurface: '#ecfdf5', okSurfaceHover: '#d1fae5', okBorder: '#10b981', okTitle: '#065f46', okSub: '#047857', okBadgeBg: '#bbf7d0', okBadgeText: '#064e3b',
                delaySurface: '#fdf2f8', delayBorder: '#db2777', delayTitle: '#9d174d', delaySub: '#be185d', delayVal: '#831843', delayCellBg: '#fff5fa', delayTotalBg: '#fbcfe8', delayTotalText: '#831843', delayStrongBg: '#db2777',
                warnSurface: '#fef3c7', warnBorder: '#f59e0b', warnTitle: '#92400e', warnCellBg: '#fffbeb', warnTotalBg: '#fde68a', warnTotalText: '#451a03',
                shBadgeBg: '#db2777', shBadgeText: '#ffffff',
                shDelayBg: '#ffe4e6', shDelayText: '#9f1239', shDelayBorder: '#fb7185',
                chartHeadBg: '#831843', chartHeadTitle: '#fff5f8', chartHeadSub: '#c7d2fe', chartTotalBg: '#500724', chartTotalText: '#fce7f3', chartTotalVal: '#ffffff',
                schedBg: '#eef2ff', schedBorder: '#4f46e5', schedText: '#3730a3', schedLabel: '#4f46e5', schedVal: '#1e1b4b', schedStrongBg: '#4f46e5', schedBadgeText: '#ffffff'
            }
        }
    ];

    DISNEY_PRINCESS_SPECS.forEach(registerPrincessTheme);

    window.EWIP_THEMES = EWIP_THEMES;

    let themeTransitionTimer = null;
    let popoverCloseTimer = null;

    function getActiveThemeId() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved && EWIP_THEMES[saved]) return saved;
        } catch (e) {}
        return DEFAULT_THEME_ID;
    }

    function getThemeConfig(id) {
        const key = id && EWIP_THEMES[id] ? id : getActiveThemeId();
        return EWIP_THEMES[key] || EWIP_THEMES[DEFAULT_THEME_ID];
    }

    const _themePreviewSvgCache = Object.create(null);

    function buildThemePreviewSvg(t) {
        if (t && _themePreviewSvgCache[t.id]) return _themePreviewSvgCache[t.id];
        const palettes = {
            'default':           { bg: '#f1f5f9', nav: '#0f172a', card: '#ffffff', border: '#cbd5e1', bar1: '#0ea5e9', bar2: '#10b981', bar3: '#ef4444', accent: '#0ea5e9', badge: '#e0f2fe', kind: 'clean' },
            'royal-batik':       { bg: '#160d07', nav: '#24150a', card: '#2b1a0e', border: '#d4a843', bar1: '#e0b85c', bar2: '#34d399', bar3: '#ef4444', accent: '#f4d47c', badge: '#3b2412', kind: 'gold' },
            'batik-ivory':       { bg: '#f9f3e6', nav: '#4e2e16', card: '#fffdf7', border: '#cfa45a', bar1: '#8b5a2b', bar2: '#2d7a4f', bar3: '#b91c1c', accent: '#c9972e', badge: '#f4e6c8', kind: 'gold' },
            'industrial-dark':   { bg: '#0b1120', nav: '#0f172a', card: '#1e293b', border: '#38bdf8', bar1: '#38bdf8', bar2: '#22c55e', bar3: '#f43f5e', accent: '#38bdf8', badge: '#172554', kind: 'tech' },
            'emerald-nusantara': { bg: '#061913', nav: '#0a291f', card: '#0f3327', border: '#dfb74c', bar1: '#10b981', bar2: '#f4d87c', bar3: '#f87171', accent: '#f4d87c', badge: '#134232', kind: 'gold' },
            'macos-glass':       { bg: '#dde8f8', nav: '#f6f9fe', card: '#ffffff', border: '#93c5fd', bar1: '#007aff', bar2: '#34c759', bar3: '#ff3b30', accent: '#007aff', badge: '#e0ecff', kind: 'macos' },
            'windows-98':        { bg: '#008080', nav: '#000080', card: '#c0c0c0', border: '#ffffff', bar1: '#000080', bar2: '#008000', bar3: '#800000', accent: '#000080', badge: '#dfdfdf', kind: 'win98' },
            'imperial-japan':    { bg: '#faf3e4', nav: '#630c18', card: '#fffdf7', border: '#c5932e', bar1: '#c5932e', bar2: '#8a1c26', bar3: '#246346', accent: '#f5d882', badge: '#f6e7c6', kind: 'japan' },
            'sun-moon':          { bg: '#f6f4ec', nav: '#151e42', card: '#ffffff', border: '#f5b942', bar1: '#f5b942', bar2: '#4338ca', bar3: '#0f766e', accent: '#f5b942', badge: '#eef0ff', kind: 'celestial' },
            'doodle-paint':      { bg: '#fffdf5', nav: '#ffffff', card: '#fef08a', border: '#1e293b', bar1: '#2563eb', bar2: '#10b981', bar3: '#f43f5e', accent: '#2563eb', badge: '#ffe4e6', kind: 'doodle' },
            'deep-space':        { bg: '#050816', nav: '#0e1836', card: '#111c3d', border: '#38bdf8', bar1: '#38bdf8', bar2: '#a78bfa', bar3: '#f43f5e', accent: '#7dd3fc', badge: '#1b2859', kind: 'space' },
            'ramadhan-kareem':   { bg: '#061b14', nav: '#0d3327', card: '#0f382b', border: '#e6bc53', bar1: '#e6bc53', bar2: '#10b981', bar3: '#dc2626', accent: '#f8df8c', badge: '#144938', kind: 'ramadhan' },
            'christmas-festive': { bg: '#fbfaf6', nav: '#113f2c', card: '#ffffff', border: '#d4a23e', bar1: '#156343', bar2: '#b4202e', bar3: '#d4a23e', accent: '#fae09e', badge: '#fceced', kind: 'christmas' },
            'season-spring':     { bg: '#fdf7f9', nav: '#8c2d52', card: '#ffffff', border: '#f472b6', bar1: '#2d8a64', bar2: '#e05a8d', bar3: '#f59e0b', accent: '#fbcfe8', badge: '#fce7f3', kind: 'spring' },
            'season-summer':     { bg: '#fffbf2', nav: '#086972', card: '#ffffff', border: '#fb923c', bar1: '#0d9488', bar2: '#f97316', bar3: '#f59e0b', accent: '#fef08a', badge: '#fef3c7', kind: 'summer' },
            'season-fall':       { bg: '#fcf6ee', nav: '#5c2414', card: '#ffffff', border: '#d99220', bar1: '#4d7c4f', bar2: '#c8511b', bar3: '#d99220', accent: '#fde68a', badge: '#faebd0', kind: 'fall' },
            'season-winter':     { bg: '#f2f7fc', nav: '#132a4a', card: '#ffffff', border: '#7dd3fc', bar1: '#0284c7', bar2: '#6366f1', bar3: '#be123c', accent: '#bae6fd', badge: '#e0f2fe', kind: 'winter' },
            'cute-duck':         { bg: '#fffbeb', nav: '#facc15', card: '#ffffff', border: '#f97316', bar1: '#16a34a', bar2: '#f97316', bar3: '#38bdf8', accent: '#ea580c', badge: '#fef08a', kind: 'cuteduck' },
            'minecraft':         { bg: '#222226', nav: '#5d8c32', card: '#2e2e34', border: '#79553a', bar1: '#5d8c32', bar2: '#55ffff', bar3: '#c43b3b', accent: '#55ffff', badge: '#38271a', kind: 'minecraft' },
            'royal-burgundy':    { bg: '#1c070e', nav: '#4a0e1f', card: '#2a0b15', border: '#e5c158', bar1: '#e5c158', bar2: '#10b981', bar3: '#be123c', accent: '#f7df94', badge: '#3d0d1c', kind: 'burgundy' },
            'sakura-blossom':    { bg: '#fff7fa', nav: '#be185d', card: '#ffffff', border: '#f472b6', bar1: '#ec4899', bar2: '#22a06b', bar3: '#f59e0b', accent: '#fbcfe8', badge: '#fce7f3', kind: 'sakura' },
            'sunflower-bloom':   { bg: '#fffdf0', nav: '#422006', card: '#ffffff', border: '#eab308', bar1: '#eab308', bar2: '#15803d', bar3: '#d97706', accent: '#fef08a', badge: '#fef9c3', kind: 'sunflower' },
            'klepon-cake':       { bg: '#f5fcf6', nav: '#1e6f43', card: '#ffffff', border: '#228b4e', bar1: '#228b4e', bar2: '#8b4513', bar3: '#d97706', accent: '#bbf7d0', badge: '#dcfce7', kind: 'klepon' },
            'shining-diamond':   { bg: '#f5faff', nav: '#e0f2fe', card: '#ffffff', border: '#06b6d4', bar1: '#06b6d4', bar2: '#6366f1', bar3: '#f43f5e', accent: '#0891b2', badge: '#ecfeff', kind: 'diamond' },
            'bali-beach':        { bg: '#fffaf0', nav: '#0e7490', card: '#ffffff', border: '#fb923c', bar1: '#0891b2', bar2: '#f97316', bar3: '#facc15', accent: '#fde68a', badge: '#ecfeff', kind: 'bali' },
            'whatsapp':          { bg: '#efeae2', nav: '#075E54', card: '#ffffff', border: '#00A884', bar1: '#00A884', bar2: '#25D366', bar3: '#ef4444', accent: '#25D366', badge: '#d9fdd3', kind: 'whatsapp' },
            'facebook':          { bg: '#f0f2f5', nav: '#1877F2', card: '#ffffff', border: '#1877F2', bar1: '#1877F2', bar2: '#42B72A', bar3: '#f02849', accent: '#ffffff', badge: '#e7f3ff', kind: 'facebook' },
            'instagram':         { bg: '#fafafa', nav: '#C13584', card: '#ffffff', border: '#E1306C', bar1: '#833AB4', bar2: '#E1306C', bar3: '#F77737', accent: '#FCAF45', badge: '#fdf2f8', kind: 'instagram' },
            'snapchat':          { bg: '#fffef2', nav: '#FFFC00', card: '#ffffff', border: '#111111', bar1: '#0FADFF', bar2: '#FFFC00', bar3: '#f23c57', accent: '#111111', badge: '#fef9c3', kind: 'snapchat' },
            'tiktok':            { bg: '#0b0b0f', nav: '#16161d', card: '#14141b', border: '#25F4EE', bar1: '#25F4EE', bar2: '#FE2C55', bar3: '#a855f7', accent: '#25F4EE', badge: '#2a121b', kind: 'tiktok' },
            'pinterest':         { bg: '#fff9f9', nav: '#E60023', card: '#ffffff', border: '#E60023', bar1: '#0f766e', bar2: '#E60023', bar3: '#f59e0b', accent: '#ffffff', badge: '#ffe0e4', kind: 'pinterest' },
            'ferrari':           { bg: '#fff7f5', nav: '#D40000', card: '#ffffff', border: '#141414', bar1: '#15803d', bar2: '#D40000', bar3: '#FACC15', accent: '#FACC15', badge: '#fef2f2', kind: 'ferrari' },
            'lamborghini':       { bg: '#0b0c10', nav: '#1a1d24', card: '#14161c', border: '#FFD100', bar1: '#10b981', bar2: '#FFD100', bar3: '#FF6B00', accent: '#FFD100', badge: '#26200c', kind: 'lamborghini' },
            'gucci':             { bg: '#faf6ee', nav: '#006847', card: '#ffffff', border: '#C59B3B', bar1: '#006847', bar2: '#C59B3B', bar3: '#A81B25', accent: '#f5deb3', badge: '#eef7f3', kind: 'gucci' },
            'louis-vuitton':     { bg: '#18100a', nav: '#2e1e13', card: '#23170f', border: '#D4A259', bar1: '#D4A259', bar2: '#10b981', bar3: '#b91c1c', accent: '#f0ca86', badge: '#382517', kind: 'lv' },
            'burberry':          { bg: '#f4ead9', nav: '#141414', card: '#fffcf7', border: '#C8A472', bar1: '#15803d', bar2: '#C8A472', bar3: '#B91C1C', accent: '#f5e3c6', badge: '#faf2e4', kind: 'burberry' },
            'rolls-royce':       { bg: '#090b12', nav: '#151b2b', card: '#111520', border: '#cbd5e1', bar1: '#cbd5e1', bar2: '#D8B878', bar3: '#be123c', accent: '#D8B878', badge: '#1c2336', kind: 'rollsroyce' },
            'beige-script':      { bg: '#f4ece0', nav: '#fdf9f2', card: '#fdf9f2', border: '#b86343', bar1: '#5f7a58', bar2: '#c78f46', bar3: '#b54949', accent: '#b86343', badge: '#efe3d0', kind: 'beigescript' },
            'macos-special':     { bg: '#e9eef6', nav: '#f6f8fc', card: '#ffffff', border: '#007aff', bar1: '#34c759', bar2: '#007aff', bar3: '#ff3b30', accent: '#007aff', badge: '#e8f1ff', kind: 'macos' },
            'vogue-magazine':    { bg: '#faf8f4', nav: '#ffffff', card: '#ffffff', border: '#b8923a', bar1: '#23533d', bar2: '#c9a24b', bar3: '#8e1b22', accent: '#b8923a', badge: '#11100f', kind: 'vogue' },
            'newspaper-times':   { bg: '#efe8d8', nav: '#e5dbc4', card: '#f6f1e3', border: '#161411', bar1: '#2d4739', bar2: '#a67b36', bar3: '#8b1e1b', accent: '#161411', badge: '#e2d7be', kind: 'newspaper' },
            'princess-elsa':       { bg: '#eef7ff', nav: '#0c2442', card: '#ffffff', border: '#38bdf8', bar1: '#0284c7', bar2: '#38bdf8', bar3: '#e11d48', accent: '#7dd3fc', badge: '#e0f2fe', kind: 'p-elsa' },
            'princess-rapunzel':   { bg: '#faf5ff', nav: '#581c87', card: '#ffffff', border: '#c084fc', bar1: '#7e22ce', bar2: '#f59e0b', bar3: '#e11d48', accent: '#fbbf24', badge: '#f3e8ff', kind: 'p-rapunzel' },
            'princess-vanellope':  { bg: '#ecfdf9', nav: '#0f766e', card: '#ffffff', border: '#14b8a6', bar1: '#0d9488', bar2: '#f59e0b', bar3: '#ec4899', accent: '#f9a8d4', badge: '#ccfbf1', kind: 'p-vanellope' },
            'princess-snow-white': { bg: '#fffdf7', nav: '#1e3a8a', card: '#ffffff', border: '#f59e0b', bar1: '#1d4ed8', bar2: '#f59e0b', bar3: '#dc2626', accent: '#fbbf24', badge: '#fef3c7', kind: 'p-snowwhite' },
            'princess-belle':      { bg: '#0b1224', nav: '#17223b', card: '#111a30', border: '#eab308', bar1: '#eab308', bar2: '#38bdf8', bar3: '#e11d48', accent: '#fde047', badge: '#29200b', kind: 'p-belle' },
            'princess-jasmine':    { bg: '#041f24', nav: '#0a333b', card: '#072a30', border: '#2dd4bf', bar1: '#14b8a6', bar2: '#f59e0b', bar3: '#f43f5e', accent: '#fcd34d', badge: '#0a3840', kind: 'p-jasmine' },
            'princess-ariel':      { bg: '#ecfeff', nav: '#0e7490', card: '#ffffff', border: '#22d3ee', bar1: '#0891b2', bar2: '#7c3aed', bar3: '#e11d48', accent: '#67e8f9', badge: '#cffafe', kind: 'p-ariel' },
            'princess-cinderella': { bg: '#f1f6ff', nav: '#1e3a8a', card: '#ffffff', border: '#60a5fa', bar1: '#2563eb', bar2: '#60a5fa', bar3: '#e11d48', accent: '#dbeafe', badge: '#dbeafe', kind: 'p-cinderella' },
            'princess-mulan':      { bg: '#fcf8f2', nav: '#065f46', card: '#ffffff', border: '#d97706', bar1: '#047857', bar2: '#d97706', bar3: '#b91c1c', accent: '#fde68a', badge: '#ecfdf5', kind: 'p-mulan' },
            'princess-moana':      { bg: '#fef9f0', nav: '#115e59', card: '#ffffff', border: '#0d9488', bar1: '#0d9488', bar2: '#eab308', bar3: '#ea580c', accent: '#fed7aa', badge: '#fff7ed', kind: 'p-moana' },
            'princess-tiana':      { bg: '#061a14', nav: '#0c2b21', card: '#09241b', border: '#34d399', bar1: '#10b981', bar2: '#eab308', bar3: '#f43f5e', accent: '#fde047', badge: '#0e3629', kind: 'p-tiana' },
            'princess-aurora':     { bg: '#fff5f8', nav: '#831843', card: '#ffffff', border: '#f472b6', bar1: '#4f46e5', bar2: '#f59e0b', bar3: '#db2777', accent: '#fbcfe8', badge: '#fce7f3', kind: 'p-aurora' }
        };
        const p = palettes[t.id] || {
            bg: t.swatches[2] || '#f8fafc',
            nav: t.swatches[0] || '#0f172a',
            card: '#ffffff',
            border: t.swatches[1] || '#94a3b8',
            bar1: t.swatches[1] || '#0ea5e9',
            bar2: t.swatches[3] || '#10b981',
            bar3: '#ef4444',
            accent: t.swatches[1] || '#0ea5e9',
            badge: t.swatches[2] || '#e2e8f0',
            kind: 'clean'
        };

        const isWin98 = p.kind === 'win98' || p.kind === 'minecraft';
        const isDoodle = p.kind === 'doodle';
        const rx = isWin98 ? '0' : '6';
        const cardRx = isWin98 ? '0' : '3';
        const strokeW = isDoodle ? '1.6' : '1';

        let motif = '';
        if (p.kind === 'macos') {
            motif = `<circle cx="7" cy="6" r="1.5" fill="#ff5f56"/><circle cx="12" cy="6" r="1.5" fill="#ffbd2e"/><circle cx="17" cy="6" r="1.5" fill="#27c93f"/>`;
        } else if (p.kind === 'win98') {
            motif = `<rect x="44" y="3" width="5" height="5" fill="#c0c0c0" stroke="#404040" stroke-width="0.6"/>`;
        } else if (p.kind === 'minecraft') {
            motif = `<rect x="42.5" y="2.5" width="7" height="7" fill="#5d8c32" stroke="#1e293b" stroke-width="0.7"/><rect x="43.8" y="4" width="1.5" height="1.5" fill="#111827"/><rect x="46.7" y="4" width="1.5" height="1.5" fill="#111827"/><rect x="45.2" y="5.5" width="1.6" height="2" fill="#111827"/><rect x="44.2" y="6.8" width="1" height="1.4" fill="#111827"/><rect x="46.8" y="6.8" width="1" height="1.4" fill="#111827"/>`;
        } else if (p.kind === 'burgundy') {
            motif = `<path d="M41.5 8 L42.5 4 L44.5 6 L46 3.2 L47.5 6 L49.5 4 L50.5 8 Z" fill="#f7df94" stroke="#881337" stroke-width="0.5"/>`;
        } else if (p.kind === 'sakura' || p.kind === 'spring') {
            motif = `<circle cx="44.5" cy="4.8" r="1.2" fill="#f9a8d4"/><circle cx="46.8" cy="6" r="1.2" fill="#f9a8d4"/><circle cx="44.5" cy="7.4" r="1.2" fill="#f9a8d4"/><circle cx="42.4" cy="6" r="1.2" fill="#f9a8d4"/><circle cx="44.6" cy="6" r="0.9" fill="#fde047"/>`;
        } else if (p.kind === 'sunflower') {
            motif = `<circle cx="45.5" cy="6" r="3.4" fill="#facc15" stroke="#ca8a04" stroke-width="0.6"/><circle cx="45.5" cy="6" r="1.6" fill="#422006"/>`;
        } else if (p.kind === 'klepon') {
            motif = `<circle cx="45.5" cy="6" r="3.1" fill="#4ade80" stroke="#14532d" stroke-width="0.7"/><circle cx="44.5" cy="5.2" r="0.5" fill="#ffffff"/><circle cx="46.6" cy="5.6" r="0.5" fill="#ffffff"/><circle cx="45.4" cy="7.1" r="0.5" fill="#ffffff"/>`;
        } else if (p.kind === 'diamond') {
            motif = `<polygon points="45.5,2.5 49,5.5 45.5,9.5 42,5.5" fill="#67e8f9" stroke="#0284c7" stroke-width="0.7"/><line x1="42" y1="5.5" x2="49" y2="5.5" stroke="#ffffff" stroke-width="0.6"/>`;
        } else if (p.kind === 'bali') {
            motif = `<circle cx="45.5" cy="6" r="2.6" fill="#fb923c"/><path d="M41 8 Q45.5 6.5 50 8" fill="none" stroke="#67e8f9" stroke-width="1.1"/>`;
        } else if (p.kind === 'whatsapp') {
            motif = `<circle cx="45.5" cy="6" r="3.4" fill="#25D366" stroke="#ffffff" stroke-width="0.7"/><path d="M43 8.8 L42.2 10 L44.1 9.1" fill="#25D366"/><path d="M44 5.9 L45 7 L47.2 4.8" fill="none" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round"/>`;
        } else if (p.kind === 'facebook') {
            motif = `<circle cx="45.5" cy="6" r="3.4" fill="#ffffff"/><path d="M46.4 4.2 H45.7 C45.2 4.2 45 4.5 45 5 V5.6 H46.3 L46.1 6.8 H45 V9.2 H43.8 V6.8 H43.1 V5.6 H43.8 V4.9 C43.8 3.9 44.4 3.3 45.5 3.3 H46.4 Z" fill="#1877F2"/>`;
        } else if (p.kind === 'instagram') {
            motif = `<rect x="42.2" y="2.8" width="6.6" height="6.6" rx="1.8" fill="none" stroke="#ffffff" stroke-width="1"/><circle cx="45.5" cy="6.1" r="1.5" fill="none" stroke="#ffffff" stroke-width="0.9"/><circle cx="47.4" cy="4.2" r="0.5" fill="#FCAF45"/>`;
        } else if (p.kind === 'snapchat') {
            motif = `<path d="M45.5 2.7 C43.8 2.7 43 4 43 5.5 C43 6.7 41.9 7.4 41.5 7.8 C42.4 8.2 43.3 8.3 43.7 8.9 C44.4 8.7 45 9.1 45.5 9.1 C46 9.1 46.6 8.7 47.3 8.9 C47.7 8.3 48.6 8.2 49.5 7.8 C49.1 7.4 48 6.7 48 5.5 C48 4 47.2 2.7 45.5 2.7 Z" fill="#ffffff" stroke="#111111" stroke-width="0.8"/>`;
        } else if (p.kind === 'tiktok') {
            motif = `<path d="M46.5 3.2 V7.1 A1.7 1.7 0 1 1 45.1 5.4" fill="none" stroke="#25F4EE" stroke-width="1.2" stroke-linecap="round"/><path d="M47 3.5 C47.6 4.4 48.4 4.8 49.2 4.8" fill="none" stroke="#FE2C55" stroke-width="1.2" stroke-linecap="round"/>`;
        } else if (p.kind === 'pinterest') {
            motif = `<circle cx="45.5" cy="6" r="3.4" fill="#ffffff"/><path d="M45.5 3.7 C44.2 3.7 43.4 4.6 43.4 5.6 C43.4 6.2 43.7 6.7 44.2 6.9 L43.7 8.9 L44.7 8 L44.9 7.2 C45.1 7.3 45.4 7.4 45.7 7.4 C46.8 7.4 47.6 6.5 47.6 5.5 C47.6 4.5 46.7 3.7 45.5 3.7 Z" fill="#E60023"/>`;
        } else if (p.kind === 'ferrari') {
            motif = `<path d="M42.5 3 H48.5 V6.2 Q48.5 8.8 45.5 9.6 Q42.5 8.8 42.5 6.2 Z" fill="#FACC15" stroke="#141414" stroke-width="0.7"/><line x1="42.6" y1="3.8" x2="48.4" y2="3.8" stroke="#15803d" stroke-width="0.8"/><path d="M45.5 5.2 L46.6 6.5 L45.5 8 L44.4 6.5 Z" fill="#141414"/>`;
        } else if (p.kind === 'lamborghini') {
            motif = `<polygon points="45.5,2.6 48.8,4.3 48.2,8.2 45.5,9.6 42.8,8.2 42.2,4.3" fill="#14161c" stroke="#FFD100" stroke-width="0.8"/><path d="M43.8 5 L45.5 7 L47.2 5" fill="none" stroke="#FF6B00" stroke-width="1"/>`;
        } else if (p.kind === 'gucci') {
            motif = `<rect x="41.5" y="3.2" width="8" height="5.6" rx="1" fill="#006847" stroke="#C59B3B" stroke-width="0.6"/><rect x="44.2" y="3.2" width="2.6" height="5.6" fill="#A81B25"/><circle cx="45.5" cy="6" r="1.4" fill="none" stroke="#f5deb3" stroke-width="0.8"/>`;
        } else if (p.kind === 'lv') {
            motif = `<circle cx="45.5" cy="6" r="3.4" fill="#2e1e13" stroke="#D4A259" stroke-width="0.7"/><path d="M45.5 3.6 L46.3 5.2 L47.9 6 L46.3 6.8 L45.5 8.4 L44.7 6.8 L43.1 6 L44.7 5.2 Z" fill="#f0ca86"/>`;
        } else if (p.kind === 'burberry') {
            motif = `<rect x="41.5" y="2.8" width="8" height="6.4" rx="1" fill="#C8A472" stroke="#141414" stroke-width="0.6"/><line x1="41.5" y1="6" x2="49.5" y2="6" stroke="#141414" stroke-width="0.9"/><line x1="45.5" y1="2.8" x2="45.5" y2="9.2" stroke="#B91C1C" stroke-width="0.9"/>`;
        } else if (p.kind === 'rollsroyce') {
            motif = `<rect x="42.5" y="2.8" width="6" height="6.6" rx="0.8" fill="#151b2b" stroke="#e2e8f0" stroke-width="0.7"/><line x1="44" y1="3.8" x2="44" y2="8.4" stroke="#cbd5e1" stroke-width="0.7"/><line x1="45.5" y1="3.8" x2="45.5" y2="8.4" stroke="#D8B878" stroke-width="0.8"/><line x1="47" y1="3.8" x2="47" y2="8.4" stroke="#cbd5e1" stroke-width="0.7"/>`;
        } else if (p.kind === 'space') {
            motif = `<circle cx="44" cy="18" r="1" fill="#7dd3fc"/><circle cx="48" cy="24" r="0.8" fill="#c4b5fd"/><circle cx="38" cy="15" r="0.7" fill="#ffffff"/>`;
        } else if (p.kind === 'ramadhan' || p.kind === 'celestial') {
            motif = `<path d="M46.5 4.2 A2.8 2.8 0 1 1 43.8 7 A2.2 2.2 0 1 0 46.5 4.2 Z" fill="${p.accent}"/>`;
        } else if (p.kind === 'christmas') {
            motif = `<circle cx="44" cy="6" r="1.6" fill="#e11d48"/><circle cx="47.5" cy="6" r="1.6" fill="#fae09e"/>`;
        } else if (p.kind === 'japan') {
            motif = `<circle cx="45" cy="6" r="2.2" fill="none" stroke="#f5d882" stroke-width="0.9"/><circle cx="45" cy="6" r="0.8" fill="#f5d882"/>`;
        } else if (p.kind === 'summer') {
            motif = `<circle cx="45.5" cy="6" r="2.3" fill="#fde047" stroke="#fb923c" stroke-width="0.8"/>`;
        } else if (p.kind === 'fall') {
            motif = `<path d="M45.5 3.4 L47.6 5.6 L46.6 6.2 L47.4 7.8 L45.5 7.2 L43.6 7.8 L44.4 6.2 L43.4 5.6 Z" fill="#f59e0b"/>`;
        } else if (p.kind === 'winter') {
            motif = `<g stroke="#bae6fd" stroke-width="0.9" stroke-linecap="round"><line x1="45.5" y1="3.4" x2="45.5" y2="8.6"/><line x1="43.2" y1="4.7" x2="47.8" y2="7.3"/><line x1="47.8" y1="4.7" x2="43.2" y2="7.3"/></g>`;
        } else if (p.kind === 'cuteduck') {
            motif = `
                <g>
                    <circle cx="45" cy="6" r="4.2" fill="#fef08a" stroke="#92400e" stroke-width="0.8"/>
                    <circle cx="43.5" cy="5.2" r="0.7" fill="#1e293b"/>
                    <circle cx="46.5" cy="5.2" r="0.7" fill="#1e293b"/>
                    <ellipse cx="45" cy="7" rx="2" ry="1" fill="#f97316"/>
                    <circle cx="42.4" cy="6.6" r="0.8" fill="#fb7185" opacity="0.75"/>
                    <circle cx="47.6" cy="6.6" r="0.8" fill="#fb7185" opacity="0.75"/>
                </g>`;
        } else if (p.kind === 'beigescript') {
            motif = `
                <g>
                    <path d="M41 8.5 Q44.5 3 49.5 3.2 Q48.2 7.5 42.5 9 Z" fill="#b86343" opacity="0.9"/>
                    <path d="M41.2 8.8 Q45 6.2 48.8 3.6" fill="none" stroke="#fdf9f2" stroke-width="0.7" stroke-linecap="round"/>
                    <path d="M22 6.5 Q27 4 31 6.5 T38 6" fill="none" stroke="#38281d" stroke-width="1" stroke-linecap="round"/>
                    <circle cx="45.5" cy="6" r="3.6" fill="none" stroke="#5f7a58" stroke-width="0.7" stroke-dasharray="1.5 1.2"/>
                </g>`;
        } else if (p.kind === 'vogue') {
            motif = `
                <g>
                    <text x="27" y="8.2" text-anchor="middle" font-family="Georgia, serif" font-size="6.2" font-weight="700" letter-spacing="2.2" fill="#11100f">VOGUE</text>
                    <line x1="6" y1="10.2" x2="48" y2="10.2" stroke="#b8923a" stroke-width="0.65"/>
                    <path d="M44.5 4.2 L45.3 5.8 L47 6.3 L45.3 6.8 L44.5 8.4 L43.7 6.8 L42 6.3 L43.7 5.8 Z" fill="#b8923a"/>
                </g>`;
        } else if (p.kind === 'newspaper') {
            motif = `
                <g>
                    <text x="27" y="8.1" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="5.6" font-weight="900" letter-spacing="0.6" fill="#161411">THE TIMES</text>
                    <line x1="4" y1="9.9" x2="50" y2="9.9" stroke="#161411" stroke-width="0.9"/>
                    <line x1="4" y1="11.2" x2="50" y2="11.2" stroke="#161411" stroke-width="0.45"/>
                </g>`;
        } else if (p.kind === 'p-elsa') {
            motif = `<g stroke="#bae6fd" stroke-width="0.95" stroke-linecap="round"><line x1="45.5" y1="2.8" x2="45.5" y2="9.2"/><line x1="42.7" y1="4.4" x2="48.3" y2="7.6"/><line x1="48.3" y1="4.4" x2="42.7" y2="7.6"/><circle cx="45.5" cy="6" r="1.1" fill="#ffffff" stroke="none"/></g>`;
        } else if (p.kind === 'p-rapunzel') {
            motif = `<rect x="43" y="2.8" width="5" height="6.4" rx="1.1" fill="#fbbf24" stroke="#fef3c7" stroke-width="0.7"/><circle cx="45.5" cy="6" r="1.3" fill="#fffbeb"/>`;
        } else if (p.kind === 'p-vanellope') {
            motif = `<circle cx="45.5" cy="6" r="3.2" fill="#ffffff" stroke="#ec4899" stroke-width="0.9"/><path d="M43 6 Q45.5 3.6 48 6 Q45.5 8.4 43 6 Z" fill="#14b8a6"/><circle cx="45.5" cy="6" r="0.8" fill="#ec4899"/>`;
        } else if (p.kind === 'p-snowwhite') {
            motif = `<circle cx="45.5" cy="6.6" r="2.9" fill="#dc2626" stroke="#fbbf24" stroke-width="0.7"/><path d="M45.5 3.7 Q47.6 2.2 48.2 3.8 Q46.6 4.4 45.5 3.7 Z" fill="#22c55e"/>`;
        } else if (p.kind === 'p-belle') {
            motif = `<circle cx="45.5" cy="6" r="3.2" fill="#111a30" stroke="#eab308" stroke-width="0.8"/><circle cx="45.5" cy="5.6" r="1.7" fill="#e11d48"/><line x1="45.5" y1="7.3" x2="45.5" y2="8.8" stroke="#34d399" stroke-width="0.9"/>`;
        } else if (p.kind === 'p-jasmine') {
            motif = `<path d="M46.8 3.2 A3 3 0 1 1 43.2 8.2 A2.3 2.3 0 1 0 46.8 3.2 Z" fill="#fcd34d"/><circle cx="43.8" cy="4.8" r="0.8" fill="#2dd4bf"/>`;
        } else if (p.kind === 'p-ariel') {
            motif = `<path d="M42 7.8 Q45.5 2.4 49 7.8 Z" fill="#f9a8d4" stroke="#ffffff" stroke-width="0.7"/><circle cx="45.5" cy="7.2" r="1.1" fill="#ffffff"/>`;
        } else if (p.kind === 'p-cinderella') {
            motif = `<polygon points="45.5,2.6 47.4,5.8 45.5,9.2 43.6,5.8" fill="#e0f2fe" stroke="#60a5fa" stroke-width="0.8"/>`;
        } else if (p.kind === 'p-mulan') {
            motif = `<circle cx="45.5" cy="4.4" r="1.2" fill="#fbcfe8"/><circle cx="47.3" cy="6" r="1.2" fill="#fbcfe8"/><circle cx="45.5" cy="7.6" r="1.2" fill="#fbcfe8"/><circle cx="43.7" cy="6" r="1.2" fill="#fbcfe8"/><circle cx="45.5" cy="6" r="1" fill="#fbbf24"/>`;
        } else if (p.kind === 'p-moana') {
            motif = `<circle cx="45.5" cy="6" r="3" fill="#0d9488" stroke="#fed7aa" stroke-width="0.8"/><path d="M44.2 6 A1.3 1.3 0 1 1 46.6 6.8" fill="none" stroke="#99f6e4" stroke-width="1" stroke-linecap="round"/>`;
        } else if (p.kind === 'p-tiana') {
            motif = `<path d="M42 8 L43.4 4.2 L45.5 6.2 L47.6 4.2 L49 8 Z" fill="#fde047" stroke="#34d399" stroke-width="0.6"/>`;
        } else if (p.kind === 'p-aurora') {
            motif = `<path d="M42 8 L43.2 4.3 L45.5 6.3 L47.8 4.3 L49 8 Z" fill="#fbcfe8" stroke="#fbbf24" stroke-width="0.7"/><circle cx="45.5" cy="4" r="0.8" fill="#4f46e5"/>`;
        } else {
            motif = `<rect x="40" y="4.5" width="8" height="3" rx="1.5" fill="${p.accent}" opacity="0.95"/>`;
        }

        const svgMarkup = `
            <svg viewBox="0 0 54 40" class="w-full h-full block" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <rect x="0.75" y="0.75" width="52.5" height="38.5" rx="${rx}" fill="${p.bg}" stroke="${p.border}" stroke-width="${strokeW}"/>
                <path d="${isWin98 ? 'M1 1 H53 V11 H1 Z' : 'M1.2 6.5 Q1.2 1.2 6.5 1.2 H47.5 Q52.8 1.2 52.8 6.5 V11.2 H1.2 Z'}" fill="${p.nav}"/>
                ${isDoodle ? '<line x1="1" y1="11.2" x2="53" y2="11.2" stroke="#1e293b" stroke-width="1.3"/>' : `<line x1="1.2" y1="11.2" x2="52.8" y2="11.2" stroke="${p.accent}" stroke-width="0.9" opacity="0.8"/>`}
                ${p.kind !== 'macos' && p.kind !== 'vogue' && p.kind !== 'newspaper' ? `<rect x="5" y="4.5" width="14" height="3" rx="1.2" fill="${p.accent}" opacity="0.95"/>` : ''}
                ${motif}
                <!-- Mini KPI Card -->
                <rect x="4.5" y="14.5" width="19" height="10" rx="${cardRx}" fill="${p.card}" stroke="${p.border}" stroke-width="${isDoodle ? '1.1' : '0.65'}" stroke-opacity="0.85"/>
                <rect x="7" y="17" width="8" height="2" rx="0.8" fill="${p.accent}"/>
                <rect x="7" y="20.6" width="13" height="1.8" rx="0.8" fill="${p.bar1}" opacity="0.7"/>
                <!-- Mini Badge Card -->
                <rect x="4.5" y="26.5" width="19" height="9" rx="${cardRx}" fill="${p.badge}" stroke="${p.border}" stroke-width="${isDoodle ? '1.1' : '0.55'}" stroke-opacity="0.75"/>
                <rect x="7" y="29.5" width="11" height="2.4" rx="1" fill="${p.bar2}"/>
                <!-- Mini Chart Card -->
                <rect x="26" y="14.5" width="23.5" height="21" rx="${cardRx}" fill="${p.card}" stroke="${p.border}" stroke-width="${isDoodle ? '1.1' : '0.65'}" stroke-opacity="0.85"/>
                <rect x="29.5" y="25" width="4" height="7.5" rx="1" fill="${p.bar1}"/>
                <rect x="35.5" y="20.5" width="4" height="12" rx="1" fill="${p.bar2}"/>
                <rect x="41.5" y="27.5" width="4" height="5" rx="1" fill="${p.bar3}"/>
            </svg>
        `;
        if (t && t.id) _themePreviewSvgCache[t.id] = svgMarkup;
        return svgMarkup;
    }

    const THEME_ACTIVE_CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="w-3 h-3" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    function syncThemePickerActiveState() {
        const listEl = document.getElementById('theme-picker-list');
        if (!listEl || listEl.dataset.rendered !== '1') return;
        const activeId = getActiveThemeId();
        listEl.querySelectorAll('.theme-option-card[data-theme-id]').forEach(card => {
            const isActive = card.getAttribute('data-theme-id') === activeId;
            card.classList.toggle('is-active', isActive);
            const badge = card.querySelector('.theme-active-check');
            if (badge) badge.classList.toggle('hidden', !isActive);
        });
    }

    let _themePickerFilter = 'all';

    function renderThemePickerCard(t, activeId) {
        const isActive = t.id === activeId;
        return `
            <button type="button" data-theme-id="${t.id}" data-theme-cat="${t.category === 'Disney Princess' ? 'princess' : 'core'}" onclick="window.applyTheme('${t.id}', { closeMenu: true, toast: true, animate: true, event: event })"
                class="theme-option-card ${isActive ? 'is-active' : ''}">
                <div class="theme-preview-icon" aria-hidden="true">
                    ${buildThemePreviewSvg(t)}
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-xs truncate">${t.name}</span>
                        <span class="theme-mode-tag shrink-0">${t.badge}</span>
                    </div>
                    <p class="text-[10px] opacity-75 truncate mt-0.5">${t.subtitle}</p>
                    <div class="flex items-center gap-1 mt-1" aria-hidden="true">
                        <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background:${t.swatches[0]}"></span>
                        <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background:${t.swatches[1]}"></span>
                        <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background:${t.swatches[2]}"></span>
                        <span class="w-2.5 h-2.5 rounded-full border border-black/15" style="background:${t.swatches[3]}"></span>
                    </div>
                </div>
                <span class="theme-active-check w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${isActive ? '' : 'hidden'}" style="background:var(--accent-main);color:var(--accent-on);">${THEME_ACTIVE_CHECK_SVG}</span>
            </button>
        `;
    }

    window.setThemePickerFilter = function(filter, e) {
        if (e) e.stopPropagation();
        _themePickerFilter = (filter === 'princess' || filter === 'core') ? filter : 'all';
        const listEl = document.getElementById('theme-picker-list');
        if (listEl) {
            listEl.dataset.rendered = '';
            renderThemePickerMenu();
        }
    };

    function renderThemePickerMenu() {
        const listEl = document.getElementById('theme-picker-list');
        if (!listEl) return;
        if (listEl.dataset.rendered === '1') {
            syncThemePickerActiveState();
            return;
        }
        const activeId = getActiveThemeId();
        const allThemes = Object.values(EWIP_THEMES);
        const princessThemes = allThemes.filter(t => t.category === 'Disney Princess');
        const coreThemes = allThemes.filter(t => t.category !== 'Disney Princess');

        const tabBtnStyle = (key) => {
            const selected = _themePickerFilter === key;
            return selected
                ? 'background:var(--accent-main);color:var(--accent-on);border-color:var(--accent-main);'
                : 'background:var(--surface-inset);color:var(--text-muted);border-color:var(--border-subtle);';
        };

        const filterBarHtml = `
            <div class="sticky top-0 z-10 flex items-center gap-1 pb-2 pt-0.5 mb-1 border-b" style="background:var(--surface);border-color:var(--border-subtle);">
                <button type="button" onclick="window.setThemePickerFilter('all', event)" class="px-2 py-1 rounded-md text-[10px] font-bold border transition cursor-pointer" style="${tabBtnStyle('all')}">Semua (${allThemes.length})</button>
                <button type="button" onclick="window.setThemePickerFilter('princess', event)" class="px-2 py-1 rounded-md text-[10px] font-bold border transition cursor-pointer" style="${tabBtnStyle('princess')}">Disney Princess (${princessThemes.length})</button>
                <button type="button" onclick="window.setThemePickerFilter('core', event)" class="px-2 py-1 rounded-md text-[10px] font-bold border transition cursor-pointer" style="${tabBtnStyle('core')}">Koleksi Utama (${coreThemes.length})</button>
            </div>
        `;

        let bodyHtml = '';
        if (_themePickerFilter === 'princess') {
            bodyHtml = princessThemes.map(t => renderThemePickerCard(t, activeId)).join('');
        } else if (_themePickerFilter === 'core') {
            bodyHtml = coreThemes.map(t => renderThemePickerCard(t, activeId)).join('');
        } else {
            bodyHtml = `
                <div class="px-1 pt-0.5 pb-1 flex items-center justify-between">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--text-muted);">Koleksi Disney Princess</span>
                    <span class="text-[9px] font-bold px-1.5 py-0.5 rounded" style="background:var(--surface-2);color:var(--text-secondary);border:1px solid var(--border-subtle);">${princessThemes.length} Tema</span>
                </div>
                ${princessThemes.map(t => renderThemePickerCard(t, activeId)).join('')}
                <div class="px-1 pt-2.5 pb-1 mt-1 border-t flex items-center justify-between" style="border-color:var(--border-subtle);">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--text-muted);">Koleksi Utama &amp; Brand</span>
                    <span class="text-[9px] font-bold px-1.5 py-0.5 rounded" style="background:var(--surface-2);color:var(--text-secondary);border:1px solid var(--border-subtle);">${coreThemes.length} Tema</span>
                </div>
                ${coreThemes.map(t => renderThemePickerCard(t, activeId)).join('')}
            `;
        }

        listEl.innerHTML = filterBarHtml + bodyHtml;
        listEl.dataset.rendered = '1';
    }

    function buildCuteDuckFaceSvg(variant = 'happy') {
        const isWink = variant === 'wink';
        const isCrown = variant === 'crown';
        const isHardhat = variant === 'hardhat';
        const isCool = variant === 'cool';
        const isSweat = variant === 'sweat';

        let topHat = `
            <!-- Fluffy Head Tuft & Sprout -->
            <path d="M30 13 C27 7 31 5 33 11 C35 5 40 7 36 13" fill="#fde047" stroke="#92400e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M33 10 Q33 4 36 2" fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round"/>
            <path d="M36 2.5 C31 0 29 4.5 34 6 C35.5 6.3 36 4 36 2.5 Z" fill="#4ade80" stroke="#15803d" stroke-width="0.9"/>
            <path d="M36 2.5 C41 0 43 4.5 38 6 C36.5 6.3 36 4 36 2.5 Z" fill="#22c55e" stroke="#15803d" stroke-width="0.9"/>
        `;
        if (isCrown) {
            topHat = `
                <path d="M21 15 L23 5 L29 10 L33 3 L37 10 L43 5 L45 15 Z" fill="#facc15" stroke="#92400e" stroke-width="1.8" stroke-linejoin="round"/>
                <circle cx="33" cy="10" r="2" fill="#ef4444"/>
                <circle cx="26" cy="11.5" r="1.4" fill="#38bdf8"/>
                <circle cx="40" cy="11.5" r="1.4" fill="#38bdf8"/>
            `;
        } else if (isHardhat) {
            topHat = `
                <path d="M18 18 C19 6 47 6 48 18 Z" fill="#f97316" stroke="#7c2d12" stroke-width="1.8"/>
                <rect x="15" y="16.5" width="36" height="4" rx="2" fill="#fb923c" stroke="#7c2d12" stroke-width="1.4"/>
                <rect x="30" y="9" width="6" height="6" rx="1.2" fill="#fef08a"/>
            `;
        }

        let eyes = `
            <circle cx="23.5" cy="29" r="3.8" fill="#1e293b"/>
            <circle cx="22.3" cy="27.6" r="1.4" fill="#ffffff"/>
            <circle cx="24.8" cy="30.2" r="0.65" fill="#ffffff"/>
            <circle cx="42.5" cy="29" r="3.8" fill="#1e293b"/>
            <circle cx="41.3" cy="27.6" r="1.4" fill="#ffffff"/>
            <circle cx="43.8" cy="30.2" r="0.65" fill="#ffffff"/>
        `;
        if (isWink) {
            eyes = `
                <circle cx="23.5" cy="29" r="3.8" fill="#1e293b"/>
                <circle cx="22.3" cy="27.6" r="1.4" fill="#ffffff"/>
                <path d="M38.5 29 Q42.5 25 46.5 29" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
            `;
        } else if (isCool) {
            eyes = `
                <rect x="16.5" y="25" width="14" height="8" rx="2.5" fill="#0f172a" stroke="#f59e0b" stroke-width="1.4"/>
                <rect x="35.5" y="25" width="14" height="8" rx="2.5" fill="#0f172a" stroke="#f59e0b" stroke-width="1.4"/>
                <line x1="30.5" y1="28" x2="35.5" y2="28" stroke="#f59e0b" stroke-width="2"/>
                <line x1="19" y1="27" x2="23" y2="27" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round"/>
                <line x1="38" y1="27" x2="42" y2="27" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round"/>
            `;
        }

        const sweatDrop = isSweat
            ? `<path d="M51 20 C51 20 55 25 55 27.5 A3 3 0 1 1 49 27.5 C49 25 51 20 51 20 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.1"/>`
            : '';

        return `
            <svg viewBox="0 0 66 60" class="w-full h-full overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <!-- Little Cute Side Wings / Paws Peeking -->
                <ellipse cx="11" cy="48" rx="6.5" ry="4.5" transform="rotate(-18 11 48)" fill="#fde047" stroke="#92400e" stroke-width="1.8"/>
                <ellipse cx="55" cy="48" rx="6.5" ry="4.5" transform="rotate(18 55 48)" fill="#fde047" stroke="#92400e" stroke-width="1.8"/>
                <!-- Plump Duck Face Head -->
                <path d="M13 33 C13 18 21 12 33 12 C45 12 53 18 53 33 C54 45 46 52 33 52 C20 52 12 45 13 33 Z" fill="#fef08a" stroke="#92400e" stroke-width="2.2"/>
                <!-- Forehead Shine -->
                <path d="M21 18 Q27 15 34 16" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
                ${topHat}
                <!-- Rosy Pink Cheeks -->
                <ellipse cx="18.5" cy="35.5" rx="4.5" ry="2.7" fill="#fb7185" opacity="0.72"/>
                <ellipse cx="47.5" cy="35.5" rx="4.5" ry="2.7" fill="#fb7185" opacity="0.72"/>
                ${eyes}
                <!-- Plump Orange Duck Bill -->
                <path d="M23 36.5 C23 32.5 43 32.5 43 36.5 C44.5 41.5 39 44.5 33 44.5 C27 44.5 21.5 41.5 23 36.5 Z" fill="#f97316" stroke="#9a3412" stroke-width="1.9"/>
                <!-- Bill Smile Highlight & Nostrils -->
                <path d="M26 38.5 Q33 41.8 40 38.5" fill="none" stroke="#7c2d12" stroke-width="1.4" stroke-linecap="round"/>
                <ellipse cx="29" cy="34.5" rx="3.2" ry="1" fill="#fed7aa" opacity="0.75"/>
                ${sweatDrop}
            </svg>
        `;
    }

    function syncCuteDuckOverlays(theme) {
        const showDuck = !!(theme && theme.showDuckOverlays);

        // 1. Navbar brand crest duck face (next to logo)
        document.querySelectorAll('.ewip-brand-box').forEach(box => {
            let crest = box.querySelector('.ewip-duck-brand-crest');
            if (!crest && showDuck) {
                crest = document.createElement('div');
                crest.className = 'ewip-duck-brand-crest ewip-duck-overlay-el w-7 h-7 shrink-0';
                crest.innerHTML = buildCuteDuckFaceSvg('crown');
                box.insertBefore(crest, box.firstChild);
            }
            if (crest) crest.classList.toggle('hidden', !showDuck);
        });

        // 2. Loading screen duck crest
        const loadingLogoRow = document.querySelector('#loading-overlay .flex.items-center.gap-3.mb-2');
        if (loadingLogoRow) {
            let loadDuck = loadingLogoRow.querySelector('.ewip-duck-loading-crest');
            if (!loadDuck && showDuck) {
                loadDuck = document.createElement('div');
                loadDuck.className = 'ewip-duck-loading-crest ewip-duck-overlay-el w-14 h-14 shrink-0 drop-shadow-lg';
                loadDuck.innerHTML = buildCuteDuckFaceSvg('crown');
                loadingLogoRow.insertBefore(loadDuck, loadingLogoRow.firstChild);
            }
            if (loadDuck) loadDuck.classList.toggle('hidden', !showDuck);
        }

        // 3. Targeted UI Cards & Headers with Peeking Graphic Duck Face Icons
        const overlayTargets = [
            { selector: '.ewip-kpi-hero', variant: 'crown', cls: 'ewip-duck-card-peeker is-hero-duck', size: 'w-14 h-13' },
            { selector: '.ewip-global-bar', variant: 'hardhat', cls: 'ewip-duck-card-peeker is-globalbar-duck', size: 'w-10 h-9' },
            { selector: '.ewip-head-overdue', variant: 'sweat', cls: 'ewip-duck-card-peeker is-header-duck', size: 'w-9 h-8' },
            { selector: '.ewip-head-closed', variant: 'wink', cls: 'ewip-duck-card-peeker is-header-duck', size: 'w-9 h-8' },
            { selector: '.ewip-head-sh', variant: 'hardhat', cls: 'ewip-duck-card-peeker is-header-duck', size: 'w-9 h-8' },
            { selector: '.ewip-mid-kpi-load', variant: 'happy', cls: 'ewip-duck-card-peeker is-midkpi-duck', size: 'w-9 h-8' },
            { selector: '.ewip-mid-kpi-onsched', variant: 'cool', cls: 'ewip-duck-card-peeker is-midkpi-duck', size: 'w-9 h-8' },
            { selector: '.ewip-mid-kpi-delay', variant: 'sweat', cls: 'ewip-duck-card-peeker is-midkpi-duck', size: 'w-9 h-8' },
            { selector: '.ewip-mid-kpi-sh', variant: 'hardhat', cls: 'ewip-duck-card-peeker is-midkpi-duck', size: 'w-9 h-8' },
            { selector: '.ewip-mid-kpi-paylater', variant: 'wink', cls: 'ewip-duck-card-peeker is-midkpi-duck', size: 'w-9 h-8' },
            { selector: '.ewip-chart-header', variant: 'happy', cls: 'ewip-duck-card-peeker is-chart-duck', size: 'w-10 h-9' }
        ];

        if (showDuck) {
            overlayTargets.forEach(cfg => {
                document.querySelectorAll(cfg.selector).forEach((el, idx) => {
                    const computedPos = window.getComputedStyle(el).position;
                    if (computedPos === 'static') {
                        el.classList.add('relative');
                    }
                    let badge = el.querySelector(':scope > .ewip-duck-card-peeker');
                    if (!badge) {
                        badge = document.createElement('div');
                        const altVariant = cfg.selector === '.ewip-chart-header'
                            ? (['happy', 'wink', 'cool', 'crown'][idx % 4])
                            : cfg.variant;
                        badge.className = `ewip-duck-overlay-el ${cfg.cls} ${cfg.size}`;
                        badge.setAttribute('aria-hidden', 'true');
                        badge.innerHTML = buildCuteDuckFaceSvg(altVariant);
                        el.appendChild(badge);
                    }
                    badge.classList.remove('hidden');
                });
            });

            // 4. Top Bento KPI Cards (On-Schedule, Cond 2, Cond 3, Closed)
            document.querySelectorAll('#overview-tab .bento-card').forEach((card, idx) => {
                if (card.classList.contains('ewip-kpi-hero') || card.querySelector('.ewip-chart-header') || card.querySelector('.ewip-head-overdue') || card.querySelector('.ewip-head-closed') || card.querySelector('.ewip-head-sh')) return;
                let badge = card.querySelector(':scope > .ewip-duck-bento-peeker');
                if (!badge) {
                    const variants = ['cool', 'happy', 'sweat', 'wink'];
                    badge = document.createElement('div');
                    badge.className = 'ewip-duck-overlay-el ewip-duck-bento-peeker w-10 h-9';
                    badge.setAttribute('aria-hidden', 'true');
                    badge.innerHTML = buildCuteDuckFaceSvg(variants[idx % variants.length]);
                    card.appendChild(badge);
                }
                badge.classList.remove('hidden');
            });

            // 5. Floating Ambient Corner Duck Face Cluster Overlay (Bottom Right & Bottom Left)
            let ambient = document.getElementById('ewip-duck-ambient-overlay');
            if (!ambient) {
                ambient = document.createElement('div');
                ambient.id = 'ewip-duck-ambient-overlay';
                ambient.className = 'ewip-duck-overlay-el ewip-duck-ambient-wrap';
                ambient.setAttribute('aria-hidden', 'true');
                ambient.innerHTML = `
                    <div class="ewip-duck-ambient-cluster is-left">
                        <div class="ewip-duck-ambient-item is-main">${buildCuteDuckFaceSvg('crown')}</div>
                        <div class="ewip-duck-ambient-item is-mini">${buildCuteDuckFaceSvg('wink')}</div>
                    </div>
                    <div class="ewip-duck-ambient-cluster is-right">
                        <div class="ewip-duck-ambient-item is-mini">${buildCuteDuckFaceSvg('cool')}</div>
                        <div class="ewip-duck-ambient-item is-main">${buildCuteDuckFaceSvg('happy')}</div>
                    </div>
                `;
                document.body.appendChild(ambient);
            }
            ambient.classList.remove('hidden');
        } else {
            document.querySelectorAll('.ewip-duck-overlay-el').forEach(el => {
                el.classList.add('hidden');
            });
        }
    }

    window.syncCuteDuckOverlays = function() {
        const theme = getThemeConfig(getActiveThemeId());
        syncCuteDuckOverlays(theme);
    };

    function buildBeigeQuillCrestSvg(sizeClass = 'w-6 h-6') {
        return `
            <svg viewBox="0 0 44 44" class="${sizeClass} shrink-0 overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <circle cx="22" cy="22" r="19" fill="#efe3d0" stroke="#b86343" stroke-width="1.6" stroke-dasharray="3.5 2.5"/>
                <path d="M12 31 C16 20 24 11 34 8 C33 19 25 27 14 30 Z" fill="#b86343" fill-opacity="0.22" stroke="#38281d" stroke-width="1.6" stroke-linejoin="round"/>
                <path d="M11 32 Q21 22 33 9" stroke="#38281d" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M14 24 C17 20 21 19 24 19 M18 28 C22 25 25 22 27 18" stroke="#5f7a58" stroke-width="1.2" stroke-linecap="round"/>
                <path d="M10 34 Q18 37 29 33" stroke="#b86343" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 2"/>
            </svg>
        `;
    }

    function buildBeigePaperclipSvg() {
        return `
            <svg viewBox="0 0 36 68" class="w-full h-full overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M12 18 V46 C12 56 26 56 26 46 V14 C26 5 10 5 10 14 V42 C10 49 21 49 21 42 V20" stroke="#7d4a2d" stroke-width="3.4" stroke-linecap="round" opacity="0.28" transform="translate(1.5, 2)"/>
                <path d="M12 18 V46 C12 56 26 56 26 46 V14 C26 5 10 5 10 14 V42 C10 49 21 49 21 42 V20" stroke="#b86343" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M12 18 V46 C12 56 26 56 26 46 V14 C26 5 10 5 10 14 V42 C10 49 21 49 21 42 V20" stroke="#f0c79c" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>
            </svg>
        `;
    }

    function buildBeigeCornerStampSvg(variant = 'leaf') {
        if (variant === 'seal') {
            return `
                <svg viewBox="0 0 56 56" class="w-full h-full overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M28 4 C33 4 36 7 40 7 C44 7 47 10 49 14 C51 18 52 22 52 28 C52 33 49 36 49 40 C49 44 45 47 41 49 C37 51 33 52 28 52 C23 52 19 49 15 49 C11 49 8 45 6 41 C4 37 4 33 4 28 C4 23 7 20 7 16 C7 12 11 9 15 7 C19 5 23 4 28 4 Z" fill="#b86343" fill-opacity="0.18" stroke="#b86343" stroke-width="1.4" stroke-dasharray="3.5 2"/>
                    <circle cx="28" cy="28" r="16.5" stroke="#38281d" stroke-width="1.2" stroke-opacity="0.65"/>
                    <circle cx="28" cy="28" r="13" stroke="#b86343" stroke-width="0.9" stroke-dasharray="2 2"/>
                    <path d="M20 33 C23 22 29 17 37 15 C36 25 30 31 21 33 Z" fill="#5f7a58" fill-opacity="0.42" stroke="#38281d" stroke-width="1.2"/>
                    <path d="M18 35 L35 17" stroke="#38281d" stroke-width="1.2" stroke-linecap="round"/>
                    <circle cx="20" cy="20" r="1.4" fill="#c78f46"/>
                    <circle cx="36" cy="36" r="1.4" fill="#c78f46"/>
                </svg>
            `;
        }
        if (variant === 'flower') {
            return `
                <svg viewBox="0 0 68 48" class="w-full h-full overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M8 42 C22 36 36 26 56 12" stroke="#5f7a58" stroke-width="1.6" stroke-linecap="round"/>
                    <path d="M24 34 C18 27 22 20 29 24 C29 29 27 32 24 34 Z" fill="#5f7a58" fill-opacity="0.34" stroke="#38281d" stroke-width="1.1"/>
                    <path d="M38 25 C41 17 49 18 47 25 C43 27 40 26 38 25 Z" fill="#5f7a58" fill-opacity="0.34" stroke="#38281d" stroke-width="1.1"/>
                    <circle cx="53" cy="13" r="4.2" fill="#b86343" fill-opacity="0.26" stroke="#b86343" stroke-width="1"/>
                    <circle cx="58" cy="18" r="3.6" fill="#c78f46" fill-opacity="0.32" stroke="#8c5f1f" stroke-width="1"/>
                    <circle cx="48" cy="16" r="3.4" fill="#b86343" fill-opacity="0.22" stroke="#b86343" stroke-width="1"/>
                    <circle cx="53" cy="16" r="2.2" fill="#38281d"/>
                    <circle cx="15" cy="24" r="1.5" fill="#c78f46" opacity="0.7"/>
                    <circle cx="63" cy="9" r="1.2" fill="#b86343" opacity="0.7"/>
                </svg>
            `;
        }
        if (variant === 'ribbon') {
            return `
                <svg viewBox="0 0 36 52" class="w-full h-full overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M5 0 H31 V47 L18 37 L5 47 Z" fill="#b86343"/>
                    <path d="M8.5 0 V41 L18 33.5 L27.5 41 V0" stroke="#fdf9f2" stroke-width="1.2" stroke-dasharray="3 2.5" opacity="0.9"/>
                    <circle cx="18" cy="15" r="4.5" fill="#fdf9f2" fill-opacity="0.2" stroke="#fdf9f2" stroke-width="1.1"/>
                </svg>
            `;
        }
        if (variant === 'doodle') {
            return `
                <svg viewBox="0 0 84 30" class="w-full h-full overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M4 18 Q18 8 30 17 T56 14 Q68 10 80 18" stroke="#b86343" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="3 2.5" opacity="0.7"/>
                    <path d="M42 6 L43.8 11.2 L49 13 L43.8 14.8 L42 20 L40.2 14.8 L35 13 L40.2 11.2 Z" fill="#c78f46" fill-opacity="0.45" stroke="#8a5b24" stroke-width="0.9"/>
                    <circle cx="14" cy="10" r="1.8" fill="#5f7a58" opacity="0.75"/>
                    <circle cx="71" cy="10" r="1.6" fill="#b86343" opacity="0.75"/>
                </svg>
            `;
        }
        return `
            <svg viewBox="0 0 64 36" class="w-full h-full overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M4 26 C15 16 28 28 42 15 C48 9 56 12 59 17" stroke="#b86343" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.78"/>
                <path d="M15 20 C14 12 22 9 25 16 C21 18 18 19 15 20 Z" fill="#5f7a58" fill-opacity="0.38" stroke="#38281d" stroke-width="1.1"/>
                <path d="M35 19 C36 11 45 10 45 17 C42 18 38 19 35 19 Z" fill="#c78f46" fill-opacity="0.38" stroke="#38281d" stroke-width="1.1"/>
                <path d="M25 24 C27 29 34 29 34 24 C31 23 28 23 25 24 Z" fill="#5f7a58" fill-opacity="0.28" stroke="#38281d" stroke-width="1"/>
                <circle cx="52" cy="9" r="1.8" fill="#b86343" opacity="0.72"/>
                <circle cx="8" cy="14" r="1.3" fill="#c78f46" opacity="0.65"/>
            </svg>
        `;
    }

    function ensureBeigeOrnament(parent, selectorClass, innerHtml, makeRelative = true) {
        if (!parent) return null;
        if (makeRelative && window.getComputedStyle(parent).position === 'static') {
            parent.classList.add('relative');
        }
        let el = parent.querySelector(`:scope > .${selectorClass}`);
        if (!el) {
            el = document.createElement('div');
            el.className = `ewip-beige-overlay-el ${selectorClass}`;
            el.setAttribute('aria-hidden', 'true');
            el.innerHTML = innerHtml;
            parent.appendChild(el);
        }
        el.classList.remove('hidden');
        return el;
    }

    function syncBeigeScriptOverlays(theme) {
        const showBeige = !!(theme && theme.showBeigeScriptOverlays);

        document.querySelectorAll('.ewip-brand-box').forEach(box => {
            let crest = box.querySelector('.ewip-beige-brand-crest');
            if (!crest && showBeige) {
                crest = document.createElement('div');
                crest.className = 'ewip-beige-brand-crest ewip-beige-overlay-el flex items-center justify-center shrink-0';
                crest.setAttribute('aria-hidden', 'true');
                crest.innerHTML = buildBeigeQuillCrestSvg('w-7 h-7');
                box.insertBefore(crest, box.firstChild);
            }
            if (crest) crest.classList.toggle('hidden', !showBeige);
        });

        const loadingLogoRow = document.querySelector('#loading-overlay .flex.items-center.gap-3.mb-2');
        if (loadingLogoRow) {
            let loadCrest = loadingLogoRow.querySelector('.ewip-beige-loading-crest');
            if (!loadCrest && showBeige) {
                loadCrest = document.createElement('div');
                loadCrest.className = 'ewip-beige-loading-crest ewip-beige-overlay-el flex items-center justify-center shrink-0';
                loadCrest.setAttribute('aria-hidden', 'true');
                loadCrest.innerHTML = buildBeigeQuillCrestSvg('w-12 h-12');
                loadingLogoRow.insertBefore(loadCrest, loadingLogoRow.firstChild);
            }
            if (loadCrest) loadCrest.classList.toggle('hidden', !showBeige);
        }

        if (showBeige) {
            // 1. Hero KPI Seal + Loading Card Paperclip & Wax Seal
            ensureBeigeOrnament(document.getElementById('kpi-card-master-total'), 'ewip-beige-hero-seal', buildBeigeCornerStampSvg('seal'));
            const loadingCard = document.querySelector('.ewip-loading-card');
            if (loadingCard) {
                ensureBeigeOrnament(loadingCard, 'ewip-beige-paperclip', buildBeigePaperclipSvg());
                ensureBeigeOrnament(loadingCard, 'ewip-beige-card-seal', buildBeigeCornerStampSvg('seal'));
            }

            // 2. Overview Chart Cards: Botanical Sprigs & Journal Ink Swatch Legend Strip
            document.querySelectorAll('#overview-charts-container .bento-box').forEach((card, idx) => {
                ensureBeigeOrnament(card, 'ewip-beige-chart-sprig', buildBeigeCornerStampSvg(idx % 2 === 0 ? 'leaf' : 'flower'));
                const headerEl = card.firstElementChild;
                if (headerEl) {
                    let legendEl = headerEl.querySelector(':scope > .ewip-beige-chart-legend');
                    if (!legendEl) {
                        legendEl = document.createElement('div');
                        legendEl.className = 'ewip-beige-overlay-el ewip-beige-chart-legend';
                        legendEl.setAttribute('aria-hidden', 'true');
                        legendEl.innerHTML = `
                            <span class="ewip-beige-legend-chip"><i class="ewip-beige-swatch" style="background:#719168;border-color:#3e5438;"></i>On Schedule</span>
                            <span class="ewip-beige-legend-chip"><i class="ewip-beige-swatch" style="background:#dba24f;border-color:#8c5f1f;"></i>Potensi SH</span>
                            <span class="ewip-beige-legend-chip"><i class="ewip-beige-swatch" style="background:#c65e56;border-color:#7d2e28;"></i>Delay</span>
                            <span class="ewip-beige-legend-chip"><i class="ewip-beige-swatch" style="background:#8e6d91;border-color:#523954;"></i>Delay SH</span>
                            <span class="ewip-beige-legend-chip"><i class="ewip-beige-swatch-line"></i>Trend Total</span>
                        `;
                        headerEl.appendChild(legendEl);
                    }
                    legendEl.classList.remove('hidden');
                }
                const legendSidebar = card.querySelector(':scope > div:nth-child(2) > div:last-child');
                if (legendSidebar) {
                    ensureBeigeOrnament(legendSidebar, 'ewip-beige-chart-clip', buildBeigePaperclipSvg());
                }
            });
            const trendBoxes = document.querySelectorAll('#overview-panel-trend-daily > .bento-box');
            trendBoxes.forEach((box, idx) => {
                ensureBeigeOrnament(box, 'ewip-beige-module-sprig', buildBeigeCornerStampSvg(idx === 0 ? 'flower' : 'leaf'));
            });

            // 3. Overview List Cards (Overdue, Closed Today, Riwayat SH) Brass Paperclips
            ['overview-overdue-list', 'overview-closed-list', 'overview-sh-list'].forEach(listId => {
                const listEl = document.getElementById(listId);
                if (listEl && listEl.parentElement) {
                    ensureBeigeOrnament(listEl.parentElement, 'ewip-beige-list-clip', buildBeigePaperclipSvg());
                }
            });

            // 4. Resume Analisis & Database Bersih Bookmark Ribbons & Botanical Corners
            const reportCard = document.querySelector('#view-report > .bento-box');
            if (reportCard) {
                ensureBeigeOrnament(reportCard, 'ewip-beige-bookmark', buildBeigeCornerStampSvg('ribbon'));
                ensureBeigeOrnament(reportCard, 'ewip-beige-module-sprig', buildBeigeCornerStampSvg('flower'));
            }
            const controlCard = document.querySelector('#view-control > .bento-box');
            if (controlCard) {
                ensureBeigeOrnament(controlCard, 'ewip-beige-bookmark', buildBeigeCornerStampSvg('ribbon'));
                ensureBeigeOrnament(controlCard, 'ewip-beige-module-sprig', buildBeigeCornerStampSvg('leaf'));
            }

            // 5. Master Data & WIP Input Journal Binder Paperclips, Pressed Flowers & Center Spiral Rings
            const binderRingsSvg = `
                <svg viewBox="0 0 32 260" class="w-full h-full overflow-visible" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    ${[26, 86, 146, 206].map(y => `
                        <circle cx="4" cy="${y + 8}" r="4.2" fill="#e6d8c3" stroke="#9b7b59" stroke-width="1.2"/>
                        <circle cx="28" cy="${y + 8}" r="4.2" fill="#e6d8c3" stroke="#9b7b59" stroke-width="1.2"/>
                        <path d="M4 ${y + 6} C4 ${y - 4}, 28 ${y - 4}, 28 ${y + 6}" stroke="#8c4328" stroke-width="3.2" stroke-linecap="round" opacity="0.28" transform="translate(0,2)"/>
                        <path d="M4 ${y + 6} C4 ${y - 4}, 28 ${y - 4}, 28 ${y + 6}" stroke="#b86343" stroke-width="3" stroke-linecap="round"/>
                        <path d="M7 ${y + 3} C11 ${y - 2}, 21 ${y - 2}, 25 ${y + 3}" stroke="#f5d5b0" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>
                        <path d="M5 ${y + 11} C10 ${y + 17}, 22 ${y + 17}, 27 ${y + 11}" stroke="#7d4a2d" stroke-width="2" stroke-linecap="round" opacity="0.32"/>
                    `).join('')}
                </svg>
            `;
            ['view-master', 'view-input'].forEach(viewId => {
                const card = document.querySelector(`#${viewId} > .bento-box`);
                if (card) {
                    ensureBeigeOrnament(card, 'ewip-beige-paperclip', buildBeigePaperclipSvg());
                    ensureBeigeOrnament(card, 'ewip-beige-module-sprig', buildBeigeCornerStampSvg(viewId === 'view-master' ? 'flower' : 'leaf'));
                    ensureBeigeOrnament(card, 'ewip-beige-doodle-flourish', buildBeigeCornerStampSvg('doodle'));
                    ensureBeigeOrnament(card, 'ewip-beige-binder-rings', binderRingsSvg);
                    ensureBeigeOrnament(card, 'ewip-beige-card-seal', buildBeigeCornerStampSvg('seal'));
                }
            });

            // 6. SH Material, Assy Paylater & Assy Rocket Header Doodle Flourishes & Table Corner Sprigs
            ['view-sh', 'view-paylater', 'view-rocket'].forEach((viewId, idx) => {
                const viewEl = document.getElementById(viewId);
                if (!viewEl) return;
                const headerBar = viewEl.querySelector(':scope > div:first-child');
                if (headerBar) {
                    ensureBeigeOrnament(headerBar, 'ewip-beige-header-doodle', buildBeigeCornerStampSvg('doodle'));
                }
                const tableBoxes = viewEl.querySelectorAll(':scope > div.flex-1');
                tableBoxes.forEach(tb => {
                    ensureBeigeOrnament(tb, 'ewip-beige-table-sprig', buildBeigeCornerStampSvg(idx % 2 === 0 ? 'flower' : 'leaf'));
                });
            });

            // 7. Ambient Corner Journal Watermark & Botanical Layer (Non-interactive, Far Corners)
            let ambient = document.getElementById('ewip-beige-ambient-overlay');
            if (!ambient) {
                ambient = document.createElement('div');
                ambient.id = 'ewip-beige-ambient-overlay';
                ambient.className = 'ewip-beige-overlay-el ewip-beige-ambient-wrap';
                ambient.setAttribute('aria-hidden', 'true');
                ambient.innerHTML = `
                    <svg class="ewip-beige-ambient-corner is-bottom-left" viewBox="0 0 180 140" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="48" cy="108" r="42" stroke="#b86343" stroke-width="2" stroke-opacity="0.11" stroke-dasharray="14 6 4 8"/>
                        <circle cx="52" cy="106" r="36" stroke="#8c5f1f" stroke-width="1.2" stroke-opacity="0.09"/>
                        <path d="M12 132 C34 110 56 88 86 58" stroke="#5f7a58" stroke-width="1.8" stroke-opacity="0.28" stroke-linecap="round"/>
                        <path d="M36 106 C28 92 38 80 49 90 C46 99 42 103 36 106 Z" fill="#5f7a58" fill-opacity="0.14" stroke="#38281d" stroke-opacity="0.22" stroke-width="1"/>
                        <path d="M58 84 C65 70 79 73 74 86 C68 89 63 87 58 84 Z" fill="#c78f46" fill-opacity="0.16" stroke="#38281d" stroke-opacity="0.22" stroke-width="1"/>
                    </svg>
                    <svg class="ewip-beige-ambient-corner is-bottom-right" viewBox="0 0 180 140" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M168 128 C144 106 116 86 88 64" stroke="#b86343" stroke-width="1.6" stroke-opacity="0.24" stroke-linecap="round"/>
                        <path d="M138 102 C145 88 134 78 124 88 C128 96 132 100 138 102 Z" fill="#b86343" fill-opacity="0.14" stroke="#38281d" stroke-opacity="0.22" stroke-width="1"/>
                        <path d="M112 82 C108 69 94 72 98 84 C104 87 108 85 112 82 Z" fill="#5f7a58" fill-opacity="0.14" stroke="#38281d" stroke-opacity="0.22" stroke-width="1"/>
                        <circle cx="84" cy="58" r="3" fill="#c78f46" fill-opacity="0.28"/>
                    </svg>
                `;
                document.body.appendChild(ambient);
            }
            ambient.classList.remove('hidden');
        } else {
            document.querySelectorAll('.ewip-beige-overlay-el').forEach(el => {
                el.classList.add('hidden');
            });
        }
    }

    window.syncBeigeScriptOverlays = function() {
        const theme = getThemeConfig(getActiveThemeId());
        syncBeigeScriptOverlays(theme);
    };

    const PRINCESS_ART_DEFS = {
        'princess-elsa': {
            title: 'Ice Palace Crest',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#0c2442" stroke="#7dd3fc" stroke-width="1.8"/>
                <circle cx="24" cy="24" r="17.5" fill="none" stroke="#bae6fd" stroke-width="0.9" stroke-dasharray="2.5 2"/>
                <g stroke="#e0f2fe" stroke-width="2" stroke-linecap="round">
                    <line x1="24" y1="8" x2="24" y2="40"/>
                    <line x1="10.1" y1="16" x2="37.9" y2="32"/>
                    <line x1="37.9" y1="16" x2="10.1" y2="32"/>
                </g>
                <g stroke="#7dd3fc" stroke-width="1.4" stroke-linecap="round">
                    <polyline points="20.5 11.5 24 14.5 27.5 11.5" fill="none"/>
                    <polyline points="20.5 36.5 24 33.5 27.5 36.5" fill="none"/>
                    <polyline points="12.5 20.5 16.5 19.8 14.8 15.8" fill="none"/>
                    <polyline points="35.5 27.5 31.5 28.2 33.2 32.2" fill="none"/>
                    <polyline points="33.2 15.8 31.5 19.8 35.5 20.5" fill="none"/>
                    <polyline points="14.8 32.2 16.5 28.2 12.5 27.5" fill="none"/>
                </g>
                <polygon points="24,18 29,24 24,30 19,24" fill="#38bdf8" stroke="#ffffff" stroke-width="1.2"/>
            `,
            mini: `
                <g stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none">
                    <line x1="12" y1="2.5" x2="12" y2="21.5"/>
                    <line x1="3.8" y1="7.2" x2="20.2" y2="16.8"/>
                    <line x1="20.2" y1="7.2" x2="3.8" y2="16.8"/>
                    <polygon points="12,8.5 15,12 12,15.5 9,12" fill="#bae6fd" stroke="currentColor" stroke-width="1.1"/>
                </g>
            `,
            medallion: `
                <polygon points="44,6 76,24 76,62 44,80 12,62 12,24" fill="#0c2442" fill-opacity="0.22" stroke="#bae6fd" stroke-width="1.8"/>
                <polygon points="44,14 68,28 68,58 44,72 20,58 20,28" fill="none" stroke="#7dd3fc" stroke-width="1" stroke-dasharray="3 2"/>
                <path d="M44 16 L49 34 L56 32 L54 58 H34 L32 32 L39 34 Z" fill="#e0f2fe" fill-opacity="0.28" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>
                <path d="M44 16 L44 58 M34 40 L54 40" stroke="#7dd3fc" stroke-width="1.2"/>
                <g stroke="#ffffff" stroke-width="1.5" stroke-linecap="round">
                    <line x1="22" y1="26" x2="22" y2="34"/><line x1="18.5" y1="28" x2="25.5" y2="32"/><line x1="25.5" y1="28" x2="18.5" y2="32"/>
                    <line x1="66" y1="50" x2="66" y2="58"/><line x1="62.5" y1="52" x2="69.5" y2="56"/><line x1="69.5" y1="52" x2="62.5" y2="56"/>
                </g>
            `,
            leftCorner: `
                <path d="M-8 136 L26 88 L40 104 L68 58 L84 96 L112 72 L134 136 Z" fill="#bae6fd" fill-opacity="0.24" stroke="#0284c7" stroke-opacity="0.28" stroke-width="1.4" stroke-linejoin="round"/>
                <path d="M12 136 L34 98 L56 136 M62 136 L82 94 L106 136" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="1.5"/>
                <g stroke="#0284c7" stroke-opacity="0.52" stroke-width="1.7" stroke-linecap="round">
                    <line x1="36" y1="42" x2="36" y2="70"/><line x1="24" y1="49" x2="48" y2="63"/><line x1="48" y1="49" x2="24" y2="63"/>
                    <line x1="96" y1="92" x2="96" y2="112"/><line x1="87" y1="97" x2="105" y2="107"/><line x1="105" y1="97" x2="87" y2="107"/>
                </g>
                <polygon points="36,51 40,56 36,61 32,56" fill="#ffffff" fill-opacity="0.8"/>
            `,
            rightCorner: `
                <path d="M40 128 C76 92 108 108 148 56 C162 38 176 46 184 62" fill="none" stroke="#38bdf8" stroke-opacity="0.34" stroke-width="10" stroke-linecap="round"/>
                <path d="M56 130 C92 98 118 110 154 64" fill="none" stroke="#818cf8" stroke-opacity="0.22" stroke-width="5" stroke-linecap="round"/>
                <polygon points="134,36 140,48 152,52 140,56 134,68 128,56 116,52 128,48" fill="#ffffff" stroke="#0284c7" stroke-opacity="0.45" stroke-width="1.2"/>
                <g stroke="#0284c7" stroke-opacity="0.45" stroke-width="1.6" stroke-linecap="round">
                    <line x1="98" y1="74" x2="98" y2="94"/><line x1="89" y1="79" x2="107" y2="89"/><line x1="107" y1="79" x2="89" y2="89"/>
                </g>
            `
        },
        'princess-rapunzel': {
            title: 'Corona Sun Crest',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#581c87" stroke="#fbbf24" stroke-width="1.8"/>
                <circle cx="24" cy="24" r="17" fill="none" stroke="#fde68a" stroke-width="0.9" stroke-dasharray="3 2"/>
                <g fill="#fbbf24">
                    <polygon points="24,6 26.2,13.5 21.8,13.5"/>
                    <polygon points="24,42 26.2,34.5 21.8,34.5"/>
                    <polygon points="6,24 13.5,21.8 13.5,26.2"/>
                    <polygon points="42,24 34.5,21.8 34.5,26.2"/>
                    <polygon points="11.2,11.2 17.8,15 15,17.8"/>
                    <polygon points="36.8,36.8 30.2,33 33,30.2"/>
                    <polygon points="36.8,11.2 33,17.8 30.2,15"/>
                    <polygon points="11.2,36.8 15,30.2 17.8,33"/>
                </g>
                <circle cx="24" cy="24" r="7.5" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.6"/>
                <circle cx="24" cy="24" r="3.4" fill="#7e22ce"/>
            `,
            mini: `
                <circle cx="12" cy="12" r="4.8" fill="#fbbf24" stroke="currentColor" stroke-width="1.4"/>
                <path d="M12 2.5 V5 M12 19 V21.5 M2.5 12 H5 M19 12 H21.5 M5.2 5.2 L7 7 M17 17 L18.8 18.8 M18.8 5.2 L17 7 M7 17 L5.2 18.8" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
            `,
            medallion: `
                <rect x="24" y="16" width="40" height="52" rx="9" fill="#f59e0b" fill-opacity="0.28" stroke="#fde68a" stroke-width="1.8"/>
                <ellipse cx="44" cy="16" rx="14" ry="4" fill="none" stroke="#fef3c7" stroke-width="1.4"/>
                <ellipse cx="44" cy="68" rx="13" ry="3.5" fill="#fbbf24" fill-opacity="0.5" stroke="#fef3c7" stroke-width="1.2"/>
                <circle cx="44" cy="42" r="9.5" fill="#fef3c7" fill-opacity="0.92" stroke="#f59e0b" stroke-width="1.4"/>
                <path d="M44 28 V31 M44 53 V56 M30 42 H33 M55 42 H58 M34 32 L36.5 34.5 M51.5 49.5 L54 52 M54 32 L51.5 34.5 M36.5 49.5 L34 52" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="44" cy="42" r="3.6" fill="#7e22ce"/>
            `,
            leftCorner: `
                <path d="M6 136 C24 108 16 86 38 72 C58 58 64 82 84 68 C100 56 106 38 124 34" fill="none" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="9" stroke-linecap="round"/>
                <path d="M12 136 C30 112 22 90 44 76 C64 62 70 86 90 72 C106 60 112 42 130 38" fill="none" stroke="#fde047" stroke-opacity="0.65" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 6"/>
                <circle cx="38" cy="72" r="6" fill="#c084fc" fill-opacity="0.8" stroke="#ffffff" stroke-width="1"/>
                <circle cx="38" cy="72" r="2.2" fill="#fef08a"/>
                <circle cx="84" cy="68" r="5.5" fill="#f472b6" fill-opacity="0.8" stroke="#ffffff" stroke-width="1"/>
                <circle cx="84" cy="68" r="2" fill="#fef08a"/>
                <circle cx="122" cy="36" r="4.8" fill="#a855f7" fill-opacity="0.8" stroke="#ffffff" stroke-width="1"/>
                <circle cx="122" cy="36" r="1.8" fill="#fef08a"/>
            `,
            rightCorner: `
                <g>
                    <rect x="122" y="26" width="28" height="36" rx="6" fill="#f59e0b" fill-opacity="0.42" stroke="#d97706" stroke-opacity="0.65" stroke-width="1.4"/>
                    <circle cx="136" cy="44" r="6" fill="#fef3c7" fill-opacity="0.9"/>
                    <circle cx="136" cy="44" r="2.5" fill="#7e22ce" fill-opacity="0.7"/>
                    <rect x="76" y="54" width="22" height="28" rx="5" fill="#a855f7" fill-opacity="0.28" stroke="#7e22ce" stroke-opacity="0.55" stroke-width="1.3"/>
                    <circle cx="87" cy="68" r="4.5" fill="#fde68a"/>
                    <rect x="108" y="84" width="24" height="30" rx="5" fill="#fbbf24" fill-opacity="0.48" stroke="#b45309" stroke-opacity="0.6" stroke-width="1.3"/>
                    <circle cx="120" cy="99" r="5" fill="#fffbeb"/>
                </g>
            `
        },
        'princess-vanellope': {
            title: 'Sugar Rush Medal',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#0f766e" stroke="#f472b6" stroke-width="2"/>
                <path d="M24 38 L13 27 C9 23 11 16 17 16 C20.5 16 22.8 18 24 20 C25.2 18 27.5 16 31 16 C37 16 39 23 35 27 Z" fill="#fbcfe8" stroke="#ec4899" stroke-width="1.8" stroke-linejoin="round"/>
                <path d="M24 35 L15.5 26.5 C13.2 24.2 14.2 19.5 18 19.5 C20.6 19.5 22.5 21 24 22.8 C25.5 21 27.4 19.5 30 19.5 C33.8 19.5 34.8 24.2 32.5 26.5 Z" fill="#f472b6"/>
                <rect x="17" y="23" width="3" height="2" fill="#fde047" rx="0.5"/>
                <rect x="27" y="24" width="3" height="2" fill="#5eead4" rx="0.5"/>
                <rect x="22" y="28" width="3" height="2" fill="#ffffff" rx="0.5"/>
            `,
            mini: `
                <circle cx="12" cy="12" r="8.5" fill="#ffffff" stroke="#ec4899" stroke-width="2"/>
                <path d="M12 3.5 A8.5 8.5 0 0 1 20.5 12 H12 Z" fill="#14b8a6"/>
                <path d="M12 20.5 A8.5 8.5 0 0 1 3.5 12 H12 Z" fill="#f472b6"/>
                <circle cx="12" cy="12" r="2.5" fill="#fde047"/>
            `,
            medallion: `
                <circle cx="44" cy="44" r="32" fill="#0f766e" fill-opacity="0.3" stroke="#99f6e4" stroke-width="2" stroke-dasharray="6 4"/>
                <path d="M44 68 L22 47 C15 40 18 26 29 26 C35.5 26 40.5 29.5 44 34 C47.5 29.5 52.5 26 59 26 C70 26 73 40 66 47 Z" fill="#fdf2f8" stroke="#ec4899" stroke-width="2.4" stroke-linejoin="round"/>
                <path d="M44 62 L27 45.5 C22 40.5 24 31 31.5 31 C36.5 31 41 34 44 38 C47 34 51.5 31 56.5 31 C64 31 66 40.5 61 45.5 Z" fill="#f472b6"/>
                <rect x="33" y="39" width="6" height="3" rx="1.5" fill="#fde047" transform="rotate(-15 33 39)"/>
                <rect x="49" y="42" width="6" height="3" rx="1.5" fill="#2dd4bf" transform="rotate(20 49 42)"/>
                <rect x="40" y="50" width="6" height="3" rx="1.5" fill="#ffffff"/>
            `,
            leftCorner: `
                <g opacity="0.82">
                    <rect x="10" y="96" width="14" height="14" fill="#115e59" fill-opacity="0.32"/><rect x="24" y="96" width="14" height="14" fill="#ffffff" fill-opacity="0.72"/>
                    <rect x="38" y="96" width="14" height="14" fill="#115e59" fill-opacity="0.32"/><rect x="52" y="96" width="14" height="14" fill="#ffffff" fill-opacity="0.72"/>
                    <rect x="10" y="110" width="14" height="14" fill="#ffffff" fill-opacity="0.72"/><rect x="24" y="110" width="14" height="14" fill="#115e59" fill-opacity="0.32"/>
                    <rect x="38" y="110" width="14" height="14" fill="#ffffff" fill-opacity="0.72"/><rect x="52" y="110" width="14" height="14" fill="#115e59" fill-opacity="0.32"/>
                </g>
                <circle cx="88" cy="76" r="18" fill="#ffffff" fill-opacity="0.85" stroke="#ec4899" stroke-width="2.2"/>
                <path d="M88 58 A18 18 0 0 1 106 76 H88 Z" fill="#14b8a6" fill-opacity="0.55"/>
                <path d="M88 94 A18 18 0 0 1 70 76 H88 Z" fill="#f472b6" fill-opacity="0.65"/>
                <rect x="12" y="62" width="10" height="4" rx="2" fill="#ec4899" transform="rotate(-28 12 62)"/>
                <rect x="46" y="48" width="10" height="4" rx="2" fill="#f59e0b" transform="rotate(24 46 48)"/>
            `,
            rightCorner: `
                <circle cx="136" cy="72" r="24" fill="#ffffff" fill-opacity="0.9" stroke="#ec4899" stroke-width="2.5"/>
                <path d="M136 72 C136 62 150 62 150 72 C150 84 122 84 122 70 C122 54 156 54 156 72" fill="none" stroke="#14b8a6" stroke-width="3.2" stroke-linecap="round"/>
                <line x1="136" y1="96" x2="136" y2="136" stroke="#f9a8d4" stroke-width="4" stroke-linecap="round"/>
                <rect x="86" y="92" width="8" height="8" fill="#ec4899" fill-opacity="0.5"/>
                <rect x="98" y="84" width="6" height="6" fill="#14b8a6" fill-opacity="0.55"/>
                <rect x="108" y="102" width="7" height="7" fill="#f59e0b" fill-opacity="0.6"/>
            `
        },
        'princess-snow-white': {
            title: 'Enchanted Apple',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#1e3a8a" stroke="#fbbf24" stroke-width="1.8"/>
                <path d="M24 16 C18 14 13 18 13.5 25 C14 33 19.5 38 24 36.5 C28.5 38 34 33 34.5 25 C35 18 30 14 24 16 Z" fill="#dc2626" stroke="#fef3c7" stroke-width="1.2"/>
                <path d="M24 16 C25 11.5 28 9.5 31 10.5" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round"/>
                <path d="M24 14 C27 10 33 11 32 15.5 C28.5 16.5 25.5 16 24 14 Z" fill="#22c55e" stroke="#14532d" stroke-width="0.8"/>
                <ellipse cx="19" cy="22" rx="2" ry="4" transform="rotate(-18 19 22)" fill="#fca5a5" opacity="0.75"/>
            `,
            mini: `
                <path d="M12 7.5 C8.5 6.5 5.5 9 5.8 13.5 C6 18.5 9.5 21 12 20 C14.5 21 18 18.5 18.2 13.5 C18.5 9 15.5 6.5 12 7.5 Z" fill="#dc2626" stroke="currentColor" stroke-width="1.3"/>
                <path d="M12 7 C14 4 17.5 4.2 17.5 7 C15.5 8 13.5 8 12 7 Z" fill="#22c55e"/>
            `,
            medallion: `
                <ellipse cx="44" cy="44" rx="26" ry="34" fill="#172554" fill-opacity="0.28" stroke="#fbbf24" stroke-width="2.4"/>
                <ellipse cx="44" cy="44" rx="21" ry="29" fill="none" stroke="#fef3c7" stroke-width="1" stroke-dasharray="3 2.5"/>
                <path d="M44 29 C35 26 28 32 29 43 C30 55 37.5 62 44 60 C50.5 62 58 55 59 43 C60 32 53 26 44 29 Z" fill="#dc2626" stroke="#fde68a" stroke-width="1.4"/>
                <path d="M44 27 C48 20 56 21 55 28 C50 30 46 29 44 27 Z" fill="#22c55e" stroke="#14532d" stroke-width="1"/>
                <path d="M36 22 L38 14 L44 19 L50 14 L52 22 Z" fill="#fbbf24" stroke="#ffffff" stroke-width="0.9"/>
            `,
            leftCorner: `
                <path d="M4 128 C28 112 52 98 86 78" fill="none" stroke="#78350f" stroke-opacity="0.45" stroke-width="3.2" stroke-linecap="round"/>
                <path d="M36 108 C30 94 42 88 49 98 C44 104 40 106 36 108 Z" fill="#22c55e" fill-opacity="0.55" stroke="#166534" stroke-opacity="0.55" stroke-width="1.1"/>
                <path d="M56 96 C46 93 40 100 41 109 C42 118 49 124 56 122 C63 124 70 118 71 109 C72 100 66 93 56 96 Z" fill="#dc2626" fill-opacity="0.78" stroke="#991b1b" stroke-opacity="0.6" stroke-width="1.4"/>
                <path d="M98 72 L106 60 L114 72 L106 84 Z" fill="#38bdf8" fill-opacity="0.55" stroke="#1d4ed8" stroke-opacity="0.6" stroke-width="1.2"/>
                <path d="M118 88 L124 80 L130 88 L124 96 Z" fill="#fbbf24" fill-opacity="0.65" stroke="#b45309" stroke-opacity="0.6" stroke-width="1.1"/>
            `,
            rightCorner: `
                <ellipse cx="132" cy="82" rx="28" ry="38" fill="#1e3a8a" fill-opacity="0.16" stroke="#f59e0b" stroke-opacity="0.75" stroke-width="3"/>
                <ellipse cx="132" cy="82" rx="22" ry="31" fill="#eff6ff" fill-opacity="0.55" stroke="#fbbf24" stroke-opacity="0.7" stroke-width="1.4"/>
                <path d="M114 48 L126 52 L132 45 L138 52 L150 48 L142 58 L132 54 L122 58 Z" fill="#dc2626" fill-opacity="0.82"/>
                <circle cx="132" cy="53" r="3.5" fill="#fbbf24"/>
            `
        },
        'princess-belle': {
            title: 'Enchanted Rose',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#111a30" stroke="#eab308" stroke-width="1.8"/>
                <path d="M14 35 V21 C14 14 18.5 10 24 10 C29.5 10 34 14 34 21 V35 Z" fill="#38bdf8" fill-opacity="0.14" stroke="#bae6fd" stroke-width="1.3"/>
                <rect x="12" y="35" width="24" height="3.5" rx="1.5" fill="#eab308"/>
                <line x1="24" y1="24" x2="24" y2="34.5" stroke="#34d399" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="24" cy="20.5" r="4.5" fill="#e11d48" stroke="#fda4af" stroke-width="0.9"/>
                <path d="M21 20 C23 17.5 26 18 26.5 21" fill="none" stroke="#ffe4e6" stroke-width="1" stroke-linecap="round"/>
                <circle cx="28" cy="30" r="1.4" fill="#e11d48"/>
            `,
            mini: `
                <path d="M7 20 V11 C7 7 9.2 4.5 12 4.5 C14.8 4.5 17 7 17 11 V20 Z" fill="none" stroke="#fde047" stroke-width="1.4"/>
                <circle cx="12" cy="11.5" r="3.2" fill="#e11d48"/>
                <line x1="12" y1="14.5" x2="12" y2="19.5" stroke="#34d399" stroke-width="1.4"/>
            `,
            medallion: `
                <path d="M24 68 V34 C24 18 33 10 44 10 C55 10 64 18 64 34 V68 Z" fill="#38bdf8" fill-opacity="0.12" stroke="#fef08a" stroke-width="1.8"/>
                <rect x="18" y="68" width="52" height="6" rx="3" fill="#eab308" stroke="#fef08a" stroke-width="1"/>
                <line x1="44" y1="42" x2="44" y2="67" stroke="#34d399" stroke-width="2.2" stroke-linecap="round"/>
                <path d="M44 56 C38 54 36 49 41 48 C43 49 44 52 44 56 Z" fill="#34d399"/>
                <circle cx="44" cy="34" r="9.5" fill="#e11d48" stroke="#fda4af" stroke-width="1.2"/>
                <path d="M39 33 C42 28 48 29 49 35 C47 38 42 38 41 34" fill="none" stroke="#ffe4e6" stroke-width="1.3" stroke-linecap="round"/>
                <path d="M51 55 Q55 58 52 62 Q48 60 51 55 Z" fill="#fb7185"/>
                <circle cx="33" cy="24" r="1.8" fill="#fef08a"/>
                <circle cx="55" cy="26" r="1.5" fill="#fde047"/>
            `,
            leftCorner: `
                <path d="M12 132 L12 72 Q12 60 24 60 L66 60" fill="none" stroke="#eab308" stroke-opacity="0.62" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M22 126 L22 72 L60 72" fill="none" stroke="#fde047" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="4 3"/>
                <path d="M28 112 L58 102 L88 112 L88 130 L58 122 L28 130 Z" fill="#1e293b" fill-opacity="0.72" stroke="#eab308" stroke-opacity="0.7" stroke-width="1.4"/>
                <line x1="58" y1="102" x2="58" y2="122" stroke="#eab308" stroke-opacity="0.65" stroke-width="1.2"/>
                <circle cx="24" cy="60" r="4" fill="#e11d48" stroke="#fef08a" stroke-width="1"/>
            `,
            rightCorner: `
                <path d="M108 124 V74 C108 54 120 42 134 42 C148 42 160 54 160 74 V124 Z" fill="#38bdf8" fill-opacity="0.10" stroke="#fde047" stroke-opacity="0.7" stroke-width="2"/>
                <rect x="100" y="124" width="68" height="7" rx="3.5" fill="#eab308" fill-opacity="0.85"/>
                <line x1="134" y1="84" x2="134" y2="123" stroke="#34d399" stroke-width="2.2"/>
                <circle cx="134" cy="74" r="11" fill="#e11d48"/>
                <path d="M128 72 C132 67 139 68 140 75" fill="none" stroke="#fecdd3" stroke-width="1.4" stroke-linecap="round"/>
                <circle cx="144" cy="108" r="2.2" fill="#fb7185"/>
                <circle cx="122" cy="98" r="1.8" fill="#fef08a"/>
            `
        },
        'princess-jasmine': {
            title: 'Magic Lamp',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#072a30" stroke="#fcd34d" stroke-width="1.8"/>
                <path d="M13 29 C16 24 22 23 28 24 C32 25 36 22 37 20 C35 26 30 32 22 32 C17 32 14 31 13 29 Z" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.2" stroke-linejoin="round"/>
                <path d="M18 32 H26 L24 35 H20 Z" fill="#fcd34d"/>
                <path d="M13 26 C10 23 11 19 14 20" fill="none" stroke="#fcd34d" stroke-width="1.5" stroke-linecap="round"/>
                <path d="M37 19 C38 14 33 13 31 9 C36 9 39 14 37 19 Z" fill="#2dd4bf" fill-opacity="0.8"/>
                <circle cx="28" cy="12" r="2" fill="#fef3c7"/>
            `,
            mini: `
                <path d="M4 16 C7 11 13 11 17 12 C19.5 12.5 21 10 21.5 9 C20 14 16 18 10 18 C6.5 18 5 17 4 16 Z" fill="#fcd34d" stroke="currentColor" stroke-width="1.1"/>
                <circle cx="19" cy="6" r="1.8" fill="#2dd4bf"/>
            `,
            medallion: `
                <path d="M22 68 Q22 34 44 16 Q66 34 66 68 Z" fill="#0a3840" fill-opacity="0.45" stroke="#fcd34d" stroke-width="1.8"/>
                <ellipse cx="44" cy="44" rx="14" ry="20" fill="#14b8a6" fill-opacity="0.32" stroke="#5eead4" stroke-width="1.4"/>
                <ellipse cx="44" cy="42" rx="8" ry="12" fill="#0f766e" stroke="#fcd34d" stroke-width="1.2"/>
                <circle cx="44" cy="41" r="4" fill="#fcd34d"/>
                <path d="M26 24 A6 6 0 1 1 20 32 A4.5 4.5 0 1 0 26 24 Z" fill="#fef3c7"/>
            `,
            leftCorner: `
                <path d="M8 134 V98 Q8 76 30 62 Q52 76 52 98 V134 Z" fill="#0a3840" fill-opacity="0.7" stroke="#fcd34d" stroke-opacity="0.58" stroke-width="1.8"/>
                <path d="M58 134 V108 Q58 92 74 82 Q90 92 90 108 V134 Z" fill="#0d444d" fill-opacity="0.55" stroke="#2dd4bf" stroke-opacity="0.55" stroke-width="1.5"/>
                <line x1="30" y1="62" x2="30" y2="50" stroke="#fcd34d" stroke-width="1.8"/>
                <circle cx="30" cy="48" r="2.5" fill="#fcd34d"/>
                <circle cx="88" cy="60" r="2.2" fill="#fef3c7"/>
            `,
            rightCorner: `
                <path d="M102 114 C112 102 126 100 142 103 C152 105 160 98 164 93 C158 109 144 122 124 122 C112 122 105 119 102 114 Z" fill="#f59e0b" fill-opacity="0.88" stroke="#fef3c7" stroke-width="1.5"/>
                <path d="M116 122 H136 L132 129 H120 Z" fill="#fcd34d"/>
                <path d="M162 90 C166 72 146 66 152 46 C140 58 144 76 154 84 Z" fill="#2dd4bf" fill-opacity="0.45"/>
                <path d="M126 52 A10 10 0 1 1 114 68 A7.8 7.8 0 1 0 126 52 Z" fill="#fcd34d"/>
            `
        },
        'princess-ariel': {
            title: 'Atlantica Shell',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#0e7490" stroke="#f9a8d4" stroke-width="1.8"/>
                <path d="M10 30 Q24 9 38 30 L31 35 H17 Z" fill="#fbcfe8" stroke="#ffffff" stroke-width="1.3" stroke-linejoin="round"/>
                <line x1="24" y1="18" x2="24" y2="35" stroke="#be185d" stroke-opacity="0.45" stroke-width="1.2"/>
                <line x1="17" y1="22" x2="21" y2="35" stroke="#be185d" stroke-opacity="0.4" stroke-width="1.1"/>
                <line x1="31" y1="22" x2="27" y2="35" stroke="#be185d" stroke-opacity="0.4" stroke-width="1.1"/>
                <circle cx="24" cy="31" r="4" fill="#ffffff" stroke="#67e8f9" stroke-width="1"/>
            `,
            mini: `
                <path d="M4 16 Q12 4 20 16 L16 19 H8 Z" fill="#f9a8d4" stroke="currentColor" stroke-width="1.3"/>
                <circle cx="12" cy="15.5" r="2.6" fill="#ffffff"/>
            `,
            medallion: `
                <circle cx="44" cy="44" r="30" fill="#0891b2" fill-opacity="0.22" stroke="#67e8f9" stroke-width="1.6"/>
                <path d="M44 16 V68 M34 26 V40 Q34 48 44 48 Q54 48 54 40 V26" fill="none" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>
                <polygon points="44,11 47.5,19 40.5,19" fill="#fde047"/>
                <polygon points="34,20 37,27 31,27" fill="#fde047"/>
                <polygon points="54,20 57,27 51,27" fill="#fde047"/>
                <circle cx="22" cy="30" r="3.5" fill="#ffffff" fill-opacity="0.65" stroke="#bae6fd" stroke-width="1"/>
                <circle cx="65" cy="54" r="4" fill="#f9a8d4" fill-opacity="0.7" stroke="#ffffff" stroke-width="1"/>
            `,
            leftCorner: `
                <path d="M18 136 C12 108 26 92 22 72 M22 98 C34 90 42 78 38 64" fill="none" stroke="#f43f5e" stroke-opacity="0.45" stroke-width="5" stroke-linecap="round"/>
                <path d="M48 136 C56 112 46 96 58 76 M52 104 C66 96 74 88 76 74" fill="none" stroke="#7c3aed" stroke-opacity="0.38" stroke-width="4.5" stroke-linecap="round"/>
                <circle cx="88" cy="96" r="6" fill="#ffffff" fill-opacity="0.65" stroke="#0891b2" stroke-opacity="0.5" stroke-width="1.2"/>
                <circle cx="76" cy="72" r="4" fill="#ffffff" fill-opacity="0.65" stroke="#0891b2" stroke-opacity="0.5" stroke-width="1.1"/>
                <circle cx="96" cy="58" r="2.8" fill="#67e8f9" fill-opacity="0.8"/>
            `,
            rightCorner: `
                <path d="M98 118 Q132 58 166 118 L150 130 H114 Z" fill="#fbcfe8" fill-opacity="0.65" stroke="#0891b2" stroke-opacity="0.55" stroke-width="1.8"/>
                <line x1="132" y1="84" x2="132" y2="128" stroke="#be185d" stroke-opacity="0.3" stroke-width="1.4"/>
                <line x1="115" y1="96" x2="124" y2="128" stroke="#be185d" stroke-opacity="0.28" stroke-width="1.3"/>
                <line x1="149" y1="96" x2="140" y2="128" stroke="#be185d" stroke-opacity="0.28" stroke-width="1.3"/>
                <circle cx="132" cy="118" r="9" fill="#ffffff" stroke="#67e8f9" stroke-width="1.5"/>
                <circle cx="90" cy="86" r="5" fill="#ffffff" fill-opacity="0.68" stroke="#22d3ee" stroke-width="1.2"/>
            `
        },
        'princess-cinderella': {
            title: 'Glass Slipper',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.8"/>
                <path d="M13 31 H17 V24 C20 26 24 30 33 30 C35.5 30 36 33 33.5 33.5 H19 L17 28 V33 H13 Z" fill="#e0f2fe" stroke="#ffffff" stroke-width="1.2" stroke-linejoin="round"/>
                <polygon points="31,11 32.5,15 36.5,16.5 32.5,18 31,22 29.5,18 25.5,16.5 29.5,15" fill="#ffffff"/>
                <polygon points="16,13 17,15.5 19.5,16.5 17,17.5 16,20 15,17.5 12.5,16.5 15,15.5" fill="#bae6fd"/>
            `,
            mini: `
                <path d="M5 17 H8 V12 C10.5 13.5 13.5 16 19.5 16 C21 16 21 18.2 19 18.5 H10 L8 15 V18.5 H5 Z" fill="#bae6fd" stroke="currentColor" stroke-width="1.1"/>
                <polygon points="16,5 17,7.5 19.5,8.5 17,9.5 16,12 15,9.5 12.5,8.5 15,7.5" fill="#ffffff"/>
            `,
            medallion: `
                <circle cx="44" cy="44" r="29" fill="#1d4ed8" fill-opacity="0.22" stroke="#dbeafe" stroke-width="2"/>
                <circle cx="44" cy="44" r="23" fill="none" stroke="#93c5fd" stroke-width="1.2" stroke-dasharray="2.5 3"/>
                <line x1="44" y1="44" x2="44" y2="26" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
                <line x1="44" y1="44" x2="35" y2="33" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="44" cy="44" r="3" fill="#ffffff"/>
                <polygon points="62,18 64,23 69,25 64,27 62,32 60,27 55,25 60,23" fill="#ffffff"/>
            `,
            leftCorner: `
                <circle cx="48" cy="96" r="28" fill="#dbeafe" fill-opacity="0.45" stroke="#2563eb" stroke-opacity="0.52" stroke-width="2.2"/>
                <circle cx="48" cy="96" r="18" fill="none" stroke="#60a5fa" stroke-opacity="0.5" stroke-width="1.4"/>
                <line x1="48" y1="68" x2="48" y2="124" stroke="#2563eb" stroke-opacity="0.38" stroke-width="1.4"/>
                <line x1="20" y1="96" x2="76" y2="96" stroke="#2563eb" stroke-opacity="0.38" stroke-width="1.4"/>
                <line x1="28" y1="76" x2="68" y2="116" stroke="#2563eb" stroke-opacity="0.32" stroke-width="1.2"/>
                <line x1="68" y1="76" x2="28" y2="116" stroke="#2563eb" stroke-opacity="0.32" stroke-width="1.2"/>
                <polygon points="96,62 98.5,69 105.5,71.5 98.5,74 96,81 93.5,74 86.5,71.5 93.5,69" fill="#ffffff" stroke="#3b82f6" stroke-width="1"/>
            `,
            rightCorner: `
                <circle cx="128" cy="84" r="30" fill="#ffffff" fill-opacity="0.78" stroke="#2563eb" stroke-opacity="0.65" stroke-width="2.4"/>
                <circle cx="128" cy="84" r="24" fill="none" stroke="#93c5fd" stroke-width="1.2" stroke-dasharray="3 3"/>
                <line x1="128" y1="84" x2="128" y2="64" stroke="#1e3a8a" stroke-width="2.4" stroke-linecap="round"/>
                <line x1="128" y1="84" x2="119" y2="71" stroke="#2563eb" stroke-width="2" stroke-linecap="round"/>
                <circle cx="128" cy="84" r="2.8" fill="#1e3a8a"/>
                <path d="M84 114 H90 V101 C96 105 103 111 118 111 C122 111 122 117 117 118 H94 L90 109 V118 H84 Z" fill="#bae6fd" stroke="#1d4ed8" stroke-width="1.4"/>
            `
        },
        'princess-mulan': {
            title: 'Magnolia Blossom',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#065f46" stroke="#fbbf24" stroke-width="1.8"/>
                <g fill="#fbcfe8" stroke="#be185d" stroke-width="0.8">
                    <ellipse cx="24" cy="14" rx="4.5" ry="6.5"/>
                    <ellipse cx="24" cy="34" rx="4.5" ry="6.5"/>
                    <ellipse cx="14" cy="24" rx="6.5" ry="4.5"/>
                    <ellipse cx="34" cy="24" rx="6.5" ry="4.5"/>
                </g>
                <circle cx="24" cy="24" r="4.5" fill="#fbbf24" stroke="#b91c1c" stroke-width="1"/>
            `,
            mini: `
                <circle cx="12" cy="7.5" r="3" fill="#fbcfe8" stroke="currentColor" stroke-width="0.9"/>
                <circle cx="16.5" cy="12" r="3" fill="#fbcfe8" stroke="currentColor" stroke-width="0.9"/>
                <circle cx="12" cy="16.5" r="3" fill="#fbcfe8" stroke="currentColor" stroke-width="0.9"/>
                <circle cx="7.5" cy="12" r="3" fill="#fbcfe8" stroke="currentColor" stroke-width="0.9"/>
                <circle cx="12" cy="12" r="2.2" fill="#f59e0b"/>
            `,
            medallion: `
                <circle cx="44" cy="44" r="30" fill="#065f46" fill-opacity="0.22" stroke="#fde68a" stroke-width="2"/>
                <circle cx="44" cy="44" r="23" fill="none" stroke="#d97706" stroke-width="1.2" stroke-dasharray="4 2.5"/>
                <rect x="29" y="42" width="30" height="12" rx="4" fill="#10b981" fill-opacity="0.85" stroke="#fef3c7" stroke-width="1.2"/>
                <path d="M33 54 V66 M39 54 V66 M44 54 V67 M49 54 V66 M55 54 V66" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round"/>
                <circle cx="44" cy="30" r="8.5" fill="#fbcfe8" stroke="#be185d" stroke-width="1.1"/>
                <circle cx="44" cy="30" r="3" fill="#fbbf24"/>
            `,
            leftCorner: `
                <path d="M4 128 C28 114 58 92 98 68" fill="none" stroke="#5c2d16" stroke-opacity="0.52" stroke-width="3.6" stroke-linecap="round"/>
                <circle cx="48" cy="96" r="10" fill="#fbcfe8" fill-opacity="0.88" stroke="#be185d" stroke-opacity="0.55" stroke-width="1.2"/>
                <circle cx="48" cy="96" r="3.5" fill="#f59e0b"/>
                <circle cx="88" cy="70" r="12" fill="#fce7f3" fill-opacity="0.92" stroke="#be185d" stroke-opacity="0.55" stroke-width="1.2"/>
                <circle cx="88" cy="70" r="4" fill="#fbbf24"/>
                <path d="M16 74 H36 V84 H16 Z" fill="#10b981" fill-opacity="0.65" stroke="#065f46" stroke-width="1.2"/>
            `,
            rightCorner: `
                <ellipse cx="132" cy="78" rx="18" ry="22" fill="#dc2626" fill-opacity="0.78" stroke="#fbbf24" stroke-width="1.8"/>
                <line x1="116" y1="78" x2="148" y2="78" stroke="#fde68a" stroke-opacity="0.55" stroke-width="1"/>
                <rect x="122" y="54" width="20" height="4" rx="1.5" fill="#fbbf24"/>
                <rect x="122" y="98" width="20" height="4" rx="1.5" fill="#fbbf24"/>
                <line x1="132" y1="102" x2="132" y2="124" stroke="#b91c1c" stroke-width="2.4" stroke-linecap="round"/>
                <circle cx="96" cy="96" r="8" fill="#fbcfe8" fill-opacity="0.85" stroke="#be185d" stroke-opacity="0.5" stroke-width="1"/>
                <circle cx="96" cy="96" r="2.8" fill="#fbbf24"/>
            `
        },
        'princess-moana': {
            title: 'Heart of Te Fiti',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#115e59" stroke="#fed7aa" stroke-width="1.8"/>
                <circle cx="24" cy="24" r="13.5" fill="#10b981" stroke="#a7f3d0" stroke-width="1.5"/>
                <path d="M24 24 C24 20 29 20 29 24 C29 29.5 18 29.5 18 23.5 C18 16 32 16 32 24" fill="none" stroke="#ecfdf5" stroke-width="2.1" stroke-linecap="round"/>
                <circle cx="35" cy="13" r="4.2" fill="#ea580c" stroke="#fed7aa" stroke-width="1"/>
                <circle cx="35" cy="13" r="1.4" fill="#fde047"/>
            `,
            mini: `
                <circle cx="12" cy="12" r="8.5" fill="#10b981" stroke="currentColor" stroke-width="1.3"/>
                <path d="M12 12 C12 9.5 15 9.5 15 12 C15 15.5 8.5 15.5 8.5 11.5 C8.5 7 17 7 17 12" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
            `,
            medallion: `
                <circle cx="44" cy="44" r="30" fill="#115e59" fill-opacity="0.22" stroke="#99f6e4" stroke-width="1.8"/>
                <circle cx="44" cy="44" r="20" fill="#10b981" fill-opacity="0.88" stroke="#a7f3d0" stroke-width="2"/>
                <path d="M44 44 C44 38 51 38 51 44 C51 52 35 52 35 43 C35 32 55 32 55 44" fill="none" stroke="#ecfdf5" stroke-width="2.5" stroke-linecap="round"/>
                <circle cx="24" cy="24" r="6" fill="#ea580c" stroke="#fed7aa" stroke-width="1.2"/>
                <circle cx="24" cy="24" r="2" fill="#fde047"/>
            `,
            leftCorner: `
                <path d="M0 124 L14 106 L28 124 L42 106 L56 124 L70 106 L84 124" fill="none" stroke="#0d9488" stroke-opacity="0.48" stroke-width="2.6" stroke-linejoin="round"/>
                <circle cx="44" cy="78" r="14" fill="#ea580c" fill-opacity="0.72" stroke="#9a3412" stroke-opacity="0.45" stroke-width="1.4"/>
                <circle cx="44" cy="78" r="4.5" fill="#fde047"/>
                <path d="M58 84 C74 72 90 76 96 92 C78 96 66 92 58 84 Z" fill="#10b981" fill-opacity="0.52" stroke="#065f46" stroke-opacity="0.45" stroke-width="1.2"/>
            `,
            rightCorner: `
                <path d="M74 126 Q106 88 144 96 Q126 108 116 124 Q142 114 174 126 Z" fill="#14b8a6" fill-opacity="0.34" stroke="#0f766e" stroke-opacity="0.55" stroke-width="1.6"/>
                <path d="M132 50 L150 96 L124 96 Z" fill="#fed7aa" fill-opacity="0.78" stroke="#c2410c" stroke-opacity="0.55" stroke-width="1.4"/>
                <path d="M137 68 C137 64 142 64 142 68 C142 73 132 73 132 67" fill="none" stroke="#ea580c" stroke-width="1.6" stroke-linecap="round"/>
                <circle cx="104" cy="70" r="11" fill="#10b981" fill-opacity="0.85" stroke="#a7f3d0" stroke-width="1.4"/>
                <path d="M104 70 C104 67 108 67 108 70 C108 74 100 74 100 69.5" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>
            `
        },
        'princess-tiana': {
            title: 'Bayou Waterlily',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#09241b" stroke="#34d399" stroke-width="1.8"/>
                <ellipse cx="24" cy="31" rx="14" ry="5" fill="#10b981" stroke="#6ee7b7" stroke-width="1.1"/>
                <path d="M14 29 L17 17 L21.5 23 L24 13 L26.5 23 L31 17 L34 29 Z" fill="#fde047" stroke="#fef9c3" stroke-width="1"/>
                <circle cx="24" cy="22" r="2.2" fill="#34d399"/>
                <circle cx="12" cy="14" r="1.5" fill="#fef08a"/>
                <circle cx="35" cy="12" r="1.8" fill="#fef08a"/>
            `,
            mini: `
                <path d="M4 17 L7 8 L10.5 13 L12 5.5 L13.5 13 L17 8 L20 17 Z" fill="#fde047" stroke="#10b981" stroke-width="1.1"/>
                <circle cx="12" cy="12.5" r="1.8" fill="#34d399"/>
            `,
            medallion: `
                <path d="M18 70 V26 L28 16 H60 L70 26 V70 Z" fill="#064e3b" fill-opacity="0.35" stroke="#fde047" stroke-width="1.8"/>
                <ellipse cx="44" cy="56" rx="22" ry="7" fill="#10b981" fill-opacity="0.72" stroke="#a7f3d0" stroke-width="1.2"/>
                <path d="M27 52 C27 38 35 32 44 22 C53 32 61 38 61 52 Z" fill="#fef9c3" stroke="#eab308" stroke-width="1.4"/>
                <path d="M35 52 C37 40 41 34 44 26 C47 34 51 40 53 52 Z" fill="#fde047"/>
                <circle cx="24" cy="26" r="2.5" fill="#fef08a"/>
                <circle cx="64" cy="28" r="2" fill="#34d399"/>
            `,
            leftCorner: `
                <path d="M12 132 V72 L24 60 H72 M22 132 V78 L30 70 H64" fill="none" stroke="#fde047" stroke-opacity="0.52" stroke-width="2"/>
                <circle cx="48" cy="98" r="12" fill="none" stroke="#34d399" stroke-opacity="0.45" stroke-width="1.8"/>
                <circle cx="38" cy="82" r="2.8" fill="#fef08a"/>
                <circle cx="72" cy="76" r="2.2" fill="#fef08a"/>
                <circle cx="88" cy="98" r="2" fill="#34d399"/>
            `,
            rightCorner: `
                <ellipse cx="130" cy="112" rx="34" ry="11" fill="#10b981" fill-opacity="0.58" stroke="#6ee7b7" stroke-width="1.4"/>
                <path d="M106 108 C108 88 120 80 130 68 C140 80 152 88 154 108 Z" fill="#fef9c3" stroke="#fde047" stroke-width="1.5"/>
                <path d="M118 108 C120 92 126 84 130 74 C134 84 140 92 142 108 Z" fill="#fde047"/>
                <circle cx="102" cy="64" r="3" fill="#fef08a"/>
                <circle cx="152" cy="58" r="2.4" fill="#fef08a"/>
                <circle cx="90" cy="86" r="2" fill="#a7f3d0"/>
            `
        },
        'princess-aurora': {
            title: 'Briar Rose Crown',
            crest: `
                <circle cx="24" cy="24" r="21" fill="#831843" stroke="#fbbf24" stroke-width="1.8"/>
                <path d="M11 32 L14 17 L19.5 23 L24 13 L28.5 23 L34 17 L37 32 Z" fill="#fde68a" stroke="#f59e0b" stroke-width="1.3" stroke-linejoin="round"/>
                <circle cx="17" cy="27" r="2.1" fill="#db2777"/>
                <circle cx="24" cy="25.5" r="2.5" fill="#4f46e5"/>
                <circle cx="31" cy="27" r="2.1" fill="#db2777"/>
                <polygon points="36,10 37,13 40,14 37,15 36,18 35,15 32,14 35,13" fill="#fbcfe8"/>
            `,
            mini: `
                <path d="M4 17 L6.5 8 L10 12.5 L12 6 L14 12.5 L17.5 8 L20 17 Z" fill="#fde68a" stroke="#f59e0b" stroke-width="1.1"/>
                <circle cx="9" cy="14" r="1.4" fill="#db2777"/>
                <circle cx="15" cy="14" r="1.4" fill="#4f46e5"/>
            `,
            medallion: `
                <path d="M22 68 V34 Q22 14 44 10 Q66 14 66 34 V68 Z" fill="#831843" fill-opacity="0.22" stroke="#fbcfe8" stroke-width="1.8"/>
                <path d="M24 52 L28 30 L37 38 L44 24 L51 38 L60 30 L64 52 Z" fill="#fde68a" stroke="#f59e0b" stroke-width="1.6" stroke-linejoin="round"/>
                <circle cx="34" cy="45" r="3.2" fill="#db2777"/>
                <circle cx="44" cy="43" r="3.6" fill="#4f46e5"/>
                <circle cx="54" cy="45" r="3.2" fill="#db2777"/>
                <polygon points="20,26 21.8,30.5 26.2,32 21.8,33.5 20,38 18.2,33.5 13.8,32 18.2,30.5" fill="#fbcfe8"/>
                <polygon points="66,26 67.8,30.5 72.2,32 67.8,33.5 66,38 64.2,33.5 59.8,32 64.2,30.5" fill="#818cf8"/>
            `,
            leftCorner: `
                <path d="M8 128 C28 110 42 84 82 68" fill="none" stroke="#15803d" stroke-opacity="0.45" stroke-width="2.6" stroke-linecap="round"/>
                <circle cx="42" cy="96" r="9.5" fill="#f472b6" fill-opacity="0.82" stroke="#9d174d" stroke-opacity="0.5" stroke-width="1.2"/>
                <circle cx="42" cy="96" r="3.5" fill="#fce7f3"/>
                <circle cx="76" cy="70" r="8" fill="#db2777" fill-opacity="0.72" stroke="#831843" stroke-opacity="0.45" stroke-width="1.2"/>
                <polygon points="94,54 96,60 102,62 96,64 94,70 92,64 86,62 92,60" fill="#f472b6"/>
            `,
            rightCorner: `
                <path d="M84 114 Q112 72 152 62" fill="none" stroke="#4f46e5" stroke-opacity="0.42" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 4"/>
                <path d="M96 126 Q128 96 164 88" fill="none" stroke="#db2777" stroke-opacity="0.42" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 4"/>
                <path d="M114 96 L119 72 L127 81 L134 64 L141 81 L149 72 L154 96 Z" fill="#fde68a" stroke="#d97706" stroke-width="1.4"/>
                <circle cx="124" cy="88" r="2.6" fill="#db2777"/>
                <circle cx="134" cy="86" r="3" fill="#4f46e5"/>
                <circle cx="144" cy="88" r="2.6" fill="#db2777"/>
            `
        }
    };

    function buildPrincessCrestSvg(id, sizeClass = 'w-7 h-7') {
        const art = PRINCESS_ART_DEFS[id] || PRINCESS_ART_DEFS['princess-elsa'];
        return `<svg viewBox="0 0 48 48" class="${sizeClass} shrink-0 overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${art.crest}</svg>`;
    }

    function buildPrincessMiniOrnamentSvg(id) {
        const art = PRINCESS_ART_DEFS[id] || PRINCESS_ART_DEFS['princess-elsa'];
        return `<svg viewBox="0 0 24 24" class="w-full h-full overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${art.mini}</svg>`;
    }

    function buildPrincessMedallionSvg(id) {
        const art = PRINCESS_ART_DEFS[id] || PRINCESS_ART_DEFS['princess-elsa'];
        return `<svg viewBox="0 0 88 88" class="w-full h-full overflow-visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${art.medallion}</svg>`;
    }

    function ensurePrincessOrnament(parent, selectorClass, innerHtml, princessId, makeRelative = true) {
        if (!parent) return null;
        if (makeRelative && typeof window.getComputedStyle === 'function' && window.getComputedStyle(parent).position === 'static') {
            parent.classList.add('relative');
        }
        let el = parent.querySelector(`:scope > .${selectorClass}`);
        if (!el) {
            el = document.createElement('div');
            el.className = `ewip-princess-overlay-el ${selectorClass}`;
            el.setAttribute('aria-hidden', 'true');
            parent.appendChild(el);
        }
        if (el.dataset.princessId !== princessId) {
            el.innerHTML = innerHtml;
            el.dataset.princessId = princessId;
        }
        el.classList.remove('hidden');
        return el;
    }

    function syncDisneyPrincessOverlays(theme) {
        const showPrincess = !!(theme && theme.showPrincessOverlays);

        if (!showPrincess) {
            document.querySelectorAll('.ewip-princess-overlay-el').forEach(el => {
                el.classList.add('hidden');
            });
            return;
        }

        const pid = theme.id;
        const art = PRINCESS_ART_DEFS[pid] || PRINCESS_ART_DEFS['princess-elsa'];

        // 1. Navbar brand crest icon (swaps seamlessly between all 12 Princesses)
        document.querySelectorAll('.ewip-brand-box').forEach(box => {
            let crest = box.querySelector('.ewip-princess-brand-crest');
            if (!crest) {
                crest = document.createElement('div');
                crest.className = 'ewip-princess-brand-crest ewip-princess-overlay-el flex items-center justify-center shrink-0';
                crest.setAttribute('aria-hidden', 'true');
                box.insertBefore(crest, box.firstChild);
            }
            if (crest.dataset.princessId !== pid) {
                crest.innerHTML = buildPrincessCrestSvg(pid, 'w-7 h-7');
                crest.dataset.princessId = pid;
            }
            crest.classList.remove('hidden');
        });

        // 2. Loading screen radiant princess crest
        const loadingLogoRow = document.querySelector('#loading-overlay .flex.items-center.gap-3.mb-2');
        if (loadingLogoRow) {
            let loadCrest = loadingLogoRow.querySelector('.ewip-princess-loading-crest');
            if (!loadCrest) {
                loadCrest = document.createElement('div');
                loadCrest.className = 'ewip-princess-loading-crest ewip-princess-overlay-el flex items-center justify-center shrink-0';
                loadCrest.setAttribute('aria-hidden', 'true');
                loadingLogoRow.insertBefore(loadCrest, loadingLogoRow.firstChild);
            }
            if (loadCrest.dataset.princessId !== pid) {
                loadCrest.innerHTML = buildPrincessCrestSvg(pid, 'w-14 h-14');
                loadCrest.dataset.princessId = pid;
            }
            loadCrest.classList.remove('hidden');
        }

        // 3. Global Threshold Control Mini Emblem Badge
        const barTitleWrap = document.querySelector('#global-threshold-bar > div:first-child');
        if (barTitleWrap) {
            let barCrest = barTitleWrap.querySelector('.ewip-princess-bar-crest');
            if (!barCrest) {
                barCrest = document.createElement('span');
                barCrest.className = 'ewip-princess-overlay-el ewip-princess-bar-crest inline-flex items-center justify-center w-5 h-5 shrink-0';
                barCrest.setAttribute('aria-hidden', 'true');
                barTitleWrap.insertBefore(barCrest, barTitleWrap.firstChild);
            }
            if (barCrest.dataset.princessId !== pid) {
                barCrest.innerHTML = buildPrincessMiniOrnamentSvg(pid);
                barCrest.dataset.princessId = pid;
            }
            barCrest.classList.remove('hidden');
        }

        // 4. Hero KPI Card Large Signature Medallion Crest
        ensurePrincessOrnament(
            document.getElementById('kpi-card-master-total'),
            'ewip-princess-hero-medallion',
            buildPrincessMedallionSvg(pid),
            pid
        );

        // 5. Overview Secondary KPI Cards subtle bottom-right miniature emblem
        ['kpi-card-master-onsched', 'kpi-card-master-cnd2', 'kpi-card-master-cnd3', 'kpi-card-master-closed'].forEach(cardId => {
            ensurePrincessOrnament(
                document.getElementById(cardId),
                'ewip-princess-tile-gem',
                buildPrincessMiniOrnamentSvg(pid),
                pid
            );
        });

        // 6. Overview List Panels (bottom-right non-blocking corner crest) & Chart Cards (bottom-center jewel)
        ['overview-overdue-list', 'overview-closed-list', 'overview-sh-list'].forEach(listId => {
            const listEl = document.getElementById(listId);
            if (listEl && listEl.parentElement) {
                ensurePrincessOrnament(
                    listEl.parentElement,
                    'ewip-princess-list-gem',
                    buildPrincessMiniOrnamentSvg(pid),
                    pid
                );
            }
        });
        document.querySelectorAll('#overview-charts-container .bento-box').forEach(card => {
            ensurePrincessOrnament(
                card,
                'ewip-princess-chart-gem',
                buildPrincessMiniOrnamentSvg(pid),
                pid
            );
        });

        // 7. Ambient Corner Character Illustrations (Left & Right Viewport Edges)
        let ambient = document.getElementById('ewip-princess-ambient-overlay');
        if (!ambient) {
            ambient = document.createElement('div');
            ambient.id = 'ewip-princess-ambient-overlay';
            ambient.className = 'ewip-princess-overlay-el ewip-princess-ambient-wrap';
            ambient.setAttribute('aria-hidden', 'true');
            document.body.appendChild(ambient);
        }
        if (ambient.dataset.princessId !== pid) {
            ambient.innerHTML = `
                <svg class="ewip-princess-ambient-corner is-bottom-left" viewBox="0 0 180 140" fill="none" xmlns="http://www.w3.org/2000/svg">${art.leftCorner}</svg>
                <svg class="ewip-princess-ambient-corner is-bottom-right" viewBox="0 0 180 140" fill="none" xmlns="http://www.w3.org/2000/svg">${art.rightCorner}</svg>
            `;
            ambient.dataset.princessId = pid;
        }
        ambient.classList.remove('hidden');
    }

    window.syncDisneyPrincessOverlays = function() {
        const theme = getThemeConfig(getActiveThemeId());
        syncDisneyPrincessOverlays(theme);
    };

    const MACOS_TAB_META = {
        overview: { title: 'Overview', subtitle: 'Monitoring Dashboard' },
        report:   { title: 'Resume Analisis', subtitle: 'PP CCT Matrix' },
        control:  { title: 'Database Bersih', subtitle: 'Master Validation' },
        sh:       { title: 'SH Material', subtitle: 'Shortage Inspector' },
        paylater: { title: 'Assy Paylater', subtitle: 'GSheet Sync Queue' },
        rocket:   { title: 'Assy Rocket', subtitle: 'Priority Dispatch' },
        master:   { title: 'Master Data', subtitle: 'MPP Repository' },
        input:    { title: 'WIP Input', subtitle: 'Daily Import' }
    };

    let macosClockTimer = null;
    let macosSpotlightBound = false;
    let macosSpotlightIndex = 0;
    let macosInitializedCcState = false;

    function getMacosIconSvg(kind) {
        const icons = {
            overview:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><rect x="3" y="3" width="7" height="9" rx="1.8"/><rect x="14" y="3" width="7" height="5" rx="1.8"/><rect x="14" y="12" width="7" height="9" rx="1.8"/><rect x="3" y="16" width="7" height="5" rx="1.8"/></svg>',
            fifo:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
            report:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><rect x="3" y="3" width="18" height="18" rx="2.5"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/><line x1="15" y1="9" x2="15" y2="21"/></svg>',
            control:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/></svg>',
            sh:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
            paylater:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
            rocket:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>',
            chat:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
            master:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><rect x="3" y="11" width="18" height="11" rx="2.5"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
            input:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M12 12v9"/><path d="m16 16-4-4-4 4"/></svg>',
            controls:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2.2" fill="currentColor"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/><circle cx="10" cy="18" r="2.2" fill="currentColor"/></svg>',
            spotlight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
            sidebar:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4"><rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="9" y1="4" x2="9" y2="20"/></svg>',
            themes:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
            action:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>'
        };
        return icons[kind] || icons.overview;
    }

    function updateMacosMenuClock() {
        const el = document.getElementById('ewip-macos-clock');
        if (!el) return;
        const now = new Date();
        const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
        const hh = String(now.getHours()).padStart(2, '0');
        const mm = String(now.getMinutes()).padStart(2, '0');
        el.textContent = `${days[now.getDay()]} ${now.getDate()} ${months[now.getMonth()]}  ${hh}:${mm}`;
    }

    function getMacosThresholdSummaryLabel() {
        const cEl = document.getElementById('cutoff-wpp-select');
        const dEl = document.getElementById('delay-wpp-select');
        const parseShort = (val) => {
            if (!val) return '';
            const parts = String(val).split('_');
            return parts.length === 2 ? `WPP ${parts[1]}` : String(val);
        };
        const cTxt = cEl ? parseShort(cEl.value) : '';
        const dTxt = dEl ? parseShort(dEl.value) : '';
        if (cTxt && dTxt) return `${cTxt} / ${dTxt}`;
        if (dTxt) return dTxt;
        return 'Threshold';
    }

    window.toggleMacosSidebar = function(forceState) {
        const isDesktop = window.innerWidth >= 1024;
        if (isDesktop) {
            const shouldCollapse = typeof forceState === 'boolean'
                ? !forceState
                : !document.body.classList.contains('ewip-macos-sidebar-collapsed');
            document.body.classList.toggle('ewip-macos-sidebar-collapsed', shouldCollapse);
        } else {
            const shouldOpen = typeof forceState === 'boolean'
                ? forceState
                : !document.body.classList.contains('ewip-macos-sidebar-mobile-open');
            document.body.classList.toggle('ewip-macos-sidebar-mobile-open', shouldOpen);
            const backdrop = document.getElementById('ewip-macos-sidebar-backdrop');
            if (backdrop) backdrop.classList.toggle('hidden', !shouldOpen);
        }
    };

    window.closeMacosMobileSidebar = function() {
        document.body.classList.remove('ewip-macos-sidebar-mobile-open');
        const backdrop = document.getElementById('ewip-macos-sidebar-backdrop');
        if (backdrop) backdrop.classList.add('hidden');
    };

    window.macosSidebarNav = function(tabId, subTab) {
        window.closeMacosMobileSidebar();
        if (typeof window.canAccessTab === 'function' && !window.canAccessTab(tabId)) {
            return;
        }
        if (tabId === 'master') {
            if (typeof requireAccess === 'function' && typeof switchTab === 'function') {
                requireAccess(['111111'], () => switchTab('master'));
            }
            return;
        }
        if (tabId === 'input') {
            if (typeof requireAccess === 'function' && typeof switchTab === 'function') {
                requireAccess(['110603', '111111'], () => switchTab('input'));
            }
            return;
        }
        if (typeof switchTab === 'function') switchTab(tabId);
        if (tabId === 'overview' && subTab && typeof setOverviewSubTab === 'function') {
            setOverviewSubTab(subTab);
        }
        syncMacosSpecialShellState();
    };

    function getMacosSpotlightCommands() {
        const canTab = (t) => (typeof window.canAccessTab === 'function' ? window.canAccessTab(t) : true);
        const canEdit = typeof window.canEditSettings === 'function' ? window.canEditSettings() : false;
        const isSpectator = typeof window.isSpectatorSession === 'function' ? window.isSpectatorSession() : false;
        const cmds = [];
        if (canTab('overview')) {
            cmds.push(
                { id: 'overview',  group: 'Navigasi Modul', icon: 'overview',  tone: 'is-blue',    label: 'Overview — Monitoring Dashboard',      keys: 'overview dashboard kpi home ringkasan', run: () => window.macosSidebarNav('overview', 'summary') },
                { id: 'fifo',      group: 'Navigasi Modul', icon: 'fifo',      tone: 'is-sky',     label: 'Trend FIFO Daily — Rekap Per-Tanggal', keys: 'trend fifo daily harian rekap grafik',  run: () => window.macosSidebarNav('overview', 'trend-daily') }
            );
        }
        if (canTab('report'))   cmds.push({ id: 'report',   group: 'Navigasi Modul', icon: 'report',   tone: 'is-indigo',   label: 'Resume Analisis — PP CCT Matrix',      keys: 'resume analisis report matrix cct pp',  run: () => window.macosSidebarNav('report') });
        if (canTab('control'))  cmds.push({ id: 'control',  group: 'Navigasi Modul', icon: 'control',  tone: 'is-teal',     label: 'Database Bersih — Master Validation',  keys: 'database bersih control tabel validasi', run: () => window.macosSidebarNav('control') });
        if (canTab('sh'))       cmds.push({ id: 'sh',       group: 'Navigasi Modul', icon: 'sh',       tone: 'is-orange',   label: 'SH Material — Shortage Inspector',     keys: 'sh material shortage eta mcl',          run: () => window.macosSidebarNav('sh') });
        if (canTab('paylater')) cmds.push({ id: 'paylater', group: 'Navigasi Modul', icon: 'paylater', tone: 'is-purple',   label: 'Assy Paylater — GSheet Sync Queue',    keys: 'paylater assy gsheet sync',             run: () => window.macosSidebarNav('paylater') });
        if (canTab('rocket'))   cmds.push({ id: 'rocket',   group: 'Navigasi Modul', icon: 'rocket',   tone: 'is-pink',     label: 'Assy Rocket — Priority Dispatch',      keys: 'rocket assy prioritas urgent',          run: () => window.macosSidebarNav('rocket') });
        if (canTab('input'))    cmds.push({ id: 'input',    group: 'Navigasi Modul', icon: 'input',    tone: 'is-sky',      label: 'WIP Input — Upload Report Harian',     keys: 'wip input upload harian excel',         run: () => window.macosSidebarNav('input') });
        if (canTab('master'))   cmds.push({ id: 'master',   group: 'Navigasi Modul', icon: 'master',   tone: 'is-graphite', label: 'Master Data — MPP Repository (Admin)', keys: 'master data mpp admin lock',            run: () => window.macosSidebarNav('master') });

        if (typeof window.canAccessAiWip === 'function' && window.canAccessAiWip()) {
            cmds.push({ id: 'chat', group: 'Aksi Cepat', icon: 'chat', tone: 'is-green', label: 'AI-WIP — Asisten Otomatis', keys: 'ai wip chat agent asisten otomatis export sh', run: () => { if (typeof openAiWipModal === 'function') openAiWipModal(); } });
        }
        if (canEdit) {
            cmds.push({ id: 'stwc', group: 'Aksi Cepat', icon: 'action', tone: 'is-indigo', label: 'Setting STWC Controller', keys: 'stwc tanggal setting controller', run: () => { if (typeof openStwcModal === 'function') openStwcModal(); } });
        }
        if (canTab('overview')) {
            cmds.push(
                { id: 'export', group: 'Aksi Cepat', icon: 'action', tone: 'is-blue', label: 'Export Dashboard Overview (PNG)', keys: 'export download gambar png dashboard', run: () => { if (typeof switchTab === 'function') switchTab('overview'); if (typeof downloadOverviewImage === 'function') downloadOverviewImage(); } },
                { id: 'copy',   group: 'Aksi Cepat', icon: 'action', tone: 'is-teal', label: 'Copy Report Text ke Clipboard',   keys: 'copy salin teks laporan report',        run: () => { if (typeof copyReportText === 'function') copyReportText(); } }
            );
        }
        cmds.push({ id: 'sidebar', group: 'Aksi Cepat', icon: 'sidebar', tone: 'is-graphite', label: 'Toggle Sidebar Navigasi', keys: 'sidebar menu kiri sembunyikan lebar', run: () => window.toggleMacosSidebar() });
        if (canEdit) {
            cmds.push({ id: 'cc', group: 'Aksi Cepat', icon: 'controls', tone: 'is-silver', label: 'Toggle Global Threshold Control Bar', keys: 'threshold cutoff delay control center', run: () => window.toggleMacosControlCenter() });
        }
        if (!isSpectator) {
            cmds.push({ id: 'themes', group: 'Aksi Cepat', icon: 'themes', tone: 'is-rainbow', label: 'Ganti Tema Tampilan', keys: 'tema theme appearance ganti warna', run: () => { if (typeof window.toggleThemePopover === 'function') window.toggleThemePopover(); } });
        } else {
            cmds.push({ id: 'login', group: 'Aksi Cepat', icon: 'master', tone: 'is-blue', label: 'Login Akses Akun (Masukkan PIN)', keys: 'login masuk pin gembok akses', run: () => { if (typeof window.openSpectatorLoginModal === 'function') window.openSpectatorLoginModal(); } });
        }
        return cmds;
    }

    function renderMacosSpotlightList(query) {
        const listEl = document.getElementById('ewip-macos-spotlight-list');
        if (!listEl) return;
        const q = String(query || '').trim().toLowerCase();
        const cmds = getMacosSpotlightCommands().filter(c => {
            if (!q) return true;
            return c.label.toLowerCase().includes(q) || c.keys.includes(q) || c.group.toLowerCase().includes(q);
        });
        if (macosSpotlightIndex >= cmds.length) macosSpotlightIndex = Math.max(0, cmds.length - 1);
        if (!cmds.length) {
            listEl.innerHTML = '<div class="ewip-macos-sp-empty">Tidak ditemukan perintah untuk pencarian ini.</div>';
            return;
        }
        let html = '';
        let lastGroup = '';
        cmds.forEach((c, idx) => {
            if (c.group !== lastGroup) {
                html += `<div class="ewip-macos-sp-group">${c.group}</div>`;
                lastGroup = c.group;
            }
            const activeCls = idx === macosSpotlightIndex ? 'is-selected' : '';
            html += `
                <button type="button" class="ewip-macos-sp-row ${activeCls}" data-sp-idx="${idx}" data-sp-id="${c.id}">
                    <span class="ewip-macos-sp-icon ${c.tone}">${getMacosIconSvg(c.icon)}</span>
                    <span class="ewip-macos-sp-label">${c.label}</span>
                    <span class="ewip-macos-sp-enter">&crarr;</span>
                </button>
            `;
        });
        listEl.innerHTML = html;
        listEl.querySelectorAll('.ewip-macos-sp-row').forEach(btn => {
            btn.addEventListener('mouseenter', () => {
                macosSpotlightIndex = Number(btn.getAttribute('data-sp-idx')) || 0;
                listEl.querySelectorAll('.ewip-macos-sp-row').forEach((r, i) => r.classList.toggle('is-selected', i === macosSpotlightIndex));
            });
            btn.addEventListener('click', () => {
                const cmdId = btn.getAttribute('data-sp-id');
                const found = getMacosSpotlightCommands().find(x => x.id === cmdId);
                window.closeMacosSpotlight();
                if (found && typeof found.run === 'function') found.run();
            });
        });
    }

    function ensureMacosSpotlightModal() {
        let overlay = document.getElementById('ewip-macos-spotlight-overlay');
        if (overlay) return overlay;
        overlay = document.createElement('div');
        overlay.id = 'ewip-macos-spotlight-overlay';
        overlay.className = 'ewip-macos-overlay-el ewip-macos-spotlight-overlay hidden';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-label', 'Spotlight Search');
        overlay.setAttribute('data-html2canvas-ignore', 'true');
        overlay.innerHTML = `
            <div class="ewip-macos-spotlight-card" onclick="event.stopPropagation()">
                <div class="ewip-macos-sp-input-wrap">
                    <span class="ewip-macos-sp-search-ico">${getMacosIconSvg('spotlight')}</span>
                    <input id="ewip-macos-spotlight-input" type="text" autocomplete="off" spellcheck="false" placeholder="Spotlight E-WIP — Cari modul atau aksi cepat..." />
                    <kbd class="ewip-macos-kbd">ESC</kbd>
                </div>
                <div id="ewip-macos-spotlight-list" class="ewip-macos-sp-list"></div>
                <div class="ewip-macos-sp-footer">
                    <span>&uarr;&darr; Pilih &middot; &crarr; Jalankan</span>
                    <span>&#8984;K / Ctrl+K</span>
                </div>
            </div>
        `;
        overlay.addEventListener('click', () => window.closeMacosSpotlight());
        document.body.appendChild(overlay);

        const inputEl = document.getElementById('ewip-macos-spotlight-input');
        if (inputEl) {
            inputEl.addEventListener('input', () => {
                macosSpotlightIndex = 0;
                renderMacosSpotlightList(inputEl.value);
            });
            inputEl.addEventListener('keydown', (e) => {
                const rows = document.querySelectorAll('#ewip-macos-spotlight-list .ewip-macos-sp-row');
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (rows.length) {
                        macosSpotlightIndex = (macosSpotlightIndex + 1) % rows.length;
                        rows.forEach((r, i) => r.classList.toggle('is-selected', i === macosSpotlightIndex));
                        rows[macosSpotlightIndex].scrollIntoView({ block: 'nearest' });
                    }
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (rows.length) {
                        macosSpotlightIndex = (macosSpotlightIndex - 1 + rows.length) % rows.length;
                        rows.forEach((r, i) => r.classList.toggle('is-selected', i === macosSpotlightIndex));
                        rows[macosSpotlightIndex].scrollIntoView({ block: 'nearest' });
                    }
                } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (rows[macosSpotlightIndex]) rows[macosSpotlightIndex].click();
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    window.closeMacosSpotlight();
                }
            });
        }
        return overlay;
    }

    window.openMacosSpotlight = function() {
        if (getActiveThemeId() !== 'macos-special') return;
        window.closeMacosMobileSidebar();
        const overlay = ensureMacosSpotlightModal();
        overlay.classList.remove('hidden');
        macosSpotlightIndex = 0;
        const inputEl = document.getElementById('ewip-macos-spotlight-input');
        if (inputEl) {
            inputEl.value = '';
            renderMacosSpotlightList('');
            setTimeout(() => inputEl.focus(), 20);
        }
    };

    window.closeMacosSpotlight = function() {
        const overlay = document.getElementById('ewip-macos-spotlight-overlay');
        if (overlay) overlay.classList.add('hidden');
    };

    function bindMacosSpotlightHotkey() {
        if (macosSpotlightBound) return;
        macosSpotlightBound = true;
        document.addEventListener('keydown', (e) => {
            if (getActiveThemeId() !== 'macos-special') return;
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                const overlay = document.getElementById('ewip-macos-spotlight-overlay');
                if (overlay && !overlay.classList.contains('hidden')) window.closeMacosSpotlight();
                else window.openMacosSpotlight();
            } else if (e.key === 'Escape') {
                const overlay = document.getElementById('ewip-macos-spotlight-overlay');
                if (overlay && !overlay.classList.contains('hidden')) {
                    e.preventDefault();
                    window.closeMacosSpotlight();
                }
            }
        });
    }

    window.toggleMacosControlCenter = function(forceShow) {
        const bar = document.getElementById('global-threshold-bar');
        if (!bar) return;
        const shouldHide = typeof forceShow === 'boolean' ? !forceShow : !bar.classList.contains('ewip-macos-cc-collapsed');
        bar.classList.toggle('ewip-macos-cc-collapsed', shouldHide);
        const ccBtn = document.getElementById('ewip-macos-cc-btn');
        if (ccBtn) ccBtn.classList.toggle('is-active', !shouldHide);
        const sideCcBtn = document.getElementById('ewip-macos-side-cc');
        if (sideCcBtn) sideCcBtn.classList.toggle('is-active', !shouldHide);
    };

    window.toggleMacosFocusMode = function() {
        window.toggleMacosSidebar();
    };

    function syncMacosSpecialShellState() {
        const sidebar = document.getElementById('ewip-macos-sidebar');
        const activeTab = window.currentActiveTab || 'overview';
        const activeSub = window.activeOverviewSubTab || 'summary';
        const meta = (activeTab === 'overview' && activeSub === 'trend-daily')
            ? { title: 'Trend FIFO Daily', subtitle: 'Rekap Harian Per-Tanggal' }
            : (MACOS_TAB_META[activeTab] || MACOS_TAB_META.overview);

        if (sidebar) {
            const canTab = (t) => (typeof window.canAccessTab === 'function' ? window.canAccessTab(t) : true);
            const canEdit = typeof window.canEditSettings === 'function' ? window.canEditSettings() : false;
            const isSpectator = typeof window.isSpectatorSession === 'function' ? window.isSpectatorSession() : false;

            sidebar.querySelectorAll('.ewip-macos-side-item[data-macos-tab]').forEach(btn => {
                const btnTab = btn.getAttribute('data-macos-tab');
                const btnSub = btn.getAttribute('data-macos-subtab') || '';
                const allowed = canTab(btnTab);
                btn.classList.toggle('hidden', !allowed);
                let isAct = false;
                if (btnTab === 'overview' && btnSub) {
                    isAct = activeTab === 'overview' && activeSub === btnSub;
                } else {
                    isAct = btnTab === activeTab;
                }
                btn.classList.toggle('is-active', isAct);
                btn.setAttribute('aria-current', isAct ? 'page' : 'false');
            });

            // Sync AI-WIP sidebar visibility with login role
            const sideAi = document.getElementById('ewip-macos-side-ai-wip');
            if (sideAi) {
                const canAi = typeof window.canAccessAiWip === 'function' && window.canAccessAiWip();
                sideAi.classList.toggle('hidden', !canAi);
            }

            // Hide empty sidebar section headers
            const navEl = sidebar.querySelector('.ewip-macos-side-nav');
            if (navEl) {
                const sections = navEl.querySelectorAll('.ewip-macos-side-section');
                sections.forEach(sec => {
                    let hasVisibleItem = false;
                    let sib = sec.nextElementSibling;
                    while (sib && !sib.classList.contains('ewip-macos-side-section')) {
                        if (sib.classList.contains('ewip-macos-side-item') && !sib.classList.contains('hidden')) {
                            hasVisibleItem = true;
                            break;
                        }
                        sib = sib.nextElementSibling;
                    }
                    sec.classList.toggle('hidden', !hasVisibleItem);
                });
            }

            // Sync Threshold Drawer state & visibility
            const bar = document.getElementById('global-threshold-bar');
            const isOpen = bar ? !bar.classList.contains('ewip-macos-cc-collapsed') : false;
            const sideCcBtn = document.getElementById('ewip-macos-side-cc');
            if (sideCcBtn) {
                sideCcBtn.classList.toggle('hidden', !canEdit);
                sideCcBtn.classList.toggle('is-active', isOpen);
            }
            const ccBtn = document.getElementById('ewip-macos-cc-btn');
            if (ccBtn) {
                ccBtn.classList.toggle('hidden', !canEdit);
                ccBtn.classList.toggle('is-active', isOpen);
            }
            const sideFooter = sidebar.querySelector('.ewip-macos-side-footer');
            if (sideFooter) {
                const themeFootBtn = sideFooter.querySelector('button[onclick*="toggleThemePopover"]');
                if (themeFootBtn) themeFootBtn.classList.toggle('hidden', isSpectator);
                const anyFootVisible = Array.from(sideFooter.children).some(el => !el.classList.contains('hidden'));
                sideFooter.classList.toggle('hidden', !anyFootVisible);
            }
        }

        const ccLabel = document.getElementById('ewip-macos-cc-label');
        if (ccLabel) {
            ccLabel.textContent = getMacosThresholdSummaryLabel();
        }

        const menuCtx = document.getElementById('ewip-macos-menubar-context');
        if (menuCtx) {
            menuCtx.innerHTML = `<span class="ewip-macos-mb-app">${meta.title}</span><span class="ewip-macos-mb-sep">&middot;</span><span class="ewip-macos-mb-sub">${meta.subtitle}</span>`;
        }
    }

    function syncMacosSpecialOverlays(theme) {
        const showMacos = !!(theme && theme.showMacosSpecialOverlays);
        bindMacosSpotlightHotkey();

        // Remove legacy dock element if present from earlier session
        const legacyDock = document.getElementById('ewip-macos-dock');
        if (legacyDock) legacyDock.remove();

        // 1. Unified Window Toolbar controls inside .ewip-navbar
        const navbar = document.querySelector('.ewip-navbar');
        if (navbar) {
            const leftGroup = navbar.firstElementChild;
            if (leftGroup) {
                // Remove old navbar traffic lights since they now belong at top of macOS Left Sidebar
                const oldTraffic = leftGroup.querySelector(':scope > .ewip-macos-traffic-lights');
                if (oldTraffic) oldTraffic.remove();

                let sideToggle = leftGroup.querySelector(':scope > #ewip-macos-sidebar-toggle');
                if (!sideToggle && showMacos) {
                    sideToggle = document.createElement('button');
                    sideToggle.id = 'ewip-macos-sidebar-toggle';
                    sideToggle.type = 'button';
                    sideToggle.className = 'ewip-macos-overlay-el ewip-macos-sidebar-toggle';
                    sideToggle.setAttribute('onclick', 'window.toggleMacosSidebar()');
                    sideToggle.setAttribute('title', 'Toggle Sidebar Navigasi');
                    sideToggle.setAttribute('aria-label', 'Toggle Sidebar Navigasi');
                    sideToggle.innerHTML = getMacosIconSvg('sidebar');
                    leftGroup.insertBefore(sideToggle, leftGroup.firstChild);
                }
                if (sideToggle) sideToggle.classList.toggle('hidden', !showMacos);

                let ctxStrip = leftGroup.querySelector(':scope > #ewip-macos-menubar-context');
                if (!ctxStrip && showMacos) {
                    ctxStrip = document.createElement('div');
                    ctxStrip.id = 'ewip-macos-menubar-context';
                    ctxStrip.className = 'ewip-macos-overlay-el ewip-macos-menubar-context flex items-center gap-1.5';
                    leftGroup.appendChild(ctxStrip);
                }
                if (ctxStrip) ctxStrip.classList.toggle('hidden', !showMacos);
            }

            const rightGroup = navbar.lastElementChild;
            if (rightGroup) {
                const themeBtn = document.getElementById('btn-theme-switcher');

                let ccBtn = rightGroup.querySelector(':scope > #ewip-macos-cc-btn');
                if (!ccBtn && showMacos) {
                    ccBtn = document.createElement('button');
                    ccBtn.id = 'ewip-macos-cc-btn';
                    ccBtn.type = 'button';
                    ccBtn.className = 'ewip-macos-overlay-el ewip-macos-cc-trigger';
                    ccBtn.setAttribute('onclick', 'window.toggleMacosControlCenter()');
                    ccBtn.setAttribute('title', 'Buka / Tutup Global Threshold Bar');
                    ccBtn.innerHTML = `${getMacosIconSvg('controls')}<span id="ewip-macos-cc-label" class="hidden sm:inline">Threshold</span>`;
                    if (themeBtn) rightGroup.insertBefore(ccBtn, themeBtn);
                    else rightGroup.appendChild(ccBtn);
                }
                if (ccBtn) ccBtn.classList.toggle('hidden', !showMacos);

                let spBtn = rightGroup.querySelector(':scope > #ewip-macos-spotlight-btn');
                if (!spBtn && showMacos) {
                    spBtn = document.createElement('button');
                    spBtn.id = 'ewip-macos-spotlight-btn';
                    spBtn.type = 'button';
                    spBtn.className = 'ewip-macos-overlay-el ewip-macos-cc-trigger';
                    spBtn.setAttribute('onclick', 'window.openMacosSpotlight()');
                    spBtn.setAttribute('title', 'Spotlight Command Launcher (Cmd+K / Ctrl+K)');
                    spBtn.innerHTML = `${getMacosIconSvg('spotlight')}<span class="hidden md:inline">Spotlight</span><kbd class="ewip-macos-kbd-mini hidden lg:inline">&#8984;K</kbd>`;
                    if (themeBtn) rightGroup.insertBefore(spBtn, themeBtn);
                    else rightGroup.appendChild(spBtn);
                }
                if (spBtn) spBtn.classList.toggle('hidden', !showMacos);

                let clockEl = rightGroup.querySelector(':scope > #ewip-macos-clock');
                if (!clockEl && showMacos) {
                    clockEl = document.createElement('span');
                    clockEl.id = 'ewip-macos-clock';
                    clockEl.className = 'ewip-macos-overlay-el ewip-macos-clock hidden xl:inline-flex';
                    rightGroup.appendChild(clockEl);
                }
                if (clockEl) clockEl.classList.toggle('hidden', !showMacos);
            }
        }

        if (showMacos) {
            updateMacosMenuClock();
            if (!macosClockTimer) {
                macosClockTimer = setInterval(updateMacosMenuClock, 30000);
            }

            // Progressive disclosure: collapse Global Threshold Bar once upon entering macOS Special so Overview fits above the fold
            if (!macosInitializedCcState) {
                macosInitializedCcState = true;
                const bar = document.getElementById('global-threshold-bar');
                if (bar) bar.classList.add('ewip-macos-cc-collapsed');
            }

            // 2. Clean Swift Charts Inline Legend Strip (unboxed, high-legibility)
            document.querySelectorAll('#overview-charts-container .bento-box').forEach((card) => {
                const headerEl = card.firstElementChild;
                if (headerEl) {
                    let legendEl = headerEl.querySelector(':scope > .ewip-macos-chart-legend');
                    if (!legendEl) {
                        legendEl = document.createElement('div');
                        legendEl.className = 'ewip-macos-overlay-el ewip-macos-chart-legend';
                        legendEl.setAttribute('aria-hidden', 'true');
                        legendEl.innerHTML = `
                            <span class="ewip-macos-legend-item"><i style="background:#34c759;"></i>On Sched</span>
                            <span class="ewip-macos-legend-item"><i style="background:#ff9f0a;"></i>Potensi SH</span>
                            <span class="ewip-macos-legend-item"><i style="background:#ff3b30;"></i>Delay</span>
                            <span class="ewip-macos-legend-item"><i style="background:#af52de;"></i>Delay SH</span>
                            <span class="ewip-macos-legend-item is-line"><i style="background:#1d1d1f;"></i>Trend</span>
                        `;
                        headerEl.appendChild(legendEl);
                    }
                    legendEl.classList.remove('hidden');
                }
            });

            // 3. Authentic macOS Sequoia Translucent Left Source-List Sidebar
            let backdrop = document.getElementById('ewip-macos-sidebar-backdrop');
            if (!backdrop) {
                backdrop = document.createElement('div');
                backdrop.id = 'ewip-macos-sidebar-backdrop';
                backdrop.className = 'ewip-macos-overlay-el ewip-macos-sidebar-backdrop hidden';
                backdrop.setAttribute('data-html2canvas-ignore', 'true');
                backdrop.addEventListener('click', () => window.closeMacosMobileSidebar());
                document.body.appendChild(backdrop);
            }

            let sidebar = document.getElementById('ewip-macos-sidebar');
            if (!sidebar) {
                sidebar = document.createElement('aside');
                sidebar.id = 'ewip-macos-sidebar';
                sidebar.className = 'ewip-macos-overlay-el ewip-macos-sidebar';
                sidebar.setAttribute('aria-label', 'macOS Application Sidebar');
                sidebar.setAttribute('data-html2canvas-ignore', 'true');
                sidebar.innerHTML = `
                    <div class="ewip-macos-side-top">
                        <div class="ewip-macos-traffic-lights">
                            <button type="button" class="ewip-macos-dot is-red" onclick="window.macosSidebarNav('overview','summary')" title="Kembali ke Overview"></button>
                            <button type="button" class="ewip-macos-dot is-yellow" onclick="window.toggleMacosControlCenter()" title="Buka / Tutup Threshold Bar"></button>
                            <button type="button" class="ewip-macos-dot is-green" onclick="window.toggleMacosSidebar()" title="Sembunyikan / Tampilkan Sidebar"></button>
                        </div>
                        <button type="button" class="ewip-macos-side-collapse-btn" onclick="window.toggleMacosSidebar()" title="Tutup Sidebar" aria-label="Tutup Sidebar">
                            ${getMacosIconSvg('sidebar')}
                        </button>
                    </div>
                    <div class="ewip-macos-side-brand">
                        <span class="ewip-macos-side-appname">E-WIP</span>
                        <span class="ewip-macos-side-appsub">FIFO &amp; Shortage Suite</span>
                    </div>
                    <button type="button" class="ewip-macos-side-search" onclick="window.openMacosSpotlight()">
                        ${getMacosIconSvg('spotlight')}
                        <span>Spotlight...</span>
                        <kbd>&#8984;K</kbd>
                    </button>
                    <nav class="ewip-macos-side-nav">
                        <div class="ewip-macos-side-section">Monitoring</div>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="overview" data-macos-subtab="summary" onclick="window.macosSidebarNav('overview','summary')">
                            <span class="ewip-macos-side-ico is-blue">${getMacosIconSvg('overview')}</span>
                            <span class="ewip-macos-side-lbl">Overview</span>
                        </button>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="overview" data-macos-subtab="trend-daily" onclick="window.macosSidebarNav('overview','trend-daily')">
                            <span class="ewip-macos-side-ico is-sky">${getMacosIconSvg('fifo')}</span>
                            <span class="ewip-macos-side-lbl">Trend FIFO Daily</span>
                        </button>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="report" onclick="window.macosSidebarNav('report')">
                            <span class="ewip-macos-side-ico is-indigo">${getMacosIconSvg('report')}</span>
                            <span class="ewip-macos-side-lbl">Resume Analisis</span>
                        </button>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="control" onclick="window.macosSidebarNav('control')">
                            <span class="ewip-macos-side-ico is-teal">${getMacosIconSvg('control')}</span>
                            <span class="ewip-macos-side-lbl">Database Bersih</span>
                        </button>

                        <div class="ewip-macos-side-section">Operations</div>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="sh" onclick="window.macosSidebarNav('sh')">
                            <span class="ewip-macos-side-ico is-orange">${getMacosIconSvg('sh')}</span>
                            <span class="ewip-macos-side-lbl">SH Material</span>
                        </button>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="paylater" onclick="window.macosSidebarNav('paylater')">
                            <span class="ewip-macos-side-ico is-purple">${getMacosIconSvg('paylater')}</span>
                            <span class="ewip-macos-side-lbl">Assy Paylater</span>
                        </button>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="rocket" onclick="window.macosSidebarNav('rocket')">
                            <span class="ewip-macos-side-ico is-pink">${getMacosIconSvg('rocket')}</span>
                            <span class="ewip-macos-side-lbl">Assy Rocket</span>
                        </button>

                        <div class="ewip-macos-side-section">Workspace</div>
                        <button type="button" id="ewip-macos-side-ai-wip" class="ewip-macos-side-item hidden" onclick="window.closeMacosMobileSidebar(); openAiWipModal()">
                            <span class="ewip-macos-side-ico is-green">${getMacosIconSvg('chat')}</span>
                            <span class="ewip-macos-side-lbl">AI-WIP Agent</span>
                        </button>
                        <button type="button" class="ewip-macos-side-item" data-macos-tab="input" onclick="window.macosSidebarNav('input')">
                            <span class="ewip-macos-side-ico is-sky">${getMacosIconSvg('input')}</span>
                            <span class="ewip-macos-side-lbl">WIP Input</span>
                        </button>
                        <button type="button" id="ewip-macos-side-master" class="ewip-macos-side-item hidden" data-macos-tab="master" onclick="window.macosSidebarNav('master')">
                            <span class="ewip-macos-side-ico is-graphite">${getMacosIconSvg('master')}</span>
                            <span class="ewip-macos-side-lbl">Master Data (MPP)</span>
                        </button>
                    </nav>
                    <div class="ewip-macos-side-footer">
                        <button type="button" id="ewip-macos-side-cc" class="ewip-macos-side-foot-btn" onclick="window.toggleMacosControlCenter()">
                            ${getMacosIconSvg('controls')}
                            <span>Threshold</span>
                        </button>
                        <button type="button" class="ewip-macos-side-foot-btn" onclick="window.toggleThemePopover(event)">
                            ${getMacosIconSvg('themes')}
                            <span>Themes</span>
                        </button>
                    </div>
                `;
                document.body.appendChild(sidebar);
            }
            sidebar.classList.remove('hidden');
            syncMacosSpecialShellState();
        } else {
            macosInitializedCcState = false;
            if (macosClockTimer) {
                clearInterval(macosClockTimer);
                macosClockTimer = null;
            }
            window.closeMacosSpotlight();
            window.closeMacosMobileSidebar();
            document.querySelectorAll('.ewip-macos-overlay-el').forEach(el => {
                el.classList.add('hidden');
            });
            const bar = document.getElementById('global-threshold-bar');
            if (bar) bar.classList.remove('ewip-macos-cc-collapsed');
            document.body.classList.remove('ewip-macos-sidebar-collapsed', 'ewip-macos-sidebar-mobile-open', 'ewip-macos-focus-wide');
        }
    }

    window.syncMacosSpecialOverlays = function() {
        const theme = getThemeConfig(getActiveThemeId());
        syncMacosSpecialOverlays(theme);
    };
    window.syncMacosSpecialDockState = syncMacosSpecialShellState;

    function syncVogueMagazineOverlays(theme) {
        const showVogue = !!(theme && theme.showVogueOverlays);
        if (showVogue) {
            // 1. Editorial Issue Masthead Ribbon at top of Overview Summary
            const summaryPanel = document.getElementById('overview-panel-summary');
            if (summaryPanel) {
                let masthead = summaryPanel.querySelector(':scope > .ewip-vogue-issue-bar');
                if (!masthead) {
                    const issueDate = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();
                    masthead = document.createElement('div');
                    masthead.className = 'ewip-vogue-overlay-el ewip-vogue-issue-bar';
                    masthead.setAttribute('aria-hidden', 'true');
                    masthead.innerHTML = `
                        <span class="ewip-vogue-issue-meta">NO. 01 &bull; ${issueDate}</span>
                        <span class="ewip-vogue-issue-script">Haute Couture Edition</span>
                        <span class="ewip-vogue-issue-meta">E-WIP ARCHIVE</span>
                    `;
                    summaryPanel.insertBefore(masthead, summaryPanel.firstChild);
                }
                masthead.classList.remove('hidden');
            }

            // 2. Hero Cover Kicker & Signature Script Accent inside #kpi-card-master-total
            const heroCard = document.getElementById('kpi-card-master-total');
            if (heroCard) {
                let heroTag = heroCard.querySelector(':scope > .ewip-vogue-hero-kicker');
                if (!heroTag) {
                    heroTag = document.createElement('div');
                    heroTag.className = 'ewip-vogue-overlay-el ewip-vogue-hero-kicker';
                    heroTag.setAttribute('aria-hidden', 'true');
                    heroTag.innerHTML = `
                        <span class="ewip-vogue-kicker-rule"></span>
                        <span class="ewip-vogue-kicker-script">The Master Collection</span>
                        <span class="ewip-vogue-kicker-rule"></span>
                    `;
                    heroCard.appendChild(heroTag);
                }
                heroTag.classList.remove('hidden');
            }

            // 3. Editorial Plate Number & Script Folio Kicker on Loading Trend Chart Cards
            document.querySelectorAll('#overview-charts-container > .bento-box').forEach((card, idx) => {
                let plateTag = card.querySelector(':scope > .ewip-vogue-plate-ribbon');
                if (!plateTag) {
                    const plateNo = String(idx + 1).padStart(2, '0');
                    plateTag = document.createElement('div');
                    plateTag.className = 'ewip-vogue-overlay-el ewip-vogue-plate-ribbon';
                    plateTag.setAttribute('aria-hidden', 'true');
                    plateTag.innerHTML = `
                        <span class="ewip-vogue-plate-num">PLATE ${plateNo}</span>
                        <span class="ewip-vogue-plate-line"></span>
                        <span class="ewip-vogue-plate-script">Editorial Analytics</span>
                    `;
                    card.insertBefore(plateTag, card.firstChild);
                }
                plateTag.classList.remove('hidden');
            });

            // 4. Subtle Gold Script Subtitle under Navbar Brand Title
            document.querySelectorAll('.ewip-brand-box').forEach(box => {
                let vogueSub = box.querySelector('.ewip-vogue-brand-script');
                if (!vogueSub) {
                    vogueSub = document.createElement('span');
                    vogueSub.className = 'ewip-vogue-overlay-el ewip-vogue-brand-script';
                    vogueSub.setAttribute('aria-hidden', 'true');
                    vogueSub.textContent = 'Couture';
                    box.appendChild(vogueSub);
                }
                vogueSub.classList.remove('hidden');
            });
        } else {
            document.querySelectorAll('.ewip-vogue-overlay-el').forEach(el => {
                el.classList.add('hidden');
            });
        }
    }

    window.syncVogueMagazineOverlays = function() {
        const theme = getThemeConfig(getActiveThemeId());
        syncVogueMagazineOverlays(theme);
    };

    function syncNewspaperTimesOverlays(theme) {
        const showPaper = !!(theme && theme.showNewspaperOverlays);
        if (showPaper) {
            const now = new Date();
            const dateLong = now.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            }).toUpperCase();

            // 1. Authentic Broadsheet Front-Page Masthead at top of Overview Summary
            const summaryPanel = document.getElementById('overview-panel-summary');
            if (summaryPanel) {
                let masthead = summaryPanel.querySelector(':scope > .ewip-times-frontpage-masthead');
                if (!masthead) {
                    masthead = document.createElement('div');
                    masthead.className = 'ewip-times-overlay-el ewip-times-frontpage-masthead';
                    masthead.setAttribute('aria-hidden', 'true');
                    masthead.innerHTML = `
                        <div class="ewip-times-masthead-top">
                            <div class="ewip-times-ear">
                                <span>"All The WIP</span>
                                <span>That's Fit To Print"</span>
                            </div>
                            <div class="ewip-times-nameplate">The E-WIP Times</div>
                            <div class="ewip-times-ear">
                                <span>LATE CITY EDITION</span>
                                <span>PRODUCTION PRESS</span>
                            </div>
                        </div>
                        <div class="ewip-times-dateline">
                            <span>VOL. CXVI . . . NO. 42,819</span>
                            <span>${dateLong}</span>
                            <span>FIFTY CENTS &bull; TELEGRAPH WIRE</span>
                        </div>
                    `;
                    summaryPanel.insertBefore(masthead, summaryPanel.firstChild);
                }
                masthead.classList.remove('hidden');
            }

            // 2. Front-Page Lead Story Kicker inside #kpi-card-master-total
            const heroCard = document.getElementById('kpi-card-master-total');
            if (heroCard) {
                let kicker = heroCard.querySelector(':scope > .ewip-times-lead-kicker');
                if (!kicker) {
                    kicker = document.createElement('div');
                    kicker.className = 'ewip-times-overlay-el ewip-times-lead-kicker';
                    kicker.setAttribute('aria-hidden', 'true');
                    kicker.innerHTML = `
                        <span class="ewip-times-extra-stamp">EXTRA &bull; LEAD DISPATCH</span>
                        <span class="ewip-times-byline">By The Production Desk</span>
                    `;
                    heroCard.insertBefore(kicker, heroCard.firstChild);
                }
                kicker.classList.remove('hidden');
            }

            // 3. Broadsheet Section Banner & Figure Tag on each Loading Trend Chart Card
            document.querySelectorAll('#overview-charts-container > .bento-box').forEach((card, idx) => {
                let sectionBar = card.querySelector(':scope > .ewip-times-plate-banner');
                if (!sectionBar) {
                    const figNo = String(idx + 1).padStart(2, '0');
                    sectionBar = document.createElement('div');
                    sectionBar.className = 'ewip-times-overlay-el ewip-times-plate-banner';
                    sectionBar.setAttribute('aria-hidden', 'true');
                    sectionBar.innerHTML = `
                        <span>SECTION B &bull; FACTORY TELEGRAPH</span>
                        <span>FIG. ${figNo} &mdash; STATISTICAL ENGRAVING</span>
                        <span>PAGE B${idx + 2}</span>
                    `;
                    card.insertBefore(sectionBar, card.firstChild);
                }
                sectionBar.classList.remove('hidden');
            });
        } else {
            document.querySelectorAll('.ewip-times-overlay-el').forEach(el => {
                el.classList.add('hidden');
            });
        }
    }

    window.syncNewspaperTimesOverlays = function() {
        const theme = getThemeConfig(getActiveThemeId());
        syncNewspaperTimesOverlays(theme);
    };

    function updateThemeTriggerBadge(theme) {
        const btn = document.getElementById('btn-theme-switcher');
        if (btn) {
            btn.setAttribute('title', `Ganti Tema (Aktif: ${theme.name})`);
            btn.setAttribute('aria-label', `Ganti Tema (Aktif: ${theme.name})`);
        }

        // Toggle traditional Gunungan SVG crests for Batik themes
        document.querySelectorAll('.ewip-batik-crest').forEach(el => {
            el.classList.toggle('hidden', !theme.showGunungan);
        });

        // Toggle Cute Duck graphic face overlays across UI
        syncCuteDuckOverlays(theme);

        // Toggle Aesthetic Beige Script stationery overlays across UI
        syncBeigeScriptOverlays(theme);

        // Toggle Disney Princess iconic crests, medallions & corner illustrations across UI
        syncDisneyPrincessOverlays(theme);

        // Toggle macOS Special desktop OS overlays & Floating Dock across UI
        syncMacosSpecialOverlays(theme);

        // Toggle VOGUE Magazine editorial issue bars & script folios across UI
        syncVogueMagazineOverlays(theme);

        // Toggle NEWSPAPER TIMES antique broadsheet masthead & press banners across UI
        syncNewspaperTimesOverlays(theme);
    }

    function closeThemePopoverSmooth() {
        const pop = document.getElementById('theme-picker-popover');
        if (!pop || pop.classList.contains('hidden')) return;
        pop.classList.remove('is-open');
        if (popoverCloseTimer) clearTimeout(popoverCloseTimer);
        popoverCloseTimer = setTimeout(() => {
            pop.classList.add('hidden');
        }, 180);
    }

    function openThemePopoverSmooth() {
        const pop = document.getElementById('theme-picker-popover');
        if (!pop) return;
        if (popoverCloseTimer) clearTimeout(popoverCloseTimer);
        renderThemePickerMenu();
        pop.classList.remove('hidden');
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                pop.classList.add('is-open');
            });
        });
    }

    function getTransitionOrigin(options) {
        const ev = options && options.event;
        if (ev && typeof ev.clientX === 'number' && typeof ev.clientY === 'number' && (ev.clientX > 0 || ev.clientY > 0)) {
            return { x: ev.clientX, y: ev.clientY };
        }
        const btn = document.getElementById('btn-theme-switcher');
        if (btn) {
            const rect = btn.getBoundingClientRect();
            return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
        return { x: window.innerWidth - 36, y: 28 };
    }

    function applyTheme(themeId, options = {}) {
        const theme = EWIP_THEMES[themeId] ? EWIP_THEMES[themeId] : EWIP_THEMES[DEFAULT_THEME_ID];
        const prevThemeId = document.body ? document.body.getAttribute('data-theme') : null;
        const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const shouldAnimate = options.animate === true && !prefersReduced && prevThemeId && prevThemeId !== theme.id;

        const commitThemeDOM = () => {
            document.body.setAttribute('data-theme', theme.id);
            document.body.setAttribute('data-theme-mode', theme.mode);

            try {
                localStorage.setItem(STORAGE_KEY, theme.id);
            } catch (e) {}

            updateThemeTriggerBadge(theme);
            syncThemePickerActiveState();

            if (options.closeMenu) {
                const pop = document.getElementById('theme-picker-popover');
                if (pop) {
                    pop.classList.remove('is-open');
                    pop.classList.add('hidden');
                }
            }

            // Re-sync live navigation classes, charts, and report tables if app.js is already loaded
            if (typeof window.syncAppAfterThemeChange === 'function') {
                window.__ewipThemeSwitching = true;
                try {
                    window.syncAppAfterThemeChange(theme);
                } finally {
                    window.__ewipThemeSwitching = false;
                }
            } else if (typeof window.syncLoginGateThemeStyle === 'function') {
                window.syncLoginGateThemeStyle();
            }
        };

        const showThemeToast = () => {
            if (options.toast && typeof window.showToast === 'function') {
                window.showToast(`Tema diganti ke: ${theme.name}`, 'info');
            }
        };

        if (shouldAnimate && typeof document.startViewTransition === 'function') {
            const origin = getTransitionOrigin(options);
            const endRadius = Math.hypot(
                Math.max(origin.x, window.innerWidth - origin.x),
                Math.max(origin.y, window.innerHeight - origin.y)
            );
            document.documentElement.classList.add('ewip-vt-radial');
            try {
                const transition = document.startViewTransition(() => {
                    commitThemeDOM();
                });
                transition.ready.then(() => {
                    document.documentElement.animate(
                        {
                            clipPath: [
                                `circle(0px at ${origin.x}px ${origin.y}px)`,
                                `circle(${endRadius}px at ${origin.x}px ${origin.y}px)`
                            ]
                        },
                        {
                            duration: 500,
                            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                            pseudoElement: '::view-transition-new(root)'
                        }
                    );
                }).catch(() => {});
                transition.finished.finally(() => {
                    document.documentElement.classList.remove('ewip-vt-radial');
                    showThemeToast();
                });
                return;
            } catch (e) {
                document.documentElement.classList.remove('ewip-vt-radial');
            }
        }

        // Coordinated CSS transition fallback (smooth across Safari/Firefox/older browsers)
        if (shouldAnimate) {
            document.documentElement.classList.add('ewip-theme-transitioning');
            if (themeTransitionTimer) clearTimeout(themeTransitionTimer);
            commitThemeDOM();
            themeTransitionTimer = setTimeout(() => {
                document.documentElement.classList.remove('ewip-theme-transitioning');
                themeTransitionTimer = null;
            }, 460);
            showThemeToast();
        } else {
            commitThemeDOM();
            showThemeToast();
        }
    }

    function toggleThemePopover(e) {
        if (e) e.stopPropagation();
        const pop = document.getElementById('theme-picker-popover');
        if (!pop) return;
        const willOpen = pop.classList.contains('hidden');
        if (willOpen) {
            openThemePopoverSmooth();
        } else {
            closeThemePopoverSmooth();
        }
    }

    document.addEventListener('click', (e) => {
        const pop = document.getElementById('theme-picker-popover');
        const btn = document.getElementById('btn-theme-switcher');
        if (!pop || pop.classList.contains('hidden')) return;
        if (!pop.contains(e.target) && (!btn || !btn.contains(e.target))) {
            closeThemePopoverSmooth();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeThemePopoverSmooth();
        }
    });

    window.getActiveThemeId = getActiveThemeId;
    window.getThemeConfig = getThemeConfig;
    window.applyTheme = applyTheme;
    window.toggleThemePopover = toggleThemePopover;

    // Apply saved theme immediately on script execution (instant, no startup animation)
    if (document.body) {
        applyTheme(getActiveThemeId(), { closeMenu: false, toast: false, animate: false });
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            applyTheme(getActiveThemeId(), { closeMenu: false, toast: false, animate: false });
        });
    }
})();
