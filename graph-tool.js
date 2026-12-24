// ============================================================================
// BLINK GRAPHEN-TOOL (GRAPHENTHEORIE-AUFGABEN & MATCH-GRAPHEN)
// Für Grundlegendes & Erweitertes Modell · Elo-Slider (Iron → Challenger)
// ============================================================================
(function initBlinkGraphTool() {
    if (window.__BLINK_GRAPH_TOOL_READY) return;
    window.__BLINK_GRAPH_TOOL_READY = true;

    const GRAPH_TIERS = [
        { id: 'iron',        label: 'Iron',        short: 'Iron', elo: 600,  dot: '#8c8582' },
        { id: 'silver',      label: 'Silver',      short: 'Sil',  elo: 950,  dot: '#9cb8cc' },
        { id: 'gold',        label: 'Gold',        short: 'Gold', elo: 1250, dot: '#eab308' },
        { id: 'diamond',     label: 'Diamond',     short: 'Dia',  elo: 1650, dot: '#4f8df9' },
        { id: 'grandmaster', label: 'Grandmaster', short: 'GM',   elo: 2050, dot: '#d63384' },
        { id: 'challenger',  label: 'Challenger',  short: 'Chal', elo: 2400, dot: '#2dd4bf' }
    ];

    const SOLVED_KEY = 'blink_graph_solved_counts_v1';
    function loadSolvedCounts() {
        try {
            const raw = localStorage.getItem(SOLVED_KEY);
            const obj = raw ? JSON.parse(raw) : {};
            return (obj && typeof obj === 'object') ? obj : {};
        } catch { return {}; }
    }
    function incrementSolvedCount(rank) {
        try {
            const obj = loadSolvedCounts();
            obj[rank] = (Number(obj[rank]) || 0) + 1;
            localStorage.setItem(SOLVED_KEY, JSON.stringify(obj));
            return obj[rank];
        } catch { return 0; }
    }

    const instances = {};

    function esc(str) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
        return String(str || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function createInstanceState(key) {
        return {
            key, // 'basic' | 'adv'
            hostEl: null,
            inspectorEl: null,
            svgEl: null,
            nodes: [],   // [{ id, x, y, label, card: [x,y,z] | null }]
            edges: [],   // [{ id, from, to }]
            nextNodeNum: 1,
            nextEdgeNum: 1,
            tool: 'move',       // 'move' | 'edge' | 'path' | 'erase'
            showDegrees: true,
            showMatrix: false,
            selectedNodeId: null,
            edgeDraftFrom: null,
            pointerSvg: null,
            draggingNodeId: null,
            dragMoved: false,
            dragOffset: { x: 0, y: 0 },
            pathStartId: null,
            pathEndId: null,
            pathResult: null,
            challengeRank: 'iron', // 'iron' | 'silver' | 'gold' | 'diamond' | 'challenger'
            currentTask: null,
            lastTaskSig: '',
            currentTaskSolved: false,
            history: [],
            initialized: false
        };
    }

    function getInst(key) {
        if (!instances[key]) instances[key] = createInstanceState(key);
        return instances[key];
    }

    function pushHistory(inst) {
        inst.history.push(JSON.stringify({
            nodes: inst.nodes,
            edges: inst.edges,
            nextNodeNum: inst.nextNodeNum,
            nextEdgeNum: inst.nextEdgeNum
        }));
        if (inst.history.length > 30) inst.history.shift();
    }

    function undo(key) {
        const inst = getInst(key);
        if (inst.history.length === 0) return;
        const snap = JSON.parse(inst.history.pop());
        inst.nodes = snap.nodes || [];
        inst.edges = snap.edges || [];
        inst.nextNodeNum = snap.nextNodeNum || (inst.nodes.length + 1);
        inst.nextEdgeNum = snap.nextEdgeNum || (inst.edges.length + 1);
        inst.edgeDraftFrom = null;
        inst.pathStartId = null;
        inst.pathEndId = null;
        inst.pathResult = null;
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    // ------------------------------------------------------------------------
    // 1. GRAPHENTHEORETISCHE ANALYSE (KURSBEGRIFFE)
    // ------------------------------------------------------------------------
    function analyzeGraph(inst) {
        const n = inst.nodes.length;
        const m = inst.edges.length;
        const adj = new Map();
        const deg = new Map();

        inst.nodes.forEach(nd => {
            adj.set(nd.id, []);
            deg.set(nd.id, 0);
        });

        inst.edges.forEach(e => {
            if (!adj.has(e.from) || !adj.has(e.to)) return;
            adj.get(e.from).push(e.to);
            adj.get(e.to).push(e.from);
            deg.set(e.from, (deg.get(e.from) || 0) + 1);
            deg.set(e.to, (deg.get(e.to) || 0) + 1);
        });

        // Zusammenhangskomponenten & Bipartit-Prüfung (2 Gruppen)
        const visited = new Set();
        const bipartColor = new Map();
        let components = 0;
        let isBipartite = n > 0;

        for (const nd of inst.nodes) {
            if (visited.has(nd.id)) continue;
            components++;
            const queue = [nd.id];
            visited.add(nd.id);
            bipartColor.set(nd.id, 0);
            while (queue.length > 0) {
                const u = queue.shift();
                const col = bipartColor.get(u);
                for (const v of (adj.get(u) || [])) {
                    if (!visited.has(v)) {
                        visited.add(v);
                        bipartColor.set(v, 1 - col);
                        queue.push(v);
                    } else if (bipartColor.get(v) === col) {
                        isBipartite = false;
                    }
                }
            }
        }

        const degrees = inst.nodes.map(nd => deg.get(nd.id) || 0);
        const minDeg = degrees.length ? Math.min(...degrees) : 0;
        const maxDeg = degrees.length ? Math.max(...degrees) : 0;
        const isRegular = n > 0 && minDeg === maxDeg;
        const isConnected = n > 0 && components === 1;
        const hasCycle = n > 0 && m > n - components;

        return {
            n, m, deg, degrees, minDeg, maxDeg, isRegular,
            components, isConnected, isBipartite, hasCycle, adj
        };
    }

    function hasTriangle(inst) {
        const adj = new Map();
        inst.nodes.forEach(nd => adj.set(nd.id, new Set()));
        inst.edges.forEach(e => {
            if (adj.has(e.from) && adj.has(e.to)) {
                adj.get(e.from).add(e.to);
                adj.get(e.to).add(e.from);
            }
        });
        for (const e of inst.edges) {
            const a = adj.get(e.from);
            const b = adj.get(e.to);
            if (!a || !b) continue;
            for (const w of a) {
                if (w !== e.from && w !== e.to && b.has(w)) return true;
            }
        }
        return false;
    }

    function hasHamiltonPath(inst) {
        const n = inst.nodes.length;
        if (n === 0) return false;
        if (n === 1) return true;
        if (n > 10) return false;
        const ids = inst.nodes.map(nd => nd.id);
        const adj = new Map(ids.map(id => [id, new Set()]));
        inst.edges.forEach(e => {
            if (adj.has(e.from) && adj.has(e.to)) {
                adj.get(e.from).add(e.to);
                adj.get(e.to).add(e.from);
            }
        });
        const vis = new Set();
        const dfs = (u, depth) => {
            if (depth === n) return true;
            for (const v of adj.get(u)) {
                if (!vis.has(v)) {
                    vis.add(v);
                    if (dfs(v, depth + 1)) return true;
                    vis.delete(v);
                }
            }
            return false;
        };
        for (const start of ids) {
            vis.clear();
            vis.add(start);
            if (dfs(start, 1)) return true;
        }
        return false;
    }

    function computeShortestPath(inst, startId, endId) {
        if (!startId || !endId || startId === endId) return null;
        const adj = new Map();
        inst.nodes.forEach(nd => adj.set(nd.id, []));
        inst.edges.forEach(e => {
            if (adj.has(e.from) && adj.has(e.to)) {
                adj.get(e.from).push({ to: e.to, edgeId: e.id });
                adj.get(e.to).push({ to: e.from, edgeId: e.id });
            }
        });

        const prev = new Map();
        const prevEdge = new Map();
        const vis = new Set([startId]);
        const q = [startId];
        while (q.length > 0) {
            const u = q.shift();
            if (u === endId) break;
            for (const nb of (adj.get(u) || [])) {
                if (!vis.has(nb.to)) {
                    vis.add(nb.to);
                    prev.set(nb.to, u);
                    prevEdge.set(nb.to, nb.edgeId);
                    q.push(nb.to);
                }
            }
        }
        if (!prev.has(endId)) {
            return { nodeIds: new Set([startId, endId]), edgeIds: new Set(), dist: Infinity, unreachable: true };
        }
        const nodeIds = new Set();
        const edgeIds = new Set();
        let cur = endId;
        let steps = 0;
        while (cur) {
            nodeIds.add(cur);
            const eid = prevEdge.get(cur);
            if (eid) { edgeIds.add(eid); steps++; }
            cur = prev.get(cur);
        }
        return { nodeIds, edgeIds, dist: steps, unreachable: false };
    }

    // ------------------------------------------------------------------------
    // 2. PROZEDURALER AUFGABEN-GENERATOR (IRON BIS CHALLENGER · UNENDLICH)
    // Ausschließlich Begriffe aus Kurs & Arbeit (Knoten, Kanten, Grad, Pfad,
    // Zyklus, Zusammenhängend, Komponenten, Bipartit, Cluster, Hamilton-Weg)
    // ------------------------------------------------------------------------
    function pick(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function generateTaskOnce(rank) {
        if (rank === 'iron') {
            const kind = pick(['path', 'cycle', 'star', 'acyclic']);
            if (kind === 'path') {
                const n = pick([4, 5, 6]);
                return {
                    sig: `iron-path-${n}`,
                    title: `${n}er-Pfad`,
                    prompt: `Verbinde genau ${n} Knoten zu einem einfachen Pfad ohne Abzweigung (zusammenhängend, ${n - 1} Kanten, max. Grad 2).`,
                    test: (_, i) => i.n === n && i.m === n - 1 && i.isConnected && i.maxDeg <= 2
                };
            }
            if (kind === 'cycle') {
                const n = pick([3, 4, 5, 6]);
                return {
                    sig: `iron-cycle-${n}`,
                    title: `${n}er-Zyklus`,
                    prompt: `Baue einen geschlossenen Zyklus (Kreis) mit genau ${n} Knoten, bei dem jeder Knoten genau Grad 2 hat.`,
                    test: (_, i) => i.n === n && i.m === n && i.isConnected && i.isRegular && i.minDeg === 2
                };
            }
            if (kind === 'star') {
                const n = pick([4, 5, 6, 7]);
                return {
                    sig: `iron-star-${n}`,
                    title: `Stern mit ${n} Knoten`,
                    prompt: `Baue einen Graphen mit ${n} Knoten: 1 Zentrum (Grad ${n - 1}) und ${n - 1} äußere Knoten (Grad 1).`,
                    test: (_, i) => {
                        if (i.n !== n || i.m !== n - 1) return false;
                        const s = [...i.degrees].sort((a, b) => a - b);
                        return s[0] === 1 && s[n - 2] === 1 && s[n - 1] === n - 1;
                    }
                };
            }
            const n = pick([5, 6, 7]);
            return {
                sig: `iron-acyclic-${n}`,
                title: `Zyklenfrei (${n} Knoten)`,
                prompt: `Baue einen zusammenhängenden Graphen mit genau ${n} Knoten, der keinen einzigen Zyklus enthält.`,
                test: (_, i) => i.n === n && i.m === n - 1 && i.isConnected && !i.hasCycle
            };
        }

        if (rank === 'silver') {
            const kind = pick(['cluster', 'bipartite', 'components', 'cycle_plus']);
            if (kind === 'cluster') {
                const k = pick([3, 4]);
                const edges = (k * (k - 1)) / 2;
                return {
                    sig: `silver-cluster-${k}`,
                    title: k === 3 ? '3er-Cluster (SKT)' : 'Vollständiges 4er-Cluster',
                    prompt: k === 3
                        ? 'Baue ein 3er-Cluster (SKT): 3 Knoten, bei denen jeder mit jedem verbunden ist (3 Kanten).'
                        : 'Baue ein vollständiges 4er-Cluster: 4 Knoten, bei denen jeder mit jedem verbunden ist (6 Kanten).',
                    test: (_, i) => i.n === k && i.m === edges && i.isRegular && i.minDeg === k - 1
                };
            }
            if (kind === 'bipartite') {
                const n = pick([4, 5, 6]);
                const maxBip = Math.floor(n / 2) * Math.ceil(n / 2);
                const mOpts = [];
                for (let e = n; e <= Math.min(maxBip, n + 2); e++) mOpts.push(e);
                const m = pick(mOpts);
                return {
                    sig: `silver-bip-${n}-${m}`,
                    title: `Bipartit (${n} Knoten)`,
                    prompt: `Baue einen zusammenhängenden, bipartiten Graphen mit genau ${n} Knoten und genau ${m} Kanten.`,
                    test: (_, i) => i.n === n && i.m === m && i.isConnected && i.isBipartite
                };
            }
            if (kind === 'components') {
                const n = pick([5, 6, 7]);
                const m = pick([n - 2, n - 1, n]);
                return {
                    sig: `silver-comp-${n}-${m}`,
                    title: `Zwei Komponenten`,
                    prompt: `Baue einen Graphen mit genau ${n} Knoten und ${m} Kanten, der aus genau 2 getrennten Komponenten besteht.`,
                    test: (_, i) => i.n === n && i.m === m && i.components === 2
                };
            }
            const n = pick([5, 6]);
            return {
                sig: `silver-tri-leaf-${n}`,
                title: `SKT (3er-Cluster) mit Anhang`,
                prompt: `Baue einen zusammenhängenden Graphen mit ${n} Knoten und ${n} Kanten, der ein 3er-Cluster (SKT) enthält.`,
                test: (inst, i) => i.n === n && i.m === n && i.isConnected && hasTriangle(inst)
            };
        }

        if (rank === 'gold') {
            const kind = pick(['cluster5', 'two_clusters', 'reg3', 'nonbip']);
            if (kind === 'cluster5') {
                return {
                    sig: 'gold-cluster-5',
                    title: 'Vollständiges Cluster',
                    prompt: 'Baue ein vollständiges Cluster: 5 Knoten, bei denen jeder mit jedem verbunden ist (10 Kanten, alle Grad 4).',
                    test: (_, i) => i.n === 5 && i.m === 10 && i.isRegular && i.minDeg === 4
                };
            }
            if (kind === 'two_clusters') {
                const [a, b] = pick([[3, 3], [3, 4], [4, 4]]);
                const n = a + b;
                const m = (a * (a - 1)) / 2 + (b * (b - 1)) / 2;
                return {
                    sig: `gold-2cl-${a}-${b}`,
                    title: `Zwei Cluster (${a}er & ${b}er)`,
                    prompt: `Baue genau 2 getrennte Komponenten: ein vollständiges ${a}er-Cluster und ein vollständiges ${b}er-Cluster (${n} Knoten, ${m} Kanten).`,
                    test: (_, i) => {
                        if (i.n !== n || i.m !== m || i.components !== 2) return false;
                        const s = [...i.degrees].sort((x, y) => x - y);
                        const want = [...Array(a).fill(a - 1), ...Array(b).fill(b - 1)].sort((x, y) => x - y);
                        return s.every((v, idx) => v === want[idx]);
                    }
                };
            }
            if (kind === 'reg3') {
                const n = pick([4, 6, 8]);
                const m = (3 * n) / 2;
                return {
                    sig: `gold-reg3-${n}`,
                    title: `3-Regulär (${n} Knoten)`,
                    prompt: `Baue einen zusammenhängenden Graphen mit genau ${n} Knoten, bei dem jeder Knoten exakt Grad 3 hat (${m} Kanten).`,
                    test: (_, i) => i.n === n && i.m === m && i.isConnected && i.isRegular && i.minDeg === 3
                };
            }
            const n = pick([5, 6, 7]);
            const m = pick([n, n + 1, n + 2]);
            return {
                sig: `gold-nonbip-${n}-${m}`,
                title: `Nicht-bipartit (${n} Knoten)`,
                prompt: `Baue einen zusammenhängenden, NICHT-bipartiten Graphen mit ${n} Knoten, ${m} Kanten und Mindestgrad ≥ 2.`,
                test: (_, i) => i.n === n && i.m === m && i.isConnected && !i.isBipartite && i.minDeg >= 2
            };
        }

        if (rank === 'diamond') {
            const kind = pick(['trifree', 'bip_deg', 'ham_tri', 'maxdeg_cluster']);
            if (kind === 'trifree') {
                const [n, m] = pick([[5, 6], [6, 7], [6, 8], [7, 9], [7, 10]]);
                return {
                    sig: `dia-trifree-${n}-${m}`,
                    title: `Ohne SKT / 3er-Cluster`,
                    prompt: `Baue einen zusammenhängenden Graphen mit genau ${n} Knoten und ${m} Kanten, der kein einziges 3er-Cluster (SKT) enthält.`,
                    test: (inst, i) => i.n === n && i.m === m && i.isConnected && !hasTriangle(inst)
                };
            }
            if (kind === 'bip_deg') {
                const [n, m, minD] = pick([[6, 8, 2], [6, 9, 3], [7, 10, 2], [8, 11, 2]]);
                return {
                    sig: `dia-bip-${n}-${m}-${minD}`,
                    title: `Bipartit · Min.-Grad ${minD}`,
                    prompt: `Baue einen zusammenhängenden, bipartiten Graphen mit ${n} Knoten, ${m} Kanten und Mindestgrad ≥ ${minD}.`,
                    test: (_, i) => i.n === n && i.m === m && i.isConnected && i.isBipartite && i.minDeg >= minD
                };
            }
            if (kind === 'ham_tri') {
                const n = pick([5, 6, 7]);
                const m = pick([n, n + 1]);
                return {
                    sig: `dia-ham-${n}-${m}`,
                    title: `Hamilton-Weg + SKT`,
                    prompt: `Baue einen Graphen mit ${n} Knoten und genau ${m} Kanten, der einen Hamilton-Weg und mindestens ein 3er-Cluster (SKT) besitzt.`,
                    test: (inst, i) => i.n === n && i.m === m && hasHamiltonPath(inst) && hasTriangle(inst)
                };
            }
            const n = pick([6, 7]);
            const maxD = pick([4, 5]);
            const m = n + 2;
            return {
                sig: `dia-hub-${n}-${maxD}`,
                title: `Max.-Grad ${maxD} & SKT`,
                prompt: `Baue einen zusammenhängenden Graphen mit ${n} Knoten, ${m} Kanten, Maximalgrad genau ${maxD} und mindestens einem 3er-Cluster (SKT).`,
                test: (inst, i) => i.n === n && i.m === m && i.isConnected && i.maxDeg === maxD && hasTriangle(inst)
            };
        }

        if (rank === 'grandmaster') {
            const kind = pick(['reg3_conn', 'ham_trifree_gm', 'bip_exact']);
            if (kind === 'reg3_conn') {
                const n = pick([6, 8]);
                const m = (3 * n) / 2;
                return {
                    sig: `gm-reg3-${n}`,
                    title: `3-Regulär (${n} Knoten)`,
                    prompt: `Baue einen zusammenhängenden Graphen mit ${n} Knoten, bei dem jeder Knoten genau Grad 3 hat (${m} Kanten).`,
                    test: (_, i) => i.n === n && i.m === m && i.isConnected && i.isRegular && i.minDeg === 3
                };
            }
            if (kind === 'ham_trifree_gm') {
                const n = pick([5, 6]);
                const m = n + 1;
                return {
                    sig: `gm-hamtri-${n}-${m}`,
                    title: `Hamilton-Weg ohne SKT`,
                    prompt: `Baue einen Graphen mit ${n} Knoten und genau ${m} Kanten, der einen Hamilton-Weg besitzt, aber kein 3er-Cluster (SKT) enthält.`,
                    test: (inst, i) => i.n === n && i.m === m && hasHamiltonPath(inst) && !hasTriangle(inst)
                };
            }
            const [n, m] = pick([[6, 8], [7, 10], [8, 12]]);
            return {
                sig: `gm-bip-${n}-${m}`,
                title: `Bipartit · Min.-Grad 2`,
                prompt: `Baue einen zusammenhängenden, bipartiten Graphen mit genau ${n} Knoten, ${m} Kanten und Mindestgrad ≥ 2.`,
                test: (_, i) => i.n === n && i.m === m && i.isConnected && i.isBipartite && i.minDeg >= 2
            };
        }

        // Challenger
        const kind = pick(['bip_reg3', 'reg4', 'tree_deg', 'trifree_reg3', 'ham_trifree']);
        if (kind === 'bip_reg3') {
            const n = pick([6, 8]);
            const m = (3 * n) / 2;
            return {
                sig: `chal-bipreg3-${n}`,
                title: `Bipartit & 3-Regulär (${n} Knoten)`,
                prompt: `Baue einen zusammenhängenden, bipartiten Graphen mit ${n} Knoten, bei dem jeder Knoten genau Grad 3 hat (${m} Kanten).`,
                test: (_, i) => i.n === n && i.m === m && i.isConnected && i.isBipartite && i.isRegular && i.minDeg === 3
            };
        }
        if (kind === 'reg4') {
            const n = pick([5, 6, 7, 8]);
            const m = 2 * n;
            return {
                sig: `chal-reg4-${n}`,
                title: `4-Regulär (${n} Knoten)`,
                prompt: `Baue einen zusammenhängenden Graphen mit genau ${n} Knoten, bei dem jeder Knoten exakt Grad 4 hat (${m} Kanten).`,
                test: (_, i) => i.n === n && i.m === m && i.isConnected && i.isRegular && i.minDeg === 4
            };
        }
        if (kind === 'tree_deg') {
            const [n, k3] = pick([[7, 2], [8, 2], [9, 3]]);
            const k1 = k3 + 2;
            return {
                sig: `chal-tree-${n}-${k3}`,
                title: `Zyklenfreies Grad-Rätsel`,
                prompt: `Baue einen zusammenhängenden Graphen ohne Zyklus mit ${n} Knoten, genau ${k3}× Grad 3 und genau ${k1}× Grad 1.`,
                test: (_, i) => {
                    if (i.n !== n || i.m !== n - 1 || !i.isConnected || i.hasCycle) return false;
                    const c1 = i.degrees.filter(d => d === 1).length;
                    const c3 = i.degrees.filter(d => d === 3).length;
                    return c1 === k1 && c3 === k3;
                }
            };
        }
        if (kind === 'trifree_reg3') {
            const n = pick([6, 8, 10]);
            const m = (3 * n) / 2;
            return {
                sig: `chal-tfreg3-${n}`,
                title: `Ohne SKT & 3-Regulär (${n}K)`,
                prompt: `Baue einen zusammenhängenden, 3-regulären Graphen mit ${n} Knoten (${m} Kanten), der kein einziges 3er-Cluster (SKT) enthält.`,
                test: (inst, i) => i.n === n && i.m === m && i.isConnected && i.isRegular && i.minDeg === 3 && !hasTriangle(inst)
            };
        }
        const n = pick([6, 7]);
        const m = n + 2;
        return {
            sig: `chal-hamtf-${n}-${m}`,
            title: `Hamilton-Weg ohne SKT`,
            prompt: `Baue einen Graphen mit ${n} Knoten und ${m} Kanten (Mindestgrad ≥ 2), der einen Hamilton-Weg besitzt, aber kein 3er-Cluster (SKT) enthält.`,
            test: (inst, i) => i.n === n && i.m === m && i.minDeg >= 2 && hasHamiltonPath(inst) && !hasTriangle(inst)
        };
    }

    function generateNextTask(inst) {
        const rank = GRAPH_TIERS.some(t => t.id === inst.challengeRank) ? inst.challengeRank : 'iron';
        let task = null;
        for (let tries = 0; tries < 12; tries++) {
            task = generateTaskOnce(rank);
            if (task.sig !== inst.lastTaskSig) break;
        }
        inst.currentTask = task;
        inst.lastTaskSig = task ? task.sig : '';
        inst.currentTaskSolved = false;
        return task;
    }

    function getActiveChallenge(inst) {
        const rank = GRAPH_TIERS.some(t => t.id === inst.challengeRank) ? inst.challengeRank : 'iron';
        if (!inst.currentTask) generateNextTask(inst);
        return { rank, task: inst.currentTask };
    }

    // ------------------------------------------------------------------------
    // 3. VORLAGEN & AUTO-LAYOUTS
    // ------------------------------------------------------------------------
    function circleCoords(count, cx = 420, cy = 270, rx = 185, ry = 165) {
        const pts = [];
        for (let i = 0; i < count; i++) {
            const ang = -Math.PI / 2 + (i * 2 * Math.PI) / count;
            pts.push({ x: Math.round(cx + Math.cos(ang) * rx), y: Math.round(cy + Math.sin(ang) * ry) });
        }
        return pts;
    }

    function loadPreset(key, presetId, silent = false) {
        const inst = getInst(key);
        if (inst.nodes.length > 0 && !silent) pushHistory(inst);

        inst.nodes = [];
        inst.edges = [];
        inst.nextNodeNum = 1;
        inst.nextEdgeNum = 1;
        inst.edgeDraftFrom = null;
        inst.pathStartId = null;
        inst.pathEndId = null;
        inst.pathResult = null;

        const addN = (x, y, label, card = null) => {
            const id = `n${inst.nextNodeNum++}`;
            inst.nodes.push({ id, x, y, label: label || `v${inst.nodes.length + 1}`, card });
            return id;
        };
        const addE = (from, to) => {
            if (from === to) return;
            inst.edges.push({ id: `e${inst.nextEdgeNum++}`, from, to });
        };

        if (presetId === 'cycle5') {
            const pts = circleCoords(5, 420, 270, 175, 160);
            const ids = pts.map((p, i) => addN(p.x, p.y, `v${i + 1}`));
            for (let i = 0; i < 5; i++) addE(ids[i], ids[(i + 1) % 5]);
        } else if (presetId === 'cluster5') {
            const pts = circleCoords(5, 420, 270, 175, 160);
            const ids = pts.map((p, i) => addN(p.x, p.y, `v${i + 1}`));
            for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) addE(ids[i], ids[j]);
        } else if (presetId === 'blink') {
            const isAdv = key === 'adv';
            const pool = [];
            if (isAdv) {
                for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) for (let z = 0; z < 5; z++) pool.push([x, y, z]);
            } else {
                const raw = (typeof CARDS_60 !== 'undefined' && Array.isArray(CARDS_60)) ? CARDS_60 : [];
                if (raw.length >= 6) raw.forEach(c => pool.push(c));
                else for (let x = 0; x < 5; x++) for (let y = 0; y < 6; y++) pool.push([x, y, (x + y) % 6]);
            }
            const copy = pool.slice();
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            const sample = copy.slice(0, 6);
            const pts = circleCoords(6, 420, 270, 195, 165);
            const ids = sample.map(card => addN(pts[sample.indexOf(card)].x, pts[sample.indexOf(card)].y, `(${card[0]},${card[1]},${card[2]})`, card));
            for (let i = 0; i < sample.length; i++) {
                for (let j = i + 1; j < sample.length; j++) {
                    const a = sample[i], b = sample[j];
                    const shared = (a[0] === b[0] ? 1 : 0) + (a[1] === b[1] ? 1 : 0) + (a[2] === b[2] ? 1 : 0);
                    if (shared >= 1) addE(ids[i], ids[j]);
                }
            }
        }

        if (!silent && typeof playSound === 'function') playSound('tick');
        render(key);
    }

    function applyCircleLayout(key) {
        const inst = getInst(key);
        if (inst.nodes.length === 0) return;
        pushHistory(inst);
        const pts = circleCoords(inst.nodes.length, 420, 270, 190, 165);
        inst.nodes.forEach((nd, i) => { nd.x = pts[i].x; nd.y = pts[i].y; });
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    function applyForceLayout(key) {
        const inst = getInst(key);
        const n = inst.nodes.length;
        if (n < 2) return;
        pushHistory(inst);
        const W = 840, H = 540, pad = 62;
        const k = Math.sqrt((W * H) / n) * 0.52;
        const disp = new Map();

        for (let iter = 0; iter < 55; iter++) {
            const temp = 28 * (1 - iter / 55);
            inst.nodes.forEach(v => disp.set(v.id, { x: 0, y: 0 }));

            for (let i = 0; i < n; i++) {
                for (let j = i + 1; j < n; j++) {
                    const u = inst.nodes[i], v = inst.nodes[j];
                    let dx = u.x - v.x, dy = u.y - v.y;
                    let dist = Math.hypot(dx, dy);
                    if (dist < 0.01) {
                        const ang = ((i * 7 + j * 13) % 360) * (Math.PI / 180);
                        dx = Math.cos(ang) * 0.5;
                        dy = Math.sin(ang) * 0.5;
                        dist = 0.5;
                    }
                    const force = (k * k) / dist;
                    const fx = (dx / dist) * force, fy = (dy / dist) * force;
                    disp.get(u.id).x += fx; disp.get(u.id).y += fy;
                    disp.get(v.id).x -= fx; disp.get(v.id).y -= fy;
                }
            }
            const nodeMap = new Map(inst.nodes.map(nd => [nd.id, nd]));
            inst.edges.forEach(e => {
                const u = nodeMap.get(e.from), v = nodeMap.get(e.to);
                if (!u || !v) return;
                const dx = u.x - v.x, dy = u.y - v.y;
                const dist = Math.hypot(dx, dy) || 0.01;
                const force = (dist * dist) / k;
                const fx = (dx / dist) * force * 0.65, fy = (dy / dist) * force * 0.65;
                disp.get(u.id).x -= fx; disp.get(u.id).y -= fy;
                disp.get(v.id).x += fx; disp.get(v.id).y += fy;
            });
            inst.nodes.forEach(v => {
                const d = disp.get(v.id);
                d.x += (W / 2 - v.x) * 0.035;
                d.y += (H / 2 - v.y) * 0.035;
                const len = Math.hypot(d.x, d.y) || 1;
                v.x = Math.max(pad, Math.min(W - pad, Math.round(v.x + (d.x / len) * Math.min(len, temp))));
                v.y = Math.max(pad, Math.min(H - pad, Math.round(v.y + (d.y / len) * Math.min(len, temp))));
            });
        }
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    // ------------------------------------------------------------------------
    // 4. INTERAKTION (PIXELGENAU ÜBER getScreenCTM)
    // ------------------------------------------------------------------------
    function clientToSvg(svg, clientX, clientY) {
        if (typeof svg.getScreenCTM === 'function' && typeof svg.createSVGPoint === 'function') {
            const ctm = svg.getScreenCTM();
            if (ctm) {
                const pt = svg.createSVGPoint();
                pt.x = clientX;
                pt.y = clientY;
                const mapped = pt.matrixTransform(ctm.inverse());
                return {
                    x: Math.max(30, Math.min(810, Math.round(mapped.x))),
                    y: Math.max(30, Math.min(510, Math.round(mapped.y)))
                };
            }
        }
        const rect = svg.getBoundingClientRect();
        if (!rect.width || !rect.height) return { x: 420, y: 270 };
        const scale = Math.min(rect.width / 840, rect.height / 540);
        const offX = (rect.width - 840 * scale) / 2;
        const offY = (rect.height - 540 * scale) / 2;
        return {
            x: Math.max(30, Math.min(810, Math.round((clientX - rect.left - offX) / scale))),
            y: Math.max(30, Math.min(510, Math.round((clientY - rect.top - offY) / scale)))
        };
    }

    function findNodeAt(inst, x, y, radius = 26) {
        for (let i = inst.nodes.length - 1; i >= 0; i--) {
            const nd = inst.nodes[i];
            if (Math.hypot(nd.x - x, nd.y - y) <= radius) return nd;
        }
        return null;
    }

    function addEdgeBetween(inst, fromId, toId) {
        if (!fromId || !toId || fromId === toId) return false;
        const exists = inst.edges.some(e =>
            (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)
        );
        if (exists) return false;
        pushHistory(inst);
        inst.edges.push({ id: `e${inst.nextEdgeNum++}`, from: fromId, to: toId });
        if (inst.pathStartId && inst.pathEndId) {
            inst.pathResult = computeShortestPath(inst, inst.pathStartId, inst.pathEndId);
        }
        return true;
    }

    function deleteNode(inst, nodeId) {
        pushHistory(inst);
        inst.nodes = inst.nodes.filter(nd => nd.id !== nodeId);
        inst.edges = inst.edges.filter(e => e.from !== nodeId && e.to !== nodeId);
        if (inst.pathStartId === nodeId || inst.pathEndId === nodeId) {
            inst.pathStartId = null; inst.pathEndId = null; inst.pathResult = null;
        }
    }

    function deleteEdge(inst, edgeId) {
        pushHistory(inst);
        inst.edges = inst.edges.filter(e => e.id !== edgeId);
        if (inst.pathStartId && inst.pathEndId) {
            inst.pathResult = computeShortestPath(inst, inst.pathStartId, inst.pathEndId);
        }
    }

    function bindSvgEvents(key, svg) {
        const inst = getInst(key);

        svg.onpointerdown = (ev) => {
            if (ev.button !== undefined && ev.button !== 0) return;
            const pt = clientToSvg(svg, ev.clientX, ev.clientY);
            const hitNode = findNodeAt(inst, pt.x, pt.y);
            const hitEdgeEl = ev.target && ev.target.closest ? ev.target.closest('[data-gt-edge]') : null;
            const hitEdgeId = hitEdgeEl ? hitEdgeEl.getAttribute('data-gt-edge') : null;

            if (inst.tool === 'erase') {
                if (hitNode) {
                    deleteNode(inst, hitNode.id);
                    if (typeof playSound === 'function') playSound('tick');
                    render(key);
                } else if (hitEdgeId) {
                    deleteEdge(inst, hitEdgeId);
                    if (typeof playSound === 'function') playSound('tick');
                    render(key);
                }
                return;
            }

            if (inst.tool === 'path') {
                if (hitNode) {
                    if (!inst.pathStartId || (inst.pathStartId && inst.pathEndId)) {
                        inst.pathStartId = hitNode.id;
                        inst.pathEndId = null;
                        inst.pathResult = null;
                    } else if (hitNode.id === inst.pathStartId) {
                        inst.pathStartId = null;
                        inst.pathResult = null;
                    } else {
                        inst.pathEndId = hitNode.id;
                        inst.pathResult = computeShortestPath(inst, inst.pathStartId, inst.pathEndId);
                    }
                    if (typeof playSound === 'function') playSound('tick');
                    render(key);
                }
                return;
            }

            if (inst.tool === 'edge') {
                if (hitNode) {
                    if (inst.edgeDraftFrom && inst.edgeDraftFrom !== hitNode.id) {
                        addEdgeBetween(inst, inst.edgeDraftFrom, hitNode.id);
                        inst.edgeDraftFrom = null;
                        inst.pointerSvg = null;
                        if (typeof playSound === 'function') playSound('tick');
                        render(key);
                    } else {
                        inst.edgeDraftFrom = hitNode.id;
                        inst.pointerSvg = pt;
                        try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
                        renderSvgOnly(key);
                    }
                } else {
                    inst.edgeDraftFrom = null;
                    inst.pointerSvg = null;
                    renderSvgOnly(key);
                }
                return;
            }

            // Werkzeug 'move'
            if (hitNode) {
                inst.draggingNodeId = hitNode.id;
                inst.dragMoved = false;
                inst.dragOffset = { x: hitNode.x - pt.x, y: hitNode.y - pt.y };
                inst.selectedNodeId = hitNode.id;
                try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
                renderSvgOnly(key);
            } else {
                pushHistory(inst);
                const num = inst.nextNodeNum++;
                const id = `n${num}`;
                const usedLabels = new Set(inst.nodes.map(n => n.label));
                let lblNum = num;
                while (usedLabels.has(`v${lblNum}`)) lblNum++;
                inst.nodes.push({ id, x: pt.x, y: pt.y, label: `v${lblNum}`, card: null });
                inst.selectedNodeId = id;
                if (typeof playSound === 'function') playSound('tick');
                render(key);
            }
        };

        svg.onpointermove = (ev) => {
            const pt = clientToSvg(svg, ev.clientX, ev.clientY);
            if (inst.draggingNodeId) {
                const nd = inst.nodes.find(n => n.id === inst.draggingNodeId);
                if (nd) {
                    if (!inst.dragMoved) { pushHistory(inst); inst.dragMoved = true; }
                    nd.x = Math.max(30, Math.min(810, Math.round(pt.x + inst.dragOffset.x)));
                    nd.y = Math.max(30, Math.min(510, Math.round(pt.y + inst.dragOffset.y)));
                    renderSvgOnly(key);
                }
            } else if (inst.tool === 'edge' && inst.edgeDraftFrom) {
                inst.pointerSvg = pt;
                renderSvgOnly(key);
            }
        };

        svg.onpointerup = (ev) => {
            if (inst.draggingNodeId) {
                inst.draggingNodeId = null;
                try { svg.releasePointerCapture(ev.pointerId); } catch (e) {}
                render(key);
                return;
            }
            if (inst.tool === 'edge' && inst.edgeDraftFrom) {
                const pt = clientToSvg(svg, ev.clientX, ev.clientY);
                const target = findNodeAt(inst, pt.x, pt.y, 28);
                if (target && target.id !== inst.edgeDraftFrom) {
                    addEdgeBetween(inst, inst.edgeDraftFrom, target.id);
                    inst.edgeDraftFrom = null;
                    inst.pointerSvg = null;
                    if (typeof playSound === 'function') playSound('tick');
                    render(key);
                }
                try { svg.releasePointerCapture(ev.pointerId); } catch (e) {}
            }
        };

        svg.onpointercancel = (ev) => {
            const wasActive = Boolean(inst.draggingNodeId || inst.edgeDraftFrom);
            inst.draggingNodeId = null;
            inst.edgeDraftFrom = null;
            inst.pointerSvg = null;
            try { svg.releasePointerCapture(ev.pointerId); } catch (e) {}
            if (wasActive) render(key);
        };

        svg.ondblclick = (ev) => {
            const pt = clientToSvg(svg, ev.clientX, ev.clientY);
            const hitNode = findNodeAt(inst, pt.x, pt.y);
            if (!hitNode) return;
            const nextLabel = window.prompt('Knoten-Beschriftung ändern:', hitNode.label);
            if (nextLabel !== null && nextLabel.trim() !== '') {
                pushHistory(inst);
                hitNode.label = nextLabel.trim().slice(0, 12);
                hitNode.card = null;
                render(key);
            }
        };
    }

    // ------------------------------------------------------------------------
    // 5. SVG & SCHLANKES BLINK-INTERFACE (MIT ELO-SLIDER IM INSPEKTOR)
    // ------------------------------------------------------------------------
    function renderSvgContent(inst, info) {
        const nodeMap = new Map(inst.nodes.map(nd => [nd.id, nd]));
        const pRes = inst.pathResult;

        const defs = `
            <defs>
                <pattern id="gt-grid-${inst.key}" width="30" height="30" patternUnits="userSpaceOnUse">
                    <circle cx="15" cy="15" r="1" class="gt-grid-dot"></circle>
                </pattern>
            </defs>
            <rect width="840" height="540" fill="url(#gt-grid-${inst.key})"></rect>
        `;

        const edgesHtml = inst.edges.map(e => {
            const a = nodeMap.get(e.from);
            const b = nodeMap.get(e.to);
            if (!a || !b) return '';
            const isPath = Boolean(pRes && !pRes.unreachable && pRes.edgeIds.has(e.id));
            return `
                <g data-gt-edge="${e.id}" class="gt-edge-group">
                    <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="gt-edge-hit"></line>
                    <line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="gt-edge ${isPath ? 'is-path' : ''}"></line>
                </g>
            `;
        }).join('');

        let draftHtml = '';
        if (inst.tool === 'edge' && inst.edgeDraftFrom && inst.pointerSvg) {
            const src = nodeMap.get(inst.edgeDraftFrom);
            if (src) {
                draftHtml = `<line x1="${src.x}" y1="${src.y}" x2="${inst.pointerSvg.x}" y2="${inst.pointerSvg.y}" class="gt-edge-draft"></line>`;
            }
        }

        const nodesHtml = inst.nodes.map(nd => {
            const isSel = nd.id === inst.selectedNodeId || nd.id === inst.edgeDraftFrom;
            const isPathStart = nd.id === inst.pathStartId;
            const isPathEnd = nd.id === inst.pathEndId;
            const isPathNode = Boolean(pRes && !pRes.unreachable && pRes.nodeIds.has(nd.id));
            const dVal = info.deg.get(nd.id) || 0;
            const isCard = Array.isArray(nd.card) && nd.card.length === 3;
            const r = isCard ? 25 : 21;

            let cardDotColor = '';
            let cardSvgInner = '';
            if (isCard && typeof PALETTE_Y !== 'undefined' && PALETTE_Y[nd.card[1]]) {
                cardDotColor = PALETTE_Y[nd.card[1]].hex || '#22d3ee';
                const strokeCol = PALETTE_Y[nd.card[1]].cardStroke || '#020617';
                const cnt = (typeof PALETTE_X !== 'undefined' && PALETTE_X[nd.card[0]]) ? PALETTE_X[nd.card[0]].count : (nd.card[0] + 1);
                const sym = (typeof getSymbolInnerSVG === 'function')
                    ? `<svg x="-15" y="-9" width="16" height="16" viewBox="0 0 24 24">${getSymbolInnerSVG(nd.card[2], cardDotColor, strokeCol, 1.25)}</svg>`
                    : '';
                cardSvgInner = sym
                    ? `${sym}<text x="8" y="4" text-anchor="middle" class="gt-node-label">${cnt}×</text>`
                    : `<text y="4" text-anchor="middle" class="gt-node-label is-card">${esc(nd.label)}</text>`;
            }

            return `
                <g class="gt-node ${isSel ? 'is-selected' : ''} ${isPathNode || isPathStart || isPathEnd ? 'is-path' : ''}" transform="translate(${nd.x}, ${nd.y})">
                    <circle r="${r + 5}" class="gt-node-halo"></circle>
                    <circle r="${r}" class="gt-node-circle" ${cardDotColor ? `style="stroke:${cardDotColor};"` : ''}></circle>
                    ${isCard && cardSvgInner ? cardSvgInner : `<text y="4" text-anchor="middle" class="gt-node-label">${esc(nd.label)}</text>`}
                    ${inst.showDegrees ? `
                        <g transform="translate(${r - 3}, ${-r + 3})">
                            <circle r="8.5" class="gt-deg-badge"></circle>
                            <text y="3" text-anchor="middle" class="gt-deg-txt">${dVal}</text>
                        </g>
                    ` : ''}
                    ${isPathStart ? `<text y="${r + 14}" text-anchor="middle" class="gt-path-tag">START</text>` : ''}
                    ${isPathEnd ? `<text y="${r + 14}" text-anchor="middle" class="gt-path-tag">ZIEL</text>` : ''}
                </g>
            `;
        }).join('');

        const emptyHint = inst.nodes.length === 0 ? `
            <g class="gt-empty-hint">
                <text x="420" y="258" text-anchor="middle" class="gt-empty-title">Klicke auf die Fläche, um Knoten zu setzen</text>
                <text x="420" y="282" text-anchor="middle" class="gt-empty-sub">Wechsle oben auf „Kante“, um Knoten miteinander zu verbinden</text>
            </g>
        ` : '';

        return `${defs}${edgesHtml}${draftHtml}${nodesHtml}${emptyHint}`;
    }

    function renderSvgOnly(key) {
        const inst = getInst(key);
        if (!inst.svgEl) return;
        const info = analyzeGraph(inst);
        inst.svgEl.innerHTML = renderSvgContent(inst, info);
    }

    function renderEloSlider(key, activeId) {
        const activeIdx = Math.max(0, GRAPH_TIERS.findIndex(t => t.id === activeId));
        const activeTier = GRAPH_TIERS[activeIdx] || GRAPH_TIERS[0];
        const pct = (activeIdx / (GRAPH_TIERS.length - 1)) * 100;
        const tiersJs = JSON.stringify(GRAPH_TIERS.map(t => ({ id: t.id, label: t.label, elo: t.elo, dot: t.dot }))).replace(/"/g, "'");

        return `
            <div class="g3-elo-slider-wrap" style="--elo-cols:${GRAPH_TIERS.length};--elo-col:${activeTier.dot}">
                <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-2 text-xs font-extrabold text-white">
                        <span class="g3-elo-dot" style="background:${activeTier.dot};box-shadow:0 0 10px ${activeTier.dot}"></span>
                        <span class="g3-elo-name">${esc(activeTier.label)}</span>
                    </span>
                    <span class="g3-elo-val mono" style="color:${activeTier.dot};border-color:${activeTier.dot}44;background:${activeTier.dot}16">${activeTier.elo} Elo</span>
                </div>
                <div class="g3-elo-range-box">
                    <div class="g3-elo-track" aria-hidden="true">
                        <div class="g3-elo-track-fill" style="width:${pct}%;background:linear-gradient(90deg, ${activeTier.dot}88, ${activeTier.dot});box-shadow:0 0 12px ${activeTier.dot}66"></div>
                    </div>
                    <input type="range" min="0" max="${GRAPH_TIERS.length - 1}" step="1" value="${activeIdx}"
                        aria-label="Schwierigkeit wählen"
                        style="--elo-col:${activeTier.dot};--range-fill:${pct}%"
                        class="g3-elo-range"
                        oninput="(function(el){var ts=${tiersJs};var i=parseInt(el.value,10);var t=ts[i]||ts[0];var p=(i/(ts.length-1))*100;el.style.setProperty('--elo-col',t.dot);el.style.setProperty('--range-fill',p+'%');var w=el.closest('.g3-elo-slider-wrap');if(!w)return;w.style.setProperty('--elo-col',t.dot);var f=w.querySelector('.g3-elo-track-fill');if(f){f.style.width=p+'%';f.style.background='linear-gradient(90deg, '+t.dot+'88, '+t.dot+')';f.style.boxShadow='0 0 12px '+t.dot+'66';}var d=w.querySelector('.g3-elo-dot');if(d){d.style.background=t.dot;d.style.boxShadow='0 0 10px '+t.dot;}var n=w.querySelector('.g3-elo-name');if(n)n.textContent=t.label;var v=w.querySelector('.g3-elo-val');if(v){v.textContent=t.elo+' Elo';v.style.color=t.dot;v.style.borderColor=t.dot+'44';v.style.background=t.dot+'16';}w.querySelectorAll('.g3-elo-tick').forEach(function(b,bi){b.classList.toggle('is-active',bi===i);});if(typeof playSound==='function')playSound('tick');})(this)"
                        onchange="(function(i){var ts=${tiersJs};window.BlinkGraphTool.setRank('${key}', ts[i].id);})(parseInt(this.value,10))">
                </div>
                <div class="g3-elo-ticks mono">
                    ${GRAPH_TIERS.map((t, idx) => `
                        <button type="button" onclick="window.BlinkGraphTool.setRank('${key}', '${t.id}')"
                            class="g3-elo-tick ${idx === activeIdx ? 'is-active' : ''}"
                            title="${esc(t.label)} (${t.elo} Elo)">
                            ${esc(t.short)}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }

    function renderInspector(key, info) {
        const inst = getInst(key);
        if (!inst.inspectorEl) return;

        let matrixHtml = '';
        if (inst.showMatrix && inst.nodes.length > 0 && inst.nodes.length <= 10) {
            const edgeSet = new Set();
            inst.edges.forEach(e => {
                edgeSet.add(`${e.from}|${e.to}`);
                edgeSet.add(`${e.to}|${e.from}`);
            });
            matrixHtml = `
                <div class="gt-matrix-wrap">
                    <table class="gt-matrix-table mono">
                        <thead>
                            <tr><th></th>${inst.nodes.map(nd => `<th>${esc(nd.label.slice(0, 4))}</th>`).join('')}</tr>
                        </thead>
                        <tbody>
                            ${inst.nodes.map(row => `
                                <tr>
                                    <th>${esc(row.label.slice(0, 4))}</th>
                                    ${inst.nodes.map(col => {
                                        const hit = edgeSet.has(`${row.id}|${col.id}`);
                                        return `<td class="${hit ? 'is-one' : ''}">${hit ? '1' : '0'}</td>`;
                                    }).join('')}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else if (inst.showMatrix && inst.nodes.length > 10) {
            matrixHtml = `<div class="text-[10.5px] kl-muted mono pt-1">Matrix bis 10 Knoten (aktuell ${inst.nodes.length}).</div>`;
        }

        const pathStatus = inst.pathResult
            ? (inst.pathResult.unreachable ? 'Kein Weg vorhanden' : `Kürzester Weg: ${inst.pathResult.dist} Kanten`)
            : (inst.pathStartId ? 'Zielknoten anklicken…' : 'Start- & Zielknoten wählen');

        const selNode = inst.nodes.find(nd => nd.id === inst.selectedNodeId) || null;
        const maxYZ = key === 'adv' ? 5 : 6;
        const curCard = (selNode && Array.isArray(selNode.card)) ? selNode.card : [1, 1, 0];
        const cardCount = inst.nodes.filter(nd => Array.isArray(nd.card)).length;

        let previewPillHtml = '';
        if (selNode && selNode.card) {
            const pHex = (typeof PALETTE_Y !== 'undefined' && PALETTE_Y[curCard[1]]) ? PALETTE_Y[curCard[1]].hex : '#22d3ee';
            const pStroke = (typeof PALETTE_Y !== 'undefined' && PALETTE_Y[curCard[1]]) ? PALETTE_Y[curCard[1]].cardStroke : '#020617';
            const pCnt = (typeof PALETTE_X !== 'undefined' && PALETTE_X[curCard[0]]) ? PALETTE_X[curCard[0]].count : (curCard[0] === 0 ? 5 : curCard[0]);
            const pSym = typeof getSymbolInnerSVG === 'function'
                ? `<svg width="14" height="14" viewBox="0 0 24 24">${getSymbolInnerSVG(curCard[2], pHex, pStroke, 1.2)}</svg>`
                : '';
            previewPillHtml = `
                <span class="gt-card-preview-pill" style="border-color: color-mix(in srgb, ${pHex} 50%, transparent);">
                    ${pSym}
                    <span class="mono font-extrabold text-[11px]">${pCnt}×</span>
                    <span class="mono text-[10px] opacity-70">(${curCard[0]},${curCard[1]},${curCard[2]})</span>
                </span>
            `;
        } else if (selNode) {
            previewPillHtml = `<span class="gt-card-preview-pill mono text-[11px] font-bold">Knoten ${esc(selNode.label)}</span>`;
        }

        const cardAssignHtml = selNode ? `
            <div class="apple-inset-group gt-card-box">
                <div class="gt-card-head-row">
                    ${previewPillHtml}
                    <div class="flex items-center gap-1 shrink-0">
                        <button type="button" onclick="window.BlinkGraphTool.assignRandomCard('${key}')"
                            title="Zufällige Blink-Karte zuweisen"
                            class="gt-mini-btn">Zufall</button>
                        ${selNode.card ? `<button type="button" onclick="window.BlinkGraphTool.clearNodeCard('${key}')"
                            title="Wieder als neutraler Knoten"
                            class="gt-mini-btn">×</button>` : ''}
                    </div>
                </div>

                <div class="gt-card-prop-row">
                    <span class="gt-prop-lbl">Anzahl</span>
                    <div class="g3-seg-rail flex-1 !p-[2px]">
                        ${[1, 2, 3, 4, 0].map(xVal => {
                            const cnt = (typeof PALETTE_X !== 'undefined' && PALETTE_X[xVal]) ? PALETTE_X[xVal].count : (xVal === 0 ? 5 : xVal);
                            const act = selNode.card && curCard[0] === xVal;
                            return `<button type="button" onclick="window.BlinkGraphTool.setNodeCardPart('${key}', 0, ${xVal})"
                                class="g3-seg-btn !py-1 !px-0 text-[11px] mono ${act ? 'is-active' : ''}">${cnt}</button>`;
                        }).join('')}
                    </div>
                </div>

                <div class="gt-card-prop-row">
                    <span class="gt-prop-lbl">Farbe</span>
                    <div class="gt-swatch-grid" style="--gt-cols:${maxYZ}">
                        ${Array.from({ length: maxYZ }, (_, yVal) => {
                            const hex = (typeof PALETTE_Y !== 'undefined' && PALETTE_Y[yVal]) ? PALETTE_Y[yVal].hex : '#22d3ee';
                            const name = (typeof PALETTE_Y !== 'undefined' && PALETTE_Y[yVal]) ? PALETTE_Y[yVal].name : '';
                            const act = selNode.card && curCard[1] === yVal;
                            return `<button type="button" onclick="window.BlinkGraphTool.setNodeCardPart('${key}', 1, ${yVal})"
                                title="${esc(name)}"
                                class="gt-swatch-btn ${act ? 'is-active' : ''}"
                                style="--sw-col:${hex}"><span style="background:${hex}"></span></button>`;
                        }).join('')}
                    </div>
                </div>

                <div class="gt-card-prop-row">
                    <span class="gt-prop-lbl">Symbol</span>
                    <div class="gt-sym-grid" style="--gt-cols:${maxYZ}">
                        ${Array.from({ length: maxYZ }, (_, zVal) => {
                            const act = selNode.card && curCard[2] === zVal;
                            const hex = (typeof PALETTE_Y !== 'undefined' && PALETTE_Y[curCard[1]]) ? PALETTE_Y[curCard[1]].hex : '#e2e8f0';
                            const name = (typeof PALETTE_Z !== 'undefined' && PALETTE_Z[zVal]) ? PALETTE_Z[zVal].name : '';
                            const svgSym = typeof getSymbolInnerSVG === 'function'
                                ? `<svg width="15" height="15" viewBox="0 0 24 24">${getSymbolInnerSVG(zVal, hex, '#020617', 1.15)}</svg>`
                                : String(zVal);
                            return `<button type="button" onclick="window.BlinkGraphTool.setNodeCardPart('${key}', 2, ${zVal})"
                                title="${esc(name)}"
                                class="gt-sym-btn ${act ? 'is-active' : ''}">${svgSym}</button>`;
                        }).join('')}
                    </div>
                </div>
            </div>
            ${cardCount >= 2 ? `
                <button type="button" onclick="window.BlinkGraphTool.connectMatchingCards('${key}')"
                    class="g3-action-btn w-full !py-1.5 text-[11px] mt-1.5">
                    Match-Kanten verbinden (${cardCount} Karten)
                </button>
            ` : ''}
        ` : `
            <div class="gt-card-empty">
                Knoten im Graphen anklicken, um ihm eine Blink-Karte zuzuweisen.
            </div>
        `;

        inst.inspectorEl.innerHTML = `
            <div class="space-y-3.5">
                <!-- Schwierigkeit (Elo-Slider mit voller Breite) -->
                <div class="g3-setting-block ws-ins-block">
                    <div class="g3-setting-label !m-0">Aufgaben-Stufe</div>
                    ${renderEloSlider(key, inst.challengeRank)}
                </div>

                <!-- Knoten als Blink-Karte -->
                <div class="g3-setting-block ws-ins-block">
                    <div class="g3-setting-label !m-0">Knoten als Blink-Karte</div>
                    ${cardAssignHtml}
                </div>

                <!-- Kompakte Analyse (nur Kursbegriffe) -->
                <div class="g3-setting-block ws-ins-block">
                    <div class="flex items-center justify-between">
                        <span class="g3-setting-label !m-0">Eigenschaften</span>
                        <span class="g3-stat-pill">${info.n} K · ${info.m} E</span>
                    </div>
                    <div class="gt-stat-grid">
                        <div class="gt-stat-cell">
                            <span class="gt-stat-k">Grad min / max</span>
                            <span class="gt-stat-v mono">${info.n ? `${info.minDeg} / ${info.maxDeg}` : '—'}</span>
                        </div>
                        <div class="gt-stat-cell">
                            <span class="gt-stat-k">Komponenten</span>
                            <span class="gt-stat-v mono">${info.n ? info.components : '—'}${info.isConnected && info.n > 1 ? ' ✓' : ''}</span>
                        </div>
                        <div class="gt-stat-cell">
                            <span class="gt-stat-k">
                                <span>Bipartit</span>
                                <span class="gt-info-wrap" tabindex="0" aria-label="Info zu Bipartit">
                                    <span class="gt-info-btn">i</span>
                                    <span class="gt-info-pop is-left" role="tooltip">
                                        Die Knoten lassen sich in 2 Gruppen aufteilen, sodass Kanten nur zwischen den Gruppen verlaufen (kein ungerader Zyklus).
                                    </span>
                                </span>
                            </span>
                            <span class="gt-stat-v ${info.isBipartite ? 'is-ok' : ''}">${info.n ? (info.isBipartite ? 'Ja' : 'Nein') : '—'}</span>
                        </div>
                        <div class="gt-stat-cell">
                            <span class="gt-stat-k">
                                <span>Zyklus</span>
                                <span class="gt-info-wrap" tabindex="0" aria-label="Info zu Zyklus">
                                    <span class="gt-info-btn">i</span>
                                    <span class="gt-info-pop is-right" role="tooltip">
                                        Ein geschlossener Weg über mindestens 3 Kanten, der am Startknoten endet.
                                    </span>
                                </span>
                            </span>
                            <span class="gt-stat-v">${info.n ? (info.hasCycle ? 'Ja' : 'Nein') : '—'}</span>
                        </div>
                    </div>
                    ${inst.tool === 'path' ? `<div class="gt-path-banner mono">${pathStatus}</div>` : ''}
                </div>

                <!-- Match-Graph-Beispiele & Layout -->
                <div class="g3-setting-block ws-ins-block">
                    <div class="g3-setting-label !m-0">Beispiele &amp; Anordnung</div>
                    <div class="grid grid-cols-2 gap-1.5">
                        <button type="button" onclick="window.BlinkGraphTool.loadPreset('${key}', 'blink')"
                            class="g3-action-btn !py-1.5 !px-2 text-[11px] col-span-2">
                            Blink Match-Graph (6 Karten)
                        </button>
                        <button type="button" onclick="window.BlinkGraphTool.circleLayout('${key}')"
                            class="g3-action-btn !py-1.5 !px-2 text-[11px]">Kreis-Layout</button>
                        <button type="button" onclick="window.BlinkGraphTool.forceLayout('${key}')"
                            class="g3-action-btn !py-1.5 !px-2 text-[11px]">Auto-Ordnen</button>
                    </div>

                    <div class="apple-inset-group mt-1.5">
                        <button type="button" onclick="window.BlinkGraphTool.toggleOpt('${key}', 'showDegrees')"
                            class="w-full flex items-center justify-between gap-2 !py-2 !px-3 text-left">
                            <span class="text-[11.5px] font-semibold kl-heading">Knotengrade zeigen</span>
                            <span class="ca-switch ${inst.showDegrees ? 'is-on' : ''}"><span></span></span>
                        </button>
                        <button type="button" onclick="window.BlinkGraphTool.toggleOpt('${key}', 'showMatrix')"
                            class="w-full flex items-center justify-between gap-2 !py-2 !px-3 text-left">
                            <span class="text-[11.5px] font-semibold kl-heading">Adjazenzmatrix</span>
                            <span class="ca-switch ${inst.showMatrix ? 'is-on' : ''}"><span></span></span>
                        </button>
                    </div>
                    ${matrixHtml}
                </div>
            </div>
        `;
    }

    function renderChallengeBanner(key, inst, info) {
        const { rank, task } = getActiveChallenge(inst);
        const allOk = Boolean(task && typeof task.test === 'function' && task.test(inst, info));

        if (allOk && !inst.currentTaskSolved && inst.nodes.length > 0) {
            inst.currentTaskSolved = true;
            incrementSolvedCount(rank);
            if (typeof playSound === 'function') playSound('win');
        }
        const counts = loadSolvedCounts();
        const solvedInRank = Number(counts[rank]) || 0;
        const tierMeta = GRAPH_TIERS.find(t => t.id === rank) || GRAPH_TIERS[0];

        return `
            <div class="gt-challenge-top">
                <div class="gt-task-card ${allOk ? 'is-solved' : ''}">
                    <div class="gt-task-head">
                        <div class="gt-task-title-wrap">
                            <span class="gt-task-badge mono" style="border-color: color-mix(in srgb, ${tierMeta.dot} 45%, transparent); color: ${tierMeta.dot};">
                                ${tierMeta.label}
                            </span>
                            <span class="gt-task-title">${esc(task.title)}</span>
                            ${allOk ? '<span class="gt-solved-pill mono">Geschafft! ✓</span>' : (solvedInRank > 0 ? `<span class="text-[10.5px] mono kl-muted">${solvedInRank} gelöst</span>` : '')}
                        </div>
                        <div class="gt-task-actions">
                            <button type="button" onclick="window.BlinkGraphTool.resetTask('${key}')"
                                class="g3-action-btn !py-1 !px-2.5 text-[11px]">Leeren</button>
                            <button type="button" onclick="window.BlinkGraphTool.nextTask('${key}')"
                                class="${allOk ? 'modal-pill-cta' : 'g3-action-btn'} !py-1 !px-3 text-[11px] rounded-full font-bold">
                                Neue Aufgabe →
                            </button>
                        </div>
                    </div>
                    <p class="gt-task-prompt">${esc(task.prompt)}</p>
                </div>
            </div>
        `;
    }

    function ensureShell(key, inst) {
        if (!inst.hostEl) return;
        if (inst.hostEl.querySelector(`#gt-svg-${key}`)) return;

        const tools = [
            { id: 'move',  label: 'Knoten',  tip: 'Klick ins Leere = Knoten · Ziehen = Bewegen · Doppelklick = Umbenennen',
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg>' },
            { id: 'edge',  label: 'Kante',   tip: 'Von Knoten A zu Knoten B ziehen oder nacheinander anklicken',
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="19" r="3"/><circle cx="19" cy="5" r="3"/><line x1="7.2" y1="16.8" x2="16.8" y2="7.2"/></svg>' },
            { id: 'path',  label: 'Weg',     tip: 'Kürzesten Weg zwischen 2 Knoten anzeigen',
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 14 15 20 7"/><polyline points="15 7 20 7 20 12"/></svg>' },
            { id: 'erase', label: 'Löschen', tip: 'Knoten oder Kante anklicken zum Entfernen',
              icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 20H7L3 16a2 2 0 0 1 0-2.8l9.2-9.2a2 2 0 0 1 2.8 0l5.6 5.6a2 2 0 0 1 0 2.8L13 20"/></svg>' }
        ];

        inst.hostEl.innerHTML = `
            <div class="gt-stage">
                <div id="gt-challenge-${key}"></div>
                <div class="gt-canvas-wrap">
                    <div class="gt-toolbar" id="gt-toolbar-${key}">
                        <div class="gt-tool-group">
                            ${tools.map(t => `
                                <button type="button" data-gt-tool="${t.id}" onclick="window.BlinkGraphTool.setTool('${key}', '${t.id}')"
                                    title="${t.tip}"
                                    class="gt-tool-btn">
                                    ${t.icon}
                                    <span>${t.label}</span>
                                </button>
                            `).join('')}
                        </div>
                        <div class="gt-tool-group">
                            <button type="button" id="gt-undo-${key}" onclick="window.BlinkGraphTool.undo('${key}')"
                                title="Rückgängig" class="gt-tool-btn !px-2.5 disabled:opacity-35">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
                            </button>
                        </div>
                    </div>

                    <svg id="gt-svg-${key}" class="gt-svg" viewBox="0 0 840 540" preserveAspectRatio="xMidYMid meet"></svg>
                </div>

                <div id="gt-hint-${key}" class="gt-hint-bar mono"></div>
            </div>
        `;

        inst.svgEl = document.getElementById(`gt-svg-${key}`);
        if (inst.svgEl) bindSvgEvents(key, inst.svgEl);
    }

    function render(key) {
        const inst = getInst(key);
        if (!inst.hostEl) return;
        ensureShell(key, inst);
        const info = analyzeGraph(inst);

        const chEl = document.getElementById(`gt-challenge-${key}`);
        if (chEl) chEl.innerHTML = renderChallengeBanner(key, inst, info);

        const tbEl = document.getElementById(`gt-toolbar-${key}`);
        if (tbEl) {
            tbEl.querySelectorAll('[data-gt-tool]').forEach(btn => {
                btn.classList.toggle('is-active', btn.getAttribute('data-gt-tool') === inst.tool);
            });
        }
        const undoBtn = document.getElementById(`gt-undo-${key}`);
        if (undoBtn) undoBtn.disabled = inst.history.length === 0;

        if (inst.svgEl) {
            inst.svgEl.setAttribute('class', `gt-svg tool-${inst.tool}`);
            inst.svgEl.innerHTML = renderSvgContent(inst, info);
        }

        const hintEl = document.getElementById(`gt-hint-${key}`);
        if (hintEl) {
            hintEl.textContent =
                inst.tool === 'move' ? 'Klick ins Leere: Knoten setzen · Ziehen: Verschieben · Doppelklick: Umbenennen' :
                inst.tool === 'edge' ? 'Von Knoten A zu Knoten B ziehen oder nacheinander anklicken' :
                inst.tool === 'path' ? 'Start- und Zielknoten anklicken, um den kürzesten Weg zu markieren' :
                'Knoten oder Kante anklicken zum Entfernen';
        }

        renderInspector(key, info);
    }

    function mount(key, hostEl, inspectorEl) {
        const inst = getInst(key);
        inst.hostEl = hostEl;
        inst.inspectorEl = inspectorEl;
        if (!inst.initialized) {
            inst.initialized = true;
            loadPreset(key, 'empty', true);
            return;
        }
        render(key);
    }

    function setTool(key, tool) {
        const inst = getInst(key);
        inst.tool = tool;
        inst.edgeDraftFrom = null;
        inst.pointerSvg = null;
        if (tool !== 'path') {
            inst.pathStartId = null;
            inst.pathEndId = null;
            inst.pathResult = null;
        }
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    function toggleOpt(key, optKey) {
        const inst = getInst(key);
        if (!(optKey in inst)) return;
        inst[optKey] = !inst[optKey];
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    function setRank(key, rankId) {
        const inst = getInst(key);
        if (!GRAPH_TIERS.some(t => t.id === rankId)) return;
        inst.challengeRank = rankId;
        inst.history = [];
        inst.selectedNodeId = null;
        generateNextTask(inst);
        loadPreset(key, 'empty', true);
        if (typeof playSound === 'function') playSound('tick');
        if (window.BlinkWorkspaceRails && typeof window.BlinkWorkspaceRails.syncAllRails === 'function') {
            window.BlinkWorkspaceRails.syncAllRails();
        }
    }

    function nextTask(key) {
        const inst = getInst(key);
        inst.history = [];
        inst.selectedNodeId = null;
        generateNextTask(inst);
        loadPreset(key, 'empty', true);
        if (typeof playSound === 'function') playSound('tick');
    }

    function resetTask(key) {
        const inst = getInst(key);
        inst.selectedNodeId = null;
        loadPreset(key, 'empty', false);
        if (typeof playSound === 'function') playSound('tick');
    }

    function setNodeCardPart(key, axisIdx, val) {
        const inst = getInst(key);
        const nd = inst.nodes.find(n => n.id === inst.selectedNodeId);
        if (!nd) return;
        pushHistory(inst);
        const cur = Array.isArray(nd.card) ? [...nd.card] : [1, 1, 0];
        cur[axisIdx] = val;
        nd.card = cur;
        nd.label = `(${cur[0]},${cur[1]},${cur[2]})`;
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    function assignRandomCard(key) {
        const inst = getInst(key);
        const nd = inst.nodes.find(n => n.id === inst.selectedNodeId);
        if (!nd) return;
        pushHistory(inst);
        const isAdv = key === 'adv';
        let card;
        if (!isAdv && typeof CARDS_60 !== 'undefined' && Array.isArray(CARDS_60) && CARDS_60.length > 0) {
            card = [...CARDS_60[Math.floor(Math.random() * CARDS_60.length)]];
        } else {
            const maxYZ = isAdv ? 5 : 6;
            card = [Math.floor(Math.random() * 5), Math.floor(Math.random() * maxYZ), Math.floor(Math.random() * maxYZ)];
        }
        nd.card = card;
        nd.label = `(${card[0]},${card[1]},${card[2]})`;
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    function clearNodeCard(key) {
        const inst = getInst(key);
        const nd = inst.nodes.find(n => n.id === inst.selectedNodeId);
        if (!nd) return;
        pushHistory(inst);
        nd.card = null;
        const usedLabels = new Set(inst.nodes.filter(n => n !== nd).map(n => n.label));
        let lblNum = Math.max(1, inst.nodes.indexOf(nd) + 1);
        while (usedLabels.has(`v${lblNum}`)) lblNum++;
        nd.label = `v${lblNum}`;
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    function connectMatchingCards(key) {
        const inst = getInst(key);
        const cardNodes = inst.nodes.filter(nd => Array.isArray(nd.card) && nd.card.length === 3);
        if (cardNodes.length < 2) return;
        pushHistory(inst);
        let added = 0;
        for (let i = 0; i < cardNodes.length; i++) {
            for (let j = i + 1; j < cardNodes.length; j++) {
                const a = cardNodes[i].card, b = cardNodes[j].card;
                const shared = (a[0] === b[0] ? 1 : 0) + (a[1] === b[1] ? 1 : 0) + (a[2] === b[2] ? 1 : 0);
                if (shared >= 1) {
                    const f = cardNodes[i].id, t = cardNodes[j].id;
                    const exists = inst.edges.some(e => (e.from === f && e.to === t) || (e.from === t && e.to === f));
                    if (!exists) {
                        inst.edges.push({ id: `e${inst.nextEdgeNum++}`, from: f, to: t });
                        added++;
                    }
                }
            }
        }
        if (typeof playSound === 'function') playSound('tick');
        render(key);
    }

    window.BlinkGraphTool = {
        mount,
        render,
        renderSliderHTML: (key) => renderEloSlider(key, getInst(key).challengeRank),
        setTool,
        toggleOpt,
        setRank,
        nextTask,
        resetTask,
        setNodeCardPart,
        assignRandomCard,
        clearNodeCard,
        connectMatchingCards,
        loadPreset,
        circleLayout: applyCircleLayout,
        forceLayout: applyForceLayout,
        undo
    };
})();
