/* ============================================================================
   BLINK KURS — SITZUNG 01 / 08: VORSTELLUNG DES SPIELS & ERSTE MODELLIERUNG
   Ruhiger, einspaltiger Lesefluss · 5 Aufgaben pro interaktiver Sektion (1–5)
   ============================================================================ */
(function initBlinkLesson01() {
    if (window.BlinkLesson01) return;

    const STORAGE_KEY = 'blink_lesson01_state_v3';
    const SUBMISSIONS_TABLE = 'blink_lesson_submissions';
    const ADMIN_ACCOUNTS = new Set(['jarne', 'saranoelle']);

    const adminBoard = {
        attempted: false,
        loaded: false,
        loading: false,
        tableMissing: false,
        tab: 'question', // 'question' | 'observation'
        items: [],
        channel: null
    };

    // 1. MATCH ODER KEIN MATCH (1–5)
    const MATCH_QUIZ = [
        { a: [2, 1, 1], b: [2, 3, 0], answer: 'match',   explain: 'Match über die Anzahl: Beide Karten zeigen genau 2 Symbole (x₁ = 2).' },
        { a: [2, 1, 1], b: [4, 2, 5], answer: 'nomatch', explain: 'Kein Match: Anzahl (2 ≠ 4), Farbe (Rot ≠ Grün) und Symbol (Dreieck ≠ Blitz) sind alle verschieden.' },
        { a: [3, 3, 3], b: [1, 3, 4], answer: 'match',   explain: 'Match über die Farbe: Beide Karten sind Blau (x₂ = 3).' },
        { a: [0, 4, 0], b: [1, 1, 0], answer: 'match',   explain: 'Match über das Symbol: Beide Karten zeigen Sterne (x₃ = 0).' },
        { a: [1, 2, 2], b: [0, 5, 3], answer: 'nomatch', explain: 'Kein Match: Alle drei Merkmale sind paarweise verschieden.' }
    ];

    // 2. STOCKEN-HAND BAUEN (1–5) — Jeweils genau 3 blockierte Karten unter 6 finden
    const DEADLOCK_SCENARIOS = [
        {
            pileA: [2, 1, 1], // 2× Rot Dreieck
            pileB: [4, 3, 0], // 4× Blau Stern
            pool: [
                { id: 0, card: [1, 2, 3], blocked: true,  why: '1× Grün Mond — passt auf keinen Stapel.' },
                { id: 1, card: [2, 4, 4], blocked: false, why: '2× Gelb Blume matcht über die Anzahl (2×) mit Stapel 1.' },
                { id: 2, card: [3, 4, 5], blocked: true,  why: '3× Gelb Blitz — komplett verschieden.' },
                { id: 3, card: [1, 3, 2], blocked: false, why: '1× Blau Tropfen matcht über die Farbe (Blau) mit Stapel 2.' },
                { id: 4, card: [0, 5, 2], blocked: true,  why: '5× Grau Tropfen — komplett verschieden.' },
                { id: 5, card: [3, 2, 0], blocked: false, why: '3× Grün Stern matcht über das Symbol (Stern) mit Stapel 2.' }
            ]
        },
        {
            pileA: [0, 4, 2], // 5× Gelb Tropfen
            pileB: [1, 0, 5], // 1× Braun Blitz
            pool: [
                { id: 0, card: [2, 1, 3], blocked: true,  why: '2× Rot Mond — passt auf keinen Stapel.' },
                { id: 1, card: [0, 3, 4], blocked: false, why: '5× Blau Blume matcht über die Anzahl (5×) mit Stapel 1.' },
                { id: 2, card: [3, 2, 0], blocked: true,  why: '3× Grün Stern — komplett verschieden.' },
                { id: 3, card: [4, 0, 1], blocked: false, why: '4× Braun Dreieck matcht über die Farbe (Braun) mit Stapel 2.' },
                { id: 4, card: [4, 5, 4], blocked: true,  why: '4× Grau Blume — komplett verschieden.' },
                { id: 5, card: [2, 3, 5], blocked: false, why: '2× Blau Blitz matcht über das Symbol (Blitz) mit Stapel 2.' }
            ]
        },
        {
            pileA: [3, 2, 4], // 3× Grün Blume
            pileB: [2, 5, 3], // 2× Grau Mond
            pool: [
                { id: 0, card: [1, 0, 0], blocked: true,  why: '1× Braun Stern — passt auf keinen Stapel.' },
                { id: 1, card: [3, 1, 1], blocked: false, why: '3× Rot Dreieck matcht über die Anzahl (3×) mit Stapel 1.' },
                { id: 2, card: [0, 3, 5], blocked: true,  why: '5× Blau Blitz — komplett verschieden.' },
                { id: 3, card: [4, 5, 2], blocked: false, why: '4× Grau Tropfen matcht über die Farbe (Grau) mit Stapel 2.' },
                { id: 4, card: [4, 1, 2], blocked: true,  why: '4× Rot Tropfen — komplett verschieden.' },
                { id: 5, card: [1, 4, 4], blocked: false, why: '1× Gelb Blume matcht über das Symbol (Blume) mit Stapel 1.' }
            ]
        },
        {
            pileA: [1, 1, 0], // 1× Rot Stern
            pileB: [3, 4, 2], // 3× Gelb Tropfen
            pool: [
                { id: 0, card: [0, 2, 5], blocked: true,  why: '5× Grün Blitz — passt auf keinen Stapel.' },
                { id: 1, card: [1, 5, 3], blocked: false, why: '1× Grau Mond matcht über die Anzahl (1×) mit Stapel 1.' },
                { id: 2, card: [2, 0, 3], blocked: true,  why: '2× Braun Mond — komplett verschieden.' },
                { id: 3, card: [4, 4, 1], blocked: false, why: '4× Gelb Dreieck matcht über die Farbe (Gelb) mit Stapel 2.' },
                { id: 4, card: [4, 3, 4], blocked: true,  why: '4× Blau Blume — komplett verschieden.' },
                { id: 5, card: [2, 5, 2], blocked: false, why: '2× Grau Tropfen matcht über das Symbol (Tropfen) mit Stapel 2.' }
            ]
        },
        {
            pileA: [0, 3, 1], // 5× Blau Dreieck
            pileB: [2, 3, 4], // 2× Blau Blume (beide Blau!)
            pool: [
                { id: 0, card: [1, 0, 2], blocked: true,  why: '1× Braun Tropfen — passt auf keinen Stapel.' },
                { id: 1, card: [0, 1, 5], blocked: false, why: '5× Rot Blitz matcht über die Anzahl (5×) mit Stapel 1.' },
                { id: 2, card: [3, 5, 0], blocked: true,  why: '3× Grau Stern — komplett verschieden.' },
                { id: 3, card: [4, 3, 3], blocked: false, why: '4× Blau Mond matcht über die Farbe (Blau) sogar mit beiden Stapeln!' },
                { id: 4, card: [4, 2, 5], blocked: true,  why: '4× Grün Blitz — komplett verschieden.' },
                { id: 5, card: [3, 1, 4], blocked: false, why: '3× Rot Blume matcht über das Symbol (Blume) mit Stapel 2.' }
            ]
        }
    ];

    // 3. KOMBINATORIK & DECK-ZÄHLEN (1–5: Einstieg → Profi)
    const COMBO_QUIZ = [
        {
            tag: 'Einstieg',
            prompt: 'Wie viele verschiedene Karten sind bei 5 Anzahlen, 6 Farben und 6 Symbolen theoretisch möglich?',
            options: ['60', '125', '180', '216'],
            answer: '180',
            explain: 'Genau: 5 · 6 · 6 = 180 mögliche Kombinationen. Das echte Blink-Deck wählt davon genau ein Drittel (60 Karten) aus.'
        },
        {
            tag: 'Grundlagen',
            prompt: 'Wie viele der 180 theoretisch möglichen Karten haben die Farbe Rot (x₂ = 1)?',
            options: ['10', '25', '30', '36'],
            answer: '30',
            explain: 'Richtig! Die Farbe ist fest (1 Möglichkeit), dazu gibt es 5 Anzahlen und 6 Symbole → 5 · 1 · 6 = 30 rote Karten.'
        },
        {
            tag: 'Mittel',
            prompt: 'Wie viele der 180 Karten matchen gar nicht mit „2× Rot Dreieck“ (alle 3 Merkmale verschieden)?',
            options: ['60', '80', '100', '120'],
            answer: '100',
            explain: 'Stark! Es bleiben 4 andere Anzahlen · 5 andere Farben · 5 andere Symbole = 4 · 5 · 5 = 100 Nicht-Matches.'
        },
        {
            tag: 'Mittel',
            prompt: 'Wie viele andere Karten (ohne die Karte selbst) matchen im 180er-Raum mit „2× Rot Dreieck“?',
            options: ['79', '80', '99', '100'],
            answer: '79',
            explain: 'Exakt! Von 180 Karten sind 100 Nicht-Matches und 1 die Karte selbst → 180 − 100 − 1 = 79 passende Partnerkarten.'
        },
        {
            tag: 'Profi',
            prompt: 'Profi-Aufgabe: Wie viele der 180 Karten stimmen mit „2× Rot Dreieck“ in exakt EINEM Merkmal überein?',
            options: ['45', '55', '65', '79'],
            answer: '65',
            explain: 'Brillant! Nur Anzahl gleich: 1·5·5 = 25 · Nur Farbe gleich: 4·1·5 = 20 · Nur Symbol gleich: 4·5·1 = 20 → 25 + 20 + 20 = 65!'
        }
    ];

    // 4. KARTE → TUPEL ÜBERSETZEN (1–5)
    const TUPEL_ENCODE_TASKS = [
        { card: [2, 1, 1], hint: 'Tipp: Lies Anzahl, Farbe und Symbol der Reihe nach ab.' },
        { card: [3, 3, 3], hint: 'Folie-10-Klassiker: 3 blaue Monde!' },
        { card: [4, 4, 4], hint: 'Alle drei Koordinaten liegen wieder auf derselben Ziffer.' },
        { card: [0, 2, 3], hint: 'Achtung Falle bei 5 Symbolen: x₁ startet bei 0!' },
        { card: [0, 5, 5], hint: 'Letzte Farbe & letztes Symbol — und wieder 5×!' }
    ];

    // 5. PROFI-FRAGEN: MENGE VS. TUPEL & STRUKTUR (1–5)
    const PROFI_QUIZ = [
        {
            tag: 'Menge vs. Tupel',
            prompt: 'Wie viele verschiedene Blink-Karten aus dem 180er-Raum werden auf dieselbe Menge {1, 2, 3} abgebildet?',
            options: [
                { id: '1', text: '1 Karte' },
                { id: '3', text: '3 Karten' },
                { id: '6', text: '6 Karten' },
                { id: '9', text: '9 Karten' }
            ],
            answer: '6',
            explain: 'Genau! Alle 3! = 3 · 2 · 1 = 6 Anordnungen (Permutationen) von 1, 2 und 3 sind gültige Blink-Karten — die Menge {1, 2, 3} wirft sie alle zusammen.'
        },
        {
            tag: 'Profi · Doppelte',
            prompt: 'Wie viele verschiedene Blink-Karten landen auf der 2-elementigen Menge {2, 4}?',
            options: [
                { id: '2', text: '2 Karten' },
                { id: '4', text: '4 Karten' },
                { id: '6', text: '6 Karten' },
                { id: '8', text: '8 Karten' }
            ],
            answer: '6',
            explain: 'Stark! Entweder kommt die 2 doppelt vor ((2,2,4), (2,4,2), (4,2,2)) oder die 4 doppelt ((4,4,2), (4,2,4), (2,4,4)) → 3 + 3 = 6 Karten!'
        },
        {
            tag: 'Profi · Randfalle',
            prompt: 'Achtung Falle! Wie viele verschiedene Blink-Karten im 180er-Raum landen auf der Menge {0, 5}?',
            options: [
                { id: '0', text: '0 Karten' },
                { id: '2', text: '2 Karten' },
                { id: '3', text: '3 Karten' },
                { id: '6', text: '6 Karten' }
            ],
            answer: '3',
            explain: 'Meisterhaft erkannt! Da x₁ ∈ {0,1,2,3,4} niemals 5 sein kann, MUSS x₁ = 0 sein. Für (x₂, x₃) bleiben nur (0,5), (5,0) und (5,5) → genau 3 Karten!'
        },
        {
            tag: 'Symmetrie',
            prompt: 'Gibt es im vollen 180er-Raum „bessere“ Karten mit mehr möglichen Matches als andere?',
            options: [
                { id: 'equal',  text: 'Nein — alle Karten haben gleich viele Matches.' },
                { id: 'more5',  text: 'Ja — Karten mit 5 Symbolen haben mehr Matches.' },
                { id: 'red',    text: 'Ja — rote und blaue Karten haben mehr Matches.' },
                { id: 'triple', text: 'Ja — Karten mit gleichen Ziffern haben weniger Matches.' }
            ],
            answer: 'equal',
            explain: 'Richtig! Im 180er-Raum ist jede Karte vollkommen symmetrisch (je 79 Matches). In Sitzung 2 prüfen wir, ob das im 60er-Deck auch noch gilt!'
        },
        {
            tag: 'Profi · Ausblick',
            prompt: 'Wie viele Karten kann man im 180er-Raum höchstens auswählen, sodass KEINE zwei miteinander matchen?',
            options: [
                { id: '3',  text: 'Höchstens 3 Karten' },
                { id: '5',  text: 'Höchstens 5 Karten' },
                { id: '6',  text: 'Höchstens 6 Karten' },
                { id: '12', text: 'Höchstens 12 Karten' }
            ],
            answer: '5',
            explain: 'Volltreffer (Schubfachprinzip)! Da es nur 5 verschiedene Anzahlen gibt, müssen unter 6 Karten mindestens zwei dieselbe Anzahl teilen → Maximum ist 5 (genau das nennen wir in Sitzung 4 ein „Cluster“!).'
        }
    ];

    const DEFAULT_STATE = {
        matchIdx: 0,
        matchAnswers: {},
        deadlockIdx: 0,
        deadlockPicks: { 0: [], 1: [], 2: [], 3: [], 4: [] },
        deadlockChecked: {},
        comboIdx: 0,
        comboAnswers: {},
        labCard: [3, 3, 3],
        encodeIdx: 0,
        encodeInputs: { 0: [1, 0, 0], 1: [1, 0, 0], 2: [1, 0, 0], 3: [1, 0, 0], 4: [1, 0, 0] },
        encodeStatus: {},
        profiIdx: 0,
        profiAnswers: {},
        notes: { speed: '', lastSentAt: null },
        questions: []
    };

    let l1 = loadState();

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                const mergedPicks = { 0: [], 1: [], 2: [], 3: [], 4: [], ...(p.deadlockPicks || {}) };
                const mergedEnc = { 0: [1, 0, 0], 1: [1, 0, 0], 2: [1, 0, 0], 3: [1, 0, 0], 4: [1, 0, 0], ...(p.encodeInputs || {}) };
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    deadlockPicks: mergedPicks,
                    encodeInputs: mergedEnc,
                    labCard: Array.isArray(p.labCard) && p.labCard.length === 3 ? p.labCard : [3, 3, 3],
                    notes: { ...DEFAULT_STATE.notes, ...(p.notes || {}) },
                    questions: Array.isArray(p.questions) ? p.questions : []
                };
            }
        } catch (e) {}
        return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }

    function saveState() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(l1)); } catch (e) {}
    }

    function esc(s) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(s);
        return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function renderMiniBlinkCard(card, widthCls = 'w-[106px] sm:w-[118px]', hideCoords = false) {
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

    function renderCodingLegendHTML() {
        const xCells = ['5×', '1×', '2×', '3×', '4×', '—'];
        const yCells = typeof PALETTE_Y !== 'undefined'
            ? PALETTE_Y.map(p => `
                <div class="l1-ct-cell">
                    <span class="l1-ct-swatch" style="background:${p.hex}"></span>
                    <span class="l1-ct-lbl">${p.name}</span>
                </div>
            `)
            : ['0', '1', '2', '3', '4', '5'].map(v => `<div class="l1-ct-cell">${v}</div>`);

        const zCells = typeof PALETTE_Z !== 'undefined'
            ? PALETTE_Z.map((p, i) => {
                const symSvg = typeof getSymbolInnerSVG === 'function'
                    ? `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0" style="overflow:visible">${getSymbolInnerSVG(i, 'currentColor', 'none', 0.9)}</svg>`
                    : '';
                return `
                    <div class="l1-ct-cell">
                        <span class="l1-ct-sym">${symSvg}</span>
                        <span class="l1-ct-lbl">${p.name}</span>
                    </div>
                `;
            })
            : ['0', '1', '2', '3', '4', '5'].map(v => `<div class="l1-ct-cell">${v}</div>`);

        return `
            <div class="l1-ct-wrap">
                <div class="l1-ct-grid l1-ct-head">
                    <div class="l1-ct-rowlabel">Code</div>
                    ${[0, 1, 2, 3, 4, 5].map(n => `<div class="l1-ct-num mono">${n}</div>`).join('')}
                </div>
                <div class="l1-ct-grid">
                    <div class="l1-ct-rowlabel"><span>x₁</span> Anzahl</div>
                    ${xCells.map(v => `<div class="l1-ct-cell"><span class="l1-ct-val mono ${v === '—' ? 'opacity-35' : ''}">${v}</span></div>`).join('')}
                </div>
                <div class="l1-ct-grid">
                    <div class="l1-ct-rowlabel"><span>x₂</span> Farbe</div>
                    ${yCells.join('')}
                </div>
                <div class="l1-ct-grid">
                    <div class="l1-ct-rowlabel"><span>x₃</span> Symbol</div>
                    ${zCells.join('')}
                </div>
            </div>
        `;
    }

    function isDeadlockIdxSolved(idx) {
        const picks = l1.deadlockPicks[idx] || [];
        if (picks.length !== 3 || !l1.deadlockChecked[idx]) return false;
        const sc = DEADLOCK_SCENARIOS[idx];
        return Boolean(sc && picks.every(id => sc.pool[id]?.blocked));
    }

    function getProgress() {
        let solved = 0;
        solved += MATCH_QUIZ.filter((q, i) => l1.matchAnswers[i] === q.answer).length;
        solved += DEADLOCK_SCENARIOS.filter((_, i) => isDeadlockIdxSolved(i)).length;
        solved += COMBO_QUIZ.filter((q, i) => l1.comboAnswers[i] === q.answer).length;
        solved += TUPEL_ENCODE_TASKS.filter((_, i) => l1.encodeStatus[i] === 'ok').length;
        solved += PROFI_QUIZ.filter((q, i) => l1.profiAnswers[i] === q.answer).length;
        return { done: solved, total: 25 };
    }

    function renderFiveDots(count, activeIdx, statusFn, onclickName) {
        return `
            <div class="flex items-center gap-1.5">
                ${Array.from({ length: count }, (_, i) => {
                    const st = statusFn(i); // 'ok' | 'bad' | ''
                    return `<button type="button" onclick="window.BlinkLesson01.${onclickName}(${i})"
                        class="l1-dot ${i === activeIdx ? 'is-cur' : ''} ${st ? `is-${st}` : ''}"
                        title="Aufgabe ${i + 1}">${i + 1}</button>`;
                }).join('')}
            </div>
        `;
    }

    // ------------------------------------------------------------------------
    // AKTIONEN
    // ------------------------------------------------------------------------
    function selectMatchIdx(i) { l1.matchIdx = i; playTick(); saveState(); renderIntoHost(); }
    function stepMatch(d) { l1.matchIdx = (l1.matchIdx + d + 5) % 5; playTick(); saveState(); renderIntoHost(); }
    function answerMatch(i, choice) {
        l1.matchAnswers[i] = choice;
        playFeedback(MATCH_QUIZ[i]?.answer === choice);
        saveState();
        renderIntoHost();
    }

    function selectDeadlockIdx(i) { l1.deadlockIdx = i; playTick(); saveState(); renderIntoHost(); }
    function toggleDeadlockPick(cardId) {
        const idx = l1.deadlockIdx;
        if (!Array.isArray(l1.deadlockPicks[idx])) l1.deadlockPicks[idx] = [];
        l1.deadlockChecked[idx] = false;
        const arr = l1.deadlockPicks[idx];
        const pos = arr.indexOf(cardId);
        if (pos >= 0) arr.splice(pos, 1);
        else if (arr.length < 3) arr.push(cardId);
        playTick();
        saveState();
        renderIntoHost();
    }
    function checkDeadlockPicks() {
        const idx = l1.deadlockIdx;
        if ((l1.deadlockPicks[idx] || []).length !== 3) return;
        l1.deadlockChecked[idx] = true;
        playFeedback(isDeadlockIdxSolved(idx), true);
        saveState();
        renderIntoHost();
    }

    function selectComboIdx(i) { l1.comboIdx = i; playTick(); saveState(); renderIntoHost(); }
    function stepCombo(d) { l1.comboIdx = (l1.comboIdx + d + 5) % 5; playTick(); saveState(); renderIntoHost(); }
    function answerCombo(i, val) {
        l1.comboAnswers[i] = val;
        playFeedback(COMBO_QUIZ[i]?.answer === val, true);
        saveState();
        renderIntoHost();
    }

    function setLabCoord(axis, val) {
        l1.labCard[axis] = Number(val);
        playTick();
        saveState();
        renderIntoHost();
    }

    function selectEncodeIdx(i) { l1.encodeIdx = i; playTick(); saveState(); renderIntoHost(); }
    function stepEncode(d) { l1.encodeIdx = (l1.encodeIdx + d + 5) % 5; playTick(); saveState(); renderIntoHost(); }
    function setEncodeCoord(axis, val) {
        const idx = l1.encodeIdx;
        if (!Array.isArray(l1.encodeInputs[idx])) l1.encodeInputs[idx] = [1, 0, 0];
        l1.encodeInputs[idx][axis] = Number(val);
        if (l1.encodeStatus[idx] === 'wrong') l1.encodeStatus[idx] = null;
        playTick();
        saveState();
        renderIntoHost();
    }
    function checkEncodeAnswer() {
        const idx = l1.encodeIdx;
        const task = TUPEL_ENCODE_TASKS[idx];
        const cur = l1.encodeInputs[idx] || [1, 0, 0];
        const ok = task && task.card[0] === cur[0] && task.card[1] === cur[1] && task.card[2] === cur[2];
        l1.encodeStatus[idx] = ok ? 'ok' : 'wrong';
        playFeedback(ok, true);
        saveState();
        renderIntoHost();
    }

    function selectProfiIdx(i) { l1.profiIdx = i; playTick(); saveState(); renderIntoHost(); }
    function stepProfi(d) { l1.profiIdx = (l1.profiIdx + d + 5) % 5; playTick(); saveState(); renderIntoHost(); }
    function answerProfi(i, val) {
        l1.profiAnswers[i] = val;
        playFeedback(PROFI_QUIZ[i]?.answer === val, true);
        saveState();
        renderIntoHost();
    }

    function updateNote(field, val) { l1.notes[field] = String(val || ''); saveState(); }

    function getClient() {
        return (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getClient === 'function')
            ? window.BlinkCloudAuth.getClient()
            : null;
    }

    function getAuthorLabel() {
        if (window.BlinkLessonShared && typeof window.BlinkLessonShared.getAuthorLabel === 'function') {
            return window.BlinkLessonShared.getAuthorLabel();
        }
        const u = (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getUsername === 'function')
            ? String(window.BlinkCloudAuth.getUsername() || '').trim()
            : '';
        if (u) return u;
        if (typeof playerProfileState !== 'undefined' && playerProfileState && playerProfileState.name) {
            return String(playerProfileState.name).trim();
        }
        return 'Gast';
    }

    function isAdminView() {
        if (window.BlinkCourseAccess && typeof window.BlinkCourseAccess.isAdmin === 'function') {
            if (!window.BlinkCourseAccess.isAdmin()) return false;
            if (typeof window.BlinkCourseAccess.isRestrictedNow === 'function' && window.BlinkCourseAccess.isRestrictedNow()) {
                return false; // In der Schüler-Vorschau ausblenden
            }
            return true;
        }
        const u = (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getUsername === 'function')
            ? String(window.BlinkCloudAuth.getUsername() || '').trim().toLowerCase()
            : '';
        return Boolean(u && ADMIN_ACCOUNTS.has(u));
    }

    async function sendSubmissionToCloud(kind, content) {
        const client = getClient();
        if (!client) return { ok: false, reason: 'no-client' };
        try {
            const { data, error } = await client
                .from(SUBMISSIONS_TABLE)
                .insert({
                    lesson_num: 1,
                    kind,
                    author: getAuthorLabel().slice(0, 40),
                    content: String(content || '').slice(0, 600)
                })
                .select('id, lesson_num, kind, author, content, created_at')
                .single();
            if (error) {
                const msg = String(error.message || '');
                if (error.code === '42P01' || msg.includes('does not exist') || msg.includes('schema cache')) {
                    adminBoard.tableMissing = true;
                }
                return { ok: false, error };
            }
            adminBoard.tableMissing = false;
            if (data && isAdminView()) {
                adminBoard.items = [data, ...adminBoard.items.filter(x => x.id !== data.id)];
            }
            return { ok: true, data };
        } catch (e) {
            return { ok: false, error: e };
        }
    }

    async function submitObservation() {
        const text = String(l1.notes.speed || '').trim();
        if (!text) {
            if (typeof showSonnerToast === 'function') showSonnerToast('Bitte schreibe zuerst eine kurze Beobachtung auf.', 'info');
            return;
        }
        const res = await sendSubmissionToCloud('observation', text);
        if (res.ok) {
            l1.notes.lastSentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        }
        saveState();
        playFeedback(Boolean(res.ok));
        if (typeof showSonnerToast === 'function') {
            showSonnerToast(
                res.ok ? 'Beobachtung an die Kursleitung abgesendet!' : 'Lokal gespeichert (Cloud-Tabelle noch nicht aktiv).',
                res.ok ? 'success' : 'info'
            );
        }
        renderIntoHost();
    }

    async function addResearchQuestion() {
        const inp = document.getElementById('l1-question-input');
        const text = (inp ? inp.value : '').trim();
        if (!text) return;
        const entry = { id: Date.now(), text: text.slice(0, 220), synced: false };
        l1.questions.unshift(entry);
        if (inp) inp.value = '';
        saveState();
        playFeedback(true);
        renderIntoHost();

        const res = await sendSubmissionToCloud('question', entry.text);
        if (res.ok) {
            entry.synced = true;
            saveState();
            if (typeof showSonnerToast === 'function') showSonnerToast('Forschungsfrage an die Kursleitung abgesendet!', 'success');
            renderIntoHost();
        }
    }

    function renderAdminBoardHtml() {
        if (!isAdminView()) return '';
        const obsList = adminBoard.items.filter(x => x.kind === 'observation');
        const qList = adminBoard.items.filter(x => x.kind === 'question');
        const activeList = adminBoard.tab === 'observation' ? obsList : qList;
        return `
            <div class="l1-inner l1-inner-accent p-5 space-y-4 mt-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-semibold kl-heading">Admin · Eingereichte Antworten</span>
                        <span class="g3-live-badge">Live</span>
                    </div>
                    <div class="flex items-center gap-2">
                        ${activeList.length > 0 ? `<button type="button" onclick="window.BlinkLesson01.copyAdminSubmissions()" class="ca-link-action">Kopieren</button>` : ''}
                        <button type="button" onclick="window.BlinkLesson01.refreshAdminBoard()" class="g3-action-btn px-3 py-1 rounded-full text-[11px] font-medium">
                            ${adminBoard.loading ? 'Lädt…' : '↻ Aktualisieren'}
                        </button>
                    </div>
                </div>

                ${adminBoard.tableMissing ? `
                    <div class="p-3.5 rounded-xl bg-black/15 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <span class="kl-muted">Die Supabase-Tabelle <code class="mono kl-heading">blink_lesson_submissions</code> muss einmalig angelegt werden.</span>
                        <button type="button" onclick="window.BlinkLesson01.copySetupSQL()" class="modal-pill-cta px-3.5 py-1.5 rounded-full text-[11px] font-semibold">SQL kopieren</button>
                    </div>
                ` : `
                    <div class="g3-seg-rail">
                        <button type="button" onclick="window.BlinkLesson01.setAdminTab('question')"
                            class="g3-seg-btn ${adminBoard.tab === 'question' ? 'is-active' : ''}">
                            Forschungsfragen (${qList.length})
                        </button>
                        <button type="button" onclick="window.BlinkLesson01.setAdminTab('observation')"
                            class="g3-seg-btn ${adminBoard.tab === 'observation' ? 'is-active' : ''}">
                            Beobachtungen (${obsList.length})
                        </button>
                    </div>

                    ${activeList.length === 0 ? `
                        <div class="text-xs kl-muted text-center py-4">
                            Noch keine ${adminBoard.tab === 'observation' ? 'Beobachtungen' : 'Forschungsfragen'} eingegangen.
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
                                        <button type="button" onclick="window.BlinkLesson01.deleteAdminSubmission('${it.id}')"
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

    function updateAdminBoardOnly() {
        const boardHost = document.getElementById('l1-admin-board-host');
        if (boardHost) {
            boardHost.innerHTML = renderAdminBoardHtml();
        }
    }

    async function fetchAdminSubmissions(force = false) {
        if (!isAdminView()) return;
        if (adminBoard.loading && !force) return;
        adminBoard.attempted = true;
        const client = getClient();
        if (!client) return;
        adminBoard.loading = true;
        try {
            const { data, error } = await client
                .from(SUBMISSIONS_TABLE)
                .select('id, lesson_num, kind, author, content, created_at')
                .eq('lesson_num', 1)
                .order('created_at', { ascending: false })
                .limit(120);
            if (error) {
                const msg = String(error.message || '');
                adminBoard.tableMissing =
                    error.code === '42P01' ||
                    error.code === 'PGRST205' ||
                    msg.includes('does not exist') ||
                    msg.includes('schema cache') ||
                    msg.includes('Could not find the table');
            } else {
                adminBoard.tableMissing = false;
                adminBoard.items = Array.isArray(data) ? data : [];
                adminBoard.loaded = true;
            }
        } catch (e) {}
        adminBoard.loading = false;
        updateAdminBoardOnly();
    }

    function ensureAdminRealtime() {
        if (!isAdminView() || adminBoard.channel) return;
        const client = getClient();
        if (!client) return;
        try {
            adminBoard.channel = client
                .channel('blink-lesson01-submissions')
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: SUBMISSIONS_TABLE,
                    filter: 'lesson_num=eq.1'
                }, () => {
                    fetchAdminSubmissions(true);
                })
                .subscribe();
        } catch (e) {}
    }

    function setAdminTab(tab) {
        adminBoard.tab = tab === 'observation' ? 'observation' : 'question';
        playTick();
        updateAdminBoardOnly();
    }

    async function deleteAdminSubmission(id) {
        if (!isAdminView()) return;
        const client = getClient();
        if (!client) return;
        try {
            const { error } = await client.from(SUBMISSIONS_TABLE).delete().eq('id', id);
            if (!error) {
                adminBoard.items = adminBoard.items.filter(x => String(x.id) !== String(id));
                playTick();
                updateAdminBoardOnly();
            }
        } catch (e) {}
    }

    function copyAdminSubmissions() {
        const list = adminBoard.items.filter(x => x.kind === adminBoard.tab);
        if (list.length === 0) return;
        const text = list.map((it, i) => `${i + 1}. [${it.author}] ${it.content}`).join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                if (typeof showSonnerToast === 'function') showSonnerToast(`${list.length} Einträge kopiert!`, 'success');
            }).catch(() => {});
        }
    }

    function copySetupSQL() {
        const sql = `create table if not exists public.blink_lesson_submissions (\n  id bigserial primary key,\n  lesson_num int not null default 1,\n  kind text not null check (kind in ('observation', 'question')),\n  author text not null default 'Gast',\n  content text not null,\n  created_at timestamptz not null default now()\n);\n\nalter table public.blink_lesson_submissions enable row level security;\n\ncreate policy "Anyone can insert lesson submissions"\n  on public.blink_lesson_submissions for insert\n  to anon, authenticated with check (true);\n\ncreate policy "Authenticated can read lesson submissions"\n  on public.blink_lesson_submissions for select\n  to anon, authenticated using (true);\n\ncreate policy "Authenticated can delete lesson submissions"\n  on public.blink_lesson_submissions for delete\n  to authenticated using (true);\n\nalter publication supabase_realtime add table public.blink_lesson_submissions;`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(sql).then(() => {
                if (typeof showSonnerToast === 'function') showSonnerToast('Supabase-SQL in die Zwischenablage kopiert!', 'success');
            }).catch(() => {});
        }
    }
    function removeResearchQuestion(id) {
        l1.questions = l1.questions.filter(q => q.id !== id);
        playTick();
        saveState();
        renderIntoHost();
    }
    function copyQuestions() {
        if (l1.questions.length === 0) return;
        const text = l1.questions.map((q, i) => `${i + 1}. ${q.text}`).join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                if (typeof showSonnerToast === 'function') showSonnerToast('Forschungsfragen kopiert!', 'success');
            }).catch(() => {});
        }
    }
    function launchBlinkPractice() {
        if (window.BlinkGameHub && typeof window.BlinkGameHub.selectMode === 'function') {
            if (typeof window.navigateTo === 'function') window.navigateTo('game');
            setTimeout(() => window.BlinkGameHub.selectMode('arena'), 40);
        } else if (typeof window.openGameTab === 'function') {
            window.openGameTab('arena');
        }
    }

    function playTick() { if (typeof playSound === 'function') playSound('tick'); }
    function playFeedback(ok, big = false) {
        if (typeof playSound === 'function') playSound(ok ? (big ? 'win' : 'play') : 'error');
    }

    function renderIntoHost() {
        if (typeof state !== 'undefined' && (state.currentPage !== 'lesson' || state.currentLesson !== 1 || state.lessonSubView !== 'session')) {
            return;
        }
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    // ------------------------------------------------------------------------
    // RENDERING (EINSPALTIGER FLUSS · 5×5 AUFGABEN · CUSTOM-DROPDOWNS)
    // ------------------------------------------------------------------------
    function render(container) {
        if (!container) return;

        const prog = getProgress();

        // 1. Match
        const mq = MATCH_QUIZ[l1.matchIdx];
        const mPick = l1.matchAnswers[l1.matchIdx];
        const mSolved = MATCH_QUIZ.filter((q, i) => l1.matchAnswers[i] === q.answer).length;

        // 2. Stocken
        const dlSc = DEADLOCK_SCENARIOS[l1.deadlockIdx];
        const dlPicks = l1.deadlockPicks[l1.deadlockIdx] || [];
        const dlChecked = Boolean(l1.deadlockChecked[l1.deadlockIdx]);
        const dlOk = isDeadlockIdxSolved(l1.deadlockIdx);
        const dlSolved = DEADLOCK_SCENARIOS.filter((_, i) => isDeadlockIdxSolved(i)).length;
        const dlWrongItem = dlChecked && !dlOk
            ? dlPicks.map(id => dlSc.pool[id]).find(it => it && !it.blocked)
            : null;

        // 3. Kombinatorik
        const cq = COMBO_QUIZ[l1.comboIdx];
        const cPick = l1.comboAnswers[l1.comboIdx];
        const cSolved = COMBO_QUIZ.filter((q, i) => l1.comboAnswers[i] === q.answer).length;

        // 4. Menge vs. Tupel Labor + Tupel-Decoder
        const [lx, ly, lz] = l1.labCard;
        const uniqueSet = Array.from(new Set([lx, ly, lz])).sort((a, b) => a - b);
        const lostDuplicates = uniqueSet.length < 3;
        const xLabels = ['0 · 5 Symbole', '1 · 1 Symbol', '2 · 2 Symbole', '3 · 3 Symbole', '4 · 4 Symbole'];
        const yLabels = typeof PALETTE_Y !== 'undefined' ? PALETTE_Y.map((p, i) => `${i} · ${p.name}`) : ['0', '1', '2', '3', '4', '5'];
        const zLabels = typeof PALETTE_Z !== 'undefined' ? PALETTE_Z.map((p, i) => `${i} · ${p.name}`) : ['0', '1', '2', '3', '4', '5'];

        const encTask = TUPEL_ENCODE_TASKS[l1.encodeIdx];
        const encCur = l1.encodeInputs[l1.encodeIdx] || [1, 0, 0];
        const encStat = l1.encodeStatus[l1.encodeIdx];
        const encSolved = TUPEL_ENCODE_TASKS.filter((_, i) => l1.encodeStatus[i] === 'ok').length;

        // 5. Profi-Fragen
        const pq = PROFI_QUIZ[l1.profiIdx];
        const pPick = l1.profiAnswers[l1.profiIdx];
        const pSolved = PROFI_QUIZ.filter((q, i) => l1.profiAnswers[i] === q.answer).length;

        container.innerHTML = `
            <div class="l1-flow max-w-2xl mx-auto space-y-14 pb-8">

                <!-- EINSTIEG -->
                <header class="space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <span class="text-xs font-medium kl-muted">Sitzung 01 · 60 Minuten · Ab Klasse 10</span>
                        <span class="g3-stat-pill ${prog.done === prog.total ? 'is-done' : ''}">
                            Gelöst: ${prog.done} / ${prog.total}
                        </span>
                    </div>
                    <p class="text-[15px] kl-heading leading-relaxed">
                        Lerne <strong>Blink</strong> kennen, untersuche Tempo, Stocken und Kombinatorik und entdecke, warum Spielkarten als <strong>Tupel</strong> statt als Mengen modelliert werden.
                    </p>
                    <div class="pt-1 flex flex-wrap items-center gap-3">
                        <button type="button" onclick="window.BlinkLesson01.launchBlinkPractice()"
                            class="modal-pill-cta px-5 py-2.5 rounded-full text-xs font-semibold transition">
                            ▶ Runde 1: 5 Min Blink spielen
                        </button>
                        <span class="text-xs kl-muted">60 Karten · 5 Anzahlen · 6 Farben · 6 Symbole</span>
                    </div>
                </header>

                <!-- 1. MATCH ODER KEIN MATCH (1–5) -->
                <section class="l1-chapter space-y-5">
                    <div class="space-y-1">
                        <div class="flex items-center justify-between">
                            <span class="l1-step-tag">Aufgabe 1 · Einstieg (${mSolved}/5)</span>
                            ${renderFiveDots(5, l1.matchIdx, i => l1.matchAnswers[i] ? (l1.matchAnswers[i] === MATCH_QUIZ[i].answer ? 'ok' : 'bad') : '', 'selectMatchIdx')}
                        </div>
                        <h3 class="text-lg font-semibold kl-heading">Match oder kein Match?</h3>
                        <p class="text-xs kl-muted">Eine Karte ist ablegbar, wenn sie mit dem Stapel in mindestens einem Merkmal übereinstimmt.</p>
                    </div>

                    <div class="l1-inner p-6 space-y-5">
                        <div class="flex items-center justify-center gap-6 py-2">
                            ${renderMiniBlinkCard(mq.a)}
                            <span class="text-xl font-semibold kl-muted">${mPick ? (mq.answer === 'match' ? '+' : '≠') : '?'}</span>
                            ${renderMiniBlinkCard(mq.b)}
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <button type="button" onclick="window.BlinkLesson01.answerMatch(${l1.matchIdx}, 'match')"
                                class="l1-choice-btn ${mPick === 'match' ? (mq.answer === 'match' ? 'is-correct' : 'is-wrong') : ''}">
                                ✓ Match
                            </button>
                            <button type="button" onclick="window.BlinkLesson01.answerMatch(${l1.matchIdx}, 'nomatch')"
                                class="l1-choice-btn ${mPick === 'nomatch' ? (mq.answer === 'nomatch' ? 'is-correct' : 'is-wrong') : ''}">
                                ✕ Kein Match
                            </button>
                        </div>

                        ${mPick ? `
                            <div class="flex items-center justify-between gap-4 pt-3 border-t border-white/[0.06] text-xs">
                                <span class="${mPick === mq.answer ? 'text-emerald-400' : 'text-rose-400'} leading-relaxed">${mq.explain}</span>
                                <button type="button" onclick="window.BlinkLesson01.stepMatch(1)" class="ca-link-action shrink-0">Nächste →</button>
                            </div>
                        ` : ''}
                    </div>
                </section>

                <!-- 2. STOCKEN-HAND BAUEN (1–5) -->
                <section class="l1-chapter space-y-5">
                    <div class="space-y-1">
                        <div class="flex items-center justify-between">
                            <span class="l1-step-tag">Aufgabe 2 · Stocken konstruieren (${dlSolved}/5)</span>
                            ${renderFiveDots(5, l1.deadlockIdx, i => l1.deadlockChecked[i] ? (isDeadlockIdxSolved(i) ? 'ok' : 'bad') : '', 'selectDeadlockIdx')}
                        </div>
                        <h3 class="text-lg font-semibold kl-heading">Baue eine komplett blockierte Hand</h3>
                        <p class="text-xs kl-muted">Wähle genau <strong>3 der 6 Karten</strong> aus, die auf keinen der beiden Ablagestapel passen.</p>
                    </div>

                    <div class="l1-inner p-6 space-y-6">
                        <div class="flex flex-col items-center gap-2">
                            <span class="text-[11px] kl-muted">Ablagestapel (Szenario ${l1.deadlockIdx + 1} / 5)</span>
                            <div class="flex items-center justify-center gap-5">
                                ${renderMiniBlinkCard(dlSc.pileA, 'w-[96px] sm:w-[106px]')}
                                ${renderMiniBlinkCard(dlSc.pileB, 'w-[96px] sm:w-[106px]')}
                            </div>
                        </div>

                        <div class="space-y-2.5 pt-3 border-t border-white/[0.06]">
                            <span class="text-[11px] kl-muted block text-center">${dlPicks.length} / 3 Karten ausgewählt</span>
                            <div class="grid grid-cols-3 sm:grid-cols-6 gap-2.5 justify-items-center">
                                ${dlSc.pool.map(item => {
                                    const picked = dlPicks.includes(item.id);
                                    const ring = dlChecked && picked
                                        ? (item.blocked ? 'ring-2 ring-emerald-400' : 'ring-2 ring-rose-400')
                                        : (picked ? 'ring-2 ring-cyan-400 -translate-y-1' : 'opacity-80 hover:opacity-100');
                                    return `
                                        <button type="button" onclick="window.BlinkLesson01.toggleDeadlockPick(${item.id})"
                                            class="rounded-xl transition-all duration-150 ${ring}">
                                            ${renderMiniBlinkCard(item.card, 'w-[80px] sm:w-[88px]')}
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div class="text-xs leading-snug max-w-md">
                                ${dlOk
                                    ? '<span class="text-emerald-400 font-medium">✓ Perfekt! Keine deiner 3 Handkarten passt auf einen Stapel — echtes Stocken!</span>'
                                    : (dlWrongItem
                                        ? `<span class="text-rose-400">Noch kein Stocken: ${dlWrongItem.why}</span>`
                                        : '<span class="kl-muted">Schließe zuerst alle Anzahlen, Farben und Symbole der beiden Mittelkarten aus.</span>')}
                            </div>
                            <button type="button" onclick="window.BlinkLesson01.checkDeadlockPicks()"
                                ${dlPicks.length !== 3 ? 'disabled' : ''}
                                class="modal-pill-cta px-4 py-2 rounded-full text-xs font-semibold transition disabled:opacity-40">
                                Hand prüfen
                            </button>
                        </div>
                    </div>
                </section>

                <!-- 3. KOMBINATORIK & DECK-ZÄHLEN (1–5) -->
                <section class="l1-chapter space-y-5">
                    <div class="space-y-1">
                        <div class="flex items-center justify-between">
                            <span class="l1-step-tag">Aufgabe 3 · Kombinatorik (${cSolved}/5)</span>
                            ${renderFiveDots(5, l1.comboIdx, i => l1.comboAnswers[i] ? (l1.comboAnswers[i] === COMBO_QUIZ[i].answer ? 'ok' : 'bad') : '', 'selectComboIdx')}
                        </div>
                        <h3 class="text-lg font-semibold kl-heading">Karten zählen &amp; Matches berechnen</h3>
                        <p class="text-xs kl-muted">Von der Produktregel bis zur Profi-Aufgabe mit exakt einem gemeinsamen Merkmal.</p>
                    </div>

                    <div class="l1-inner p-6 space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-medium kl-muted">Frage ${l1.comboIdx + 1} / 5</span>
                            <span class="g3-stat-pill">${cq.tag}</span>
                        </div>
                        <div class="text-sm font-semibold kl-heading leading-relaxed">${cq.prompt}</div>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            ${cq.options.map(v => `
                                <button type="button" onclick="window.BlinkLesson01.answerCombo(${l1.comboIdx}, '${v}')"
                                    class="l1-choice-btn mono ${cPick === v ? (v === cq.answer ? 'is-correct' : 'is-wrong') : ''}">${v}</button>
                            `).join('')}
                        </div>

                        ${cPick ? `
                            <div class="flex items-center justify-between gap-4 pt-3 border-t border-white/[0.06] text-xs">
                                <span class="${cPick === cq.answer ? 'text-emerald-400' : 'text-rose-400'} leading-relaxed">
                                    ${cPick === cq.answer ? `✓ ${cq.explain}` : 'Noch nicht ganz — zerlege die Aufgabe Schritt für Schritt nach Anzahl, Farbe und Symbol.'}
                                </span>
                                <button type="button" onclick="window.BlinkLesson01.stepCombo(1)" class="ca-link-action shrink-0">Nächste →</button>
                            </div>
                        ` : ''}
                    </div>
                </section>

                <!-- 4. MENGE VS. TUPEL — LIVE-LABOR & TUPEL-DECODER (1–5) -->
                <section class="l1-chapter space-y-5">
                    <div class="space-y-1">
                        <span class="l1-step-tag">Folie 10 · Interaktives Labor</span>
                        <h3 class="text-lg font-semibold kl-heading">Menge vs. Tupel direkt vergleichen</h3>
                        <p class="text-xs kl-muted">Verändere die 3 Merkmale und vergleiche, wann die Mengenschreibweise Informationen verliert.</p>
                    </div>

                    <div class="l1-inner l1-allow-overflow p-6 space-y-5">
                        <div class="flex flex-col sm:flex-row items-center gap-6">
                            ${renderMiniBlinkCard(l1.labCard, 'w-[106px]')}
                            <div class="w-full flex-1 space-y-3">
                                <div class="flex items-center justify-between gap-3 text-xs">
                                    <span class="kl-muted">1. Anzahl (x₁)</span>
                                    <select onchange="window.BlinkLesson01.setLabCoord(0, this.value)" class="fu-select text-xs px-3 py-2 w-44">
                                        ${xLabels.map((lbl, i) => `<option value="${i}" ${lx === i ? 'selected' : ''}>${lbl}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="flex items-center justify-between gap-3 text-xs">
                                    <span class="kl-muted">2. Farbe (x₂)</span>
                                    <select onchange="window.BlinkLesson01.setLabCoord(1, this.value)" class="fu-select text-xs px-3 py-2 w-44">
                                        ${yLabels.map((lbl, i) => `<option value="${i}" ${ly === i ? 'selected' : ''}>${lbl}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="flex items-center justify-between gap-3 text-xs">
                                    <span class="kl-muted">3. Symbol (x₃)</span>
                                    <select onchange="window.BlinkLesson01.setLabCoord(2, this.value)" class="fu-select text-xs px-3 py-2 w-44">
                                        ${zLabels.map((lbl, i) => `<option value="${i}" ${lz === i ? 'selected' : ''}>${lbl}</option>`).join('')}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.06]">
                            <div class="p-3.5 rounded-xl bg-black/15 space-y-1">
                                <div class="text-[11px] kl-muted">Als Menge</div>
                                <div class="text-base font-semibold mono kl-heading">
                                    {${lx}, ${ly}, ${lz}}${lostDuplicates ? ` = {${uniqueSet.join(', ')}}` : ''}
                                </div>
                                <div class="text-[11.5px] ${lostDuplicates ? 'text-rose-400' : 'kl-muted'}">
                                    ${lostDuplicates ? '✕ Doppelte fallen weg — nicht eindeutig!' : '✕ Reihenfolge geht verloren!'}
                                </div>
                            </div>
                            <div class="p-3.5 rounded-xl l1-inner-accent space-y-1">
                                <div class="text-[11px] text-cyan-400">Als Tupel (Anzahl, Farbe, Symbol)</div>
                                <div class="text-base font-semibold mono kl-heading">(${lx}, ${ly}, ${lz})</div>
                                <div class="text-[11.5px] text-emerald-400">✓ Feste Position — immer eindeutig.</div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 4: KARTE IN TUPEL ÜBERSETZEN (1–5) -->
                <section class="l1-chapter space-y-5">
                    <div class="space-y-1">
                        <div class="flex items-center justify-between">
                            <span class="l1-step-tag">Aufgabe 4 · Karte → Tupel (${encSolved}/5)</span>
                            ${renderFiveDots(5, l1.encodeIdx, i => l1.encodeStatus[i] === 'ok' ? 'ok' : (l1.encodeStatus[i] === 'wrong' ? 'bad' : ''), 'selectEncodeIdx')}
                        </div>
                        <h3 class="text-lg font-semibold kl-heading">Übersetze die Karte in das Tupel (x₁, x₂, x₃)</h3>
                        <p class="text-xs kl-muted">${encTask.hint}</p>
                    </div>

                    <div class="l1-inner l1-allow-overflow p-6 space-y-5">
                        ${renderCodingLegendHTML()}

                        <div class="flex flex-col sm:flex-row items-center gap-6">
                            ${renderMiniBlinkCard(encTask.card, 'w-[106px]', true)}
                            <div class="w-full flex-1 space-y-3">
                                <div class="flex items-center justify-between gap-3 text-xs">
                                    <span class="kl-muted">x₁ (Anzahl)</span>
                                    <select onchange="window.BlinkLesson01.setEncodeCoord(0, this.value)" class="fu-select mono text-xs px-3 py-2 w-40">
                                        ${[0, 1, 2, 3, 4].map(v => `<option value="${v}" ${encCur[0] === v ? 'selected' : ''}>${v}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="flex items-center justify-between gap-3 text-xs">
                                    <span class="kl-muted">x₂ (Farbe)</span>
                                    <select onchange="window.BlinkLesson01.setEncodeCoord(1, this.value)" class="fu-select mono text-xs px-3 py-2 w-40">
                                        ${[0, 1, 2, 3, 4, 5].map(v => `<option value="${v}" ${encCur[1] === v ? 'selected' : ''}>${v}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="flex items-center justify-between gap-3 text-xs">
                                    <span class="kl-muted">x₃ (Symbol)</span>
                                    <select onchange="window.BlinkLesson01.setEncodeCoord(2, this.value)" class="fu-select mono text-xs px-3 py-2 w-40">
                                        ${[0, 1, 2, 3, 4, 5].map(v => `<option value="${v}" ${encCur[2] === v ? 'selected' : ''}>${v}</option>`).join('')}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
                            <div class="text-xs">
                                ${encStat === 'ok'
                                    ? `<span class="text-emerald-400 font-medium">✓ Exakt! Das Tupel lautet (${encTask.card.join(', ')}).</span>`
                                    : (encStat === 'wrong'
                                        ? '<span class="text-rose-400">Noch nicht ganz — prüfe die Nummern oben im Live-Labor!</span>'
                                        : `<span class="mono kl-muted">Aktuelle Wahl: (${encCur.join(', ')})</span>`)}
                            </div>
                            <div class="flex items-center gap-2">
                                ${encStat === 'ok' ? `<button type="button" onclick="window.BlinkLesson01.stepEncode(1)" class="ca-link-action mr-1">Nächste →</button>` : ''}
                                <button type="button" onclick="window.BlinkLesson01.checkEncodeAnswer()"
                                    class="modal-pill-cta px-4 py-2 rounded-full text-xs font-semibold">
                                    Tupel prüfen
                                </button>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 5: PROFI-FRAGEN (1–5) -->
                <section class="l1-chapter space-y-5">
                    <div class="space-y-1">
                        <div class="flex items-center justify-between">
                            <span class="l1-step-tag">Aufgabe 5 · Profi-Fragen (${pSolved}/5)</span>
                            ${renderFiveDots(5, l1.profiIdx, i => l1.profiAnswers[i] ? (l1.profiAnswers[i] === PROFI_QUIZ[i].answer ? 'ok' : 'bad') : '', 'selectProfiIdx')}
                        </div>
                        <h3 class="text-lg font-semibold kl-heading">Mathematische Tiefenfragen zu Blink</h3>
                        <p class="text-xs kl-muted">Fünf anspruchsvollere Fragen zu Permutationen, Randfällen, Symmetrie und dem Schubfachprinzip.</p>
                    </div>

                    <div class="l1-inner p-6 space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-medium kl-muted">Profi-Frage ${l1.profiIdx + 1} / 5</span>
                            <span class="g3-stat-pill">${pq.tag}</span>
                        </div>
                        <div class="text-sm font-semibold kl-heading leading-relaxed">${pq.prompt}</div>

                        <div class="space-y-2">
                            ${pq.options.map(o => `
                                <button type="button" onclick="window.BlinkLesson01.answerProfi(${l1.profiIdx}, '${o.id}')"
                                    class="l1-choice-btn w-full justify-start text-left ${pPick === o.id ? (o.id === pq.answer ? 'is-correct' : 'is-wrong') : ''}">
                                    ${o.text}
                                </button>
                            `).join('')}
                        </div>

                        ${pPick ? `
                            <div class="flex items-center justify-between gap-4 pt-3 border-t border-white/[0.06] text-xs">
                                <span class="${pPick === pq.answer ? 'text-emerald-400' : 'text-rose-400'} leading-relaxed">
                                    ${pPick === pq.answer ? `✓ ${pq.explain}` : 'Knapp daneben — überlege noch einmal, welche Werte jede Position x₁, x₂, x₃ annehmen darf.'}
                                </span>
                                <button type="button" onclick="window.BlinkLesson01.stepProfi(1)" class="ca-link-action shrink-0">Nächste →</button>
                            </div>
                        ` : ''}
                    </div>
                </section>

                <!-- SICHERUNG: NOTIZEN & FORSCHUNGSFRAGEN -->
                <section class="l1-chapter space-y-5">
                    <div class="space-y-1">
                        <span class="l1-step-tag">Sicherung · Folie 07 &amp; 11</span>
                        <h3 class="text-lg font-semibold kl-heading">Deine Beobachtungen &amp; Forschungsfrage</h3>
                        <p class="text-xs kl-muted">Halte deine Ideen für den Austausch im Plenum fest — alles bleibt lokal gespeichert.</p>
                    </div>

                    <div class="space-y-4">
                        ${window.BlinkLessonShared && typeof window.BlinkLessonShared.renderGuestNameBar === 'function' ? window.BlinkLessonShared.renderGuestNameBar() : ''}
                        <div class="l1-note-box space-y-2.5">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-xs font-medium kl-heading">Beobachtungen aus Runde 2 (Tempo, Stocken &amp; Muster im Deck)</span>
                                ${l1.notes.lastSentAt ? `<span class="text-[11px] text-emerald-400">✓ Gesendet (${l1.notes.lastSentAt})</span>` : ''}
                            </div>
                            <textarea rows="3" placeholder="Was ist dir beim Spielen mit Forscherblick aufgefallen?"
                                oninput="window.BlinkLesson01.updateNote('speed', this.value)">${esc(l1.notes.speed)}</textarea>
                            <div class="flex justify-end">
                                <button type="button" onclick="window.BlinkLesson01.submitObservation()"
                                    class="modal-pill-cta px-4 py-2 rounded-full text-xs font-semibold">
                                    An Kursleitung absenden
                                </button>
                            </div>
                        </div>

                        <div class="l1-inner p-5 space-y-3">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-semibold kl-heading">Formuliere mindestens eine konkrete Forschungsfrage zu Blink</span>
                                ${l1.questions.length > 0 ? `<button type="button" onclick="window.BlinkLesson01.copyQuestions()" class="ca-link-action">Kopieren</button>` : ''}
                            </div>
                            <div class="flex flex-col sm:flex-row gap-2">
                                <input id="l1-question-input" type="text" maxlength="220"
                                    placeholder="z. B. Wie hoch ist die Wahrscheinlichkeit für ein Stocken?"
                                    onkeydown="if(event.key==='Enter'){ window.BlinkLesson01.addQuestion(); }"
                                    class="flex-1 bg-slate-950/75 border border-white/10 focus:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs kl-heading focus:outline-none">
                                <button type="button" onclick="window.BlinkLesson01.addQuestion()"
                                    class="modal-pill-cta px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0">
                                    + Absenden
                                </button>
                            </div>
                            ${l1.questions.length > 0 ? `
                                <div class="space-y-1.5 pt-1">
                                    ${l1.questions.map((q, i) => `
                                        <div class="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-black/15 text-xs">
                                            <span class="kl-heading"><span class="mono kl-muted mr-2">${i + 1}.</span>${esc(q.text)}</span>
                                            <div class="flex items-center gap-2 shrink-0">
                                                ${q.synced ? '<span class="text-[10px] text-emerald-400">✓ Gesendet</span>' : ''}
                                                <button type="button" onclick="window.BlinkLesson01.removeQuestion(${q.id})" class="kl-muted hover:text-rose-400">✕</button>
                                            </div>
                                        </div>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>

                        <div id="l1-admin-board-host">${renderAdminBoardHtml()}</div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-white/[0.06]">
                        <div class="text-xs kl-muted">
                            <span class="font-semibold kl-heading">Nächstes Mal (Sitzung 02):</span> Grundlegendes Modell &amp; mathematische Relationen
                        </div>
                        <button type="button" onclick="openLessonPage(2)" class="g3-action-btn px-4 py-2 rounded-full text-xs font-medium">
                            Weiter zu Sitzung 2 →
                        </button>
                    </div>
                </section>

            </div>
        `;

        // Alle select.fu-select in das einheitliche Website-Custom-Dropdown (.fu-cselect) umwandeln
        if (typeof enhanceCustomSelects === 'function') {
            enhanceCustomSelects();
        }

        // Für Admins automatisch Live-Antworten aus Supabase laden & Realtime starten (einmalig, ohne Re-Render-Schleife)
        if (isAdminView()) {
            ensureAdminRealtime();
            if (!adminBoard.attempted && !adminBoard.loading) {
                fetchAdminSubmissions(false);
            }
        }
    }

    window.BlinkLesson01 = {
        render,
        getProgress,
        selectMatchIdx,
        stepMatch,
        answerMatch,
        selectDeadlockIdx,
        toggleDeadlockPick,
        checkDeadlockPicks,
        selectComboIdx,
        stepCombo,
        answerCombo,
        setLabCoord,
        selectEncodeIdx,
        stepEncode,
        setEncodeCoord,
        checkEncodeAnswer,
        selectProfiIdx,
        stepProfi,
        answerProfi,
        updateNote,
        submitObservation,
        addQuestion: addResearchQuestion,
        removeQuestion: removeResearchQuestion,
        copyQuestions,
        setAdminTab,
        refreshAdminBoard: () => fetchAdminSubmissions(true),
        deleteAdminSubmission,
        copyAdminSubmissions,
        copySetupSQL,
        launchBlinkPractice
    };
})();
