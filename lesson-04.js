// ============================================================================
// KURSSITZUNG 04: ERARBEITUNG DER CLUSTER UND SKTS
// Ausgerichtet an Kurs_Blink_Komplett.pptx (Folien 26–32) · 5×5 Aufgaben + Studio
// ============================================================================
(function initBlinkLesson04() {
    if (window.BlinkLesson04) return;
    const S = window.BlinkLessonShared;
    if (!S) return;

    const STORAGE_KEY = 'blink_lesson_04_v1';
    const API = 'BlinkLesson04';

    // 1. SKT- & CLUSTER-BAUKASTEN (1–5 · Karten anklicken!)
    const BUILD_TASKS = [
        {
            tag: 'Aufgabe 1 · SKT vervollständigen',
            prompt: 'Die ersten 2 Karten sind vorgegeben. Klicke genau 1 passende dritte Karte an, sodass ein gültiges Startkartentrio (SKT) entsteht.',
            fixed: [[1, 1, 0], [2, 2, 1]],
            pool: [[3, 1, 2], [3, 3, 2], [1, 4, 3], [4, 2, 5]],
            need: 1,
            hideCoords: false,
            explain: 'Perfekt! (3, 3, 2) teilt weder Anzahl (3∉{1,2}), Farbe (Blau∉{Rot,Grün}) noch Symbol (Tropfen∉{Stern,Dreieck}) → gültiges SKT!'
        },
        {
            tag: 'Aufgabe 2 · Eigenes SKT finden',
            prompt: 'Klicke aus diesen 6 Karten genau 3 Karten an, die zusammen ein Startkartentrio (SKT) bilden (alle 3 Merkmale paarweise verschieden).',
            fixed: [],
            pool: [[1, 1, 0], [1, 3, 2], [2, 2, 1], [3, 4, 3], [2, 4, 0], [4, 1, 3]],
            need: 3,
            hideCoords: false,
            explain: 'Stark! Jedes Paar der 3 ausgewählten Karten hat Hamming-Abstand d_H = 3 — das perfekte Startkartentrio!'
        },
        {
            tag: 'Aufgabe 3 · SKT zum 5er-Cluster ausbauen',
            prompt: 'Ein SKT aus 3 Karten liegt bereits aus. Klicke genau 2 weitere Karten an, um ein vollständiges 5er-Cluster zu bilden!',
            fixed: [[1, 0, 0], [2, 1, 1], [3, 2, 2]],
            pool: [[4, 3, 3], [0, 4, 4], [4, 1, 5], [0, 3, 2], [3, 5, 4]],
            need: 2,
            hideCoords: false,
            explain: 'Genau! Mit (4,3,3) und (0,4,4) sind alle 5 Anzahlen (1×, 2×, 3×, 4×, 5×), 5 verschiedene Farben und 5 verschiedene Symbole abgedeckt!'
        },
        {
            tag: 'Aufgabe 4 · 5er-Cluster aus 7 Karten',
            prompt: 'In diesen 7 Karten steckt ein vollständiges 5er-Cluster. Klicke genau die 5 Karten an, die paarweise kein einziges Merkmal teilen!',
            fixed: [],
            pool: [[0, 0, 0], [1, 1, 1], [1, 2, 4], [2, 2, 2], [3, 3, 3], [4, 4, 4], [2, 0, 3]],
            need: 5,
            hideCoords: false,
            explain: 'Volltreffer! Die 5 Karten (0,0,0), (1,1,1), (2,2,2), (3,3,3) und (4,4,4) bilden ein lupenreines 5er-Cluster!'
        },
        {
            tag: 'Aufgabe 5 · Profi (ohne Koordinaten)',
            prompt: 'Profi-Challenge wie in der Daily Challenge: Finde das 5er-Cluster unter diesen 7 Karten ganz ohne Koordinaten-Hinweis!',
            fixed: [],
            pool: [[1, 3, 0], [2, 1, 4], [3, 2, 1], [3, 3, 5], [4, 4, 2], [0, 5, 3], [2, 5, 0]],
            need: 5,
            hideCoords: true,
            explain: 'Meisterhaft! 1× Blau Stern, 2× Rot Blume, 3× Grün Dreieck, 4× Gelb Tropfen und 5× Grau Mond haben paarweise d_H = 3!'
        }
    ];

    // 2. WARUM IST BEI 5 SCHLUSS? (1–5 · Folie 26–27)
    const MAX5_QUIZ = [
        {
            tag: 'Aufgabe 1 · Einstieg (Folie 26)',
            prompt: 'Du siehst drei besondere Karten: (1,1,0), (2,3,2) und (4,2,5). Nach welchem Prinzip wurden sie ausgewählt?',
            options: [
                { id: 'same', text: 'Alle drei teilen mindestens ein Merkmal.' },
                { id: 'diff', text: 'Sie sind paarweise in ALLEN 3 Merkmalen verschieden (d_H = 3).' },
                { id: 'sum',  text: 'Ihre Koordinaten addieren sich jeweils zu 5.' },
                { id: 'seq',  text: 'Nur die Anzahlen sind verschieden, Farben dürfen sich wiederholen.' }
            ],
            answer: 'diff',
            explain: 'Genau! 3 Karten mit paarweise d_H = 3 nennen wir ein Startkartentrio (SKT).'
        },
        {
            tag: 'Aufgabe 2 · Wie viele passen noch?',
            prompt: 'Zu diesem SKT aus 3 Karten sollen weitere Karten nach exakt demselben Prinzip hinzugefügt werden. Wie viele passen HÖCHSTENS noch dazu?',
            options: [
                { id: '1', text: 'Höchstens 1 weitere Karte (insgesamt 4)' },
                { id: '2', text: 'Höchstens 2 weitere Karten (insgesamt 5)' },
                { id: '3', text: 'Höchstens 3 weitere Karten (insgesamt 6)' },
                { id: '7', text: 'Bis zu 7 weitere Karten (insgesamt 10)' }
            ],
            answer: '2',
            explain: 'Richtig! Mit 2 weiteren Karten erreichen wir das Maximum von 5 Karten — ein vollständiges Cluster.'
        },
        {
            tag: 'Aufgabe 3 · Begründung (Schubfachprinzip)',
            prompt: 'Warum kann es im Blink-Deck (5 Anzahlen, 6 Farben, 6 Symbole) NIEMALS ein 6er-Cluster geben?',
            options: [
                { id: 'cnt', text: 'Weil es nur 5 verschiedene Anzahlen gibt — unter 6 Karten müssen mindestens 2 dieselbe Anzahl besitzen.' },
                { id: '60',  text: 'Weil das Deck nur 60 Karten enthält und 60 nicht durch 6 teilbar ist.' },
                { id: 'col', text: 'Weil es nur 5 Farben gibt.' },
                { id: 'sym', text: 'Weil das Symbol Blitz nicht in Clustern vorkommen darf.' }
            ],
            answer: 'cnt',
            explain: 'Exakt das Schubfachprinzip! 6 Karten auf 5 mögliche Anzahlen verteilt erzwingen garantiert mindestens ein Paar mit gleicher Anzahl (d_H ≤ 2).'
        },
        {
            tag: 'Aufgabe 4 · Fehlende 5. Karte',
            prompt: 'Vier Karten eines Clusters nutzen die Anzahlen {1×, 2×, 4×, 5×}, 4 Farben und 4 Symbole. Wie viele Möglichkeiten bleiben für die ANZAHL der 5. Karte?',
            options: [
                { id: '1', text: 'Genau 1 Möglichkeit (zwingend 3×), während bei Farbe und Symbol im 60er-Deck je 2 Werte frei bleiben.' },
                { id: '2', text: '2 Möglichkeiten für die Anzahl und je 1 für Farbe und Symbol.' },
                { id: '0', text: 'Gar keine — die 5. Karte ist unmöglich.' },
                { id: '4', text: '4 Möglichkeiten für die Anzahl.' }
            ],
            answer: '1',
            explain: 'Genau! Die 5. Anzahl (3×) ist erzwungen; aus den je 2 übrigen Farben und 2 übrigen Symbolen gibt es im 180er-Vollraum noch 2 · 2 = 4 mögliche Abschlusskarten.'
        },
        {
            tag: 'Aufgabe 5 · Profi · Verallgemeinerung',
            prompt: 'Stell dir ein abgewandeltes Spiel mit 4 Anzahlen, 7 Farben und 8 Symbolen vor. Wie groß ist dort ein maximales Cluster?',
            options: [
                { id: '4', text: '4 Karten — immer das Minimum der Merkmalsanzahlen: min(4, 7, 8) = 4.' },
                { id: '7', text: '7 Karten.' },
                { id: '8', text: '8 Karten — immer das Maximum.' },
                { id: '6', text: '6 Karten (der Durchschnitt).' }
            ],
            answer: '4',
            explain: 'Perfekt verallgemeinert! Das kleinste Merkmal bildet immer den Flaschenhals — bei 5 Karten gäbe es bereits 2 mit derselben Anzahl!'
        }
    ];

    // 3. DIE NEUE CLUSTER-RELATION ~_C (1–5 · Folie 28–29)
    const CREL_QUIZ = [
        {
            tag: 'Aufgabe 1 · Definition',
            prompt: 'Wie lautet die exakte mathematische Definition der Cluster-Relation a ~_C b über den Hamming-Abstand?',
            options: [
                { id: 'd3', text: 'a ~_C b  ⇔  d_H(a, b) = 3  (alle drei Merkmale sind verschieden)' },
                { id: 'd2', text: 'a ~_C b  ⇔  d_H(a, b) ≥ 2' },
                { id: 'd1', text: 'a ~_C b  ⇔  d_H(a, b) = 1' },
                { id: 'd0', text: 'a ~_C b  ⇔  d_H(a, b) ≤ 2' }
            ],
            answer: 'd3',
            explain: 'Richtig! a ~_C b ist die exakte logische Negation der Match-Relation: Kein Match ⇔ Cluster-Beziehung!'
        },
        {
            tag: 'Aufgabe 2 · Reflexivität?',
            prompt: 'Gilt a ~_C a (ist die Cluster-Relation reflexiv)?',
            options: [
                { id: 'yes', text: 'Ja, jede Karte clustert mit sich selbst.' },
                { id: 'no',  text: 'Nein — eine Karte stimmt in allen 3 Merkmalen mit sich selbst überein (d_H = 0 ≠ 3).' },
                { id: 'only0', text: 'Nur für die Karte (0, 0, 0).' },
                { id: 'half', text: 'Nur wenn alle 3 Koordinaten der Karte verschieden sind.' }
            ],
            answer: 'no',
            explain: 'Genau! Die Cluster-Relation ist sogar streng irreflexiv: keine einzige Karte steht zu sich selbst in Relation.'
        },
        {
            tag: 'Aufgabe 3 · Symmetrie & Transitivität',
            prompt: 'Welche Kombination von Eigenschaften gilt für die Cluster-Relation ~_C?',
            options: [
                { id: 'nsnt', text: 'Nicht reflexiv ✗ · Symmetrisch ✓ · Nicht transitiv ✗' },
                { id: 'nst',  text: 'Nicht reflexiv ✗ · Symmetrisch ✓ · Transitiv ✓' },
                { id: 'rsnt', text: 'Reflexiv ✓ · Symmetrisch ✓ · Nicht transitiv ✗' },
                { id: 'nns',  text: 'Nicht reflexiv ✗ · Nicht symmetrisch ✗ · Nicht transitiv ✗' }
            ],
            answer: 'nsnt',
            explain: 'Richtig! Symmetrie bleibt erhalten (d_H(a,b) = d_H(b,a)), aber A ~_C B und B ~_C C erzwingt nicht A ~_C C (im Extremfall kann sogar C = A sein!).'
        },
        {
            tag: 'Aufgabe 4 · Gegenbeispiel Transitivität',
            prompt: 'Betrachte A = (1, 1, 0) und B = (2, 2, 1) mit A ~_C B. Welche Karte C erfüllt B ~_C C, widerlegt aber die Transitivität (also A ≁_C C)?',
            options: [
                { id: 'c1', text: 'C = (3, 3, 2)' },
                { id: 'c2', text: 'C = (1, 3, 4) — verschieden zu B, teilt aber x₁ = 1 mit A!' },
                { id: 'c3', text: 'C = (2, 4, 5)' },
                { id: 'c4', text: 'C = (4, 0, 3)' }
            ],
            answer: 'c2',
            explain: 'Genau! (1,3,4) hat zu B=(2,2,1) Abstand d_H = 3 (B ~_C C), teilt aber mit A=(1,1,0) die Anzahl 1× → d_H(A,C) = 2 ⇒ A ≁_C C!'
        },
        {
            tag: 'Aufgabe 5 · Profi · Spielwirkung',
            prompt: 'Im 180er-Vollraum hat jede Karte 79 Match-Partner, aber 100 Cluster-Partner (d_H = 3). Was bedeutet das, wenn wir Blink einfach mit „ablegen bei d_H = 3“ spielen?',
            options: [
                { id: 'more', text: 'Es gibt im Schnitt sogar MEHR erlaubte Züge pro Karte (100 statt 79) — allerdings ist das Erkennen von „alles verschieden“ kognitiv ungewohnter!' },
                { id: 'zero', text: 'Es gibt gar keine gültigen Spielzüge mehr.' },
                { id: 'less', text: 'Es gibt halb so viele Züge wie im normalen Blink.' },
                { id: 'same', text: 'Jede Karte hat exakt genauso viele Partner.' }
            ],
            answer: 'more',
            explain: 'Spannende Erkenntnis! 100 > 79 — rein rechnerisch clustern sogar mehr Kartenpaare als sie matchen, aber unser Gehirn findet Gleichheit viel schneller als dreifache Verschiedenheit!'
        }
    ];

    // LIVE-KOMPLEMENTÄRGRAPH-STUDIO (6 Karten, 1-Klick-Umschalter G ↔ Ḡ)
    const COMP_CARDS = [[1, 1, 0], [1, 3, 2], [2, 2, 1], [3, 4, 3], [4, 0, 4], [1, 5, 5]];

    // 4. KOMPLEMENTÄRGRAPH (1–5 · Folie 30)
    const COMP_QUIZ = [
        {
            tag: 'Aufgabe 1 · Prinzip',
            prompt: 'Wie entsteht der Cluster-Graph Ḡ aus dem Match-Graph G derselben Kartenmenge?',
            options: [
                { id: 'flip', text: 'Alle Kanten und Nicht-Kanten werden genau vertauscht (Komplementärgraph).' },
                { id: 'half', text: 'Es wird zufällig die Hälfte der Kanten gelöscht.' },
                { id: 'dbl',  text: 'Jede Kante wird verdoppelt.' },
                { id: 'iso',  text: 'Alle isolierten Knoten werden aus dem Graphen entfernt.' }
            ],
            answer: 'flip',
            explain: 'Genau! Da ~_C die exakte Negation von ~_M ist (für zwei verschiedene Karten), sind Match-Graph und Cluster-Graph exakte Komplementärgraphen!'
        },
        {
            tag: 'Aufgabe 2 · Extremfall 10 Karten (Folie 30)',
            prompt: 'Erinnere dich an die 10 blauen Karten aus Sitzung 3 (Match-Graph = K₁₀ mit 45 Kanten). Wie sieht der CLUSTER-Graph für exakt dieselben 10 Karten aus?',
            options: [
                { id: '0',  text: '0 Kanten — alle 10 Knoten sind komplett isoliert!' },
                { id: '10', text: '10 Kanten in einem Kreis.' },
                { id: '22', text: '22 Kanten.' },
                { id: '45', text: 'Ebenfalls 45 Kanten.' }
            ],
            answer: '0',
            explain: 'Volltreffer! Weil jede der 45 Kanten im Match-Graph vorhanden war, bleibt im Komplementärgraph keine einzige Kante übrig!'
        },
        {
            tag: 'Aufgabe 3 · Grad im Komplementärgraph',
            prompt: 'In einem Match-Graph aus 8 Karten hat Knoten v den Grad deg_G(v) = 2. Welchen Grad deg_Ḡ(v) hat derselbe Knoten im Cluster-Graph?',
            options: [
                { id: '2', text: 'deg = 2' },
                { id: '5', text: 'deg = (8 − 1) − 2 = 5' },
                { id: '6', text: 'deg = 8 − 2 = 6' },
                { id: '8', text: 'deg = 8' }
            ],
            answer: '5',
            explain: 'Genau! Zu jedem der 7 anderen Knoten existiert eine Kante ENTWEDER in G ODER in Ḡ → deg_G(v) + deg_Ḡ(v) = n − 1 = 7 ⇒ 7 − 2 = 5!'
        },
        {
            tag: 'Aufgabe 4 · Vom Isolierten zum Star',
            prompt: 'Ein Knoten v ist im Match-Graph von 6 Karten komplett isoliert (deg_G(v) = 0). Welche Rolle spielt v im Cluster-Graph Ḡ?',
            options: [
                { id: 'iso', text: 'Er bleibt auch im Cluster-Graph isoliert.' },
                { id: 'all', text: 'Er ist mit ALLEN 5 anderen Karten verbunden (deg_Ḡ(v) = 5)!' },
                { id: 'one', text: 'Er hat genau 1 Kante.' },
                { id: 'del', text: 'Er verschwindet aus dem Graphen.' }
            ],
            answer: 'all',
            explain: 'Richtig! Die schlimmste Deadlock-Karte im normalen Blink wird im Cluster-Graph zur bestvernetzten Karte überhaupt!'
        },
        {
            tag: 'Aufgabe 5 · Profi · Dualität',
            prompt: 'Was ist ein 5er-Cluster gleichzeitig im Match-Graph G und im Cluster-Graph Ḡ?',
            options: [
                { id: 'both_k', text: 'In beiden Graphen eine 5er-Clique.' },
                { id: 'dual',   text: 'Im Match-Graph eine 5er-unabhängige Menge — und im Cluster-Graph eine 5er-Clique (K₅)!' },
                { id: 'both_i', text: 'In beiden Graphen eine unabhängige Menge.' },
                { id: 'path',   text: 'In beiden Graphen ein Pfad der Länge 4.' }
            ],
            answer: 'dual',
            explain: 'Genau diese Dualität verbindet Sitzung 3 und Sitzung 4: Cliquen ↔ unabhängige Mengen beim Übergang zum Komplementärgraphen!'
        }
    ];

    // 5. PROFI-CHECK CLUSTER & DAILY CHALLENGE (1–5)
    const PROFI_QUIZ = [
        {
            tag: 'Profi 1 · Kantensumme',
            prompt: 'Ein Match-Graph G aus 6 Karten hat |E(G)| = 9 Kanten. Wie viele Kanten hat sein Cluster-Graph Ḡ?',
            options: [
                { id: '6',  text: '15 − 9 = 6 Kanten' },
                { id: '9',  text: '9 Kanten' },
                { id: '12', text: '12 Kanten' },
                { id: '21', text: '21 Kanten' }
            ],
            answer: '6',
            explain: 'Richtig! In einem 6-Knoten-Graphen gibt es maximal 6·5/2 = 15 mögliche Paare → |E(G)| + |E(Ḡ)| = 15 ⇒ |E(Ḡ)| = 6.'
        },
        {
            tag: 'Profi 2 · Kanten in einem 5er-Cluster',
            prompt: 'Wie viele Cluster-Beziehungen (Kanten im Cluster-Graph) müssen insgesamt geprüft werden, damit 5 Karten garantiert ein gültiges Cluster bilden?',
            options: [
                { id: '4',  text: '4 Paare (nur benachbarte Karten)' },
                { id: '5',  text: '5 Paare (ein Kreis)' },
                { id: '10', text: '10 Paare — alle Kanten einer K₅-Clique (5·4/2 = 10)!' },
                { id: '25', text: '25 Paare' }
            ],
            answer: '10',
            explain: 'Genau! Weil ~_C nicht transitiv ist, reicht ein Kreis nicht aus — alle 10 Paare müssen paarweise verschieden sein (schneller Check: pro Merkmal alle 5 Werte paarweise verschieden!).'
        },
        {
            tag: 'Profi 3 · Schneller Cluster-Trick',
            prompt: 'Wie prüft man in der Daily Challenge am schnellsten, ob 5 markierte Karten wirklich ein Cluster sind — ohne 10 Paare einzeln abzugleichen?',
            options: [
                { id: 'unique', text: 'Pro Merkmal prüfen: Kommen alle 5 Anzahlen genau 1× vor, alle 5 Farben verschieden und alle 5 Symbole verschieden?' },
                { id: 'first',  text: 'Nur prüfen, ob Karte 1 mit den anderen 4 clustert.' },
                { id: 'sum',    text: 'Die Anzahlen addieren: wenn die Summe 15 ist, reicht das allein aus.' },
                { id: 'col',    text: 'Nur die Farben vergleichen.' }
            ],
            answer: 'unique',
            explain: 'Cleverer Profi-Trick! Statt 10 Paarvergleichen prüft man 3 Merkmale: 5 verschiedene Anzahlen + 5 verschiedene Farben + 5 verschiedene Symbole ⇔ gültiges Cluster!'
        },
        {
            tag: 'Profi 4 · Maximalgröße Clique im Cluster-Graph',
            prompt: 'Wie groß kann eine Clique im Cluster-Graph Ḡ des Blink-Decks höchstens sein?',
            options: [
                { id: '3',  text: 'Höchstens K₃ (SKT)' },
                { id: '5',  text: 'Höchstens K₅ (5er-Cluster)' },
                { id: '6',  text: 'Höchstens K₆' },
                { id: '36', text: 'Höchstens K₃₆' }
            ],
            answer: '5',
            explain: 'Richtig! Eine Clique in Ḡ ist genau eine unabhängige Menge in G → Maximum ist K₅ (ein 5er-Cluster)!'
        },
        {
            tag: 'Profi 5 · Ausblick Spieldesign',
            prompt: 'Wenn wir ein Kartenspiel rund um Cluster entwerfen wollen — warum reicht das 60er-Blink-Deck (5×6×6 Teilmenge) dafür bald nicht mehr ideal aus?',
            options: [
                { id: 'asym', text: 'Weil 5 Anzahlen ≠ 6 Farben ≠ 6 Symbole asymmetrisch sind und im 60er-Deck 2/3 aller Kombinationen fehlen.' },
                { id: 'zero', text: 'Weil es im 60er-Deck überhaupt keine 5er-Cluster gibt.' },
                { id: 'many', text: 'Weil 60 Karten viel zu viele sind.' },
                { id: 'red',  text: 'Weil rote Karten im 60er-Deck doppelt vorkommen.' }
            ],
            answer: 'asym',
            explain: 'Perfekter Übergang zu Sitzung 5! Nächste Woche wechseln wir genau deshalb zum symmetrischen 5×5×5 = 125er-Deck (ohne Grau und Blitz)!'
        }
    ];

    const DEFAULT_STATE = {
        buildIdx: 0, buildPicks: { 0: [], 1: [], 2: [], 3: [], 4: [] }, buildStatus: {},
        maxIdx: 0, maxAnswers: {},
        crelIdx: 0, crelAnswers: {},
        compMode: 'match', compNode: -1,
        compIdx: 0, compAnswers: {},
        profiIdx: 0, profiAnswers: {},
        obsText: '', obsSentAt: null,
        qList: []
    };

    let st = loadState();
    const subs = S.createSubmissionController(4, {
        obsLabel: 'Cluster-Regelideen',
        qLabel: 'Eindrücke & Fragen'
    });

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    buildPicks: { 0: [], 1: [], 2: [], 3: [], 4: [], ...(p.buildPicks || {}) },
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
        done += BUILD_TASKS.filter((_, i) => st.buildStatus[i] === 'ok').length;
        done += MAX5_QUIZ.filter((q, i) => st.maxAnswers[i] === q.answer).length;
        done += CREL_QUIZ.filter((q, i) => st.crelAnswers[i] === q.answer).length;
        done += COMP_QUIZ.filter((q, i) => st.compAnswers[i] === q.answer).length;
        done += PROFI_QUIZ.filter((q, i) => st.profiAnswers[i] === q.answer).length;
        return { done, total: 25 };
    }

    function renderIntoHost() {
        if (!S.isLessonVisible(4)) return;
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    // Aufgabe 1 (SKT/Cluster-Baukasten)
    function selectBuild(i) { st.buildIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepBuild(d) { st.buildIdx = (st.buildIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function toggleBuildPick(pi) {
        const cur = [...(st.buildPicks[st.buildIdx] || [])];
        const pos = cur.indexOf(pi);
        if (pos >= 0) cur.splice(pos, 1);
        else cur.push(pi);
        st.buildPicks[st.buildIdx] = cur;
        delete st.buildStatus[st.buildIdx];
        S.playTick();
        saveState();
        renderIntoHost();
    }
    function checkBuild() {
        const task = BUILD_TASKS[st.buildIdx];
        const picks = st.buildPicks[st.buildIdx] || [];
        if (picks.length !== task.need) {
            st.buildStatus[st.buildIdx] = 'bad';
            S.playFeedback(false);
            saveState();
            renderIntoHost();
            return;
        }
        const combined = [...task.fixed, ...picks.map(i => task.pool[i])];
        const ok = S.isClusterSet(combined);
        st.buildStatus[st.buildIdx] = ok ? 'ok' : 'bad';
        S.playFeedback(ok, ok);
        saveState();
        renderIntoHost();
    }

    // Quizze 2, 3, 4, 5
    function selectMax(i) { st.maxIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepMax(d) { st.maxIdx = (st.maxIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerMax(id) { st.maxAnswers[st.maxIdx] = id; S.playFeedback(id === MAX5_QUIZ[st.maxIdx].answer); saveState(); renderIntoHost(); }

    function selectCrel(i) { st.crelIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepCrel(d) { st.crelIdx = (st.crelIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerCrel(id) { st.crelAnswers[st.crelIdx] = id; S.playFeedback(id === CREL_QUIZ[st.crelIdx].answer); saveState(); renderIntoHost(); }

    function setCompMode(m) { st.compMode = m === 'cluster' ? 'cluster' : 'match'; S.playTick(); saveState(); renderIntoHost(); }
    function clickCompNode(i) { st.compNode = st.compNode === i ? -1 : i; S.playTick(); renderIntoHost(); }

    function selectComp(i) { st.compIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepComp(d) { st.compIdx = (st.compIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerComp(id) { st.compAnswers[st.compIdx] = id; S.playFeedback(id === COMP_QUIZ[st.compIdx].answer); saveState(); renderIntoHost(); }

    function selectProfi(i) { st.profiIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepProfi(d) { st.profiIdx = (st.profiIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerProfi(id) { st.profiAnswers[st.profiIdx] = id; S.playFeedback(id === PROFI_QUIZ[st.profiIdx].answer); saveState(); renderIntoHost(); }

    // Abgaben
    function updateObs(v) { st.obsText = String(v || '').slice(0, 700); saveState(); }
    async function submitObs() {
        const text = String(st.obsText || '').trim();
        if (!text) { S.toast('Bitte zuerst eine Regelidee eintragen.', 'warn'); return; }
        const res = await subs.submit('observation', text);
        st.obsSentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        saveState();
        S.playTick();
        S.toast(res.ok ? 'Regelidee an die Kursleitung gesendet!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }
    async function addQuestion() {
        const inp = document.getElementById('l4-q-input');
        if (!inp) return;
        const text = inp.value.trim();
        if (!text) return;
        st.qList.push({ id: Date.now().toString(36), text: text.slice(0, 320) });
        inp.value = '';
        saveState();
        S.playTick();
        const res = await subs.submit('question', text);
        S.toast(res.ok ? 'Beitrag an die Kursleitung gesendet!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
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

        const bTask = BUILD_TASKS[st.buildIdx];
        const bPicks = st.buildPicks[st.buildIdx] || [];
        const bStat = st.buildStatus[st.buildIdx];
        const bSolved = BUILD_TASKS.filter((_, i) => st.buildStatus[i] === 'ok').length;

        const matchG = S.renderRelationGraphSVG(COMP_CARDS, { mode: 'match', activeIdx: st.compNode, onclickNodeExpr: `window.${API}.clickCompNode` });
        const clusG = S.renderRelationGraphSVG(COMP_CARDS, { mode: 'cluster', activeIdx: st.compNode, onclickNodeExpr: `window.${API}.clickCompNode` });
        const curG = st.compMode === 'cluster' ? clusG : matchG;

        container.innerHTML = `
            <div class="l1-flow max-w-3xl mx-auto space-y-12 pb-6">

                ${S.renderHeader({
                    lessonNum: 4,
                    lead: 'Wir drehen die Spielregel um: Statt Gemeinsamkeiten suchen wir vollständige Verschiedenheit — Startkartentrios (SKTs), 5er-Cluster, die Cluster-Relation und den Komplementärgraphen.',
                    goals: [
                        'Startkartentrio (SKT, 3 Karten) & maximales Cluster (5 Karten)',
                        'Cluster-Relation ~_C als exakte Negation der Match-Relation',
                        'Komplementärgraph Ḡ verstehen & Daily Challenge spielen'
                    ],
                    done: prog.done,
                    total: prog.total
                })}

                <!-- AUFGABE 1: SKT- & CLUSTER-BAUKASTEN (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="l1-step-tag">Aufgabe 1 · SKT & Cluster bauen</div>
                            <h3 class="text-base font-semibold kl-heading mt-0.5">Finde die passenden Karten (paarweise d_H = 3)</h3>
                        </div>
                        ${S.renderFiveDots(5, st.buildIdx, i => st.buildStatus[i] === 'ok' ? 'ok' : (st.buildStatus[i] === 'bad' ? 'bad' : ''), `window.${API}.selectBuild`)}
                    </div>
                    <div class="l1-inner p-6 space-y-5">
                        <div class="flex items-center justify-between text-[11px] kl-muted">
                            <span class="mono font-medium kl-heading">${bTask.tag}</span>
                            <span class="mono">${bSolved}/5 gelöst</span>
                        </div>
                        <p class="text-sm font-medium kl-heading leading-relaxed">${bTask.prompt}</p>

                        ${bTask.fixed.length > 0 ? `
                            <div class="space-y-2 pb-3 border-b border-white/[0.06]">
                                <div class="text-[11px] kl-muted">Bereits ausgelegt:</div>
                                <div class="flex flex-wrap items-center justify-center gap-3">
                                    ${bTask.fixed.map(c => S.renderMiniBlinkCard(c, 'w-[84px] sm:w-[94px]', bTask.hideCoords)).join('')}
                                </div>
                            </div>
                        ` : ''}

                        <div class="flex flex-wrap items-center justify-center gap-3">
                            ${bTask.pool.map((c, pi) => {
                                const isSel = bPicks.includes(pi);
                                return `
                                    <button type="button" onclick="window.${API}.toggleBuildPick(${pi})"
                                        class="p-2 rounded-2xl transition-all ${isSel ? 'ring-2 ring-cyan-400 bg-cyan-400/12 -translate-y-1' : 'hover:bg-white/[0.04]'}">
                                        ${S.renderMiniBlinkCard(c, 'w-[84px] sm:w-[94px]', bTask.hideCoords)}
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <span class="text-xs kl-muted">Gewählt: <span class="mono kl-heading">${bPicks.length} / ${bTask.need}</span></span>
                            <button type="button" onclick="window.${API}.checkBuild()" class="modal-pill-cta px-5 py-2 rounded-full text-xs font-semibold">
                                Cluster prüfen
                            </button>
                        </div>

                        ${bStat ? `
                            <div class="text-xs leading-relaxed p-3.5 rounded-xl ${bStat === 'ok' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}">
                                ${bStat === 'ok' ? bTask.explain : `Noch nicht ganz: Wähle genau ${bTask.need} Karte(n), sodass in der gesamten Gruppe keine zwei Karten Anzahl, Farbe oder Symbol teilen!`}
                            </div>
                        ` : ''}

                        <div class="flex items-center justify-between pt-1">
                            <button type="button" onclick="window.${API}.stepBuild(-1)" class="ca-link-action">← Zurück</button>
                            <button type="button" onclick="window.${API}.stepBuild(1)" class="ca-link-action">Nächste →</button>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 2: MAXIMUM 5 & SCHUBFACHPRINZIP (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 2 · Maximalität',
                    title: 'Warum ist bei 5 Karten Schluss?',
                    intro: 'Entdecke die mathematische Grenze für Cluster in Blink — und in allgemeinen Decks.',
                    items: MAX5_QUIZ,
                    idx: st.maxIdx,
                    answers: st.maxAnswers,
                    apiName: API,
                    selectFn: 'selectMax',
                    stepFn: 'stepMax',
                    answerFn: 'answerMax'
                })}

                <!-- AUFGABE 3: DIE CLUSTER-RELATION ~_C (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 3 · Neue Relation',
                    title: 'Die Cluster-Relation ~_C',
                    intro: 'Exakte Negation der Match-Relation: zwei Karten stehen genau dann in Relation, wenn ALLE drei Merkmale verschieden sind.',
                    items: CREL_QUIZ,
                    idx: st.crelIdx,
                    answers: st.crelAnswers,
                    apiName: API,
                    selectFn: 'selectCrel',
                    stepFn: 'stepCrel',
                    answerFn: 'answerCrel'
                })}

                <!-- LIVE-KOMPLEMENTÄRGRAPH-STUDIO -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Live-Vergleich · Folie 30</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Match-Graph G ↔ Cluster-Graph Ḡ</h3>
                    </div>
                    <div class="l1-inner p-5 space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <div class="g3-seg-rail">
                                <button type="button" onclick="window.${API}.setCompMode('match')"
                                    class="g3-seg-btn ${st.compMode === 'match' ? 'is-active' : ''}">
                                    Match-Graph G (${matchG.edgeCount} Kanten)
                                </button>
                                <button type="button" onclick="window.${API}.setCompMode('cluster')"
                                    class="g3-seg-btn ${st.compMode === 'cluster' ? 'is-active' : ''}">
                                    Cluster-Graph Ḡ (${clusG.edgeCount} Kanten)
                                </button>
                            </div>
                            <span class="mono text-[11px] kl-muted">|E(G)| + |E(Ḡ)| = ${matchG.edgeCount} + ${clusG.edgeCount} = 15</span>
                        </div>
                        <p class="text-xs kl-muted">
                            Schalte zwischen beiden Ansichten um und beobachte Knoten <strong class="kl-heading">C, D, E</strong>: Im Match-Graph eine unabhängige Menge — im Cluster-Graph eine <strong class="kl-heading">Clique</strong>!
                        </p>
                        ${curG.html}
                    </div>
                </section>

                <!-- AUFGABE 4: KOMPLEMENTÄRGRAPH-RECHNER (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 4 · Komplementärgraph',
                    title: 'Kanten ↔ Nicht-Kanten umrechnen',
                    intro: 'Trainiere den Zusammenhang zwischen Match-Graph G und Cluster-Graph Ḡ.',
                    items: COMP_QUIZ,
                    idx: st.compIdx,
                    answers: st.compAnswers,
                    apiName: API,
                    selectFn: 'selectComp',
                    stepFn: 'stepComp',
                    answerFn: 'answerComp'
                })}

                <!-- NEUER MODUS: DAILY CHALLENGE -->
                <section class="l1-chapter">
                    <div class="l1-inner l1-inner-accent p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Neuer Spielmodus · Folie 31</div>
                            <h3 class="text-sm font-semibold kl-heading">Daily Challenge: Cluster auf Zeit finden!</h3>
                            <p class="text-xs kl-muted leading-relaxed">
                                Öffne die Daily Challenge auf der Website und finde möglichst schnell gültige 5er-Cluster!
                            </p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openGameMode('daily')" class="modal-pill-cta px-5 py-2.5 rounded-full text-xs font-semibold shrink-0">
                            Daily Challenge starten →
                        </button>
                    </div>
                </section>

                <!-- AUFGABE 5: PROFI-CHECK (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 5 · Profi-Check',
                    title: 'Cluster-Profi-Wissen',
                    intro: 'Fünf anspruchsvolle Fragen zu Kantensummen, Schnell-Checks und dem Übergang zum Spieldesign.',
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
                        <div class="l1-step-tag">Problematisierung · Live-Abgabe</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Eure Regelideen für die Cluster-Relation</h3>
                    </div>
                    ${S.renderGuestNameBar()}
                    <div class="l1-note-box">
                        <div class="flex items-center justify-between gap-2">
                            <label class="text-xs font-medium kl-heading">Wie verändern wir die Ablegeregel, damit Cluster im Spiel sinnvoll nutzbar werden?</label>
                            ${st.obsSentAt ? `<span class="text-[11px] text-emerald-400">Gesendet (${st.obsSentAt})</span>` : ''}
                        </div>
                        <textarea rows="2" oninput="window.${API}.updateObs(this.value)"
                            placeholder="Deine Idee für eine neue Ablege- oder Spielregel rund um Cluster…">${S.esc(st.obsText)}</textarea>
                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitObs()" class="g3-action-btn px-4 py-1.5 rounded-full text-xs font-medium">
                                Regelidee absenden
                            </button>
                        </div>
                    </div>
                    <div class="l1-inner p-5 space-y-3">
                        <label class="text-xs font-medium kl-heading block">Wie verändert die Cluster-Relation das Spielgefühl? (Impuls GA)</label>
                        <div class="flex flex-wrap gap-2">
                            <input id="l4-q-input" type="text" maxlength="320"
                                onkeydown="if(event.key==='Enter'){event.preventDefault();window.${API}.addQuestion();}"
                                placeholder="Eindruck, Risiko oder Frage zur neuen Relation…"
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
                    ${S.renderFooterNav(5, 'Spieldesign-Grundlagen (MDA) & erste eigene Cluster-Variante')}
                </section>
            </div>
        `;

        if (typeof enhanceCustomSelects === 'function') enhanceCustomSelects();
        subs.onRendered();
    }

    S.registerLesson(4, {
        render,
        getProgress,
        selectBuild, stepBuild, toggleBuildPick, checkBuild,
        selectMax, stepMax, answerMax,
        selectCrel, stepCrel, answerCrel,
        setCompMode, clickCompNode,
        selectComp, stepComp, answerComp,
        selectProfi, stepProfi, answerProfi,
        updateObs, submitObs, addQuestion, removeQuestion,
        setAdminTab: subs.setTab,
        refreshAdminBoard: () => subs.fetch(true),
        deleteAdminItem: subs.deleteItem,
        copyAdminBoard: subs.copyActive
    });
})();
