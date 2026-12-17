// ============================================================================
// KURSSITZUNG 03: BLINK ALS MATCH-GRAPH (GRUNDLAGEN DER GRAPHENTHEORIE)
// Ausgerichtet an Kurs_Blink_Komplett.pptx (Folien 19–25) · 5×5 Aufgaben + Studio
// ============================================================================
(function initBlinkLesson03() {
    if (window.BlinkLesson03) return;
    const S = window.BlinkLessonShared;
    if (!S) return;

    const STORAGE_KEY = 'blink_lesson_03_v1';
    const API = 'BlinkLesson03';

    // INTERAKTIVES LIVE-MATCH-GRAPH-STUDIO (4 Presets zum Erkunden)
    const STUDIO_PRESETS = {
        mixed: {
            label: 'Gemischte Hand',
            desc: 'Typische Spielsituation: 2 isolierte Knoten (Deadlock) + eine dichte Dreier-Clique.',
            cards: [[1, 1, 0], [1, 3, 2], [4, 3, 0], [2, 1, 5], [3, 4, 3], [0, 5, 4]]
        },
        clique: {
            label: 'Vollständiger Graph K₆',
            desc: 'Alle 6 Karten teilen Farbe Blau (x₂ = 3) → jede mit jeder verbunden (15 Kanten, maximale Dynamik).',
            cards: [[1, 3, 0], [2, 3, 1], [3, 3, 2], [4, 3, 3], [0, 3, 4], [1, 3, 5]]
        },
        indep: {
            label: 'Unabhängige Menge',
            desc: 'Keine einzige Kante! Alle 5 Karten sind paarweise völlig verschieden → totaler Deadlock im normalen Blink.',
            cards: [[1, 1, 0], [2, 2, 1], [3, 3, 2], [4, 4, 3], [0, 5, 4]]
        },
        islands: {
            label: 'Zwei getrennte Inseln',
            desc: 'Zwei kleine Gruppen ohne Verbindung dazwischen — ein unzusammenhängender Graph.',
            cards: [[1, 1, 0], [1, 2, 3], [4, 1, 3], [2, 4, 5], [3, 4, 1], [0, 5, 5]]
        }
    };

    // 1. KNOTENGRAD & ISOLIERTE KNOTEN (1–5 · Mit echtem SVG-Match-Graph!)
    const DEG_TASKS = [
        {
            tag: 'Aufgabe 1 · Knotengrad ablesen',
            cards: [[1, 1, 0], [1, 3, 2], [4, 1, 4], [2, 5, 1], [3, 4, 5]],
            showDegrees: false,
            prompt: 'Welchen Knotengrad deg(A) hat die Karte A (1× Rot Stern) in diesem Match-Graph?',
            options: [
                { id: '1', text: 'deg(A) = 1' },
                { id: '2', text: 'deg(A) = 2' },
                { id: '3', text: 'deg(A) = 3' },
                { id: '4', text: 'deg(A) = 4' }
            ],
            answer: '2',
            explain: 'Richtig! Von Knoten A gehen genau 2 Kanten aus: zu B (gleiche Anzahl 1×) und zu C (gleiche Farbe Rot) → deg(A) = 2.'
        },
        {
            tag: 'Aufgabe 2 · Isolierter Knoten',
            cards: [[2, 3, 1], [2, 1, 4], [4, 3, 5], [1, 2, 0], [0, 1, 5]],
            showDegrees: false,
            prompt: 'Welcher Knoten in diesem Match-Graph ist isoliert (deg = 0 — eine reine Deadlock-Karte)?',
            options: [
                { id: 'B', text: 'Knoten B' },
                { id: 'C', text: 'Knoten C' },
                { id: 'D', text: 'Knoten D' },
                { id: 'E', text: 'Knoten E' }
            ],
            answer: 'D',
            explain: 'Genau! Knoten D = (1, 2, 0) hat weder Anzahl, Farbe noch Symbol mit A, B, C oder E gemeinsam → deg(D) = 0.'
        },
        {
            tag: 'Aufgabe 3 · Kanten zählen',
            cards: [[1, 1, 0], [1, 2, 3], [4, 2, 0], [2, 4, 5], [3, 4, 1]],
            showDegrees: true,
            prompt: 'Wie viele Kanten |E| besitzt dieser 5-Karten-Match-Graph insgesamt?',
            options: [
                { id: '3', text: '3 Kanten' },
                { id: '4', text: '4 Kanten' },
                { id: '5', text: '5 Kanten' },
                { id: '6', text: '6 Kanten' }
            ],
            answer: '4',
            explain: 'Perfekt! A–B–C bilden ein Dreieck (3 Kanten) und D–E eine einzelne Kante (1 Kante) → 3 + 1 = 4 Kanten (Gradsumme 2+2+2+1+1 = 8 = 2·4).'
        },
        {
            tag: 'Aufgabe 4 · Stärkste Brückenkarte',
            cards: [[3, 2, 1], [1, 2, 4], [3, 4, 5], [0, 3, 1], [2, 5, 0]],
            showDegrees: false,
            prompt: 'Welche Karte hat den höchsten Knotengrad und verknüpft die meisten anderen Karten?',
            options: [
                { id: 'A', text: 'Knoten A (deg = 3)' },
                { id: 'B', text: 'Knoten B (deg = 3)' },
                { id: 'C', text: 'Knoten C (deg = 3)' },
                { id: 'E', text: 'Knoten E (deg = 3)' }
            ],
            answer: 'A',
            explain: 'Richtig! A = (3,2,1) verbindet B (Farbe Grün), C (Anzahl 3×) und D (Symbol Dreieck) → deg(A) = 3, während E isoliert bleibt.'
        },
        {
            tag: 'Aufgabe 5 · Profi (Handschlaglemma)',
            cards: [[1, 1, 0], [1, 2, 0], [1, 3, 4], [2, 3, 4], [4, 2, 5], [0, 5, 1]],
            showDegrees: true,
            prompt: 'Nutze die angezeigten Knotengrade (ohne alle Linien einzeln abzuzählen): Wie viele Kanten |E| hat dieser Graph?',
            options: [
                { id: '5', text: '5 Kanten' },
                { id: '6', text: '6 Kanten' },
                { id: '7', text: '7 Kanten' },
                { id: '12', text: '12 Kanten' }
            ],
            answer: '5',
            explain: 'Meisterhaft (Handschlaglemma)! Die Grade sind 2, 3, 3, 1, 1, 0 → Summe = 10. Weil jede Kante genau 2 Endpunkte hat, gilt |E| = 10 / 2 = 5!'
        }
    ];

    // 2. STRUKTUR-SCANNER IM SVG-GRAPH (1–5 · Knoten direkt anklicken!)
    const SCAN_TASKS = [
        {
            tag: 'Aufgabe 1 · Clique finden',
            goalType: 'clique',
            need: 3,
            cards: [[2, 1, 0], [2, 3, 4], [2, 4, 1], [0, 2, 5], [3, 5, 2]],
            prompt: 'Klicke im Graph genau 3 Knoten an, die eine Clique (K₃) bilden — also alle paarweise miteinander verbunden sind.',
            explain: 'Volltreffer! A, B und C teilen alle die Anzahl 2× und bilden daher eine vollständige 3er-Clique.'
        },
        {
            tag: 'Aufgabe 2 · Unabhängige Menge',
            goalType: 'indep',
            need: 3,
            cards: [[1, 1, 0], [1, 3, 2], [2, 2, 1], [3, 4, 3], [1, 5, 4]],
            prompt: 'Klicke genau 3 Knoten an, die eine unabhängige Menge bilden — KEINE zwei von ihnen dürfen durch eine Kante verbunden sein!',
            explain: 'Stark! Zwischen diesen 3 Karten gibt es keine einzige Match-Kante → direkter Deadlock im normalen Blink.'
        },
        {
            tag: 'Aufgabe 3 · Große 4er-Clique',
            goalType: 'clique',
            need: 4,
            cards: [[1, 3, 0], [4, 3, 2], [2, 1, 5], [0, 3, 4], [3, 3, 1], [2, 5, 3]],
            prompt: 'Finde die 4er-Clique (K₄) im 6-Karten-Graph und klicke alle 4 dazugehörigen Knoten an.',
            explain: 'Perfekt! Alle 4 blauen Karten (A, B, D, E) sind paarweise verbunden und erzeugen 6 Kanten.'
        },
        {
            tag: 'Aufgabe 4 · 4er-Deadlock',
            goalType: 'indep',
            need: 4,
            cards: [[1, 1, 0], [2, 2, 1], [1, 2, 4], [3, 3, 2], [4, 4, 3], [3, 4, 0]],
            prompt: 'Klicke eine unabhängige Menge der Größe 4 an (4 Karten ohne eine einzige Kante dazwischen!).',
            explain: 'Genau! A, B, D und E sind in allen 3 Merkmalen paarweise verschieden — ein perfekter 4er-Deadlock.'
        },
        {
            tag: 'Aufgabe 5 · Profi · Verstecktes Merkmals-Dreieck',
            goalType: 'clique',
            need: 3,
            cards: [[1, 1, 0], [1, 2, 3], [4, 2, 0], [2, 5, 4], [3, 4, 5]],
            prompt: 'Profi-Herausforderung: Finde die 3er-Clique, obwohl KEIN einziges Merkmal bei allen 3 Karten gleich ist!',
            explain: 'Genial! A–B matchen über Anzahl (1×), B–C über Farbe (Grün) und A–C über Symbol (Stern) — eine echte K₃-Clique ganz ohne gemeinsames Merkmal!'
        }
    ];

    // 3. EXTREMFALL VOLLSTÄNDIGER GRAPH K_n (1–5 · Folie 23)
    const KN_QUIZ = [
        {
            tag: 'Aufgabe 1 · Grad in K₁₀',
            prompt: 'Im Extremfall teilen 10 Karten alle dasselbe Merkmal (vollständiger Match-Graph K₁₀). Welchen Grad hat jeder einzelne Knoten?',
            options: [
                { id: '8',  text: 'deg(v) = 8' },
                { id: '9',  text: 'deg(v) = 9' },
                { id: '10', text: 'deg(v) = 10' },
                { id: '45', text: 'deg(v) = 45' }
            ],
            answer: '9',
            explain: 'Richtig! Jeder der 10 Knoten ist mit allen 9 anderen Knoten verbunden (ohne Schlinge zu sich selbst) → deg(v) = 9.'
        },
        {
            tag: 'Aufgabe 2 · Kanten in K₁₀',
            prompt: 'Wie viele Kanten besitzt der vollständige Match-Graph K₁₀ aus 10 Karten?',
            options: [
                { id: '20', text: '20 Kanten' },
                { id: '45', text: '45 Kanten' },
                { id: '90', text: '90 Kanten' },
                { id: '100', text: '100 Kanten' }
            ],
            answer: '45',
            explain: 'Genau! Jeder der 10 Knoten hat Grad 9 → (10 · 9) / 2 = 45 Kanten (allgemein n·(n−1)/2).'
        },
        {
            tag: 'Aufgabe 3 · Kanten in K₆',
            prompt: 'Wie viele Kanten hat ein vollständiger Graph K₆ aus 6 Karten?',
            options: [
                { id: '12', text: '12 Kanten' },
                { id: '15', text: '15 Kanten' },
                { id: '18', text: '18 Kanten' },
                { id: '30', text: '30 Kanten' }
            ],
            answer: '15',
            explain: 'Richtig! 6 · 5 / 2 = 15 Kanten — genau wie im Preset „Vollständiger Graph K₆“ oben im Studio.'
        },
        {
            tag: 'Aufgabe 4 · Spieldynamik',
            prompt: 'Was bedeutet ein vollständiger Match-Graph (Clique) direkt für das Spielgefühl bei Blink?',
            options: [
                { id: 'max',  text: 'Jede Karte passt sofort auf jede andere → maximale Spieldynamik ohne Stocken.' },
                { id: 'stop', text: 'Keine Karte kann abgelegt werden → sofortiger Deadlock.' },
                { id: 'one',  text: 'Es gibt immer genau einen eindeutigen Spielzug.' },
                { id: 'none', text: 'Der Graph sagt nichts über mögliche Spielzüge aus.' }
            ],
            answer: 'max',
            explain: 'Genau! In einer Clique ist jeder Zug zwischen zwei beliebigen Karten erlaubt — das absolute Gegenteil einer unabhängigen Menge.'
        },
        {
            tag: 'Aufgabe 5 · Profi · Maximale Merkmals-Clique',
            prompt: 'Wie groß ist die größtmögliche Clique im 180er-Vollraum, bei der ALLE Karten ein einzelnes festes Merkmal teilen?',
            options: [
                { id: '25', text: '25 Karten' },
                { id: '30', text: '30 Karten (eine feste Farbe oder ein festes Symbol)' },
                { id: '36', text: '36 Karten (eine feste Anzahl: 6 Farben · 6 Symbole)' },
                { id: '60', text: '60 Karten' }
            ],
            answer: '36',
            explain: 'Stark aufgepasst! Fixiert man eine Farbe, gibt es 5 · 6 = 30 Karten — fixiert man aber eine ANZAHL, gibt es 6 · 6 = 36 Karten! Das ergibt eine riesige K₃₆-Clique mit 630 Kanten.'
        }
    ];

    // 4. AKTIVITÄT: GRAPHENPROBLEME MODELLIEREN (1–5 · Folie 21)
    const PROB_QUIZ = [
        {
            tag: 'Problem 1 · Turnierplan',
            prompt: 'In einem Blink-Kursturnier spielen 8 Personen genau einmal „jeder gegen jeden“. Wie modellierst du das als Graph — und wie viele Partien entstehen?',
            options: [
                { id: '28', text: 'Vollständiger Graph K₈ → 8 · 7 / 2 = 28 Partien' },
                { id: '56', text: 'Vollständiger Graph K₈ → 8 · 7 = 56 Partien' },
                { id: '16', text: 'Kreisgraph C₈ → 16 Partien' },
                { id: '64', text: 'Quadratgraph → 64 Partien' }
            ],
            answer: '28',
            explain: 'Richtig! Knoten = Personen, Kanten = Partien. Jedes Paar spielt genau einmal → K₈ mit 28 Kanten.'
        },
        {
            tag: 'Problem 2 · Kürzester Pfad',
            prompt: 'Karte A und Karte D matchen nicht. Im Match-Graph existiert aber der Weg A – B – C – D (und kein kürzerer). Was bedeutet die Pfadlänge 3 spielerisch?',
            options: [
                { id: '3moves', text: 'Man braucht mindestens 3 Ablegeschritte, um von A nach D zu gelangen.' },
                { id: '3cards', text: 'A und D teilen genau 3 Merkmale.' },
                { id: 'dead',   text: 'D kann niemals erreicht werden.' },
                { id: 'deg',    text: 'Sowohl A als auch D haben Knotengrad 3.' }
            ],
            answer: '3moves',
            explain: 'Genau! Die Länge des kürzesten Pfads im Match-Graph entspricht der minimalen Zahl an Spielzügen von einer Karte zur anderen.'
        },
        {
            tag: 'Problem 3 · Zusammenhang',
            prompt: 'Wann nennt man einen Match-Graph „nicht zusammenhängend“?',
            options: [
                { id: 'cycle', text: 'Wenn er mindestens ein Dreieck enthält.' },
                { id: 'split', text: 'Wenn er in mindestens zwei Teile zerfällt, zwischen denen gar kein Pfad existiert.' },
                { id: 'notkn', text: 'Sobald mindestens eine Kante zum vollständigen Graphen fehlt.' },
                { id: 'even',  text: 'Wenn alle Knoten einen geraden Grad haben.' }
            ],
            answer: 'split',
            explain: 'Perfekt! Ein unzusammenhängender Graph besteht aus getrennten „Inseln“ (Zusammenhangskomponenten) — wie im Preset „Zwei getrennte Inseln“ oben.'
        },
        {
            tag: 'Problem 4 · Unmögliche Gradfolge',
            prompt: 'Kann ein einfacher Graph mit 5 Knoten die Knotengrade (4, 4, 2, 1, 0) haben?',
            options: [
                { id: 'yes', text: 'Ja, denn die Summe 4+4+2+1+0 = 11 … Moment, fast!' },
                { id: 'no',  text: 'Nein — sowohl weil ein Knoten mit Grad 4 jeden anderen berühren muss (kein Grad 0 möglich!) als auch weil die Summe 11 ungerade ist.' },
                { id: 'maybe', text: 'Ja, aber nur bei gerichteten Graphen mit Schlingen.' },
                { id: 'blink', text: 'Ja, genau das tritt bei 5 Blink-Karten immer auf.' }
            ],
            answer: 'no',
            explain: 'Doppelt widerlegt! In einem 5-Knoten-Graphen zwingt deg = 4 alle anderen Knoten zu deg ≥ 1 — und obendrein muss die Gradsumme immer gerade sein.'
        },
        {
            tag: 'Problem 5 · Profi (3-regulärer Graph?)',
            prompt: 'Ist es möglich, 5 Karten so auszuwählen, dass JEDE der 5 Karten mit GENAU 3 der anderen 4 Karten matcht?',
            options: [
                { id: 'yes', text: 'Ja, man wählt einfach 5 passende Blink-Karten.' },
                { id: 'no',  text: 'Nein, das ist mathematisch unmöglich — denn 5 · 3 = 15 ist ungerade und kann nie 2 · |E| sein!' },
                { id: 'only125', text: 'Nur im 125er-Deck, nicht im 60er-Deck.' },
                { id: 'onlycol', text: 'Nur wenn alle 5 Karten verschiedene Farben haben.' }
            ],
            answer: 'no',
            explain: 'Eleganter Beweis in einer Zeile! Nach dem Handschlaglemma gilt ∑ deg(v) = 2|E|. Bei 5 Knoten mit Grad 3 wäre ∑ deg(v) = 15 (ungerade) — Widerspruch!'
        }
    ];

    // 5. PROFI-CHECK MATCH-GRAPH & GRAPHENTOOL (1–5 · Folie 24)
    const PROFI_QUIZ = [
        {
            tag: 'Profi 1 · Übersichtlichkeit',
            prompt: 'Warum wird ein Match-Graph auf dem Bildschirm ab etwa 20–60 Karten schnell unübersichtlich?',
            options: [
                { id: 'quad', text: 'Weil die Anzahl möglicher Kanten quadratisch mit der Knotenzahl wächst (bei 60 Karten entstehen hunderte sich kreuzende Kanten).' },
                { id: 'lim',  text: 'Weil Graphen mathematisch nur bis 12 Knoten definiert sind.' },
                { id: 'deg0', text: 'Weil ab 20 Karten alle Knoten isoliert werden.' },
                { id: '3d',   text: 'Weil ein Graph keine Knotengrade mehr besitzt.' }
            ],
            answer: 'quad',
            explain: 'Richtig! Im 60er-Blink-Deck hat jeder Knoten im Schnitt ~26 Nachbarn — das ergibt fast 800 Kanten („Haarball-Effekt“). Deshalb braucht man clevere Layouts oder Abstraktionen!'
        },
        {
            tag: 'Profi 2 · Größte unabhängige Menge',
            prompt: 'Wie viele Knoten kann eine unabhängige Menge im gesamten Blink-Match-Graph HÖCHSTENS enthalten?',
            options: [
                { id: '3', text: 'Höchstens 3 Knoten' },
                { id: '5', text: 'Höchstens 5 Knoten' },
                { id: '6', text: 'Höchstens 6 Knoten' },
                { id: '12', text: 'Höchstens 12 Knoten' }
            ],
            answer: '5',
            explain: 'Genau! Da es nur 5 Anzahlen gibt, erzwingt jede 6. Karte mindestens eine Match-Kante (Schubfachprinzip). Diese maximalen 5er-Mengen sind unser Hauptthema in Sitzung 4: die Cluster!'
        },
        {
            tag: 'Profi 3 · Abstraktion',
            prompt: 'Zwei verschiedene Mengen aus je 4 Blink-Karten liefern exakt denselben Match-Graph (ein Quadrat ohne Diagonalen). Was geht beim Übergang zum Graphen bewusst verloren?',
            options: [
                { id: 'edge', text: 'Welche Karten miteinander matchen.' },
                { id: 'feat', text: 'Die konkreten Farben/Symbole — der Graph speichert nur noch die reine Verbindungsstruktur.' },
                { id: 'deg',  text: 'Die Knotengrade der Karten.' },
                { id: 'cnt',  text: 'Die Anzahl der Karten.' }
            ],
            answer: 'feat',
            explain: 'Perfekt! Genau diese Abstraktion macht die Graphentheorie so mächtig: Völlig verschiedene Spielsituationen lassen sich strukturell als derselbe Graph erkennen.'
        },
        {
            tag: 'Profi 4 · Deadlock erkennen',
            prompt: 'In einer Blink-Situation liegen 2 Ablagestapel und du hältst 3 Handkarten. Wie erkennst du im Match-Graph sofort, dass du gar keinen Zug hast?',
            options: [
                { id: 'noedge', text: 'Zwischen den 2 Ablage-Knoten und deinen 3 Hand-Knoten existiert keine einzige verbindende Kante.' },
                { id: 'alldeg', text: 'Deine 3 Handkarten bilden eine Clique.' },
                { id: 'ab',     text: 'Die beiden Ablagestapel sind nicht miteinander verbunden.' },
                { id: 'k5',     text: 'Alle 5 Karten bilden zusammen einen vollständigen Graphen.' }
            ],
            answer: 'noedge',
            explain: 'Richtig! Ob deine Handkarten untereinander matchen, hilft dir nicht — entscheidend ist, dass es keine einzige Kante zwischen der Teilmenge „Hand“ und der Teilmenge „Ablage“ gibt!'
        },
        {
            tag: 'Profi 5 · Cliquen-Irrtum',
            prompt: 'Stimmt die Aussage: „Wenn 3 Blink-Karten im Match-Graph eine Clique (K₃) bilden, müssen alle 3 Karten mindestens ein Merkmal gemeinsam haben“?',
            options: [
                { id: 'true',  text: 'Ja, sonst könnten nicht alle drei paarweise matchen.' },
                { id: 'false', text: 'Nein! Je zwei Karten können über ein ANDERES Merkmal matchen (z. B. Anzahl, Farbe, Symbol im Kreis).' },
                { id: 'only5', text: 'Nur bei 5 Karten, bei 3 Karten stimmt es immer.' },
                { id: 'col',   text: 'Sie müssen zumindest dieselbe Farbe teilen.' }
            ],
            answer: 'false',
            explain: 'Genau wie in Aufgabe 2.5! (1,1,0), (1,2,3) und (4,2,0) bilden eine echte K₃-Clique ganz ohne gemeinsames Merkmal aller drei!'
        }
    ];

    const DEFAULT_STATE = {
        studioPreset: 'mixed',
        studioNode: -1,
        degIdx: 0, degAnswers: {},
        scanIdx: 0, scanPicks: { 0: [], 1: [], 2: [], 3: [], 4: [] }, scanStatus: {},
        knIdx: 0, knAnswers: {},
        probIdx: 0, probAnswers: {},
        profiIdx: 0, profiAnswers: {},
        obsText: '', obsSentAt: null,
        qList: []
    };

    let st = loadState();
    const subs = S.createSubmissionController(3, {
        obsLabel: 'Match-Graph-Analysen',
        qLabel: 'Fragen zu Graphen'
    });

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    scanPicks: { 0: [], 1: [], 2: [], 3: [], 4: [], ...(p.scanPicks || {}) },
                    qList: Array.isArray(p.qList) ? p.qList : []
                };
            }
        } catch (e) {}
        return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }

    function saveState() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
    }

    function getProgress() {
        let done = 0;
        done += DEG_TASKS.filter((q, i) => st.degAnswers[i] === q.answer).length;
        done += SCAN_TASKS.filter((_, i) => st.scanStatus[i] === 'ok').length;
        done += KN_QUIZ.filter((q, i) => st.knAnswers[i] === q.answer).length;
        done += PROB_QUIZ.filter((q, i) => st.probAnswers[i] === q.answer).length;
        done += PROFI_QUIZ.filter((q, i) => st.profiAnswers[i] === q.answer).length;
        return { done, total: 25 };
    }

    function renderIntoHost() {
        if (!S.isLessonVisible(3)) return;
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    // Studio
    function setStudioPreset(key) {
        if (!STUDIO_PRESETS[key]) return;
        st.studioPreset = key;
        st.studioNode = -1;
        S.playTick();
        saveState();
        renderIntoHost();
    }
    function clickStudioNode(i) {
        st.studioNode = (st.studioNode === i) ? -1 : i;
        S.playTick();
        renderIntoHost();
    }

    // Aufgabe 1
    function selectDeg(i) { st.degIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepDeg(d) { st.degIdx = (st.degIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerDeg(id) { st.degAnswers[st.degIdx] = id; S.playFeedback(id === DEG_TASKS[st.degIdx].answer); saveState(); renderIntoHost(); }

    // Aufgabe 2 (Struktur-Scanner)
    function selectScan(i) { st.scanIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepScan(d) { st.scanIdx = (st.scanIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function toggleScanNode(nodeIdx) {
        const cur = [...(st.scanPicks[st.scanIdx] || [])];
        const pos = cur.indexOf(nodeIdx);
        if (pos >= 0) cur.splice(pos, 1);
        else cur.push(nodeIdx);
        st.scanPicks[st.scanIdx] = cur;
        delete st.scanStatus[st.scanIdx];
        S.playTick();
        saveState();
        renderIntoHost();
    }
    function checkScan() {
        const task = SCAN_TASKS[st.scanIdx];
        const picks = st.scanPicks[st.scanIdx] || [];
        if (picks.length !== task.need) {
            st.scanStatus[st.scanIdx] = 'bad';
            S.playFeedback(false);
            saveState();
            renderIntoHost();
            return;
        }
        const chosen = picks.map(i => task.cards[i]);
        let ok = true;
        for (let i = 0; i < chosen.length; i++) {
            for (let j = i + 1; j < chosen.length; j++) {
                const m = S.isMatch(chosen[i], chosen[j]);
                if (task.goalType === 'clique' && !m) ok = false;
                if (task.goalType === 'indep' && m) ok = false;
            }
        }
        st.scanStatus[st.scanIdx] = ok ? 'ok' : 'bad';
        S.playFeedback(ok, ok);
        saveState();
        renderIntoHost();
    }

    // Aufgabe 3, 4, 5
    function selectKn(i) { st.knIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepKn(d) { st.knIdx = (st.knIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerKn(id) { st.knAnswers[st.knIdx] = id; S.playFeedback(id === KN_QUIZ[st.knIdx].answer); saveState(); renderIntoHost(); }

    function selectProb(i) { st.probIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepProb(d) { st.probIdx = (st.probIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerProb(id) { st.probAnswers[st.probIdx] = id; S.playFeedback(id === PROB_QUIZ[st.probIdx].answer); saveState(); renderIntoHost(); }

    function selectProfi(i) { st.profiIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepProfi(d) { st.profiIdx = (st.profiIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerProfi(id) { st.profiAnswers[st.profiIdx] = id; S.playFeedback(id === PROFI_QUIZ[st.profiIdx].answer); saveState(); renderIntoHost(); }

    // Abgaben
    function updateObs(v) { st.obsText = String(v || '').slice(0, 700); saveState(); }
    async function submitObs() {
        const text = String(st.obsText || '').trim();
        if (!text) { S.toast('Bitte zuerst eine Analyse eintragen.', 'warn'); return; }
        const res = await subs.submit('observation', text);
        if (res.ok) {
            st.obsSentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        }
        saveState();
        S.playTick();
        S.toast(res.ok ? 'Match-Graph-Analyse an die Kursleitung gesendet!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }
    async function addQuestion() {
        const inp = document.getElementById('l3-q-input');
        if (!inp) return;
        const text = inp.value.trim();
        if (!text) return;
        st.qList.push({ id: Date.now().toString(36), text: text.slice(0, 320) });
        inp.value = '';
        saveState();
        S.playTick();
        const res = await subs.submit('question', text);
        S.toast(res.ok ? 'Frage an die Kursleitung gesendet!' : 'Frage lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }
    function removeQuestion(id) {
        st.qList = st.qList.filter(q => q.id !== id);
        S.playTick();
        saveState();
        renderIntoHost();
    }

    function render(container) {
        if (!container) return;
        const prog = getProgress();

        // Studio Graph
        const preset = STUDIO_PRESETS[st.studioPreset] || STUDIO_PRESETS.mixed;
        const studioG = S.renderRelationGraphSVG(preset.cards, {
            mode: 'match',
            activeIdx: st.studioNode,
            onclickNodeExpr: `window.${API}.clickStudioNode`,
            showDegrees: true
        });
        const isoCount = studioG.degrees.filter(d => d === 0).length;

        // Aufgabe 2 Scanner
        const sTask = SCAN_TASKS[st.scanIdx];
        const sPicks = st.scanPicks[st.scanIdx] || [];
        const sStat = st.scanStatus[st.scanIdx];
        const sSolved = SCAN_TASKS.filter((_, i) => st.scanStatus[i] === 'ok').length;
        const scanG = S.renderRelationGraphSVG(sTask.cards, {
            mode: 'match',
            selectedIndices: sPicks,
            onclickNodeExpr: `window.${API}.toggleScanNode`,
            showDegrees: true
        });

        container.innerHTML = `
            <div class="l1-flow max-w-3xl mx-auto space-y-12 pb-6">

                ${S.renderHeader({
                    lessonNum: 3,
                    lead: 'Um Spielzüge, Dynamik und Blockaden auf einen Blick zu erkennen, übersetzen wir die Match-Relation in einen Graphen: Knoten sind Karten, Kanten sind gültige Matches.',
                    goals: [
                        'Grundbegriffe: Knoten, Kanten, Grad, Clique & unabhängige Menge',
                        'Graphenprobleme selbst modellieren & lösen',
                        'Match-Graphen analysieren & das Website-Graphentool testen'
                    ],
                    done: prog.done,
                    total: prog.total
                })}

                <!-- INTERAKTIVES LIVE-MATCH-GRAPH-STUDIO -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Exkurs · Live-Match-Graph-Studio</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Grundideen der Graphentheorie erleben</h3>
                    </div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        <div class="l1-inner p-3"><div class="font-semibold kl-heading">Graph (V, E)</div><p class="kl-muted text-[11px] mt-0.5">Knoten = Karten · Kanten = Matches</p></div>
                        <div class="l1-inner p-3"><div class="font-semibold kl-heading">Knotengrad deg(v)</div><p class="kl-muted text-[11px] mt-0.5">Anzahl Kanten · deg=0 → isoliert</p></div>
                        <div class="l1-inner p-3"><div class="font-semibold kl-heading">Clique Kₙ</div><p class="kl-muted text-[11px] mt-0.5">Alle paarweise verbunden · hohes Tempo</p></div>
                        <div class="l1-inner p-3"><div class="font-semibold kl-heading">Unabhängig</div><p class="kl-muted text-[11px] mt-0.5">Keine Kanten · keine Spielzüge</p></div>
                    </div>

                    <div class="l1-inner p-5 space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex flex-wrap gap-1.5">
                                ${Object.entries(STUDIO_PRESETS).map(([k, pr]) => `
                                    <button type="button" onclick="window.${API}.setStudioPreset('${k}')"
                                        class="px-3 py-1.5 rounded-full text-[11px] font-medium transition-all ${st.studioPreset === k ? 'bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/40' : 'bg-white/[0.04] kl-muted hover:text-white'}">
                                        ${pr.label}
                                    </button>
                                `).join('')}
                            </div>
                            <span class="mono text-[11px] kl-muted">|V|=${preset.cards.length} · |E|=${studioG.edgeCount} · isoliert: ${isoCount}</span>
                        </div>
                        <p class="text-xs kl-muted">${preset.desc} <span class="kl-heading">Klicke einen Knoten an, um seine Kanten hervorzuheben.</span></p>
                        ${studioG.html}
                        ${st.studioNode >= 0 ? `
                            <div class="text-xs text-center kl-heading mono">
                                Knoten ${String.fromCharCode(65 + st.studioNode)}: ${S.cardLabel(preset.cards[st.studioNode])} · (${preset.cards[st.studioNode].join(', ')}) · deg = ${studioG.degrees[st.studioNode]}
                            </div>
                        ` : ''}
                    </div>
                </section>

                <!-- AUFGABE 1: KNOTENGRAD & ISOLIERTE KNOTEN (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 1 · Knotengrad & Deadlock',
                    title: 'Match-Graphen lesen',
                    intro: 'Lies Knotengrade, isolierte Knoten und Kantenanzahlen direkt aus den 5 Match-Graphen ab.',
                    items: DEG_TASKS,
                    idx: st.degIdx,
                    answers: st.degAnswers,
                    apiName: API,
                    selectFn: 'selectDeg',
                    stepFn: 'stepDeg',
                    answerFn: 'answerDeg',
                    extraVisualHtml: (q) => S.renderRelationGraphSVG(q.cards, { mode: 'match', showDegrees: q.showDegrees }).html
                })}

                <!-- AUFGABE 2: STRUKTUR-SCANNER IM SVG-GRAPH (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="l1-step-tag">Aufgabe 2 · Cliquen vs. unabhängige Mengen</div>
                            <h3 class="text-base font-semibold kl-heading mt-0.5">Strukturen direkt im Graph markieren</h3>
                        </div>
                        ${S.renderFiveDots(5, st.scanIdx, i => st.scanStatus[i] === 'ok' ? 'ok' : (st.scanStatus[i] === 'bad' ? 'bad' : ''), `window.${API}.selectScan`)}
                    </div>
                    <div class="l1-inner p-6 space-y-4">
                        <div class="flex items-center justify-between text-[11px] kl-muted">
                            <span class="mono font-medium kl-heading">${sTask.tag}</span>
                            <span class="mono">${sSolved}/5 gelöst</span>
                        </div>
                        <p class="text-sm font-medium kl-heading leading-relaxed">${sTask.prompt}</p>
                        ${scanG.html}
                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <span class="text-xs kl-muted">Ausgewählt: <span class="mono kl-heading">${sPicks.length} / ${sTask.need}</span> ${sPicks.length ? `(${sPicks.map(i => String.fromCharCode(65 + i)).join(', ')})` : ''}</span>
                            <button type="button" onclick="window.${API}.checkScan()" class="modal-pill-cta px-5 py-2 rounded-full text-xs font-semibold">
                                Auswahl prüfen
                            </button>
                        </div>
                        ${sStat ? `
                            <div class="text-xs leading-relaxed p-3.5 rounded-xl ${sStat === 'ok' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}">
                                ${sStat === 'ok' ? sTask.explain : `Noch nicht ganz: Markiere genau ${sTask.need} Knoten, die ${sTask.goalType === 'clique' ? 'alle paarweise durch eine Kante verbunden sind' : 'gar keine Kante untereinander besitzen'}.`}
                            </div>
                        ` : ''}
                        <div class="flex items-center justify-between pt-1">
                            <button type="button" onclick="window.${API}.stepScan(-1)" class="ca-link-action">← Zurück</button>
                            <button type="button" onclick="window.${API}.stepScan(1)" class="ca-link-action">Nächste →</button>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 3: EXTREMFALL VOLLSTÄNDIGER GRAPH K_n (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 3 · Extremfall (Folie 23)',
                    title: 'Vollständige Match-Graphen Kₙ',
                    intro: 'Was passiert, wenn alle Karten einer Menge dasselbe Merkmal teilen — wie etwa 10 Karten mit gleicher Farbe?',
                    items: KN_QUIZ,
                    idx: st.knIdx,
                    answers: st.knAnswers,
                    apiName: API,
                    selectFn: 'selectKn',
                    stepFn: 'stepKn',
                    answerFn: 'answerKn'
                })}

                <!-- AUFGABE 4: GRAPHENPROBLEME MODELLIEREN (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 4 · Aktivität (Folie 21)',
                    title: 'Graphenprobleme modellieren & lösen',
                    intro: 'Übersetze kurze Alltags- und Spielprobleme in Graphen, Pfade und Gradfolgen.',
                    items: PROB_QUIZ,
                    idx: st.probIdx,
                    answers: st.probAnswers,
                    apiName: API,
                    selectFn: 'selectProb',
                    stepFn: 'stepProb',
                    answerFn: 'answerProb'
                })}

                <!-- DIREKTSPRUNG GRAPHENTOOL -->
                <section class="l1-chapter">
                    <div class="l1-inner l1-inner-accent p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Website-Tool · Sicherung</div>
                            <h3 class="text-sm font-semibold kl-heading">Graphentool auf der Website testen</h3>
                            <p class="text-xs kl-muted leading-relaxed">
                                Teste größere Kartenmengen und verschiedene Layouts im Grundlegenden Modell. Ab wann wird ein Match-Graph unübersichtlich?
                            </p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openBasicModel('graph')" class="modal-pill-cta px-5 py-2.5 rounded-full text-xs font-semibold shrink-0">
                            Graphentool öffnen →
                        </button>
                    </div>
                </section>

                <!-- AUFGABE 5: PROFI-CHECK (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 5 · Profi-Check',
                    title: 'Match-Graphen meistern',
                    intro: 'Fünf Knacknüsse zur Übersichtlichkeit, Deadlock-Erkennung und Cliquen-Struktur.',
                    items: PROFI_QUIZ,
                    idx: st.profiIdx,
                    answers: st.profiAnswers,
                    apiName: API,
                    selectFn: 'selectProfi',
                    stepFn: 'stepProfi',
                    answerFn: 'answerProfi'
                })}

                <!-- LIVE-ABGABE & ADMIN-BOARD -->
                <section class="l1-chapter space-y-5">
                    <div>
                        <div class="l1-step-tag">Sicherung · Live-Abgabe</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Eure Match-Graph-Analyse</h3>
                    </div>
                    ${S.renderGuestNameBar()}
                    <div class="l1-note-box">
                        <div class="flex items-center justify-between gap-2">
                            <label class="text-xs font-medium kl-heading">Wann entstehen Cliquen, wann Deadlocks — und ab wann wird ein Graph unübersichtlich?</label>
                            ${st.obsSentAt ? `<span class="text-[11px] text-emerald-400">Gesendet (${st.obsSentAt})</span>` : ''}
                        </div>
                        <textarea rows="2" oninput="window.${API}.updateObs(this.value)"
                            placeholder="Eure Gruppenergebnisse aus der Match-Graph-Analyse…">${S.esc(st.obsText)}</textarea>
                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitObs()" class="g3-action-btn px-4 py-1.5 rounded-full text-xs font-medium">
                                Analyse absenden
                            </button>
                        </div>
                    </div>
                    <div class="l1-inner p-5 space-y-3">
                        <label class="text-xs font-medium kl-heading block">Offene Frage zur Graphentheorie</label>
                        <div class="flex flex-wrap gap-2">
                            <input id="l3-q-input" type="text" maxlength="320"
                                onkeydown="if(event.key==='Enter'){event.preventDefault();window.${API}.addQuestion();}"
                                placeholder="Welche Graphen-Frage möchtest du im Plenum klären?"
                                class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">
                            <button type="button" onclick="window.${API}.addQuestion()" class="modal-pill-cta px-4 py-2 rounded-full text-xs font-semibold">Absenden</button>
                        </div>
                        ${st.qList.length > 0 ? `
                            <div class="space-y-2 pt-1">
                                ${st.qList.map((q, qi) => `
                                    <div class="p-3 rounded-xl bg-black/15 flex items-start justify-between gap-3 text-xs">
                                        <span class="kl-heading leading-relaxed"><span class="mono kl-muted mr-2">${qi + 1}.</span>${S.esc(q.text)}</span>
                                        <button type="button" onclick="window.${API}.removeQuestion('${q.id}')" class="kl-muted hover:text-rose-400 text-xs shrink-0">✕</button>
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                    ${subs.renderHost(API)}
                    ${S.renderFooterNav(4, 'Vom Gegenteil der Cliquen — Cluster & Startkartentrios')}
                </section>
            </div>
        `;

        if (typeof enhanceCustomSelects === 'function') enhanceCustomSelects();
        subs.onRendered();
    }

    S.registerLesson(3, {
        render,
        getProgress,
        setStudioPreset, clickStudioNode,
        selectDeg, stepDeg, answerDeg,
        selectScan, stepScan, toggleScanNode, checkScan,
        selectKn, stepKn, answerKn,
        selectProb, stepProb, answerProb,
        selectProfi, stepProfi, answerProfi,
        updateObs, submitObs, addQuestion, removeQuestion,
        setAdminTab: subs.setTab,
        refreshAdminBoard: () => subs.fetch(true),
        deleteAdminItem: subs.deleteItem,
        copyAdminBoard: subs.copyActive
    });
})();
