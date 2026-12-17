// ============================================================================
// BLINK KURS-ENGINE (GEMEINSAME BASIS FÜR ALLE 8 KURSSITZUNGEN)
// Einheitliches Quiet-Luxury-Design nach dem Vorbild von Sitzung 01:
// 5×5 Aufgaben · Custom-Dropdowns · Interaktive SVGs · Supabase Live-Board
// ============================================================================
(function initBlinkLessonShared() {
    if (window.BlinkLessonShared) return;

    const ADMIN_ACCOUNTS = new Set(['jarne', 'saranoelle']);
    const SUBMISSIONS_TABLE = 'blink_lesson_submissions';
    const GUEST_NAME_KEY = 'blink_lesson_guest_name_v1';

    window.BlinkLessons = window.BlinkLessons || {};

    function esc(s) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(s);
        return String(s || '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    function playTick() {
        if (typeof playSound === 'function') playSound('tick');
    }

    function playFeedback(ok, big = false) {
        if (typeof playSound === 'function') playSound(ok ? (big ? 'win' : 'play') : 'error');
    }

    function toast(msg, type = 'info') {
        if (typeof showSonnerToast === 'function') showSonnerToast(msg, type);
    }

    // ------------------------------------------------------------------------
    // MATHEMATIK- & KARTEN-HELFER
    // ------------------------------------------------------------------------
    function mod5(n) {
        return ((Number(n) % 5) + 5) % 5;
    }

    function hamming(a, b) {
        let d = 0;
        for (let i = 0; i < 3; i++) {
            if (a[i] !== b[i]) d++;
        }
        return d;
    }

    function isMatch(a, b) {
        return hamming(a, b) <= 2;
    }

    function isClusterPair(a, b) {
        return hamming(a, b) === 3;
    }

    function isClusterSet(cards) {
        for (let i = 0; i < cards.length; i++) {
            for (let j = i + 1; j < cards.length; j++) {
                if (!isClusterPair(cards[i], cards[j])) return false;
            }
        }
        return cards.length > 0;
    }

    function vecAddMod5(p, v, t = 1) {
        return [
            mod5(p[0] + t * v[0]),
            mod5(p[1] + t * v[1]),
            mod5(p[2] + t * v[2])
        ];
    }

    function dotMod5(a, b) {
        return mod5(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
    }

    function crossMod5(u, v) {
        return [
            mod5(u[1] * v[2] - u[2] * v[1]),
            mod5(u[2] * v[0] - u[0] * v[2]),
            mod5(u[0] * v[1] - u[1] * v[0])
        ];
    }

    function cardLabel(card) {
        if (typeof PALETTE_X === 'undefined') return `(${card.join(', ')})`;
        const [x, y, z] = card;
        return `${PALETTE_X[x].count}× ${PALETTE_Y[y].name} ${PALETTE_Z[z].name}`;
    }

    function renderMiniBlinkCard(card, widthCls = 'w-[100px] sm:w-[114px]', hideCoords = false) {
        if (hideCoords && typeof renderCardSymbolsHTML === 'function' && typeof PALETTE_X !== 'undefined') {
            const [x, y, z] = card;
            const anz = PALETTE_X[x], col = PALETTE_Y[y], sym = PALETTE_Z[z];
            return `
                <div class="${widthCls} card-63-88 rounded-xl bg-white border-2 border-slate-300 shadow-lg flex flex-col justify-between p-2 pointer-events-none shrink-0">
                    <div class="blink-card-inner">
                        <div class="blink-card-top justify-end"><span class="blink-card-badge">${anz.count}×</span></div>
                        <div class="flex-1 w-full min-h-0 my-0.5 pointer-events-none overflow-hidden">
                            ${renderCardSymbolsHTML(x, y, z)}
                        </div>
                        <div class="blink-card-bot">
                            <span class="truncate">${col.name}</span>
                            <span class="truncate">${sym.name}</span>
                        </div>
                    </div>
                </div>
            `;
        }
        if (typeof renderLargePlayingCardInner === 'function') {
            return `
                <div class="${widthCls} card-63-88 rounded-xl bg-white border-2 border-slate-300 shadow-lg flex flex-col justify-between p-2 pointer-events-none shrink-0">
                    ${renderLargePlayingCardInner(card, true)}
                </div>
            `;
        }
        return `<div class="${widthCls} card-63-88 rounded-xl bg-white border-2 border-slate-300 flex items-center justify-center text-xs font-bold text-slate-800">(${card.join(',')})</div>`;
    }

    function renderCodingLegendHTML(is125 = false) {
        const cols = is125 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5];
        const xCells = is125 ? ['5×', '1×', '2×', '3×', '4×'] : ['5×', '1×', '2×', '3×', '4×', '—'];
        const yCells = typeof PALETTE_Y !== 'undefined'
            ? cols.map(i => `
                <div class="l1-ct-cell">
                    <span class="l1-ct-swatch" style="background:${PALETTE_Y[i].hex}"></span>
                    <span class="l1-ct-lbl">${PALETTE_Y[i].name}</span>
                </div>
            `)
            : cols.map(v => `<div class="l1-ct-cell">${v}</div>`);

        const zCells = typeof PALETTE_Z !== 'undefined'
            ? cols.map(i => {
                const symSvg = typeof getSymbolInnerSVG === 'function'
                    ? `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" style="overflow:visible">${getSymbolInnerSVG(i, 'currentColor', 'none', 0.9)}</svg>`
                    : '';
                return `
                    <div class="l1-ct-cell">
                        <span class="l1-ct-sym">${symSvg}</span>
                        <span class="l1-ct-lbl">${PALETTE_Z[i].name}</span>
                    </div>
                `;
            })
            : cols.map(v => `<div class="l1-ct-cell">${v}</div>`);

        const gridStyle = is125 ? 'style="grid-template-columns:84px repeat(5, minmax(56px, 1fr))"' : '';
        return `
            <div class="l1-ct-wrap">
                <div class="l1-ct-grid l1-ct-head" ${gridStyle}>
                    <div class="l1-ct-rowlabel">Code</div>
                    ${cols.map(n => `<div class="l1-ct-num mono">${n}</div>`).join('')}
                </div>
                <div class="l1-ct-grid" ${gridStyle}>
                    <div class="l1-ct-rowlabel"><span>x₁</span> Anzahl</div>
                    ${xCells.map(v => `<div class="l1-ct-cell"><span class="l1-ct-val mono ${v === '—' ? 'opacity-35' : ''}">${v}</span></div>`).join('')}
                </div>
                <div class="l1-ct-grid" ${gridStyle}>
                    <div class="l1-ct-rowlabel"><span>x₂</span> Farbe</div>
                    ${yCells.join('')}
                </div>
                <div class="l1-ct-grid" ${gridStyle}>
                    <div class="l1-ct-rowlabel"><span>x₃</span> Symbol</div>
                    ${zCells.join('')}
                </div>
            </div>
        `;
    }

    // ------------------------------------------------------------------------
    // INTERAKTIVER SVG-GRAPH (MATCH-GRAPH & CLUSTER-/KOMPLEMENTÄRGRAPH)
    // ------------------------------------------------------------------------
    function renderRelationGraphSVG(cards, opts = {}) {
        const mode = opts.mode === 'cluster' ? 'cluster' : 'match';
        const selectedSet = new Set(opts.selectedIndices || []);
        const activeIdx = typeof opts.activeIdx === 'number' ? opts.activeIdx : -1;
        const clickPrefix = opts.onclickNodeExpr || '';
        const showDegrees = opts.showDegrees !== false;
        const n = cards.length;
        const W = 440, H = 268;
        const cx = W / 2, cy = H / 2, rx = 152, ry = 94;

        const pts = cards.map((card, i) => {
            const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
            return {
                i,
                card,
                x: Math.round(cx + rx * Math.cos(ang)),
                y: Math.round(cy + ry * Math.sin(ang))
            };
        });

        const edges = [];
        const degrees = new Array(n).fill(0);
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                const connected = mode === 'cluster'
                    ? isClusterPair(cards[i], cards[j])
                    : isMatch(cards[i], cards[j]);
                if (connected) {
                    edges.push([i, j]);
                    degrees[i]++;
                    degrees[j]++;
                }
            }
        }

        const edgeColor = mode === 'cluster' ? '#a855f7' : '#22d3ee';
        const edgesHtml = edges.map(([i, j]) => {
            const p1 = pts[i], p2 = pts[j];
            const isHi = (activeIdx === i || activeIdx === j) || (selectedSet.has(i) && selectedSet.has(j));
            const op = (activeIdx >= 0 || selectedSet.size > 0) ? (isHi ? 0.92 : 0.16) : 0.48;
            const sw = isHi ? 2.6 : 1.5;
            return `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${edgeColor}" stroke-opacity="${op}" stroke-width="${sw}" stroke-linecap="round"/>`;
        }).join('');

        const nodesHtml = pts.map(p => {
            const [x, y, z] = p.card;
            const colHex = (typeof PALETTE_Y !== 'undefined' && PALETTE_Y[y]) ? PALETTE_Y[y].hex : '#38bdf8';
            const cnt = (typeof PALETTE_X !== 'undefined' && PALETTE_X[x]) ? PALETTE_X[x].count : x;
            const symInner = typeof getSymbolInnerSVG === 'function'
                ? getSymbolInnerSVG(z, colHex, '#0f172a', 1.2)
                : '';
            const isSel = selectedSet.has(p.i);
            const isAct = activeIdx === p.i;
            const ringStroke = isSel ? '#34d399' : (isAct ? edgeColor : 'rgba(148,163,184,0.45)');
            const ringW = (isSel || isAct) ? 3 : 1.5;
            const clickAttr = clickPrefix ? `onclick="${clickPrefix}(${p.i})" style="cursor:pointer"` : '';
            const labelLetter = String.fromCharCode(65 + p.i);
            return `
                <g ${clickAttr}>
                    <circle cx="${p.x}" cy="${p.y}" r="24" fill="${isSel ? 'rgba(16,185,129,0.16)' : 'rgba(15,23,42,0.88)'}" stroke="${ringStroke}" stroke-width="${ringW}"/>
                    <g transform="translate(${p.x - 10}, ${p.y - 11}) scale(0.84)">${symInner}</g>
                    <text x="${p.x}" y="${p.y + 18}" text-anchor="middle" fill="#e2e8f0" font-size="9" font-weight="700" class="mono">${labelLetter} · ${cnt}×</text>
                    ${showDegrees ? `<circle cx="${p.x + 19}" cy="${p.y - 17}" r="9" fill="${degrees[p.i] === 0 ? '#f43f5e' : '#0f172a'}" stroke="${degrees[p.i] === 0 ? '#fda4af' : edgeColor}" stroke-width="1.2"/>
                    <text x="${p.x + 19}" y="${p.y - 14}" text-anchor="middle" fill="#ffffff" font-size="9" font-weight="700" class="mono">${degrees[p.i]}</text>` : ''}
                </g>
            `;
        }).join('');

        return {
            html: `
                <svg viewBox="0 0 ${W} ${H}" class="w-full max-w-[460px] mx-auto block select-none" role="img" aria-label="${mode === 'cluster' ? 'Cluster-Graph' : 'Match-Graph'}">
                    ${edgesHtml}
                    ${nodesHtml}
                </svg>
            `,
            edgeCount: edges.length,
            degrees
        };
    }

    // ------------------------------------------------------------------------
    // UI-KOMPONENTEN (EXAKT WIE SITZUNG 01)
    // ------------------------------------------------------------------------
    function renderHeader({ lessonNum, lead, goals, done, total }) {
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        const goalsHtml = (goals || []).map((g, i) => `
            <div class="l1-inner p-3.5 text-xs">
                <div class="l1-step-tag mono mb-1">0${i + 1}</div>
                <div class="kl-heading font-medium leading-snug">${g}</div>
            </div>
        `).join('');
        return `
            <section class="space-y-4 pb-2">
                <div class="flex flex-wrap items-end justify-between gap-4">
                    <div class="max-w-xl">
                        <p class="text-sm kl-muted leading-relaxed">${lead}</p>
                    </div>
                    <div class="min-w-[170px] space-y-1.5">
                        <div class="flex items-center justify-between text-[11px]">
                            <span class="kl-muted">Fortschritt</span>
                            <span class="mono font-semibold kl-heading">${done} / ${total}</span>
                        </div>
                        <div class="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                            <div class="h-full rounded-full bg-emerald-400 transition-all duration-300" style="width:${pct}%"></div>
                        </div>
                    </div>
                </div>
                ${goalsHtml ? `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">${goalsHtml}</div>` : ''}
            </section>
        `;
    }

    function renderFiveDots(count, activeIdx, statusFn, onclickExprPrefix) {
        return `
            <div class="flex items-center gap-1.5">
                ${Array.from({ length: count }, (_, i) => {
                    const st = statusFn(i); // 'ok' | 'bad' | ''
                    return `<button type="button" onclick="${onclickExprPrefix}(${i})"
                        class="l1-dot ${i === activeIdx ? 'is-cur' : ''} ${st ? `is-${st}` : ''}"
                        title="Aufgabe ${i + 1}">${i + 1}</button>`;
                }).join('')}
            </div>
        `;
    }

    function renderChoiceQuizBlock(cfg) {
        const { stepTag, title, intro, items, idx, answers, apiName, selectFn, stepFn, answerFn, extraVisualHtml } = cfg;
        const q = items[idx];
        const pick = answers[idx];
        const solvedCount = items.filter((it, i) => answers[i] === it.answer).length;
        const ok = pick === q.answer;
        const twoCol = q.options.length <= 4 && q.options.every(o => String(o.text).length < 44);
        return `
            <section class="l1-chapter space-y-4">
                <div class="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <div class="l1-step-tag">${stepTag}</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">${title}</h3>
                    </div>
                    ${renderFiveDots(items.length, idx, i => answers[i] === items[i].answer ? 'ok' : (answers[i] ? 'bad' : ''), `window.${apiName}.${selectFn}`)}
                </div>
                ${intro ? `<p class="text-xs kl-muted leading-relaxed">${intro}</p>` : ''}
                <div class="l1-inner p-6 space-y-4">
                    <div class="flex items-center justify-between text-[11px] kl-muted">
                        <span class="mono font-medium kl-heading">${q.tag || `Aufgabe ${idx + 1}`}</span>
                        <span class="mono">${solvedCount}/${items.length} gelöst</span>
                    </div>
                    ${extraVisualHtml ? extraVisualHtml(q, idx) : ''}
                    <p class="text-sm font-medium kl-heading leading-relaxed">${q.prompt}</p>
                    <div class="grid grid-cols-1 ${twoCol ? 'sm:grid-cols-2' : ''} gap-2">
                        ${q.options.map(opt => {
                            const isPick = pick === opt.id;
                            const isRight = pick && opt.id === q.answer;
                            const cls = isPick ? (ok ? 'is-correct' : 'is-wrong') : (isRight ? 'is-correct' : '');
                            return `
                                <button type="button" onclick="window.${apiName}.${answerFn}('${opt.id}')"
                                    class="l1-choice-btn ${twoCol ? 'justify-center text-center' : 'justify-start text-left'} ${cls}">
                                    ${opt.text}
                                </button>
                            `;
                        }).join('')}
                    </div>
                    ${pick ? `
                        <div class="text-xs leading-relaxed p-3.5 rounded-xl ${ok ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}">
                            ${q.explain}
                        </div>
                    ` : ''}
                    <div class="flex items-center justify-between pt-1">
                        <button type="button" onclick="window.${apiName}.${stepFn}(-1)" class="ca-link-action">← Zurück</button>
                        <button type="button" onclick="window.${apiName}.${stepFn}(1)" class="ca-link-action">Nächste →</button>
                    </div>
                </div>
            </section>
        `;
    }

    function renderFooterNav(nextNum, nextTitle) {
        if (!nextNum) {
            return `
                <div class="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-white/[0.06]">
                    <div class="text-xs kl-muted">
                        <span class="font-semibold kl-heading">Kurs abgeschlossen:</span> Spielen → Modellieren → Gestalten
                    </div>
                    <button type="button" onclick="openLessonPage(1)" class="g3-action-btn px-4 py-2 rounded-full text-xs font-medium">
                        ↺ Zurück zu Sitzung 1
                    </button>
                </div>
            `;
        }
        return `
            <div class="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-white/[0.06]">
                <div class="text-xs kl-muted">
                    <span class="font-semibold kl-heading">Nächstes Mal (Sitzung 0${nextNum}):</span> ${nextTitle}
                </div>
                <button type="button" onclick="openLessonPage(${nextNum})" class="g3-action-btn px-4 py-2 rounded-full text-xs font-medium">
                    Weiter zu Sitzung ${nextNum} →
                </button>
            </div>
        `;
    }

    // ------------------------------------------------------------------------
    // DIREKTSPRÜNGE IN WEBSITE-BEREICHE
    // ------------------------------------------------------------------------
    function openGameMode(modeId) {
        if (typeof window.navigateTo === 'function') window.navigateTo('game');
        if (typeof state !== 'undefined' && state.currentPage !== 'game') return;
        if (window.BlinkGameHub && typeof window.BlinkGameHub.selectMode === 'function') {
            setTimeout(() => { if (typeof state === 'undefined' || state.currentPage === 'game') window.BlinkGameHub.selectMode(modeId); }, 50);
        } else if (typeof window.setGameSubTab === 'function') {
            setTimeout(() => { if (typeof state === 'undefined' || state.currentPage === 'game') window.setGameSubTab(modeId === 'cluster-arena' ? 'arena' : modeId); }, 50);
        }
    }

    function openBasicModel(viewTab) {
        if (typeof window.navigateTo === 'function') window.navigateTo('basic-model');
        if (typeof state !== 'undefined' && state.currentPage !== 'basic-model') return;
        if (viewTab === 'graph' && typeof window.set2DSubView === 'function') {
            setTimeout(() => { if (typeof state === 'undefined' || state.currentPage === 'basic-model') window.set2DSubView('ring'); }, 80);
        } else if (viewTab && typeof window.set2DSubView === 'function') {
            setTimeout(() => { if (typeof state === 'undefined' || state.currentPage === 'basic-model') window.set2DSubView(viewTab); }, 80);
        }
    }

    function openAdvancedModel(structMode) {
        if (typeof window.navigateTo === 'function') window.navigateTo('advanced-model');
        if (typeof state !== 'undefined' && state.currentPage !== 'advanced-model') return;
        if (structMode && typeof window.setAdvStructureMode === 'function') {
            setTimeout(() => { if (typeof state === 'undefined' || state.currentPage === 'advanced-model') window.setAdvStructureMode(structMode); }, 100);
        }
    }

    function openLab(subTab = 'phase') {
        if (typeof window.navigateTo === 'function') window.navigateTo('lab');
        if (typeof state !== 'undefined' && state.currentPage !== 'lab') return;
        if (typeof window.setLabSubTab === 'function') {
            setTimeout(() => { if (typeof state === 'undefined' || state.currentPage === 'lab') window.setLabSubTab(subTab); }, 60);
        }
    }

    // ------------------------------------------------------------------------
    // SUPABASE LIVE-ABGABEN & ISOLIERTES ADMIN-BOARD (PRO SITZUNG 2–8)
    // ------------------------------------------------------------------------
    function getClient() {
        return (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getClient === 'function')
            ? window.BlinkCloudAuth.getClient()
            : null;
    }

    function isLoggedIn() {
        return Boolean(
            window.BlinkCloudAuth &&
            typeof window.BlinkCloudAuth.isLoggedIn === 'function' &&
            window.BlinkCloudAuth.isLoggedIn()
        );
    }

    function getGuestName() {
        try {
            return String(localStorage.getItem(GUEST_NAME_KEY) || '').trim().slice(0, 40);
        } catch (e) {
            return '';
        }
    }

    function setGuestName(val) {
        const clean = String(val || '').trim().slice(0, 40);
        try { localStorage.setItem(GUEST_NAME_KEY, clean); } catch (e) {}
    }

    function getAuthorLabel() {
        const u = (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getUsername === 'function')
            ? String(window.BlinkCloudAuth.getUsername() || '').trim()
            : '';
        if (u) return u;
        const guest = getGuestName();
        if (guest) return guest;
        if (typeof playerProfileState !== 'undefined' && playerProfileState && playerProfileState.name) {
            const pName = String(playerProfileState.name).trim();
            if (pName) return pName;
        }
        return 'Gast';
    }

    // Wird NUR angezeigt, wenn kein Konto eingeloggt ist
    function renderGuestNameBar() {
        if (isLoggedIn()) return '';
        const cur = getGuestName();
        return `
            <div class="l1-inner px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div class="text-xs kl-muted">
                    <span class="font-medium kl-heading">Dein Name für Abgaben</span>
                    <span class="hidden sm:inline"> · wird im Kurs-Board neben deinen Antworten angezeigt</span>
                </div>
                <input type="text" maxlength="40" value="${esc(cur)}"
                    oninput="window.BlinkLessonShared.setGuestName(this.value)"
                    placeholder="Vorname oder Kürzel…"
                    class="w-48 px-3 py-1.5 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">
            </div>
        `;
    }

    function isAdminView() {
        if (window.BlinkCourseAccess && typeof window.BlinkCourseAccess.isAdmin === 'function') {
            if (!window.BlinkCourseAccess.isAdmin()) return false;
            if (typeof window.BlinkCourseAccess.isRestrictedNow === 'function' && window.BlinkCourseAccess.isRestrictedNow()) {
                return false;
            }
            return true;
        }
        const u = (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getUsername === 'function')
            ? String(window.BlinkCloudAuth.getUsername() || '').trim().toLowerCase()
            : '';
        return Boolean(u && ADMIN_ACCOUNTS.has(u));
    }

    function copySetupSQL() {
        const sql = `create table if not exists public.blink_lesson_submissions (\n  id bigserial primary key,\n  lesson_num int not null default 1,\n  kind text not null check (kind in ('observation', 'question')),\n  author text not null default 'Gast',\n  content text not null,\n  created_at timestamptz not null default now()\n);\n\nalter table public.blink_lesson_submissions enable row level security;\n\ncreate policy "Anyone can insert lesson submissions"\n  on public.blink_lesson_submissions for insert\n  to anon, authenticated with check (true);\n\ncreate policy "Authenticated can read lesson submissions"\n  on public.blink_lesson_submissions for select\n  to anon, authenticated using (true);\n\ncreate policy "Authenticated can delete lesson submissions"\n  on public.blink_lesson_submissions for delete\n  to authenticated using (true);\n\nalter publication supabase_realtime add table public.blink_lesson_submissions;`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(sql).then(() => {
                toast('Supabase-SQL in die Zwischenablage kopiert!', 'success');
            }).catch(() => {});
        }
    }

    function createSubmissionController(lessonNum, labels = {}) {
        const obsLabel = labels.obsLabel || 'Beobachtungen';
        const qLabel = labels.qLabel || 'Fragen & Ideen';
        const hostId = `l${lessonNum}-admin-board-host`;
        const board = {
            attempted: false,
            loaded: false,
            loading: false,
            tableMissing: false,
            tab: 'observation',
            items: [],
            channel: null
        };

        async function submit(kind, content) {
            const clean = String(content || '').trim();
            if (!clean) return { ok: false, reason: 'empty' };
            const client = getClient();
            if (!client) return { ok: false, reason: 'no-client' };
            try {
                const { data, error } = await client
                    .from(SUBMISSIONS_TABLE)
                    .insert({
                        lesson_num: lessonNum,
                        kind: kind === 'question' ? 'question' : 'observation',
                        author: getAuthorLabel().slice(0, 40),
                        content: clean.slice(0, 1400)
                    })
                    .select('id, lesson_num, kind, author, content, created_at')
                    .maybeSingle();
                if (error) {
                    const msg = String(error.message || '');
                    if (error.code === '42P01' || error.code === 'PGRST205' || msg.includes('does not exist') || msg.includes('schema cache') || msg.includes('Could not find the table')) {
                        board.tableMissing = true;
                        updateBoardOnly();
                    }
                    return { ok: false, reason: msg || 'error' };
                }
                if (data) {
                    board.items = [data, ...board.items.filter(x => String(x.id) !== String(data.id))];
                    updateBoardOnly();
                }
                return { ok: true, row: data };
            } catch (e) {
                return { ok: false, reason: 'exception' };
            }
        }

        function renderBoardHtml(apiName) {
            if (!isAdminView()) return '';
            const obsList = board.items.filter(x => x.kind === 'observation');
            const qList = board.items.filter(x => x.kind === 'question');
            const activeList = board.tab === 'question' ? qList : obsList;
            return `
                <div class="l1-inner l1-inner-accent p-5 space-y-4 mt-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-semibold kl-heading">Admin · Eingereichte Antworten (Sitzung 0${lessonNum})</span>
                            <span class="g3-live-badge">Live</span>
                        </div>
                        <div class="flex items-center gap-2">
                            ${activeList.length > 0 ? `<button type="button" onclick="window.${apiName}.copyAdminBoard()" class="ca-link-action">Kopieren</button>` : ''}
                            <button type="button" onclick="window.${apiName}.refreshAdminBoard()" class="g3-action-btn px-3 py-1 rounded-full text-[11px] font-medium">
                                ${board.loading ? 'Lädt…' : '↻ Aktualisieren'}
                            </button>
                        </div>
                    </div>

                    ${board.tableMissing ? `
                        <div class="p-3.5 rounded-xl bg-black/15 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <span class="kl-muted">Die Supabase-Tabelle <code class="mono kl-heading">blink_lesson_submissions</code> muss einmalig angelegt werden.</span>
                            <button type="button" onclick="window.BlinkLessonShared.copySetupSQL()" class="modal-pill-cta px-3.5 py-1.5 rounded-full text-[11px] font-semibold">SQL kopieren</button>
                        </div>
                    ` : `
                        <div class="g3-seg-rail">
                            <button type="button" onclick="window.${apiName}.setAdminTab('observation')"
                                class="g3-seg-btn ${board.tab === 'observation' ? 'is-active' : ''}">
                                ${esc(obsLabel)} (${obsList.length})
                            </button>
                            <button type="button" onclick="window.${apiName}.setAdminTab('question')"
                                class="g3-seg-btn ${board.tab === 'question' ? 'is-active' : ''}">
                                ${esc(qLabel)} (${qList.length})
                            </button>
                        </div>

                        ${activeList.length === 0 ? `
                            <div class="text-xs kl-muted text-center py-4">
                                Noch keine Einträge in „${esc(board.tab === 'question' ? qLabel : obsLabel)}“ eingegangen.
                            </div>
                        ` : `
                            <div class="space-y-2 max-h-80 overflow-y-auto pr-1">
                                ${activeList.map(it => {
                                    const tStr = it.created_at ? new Date(it.created_at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '';
                                    return `
                                        <div class="p-3 rounded-xl bg-black/15 flex items-start justify-between gap-3 text-xs">
                                            <div class="min-w-0 space-y-1">
                                                <div class="flex items-center gap-2 text-[11px] kl-muted">
                                                    <span class="font-semibold kl-heading">${esc(it.author || 'Gast')}</span>
                                                    ${tStr ? `<span class="mono">${tStr} Uhr</span>` : ''}
                                                </div>
                                                <p class="kl-heading leading-relaxed whitespace-pre-wrap">${esc(it.content)}</p>
                                            </div>
                                            <button type="button" onclick="window.${apiName}.deleteAdminItem('${it.id}')"
                                                class="kl-muted hover:text-rose-400 text-xs shrink-0" title="Eintrag löschen">✕</button>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    `}
                </div>
            `;
        }

        let boundApiName = '';
        function updateBoardOnly() {
            const el = document.getElementById(hostId);
            if (el && boundApiName) {
                el.innerHTML = renderBoardHtml(boundApiName);
            }
        }

        async function fetch(force = false) {
            if (!isAdminView()) return;
            if (board.loading && !force) return;
            board.attempted = true;
            const client = getClient();
            if (!client) return;
            board.loading = true;
            try {
                const { data, error } = await client
                    .from(SUBMISSIONS_TABLE)
                    .select('id, lesson_num, kind, author, content, created_at')
                    .eq('lesson_num', lessonNum)
                    .order('created_at', { ascending: false })
                    .limit(120);
                if (error) {
                    const msg = String(error.message || '');
                    board.tableMissing =
                        error.code === '42P01' ||
                        error.code === 'PGRST205' ||
                        msg.includes('does not exist') ||
                        msg.includes('schema cache') ||
                        msg.includes('Could not find the table');
                } else {
                    board.tableMissing = false;
                    board.items = Array.isArray(data) ? data : [];
                    board.loaded = true;
                }
            } catch (e) {}
            board.loading = false;
            updateBoardOnly();
        }

        function ensureRealtime() {
            if (!isAdminView() || board.channel) return;
            const client = getClient();
            if (!client) return;
            try {
                board.channel = client
                    .channel(`blink-lesson0${lessonNum}-submissions`)
                    .on('postgres_changes', {
                        event: '*',
                        schema: 'public',
                        table: SUBMISSIONS_TABLE,
                        filter: `lesson_num=eq.${lessonNum}`
                    }, () => {
                        fetch(true);
                    })
                    .subscribe();
            } catch (e) {}
        }

        function setTab(t) {
            board.tab = t === 'question' ? 'question' : 'observation';
            playTick();
            updateBoardOnly();
        }

        async function deleteItem(id) {
            if (!isAdminView()) return;
            const client = getClient();
            if (!client) return;
            try {
                const { error } = await client.from(SUBMISSIONS_TABLE).delete().eq('id', id);
                if (!error) {
                    board.items = board.items.filter(x => String(x.id) !== String(id));
                    playTick();
                    updateBoardOnly();
                }
            } catch (e) {}
        }

        function copyActive() {
            const list = board.items.filter(x => x.kind === board.tab);
            if (!list.length) return;
            const text = list.map((it, i) => `${i + 1}. [${it.author}] ${it.content}`).join('\n');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(() => {
                    toast(`${list.length} Einträge kopiert!`, 'success');
                }).catch(() => {});
            }
        }

        function renderHost(apiName) {
            boundApiName = apiName;
            return `<div id="${hostId}">${renderBoardHtml(apiName)}</div>`;
        }

        function onRendered() {
            if (isAdminView()) {
                ensureRealtime();
                if (!board.attempted && !board.loading) {
                    fetch(false);
                }
            }
        }

        return {
            submit,
            fetch,
            setTab,
            deleteItem,
            copyActive,
            renderHost,
            onRendered
        };
    }

    // Cross-Session-Abruf für Sitzung 8 (lädt Forschungsfragen aus S1 & offene Fragen aus S7)
    async function fetchQuestionsByLessons(lessonNums = [1, 7]) {
        const client = getClient();
        if (!client) return { ok: false, items: [], tableMissing: false };
        try {
            const { data, error } = await client
                .from(SUBMISSIONS_TABLE)
                .select('id, lesson_num, kind, author, content, created_at')
                .in('lesson_num', lessonNums)
                .eq('kind', 'question')
                .order('created_at', { ascending: false })
                .limit(120);
            if (error) {
                const msg = String(error.message || '');
                const missing = error.code === '42P01' || error.code === 'PGRST205' || msg.includes('does not exist') || msg.includes('schema cache') || msg.includes('Could not find the table');
                return { ok: false, items: [], tableMissing: missing };
            }
            return { ok: true, items: Array.isArray(data) ? data : [], tableMissing: false };
        } catch (e) {
            return { ok: false, items: [], tableMissing: false };
        }
    }

    function getAllLessonProgress() {
        const summary = [];
        for (let i = 1; i <= 8; i++) {
            const mod = i === 1 ? window.BlinkLesson01 : window.BlinkLessons[i];
            let done = 0, total = i === 8 ? 15 : 25;
            if (mod && typeof mod.getProgress === 'function') {
                const p = mod.getProgress();
                done = p.done || 0;
                total = p.total || total;
            }
            summary.push({ num: i, done, total });
        }
        return summary;
    }

    function isLessonVisible(lessonNum) {
        if (typeof state === 'undefined') return true;
        return state.currentPage === 'lesson' && state.currentLesson === lessonNum && state.lessonSubView === 'session';
    }

    function registerLesson(num, api) {
        window.BlinkLessons[num] = api;
        window[`BlinkLesson0${num}`] = api;
    }

    window.BlinkLessonShared = {
        esc,
        playTick,
        playFeedback,
        toast,
        mod5,
        hamming,
        isMatch,
        isClusterPair,
        isClusterSet,
        vecAddMod5,
        dotMod5,
        crossMod5,
        cardLabel,
        renderMiniBlinkCard,
        renderCodingLegendHTML,
        renderRelationGraphSVG,
        renderHeader,
        renderFiveDots,
        renderChoiceQuizBlock,
        renderFooterNav,
        openGameMode,
        openBasicModel,
        openAdvancedModel,
        openLab,
        isLoggedIn,
        getGuestName,
        setGuestName,
        getAuthorLabel,
        renderGuestNameBar,
        isAdminView,
        copySetupSQL,
        createSubmissionController,
        fetchQuestionsByLessons,
        getAllLessonProgress,
        isLessonVisible,
        registerLesson
    };
})();
