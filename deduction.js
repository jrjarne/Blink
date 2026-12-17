// ============================================================================
// BLINK: VERDECKTE DEDUKTION (LOGIK-RÄTSEL FÜR DEN SCHÜLERKURS)
// 3 Schwierigkeitsgrade (Leicht · Mittel · Schwer) · 100 % Solver-geprüfte
// Eindeutigkeit im 125er-Raum (5×5×5) · Ausschluss-Notizen & Live-Feedback.
// ============================================================================
(function initBlinkDeduction() {
    if (window.__BLINK_DEDUCTION_READY) return;
    window.__BLINK_DEDUCTION_READY = true;

    const STATS_KEY = 'blink_deduction_stats_v1';
    const LABELS = ['A', 'B', 'C', 'D', 'E'];
    // 5×5×5-Raum: x ∈ 0..4 (Fünf, Eins, Zwei, Drei, Vier), y ∈ 0..4 (Braun, Rot, Grün, Blau, Gelb), z ∈ 0..4 (Stern, Dreieck, Tropfen, Mond, Blume)
    const X_ORDER = [1, 2, 3, 4, 0]; // Anzeige-Reihenfolge nach echter Anzahl: 1, 2, 3, 4, 5

    const DIFF_META = {
        iron:        { id: 'iron',        label: 'Iron',        elo: 600,  color: '#94a3b8', desc: 'Übereinstimmungen, Ausschluss & Vergleiche' },
        silver:      { id: 'silver',      label: 'Silver',      elo: 925,  color: '#cbd5e1', desc: 'Hamming-Abstände, Summen & Relationen' },
        gold:        { id: 'gold',        label: 'Gold',        elo: 1075, color: '#facc15', desc: 'Kein d_H = 1 · Reine d_H ≥ 2 & Abstandslogik' },
        diamond:     { id: 'diamond',     label: 'Diamond',     elo: 1650, color: '#38bdf8', desc: '5 Karten · Reine Hamming-2/3-Triangulation' },
        grandmaster: { id: 'grandmaster', label: 'Grandmaster', elo: 2000, color: '#f472b6', desc: '5 Karten · SKT-Ketten, d_H ≥ 2 & Vergleiche' },
        challenger:  { id: 'challenger',  label: 'Challenger',  elo: 2600, color: '#ef4444', desc: 'Unmenschlich · SKT + XOR + reine Abstandslogik' }
    };

    const dedState = {
        difficulty: 'iron',
        puzzle: null,
        pick: { x: null, y: null, z: null },
        eliminated: { x: new Set(), y: new Set(), z: new Set() },
        elimMode: false,
        solved: false,
        attempts: 0,
        hintsUsed: 0,
        lastCheckFailed: false,
        violatedClueIds: new Set(),
        feedback: 'Analysiere die Hinweise und bestimme Anzahl, Farbe und Symbol der verdeckten Karte.',
        feedbackTone: 'neutral',
        stats: {
            solvedTotal: 0,
            streak: 0,
            bestStreak: 0,
            byDiff: { iron: 0, silver: 0, gold: 0, diamond: 0, grandmaster: 0, challenger: 0 }
        }
    };

    function esc(str) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
        return String(str || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function loadStats() {
        try {
            const raw = localStorage.getItem(STATS_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                dedState.stats = {
                    solvedTotal: Number(parsed.solvedTotal) || 0,
                    streak: Number(parsed.streak) || 0,
                    bestStreak: Number(parsed.bestStreak) || 0,
                    byDiff: Object.assign({ iron: 0, silver: 0, gold: 0, diamond: 0, grandmaster: 0, challenger: 0 }, parsed.byDiff || {})
                };
            }
        } catch (_) {}
    }

    function saveStats() {
        try {
            localStorage.setItem(STATS_KEY, JSON.stringify(dedState.stats));
        } catch (_) {}
    }

    function realCount(x) {
        return x === 0 ? 5 : x;
    }

    function isSameCard(a, b) {
        return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    }

    function matchCount(a, b) {
        let m = 0;
        if (a[0] === b[0]) m++;
        if (a[1] === b[1]) m++;
        if (a[2] === b[2]) m++;
        return m;
    }

    function hammingDist(a, b) {
        return 3 - matchCount(a, b);
    }

    // SKT in Blink: Drei Karten sind in allen 3 Eigenschaften paarweise komplett verschieden
    function isValidSKT(a, b, c) {
        for (let d = 0; d < 3; d++) {
            if (a[d] === b[d] || b[d] === c[d] || a[d] === c[d]) return false;
        }
        return true;
    }

    function getAll125Cards() {
        if (typeof CARDS_125 !== 'undefined' && CARDS_125.length === 125) return CARDS_125;
        const arr = [];
        for (let x = 0; x < 5; x++) {
            for (let y = 0; y < 5; y++) {
                for (let z = 0; z < 5; z++) arr.push([x, y, z]);
            }
        }
        return arr;
    }

    function checkClue(cand, clue, refs) {
        const refA = refs[clue.refIdx]?.card;
        const refB = clue.refIdx2 !== undefined ? refs[clue.refIdx2]?.card : null;
        if (!refA) return true;

        switch (clue.type) {
            case 'same_x': return cand[0] === refA[0];
            case 'same_y': return cand[1] === refA[1];
            case 'same_z': return cand[2] === refA[2];
            case 'diff_x': return cand[0] !== refA[0];
            case 'diff_y': return cand[1] !== refA[1];
            case 'diff_z': return cand[2] !== refA[2];
            case 'more_x': return realCount(cand[0]) > realCount(refA[0]);
            case 'less_x': return realCount(cand[0]) < realCount(refA[0]);
            case 'match_0': return matchCount(cand, refA) === 0;
            case 'match_1': return matchCount(cand, refA) === 1;
            case 'match_2': return matchCount(cand, refA) === 2;
            case 'hamming_1': return hammingDist(cand, refA) === 1;
            case 'hamming_2': return hammingDist(cand, refA) === 2;
            case 'hamming_3': return hammingDist(cand, refA) === 3;
            case 'closer_to': return refB ? hammingDist(cand, refA) < hammingDist(cand, refB) : true;
            case 'equal_dist': return refB ? hammingDist(cand, refA) === hammingDist(cand, refB) : true;
            case 'count_sum': return realCount(cand[0]) + realCount(refA[0]) === clue.sumVal;
            case 'xor_axes':
                return refB ? ((cand[clue.axisA] === refA[clue.axisA]) !== (cand[clue.axisB] === refB[clue.axisB])) : true;
            case 'skt_with': return refB ? isValidSKT(cand, refA, refB) : true;
            case 'not_skt_with': return refB ? !isValidSKT(cand, refA, refB) : true;
            case 'axis_same_diff':
                return cand[clue.sameAxis] === refA[clue.sameAxis] && cand[clue.diffAxis] !== refA[clue.diffAxis];
            default:
                return true;
        }
    }

    function refChipHTML(letter) {
        return `<span class="ded-ref-chip ded-ref-${letter}">${letter}</span>`;
    }

    function formatClueHTML(clue, refs) {
        const aRaw = esc(refs[clue.refIdx]?.id || 'A');
        const bRaw = clue.refIdx2 !== undefined ? esc(refs[clue.refIdx2]?.id || 'B') : '';
        const a = refChipHTML(aRaw);
        const b = bRaw ? refChipHTML(bRaw) : '';
        const axisLabel = ['Anzahl', 'Farbe', 'Symbol'];
        switch (clue.type) {
            case 'same_x': return `Gleiche Anzahl wie ${a}`;
            case 'same_y': return `Gleiche Farbe wie ${a}`;
            case 'same_z': return `Gleiches Symbol wie ${a}`;
            case 'diff_x': return `Andere Anzahl als ${a}`;
            case 'diff_y': return `Andere Farbe als ${a}`;
            case 'diff_z': return `Anderes Symbol als ${a}`;
            case 'more_x': return `Mehr Symbole als ${a}`;
            case 'less_x': return `Weniger Symbole als ${a}`;
            case 'match_0': return `Kein Merkmal gleich wie ${a}`;
            case 'match_1': return `Genau 1 Merkmal gleich wie ${a}`;
            case 'match_2': return `Genau 2 Merkmale gleich wie ${a}`;
            case 'hamming_1':
                return `Hamming-Abstand zu ${a} <span class="ded-math-pill">d<sub>H</sub>(?, ${aRaw}) = 1</span>`;
            case 'hamming_2':
                return `Hamming-Abstand zu ${a} <span class="ded-math-pill">d<sub>H</sub>(?, ${aRaw}) = 2</span>`;
            case 'hamming_3':
                return `Hamming-Abstand zu ${a} <span class="ded-math-pill">d<sub>H</sub>(?, ${aRaw}) = 3</span>`;
            case 'closer_to':
                return `Näher an ${a} als an ${b} <span class="ded-math-pill">d<sub>H</sub>(?, ${aRaw}) &lt; d<sub>H</sub>(?, ${bRaw})</span>`;
            case 'equal_dist':
                return `Gleicher Abstand zu ${a} &amp; ${b} <span class="ded-math-pill">d<sub>H</sub>(?, ${aRaw}) = d<sub>H</sub>(?, ${bRaw})</span>`;
            case 'count_sum':
                return `Symbol-Summe mit ${a} <span class="ded-math-pill">Anz(?) + Anz(${aRaw}) = ${clue.sumVal}</span>`;
            case 'xor_axes':
                return `Entweder gleiche ${axisLabel[clue.axisA]} wie ${a} <strong>oder</strong> gleiche${clue.axisB === 2 ? 's' : ''} ${axisLabel[clue.axisB]} wie ${b} <span class="ded-clue-sub">(nicht beides)</span>`;
            case 'skt_with':
                return `Bildet mit ${a} &amp; ${b} ein SKT <span class="ded-clue-sub">(alle Merkmale verschieden)</span>`;
            case 'not_skt_with':
                return `Bildet mit ${a} &amp; ${b} <strong>kein</strong> SKT`;
            case 'axis_same_diff':
                return `Gleiche ${axisLabel[clue.sameAxis]} wie ${a}, aber ${clue.diffAxis === 2 ? 'anderes' : 'andere'} ${axisLabel[clue.diffAxis]}`;
            default: return '';
        }
    }

    function solveCandidates(clues, refs) {
        const all = getAll125Cards();
        const refCards = refs.map(r => r.card);
        const matches = [];
        for (let i = 0; i < all.length; i++) {
            const c = all[i];
            if (refCards.some(rc => isSameCard(rc, c))) continue;
            let ok = true;
            for (let j = 0; j < clues.length; j++) {
                if (!checkClue(c, clues[j], refs)) { ok = false; break; }
            }
            if (ok) matches.push(c);
        }
        return matches;
    }

    function randInt(n) { return Math.floor(Math.random() * n); }
    function pickRandom(arr) { return arr[randInt(arr.length)]; }

    function buildCluePoolForTarget(target, refs, diff) {
        const pool = [];
        let idCounter = 1;
        const pushClue = (obj) => {
            const c = { id: `cl_${idCounter++}`, ...obj };
            c.html = formatClueHTML(c, refs);
            pool.push(c);
        };

        refs.forEach((r, idx) => {
            const card = r.card;
            const mc = matchCount(target, card);
            const hd = hammingDist(target, card);
            const tCnt = realCount(target[0]);
            const rCnt = realCount(card[0]);

            if (diff === 'iron') {
                // Kein einziges triviales same_* mehr: Trefferzahlen, Hamming-2/3, Ausschluss & Anzahl-Vergleiche
                if (mc === 0) pushClue({ type: 'match_0', refIdx: idx, priority: 3.0 });
                else if (mc === 1) pushClue({ type: 'match_1', refIdx: idx, priority: 3.4 });
                else if (mc === 2) pushClue({ type: 'match_2', refIdx: idx, priority: 2.2 });
                if (tCnt > rCnt) pushClue({ type: 'more_x', refIdx: idx, priority: 2.5 });
                if (tCnt < rCnt) pushClue({ type: 'less_x', refIdx: idx, priority: 2.5 });
                if (target[0] !== card[0]) pushClue({ type: 'diff_x', refIdx: idx, priority: 2.1 });
                if (target[1] !== card[1]) pushClue({ type: 'diff_y', refIdx: idx, priority: 2.1 });
                if (target[2] !== card[2]) pushClue({ type: 'diff_z', refIdx: idx, priority: 2.1 });
            } else if (diff === 'silver') {
                // Hamming-Abstände (primär 2/3), Symbol-Summe & kombinierte Hinweise — kein same_*
                if (hd === 2) pushClue({ type: 'hamming_2', refIdx: idx, priority: 3.6 });
                else if (hd === 3) pushClue({ type: 'hamming_3', refIdx: idx, priority: 3.1 });
                else if (hd === 1) pushClue({ type: 'hamming_1', refIdx: idx, priority: 1.9 });
                if (idx === 0 || idx === 1) {
                    pushClue({ type: 'count_sum', refIdx: idx, sumVal: tCnt + rCnt, priority: 2.7 });
                }
                if (tCnt > rCnt) pushClue({ type: 'more_x', refIdx: idx, priority: 2.0 });
                if (tCnt < rCnt) pushClue({ type: 'less_x', refIdx: idx, priority: 2.0 });
            } else if (diff === 'gold') {
                // VERBOT von hamming_1 & match_2! Nur d_H = 2/3 + Summen + Abstandsvergleiche
                if (hd === 2) pushClue({ type: 'hamming_2', refIdx: idx, priority: 3.8 });
                else if (hd === 3) pushClue({ type: 'hamming_3', refIdx: idx, priority: 3.3 });
                if (idx === 0) pushClue({ type: 'count_sum', refIdx: idx, sumVal: tCnt + rCnt, priority: 2.4 });
            } else if (diff === 'diamond') {
                // 5 Karten · VERBOT von hamming_1, match_2 & einzelnen Merkmalen! Nur d_H = 2/3 + Abstandsvergleiche + XOR
                if (hd === 2) pushClue({ type: 'hamming_2', refIdx: idx, priority: 3.9 });
                else if (hd === 3) pushClue({ type: 'hamming_3', refIdx: idx, priority: 3.4 });
            } else if (diff === 'challenger') {
                // Challenger: Fast ausschließlich indirekte Relationen (SKT, XOR, Abstandsvergleiche) + höchstens d_H = 2/3
                if (hd === 3) pushClue({ type: 'hamming_3', refIdx: idx, priority: 2.6 });
                else if (hd === 2) pushClue({ type: 'hamming_2', refIdx: idx, priority: 2.9 });
            } else {
                // Grandmaster: 5 Karten · SKTs + ausschließlich d_H = 2/3 + Abstandsvergleiche + XOR (KEIN d_H = 1!)
                if (hd === 2) pushClue({ type: 'hamming_2', refIdx: idx, priority: 3.8 });
                else if (hd === 3) pushClue({ type: 'hamming_3', refIdx: idx, priority: 3.1 });
            }
        });

        // Paarweise relationale Hinweise (Abstandsvergleiche, XOR & SKTs)
        for (let i = 0; i < refs.length; i++) {
            for (let j = i + 1; j < refs.length; j++) {
                const di = hammingDist(target, refs[i].card);
                const dj = hammingDist(target, refs[j].card);

                if (diff === 'silver' || diff === 'gold' || diff === 'diamond' || diff === 'grandmaster' || diff === 'challenger') {
                    const relPrio = diff === 'challenger' ? 4.4 : 2.9;
                    if (di < dj) pushClue({ type: 'closer_to', refIdx: i, refIdx2: j, priority: relPrio });
                    else if (dj < di) pushClue({ type: 'closer_to', refIdx: j, refIdx2: i, priority: relPrio });
                    else if (di === dj && di >= 2) pushClue({ type: 'equal_dist', refIdx: i, refIdx2: j, priority: relPrio - 0.1 });
                }

                if (diff === 'gold' || diff === 'diamond' || diff === 'grandmaster' || diff === 'challenger') {
                    const axA = (i + j) % 3;
                    const axB = (axA + 1) % 3;
                    if ((target[axA] === refs[i].card[axA]) !== (target[axB] === refs[j].card[axB])) {
                        pushClue({ type: 'xor_axes', refIdx: i, refIdx2: j, axisA: axA, axisB: axB, priority: diff === 'challenger' ? 4.2 : 2.6 });
                    }
                }

                if (diff === 'grandmaster' || diff === 'challenger') {
                    if (isValidSKT(target, refs[i].card, refs[j].card)) {
                        pushClue({ type: 'skt_with', refIdx: i, refIdx2: j, priority: 5.5 });
                    } else if (di === 3 && dj === 3) {
                        pushClue({ type: 'not_skt_with', refIdx: i, refIdx2: j, priority: diff === 'challenger' ? 3.8 : 2.4 });
                    }
                }
            }
        }
        return pool;
    }

    function generateDeductionPuzzle(diff = 'iron') {
        const all = getAll125Cards();
        const refCount = (diff === 'diamond' || diff === 'grandmaster' || diff === 'challenger') ? 5 : 4;
        const minAfterTwoClues = { iron: 5, silver: 7, gold: 9, diamond: 10, grandmaster: 10, challenger: 16 }[diff] || 6;

        for (let attempt = 0; attempt < 360; attempt++) {
            const target = [...pickRandom(all)];
            const refs = [];

            if (diff === 'grandmaster' || diff === 'challenger') {
                // Echtes paarweise verschiedenes SKT (A, B, Target) + 3 Karten C, D, E mit d_H = 2/3 (nie d_H = 1!)
                const aCands = all.filter(c => hammingDist(c, target) === 3);
                const cardA = [...pickRandom(aCands)];
                const bCands = all.filter(c => isValidSKT(target, cardA, c));
                if (bCands.length === 0) continue;
                const cardB = [...pickRandom(bCands)];
                refs.push({ id: 'A', card: cardA }, { id: 'B', card: cardB });
                const desiredH = diff === 'challenger' ? [2, 2, 3] : [2, 2, 2];
                for (let i = 2; i < refCount; i++) {
                    const dh = desiredH[i - 2] || 2;
                    const cands = all.filter(c =>
                        !isSameCard(c, target) &&
                        !refs.some(r => isSameCard(r.card, c)) &&
                        hammingDist(c, target) === dh
                    );
                    if (cands.length === 0) break;
                    refs.push({ id: LABELS[i], card: [...pickRandom(cands)] });
                }
            } else if (diff === 'diamond') {
                // 5 Karten ausschließlich mit d_H = 2 und d_H = 3 (kein einziges d_H = 1!)
                const desiredH = [2, 2, 2, 2, 3];
                for (let i = 0; i < refCount; i++) {
                    const dh = desiredH[i];
                    const cands = all.filter(c =>
                        !isSameCard(c, target) &&
                        !refs.some(r => isSameCard(r.card, c)) &&
                        hammingDist(c, target) === dh
                    );
                    if (cands.length === 0) break;
                    refs.push({ id: LABELS[i], card: [...pickRandom(cands)] });
                }
            } else if (diff === 'gold') {
                // 4 Karten ausschließlich mit d_H = 2 und d_H = 3
                const desiredH = [2, 2, 2, 3];
                for (let i = 0; i < refCount; i++) {
                    const dh = desiredH[i];
                    const cands = all.filter(c =>
                        !isSameCard(c, target) &&
                        !refs.some(r => isSameCard(r.card, c)) &&
                        hammingDist(c, target) === dh
                    );
                    if (cands.length === 0) break;
                    refs.push({ id: LABELS[i], card: [...pickRandom(cands)] });
                }
            } else {
                // Iron & Silver: 4 Karten mit max. 1 Karte bei d_H=1, Rest d_H=2/3
                const desiredH = diff === 'iron' ? [1, 2, 2, 3] : [2, 2, 2, 3];
                for (let i = 0; i < refCount; i++) {
                    const dh = desiredH[i];
                    const cands = all.filter(c =>
                        !isSameCard(c, target) &&
                        !refs.some(r => isSameCard(r.card, c)) &&
                        hammingDist(c, target) === dh
                    );
                    if (cands.length === 0) break;
                    refs.push({ id: LABELS[i], card: [...pickRandom(cands)] });
                }
            }

            if (refs.length < refCount) continue;

            const pool = buildCluePoolForTarget(target, refs, diff);
            pool.sort((a, b) => (b.priority - a.priority) + (Math.random() - 0.5) * 1.6);

            const chosen = [];
            let remaining = solveCandidates(chosen, refs);

            if (diff === 'grandmaster' || diff === 'challenger') {
                const sktClue = pool.find(c => c.type === 'skt_with');
                if (!sktClue) continue;
                chosen.push(sktClue);
                remaining = solveCandidates(chosen, refs);
            }

            for (const clue of pool) {
                if (remaining.length <= 1) break;
                if (chosen.includes(clue)) continue;
                // Höchstens 1 hamming_1 / match_2 auf Iron/Silver, 0 auf Gold+
                if ((clue.type === 'hamming_1' || clue.type === 'match_2') && chosen.some(c => c.type === 'hamming_1' || c.type === 'match_2')) continue;
                const nextRem = remaining.filter(cand => checkClue(cand, clue, refs));
                if (nextRem.length < remaining.length && nextRem.length >= 1) {
                    chosen.push(clue);
                    remaining = nextRem;
                }
            }

            if (remaining.length !== 1 || !isSameCard(remaining[0], target)) continue;

            for (let i = chosen.length - 1; i >= 0; i--) {
                if ((diff === 'grandmaster' || diff === 'challenger') && chosen[i].type === 'skt_with') continue;
                const without = chosen.filter((_, idx) => idx !== i);
                if (solveCandidates(without, refs).length === 1) {
                    chosen.splice(i, 1);
                }
            }

            // Echtheits-Prüfung gegen zu leichte Rätsel: Nach den ersten 2 Hinweisen müssen noch genug Kandidaten offen sein!
            if (chosen.length >= 4 && chosen.length <= 6) {
                const afterTwo = solveCandidates(chosen.slice(0, 2), refs).length;
                if (afterTwo < minAfterTwoClues && attempt < 260) continue;
                return { target, refs, clues: chosen, difficulty: diff };
            }
        }

        // Knackiger, 100 % eindeutiger Fallback (ausschließlich d_H = 2/3 & SKT — kein d_H = 1!)
        const target = [2, 1, 3];
        const refs = [
            { id: 'A', card: [0, 3, 1] }, // d_H = 3
            { id: 'B', card: [4, 2, 0] }, // d_H = 3, SKT mit A & target!
            { id: 'C', card: [2, 4, 0] }, // d_H = 2 (teilt x=2)
            { id: 'D', card: [1, 1, 2] }, // d_H = 2 (teilt y=1)
            { id: 'E', card: [3, 0, 3] }, // d_H = 2 (teilt z=3)
            { id: 'F', card: [1, 0, 2] }  // d_H = 3 (schließt die übrigen 3 Kandidaten eindeutig aus)
        ];
        const rawClues = [
            { id: 'cl_1', type: 'skt_with', refIdx: 0, refIdx2: 1 },
            { id: 'cl_2', type: 'hamming_2', refIdx: 2 },
            { id: 'cl_3', type: 'hamming_2', refIdx: 3 },
            { id: 'cl_4', type: 'hamming_2', refIdx: 4 },
            { id: 'cl_5', type: 'hamming_3', refIdx: 5 }
        ];
        const clues = rawClues.map(c => ({ ...c, html: formatClueHTML(c, refs) }));
        return { target, refs, clues, difficulty: diff };
    }

    function startNewPuzzle(diff) {
        if (diff && DIFF_META[diff]) dedState.difficulty = diff;
        dedState.puzzle = generateDeductionPuzzle(dedState.difficulty);
        dedState.pick = { x: null, y: null, z: null };
        dedState.eliminated = { x: new Set(), y: new Set(), z: new Set() };
        dedState.elimMode = false;
        dedState.solved = false;
        dedState.startedAt = performance.now();
        dedState.lastSolveMeta = null;
        dedState.attempts = 0;
        dedState.hintsUsed = 0;
        dedState.lastCheckFailed = false;
        dedState.violatedClueIds = new Set();
        dedState.feedback = 'Wähle Anzahl, Farbe und Symbol der gesuchten Karte aus. Rechtsklick streicht unmögliche Werte durch.';
        dedState.feedbackTone = 'neutral';
        renderDeductionUI();
        if (window.BlinkGameHub && typeof window.BlinkGameHub.refreshSidebar === 'function') {
            window.BlinkGameHub.refreshSidebar();
        }
    }

    function selectAxisValue(axis, val, forceElim = false) {
        if (dedState.solved) return;
        const doElim = forceElim || dedState.elimMode;
        if (typeof playSound === 'function') playSound('tick');

        if (doElim) {
            if (dedState.eliminated[axis].has(val)) {
                dedState.eliminated[axis].delete(val);
            } else {
                dedState.eliminated[axis].add(val);
                if (dedState.pick[axis] === val) dedState.pick[axis] = null;
            }
        } else {
            dedState.eliminated[axis].delete(val);
            dedState.pick[axis] = (dedState.pick[axis] === val) ? null : val;
            dedState.violatedClueIds.clear();
            dedState.lastCheckFailed = false;
        }
        renderDeductionUI();
    }

    function toggleElimMode() {
        dedState.elimMode = !dedState.elimMode;
        if (typeof playSound === 'function') playSound('tick');
        renderDeductionUI();
    }

    function useSmartHint() {
        if (dedState.solved || !dedState.puzzle) return;
        const t = dedState.puzzle.target;
        const axes = ['x', 'y', 'z'];
        const axisMap = { x: 0, y: 1, z: 2 };

        // 1. Zuerst versuchen, einen noch nicht gestrichenen falschen Wert auf einer Achse zu eliminieren
        const wrongOptions = [];
        for (const ax of axes) {
            const targetVal = t[axisMap[ax]];
            if (dedState.pick[ax] === targetVal) continue;
            for (let v = 0; v < 5; v++) {
                if (v !== targetVal && !dedState.eliminated[ax].has(v)) {
                    wrongOptions.push({ ax, v });
                }
            }
        }

        dedState.hintsUsed += 1;
        if (typeof playSound === 'function') playSound('tick');

        if (wrongOptions.length > 0) {
            // Streiche 2 unmögliche Werte weg oder verrate 1 Achse, wenn nur noch wenig übrig ist
            const pickAx = pickRandom(axes.filter(ax => dedState.pick[ax] !== t[axisMap[ax]])) || 'x';
            const axIdx = axisMap[pickAx];
            const targetVal = t[axIdx];
            const remWrong = [0, 1, 2, 3, 4].filter(v => v !== targetVal && !dedState.eliminated[pickAx].has(v));
            if (remWrong.length > 1) {
                remWrong.slice(0, 2).forEach(v => {
                    dedState.eliminated[pickAx].add(v);
                    if (dedState.pick[pickAx] === v) dedState.pick[pickAx] = null;
                });
                const axName = pickAx === 'x' ? 'Anzahl' : (pickAx === 'y' ? 'Farbe' : 'Symbol');
                dedState.feedback = `Hinweis: 2 unmögliche Werte bei „${axName}“ wurden durchgestrichen.`;
            } else {
                dedState.eliminated[pickAx].delete(targetVal);
                dedState.pick[pickAx] = targetVal;
                const axName = pickAx === 'x' ? 'Anzahl' : (pickAx === 'y' ? 'Farbe' : 'Symbol');
                dedState.feedback = `Hinweis: Die gesuchte ${axName} wurde für dich eingeloggt!`;
            }
        } else {
            // Direkt eine noch fehlende Achse setzen
            for (const ax of axes) {
                if (dedState.pick[ax] !== t[axisMap[ax]]) {
                    dedState.eliminated[ax].delete(t[axisMap[ax]]);
                    dedState.pick[ax] = t[axisMap[ax]];
                    dedState.feedback = 'Hinweis: Eine fehlende Eigenschaft wurde ergänzt.';
                    break;
                }
            }
        }
        dedState.feedbackTone = 'warn';
        renderDeductionUI();
    }

    function submitGuess() {
        if (dedState.solved || !dedState.puzzle) return;
        const { x, y, z } = dedState.pick;
        if (x === null || y === null || z === null) {
            dedState.feedback = 'Wähle zuerst Anzahl (X), Farbe (Y) und Symbol (Z) aus.';
            dedState.feedbackTone = 'warn';
            if (typeof playSound === 'function') playSound('error');
            renderDeductionUI();
            return;
        }

        const guess = [x, y, z];
        const p = dedState.puzzle;
        dedState.attempts += 1;

        if (isSameCard(guess, p.target)) {
            dedState.solved = true;
            dedState.lastCheckFailed = false;
            dedState.violatedClueIds.clear();
            dedState.stats.solvedTotal += 1;
            dedState.stats.streak += 1;
            dedState.stats.bestStreak = Math.max(dedState.stats.bestStreak, dedState.stats.streak);
            dedState.stats.byDiff[p.difficulty] = (dedState.stats.byDiff[p.difficulty] || 0) + 1;
            saveStats();

            const recApi = window.BlinkPuzzleRecords;
            const elapsedMs = dedState.startedAt ? (performance.now() - dedState.startedAt) : 0;
            dedState.lastSolveMeta = recApi
                ? recApi.recordSolve('deduction', p.difficulty, elapsedMs, dedState.attempts)
                : null;

            const tAnz = PALETTE_X[p.target[0]]?.word || p.target[0];
            const tCol = PALETTE_Y[p.target[1]]?.name || p.target[1];
            const tSym = PALETTE_Z[p.target[2]]?.name || p.target[2];
            const timeTag = (recApi && dedState.lastSolveMeta)
                ? ` · ${recApi.formatTime(dedState.lastSolveMeta.elapsedMs)}${dedState.lastSolveMeta.isNewRecord ? ' (🏆 Neue Bestzeit!)' : ''}`
                : '';
            dedState.feedback = `✓ Perfekt deduziert! Die verdeckte Karte ist (${p.target.join(',')}) · ${tAnz} ${tCol} ${tSym}${timeTag}.`;
            dedState.feedbackTone = 'ok';
            if (typeof playSound === 'function') playSound('win');
            renderDeductionUI();
            if (window.BlinkGameHub && typeof window.BlinkGameHub.refreshSidebar === 'function') {
                window.BlinkGameHub.refreshSidebar();
            }
            return;
        }

        // Prüfen, welche Hinweise durch die Vermutung verletzt werden
        dedState.lastCheckFailed = true;
        dedState.violatedClueIds.clear();
        let refCollision = null;
        for (const r of p.refs) {
            if (isSameCard(guess, r.card)) { refCollision = r.id; break; }
        }
        p.clues.forEach(cl => {
            if (!checkClue(guess, cl, p.refs)) dedState.violatedClueIds.add(cl.id);
        });

        dedState.stats.streak = 0;
        saveStats();

        if (refCollision) {
            dedState.feedback = `Fast! Die verdeckte Karte ist nicht identisch mit Referenzkarte ${refCollision}.`;
        } else {
            const n = dedState.violatedClueIds.size;
            dedState.feedback = `Noch nicht eindeutig: ${n} ${n === 1 ? 'Hinweis ist' : 'Hinweise sind'} rot markiert und passen nicht zu deiner Wahl.`;
        }
        dedState.feedbackTone = 'error';
        if (typeof playSound === 'function') playSound('error');
        renderDeductionUI();

        const targetSlot = document.getElementById('ded-target-card');
        if (targetSlot) {
            targetSlot.classList.remove('ded-shake');
            void targetSlot.offsetWidth;
            targetSlot.classList.add('ded-shake');
        }
    }

    function countRemainingFromNotes() {
        const all = getAll125Cards();
        const refs = dedState.puzzle ? dedState.puzzle.refs : [];
        let count = 0;
        for (const c of all) {
            if (refs.some(r => isSameCard(r.card, c))) continue;
            if (dedState.eliminated.x.has(c[0]) || dedState.eliminated.y.has(c[1]) || dedState.eliminated.z.has(c[2])) continue;
            if (dedState.pick.x !== null && c[0] !== dedState.pick.x) continue;
            if (dedState.pick.y !== null && c[1] !== dedState.pick.y) continue;
            if (dedState.pick.z !== null && c[2] !== dedState.pick.z) continue;
            count++;
        }
        return count;
    }

    function renderDeductionUI() {
        const board = document.getElementById('ded-board-host');
        if (!board || !dedState.puzzle) return;

        const p = dedState.puzzle;
        const dm = DIFF_META[p.difficulty] || DIFF_META.iron;
        const { x, y, z } = dedState.pick;
        const hasFullGuess = x !== null && y !== null && z !== null;

        const fbClass = {
            ok: 'ded2-fb is-ok',
            error: 'ded2-fb is-bad',
            warn: 'ded2-fb is-warn',
            neutral: 'ded2-fb'
        }[dedState.feedbackTone] || 'ded2-fb';

        // Edle verdeckte Zielkarte mit minimalistischer Vorschau oder fertiger Blink-Karte
        let targetInnerHtml = '';
        if (dedState.solved) {
            targetInnerHtml = typeof renderCardSymbolsHTML === 'function'
                ? renderCardSymbolsHTML(p.target[0], p.target[1], p.target[2])
                : (typeof renderLargePlayingCardInner === 'function' ? renderLargePlayingCardInner(p.target, true) : '');
        } else if (hasFullGuess) {
            targetInnerHtml = typeof renderCardSymbolsHTML === 'function'
                ? renderCardSymbolsHTML(x, y, z)
                : (typeof renderLargePlayingCardInner === 'function' ? renderLargePlayingCardInner([x, y, z], true) : '');
        } else {
            const xBadge = x !== null ? `${realCount(x)}×` : '·';
            const yDot = y !== null && PALETTE_Y[y]
                ? `<span class="ded2-mini-dot" style="background:${PALETTE_Y[y].hex}"></span>`
                : '·';
            const zIco = (z !== null && typeof getSymbolInnerSVG === 'function')
                ? `<svg viewBox="0 0 24 24" class="w-3.5 h-3.5 inline-block">${getSymbolInnerSVG(z, 'currentColor', 'none', 1.1)}</svg>`
                : '·';
            targetInnerHtml = `
                <div class="ded2-mystery-inner">
                    <span class="ded2-mystery-q mono">?</span>
                    <div class="ded2-mystery-dots mono">
                        <span>${xBadge}</span>
                        <span>${yDot}</span>
                        <span>${zIco}</span>
                    </div>
                </div>
            `;
        }

        // Hinweise direkt ihren jeweiligen Referenzkarten zuordnen (Vorschlag 2: Direkte Karten-Relation)
        const cluesByRef = p.refs.map(() => []);
        const crossClues = [];
        p.clues.forEach(cl => {
            const idxA = typeof cl.refIdx === 'number' ? cl.refIdx : 0;
            const hasSecond = cl.refIdx2 !== undefined && cl.refIdx2 !== null;
            if (!hasSecond && cluesByRef[idxA]) {
                cluesByRef[idxA].push(cl);
            } else {
                crossClues.push(cl);
            }
        });
        // Falls eine Karte noch keinen Einzelhinweis hat, einen zugehörigen 2-Karten-Hinweis direkt dort andocken
        const remainingCross = [];
        crossClues.forEach(cl => {
            const idxA = typeof cl.refIdx === 'number' ? cl.refIdx : -1;
            const idxB = typeof cl.refIdx2 === 'number' ? cl.refIdx2 : -1;
            if (idxA >= 0 && cluesByRef[idxA] && cluesByRef[idxA].length === 0) {
                cluesByRef[idxA].push(cl);
            } else if (idxB >= 0 && cluesByRef[idxB] && cluesByRef[idxB].length === 0) {
                cluesByRef[idxB].push(cl);
            } else {
                remainingCross.push(cl);
            }
        });

        const renderClueRow = (cl) => {
            const isViolated = dedState.violatedClueIds.has(cl.id);
            const isSatisfied = dedState.solved || (hasFullGuess && !dedState.lastCheckFailed && checkClue([x, y, z], cl, p.refs));
            const stCls = isViolated ? 'is-bad' : (isSatisfied ? 'is-ok' : '');
            const dotChar = isViolated ? '✕' : (isSatisfied ? '✓' : '');
            return `
                <div class="ded2-clue-item ${stCls}">
                    <span class="ded2-clue-dot mono" aria-hidden="true">${dotChar}</span>
                    <span class="ded2-clue-text">${cl.html || ''}</span>
                </div>
            `;
        };

        const DED_TIERS = [
            { id: 'iron',        label: 'Iron',        short: 'Iron',   elo: 600,  dot: '#94a3b8' },
            { id: 'silver',      label: 'Silver',      short: 'Silver', elo: 925,  dot: '#cbd5e1' },
            { id: 'gold',        label: 'Gold',        short: 'Gold',   elo: 1075, dot: '#facc15' },
            { id: 'diamond',     label: 'Diamond',     short: 'Dia',    elo: 1650, dot: '#38bdf8' },
            { id: 'grandmaster', label: 'Grandmaster', short: 'GM',     elo: 2000, dot: '#f472b6' },
            { id: 'challenger',  label: 'Challenger',  short: 'Chall.', elo: 2600, dot: '#ef4444' }
        ];
        const activeIdx = Math.max(0, DED_TIERS.findIndex(t => t.id === p.difficulty));
        const activeTier = DED_TIERS[activeIdx] || DED_TIERS[0];
        const eloPct = (activeIdx / (DED_TIERS.length - 1)) * 100;
        const tiersJs = JSON.stringify(DED_TIERS).replace(/"/g, "'");
        const setDiffJs = (idExpr) => `if(window.BlinkGameHub&&window.BlinkGameHub.setDeductionDiff)window.BlinkGameHub.setDeductionDiff(${idExpr});window.BlinkDeduction.startNewPuzzle(${idExpr})`;

        const eloSliderHtml = `
            <div class="g3-elo-slider-wrap ded2-elo-slider" style="--elo-cols:${DED_TIERS.length};--elo-col:${activeTier.dot}">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-2 text-xs font-extrabold text-white">
                        <span class="g3-elo-dot" style="background:${activeTier.dot};box-shadow:0 0 10px ${activeTier.dot}"></span>
                        <span class="g3-elo-name">${activeTier.label}</span>
                    </span>
                    <span class="g3-elo-val mono" style="color:${activeTier.dot};border-color:${activeTier.dot}44;background:${activeTier.dot}16">${activeTier.elo} Elo</span>
                </div>
                <div class="g3-elo-range-box">
                    <div class="g3-elo-track" aria-hidden="true">
                        <div class="g3-elo-track-fill" style="width:${eloPct}%;background:linear-gradient(90deg, ${activeTier.dot}88, ${activeTier.dot});box-shadow:0 0 12px ${activeTier.dot}66"></div>
                    </div>
                    <input type="range" min="0" max="${DED_TIERS.length - 1}" step="1" value="${activeIdx}"
                        aria-label="Elo-Stufe wählen"
                        style="--elo-col:${activeTier.dot};--range-fill:${eloPct}%"
                        class="g3-elo-range"
                        oninput="(function(el){var ts=${tiersJs};var i=parseInt(el.value,10);var t=ts[i]||ts[0];var p=(i/(ts.length-1))*100;el.style.setProperty('--elo-col',t.dot);el.style.setProperty('--range-fill',p+'%');var w=el.closest('.g3-elo-slider-wrap');if(!w)return;w.style.setProperty('--elo-col',t.dot);var f=w.querySelector('.g3-elo-track-fill');if(f){f.style.width=p+'%';f.style.background='linear-gradient(90deg, '+t.dot+'88, '+t.dot+')';f.style.boxShadow='0 0 12px '+t.dot+'66';}var d=w.querySelector('.g3-elo-dot');if(d){d.style.background=t.dot;d.style.boxShadow='0 0 10px '+t.dot;}var n=w.querySelector('.g3-elo-name');if(n)n.textContent=t.label;var v=w.querySelector('.g3-elo-val');if(v){v.textContent=t.elo+' Elo';v.style.color=t.dot;v.style.borderColor=t.dot+'44';v.style.background=t.dot+'16';}w.querySelectorAll('.g3-elo-tick').forEach(function(b,bi){b.classList.toggle('is-active',bi===i);});if(typeof playSound==='function')playSound('tick');})(this)"
                        onchange="(function(i){var ts=${tiersJs};${setDiffJs('ts[i].id')};})(parseInt(this.value,10))">
                </div>
                <div class="g3-elo-ticks mono">
                    ${DED_TIERS.map((t, idx) => `
                        <button type="button" onclick="${setDiffJs(`'${t.id}'`)}"
                            class="g3-elo-tick ${idx === activeIdx ? 'is-active' : ''}"
                            title="${t.label} (${t.elo} Elo)">
                            ${t.short}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;

        board.innerHTML = `
            <div class="ded2-board">
                <!-- Minimalistische Kopfzeile mit Elo-Slider & Serie -->
                <div class="ded2-topbar">
                    <div class="ded2-topbar-slider">
                        ${eloSliderHtml}
                    </div>
                    <div class="flex items-center gap-2 mono text-xs shrink-0">
                        <span class="ded2-stat-pill">Serie <strong class="text-amber-300 ml-0.5">${dedState.stats.streak}</strong></span>
                        <span class="ded2-stat-pill">Gelöst <strong class="text-emerald-300 ml-0.5">${dedState.stats.solvedTotal}</strong></span>
                    </div>
                </div>

                <!-- 2-Spalten-Grid mit großen Karten & aufgeräumten Hinweisen -->
                <div class="ded2-rows ${p.refs.length === 3 ? 'is-3-refs' : ''}">
                    ${p.refs.map((r, rIdx) => {
                        const list = cluesByRef[rIdx] || [];
                        const cardHtml = typeof renderCardSymbolsHTML === 'function'
                            ? renderCardSymbolsHTML(r.card[0], r.card[1], r.card[2])
                            : (typeof renderLargePlayingCardInner === 'function' ? renderLargePlayingCardInner(r.card, true) : '');
                        return `
                            <div class="ded2-row">
                                <div class="ded2-ref-card" title="Karte ${r.id} (${r.card.join(', ')})">
                                    ${cardHtml}
                                </div>
                                <div class="ded2-row-body">
                                    <div class="ded2-row-meta">
                                        <span class="ded2-row-title">Karte ${r.id}</span>
                                        <span class="ded2-row-coord mono">(${r.card.join(', ')})</span>
                                    </div>
                                    <div class="ded2-row-clues">
                                        ${list.length
                                            ? list.map(renderClueRow).join('')
                                            : `<div class="ded2-clue-empty">Siehe Beziehungen unten</div>`
                                        }
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>

                ${remainingCross.length ? `
                    <div class="ded2-cross-box">
                        <div class="ded2-cross-label mono">Weitere Beziehungen</div>
                        <div class="ded2-cross-grid">
                            ${remainingCross.map(renderClueRow).join('')}
                        </div>
                    </div>
                ` : ''}

                <!-- Ruhige Feedback-Zeile -->
                <div class="${fbClass}">
                    ${esc(dedState.feedback)}
                </div>
            </div>
        `;

        renderSideDock(targetInnerHtml, hasFullGuess);
    }

    function renderSideDock(targetInnerHtml = '', hasFullGuess = false) {
        const dock = document.getElementById('ded-side-dock');
        if (!dock || !dedState.puzzle) return;
        const p = dedState.puzzle;
        const { x, y, z } = dedState.pick;
        const rem = countRemainingFromNotes();

        const coordStr = dedState.solved
            ? `(${p.target.join(', ')})`
            : `(${x !== null ? x : '?'}, ${y !== null ? y : '?'}, ${z !== null ? z : '?'})`;

        const descParts = dedState.solved
            ? [`${realCount(p.target[0])}×`, PALETTE_Y[p.target[1]]?.name || '', PALETTE_Z[p.target[2]]?.name || '']
            : [
                x !== null ? `${realCount(x)}×` : 'Anzahl',
                y !== null ? (PALETTE_Y[y]?.name || '') : 'Farbe',
                z !== null ? (PALETTE_Z[z]?.name || '') : 'Symbol'
            ];

        dock.innerHTML = `
            <div class="aceternity-bento-card ded2-dock-card">
                <!-- Minimalistischer Dock-Header -->
                <div class="ded2-dock-head">
                    <div class="min-w-0">
                        <div class="ded2-dock-kicker mono">Gesuchte Karte</div>
                        <div class="ded2-dock-rem mono">
                            ${dedState.solved ? '✓ Eindeutig gelöst' : `Noch ${rem} / 125 möglich`}
                        </div>
                    </div>
                    <button type="button" onclick="window.BlinkDeduction.startNewPuzzle()"
                        class="ded2-mini-action" title="Neues Rätsel generieren">
                        Neu
                    </button>
                </div>

                <!-- Große, zentrierte Zielkarte -->
                <div class="ded2-hero-preview-wrap">
                    <div id="ded-target-card" class="ded2-target-card ${dedState.solved ? 'is-solved' : (hasFullGuess ? 'is-draft' : 'is-hidden-card')}">
                        ${targetInnerHtml}
                    </div>
                    <div class="ded2-hero-caption">
                        <span class="mono font-bold ded2-hero-coord">${coordStr}</span>
                        <span class="ded2-hero-desc">${descParts.join(' · ')}</span>
                    </div>
                </div>

                <!-- Kompakter Modus-Umschalter -->
                <div class="g3-seg-rail ${dedState.solved ? 'opacity-50 pointer-events-none' : ''}">
                    <button type="button" onclick="if(window.BlinkDeduction.isElimMode()) window.BlinkDeduction.toggleElimMode()"
                        class="g3-seg-btn ${!dedState.elimMode ? 'is-active' : ''}">
                        <span>Auswählen</span>
                    </button>
                    <button type="button" onclick="if(!window.BlinkDeduction.isElimMode()) window.BlinkDeduction.toggleElimMode()"
                        class="g3-seg-btn ${dedState.elimMode ? 'is-active' : ''}">
                        <span>✕ Ausschließen</span>
                    </button>
                </div>

                <!-- Aufgeräumte 3×5 Auswahlreihen -->
                <div class="ded2-picker-stack ${dedState.solved ? 'opacity-45 pointer-events-none' : ''}">
                    <div class="ded2-axis-row">
                        <span class="ded2-axis-label mono">X</span>
                        <div class="grid grid-cols-5 gap-1.5 flex-1">
                            ${X_ORDER.map(xv => {
                                const isSel = x === xv;
                                const isEl = dedState.eliminated.x.has(xv);
                                return `
                                    <button type="button"
                                        onclick="window.BlinkDeduction.selectAxisValue('x', ${xv}, false)"
                                        oncontextmenu="event.preventDefault(); window.BlinkDeduction.selectAxisValue('x', ${xv}, true)"
                                        class="ded-pick-btn ded2-pick-btn mono ${isSel ? 'is-sel' : ''} ${isEl ? 'is-elim' : ''}" title="${realCount(xv)} Symbole">
                                        ${realCount(xv)}
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <div class="ded2-axis-row">
                        <span class="ded2-axis-label mono">Y</span>
                        <div class="grid grid-cols-5 gap-1.5 flex-1">
                            ${[0, 1, 2, 3, 4].map(yv => {
                                const isSel = y === yv;
                                const isEl = dedState.eliminated.y.has(yv);
                                const col = PALETTE_Y[yv];
                                return `
                                    <button type="button"
                                        onclick="window.BlinkDeduction.selectAxisValue('y', ${yv}, false)"
                                        oncontextmenu="event.preventDefault(); window.BlinkDeduction.selectAxisValue('y', ${yv}, true)"
                                        class="ded-pick-btn ded2-pick-btn ${isSel ? 'is-sel' : ''} ${isEl ? 'is-elim' : ''}" title="${col.name}">
                                        <span class="ded-color-orb shrink-0" style="background:${col.hex}"></span>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <div class="ded2-axis-row">
                        <span class="ded2-axis-label mono">Z</span>
                        <div class="grid grid-cols-5 gap-1.5 flex-1">
                            ${[0, 1, 2, 3, 4].map(zv => {
                                const isSel = z === zv;
                                const isEl = dedState.eliminated.z.has(zv);
                                const sym = PALETTE_Z[zv];
                                const iconSvg = typeof getSymbolInnerSVG === 'function'
                                    ? `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0">${getSymbolInnerSVG(zv, 'currentColor', 'none', 1.15)}</svg>`
                                    : '';
                                return `
                                    <button type="button"
                                        onclick="window.BlinkDeduction.selectAxisValue('z', ${zv}, false)"
                                        oncontextmenu="event.preventDefault(); window.BlinkDeduction.selectAxisValue('z', ${zv}, true)"
                                        class="ded-pick-btn ded2-pick-btn ${isSel ? 'is-sel' : ''} ${isEl ? 'is-elim' : ''}" title="${sym.name}">
                                        ${iconSvg}
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>

                <!-- Aktionen -->
                <div class="pt-1 space-y-2">
                    ${dedState.solved ? (() => {
                        const recApi = window.BlinkPuzzleRecords;
                        const nextTier = recApi ? recApi.getNextTier(p.difficulty) : null;
                        const sm = dedState.lastSolveMeta;
                        const recordLine = (recApi && sm)
                            ? `<div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-[11px] mono">
                                <span class="font-bold text-emerald-200">Zeit: ${recApi.formatTime(sm.elapsedMs)}</span>
                                <span class="${sm.isNewRecord ? 'text-amber-300 font-bold' : 'text-slate-300'}">${sm.isNewRecord ? 'Neue Bestzeit' : `Bestzeit: ${recApi.formatTime(sm.bestMs)}`}</span>
                               </div>`
                            : '';
                        return `
                            ${recordLine}
                            <button type="button" onclick="window.BlinkDeduction.startNewPuzzle()"
                                class="modal-pill-cta w-full py-2.5 px-4 rounded-full font-bold text-xs tracking-wide transition">
                                Nächstes Rätsel →
                            </button>
                            ${nextTier ? `
                                <button type="button" onclick="if(window.BlinkGameHub&&window.BlinkGameHub.setDeductionDiff) window.BlinkGameHub.setDeductionDiff('${nextTier.id}'); window.BlinkDeduction.startNewPuzzle('${nextTier.id}')"
                                    class="g3-action-btn w-full py-2 px-4 rounded-full font-semibold text-xs tracking-wide transition">
                                    Nächste Stufe (${nextTier.label}) ↑
                                </button>
                            ` : ''}
                        `;
                    })() : `
                        <div class="flex items-center gap-2">
                            <button type="button" onclick="window.BlinkDeduction.submitGuess()"
                                class="modal-pill-cta flex-1 py-2.5 px-4 rounded-full font-bold text-xs tracking-wide transition">
                                Lösung prüfen
                            </button>
                            <button type="button" onclick="window.BlinkDeduction.useSmartHint()"
                                class="ded2-hint-btn" title="Einen klugen Ausschluss-Hinweis erhalten">
                                Hinweis
                            </button>
                        </div>
                    `}
                </div>
            </div>
        `;
    }

    function init() {
        loadStats();
        startNewPuzzle('iron');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 0);
    }

    window.BlinkDeduction = {
        init,
        startNewPuzzle,
        selectAxisValue,
        toggleElimMode,
        isElimMode: () => Boolean(dedState.elimMode),
        useSmartHint,
        submitGuess,
        renderDeductionUI,
        isSolved: () => Boolean(dedState.solved),
        getSolvedCount: () => dedState.stats.solvedTotal || 0,
        getDifficulty: () => dedState.difficulty
    };
})();
