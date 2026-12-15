// Traveling salesperson with least-cost branch and bound (matrix reduction, B = B(parent) + cost + reduction).
ALGOS.tsp = (() => {
  const PSEUDO = [
    'tspBB(C)',
    '  reduce each row of C by its minimum',
    '  reduce each column by its minimum',
    '  root.B = row mins + column mins; live = [root]; best = ∞',
    '  while live is not empty:',
    '    node = live node with the lowest B',
    '    if node.B > best: prune every live node; stop',
    '    if node.path has every city: best = node.B (a tie is another best tour); continue',
    '    for each unvisited city j (k = next number):',
    '      M = copy of node.R',
    '      set row i, column j and M[j][V0] to ∞',
    '      reduce each row of M by its minimum',
    '      reduce each column of M by its minimum',
    '      cost = node.R[i][j]; child.B = node.B + cost + R',
    '      add child to the tree and the live list',
    '  return best and its tour',
  ];

  const INF = Infinity;
  const show = v => v === INF ? '∞' : String(v);
  const copy = M => M.map(r => [...r]);
  const V = i => `V${i}`;

  // Subtracts each row's minimum. Returns the new matrix, the mins, and their total.
  function reduceRows(M) {
    const out = copy(M), mins = out.map(r => Math.min(...r));
    out.forEach((r, i) => { if (mins[i] !== INF && mins[i] > 0) r.forEach((v, j) => { r[j] = v - mins[i]; }); });
    return { M: out, mins, sum: mins.reduce((s, m) => s + (m === INF ? 0 : m), 0) };
  }
  function reduceCols(M) {
    const out = copy(M), n = M.length;
    const mins = Array.from({ length: n }, (_, j) => Math.min(...out.map(r => r[j])));
    mins.forEach((m, j) => { if (m !== INF && m > 0) out.forEach(r => { r[j] -= m; }); });
    return { M: out, mins, sum: mins.reduce((s, m) => s + (m === INF ? 0 : m), 0) };
  }
  const sumText = mins => {
    const used = mins.filter(m => m !== INF && m > 0);
    return used.length ? used.join(' + ') + (used.length > 1 ? ` = ${used.reduce((a, b) => a + b, 0)}` : '') : '0';
  };

  // an all-∞ row or column gets a slash instead of a min
  const minsText = (mins, sum) => `${mins.map(m => m === INF ? '/' : m).join(' + ')} = ${sum}`;

  function buildSteps(C) {
    const n = C.length, nodes = [], steps = [], work = [];
    let best = INF, bestTour = null, tours = [], cur = null, focus = null, vars = {};
    // view.mx says whose matrix is on screen: 'C' or a node's k
    let view = { mx: 'C', M: copy(C), title: 'Cost matrix C', rowMins: null, colMins: null, rows: [], cols: [], fresh: [] };

    const live = () => nodes.filter(x => x.status === 'alive').sort((a, b) => a.B - b.B || a.k - b.k);
    // a node is named by the city it ends at, with its k beside it: (V2, k=4)
    // V3<sub>2</sub> = the 2nd node that ends at city V3; the subscript tells same-city nodes apart
    const VN = x => x.k === 0 ? 'V0' : `V${x.city}<sub class="occ">${x.occ}</sub>`; // the root is the only V0
    const name = x => `${VN(x)} (k=${x.k})`;

    const asked = new Set();
    const ask = (key, q, a) => { if (asked.has(key)) return null; asked.add(key); return [q, a]; };
    const snap = (line, text, output, major = false, q = null) => steps.push({
      line, text, output, major, cur, focus, best, bestTour, ask: q,
      vars: { ...vars },
      stack: live().map(x => `${name(x)}: B = ${x.B}`),
      nodes: nodes.map(x => ({ ...x, R: undefined })),
      view: { ...view, M: copy(view.M) },
    });

    // the plan first: what finding a bound takes
    view = { ...view, title: 'Find the bound of the root node', stage: 'intro' };
    snap(1, 'Goal: find the bound of the root node, B(V0, k=0). Here is the plan for any bound.', 'goal', false,
      ['What does the bound formula mean?',
        '<span class="ask-fx"><b class="c-purple">B<sub>i</sub></b> = B<sub>j</sub> + <b class="c-pink">cost<sub>j→i</sub></b> + <b class="c-orange">r<sub>i</sub></b></span>'
        + '<span class="ask-defs"><b class="c-purple">B<sub>i</sub></b><span>this node\'s bound</span>'
        + '<b>B<sub>j</sub></b><span>the parent\'s bound</span>'
        + '<b class="c-pink">cost<sub>j→i</sub></b><span>parent\'s [V<sub>j</sub>][V<sub>i</sub>]</span>'
        + '<b class="c-orange">r<sub>i</sub></b><span><b class="c-blue">row</b> + <b class="c-green">column mins</b></span></span>']);
    view = { mx: 'C', M: copy(C), title: 'Cost matrix C', rowMins: null, colMins: null, rows: [], cols: [], fresh: [] };
    view.fresh = Array.from({ length: n }, (_, i) => [i, i]);
    snap(1, `Find the cheapest tour that starts and ends at V0 in this ${n}-city cost matrix. The diagonal is ∞.`, `${n} cities`);

    // Reduce one row (or column) at a time, like on the whiteboard: circle the min, cross out the old values.
    const stepwise = (M0, axis, line, who, keepRowMins, q, mx) => {
      const isRow = axis === 'row', res = isRow ? reduceRows(M0) : reduceCols(M0), mins = res.mins;
      const word = isRow ? 'Row' : 'Column', key = isRow ? 'rows' : 'cols';
      const M = copy(M0), shown = Array(n).fill(null);
      const cellsOf = k => Array.from({ length: n }, (_, t) => isRow ? [k, t] : [t, k]);
      const show_ = (title, extra = {}) => {
        view = { mx, M: copy(M), title: `${word} reduction${who}${title}`, axis, rows: [], cols: [], fresh: [],
          rowMins: isRow ? [...shown] : keepRowMins, colMins: isRow ? null : [...shown], ...extra };
      };
      // every row (or column) gets its own step, in order, even when its min is 0 or it is all ∞
      let total = 0;
      vars[key] = 0;
      mins.forEach((m, k) => {
        const strike = {}, circle = [], sub = m !== INF && m > 0;
        cellsOf(k).forEach(([r, c]) => {
          if (M[r][c] === INF) return;
          if (M[r][c] === m && !circle.length) circle.push(r + ',' + c);
          if (sub) { strike[r + ',' + c] = M[r][c]; M[r][c] -= m; }
        });
        shown[k] = m;
        if (sub) { total += m; vars[key] = total; }
        show_(`: ${V(k)}`, sub ? { hl: [k], strike, circle } : { hl: [k], circle });
        const lw = word.toLowerCase();
        snap(line, m === INF ? `${word} ${V(k)}: every cell is ∞, so there is no min. Write / and move on.`
          : m === 0 ? `${word} ${V(k)}: min = 0 (circled). Subtracting 0 changes nothing in this ${lw}.`
          : `${word} ${V(k)}: min = ${m} (circled). Subtract ${m} from every cell in the ${lw}.`,
          m === INF ? `${V(k)}: /` : `${V(k)} − ${m}`, false, q);
        q = null;
      });
      show_('', { stage: isRow ? 'rowsum' : 'colsum' });
      snap(line, `${word} mins: ${minsText(mins, res.sum)}.`, `${key}: ${res.sum}`, false);
      if (!isRow) {
        // the minimum on its own step: both sets of mins, no highlights
        const r = keepRowMins.reduce((t, m) => t + (m === INF ? 0 : m), 0);
        show_('', { stage: 'min', title: `Reduction${who}` });
        snap(line, `Reduction r of ${who ? who.slice(5) : 'V0 (k=0)'} = row mins + column mins = ${r} + ${res.sum} = ${r + res.sum}.`, `r = ${r + res.sum}`, false);
      }
      return res;
    };
    // copy C into the root's matrix before reducing it
    view = { mx: 0, M: copy(C), title: 'Copy C into R(V0, k=0)', rowMins: null, colMins: null, rows: [], cols: [], fresh: [], copyFrom: { k: 'C', M: C }, stage: 'copyC' };
    snap(1, 'Copy every value of C into the root matrix R(V0, k=0). C itself stays as it is.', 'copy C', false,
      ask('copyC', 'Why not reduce C directly?', 'C stays as the reference. The root gets its own copy, and every child later copies its parent the same way.'));
    view = { mx: 0, M: copy(C), title: 'Now in Matrix V0, R(V0, k=0)', rowMins: null, colMins: null, rows: [], cols: [], fresh: [], stage: 'copyC', entered: 'C' };
    snap(1, "You're now in Matrix V0, R(V0, k=0): the copy of C. Next, reduce its rows.", 'in V0', false);
    vars = {};
    const r1 = stepwise(C, 'row', 2, '', null,
      ask('rows', 'Why reduce the matrix?', 'Every tour leaves each city once. A row minimum is the cheapest way to leave that city, so the row total is a cost every tour has to pay.'), 0);
    const c1 = stepwise(r1.M, 'col', 3, '', r1.mins,
      ask('cols', 'Why reduce columns after rows?', 'Every tour also enters each city once. Column minimums add the cheapest way in that the rows did not already cover.'), 0);
    const root = { k: 0, city: 0, occ: 1, parent: null, path: [0], B: r1.sum + c1.sum, R: c1.M, status: 'alive', depth: 0, cost: 0, r: r1.sum + c1.sum };
    work[0] = { M: c1.M, rowMins: r1.mins, colMins: c1.mins, fresh: [], cost: 0, Bp: 0, rows: r1.sum, cols: c1.sum, stages: [
      { c: 'ink', title: 'Base C', v: { M: copy(C) }, note: 'Given. Diagonal = ∞.' },
      { c: 'blue', title: 'Reduce rows', v: { M: copy(C), rowMins: r1.mins }, note: `Row mins: ${minsText(r1.mins, r1.sum)}` },
      { c: 'green', title: 'Reduce columns', v: { M: r1.M, colMins: c1.mins }, note: `Column mins: ${minsText(c1.mins, c1.sum)}` },
      { c: 'purple', title: 'Matrix V0 k=0', v: { M: c1.M }, note: `B = 0 + 0 + (${r1.sum} + ${c1.sum}) = ${root.B}` },
    ] };
    view = { mx: 0, M: c1.M, title: 'Bound of the root, V0 (k=0)', rowMins: null, colMins: null, rows: [], cols: [], fresh: [], stage: 'bound' };
    vars = { 'B(V0)': root.B };
    snap(4, `Bound of the root: B(V0, k=0) = 0 + 0 + (${r1.sum} + ${c1.sum}) = ${root.B}. The root has no parent, so cost = 0 and B(parent) = 0.`, `B = ${root.B}`, true,
      ask('b', 'What does the bound mean?', 'The bound is the lowest cost any tour through this path could possibly have. Real tours cost the bound or more, never less.'));
    nodes.push(root);
    cur = 0;
    view = { ...view, title: 'Update the tree: V0 (k=0)', stage: 'tree' };
    snap(4, `Put V0 (k=0) in the tree with bound ${root.B}. It is the only live node.`, 'tree += V0');

    let k = 1;
    while (live().length) {
      view = { ...view, stage: null, title: 'Choose the lowest bound' };
      snap(5, `${live().length} live node${live().length > 1 ? 's' : ''} left. Choose the one with the lowest bound.`, `${live().length} live`);
      const node = live()[0];
      // why-list text: one short line for why it was picked, one for what happened (shown as two lines)
      const others = live().filter(x => x !== node).map(x => `${VN(x)} (k=${x.k}) = ${x.B}`).join(', ');
      const tie = live().filter(x => x.B === node.B).length > 1 ? ', tie → smaller k' : '';
      const picked = `<span class="w-why"><b>Picked:</b> lowest B = ${node.B}${others ? ` (others: ${others})` : ' (only live node)'}${tie}</span>`;
      cur = node.k; focus = null;
      view = { mx: node.k, M: node.R, title: `R${VN(node)} (k=${node.k})`, rowMins: null, colMins: null, rows: [], cols: [], fresh: [] };
      vars = { node: name(node), B: node.B, best: show(best) };
      snap(6, `${name(node)} has the lowest bound, B = ${node.B}. Path so far: ${node.path.map(V).join(' → ')}.`, name(node), false,
        ask('pick', 'Which node do I explore next?', 'Least cost: the live node with the lowest bound. Ties go to the smaller k.'));
      // prune only when B > best: a node that ties the best tour can still lead to another optimal tour
      if (node.B > best) {
        const rest = live();
        rest.forEach(x => { x.status = 'pruned'; x.why = `<span class="w-why"><b>Cut:</b> B = ${x.B} > best ${best}</span><span class="w-so">→ ${x === node ? 'lowest one left, so the search stops' : 'can never beat the best tour'}</span>`; });
        snap(7, `B = ${node.B} > best = ${best}. Every live node is at least this big, so none can match the best tour. Prune them all and stop.`,
          `✗ ${rest.map(name).join(', ')}`, true,
          ask('stop', 'When do I stop?', 'When the lowest bound left is greater than the best tour. Every other live node is even bigger, so none of them can win. A bound equal to the best is kept: it can still give another optimal tour.'));
        break;
      }
      if (node.B === best) snap(7, `B = ${node.B} = best = ${best}: a tie. Don't prune it; it can still lead to another optimal tour.`, `${node.B} = ${best}`);
      else snap(7, `B = ${node.B} < best = ${show(best)}, so this node could still lead to a cheaper tour.`, `${node.B} < ${show(best)}`);
      if (node.path.length === n) {
        node.status = 'solution';
        const tour = [...node.path, 0], again = node.B === best;
        node.why = `${picked}<span class="w-so">→ all ${n} cities visited, so B = ${node.B} is a real tour: ${again ? 'another best tour' : `best = ${node.B}`}</span>`;
        if (!again) { best = node.B; bestTour = tour; tours = []; }
        tours.push(tour);
        vars.best = best;
        snap(8, again ? `${name(node)} has visited every city. Tour ${tour.map(V).join(' → ')} also costs ${best}: another optimal tour.`
          : `${name(node)} has visited every city. Tour ${tour.map(V).join(' → ')} costs ${best}, so best = ${best}.`, again ? `tie: ${best}` : `best = ${best}`, true,
          ask('leaf', 'Is B the real tour cost here?', 'Yes. Once every city is in the path, the reductions have forced each edge, so B equals the actual cost of the tour.'));
        continue;
      }
      snap(8, `The path has ${node.path.length} of ${n} cities, so branch.`, `${node.path.length}/${n} cities`);
      node.status = 'explored';
      node.why = `${picked}<span class="w-so">→ ${node.path.length} of ${n} cities, so make its children</span>`;
      const i = node.city;
      for (let j = 0; j < n; j++) {
        if (node.path.includes(j)) continue;
        const child = { k: k++, city: j, occ: nodes.filter(t => t.city === j).length + 1, parent: node.k, path: [...node.path, j], B: null, R: null, status: 'new', depth: node.depth + 1 };
        nodes.push(child);
        focus = child.k;
        vars = { node: name(node), child: name(child), 'B(parent)': node.B };
        view = { mx: node.k, M: node.R, title: `R${VN(node)} (k=${node.k})`, rowMins: null, colMins: null, rows: [], cols: [], fresh: [] };
        snap(9, `Try going ${V(i)} → ${V(j)}. This child is ${name(child)}.`, name(child), false,
          ask('k', 'What is k?', 'k is the order nodes are created: root k=0, then 1, 2, 3 and so on. A node is written with its city and k, like B(V2, k=2).'));
        // cost is read from the parent at the Bound step; the copy never changes the parent
        const cost = node.R[i][j];
        view = { mx: child.k, M: copy(node.R), title: `Copy R${VN(node)} (k=${node.k}) into ${name(child)}`, rowMins: null, colMins: null, rows: [], cols: [], fresh: [], copyFrom: { k: node.k, M: node.R }, stage: 'copy' };
        snap(10, `Copy every value of R${VN(node)} (k=${node.k}) into a new matrix for ${name(child)}.`, 'copy', false,
          ask('copy', 'Why start from the parent?', "The child continues the parent's path, so it starts from the parent's reduced matrix, never from C."));
        view = { mx: child.k, M: copy(node.R), title: `Now in Matrix ${VN(child)} (k=${child.k})`, rowMins: null, colMins: null, rows: [], cols: [], fresh: [], stage: 'copy', entered: node.k };
        snap(10, `You're now in Matrix ${VN(child)} (k=${child.k}), the child of ${VN(node)} (k=${node.k}). It only matches the parent because you just copied it. Next, set ∞.`, `in ${VN(child)} (k=${child.k})`, false);
        const M = copy(node.R), fresh = [];
        for (let c = 0; c < n; c++) { if (M[i][c] !== INF) fresh.push([i, c]); M[i][c] = INF; }
        for (let r = 0; r < n; r++) { if (M[r][j] !== INF) fresh.push([r, j]); M[r][j] = INF; }
        if (M[j][0] !== INF) fresh.push([j, 0]);
        M[j][0] = INF;
        view = { mx: child.k, M, title: `Matrix for ${name(child)}`, rowMins: null, colMins: null, rows: [i], cols: [j], fresh };
        snap(11, `Leave ${V(i)} and enter ${V(j)}: set row ${V(i)}, column ${V(j)} and M[${V(j)}][V0] to ∞ so they can't be used again.`, 'set ∞', false,
          ask('inf', 'Why set those cells to ∞?', `Row ${V(i)}: you already left ${V(i)}. Column ${V(j)}: you already entered ${V(j)}. M[${V(j)}][V0]: going home now would end the tour early.`));
        const who = ` for ${name(child)}`;
        const rr = stepwise(M, 'row', 12, who, null,
          ask('again', 'Why reduce again?', 'Blocking cells can remove a 0 from a row or column. The new minimums are extra cost this path is now forced to pay. Together they make R.'), child.k);
        const cc = stepwise(rr.M, 'col', 13, who, rr.mins, rr.sum + reduceCols(rr.M).sum === 0
          ? ask('r0', 'Why is R 0 here?', 'Every remaining row and column still has a 0, so the new path forces no extra cost.') : null, child.k);
        const R = rr.sum + cc.sum, Bval = cost + node.B + R;
        child.R = cc.M; child.cost = cost; child.r = R;
        work[child.k] = { M: cc.M, rowMins: rr.mins, colMins: cc.mins, fresh, band: [i, j], cost, Bp: node.B, rows: rr.sum, cols: cc.sum, stages: [
          { c: 'pink', title: `Parent: Matrix ${VN(node)} k=${node.k}`, v: { M: node.R, pick: [i, j] }, note: `cost = R[${V(i)}][${V(j)}] = ${show(cost)}<span class="wd-bp">B(parent) = B${VN(node)} (k=${node.k}) = ${node.B}</span>` },
          { c: 'ink', title: 'Set ∞', v: { M, fresh, rows: [i], cols: [j] }, note: `Row ${V(i)}, column ${V(j)}, [${V(j)}][V0] = ∞` },
          { c: 'blue', title: 'Reduce rows', v: { M, rowMins: rr.mins }, note: `Row mins: ${minsText(rr.mins, rr.sum)}` },
          { c: 'green', title: 'Reduce columns', v: { M: rr.M, colMins: cc.mins }, note: `Column mins: ${minsText(cc.mins, cc.sum)}` },
          { c: 'purple', title: `Matrix ${VN(child)} k=${child.k}`, v: { M: cc.M }, note: `B = ${node.B} + ${show(cost)} + (${rr.sum} + ${cc.sum}) = ${Bval}` },
        ] };
        // bring the parent's matrix down to read the cost; it goes into the bound
        vars = { child: name(child), cost: show(cost), 'B(parent)': node.B, R };
        // current matrix on the left, the parent's on the right with the cost cell lit
        view = { mx: child.k, M: cc.M, title: `Cost from the parent, Matrix ${VN(node)} (k=${node.k})`, rowMins: null, colMins: null, rows: [], cols: [], fresh: [], stage: 'cost', peek: node.k, peekPick: [i, j] };
        snap(14, `Bring down the parent's matrix, Matrix ${VN(node)} (k=${node.k}): the cost of ${V(i)} → ${V(j)} sits at row ${V(i)} (parent), column ${V(j)} (current) = ${show(cost)}. It goes into the bound.`, `cost = ${show(cost)}`, false,
          ask('cost', 'Where does the cost come from?', "From the PARENT's reduced matrix at [Vj][Vi] (row = parent, column = current), not from C."));
        vars.B = Bval;
        view = { mx: child.k, M: cc.M, title: `Bound of ${name(child)}`, rowMins: null, colMins: null, rows: [], cols: [], fresh: [], stage: 'bound' };
        snap(14, `B${VN(child)} (k=${child.k}) = B(parent) + cost + r = ${node.B} + ${show(cost)} + ${R} = ${Bval}.`, `B = ${Bval}`, true,
          ask('formula', 'How do I write the bound?',
            '<span class="ask-f">B<sub>i</sub> = B<sub>j</sub> + cost<sub>j→i</sub> + <em class="c-orange">r<sub>i</sub></em></span>'
            + '<span class="ask-l"><b>i</b> = current node, <b>j</b> = parent node</span>'
            + '<span class="ask-l"><b>cost<sub>j→i</sub></b> = parent\'s matrix at [V<sub>j</sub>][V<sub>i</sub>]</span>'
            + '<span class="ask-l"><b class="c-orange">r<sub>i</sub></b> = row mins + column mins of node i</span>'));
        child.B = Bval; child.status = 'alive';
        view = { ...view, title: `Update the tree: ${name(child)}`, stage: 'tree' };
        snap(15, `Put ${name(child)} in the tree with bound ${Bval} and add it to the live list.`, `live += ${name(child)}`);
      }
      focus = null;
    }

    cur = nodes.find(x => x.status === 'solution')?.k ?? null; focus = null;
    view = { mx: 'C', M: copy(C), title: 'Cost matrix C', rowMins: null, colMins: null, rows: [], cols: [], fresh: [], tour: bestTour };
    vars = { best };
    snap(16, tours.length > 1 ? `Done. ${tours.length} tours tie for the cheapest, cost ${best}: ${tours.map(t => t.map(V).join(' → ')).join(' and ')}.`
      : `Done. The cheapest tour is ${bestTour.map(V).join(' → ')} with cost ${best}.`, `${best}: ${bestTour.map(V).join('→')}`, true);
    view = { ...view, title: 'The whole search', stage: 'summary' };
    snap(16, `The whole search: the best tour's path through the state-space tree. Open every matrix or every formula from here.`, 'summary');
    return { steps, nodes: nodes.map(x => ({ ...x, R: undefined })), work, n, C, best, bestTour, tours };
  }

  return { PSEUDO, buildSteps, show, INF };
})();
