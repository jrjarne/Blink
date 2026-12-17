// ============================================================================
// KURSSITZUNG 05: SPIELDESIGN (MDA), 125ER-DECK & CLUSTER-ARENA
// Ausgerichtet an Kurs_Blink_Komplett.pptx (Folien 33–39) · 5×5 Aufgaben + Werkstatt
// ============================================================================
(function initBlinkLesson05() {
    if (window.BlinkLesson05) return;
    const S = window.BlinkLessonShared;
    if (!S) return;

    const STORAGE_KEY = 'blink_lesson_05_v1';
    const API = 'BlinkLesson05';

    // 1. MDA-FRAMEWORK SORTIERER (1–5 · Folie 34)
    const MDA_QUIZ = [
        {
            tag: 'Aufgabe 1 · Mechanics',
            prompt: 'Im Spiel Blink gilt die Regel: „Jede Person darf maximal 3 Handkarten halten und auf 2 Ablagestapel gleichzeitig ablegen.“ Zu welcher MDA-Ebene gehört diese Festlegung?',
            options: [
                { id: 'M', text: 'M · Mechanics (Regeln, Komponenten & erlaubte Aktionen)' },
                { id: 'D', text: 'D · Dynamics (Strategien & Abläufe während der Partie)' },
                { id: 'A', text: 'A · Aesthetics (Spielgefühl & Emotionen)' }
            ],
            answer: 'M',
            explain: 'Richtig! Feste Spielregeln, Handkartenlimit und Ablagestapel sind reine Mechanics — das Fundament, das Designende direkt festlegen.'
        },
        {
            tag: 'Aufgabe 2 · Aesthetics',
            prompt: 'Spielende beschreiben Blink als „hektisch, elektrisierend und voller Zeitdruck-Nervenkitzel (Challenge & Sensation)“. Welche MDA-Ebene ist das?',
            options: [
                { id: 'M', text: 'M · Mechanics' },
                { id: 'D', text: 'D · Dynamics' },
                { id: 'A', text: 'A · Aesthetics' }
            ],
            answer: 'A',
            explain: 'Genau! Emotionen, Spannung und Spielgefühl gehören zur Ebene Aesthetics — genau das, was Spielende als Erstes wahrnehmen.'
        },
        {
            tag: 'Aufgabe 3 · Dynamics',
            prompt: 'Während einer Partie merkst du: „Wenn ich schnell eine gelbe Karte ablege, blockiere ich die Hand meines Gegners und zwinge ihn zum Stocken.“ Welche MDA-Ebene entsteht hier?',
            options: [
                { id: 'M', text: 'M · Mechanics' },
                { id: 'D', text: 'D · Dynamics' },
                { id: 'A', text: 'A · Aesthetics' }
            ],
            answer: 'D',
            explain: 'Perfekt! Taktisches Ausbremsen, Tempo-Wechsel und Blockaden stehen nicht wörtlich in den Regeln, sondern entstehen im Zusammenspiel als Dynamics!'
        },
        {
            tag: 'Aufgabe 4 · Blickwinkel',
            prompt: 'Wie unterscheidet sich die Perspektive von Designenden und Spielenden im MDA-Modell?',
            options: [
                { id: 'both', text: 'Beide erleben das Spiel in derselben Reihenfolge M → D → A.' },
                { id: 'opp',  text: 'Designende bauen M → D → A (von Regeln zum Gefühl); Spielende erleben A → D → M (vom Gefühl zurück zu den Regeln).' },
                { id: 'skip', text: 'Designende legen nur Dynamics fest, Spielende nur Mechanics.' },
                { id: 'onlya', text: 'Aesthetics spielen bei mathematischen Kartenspielen keine Rolle.' }
            ],
            answer: 'opp',
            explain: 'Genau (Folie 34)! Gute Spieldesigner überlegen sich zuerst das gewünschte Gefühl (A) und bauen dann gezielt Mechanics (M), deren Dynamics (D) genau dieses Gefühl erzeugen.'
        },
        {
            tag: 'Aufgabe 5 · Profi · Design-Hebel',
            prompt: 'In einer Testpartie einer neuen Cluster-Variante klagen alle: „Das Spiel zieht sich ewig hin und stockt ständig.“ Wo musst du als Designerin/Designer konkret ansetzen?',
            options: [
                { id: 'a', text: 'Den Spielenden einfach sagen, sie sollen mehr Spaß haben (Aesthetics direkt erzwingen).' },
                { id: 'm', text: 'Gezielt eine Mechanic anpassen (z. B. 3 statt 2 Stapel oder größere Hand), sodass flüssigere Dynamics und dadurch bessere Aesthetics entstehen!' },
                { id: 'r', text: 'Möglichst viele komplizierte Sonderregeln hinzufügen.' },
                { id: 'n', text: 'Nichts ändern — Deadlocks gehören zu jedem guten Spiel.' }
            ],
            answer: 'm',
            explain: 'Volltreffer! Man kann Aesthetics nie direkt vorschreiben — man steuert sie immer indirekt über saubere, schlanke Mechanics!'
        }
    ];

    // 2. DAS SYMMETRISCHE 125ER-DECK 5×5×5 (1–5 · Folie 35)
    const DECK125_QUIZ = [
        {
            tag: 'Aufgabe 1 · Symmetrie',
            prompt: 'Für unsere Cluster-Spiele streichen wir Grau (Farbe 5) und Blitz (Symbol 5) und füllen alle fehlenden Kombinationen auf. Wie viele Karten hat das neue Deck?',
            options: [
                { id: '60',  text: '60 Karten' },
                { id: '100', text: '100 Karten' },
                { id: '125', text: '5 · 5 · 5 = 125 Karten' },
                { id: '180', text: '180 Karten' }
            ],
            answer: '125',
            explain: 'Richtig! 5 Anzahlen × 5 Farben × 5 Symbole = 125 Karten — alle drei Merkmale sind nun vollständig symmetrisch (Koordinatenraum ℤ₅³)!'
        },
        {
            tag: 'Aufgabe 2 · Cluster-Partner einer Karte',
            prompt: 'Du wählst eine feste Karte im 125er-Deck (z. B. 1× Rot Stern). Wie viele Karten im 125er-Deck clustern (d_H = 3) mit ihr?',
            options: [
                { id: '27',  text: '3 · 3 · 3 = 27 Karten' },
                { id: '64',  text: '4 · 4 · 4 = 64 Karten' },
                { id: '79',  text: '79 Karten' },
                { id: '100', text: '100 Karten' }
            ],
            answer: '64',
            explain: 'Stark! Pro Merkmal bleiben je 5 − 1 = 4 andere Werte übrig → 4 · 4 · 4 = 64 Cluster-Partner (etwas über die Hälfte des Decks!).'
        },
        {
            tag: 'Aufgabe 3 · Zum SKT ergänzen',
            prompt: 'Zwei Karten a und b im 125er-Deck clustern bereits (d_H(a, b) = 3). Wie viele Karten im Deck passen als dritte Karte zu beiden, um ein SKT zu bilden?',
            options: [
                { id: '8',  text: '2 · 2 · 2 = 8 Karten' },
                { id: '15', text: '15 Karten' },
                { id: '27', text: '3 · 3 · 3 = 27 Karten' },
                { id: '64', text: '64 Karten' }
            ],
            answer: '27',
            explain: 'Genau! Pro Merkmal sind bereits 2 Werte belegt → es bleiben 5 − 2 = 3 freie Werte pro Merkmal → 3 · 3 · 3 = 27 Karten!'
        },
        {
            tag: 'Aufgabe 4 · Zum 4er-Zwischencluster',
            prompt: 'Ein fertiges SKT (3 paarweise verschiedene Karten) liegt aus. Wie viele Karten im 125er-Deck clustern mit ALLEN drei Karten des SKT?',
            options: [
                { id: '1',  text: 'Genau 1 Karte' },
                { id: '8',  text: '2 · 2 · 2 = 8 Karten' },
                { id: '12', text: '12 Karten' },
                { id: '27', text: '27 Karten' }
            ],
            answer: '8',
            explain: 'Perfekt! 5 − 3 = 2 freie Werte je Merkmal → 2 · 2 · 2 = 8 Karten (und danach bleibt für die 5. Karte nur noch 1 · 1 · 1 = 1 einzige Abschlusskarte!).'
        },
        {
            tag: 'Aufgabe 5 · Profi · Alle Cluster im 125er-Deck',
            prompt: 'Profi-Rechnung: Wie viele verschiedene Cluster gibt es insgesamt im gesamten 125er-Deck?',
            options: [
                { id: '120',   text: '5! = 120 Cluster' },
                { id: '625',   text: '5⁴ = 625 Cluster' },
                { id: '14400', text: '5! · 5! = 120 · 120 = 14.400 Cluster' },
                { id: '125000', text: '125.000 Cluster' }
            ],
            answer: '14400',
            explain: 'Meisterhaft! Sortiert man ein Cluster eindeutig nach der Anzahl (0, 1, 2, 3, 4), hat man 5! = 120 Anordnungen für die 5 Farben und unabhängig davon 5! = 120 für die 5 Symbole → 120 · 120 = 14.400 Cluster!'
        }
    ];

    // 3. CLUSTER-ARENA ZUGTRAINER (1–5 · Folie 38)
    // 3 SKT-Ablagestapel. Handkarte h darf auf Stapel i liegen ⇔ h clustert mit den beiden ANDEREN Stapeln!
    const ARENA_TASKS = [
        {
            tag: 'Aufgabe 1 · Einstieg',
            piles: [[0, 0, 0], [1, 1, 1], [2, 2, 2]],
            hand: [0, 3, 4],
            answer: '0',
            explain: 'Richtig! (0,3,4) teilt x₁ = 0 mit Stapel 1, clustert aber mit Stapel 2 (1,1,1) UND Stapel 3 (2,2,2). Legt man sie auf Stapel 1, bleibt das SKT erhalten!'
        },
        {
            tag: 'Aufgabe 2 · Farbkonflikt auflösen',
            piles: [[0, 0, 0], [1, 1, 1], [2, 2, 2]],
            hand: [3, 1, 4],
            answer: '1',
            explain: 'Genau! (3,1,4) teilt Rot (x₂ = 1) mit Stapel 2, hat aber d_H = 3 zu Stapel 1 und Stapel 3 → genau auf Stapel 2 ablegbar!'
        },
        {
            tag: 'Aufgabe 3 · Gemische Stapel',
            piles: [[1, 0, 2], [3, 2, 4], [4, 4, 1]],
            hand: [0, 3, 1],
            answer: '2',
            explain: 'Stark! (0,3,1) teilt Dreieck (x₃ = 1) mit Stapel 3, clustert aber sauber mit Stapel 1 (1,0,2) und Stapel 2 (3,2,4) → nur Stapel 3!'
        },
        {
            tag: 'Aufgabe 4 · Joker-Karte!',
            piles: [[1, 0, 2], [3, 2, 4], [4, 4, 1]],
            hand: [0, 1, 3],
            answer: 'any',
            explain: 'Volltreffer! (0,1,3) clustert mit ALLEN drei Stapeln (5×, Rot, Mond kommen nirgends vor) — eine Traumkarte, die auf JEDEN der 3 Stapel passt!'
        },
        {
            tag: 'Aufgabe 5 · Profi · Verdeckte Blockade',
            piles: [[1, 0, 2], [3, 2, 4], [4, 4, 1]],
            hand: [1, 2, 0],
            answer: 'none',
            explain: 'Adlerauge! (1,2,0) kollidiert mit Stapel 1 (x₁ = 1) UND gleichzeitig mit Stapel 2 (x₂ = 2). Egal welchen Stapel man überdeckt — ein Konflikt bleibt immer übrig → auf KEINEN Stapel spielbar!'
        }
    ];

    // 4. PEER-REVIEW: REGELLÜCKEN-DETEKTIV (1–5 · Folie 36–37)
    const REVIEW_QUIZ = [
        {
            tag: 'Review 1 · Deadlock-Lücke',
            prompt: 'Entwurf A: „Jeder zieht 3 Karten. Man darf ablegen, wenn die Karte mit dem Stapel clustert. Wer keine Handkarten mehr hat, gewinnt.“ — Was passiert im Testspiel fast sofort?',
            options: [
                { id: 'stuck', text: 'Es fehlt eine Regel für den Fall, dass NIEMAND legen kann (Stocken / Nachziehen) → Partie friert ein!' },
                { id: 'fast',  text: 'Die Partie endet nach genau 1 Sekunde.' },
                { id: 'deck',  text: 'Das 125er-Deck enthält gar keine Cluster-Paare.' },
                { id: 'ok',    text: 'Die Anleitung ist völlig vollständig und lückenlos.' }
            ],
            answer: 'stuck',
            explain: 'Treffer! Eine der häufigsten Regellücken im Peer-Review: Was passiert, wenn niemand mehr legen kann (oder wenn der Nachziehstapel leer ist)?'
        },
        {
            tag: 'Review 2 · Start-Invariante',
            prompt: 'Entwurf B (Cluster-Arena-Variante): „Zum Start decken wir 3 zufällige Karten als Ablagestapel auf. Danach darf man auf Stapel i legen, wenn man mit den anderen beiden clustert.“ — Wo ist die versteckte Falle?',
            options: [
                { id: 'noskt', text: '3 zufällige Startkarten bilden oft gar kein SKT — dann ist die gewünschte SKT-Invariante schon in Sekunde 0 kaputt!' },
                { id: 'three', text: 'Man darf nie 3 Ablagestapel verwenden.' },
                { id: 'speed', text: 'Das Spiel ist zu einfach.' },
                { id: 'cols',  text: 'Man braucht mindestens 6 Farben.' }
            ],
            answer: 'noskt',
            explain: 'Messerscharf! In der Spielvorbereitung muss explizit stehen, dass die 3 Startkarten ein gültiges SKT bilden müssen (wie in unserer Cluster-Arena!).'
        },
        {
            tag: 'Review 3 · Sonderregel-Falle',
            prompt: 'Entwurf C hat 14 Ausnahmeregeln („Wenn Dienstags zwei gelbe Sterne liegen…“). Welches unserer Design-Kriterien (Folie 35) wird hier verletzt?',
            options: [
                { id: 'simple', text: '„Wenig Sonderregeln“ & leichte Erlernbarkeit — hohe Einstiegshürde zerstört den Spielfluss!' },
                { id: 'fair',   text: 'Nur die Symmetrie des Decks.' },
                { id: 'math',   text: 'Es fehlt das 60er-Deck.' },
                { id: 'none',   text: 'Je mehr Sonderregeln, desto besser das Spiel.' }
            ],
            answer: 'simple',
            explain: 'Genau! Elegante Spiele (wie Blink oder Cluster-Arena) gewinnen ihre Tiefe aus wenigen klaren Grundregeln, nicht aus Ausnahmelisten.'
        },
        {
            tag: 'Review 4 · Unklares Spielende',
            prompt: 'Entwurf D: „Sammle möglichst viele Cluster. Wenn der Nachziehstapel leer ist, ist Schluss.“ — Was fehlt für ein faires, eindeutiges Spielende?',
            options: [
                { id: 'tie', text: 'Wie viele Punkte bringt ein Cluster — und was gilt bei Gleichstand oder für übrige Handkarten?' },
                { id: 'col', text: 'Welche Farbe die Kartenrückseite hat.' },
                { id: 'age', text: 'Das Mindestalter auf der Schachtel.' },
                { id: 'ok',  text: 'Nichts, das ist bereits vollkommen eindeutig.' }
            ],
            answer: 'tie',
            explain: 'Richtig! Im Peer-Review immer fragen: „Könnte man ohne Rückfrage eindeutig bestimmen, wer gewonnen hat?“'
        },
        {
            tag: 'Review 5 · Profi · Fairness & Startvorteil',
            prompt: 'In einer rundenbasierten Variante deckt Spielerin 1 zuerst auf und kann bereits im allerersten Zug ein komplettes Cluster auslegen und gewinnen, bevor Person 2 jemals dran war. Wie löst man das fair?',
            options: [
                { id: 'last', text: 'Entweder die laufende Runde noch gleichberechtigt zu Ende spielen lassen ODER eine klare Aufbau-Phase (z. B. erst SKT auslegen) vorschalten.' },
                { id: 'coin', text: 'Die ältere Person gewinnt automatisch immer.' },
                { id: 'ban',  text: 'Cluster komplett verbieten.' },
                { id: 'ign',  text: 'Einfach ignorieren.' }
            ],
            answer: 'last',
            explain: 'Sauberes Spieldesign! Gleich viele Züge pro Person (oder eine sinnvolle Siegbedingung) verhindern unfaire First-Player-Siege.'
        }
    ];

    // 5. PROFI-CHECK SPIELDESIGN & CLUSTER-ARENA (1–5)
    const PROFI_QUIZ = [
        {
            tag: 'Profi 1 · SKT-Invariante',
            prompt: 'Warum bleiben die 3 Ablagestapel in der Cluster-Arena nach jedem gültigen Zug garantiert wieder ein SKT?',
            options: [
                { id: 'inv', text: 'Die beiden liegenbleibenden Stapel clusterten schon vorher miteinander, und die neue Karte clustert laut Regel mit beiden → alle 3 Paare haben wieder d_H = 3!' },
                { id: 'rnd', text: 'Nur durch Zufall — manchmal geht das SKT kaputt.' },
                { id: 'cnt', text: 'Weil alle Karten dieselbe Anzahl behalten.' },
                { id: 'six', text: 'Weil das 60er-Deck verwendet wird.' }
            ],
            answer: 'inv',
            explain: 'Ein echter mathematischer Induktionsbeweis im Kartenspiel! Startzustand = SKT, und jeder erlaubte Zug erhält die SKT-Eigenschaft.'
        },
        {
            tag: 'Profi 2 · Wie oft passt eine zufällige Handkarte?',
            prompt: 'Auf 3 feste SKT-Stapel in der Cluster-Arena: Zu wie vielen Stapeln passt eine zufällige Karte aus den 122 übrigen Karten des 125er-Decks?',
            options: [
                { id: 'always', text: 'Immer zu allen 3 Stapeln.' },
                { id: 'often',  text: 'Es gibt 8 „Joker“-Karten (alle 3 Stapel), plus je 18 übrige Karten die genau auf einen bestimmten Stapel passen → 8 + 3·18 = 62 von 122 Karten (über 50 %)! ' },
                { id: 'rare',   text: 'Nur genau 5 von 122 Karten (4 %).' },
                { id: 'never',  text: 'Keine Karte passt jemals auf mehr als einen Stapel.' }
            ],
            answer: 'often',
            explain: 'Genial nachgerechnet! Für ein festes Paar aus 2 Stapeln gibt es 3³ = 27 passende Karten — zieht man die bereits ausliegende Stapelkarte ab, bleiben 26 (inkl. der 8 Joker für alle 3 Stapel) → 26 − 8 = 18 exklusive Karten pro Stapel → 8 + 54 = 62/122 ≈ 50,8 % spielbare Karten!'
        },
        {
            tag: 'Profi 3 · Warum 3 Stapel statt 2?',
            prompt: 'Was ändert sich an der Spieldynamik, wenn die Cluster-Arena mit 3 statt nur 2 Ablagestapeln (und der SKT-Regel) gespielt wird?',
            options: [
                { id: 'bal', text: 'Die Regel wird anspruchsvoller (man muss 2 Stapel gleichzeitig prüfen), bleibt aber flüssig genug (~51 % Trefferquote) und erzeugt echten Cluster-Fokus!' },
                { id: 'easy', text: 'Es wird trivialer, weil jede Karte immer überall passt.' },
                { id: 'zero', text: 'Es entsteht sofort ein permanenter Deadlock.' },
                { id: 'same', text: 'Kein Unterschied zu 2 Stapeln.' }
            ],
            answer: 'bal',
            explain: 'Perfekte Balance zwischen Challenge (Aesthetics) und Spielfluss (Dynamics)!'
        },
        {
            tag: 'Profi 4 · Deckgröße & Tempo',
            prompt: 'In unserer Cluster-Arena auf der Website spielen wir mit einem besonderen 25-Karten-Ausschnitt (Hyper-Cluster) aus dem 125er-Deck. Warum wohl?',
            options: [
                { id: 'dense', text: 'Weil in einem Hyper-Cluster extrem viele Cluster stecken — sonst wäre ein 125-Karten-Stapel zu lang und zu dünn an Clustern!' },
                { id: 'bug',   text: 'Weil Browser nicht mehr als 25 Karten speichern können.' },
                { id: 'rand',  text: 'Das sind 25 völlig zufällige Karten.' },
                { id: '60',    text: 'Weil 25 die Hälfte von 60 ist.' }
            ],
            answer: 'dense',
            explain: 'Genau der Cliffhanger für Sitzung 6! Nächste Woche lüften wir das Geheimnis, wie 25 ausgewählte Karten 120 Cluster enthalten können!'
        },
        {
            tag: 'Profi 5 · Kriterien-Check',
            prompt: 'Welche 4 Kernkriterien (Folie 35) sollte eure eigene Cluster-Spielvariante erfüllen?',
            options: [
                { id: 'k4', text: 'Mathe-Kern (Cluster-Relation) · flüssiges & faires Spiel · wenig Sonderregeln · klare Ästhetik' },
                { id: 'k1', text: 'Möglichst lange Anleitung · 10 Würfel · nur für 1 Person · kein Zeitlimit' },
                { id: 'k2', text: 'Nur Zufall · keine Entscheidungen · 500 Karten · komplizierte Punkteformel' },
                { id: 'k3', text: 'Möglichst viele Deadlocks · asymmetrische Startbedingungen' }
            ],
            answer: 'k4',
            explain: 'Perfekt zusammengefasst — genau diese 4 Kriterien prüfen wir direkt unten in eurem eigenen Regelwerk!'
        }
    ];

    const DEFAULT_STATE = {
        mdaIdx: 0, mdaAnswers: {},
        deckIdx: 0, deckAnswers: {},
        arenaIdx: 0, arenaAnswers: {},
        revIdx: 0, revAnswers: {},
        profiIdx: 0, profiAnswers: {},
        rules: { prep: '', start: '', flow: '', end: '', c1: false, c2: false, c3: false, c4: false, sentAt: null },
        qList: []
    };

    let st = loadState();
    const subs = S.createSubmissionController(5, {
        obsLabel: 'Eigene Regelwerke',
        qLabel: 'Wortwolke & Peer-Review'
    });

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    rules: { ...DEFAULT_STATE.rules, ...(p.rules || {}) },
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
        done += MDA_QUIZ.filter((q, i) => st.mdaAnswers[i] === q.answer).length;
        done += DECK125_QUIZ.filter((q, i) => st.deckAnswers[i] === q.answer).length;
        done += ARENA_TASKS.filter((q, i) => st.arenaAnswers[i] === q.answer).length;
        done += REVIEW_QUIZ.filter((q, i) => st.revAnswers[i] === q.answer).length;
        done += PROFI_QUIZ.filter((q, i) => st.profiAnswers[i] === q.answer).length;
        return { done, total: 25 };
    }

    function renderIntoHost() {
        if (!S.isLessonVisible(5)) return;
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    function selectMda(i) { st.mdaIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepMda(d) { st.mdaIdx = (st.mdaIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerMda(id) { st.mdaAnswers[st.mdaIdx] = id; S.playFeedback(id === MDA_QUIZ[st.mdaIdx].answer); saveState(); renderIntoHost(); }

    function selectDeck(i) { st.deckIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepDeck(d) { st.deckIdx = (st.deckIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerDeck(id) { st.deckAnswers[st.deckIdx] = id; S.playFeedback(id === DECK125_QUIZ[st.deckIdx].answer); saveState(); renderIntoHost(); }

    function selectArena(i) { st.arenaIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepArena(d) { st.arenaIdx = (st.arenaIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerArena(id) { st.arenaAnswers[st.arenaIdx] = id; S.playFeedback(id === ARENA_TASKS[st.arenaIdx].answer); saveState(); renderIntoHost(); }

    function selectRev(i) { st.revIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepRev(d) { st.revIdx = (st.revIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerRev(id) { st.revAnswers[st.revIdx] = id; S.playFeedback(id === REVIEW_QUIZ[st.revIdx].answer); saveState(); renderIntoHost(); }

    function selectProfi(i) { st.profiIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepProfi(d) { st.profiIdx = (st.profiIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerProfi(id) { st.profiAnswers[st.profiIdx] = id; S.playFeedback(id === PROFI_QUIZ[st.profiIdx].answer); saveState(); renderIntoHost(); }

    function updateRule(key, val) {
        st.rules[key] = typeof val === 'boolean' ? val : String(val || '').slice(0, 320);
        saveState();
        if (typeof val === 'boolean') renderIntoHost();
    }
    async function submitRules() {
        const r = st.rules;
        if (!r.prep.trim() && !r.flow.trim()) {
            S.toast('Bitte fülle zumindest Vorbereitung oder Spielablauf aus.', 'warn');
            return;
        }
        const summary = [
            `1. Vorbereitung: ${r.prep.trim() || '—'}`,
            `2. Spielbeginn: ${r.start.trim() || '—'}`,
            `3. Spielablauf: ${r.flow.trim() || '—'}`,
            `4. Spielende: ${r.end.trim() || '—'}`
        ].join('\n');
        const res = await subs.submit('observation', summary);
        if (res.ok) {
            st.rules.sentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        }
        saveState();
        S.playTick();
        S.toast(res.ok ? 'Regelwerk an die Kursleitung gesendet!' : 'Regelwerk lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }

    async function addQuestion() {
        const inp = document.getElementById('l5-q-input');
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

        const aTask = ARENA_TASKS[st.arenaIdx];
        const aPick = st.arenaAnswers[st.arenaIdx];
        const aOk = aPick === aTask.answer;
        const aSolved = ARENA_TASKS.filter((q, i) => st.arenaAnswers[i] === q.answer).length;
        const arenaOpts = [
            { id: '0', text: 'Nur Stapel 1' },
            { id: '1', text: 'Nur Stapel 2' },
            { id: '2', text: 'Nur Stapel 3' },
            { id: 'any', text: 'Jeder Stapel (Joker!)' },
            { id: 'none', text: 'Kein Stapel (blockiert)' }
        ];

        container.innerHTML = `
            <div class="l1-flow max-w-3xl mx-auto space-y-12 pb-6">

                ${S.renderHeader({
                    lessonNum: 5,
                    lead: 'Heute wechseln wir die Perspektive: Vom Mathematiker zum Spieldesigner! Mit dem MDA-Framework und dem neuen symmetrischen 125er-Deck bauen wir eine eigene Cluster-Variante und testen die Cluster-Arena.',
                    goals: [
                        'MDA-Framework: Mechanics → Dynamics → Aesthetics',
                        'Symmetrisches 5×5×5 = 125er-Deck & eigenes Regelwerk',
                        'Peer-Review & neuer Spielmodus: Cluster-Arena'
                    ],
                    done: prog.done,
                    total: prog.total
                })}

                <!-- WARM-UP DAILY CHALLENGE -->
                <section class="l1-chapter">
                    <div class="l1-inner p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Warm-up · 5 Min</div>
                            <h3 class="text-sm font-semibold kl-heading">Gemeinsam die heutige Daily Challenge lösen</h3>
                            <p class="text-xs kl-muted">Zum Einstieg den Cluster-Blick schärfen — danach geht es direkt ins Spieldesign!</p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openGameMode('daily')" class="g3-action-btn px-4 py-2 rounded-full text-xs font-medium shrink-0">
                            Daily Challenge öffnen →
                        </button>
                    </div>
                </section>

                <!-- AUFGABE 1: MDA-FRAMEWORK (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 1 · Grundlagen des Spieldesigns',
                    title: 'Das MDA-Framework anwenden',
                    intro: 'Mechanics (Regeln) → Dynamics (Spielabläufe & Strategien) → Aesthetics (Spielgefühl & Emotionen).',
                    items: MDA_QUIZ,
                    idx: st.mdaIdx,
                    answers: st.mdaAnswers,
                    apiName: API,
                    selectFn: 'selectMda',
                    stepFn: 'stepMda',
                    answerFn: 'answerMda'
                })}

                <!-- AUFGABE 2: NEUES 125ER-DECK (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Neues Kartendeck · Folie 35</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Symmetrie: 5 × 5 × 5 = 125 Karten (ohne Grau &amp; Blitz)</h3>
                    </div>
                    ${S.renderCodingLegendHTML(true)}
                </section>

                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 2 · 125er-Deck-Kombinatorik',
                    title: 'Zählen im symmetrischen 5×5×5-Deck',
                    intro: 'Jedes Merkmal besitzt jetzt exakt die 5 Werte {0, 1, 2, 3, 4}. Berechne SKTs und Cluster!',
                    items: DECK125_QUIZ,
                    idx: st.deckIdx,
                    answers: st.deckAnswers,
                    apiName: API,
                    selectFn: 'selectDeck',
                    stepFn: 'stepDeck',
                    answerFn: 'answerDeck'
                })}

                <!-- AUFGABE 3: CLUSTER-ARENA ZUGTRAINER (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="l1-step-tag">Aufgabe 3 · Neuer Modus: Cluster-Arena</div>
                            <h3 class="text-base font-semibold kl-heading mt-0.5">SKT-Ablagetrainer (3 Stapel)</h3>
                        </div>
                        ${S.renderFiveDots(5, st.arenaIdx, i => st.arenaAnswers[i] === ARENA_TASKS[i].answer ? 'ok' : (st.arenaAnswers[i] ? 'bad' : ''), `window.${API}.selectArena`)}
                    </div>
                    <p class="text-xs kl-muted leading-relaxed">
                        Regel der Cluster-Arena: Die <strong class="kl-heading">3 Ablagestapel</strong> bilden immer ein SKT.
                        Du darfst deine Handkarte auf einen Stapel legen, wenn sie mit den <strong class="kl-heading">beiden anderen Stapeln</strong> clustert (d_H = 3)!
                    </p>
                    <div class="l1-inner p-6 space-y-5">
                        <div class="flex items-center justify-between text-[11px] kl-muted">
                            <span class="mono font-medium kl-heading">${aTask.tag}</span>
                            <span class="mono">${aSolved}/5 gelöst</span>
                        </div>

                        <div class="space-y-2">
                            <div class="text-[11px] text-center kl-muted">Aktuelle 3 Ablagestapel (bilden ein SKT)</div>
                            <div class="flex flex-wrap items-center justify-center gap-4">
                                ${aTask.piles.map((p, pi) => `
                                    <div class="flex flex-col items-center gap-1">
                                        <span class="mono text-[10px] kl-muted">Stapel ${pi + 1} · (${p.join(',')})</span>
                                        ${S.renderMiniBlinkCard(p, 'w-[86px] sm:w-[96px]', false)}
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <div class="flex flex-col items-center gap-1.5 pt-3 border-t border-white/[0.06]">
                            <span class="mono text-[11px] text-cyan-300 font-semibold">Deine Handkarte · (${aTask.hand.join(', ')})</span>
                            ${S.renderMiniBlinkCard(aTask.hand, 'w-[96px] sm:w-[108px]', false)}
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            ${arenaOpts.map(opt => {
                                const isPick = aPick === opt.id;
                                const isRight = aPick && opt.id === aTask.answer;
                                const cls = isPick ? (aOk ? 'is-correct' : 'is-wrong') : (isRight ? 'is-correct' : '');
                                return `<button type="button" onclick="window.${API}.answerArena('${opt.id}')" class="l1-choice-btn ${cls}">${opt.text}</button>`;
                            }).join('')}
                        </div>

                        ${aPick ? `
                            <div class="text-xs leading-relaxed p-3.5 rounded-xl ${aOk ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}">
                                ${aTask.explain}
                            </div>
                        ` : ''}

                        <div class="flex items-center justify-between pt-1">
                            <button type="button" onclick="window.${API}.stepArena(-1)" class="ca-link-action">← Zurück</button>
                            <button type="button" onclick="window.${API}.stepArena(1)" class="ca-link-action">Nächste →</button>
                        </div>
                    </div>

                    <div class="l1-inner l1-inner-accent p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Partnerarbeit · Folie 38</div>
                            <h3 class="text-sm font-semibold kl-heading">Cluster-Arena jetzt live ausprobieren!</h3>
                            <p class="text-xs kl-muted">Spiele in Partnerarbeit oder gegen die KI und achte auf die SKT-Invariante der 3 Stapel.</p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openGameMode('cluster-arena')" class="modal-pill-cta px-5 py-2.5 rounded-full text-xs font-semibold shrink-0">
                            Cluster-Arena starten →
                        </button>
                    </div>
                </section>

                <!-- AUFGABE 4: PEER-REVIEW REGELLÜCKEN-DETEKTIV (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 4 · Peer-Review-Training',
                    title: 'Regellücken & Design-Fallen aufspüren',
                    intro: 'Trainiere den kritischen Peer-Review-Blick an 5 typischen Regel-Entwürfen.',
                    items: REVIEW_QUIZ,
                    idx: st.revIdx,
                    answers: st.revAnswers,
                    apiName: API,
                    selectFn: 'selectRev',
                    stepFn: 'stepRev',
                    answerFn: 'answerRev'
                })}

                <!-- AUFGABE 5: PROFI-CHECK (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 5 · Profi-Check',
                    title: 'Spieldesign & SKT-Mathematik',
                    intro: 'Fünf tiefere Fragen zu Invarianten, Spielbarkeit und Design-Kriterien.',
                    items: PROFI_QUIZ,
                    idx: st.profiIdx,
                    answers: st.profiAnswers,
                    apiName: API,
                    selectFn: 'selectProfi',
                    stepFn: 'stepProfi',
                    answerFn: 'answerProfi'
                })}

                <!-- REGELWERK-WERKSTATT & LIVE-ABGABE -->
                <section class="l1-chapter space-y-5">
                    <div>
                        <div class="l1-step-tag">Erarbeitung I & II · Folie 36–37</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Euer eigenes Regelwerk formulieren</h3>
                        <p class="text-xs kl-muted mt-1">Leitfrage: Sind eure Regeln so eindeutig, dass man ohne Vorkenntnisse sofort losspielen kann?</p>
                    </div>

                    ${S.renderGuestNameBar()}

                    <div class="l1-inner p-5 space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-semibold kl-heading">4 Bausteine eurer Spielanleitung</span>
                            ${st.rules.sentAt ? `<span class="text-[11px] text-emerald-400">Gesendet (${st.rules.sentAt})</span>` : ''}
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div class="l1-note-box">
                                <label class="text-[11px] font-semibold kl-heading">01 · Spielvorbereitung</label>
                                <textarea rows="2" oninput="window.${API}.updateRule('prep', this.value)" placeholder="Deck (125er), Handkarten, Ablagestapel…">${S.esc(st.rules.prep)}</textarea>
                            </div>
                            <div class="l1-note-box">
                                <label class="text-[11px] font-semibold kl-heading">02 · Spielbeginn</label>
                                <textarea rows="2" oninput="window.${API}.updateRule('start', this.value)" placeholder="Wer startet? Wie geht es los?">${S.esc(st.rules.start)}</textarea>
                            </div>
                            <div class="l1-note-box">
                                <label class="text-[11px] font-semibold kl-heading">03 · Spielablauf (Cluster-Relation)</label>
                                <textarea rows="2" oninput="window.${API}.updateRule('flow', this.value)" placeholder="Welche Züge sind erlaubt? Was passiert bei Stocken?">${S.esc(st.rules.flow)}</textarea>
                            </div>
                            <div class="l1-note-box">
                                <label class="text-[11px] font-semibold kl-heading">04 · Spielende &amp; Sonderfälle</label>
                                <textarea rows="2" oninput="window.${API}.updateRule('end', this.value)" placeholder="Gewinnbedingung, leerer Stapel, Gleichstand…">${S.esc(st.rules.end)}</textarea>
                            </div>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                            ${[
                                ['c1', 'Kern: Cluster-Relation'],
                                ['c2', 'Flüssig & fair'],
                                ['c3', 'Wenig Sonderregeln'],
                                ['c4', 'Klare Ästhetik']
                            ].map(([ck, lbl]) => `
                                <button type="button" onclick="window.${API}.updateRule('${ck}', ${!st.rules[ck]})"
                                    class="px-3 py-2 rounded-xl text-left transition-all ${st.rules[ck] ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/40' : 'bg-white/[0.03] kl-muted'}">
                                    ${st.rules[ck] ? '✓' : '○'} ${lbl}
                                </button>
                            `).join('')}
                        </div>

                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitRules()" class="modal-pill-cta px-5 py-2 rounded-full text-xs font-semibold">
                                Regelwerk an Kursleitung absenden
                            </button>
                        </div>
                    </div>

                    <div class="l1-inner p-5 space-y-3">
                        <label class="text-xs font-medium kl-heading block">Wortwolke & Peer-Review: Was macht ein gutes Spiel aus — oder welches Feedback habt ihr?</label>
                        <div class="flex flex-wrap gap-2">
                            <input id="l5-q-input" type="text" maxlength="320"
                                onkeydown="if(event.key==='Enter'){event.preventDefault();window.${API}.addQuestion();}"
                                placeholder="Stichwort zur Wortwolke oder Peer-Review-Hinweis…"
                                class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">
                            <button type="button" onclick="window.${API}.addQuestion()" class="g3-action-btn px-4 py-2 rounded-full text-xs font-medium">Absenden</button>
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
                    ${S.renderFooterNav(6, 'Hyper-Cluster und Vektoren im dreidimensionalen Raum ℤ₅³')}
                </section>
            </div>
        `;

        if (typeof enhanceCustomSelects === 'function') enhanceCustomSelects();
        subs.onRendered();
    }

    S.registerLesson(5, {
        render,
        getProgress,
        selectMda, stepMda, answerMda,
        selectDeck, stepDeck, answerDeck,
        selectArena, stepArena, answerArena,
        selectRev, stepRev, answerRev,
        selectProfi, stepProfi, answerProfi,
        updateRule, submitRules, addQuestion, removeQuestion,
        setAdminTab: subs.setTab,
        refreshAdminBoard: () => subs.fetch(true),
        deleteAdminItem: subs.deleteItem,
        copyAdminBoard: subs.copyActive
    });
})();
