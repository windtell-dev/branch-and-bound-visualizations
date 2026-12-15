// 0/1 knapsack with least-cost branch and bound:
// items stay in the given order; Bound = whole items, Cost = Bound + a fraction of the first item that doesn't fit;
// explore the highest Bound; the rules table decides explore / keep alive / prune between two siblings.
ALGOS.knapsack = (() => {
  const PSEUDO = [
    'knapsackBB(items, W)   // items stay in the given order',
    '  A = {} (root); Upper_bound = 0; live = [A]',
    '  while live is not empty:',
    '    node = live node with the highest Bound',
    '    if every item is decided: feasible solution = its Bound; continue',
    '    for choice in (include, exclude) the next item:',
    '      child = node + choice',
    '      if child.weight > W: prune child (infeasible); continue',
    '      Bound = profits in + whole items, in order, until one doesn\'t fit',
    '      Cost = Bound + (W − Σw) · p/w of that item (none left: Cost = Bound)',
    '      Upper_bound = max(Upper_bound, Bound); Upper_cost = max(Upper_cost, Cost)',
    '    rules table on the two children: explore, keep alive or prune',
    '    prune every live node whose Cost can\'t beat Upper_bound',
    '  return Upper_bound and its items',
  ];

  const num = x => Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/\.?0+$/, '');
  const letter = k => k < 26 ? String.fromCharCode(65 + k) : 'A' + String.fromCharCode(65 + k - 26);

  // From item `level` on, in order: add whole items while they fit; the first one that doesn't fit stops the fill
  // and only a fraction of it goes into Cost. Every item considered (or the bag exactly full): Cost = Bound.
  function bounds(items, W, level, weight, profit) {
    let w = weight, p = profit;
    const taken = [];
    for (let i = level; i < items.length; i++) {
      if (w + items[i].w <= W) { w += items[i].w; p += items[i].p; taken.push(i); continue; }
      if (w === W) break;
      const frac = (W - w) * items[i].p / items[i].w;
      return { B: p, C: p + frac, taken, cut: i, fracW: W - w, frac, w };
    }
    return { B: p, C: p, taken, cut: null, w };
  }

  function buildSteps({ items: raw, W }) {
    const items = raw.map((it, i) => ({ ...it, label: i + 1, r: it.p / it.w }));
    const n = items.length;
    const nodes = [], steps = [];
    let best = 0, upCost = 0, bestTake = [], bestId = null, cur = null, focus = null, vars = {}, rule = null;

    const live = () => nodes.filter(x => x.status === 'alive').sort((a, b) => b.B - a.B || b.C - a.C || a.k - b.k);
    const name = x => `Node ${x.name}`;
    const asked = new Set();
    const ask = (key, q, a) => { if (asked.has(key)) return null; asked.add(key); return [q, a]; };
    const snap = (line, text, output, major = false, q = null) => steps.push({
      line, text, output, major, cur, focus, best, upCost, bestId, rule, ask: q,
      vars: { ...vars },
      stack: live().map(x => x.B === null ? `${name(x)}: {}` : `${name(x)}: Bound = ${num(x.B)}, Cost = ${num(x.C)}`),
      nodes: nodes.map(x => ({ ...x })),
    });
    const add = x => { x.k = nodes.length; x.name = letter(x.k); nodes.push(x); return x; };
    const money = x => '$' + num(x);
    // p/w as written in a product: $8/kg when it's whole, else the exact $17/8kg (a rounded rate would make × come out wrong)
    const rate = it => Number.isInteger(it.p / it.w) ? `$${it.p / it.w}/kg` : `$${it.p}/${it.w}kg`;
    // a small tutor step: same pseudocode line, its own Work box. t = { label, big, rows: [[l, v, cls]], total, note, calc, upto, cls }
    const tut = (line, text, output, t) => { snap(line, text, output); steps[steps.length - 1].tut = t; };
    const costText = b => b.cut === null
      ? `no item is cut, so Cost = Bound = ${num(b.B)}`
      : `item ${items[b.cut].label} doesn't fit whole, so Cost = ${num(b.B)} + (${W}kg − ${b.w}kg)·${items[b.cut].p}/${items[b.cut].w}kg = ${num(b.C)}`;
    // can this node still beat the best feasible packing? (a node holding Upper_bound itself goes on)
    const hopeless = x => x.C < best || (x.C === best && x.B < best);

    tut(1, `Givens: a knapsack that holds W = ${W}kg, and ${n} items, each with a weight w and a profit p.`, 'givens', {
      label: 'Givens', big: `W = <b>${W}</b>kg`, rows: items.map(it => [`item ${it.label}: ${it.w}kg`, money(it.p)]),
      note: 'w = how heavy the item is. p = how much it is worth. p/w = worth per kg.',
      calc: `W = ${W}kg · ${items.map(it => `item ${it.label} (${it.w}kg, $${it.p})`).join(' · ')}` });
    tut(1, `Objective: choose items to get the most total profit without going over ${W}kg. Each item is all in or all out (that's the "0/1").`, 'max profit', {
      label: 'Objective', big: '<b>max</b> Σp', rows: [['subject to', `Σw ≤ ${W}kg`], ['each item', 'in (1) or out (0)']],
      note: 'Branch and Bound builds a tree of in/out choices and uses Bound and Cost to skip branches that can\'t win.',
      calc: `maximize Σp with Σw ≤ ${W}kg · every item in or out` });
    snap(1, `Solve the 0/1 knapsack with capacity W = ${W}kg. The items stay in the given order.`, `W = ${W}kg`, false,
      ask('order', 'Do I sort the items first?', 'No: the items stay in the given order. Sorting by p/w is an optional optimization (Version 2), which drops Cost.'));

    add({ id: 0, level: 0, parent: null, choice: null, pick: [], weight: 0, profit: 0, B: null, C: null, status: 'alive' });
    cur = 0;
    vars = { W, Upper_bound: 0 };
    snap(2, 'Node A is the root: the empty set {}, nothing chosen yet. Upper_bound starts at $0.', 'A = {}', true,
      ask('root', 'Why is the root the empty set?', 'The problem might have no solution, so the root stands for "nothing in the bag". Every level below it decides one item.'));

    while (live().length) {
      snap(3, `${live().length} live node${live().length > 1 ? 's' : ''} left, so keep going.`, `${live().length} live`);
      const node = live()[0];
      cur = node.id; focus = null;
      const others = live().slice(1);
      vars = { W, Upper_bound: num(best), node: name(node) };
      snap(4, node.id === 0 ? 'Node A is the only live node: explore it.'
        : `${name(node)} has the highest Bound, ${num(node.B)}${others.length ? ` (others: ${others.map(x => `${x.name} = ${num(x.B)}`).join(', ')})` : ''}. Explore it.`,
        name(node), false,
        ask('pick', 'Which node do I explore next?', 'The live node with the highest Bound. A node kept alive by the rules table (lower Bound, higher Cost) waits its turn.'));

      if (node.level === n) {
        node.status = 'solution';
        node.why = `Every item decided: a feasible solution worth $${num(node.B)}.`;
        snap(5, `${name(node)} has decided every item. Feasible solution found: $${num(node.B)}.`, `feasible $${num(node.B)}`, true,
          ask('feasible', 'Am I done at the first feasible solution?', 'Not yet. A live node whose Cost is higher could still hold a better packing, so it must be explored.'));
        continue;
      }
      node.status = 'explored';
      const item = items[node.level];
      const kids = [];
      for (const take of [true, false]) {
        const child = add({
          id: 2 * node.id + (take ? 1 : 2), level: node.level + 1, parent: node.id, choice: take ? 'in' : 'out', item: item.label,
          pick: [...node.pick, take], weight: node.weight + (take ? item.w : 0), profit: node.profit + (take ? item.p : 0),
          B: null, C: null, status: 'new',
        });
        focus = child.id;
        vars = { W, Upper_bound: num(best), child: name(child), weight: child.weight };
        snap(6, `${name(child)}: item ${item.label} ${take ? 'included' : 'excluded'} (${item.w}kg, $${item.p}).`, `${take ? '+' : '−'}item ${item.label}`);
        snap(7, `${name(child)} = ${name(node)} ${take ? '+' : 'without'} item ${item.label}: weight ${child.weight}kg, profit $${child.profit}.`, `${child.weight}kg, $${child.profit}`);
        if (child.weight > W) {
          child.status = 'heavy';
          child.why = `${child.weight}kg > W = ${W}kg: infeasible, pruned.`;
          snap(8, `${child.weight}kg is more than W = ${W}kg: it overloads the knapsack. Prune ${name(child)} without computing Bound or Cost.`, `✗ ${child.weight}kg > ${W}kg`, true,
            ask('heavy', 'Why no Bound or Cost for this node?', 'It is already over capacity, so it is infeasible. Mark it pruned and move on.'));
          continue;
        }
        snap(8, `${child.weight}kg fits in W = ${W}kg.`, `${child.weight}kg ≤ ${W}kg`);
        const b = bounds(items, W, child.level, child.weight, child.profit);
        child.B = b.B; child.C = b.C; child.fill = b;
        const extra = b.taken.map(i => items[i].label);
        {
          let w = child.weight, p = child.profit;
          const run = [['items in', money(p), '']];
          tut(9, `Start ${name(child)}'s Bound with what it already holds: $${p} in ${w}kg. Now try the next items in order, whole.`, `start $${p}`, {
            label: 'Bound', cls: 'c-blue', big: `Bound<sub>${child.name}</sub> so far: <b class="c-blue">${money(p)}</b>`, rows: [...run], total: ['Σw so far', `${w}kg`],
            note: 'Whole items only, in the given order, until one would overload the bag.', calc: `Bound starts at ${p} · Σw = ${w}kg / ${W}kg`, upto: child.level });
          for (let i = child.level; i < n; i++) {
            const it = items[i];
            if (w === W) {
              tut(9, `The bag is exactly full (${W}kg), so nothing else fits. The fill stops.`, 'full', {
                label: 'Bound', cls: 'c-blue', big: `Bound<sub>${child.name}</sub> = <b class="c-blue">${money(p)}</b>`, rows: [...run], total: ['Σw', `${w}kg = W`],
                note: 'No room left, so no fraction either.', calc: `Σw = ${W}kg = W: full`, upto: i });
              break;
            }
            if (w + it.w <= W) {
              tut(9, `Item ${it.label}: ${w}kg + ${it.w}kg = ${w + it.w}kg ≤ ${W}kg, so it fits whole. Add its $${it.p}: Bound = ${p} + ${it.p} = $${p + it.p}.`, `+item ${it.label}`, {
                label: 'Bound', cls: 'c-blue', big: `Bound<sub>${child.name}</sub> so far: <b class="c-blue">${money(p + it.p)}</b>`,
                rows: [...run, [`item ${it.label} (whole)`, money(it.p), 'c-blue']], total: ['Σw so far', `${w + it.w}kg`],
                note: `${w + it.w}kg is still within ${W}kg.`, calc: `Σw = ${w}kg + ${it.w}kg = ${w + it.w}kg ≤ ${W}kg ✓ · Bound = ${p} + ${it.p} = <b class="ans c-blue">${p + it.p}</b>`, upto: i + 1 });
              w += it.w; p += it.p; run.push([`item ${it.label} (whole)`, money(it.p), 'c-blue']);
            } else {
              tut(9, `Item ${it.label}: ${w}kg + ${it.w}kg = ${w + it.w}kg > ${W}kg, so it doesn't fit whole. The fill stops here: Bound = $${p}.`, `item ${it.label} ✗`, {
                label: 'Bound', cls: 'c-blue', big: `Bound<sub>${child.name}</sub> = <b class="c-blue">${money(p)}</b>`, rows: [...run, [`item ${it.label}`, 'doesn\'t fit', 'c-red']], total: ['Σw', `${w}kg`],
                note: `Item ${it.label} would make it ${w + it.w}kg. Only part of it fits, and parts only count in Cost.`, calc: `Σw = ${w}kg + ${it.w}kg = ${w + it.w}kg > ${W}kg ✗ stop · Bound = <b class="ans c-blue">${p}</b>`, upto: i + 1 });
              break;
            }
          }
        }
        vars.Bound = num(b.B);
        snap(9, `Bound = $${child.profit}${extra.length ? ` + item${extra.length > 1 ? 's' : ''} ${extra.join(', ')} (whole)` : ''} = ${num(b.B)}${b.cut !== null ? `. Item ${items[b.cut].label} would overload the bag, so the fill stops there.` : '.'}`, `Bound = ${num(b.B)}`, false,
          take && b.B === node.B && b.C === node.C
            ? ask('same', `Why does ${name(child)} have the same Bound and Cost as ${name(node)}?`, `${name(node)}'s fill already included item ${item.label}, so including it changes nothing.`)
            : ask('bound', 'What is the Bound?', 'The profit of a packing you could really carry: the items chosen so far, plus whole items in order until the next one would overload the bag. No fractions.'));
        if (b.cut !== null) {
          const it = items[b.cut], room = W - b.w;
          tut(10, `Cost starts from the Bound ($${num(b.B)}). First, how much room is left? W − Σw = ${W}kg − ${b.w}kg = ${room}kg.`, `room ${room}kg`, {
            label: 'Cost', cls: 'c-purple', big: `Room left: <b>${room}kg</b>`, rows: [['W', `${W}kg`], ['Σw', `− ${b.w}kg`]], total: ['= room', `${room}kg`],
            note: `Only ${room}kg of item ${it.label} can still go in.`, calc: `room = W − Σw = ${W}kg − ${b.w}kg = <b class="ans">${room}kg</b>` });
          tut(10, `Item ${it.label} is worth p/w = $${it.p}/${it.w}kg = $${num(it.r)} per kg.`, `p/w = ${num(it.r)}`, {
            label: 'Cost', cls: 'c-purple', big: `Item ${it.label}: <b>${money(it.r)}</b>/kg`, rows: [['p', money(it.p)], ['w', `÷ ${it.w}kg`]], total: ['= p/w', `${money(it.r)}/kg`],
            note: 'Profit per kg tells what each kg of this item is worth.', calc: `p/w = ${it.p} / ${it.w}kg = <b class="ans">${num(it.r)}</b>/kg` });
          tut(10, `The part that fits: ${room}kg × ${rate(it)} = $${num(b.frac)}.`, `fraction $${num(b.frac)}`, {
            label: 'Cost', cls: 'c-purple', big: `Fraction: <b class="c-purple">${money(b.frac)}</b>`, rows: [['room', `${room}kg`], ['p/w', `× ${rate(it)}`]], total: ['= fraction', money(b.frac), 'c-purple'],
            note: `It's as if you could cut item ${it.label} and take ${room}kg of its ${it.w}kg.`, calc: `fraction = ${room}kg × ${rate(it)} = <b class="ans c-purple">${num(b.frac)}</b>` });
        }
        vars.Cost = num(b.C);
        snap(10, `${costText(b)[0].toUpperCase()}${costText(b).slice(1)}.`, `Cost = ${num(b.C)}`, false,
          b.cut !== null ? ask('cost', 'What is the Cost?', 'Bound plus the fraction of the first item that doesn\'t fit: (W − Σw) · p/w. It is the most this branch could ever earn.') : null);
        const oldB = best, oldC = upCost;
        tut(11, `Is ${name(child)}'s Bound ($${num(b.B)}) bigger than the tree's Upper_bound ($${num(best)})? ${b.B > best ? 'Yes: it becomes the new Upper_bound.' : 'No: Upper_bound stays.'}`, b.B > best ? 'new UB' : 'UB stays', {
          label: 'Upper_bound', cls: 'c-green', big: `${money(b.B)} ${b.B > best ? '&gt;' : '≤'} ${money(best)}`, rows: [[`Bound ${child.name}`, money(b.B), 'c-blue'], ['Upper_bound', money(best), 'c-green']], total: ['Upper_bound →', money(Math.max(best, b.B)), 'c-green'],
          note: 'Upper_bound = the best real packing found so far.', calc: `Upper_bound = max(${num(best)}, ${num(b.B)}) = <b class="ans c-green">${num(Math.max(best, b.B))}</b>` });
        tut(11, `Is ${name(child)}'s Cost ($${num(b.C)}) bigger than the tree's Upper_cost ($${num(upCost)})? ${b.C > upCost ? 'Yes: it becomes the new Upper_cost.' : 'No: Upper_cost stays.'}`, b.C > upCost ? 'new UC' : 'UC stays', {
          label: 'Upper_cost', cls: 'c-purple', big: `${money(b.C)} ${b.C > upCost ? '&gt;' : '≤'} ${money(upCost)}`, rows: [[`Cost ${child.name}`, money(b.C), 'c-purple'], ['Upper_cost', money(upCost), 'c-purple']], total: ['Upper_cost →', money(Math.max(upCost, b.C)), 'c-purple'],
          note: 'Upper_cost = the highest Cost seen so far.', calc: `Upper_cost = max(${num(upCost)}, ${num(b.C)}) = <b class="ans c-purple">${num(Math.max(upCost, b.C))}</b>` });
        if (b.B > best) { best = b.B; bestTake = [...child.pick.flatMap((v, i) => v ? [i] : []), ...b.taken]; bestId = child.id; }
        upCost = Math.max(upCost, b.C);
        vars.Upper_bound = num(best); vars.Upper_cost = num(upCost);
        snap(11, best > oldB || upCost > oldC
          ? `Tree Upper_bound = ${num(best)}${best > oldB ? ' (new)' : ''}, Upper_cost = ${num(upCost)}${upCost > oldC ? ' (new)' : ''}.`
          : `Upper_bound stays ${num(best)}, Upper_cost stays ${num(upCost)}.`,
          `UB = ${num(best)}, UC = ${num(upCost)}`, best > oldB,
          best > oldB ? ask('ub', 'Why does a bigger Bound raise Upper_bound?', 'A Bound is a real packing that fits, so it is the best feasible profit found so far. Every node now has to beat it.') : null);
        child.status = 'alive';
        kids.push(child);
      }
      focus = null;

      // the rules table between the two children: the higher Bound is explored; the other is kept alive only if its Cost is higher
      if (kids.length === 2) {
        const [p, q] = kids;
        const hi = p.B !== q.B ? (p.B > q.B ? p : q) : (p.C >= q.C ? p : q), lo = hi === p ? q : p;
        const keep = lo.C > hi.C;
        rule = { hi: hi.id, lo: lo.id, keep };
        tut(12, `Compare the two children's Bounds: ${p.name} = $${num(p.B)}, ${q.name} = $${num(q.B)}. ${p.B === q.B ? 'A tie, so the higher Cost decides' : 'The higher Bound'} → ${hi.name} is explored.`, `explore ${hi.name}`, {
          label: 'Rules table · Bound', big: `${hi.name}: <b class="c-blue">${money(hi.B)}</b> ${hi.B > lo.B ? '&gt;' : '='} ${lo.name}: ${money(lo.B)}`, rows: [[`Bound ${p.name}`, money(p.B), 'c-blue'], [`Bound ${q.name}`, money(q.B), 'c-blue']], total: ['explore', `Node ${hi.name}`, 'c-blue'],
          note: 'The higher Bound is the better real packing, so explore it next.', calc: `Bound ${hi.name} ${num(hi.B)} ${hi.B > lo.B ? '>' : '='} Bound ${lo.name} ${num(lo.B)} → explore <b class="ans c-blue">${hi.name}</b>` });
        tut(12, `Now ${lo.name}'s Cost: $${num(lo.C)} vs ${hi.name}'s $${num(hi.C)}. ${keep ? `Higher, so ${lo.name} might still hold a better packing: keep it alive.` : `Not higher, so ${lo.name} can't do better than ${hi.name}: prune it.`}`, keep ? `keep ${lo.name}` : `✗ ${lo.name}`, {
          label: 'Rules table · Cost', big: `${lo.name}: <b class="c-purple">${money(lo.C)}</b> ${keep ? '&gt;' : '≤'} ${hi.name}: ${money(hi.C)}`, rows: [[`Cost ${lo.name}`, money(lo.C), 'c-purple'], [`Cost ${hi.name}`, money(hi.C), 'c-purple']], total: [keep ? 'keep alive' : 'prune', `Node ${lo.name}`, keep ? 'c-purple' : 'c-red'],
          note: 'Lower Bound but higher Cost: keep alive. Lower Bound and lower (or equal) Cost: prune.', calc: `Cost ${lo.name} ${num(lo.C)} ${keep ? '>' : '≤'} Cost ${hi.name} ${num(hi.C)} → <b class="ans ${keep ? 'c-purple' : 'c-red'}">${keep ? `keep ${lo.name}` : `prune ${lo.name}`}</b>` });
        if (!keep) { lo.status = 'pruned'; lo.why = `Bound ${num(lo.B)} ≤ ${num(hi.B)} and Cost ${num(lo.C)} ≤ ${num(hi.C)} (vs ${hi.name}): pruned by the rules table.`; }
        else lo.why = `Lower Bound than ${hi.name} but higher Cost (${num(lo.C)} > ${num(hi.C)}): kept alive.`;
        hi.why = `Higher Bound than ${lo.name} (${num(hi.B)} vs ${num(lo.B)}): explored next.`;
        snap(12, `Bound ${hi.name} ${hi.B > lo.B ? '>' : '='} Bound ${lo.name} (${num(hi.B)} vs ${num(lo.B)}) and Cost ${hi.name} ${keep ? '<' : '≥'} Cost ${lo.name} (${num(hi.C)} vs ${num(lo.C)}): explore ${hi.name}, ${keep ? `keep ${lo.name} alive` : `prune ${lo.name}`}.`,
          keep ? `explore ${hi.name}, keep ${lo.name}` : `explore ${hi.name}, ✗ ${lo.name}`, true,
          ask('rules', 'How do I choose between the two children?', 'The rules table. The higher Bound is explored. The other one: if its Cost is also lower, prune it; if its Cost is higher, keep it alive (it might still hold a better packing).'));
        rule = null;
      } else if (kids.length === 1) {
        kids[0].why = `Its sibling is infeasible, so ${kids[0].name} goes on alone.`;
        snap(12, `Only ${name(kids[0])} is feasible, so it stays live.`, `${kids[0].name} live`);
      }

      // nothing whose Cost can't beat Upper_bound stays live; an older feasible solution below it is dropped too
      live().forEach(x => {
        const h = hopeless(x);
        tut(13, `${name(x)}: Cost $${num(x.C)} vs Upper_bound $${num(best)}. ${h ? `Even its Cost can't beat $${num(best)}: prune it.` : `It could still reach $${num(best)} or more: keep it.`}`, h ? `✗ ${x.name}` : `keep ${x.name}`, {
          label: 'Prune check', cls: h ? 'c-red' : '', big: `Node ${x.name}: ${money(x.C)} ${x.C < best ? '&lt;' : '≥'} ${money(best)}`, rows: [[`Cost ${x.name}`, money(x.C), 'c-purple'], ['Upper_bound', money(best), 'c-green']], total: [h ? 'prune' : 'keep', `Node ${x.name}`, h ? 'c-red' : 'c-green'],
          note: 'Cost is the most this branch could ever earn. If that can\'t beat Upper_bound, the branch is hopeless.', calc: `Cost ${x.name} ${num(x.C)} ${x.C < best ? '<' : '≥'} Upper_bound ${num(best)} → <b class="ans ${h ? 'c-red' : 'c-green'}">${h ? 'prune' : 'keep'}</b>` });
      });
      const dead = live().filter(hopeless);
      const oldSol = nodes.filter(x => x.status === 'solution' && x.B < best);
      dead.forEach(x => { x.status = 'pruned'; x.why = `Cost ${num(x.C)} can't beat Upper_bound ${num(best)}: pruned.`; });
      oldSol.forEach(x => { x.status = 'pruned'; x.why = `Feasible at $${num(x.B)}, but Upper_bound is now ${num(best)}: pruned.`; });
      const gone = [...dead, ...oldSol];
      vars = { W, Upper_bound: num(best), Upper_cost: num(upCost) };
      snap(13, gone.length
        ? `${gone.map(x => `${name(x)} (Cost ${num(x.C)})`).join(', ')} can't beat Upper_bound = ${num(best)}. Prune ${gone.length > 1 ? 'them' : 'it'}.`
        : `Every live node can still reach Upper_bound = ${num(best)} or more. Nothing else to prune.`,
        gone.length ? `✗ ${gone.map(x => x.name).join(', ')}` : 'no pruning', gone.length > 0,
        gone.length ? ask('prune', 'Why prune when Cost < Upper_bound?', 'Cost is the most the branch could ever earn. If even that is below a packing you already have, the branch is hopeless.') : null);
    }

    cur = nodes.find(x => x.status === 'solution')?.id ?? bestId; focus = null;
    const chosen = bestTake.map(i => items[i].label).sort((a, b) => a - b);
    vars = { W, Upper_bound: num(best) };
    snap(14, `No live nodes left. Max profit = $${num(best)} with items ${chosen.join(', ')}.`, `$${num(best)}, items {${chosen.join(', ')}}`, true,
      ['How do I write this out?', 'For each node write its Bound and Cost, and mark it explored, kept alive or pruned (✗). Track Tree Upper_bound and Upper_cost. Then give the max profit and the items.']);
    return { steps, nodes, items, W, n, best, chosen };
  }

  return { PSEUDO, buildSteps, bounds, num, letter };
})();
