// Interview quiz, opened from the Pseudocode tab. Answers are HTML.
// ref: a number (or list) = pseudocode line(s); a string (or list) = text found on one line of that language's listing,
// so the quiz always shows the same line number as the Code tab.
// Per page: general questions first, then the questions for the chosen language (C++, Java or Python).
const QUIZ = (() => {
  // asked on both pages
  const what = { tag: 'Concept', q: 'What is branch and bound, and how is it different from backtracking?',
    a: `<p>Both search a state-space tree. Backtracking goes depth first and drops a node only when it breaks a constraint.</p>
      <p>Branch and bound also gives every node a <b>bound</b>: the best value any solution under it could still reach. A node is dropped when its bound can't beat the best complete solution found so far. It's built for optimization problems, and the nodes can be expanded in any order: FIFO, LIFO or least cost.</p>` };
  const safe = { tag: 'Concept', q: 'What makes a bound safe to prune with?',
    a: `<p>It has to be <b>optimistic</b>: never worse than the true best solution in that subtree. For a minimization problem that's a lower bound, for a maximization problem an upper estimate.</p>
      <p>If it ever overshoots, you can prune the subtree that holds the optimum and return a wrong answer. A tighter bound prunes more but usually costs more to compute.</p>` };
  const worst = { tag: 'Complexity', q: 'Does branch and bound beat brute force in the worst case?',
    a: `<p><b>No.</b> If the bounds never prune anything, it builds the whole state-space tree: the same as trying every solution, plus the bounding work at each node.</p>
      <p>Its advantage is on typical inputs, where good bounds cut most of the tree.</p>` };

  const tsp = {
    general: [
      what, safe,
      { tag: 'Concept', ref: [2, 3, 4], q: 'Why is the total of the row and column minimums a lower bound on every tour?',
        a: `<p>Every tour leaves each city exactly once (one cell in every row) and enters each city exactly once (one cell in every column).</p>
          <p>Subtracting a row's minimum lowers every possible tour by exactly that amount, so it's a cost every tour has to pay. The same goes for the columns afterward. No tour can cost less than the total subtracted.</p>` },
      { tag: 'Concept', ref: 11, q: 'Going from city i to city j, why set row i, column j and M[j][V0] to ∞?',
        a: `<p><b>Row i:</b> you already left i. <b>Column j:</b> you already entered j. <b>M[j][V0]:</b> going home from j right now would close the tour before every city is visited.</p>
          <p>The ∞ cells keep the next reduction from counting edges this path can never use.</p>` },
      { tag: 'Concept', ref: 14, q: 'Why is the cost read from node.R and not from C?',
        a: `<p>The parent's bound already includes everything its reductions subtracted, so a reduced value is only the extra cost on top of that bound. C[i][j] would count the subtracted part twice.</p>
          <pre>B(child) = B(parent) + R_parent[i][j] + r
r = row minimums + column minimums of the child's matrix</pre>` },
      { tag: 'Concept', ref: 7, q: 'Why does the search stop on node.B > best and not node.B ≥ best?',
        a: `<p>Least cost takes bounds from lowest up. Once the lowest bound left is above best, every other live node is too, so none of them can win.</p>
          <p>A bound <b>equal</b> to best is kept, because it can still finish as another tour with the same optimal cost.</p>` },
      { tag: 'Concept', ref: 8, q: 'What does it mean when a node\'s path has every city?',
        a: `<p>The path is a full tour, and its bound is that tour's real cost. It becomes the new best (a tie is another best tour), and it isn't branched any further.</p>` },
      { tag: 'Complexity', q: 'What is the worst-case running time?',
        a: `<p><b>O(n!·n<sup>2</sup>)</b>, more exactly O((n−1)!·n<sup>2</sup>).</p>
          <p>A node with m unvisited cities has m children, so T(m) = m·T(m−1) + n<sup>2</sup>. Unrolled, the tree has about e·(n−1)! nodes, one leaf per tour, and every node copies and reduces an n×n matrix in O(n<sup>2</sup>). The Master Theorem doesn't apply: the subproblem shrinks by 1, not by a factor.</p>` },
      { tag: 'Complexity', ref: [10, 11, 12, 13, 14, 15], q: 'What does making one child cost?',
        a: `<p><b>O(n<sup>2</sup>).</b> Copy the parent's n×n matrix (n<sup>2</sup>), set row i, column j and M[j][V0] to ∞ (2n + 1 cells), then reduce the rows and the columns (n<sup>2</sup> each). Adding it to the live list is O(1).</p>` },
      { tag: 'Complexity', q: 'How much memory does it use, and why?',
        a: `<p>Every live node keeps its own n×n reduced matrix: O(n<sup>2</sup>) per node and <b>O(n!·n<sup>2</sup>)</b> in the worst case. Memory usually runs out before time does.</p>
          <p>The matrix is stored on purpose: a child starts from its parent's reduced matrix instead of reducing C again from scratch.</p>` },
      { tag: 'Complexity', q: 'How does it compare with brute force and dynamic programming?',
        a: `<p><b>Brute force:</b> (n−1)! tours at O(n) each, O(n!).</p>
          <p><b>Held-Karp DP:</b> O(n<sup>2</sup>·2<sup>n</sup>) time and O(n·2<sup>n</sup>) space. A far better worst case, but the memory is exponential on every input.</p>
          <p><b>Branch and bound:</b> the worst worst case of the three, yet on many real instances it prunes so much that it finishes first.</p>` },
      worst,
      { tag: 'Pseudocode', q: 'Write the pseudocode for least-cost branch and bound on TSP.',
        a: `<pre>tspBB(C):
  R = C with every row, then every column, reduced
  root.B = total reduced;  live = {root};  best = ∞
  while live is not empty:
    node = remove the live node with the lowest B
    if node.B > best: stop             // every other node is higher
    if node.path has every city:
      best = node.B;  tour = node.path;  continue
    i = last city on node.path
    for each city j not on node.path:
      M = copy of node.R
      set row i, column j and M[j][V0] to ∞
      r = reduce rows of M + reduce columns of M
      child.B = node.B + node.R[i][j] + r
      add child to live
  return best, tour</pre>` },
    ],
    cpp: [
      { ref: 'Matrix M = node.R;', q: 'What happens in memory on this line, and why does the child need its own copy?',
        a: `<p><code>Matrix</code> is <code>vector&lt;vector&lt;int&gt;&gt;</code>, which copies by value: this builds a new outer vector and n new rows and copies all n<sup>2</sup> ints (n + 1 heap allocations).</p>
          <p>The child sets ∞ and reduces M in place. The parent's R has to stay untouched, because every sibling starts from that same matrix.</p>` },
      { ref: ['Node node = *low;', 'live.erase(low);'], q: 'Why copy the node out before erasing it from live?',
        a: `<p><code>erase</code> destroys that element and invalidates every iterator and reference at or after it. <code>Node&amp; node = *low;</code> would leave a dangling reference, and reading it is undefined behavior.</p>
          <p>Copying first gives the loop its own Node, path and matrix included, that outlives the erase.</p>` },
      { ref: 'auto low = min_element(live.begin(), live.end(),', q: 'What does min_element return, and which node wins a tie?',
        a: `<p>An iterator to the <b>first</b> smallest element under <code>a.B &lt; b.B</code>. Nodes are pushed in the order they're made and erase keeps that order, so on a tie the node made first (smaller k) wins.</p>
          <p>It looks at every live node: O(L) for L live nodes.</p>` },
      { ref: ['int reduce(Matrix& M, bool byRows) {', 'pair<int, vector<int>> tspBB(const Matrix& C) {'], q: 'Why does reduce take Matrix& but tspBB take const Matrix&?',
        a: `<p>reduce has to change the caller's matrix: it subtracts the minimums in place and only returns the total. A non-const reference hands it the real matrix with no copy.</p>
          <p>tspBB only reads C, so <code>const Matrix&amp;</code> skips copying n<sup>2</sup> ints and makes any write to C a compile error. Passed by value, reduce would subtract from a copy and the reduction would be lost.</p>` },
      { ref: 'int& v = byRows ? M[a][b] : M[b][a];', q: 'What does int& do on this line?',
        a: `<p>v becomes another name for the actual cell: M[a][b] when reducing rows, M[b][a] for columns. Both branches of <code>?:</code> are int lvalues, so the result is an lvalue the reference can bind to.</p>
          <p><code>v -= low</code> then writes into the matrix. With a plain <code>int v</code> it would change a copy and the matrix would stay the same.</p>` },
      { ref: ['const int INF = INT_MAX;', 'if (low == 0 || low == INF) continue;'], q: 'INF is INT_MAX. Why does reduce skip a row whose minimum is INF?',
        a: `<p>That row is fully blocked, so it adds nothing to the bound. Adding INT_MAX to the total, or to a bound, would overflow, and signed overflow in C++ is undefined behavior, not a clean wraparound.</p>
          <p>Skipping it, together with the <code>v != INF</code> check, keeps every ∞ cell at exactly INT_MAX.</p>` },
      { ref: 'struct Node { int B; vector<int> path; Matrix R; };', q: 'How much memory does one Node own, and what frees it?',
        a: `<p>B is one int, path holds up to n ints, and R holds n<sup>2</sup> ints across n + 1 heap buffers: about 4n<sup>2</sup> bytes plus the vector headers.</p>
          <p>Nothing calls <code>delete</code>. Each vector frees its buffer in its destructor (RAII) when the Node is erased from live or goes out of scope. Nodes still in live when the loop stops are freed when tspBB returns and live is destroyed.</p>` },
    ],
    java: [
      { ref: ['static int[][] copy(int[][] M) {', 'out[r] = M[r].clone();'], q: 'Why does copy clone each row instead of calling M.clone()?',
        a: `<p>An <code>int[][]</code> is an array of references to row arrays. <code>M.clone()</code> is shallow: the new outer array points at the same rows, so setting ∞ in the child would also write into the parent's matrix and every sibling's.</p>
          <p>Cloning each row gives the child its own n<sup>2</sup> ints.</p>` },
      { ref: 'record Node(int B, List<Integer> path, int[][] R) {}', q: 'Node is a record. Is it really immutable?',
        a: `<p>Its fields are final, so B and the two references can't be reassigned. But the <code>int[][]</code> and the List they point to can still be changed through those references: a record only makes the references final.</p>
          <p>The code stays safe because a node's R is never written after the node is made (children work on a copy) and every child gets a new path list. Also, a record's <code>equals</code> compares arrays by reference, not by contents.</p>` },
      { ref: ['List<Integer> path = new ArrayList<>(node.path());', 'path.add(j);'], q: 'Why make a new ArrayList instead of adding j to node.path()?',
        a: `<p>node.path() is shared: every sibling would add its city to the same list, and the parent's path would change too.</p>
          <p>The root's path is also <code>List.of(0)</code>, which is immutable, so <code>add</code> would throw UnsupportedOperationException. Copying first gives each child its own path.</p>` },
      { ref: ['Node node = Collections.min(live, Comparator.comparingInt(Node::B));', 'live.remove(node);'], q: 'Which node does Collections.min pick, and how does live.remove find it?',
        a: `<p>Collections.min scans the list once and returns the <b>first</b> smallest, so a tie goes to the node made first (smaller k).</p>
          <p><code>remove(Object)</code> scans again using <code>equals</code>. A record's equals compares B and the path list by contents and the <code>int[][]</code> by reference, so it matches this exact node. Each round is O(L) for L live nodes.</p>` },
      { ref: ['static final int INF = Integer.MAX_VALUE;', 'if (low == 0 || low == INF) continue;'], q: 'What would happen in Java if INF were ever added into a bound?',
        a: `<p>Java int arithmetic wraps around silently: Integer.MAX_VALUE + 1 is Integer.MIN_VALUE, with no exception. The bound would turn hugely negative and that node would be explored first.</p>
          <p>reduce skips fully blocked rows (minimum = INF) and never subtracts from ∞ cells, so INF never goes into a total.</p>` },
      { ref: 'if (node.path().contains(j)) continue;', q: 'j is an int and path is a List<Integer>. What happens here, and what\'s the classic trap?',
        a: `<p>j is autoboxed to an Integer and <code>contains</code> compares with equals, so it works: an O(n) scan of the path.</p>
          <p>The trap is <code>remove</code>: <code>list.remove(j)</code> with an int calls <code>remove(int index)</code> and removes by position, not the city j. Removing the city takes <code>list.remove(Integer.valueOf(j))</code>.</p>` },
      { ref: 'if (node.B() > best) break;', q: 'After this break, what happens to the nodes still in live?',
        a: `<p>They're never explored. Once tspBB returns, nothing references live anymore, so the list, its nodes and their matrices become unreachable and the garbage collector reclaims them.</p>
          <p>Java has no <code>delete</code>: memory is freed once nothing points to it.</p>` },
    ],
    python: [
      { ref: 'M = [row[:] for row in R]', q: 'Why copy each row instead of M = R or M = R[:]?',
        a: `<p><code>M = R</code> is the same list object. <code>R[:]</code> is shallow: a new outer list holding the same row lists, so setting ∞ in the child would change the parent's rows too.</p>
          <p><code>[row[:] for row in R]</code> copies every row, so the child owns its n<sup>2</sup> cells.</p>` },
      { ref: ['INF = float("inf")', 'if 0 < low < INF:'], q: 'Why can this reduce subtract from every cell, when the C++ and Java versions skip ∞ cells?',
        a: `<p><code>float("inf")</code> minus any finite number is still inf, so ∞ cells stay ∞ on their own. With INT_MAX, subtracting would turn ∞ into an ordinary large number.</p>
          <p>The one thing to avoid is inf − inf, which is nan. <code>0 &lt; low &lt; INF</code> skips fully blocked rows, so that never happens. Python ints never overflow either.</p>` },
      { ref: 'def reduce(M, by_rows):', q: 'reduce returns only the total. How does the caller get the reduced matrix?',
        a: `<p>Python passes a reference to the same list object. <code>M[a][b] -= low</code> changes that list in place, so the caller's matrix is already reduced when reduce returns.</p>
          <p>Rebinding inside (<code>M = ...</code>) would not reach the caller; changing the list's contents does.</p>` },
      { ref: ['node = min(live, key=lambda x: x[0])', 'live.remove(node)'], q: 'Which node wins a tie, and how does live.remove find it?',
        a: `<p><code>min</code> returns the first item with the smallest key. live keeps the order nodes were added, so a tie goes to the node made first (smaller k).</p>
          <p><code>remove</code> deletes the first item equal to node. The same object matches at once, and other tuples differ in B or in path before any matrix is compared. Both lines are O(L).</p>` },
      { ref: 'live.append((child_B, path + [j], M))', q: 'Why path + [j] and not path.append(j)?',
        a: `<p>path belongs to the parent and every sibling reads it. <code>append</code> would change it in place, so the parent and the later siblings would all see j.</p>
          <p><code>path + [j]</code> builds a new list for the child, the same idea as copying M.</p>` },
      { ref: 'live = [(rows + cols, [0], R)]', q: 'How is a matrix stored in memory here, and when is it freed?',
        a: `<p>Each row is a list of references to number objects: about 8 bytes per cell plus list overhead, roughly twice C++'s 4-byte ints. Many cells point at the same objects: small ints are cached, and every ∞ is the one INF object.</p>
          <p>CPython frees a node's lists by reference counting, as soon as no variable or list refers to its tuple anymore.</p>` },
    ],
  };

  const knapsack = {
    general: [
      what, safe,
      { tag: 'Concept', ref: [9, 10], q: 'Why does Bound use whole items while Cost uses a fraction?',
        a: `<p><b>Bound</b> is a packing you could really carry, so the best Bound so far (Upper_bound) is a guaranteed answer.</p>
          <p><b>Cost</b> relaxes the 0/1 rule and takes part of one item, so it's an optimistic estimate of what the subtree could reach. If a node's Cost can't beat Upper_bound, nothing under it can, and it's pruned.</p>` },
      { tag: 'Concept', ref: 4, q: 'Knapsack maximizes profit. Which live node is explored next?',
        a: `<p>The one with the <b>highest</b> Bound, since bigger is better; a tie goes to the higher Cost. The other common approach is to negate the profits and minimize, so one least-cost routine works for both.</p>
          <p>TSP minimizes tour cost, so there you explore the <b>lowest</b> bound.</p>` },
      { tag: 'Concept', ref: [6, 7], q: 'Why is the knapsack tree binary while the TSP tree isn\'t?',
        a: `<p>Knapsack decides one item per level, include or exclude, so every node has 2 children and the tree has depth n.</p>
          <p>TSP chooses the next city, so a node has one child per unvisited city: n − 1 at the root, then n − 2, and so on. That's why knapsack is O(2<sup>n</sup>) and TSP is factorial.</p>` },
      { tag: 'Concept', ref: 12, q: 'Two siblings were just made. How does the rules table decide between them?',
        a: `<p>The higher Bound is explored next; on a Bound tie, the higher Cost. The other sibling is <b>kept alive</b> only if its Cost is higher, since it might still hold a better packing. Otherwise it's <b>pruned</b>.</p>` },
      { tag: 'Concept', ref: 13, q: 'Why is a node pruned when its Cost can\'t beat Upper_bound?',
        a: `<p>Cost is the most the node's subtree could ever earn. Upper_bound is a packing you can really carry. If Cost can't beat it, nothing below the node can, so the whole subtree is dropped.</p>` },
      { tag: 'Concept', ref: 5, q: 'A node has every item decided. Are you done?',
        a: `<p>Not yet. It's a feasible solution and its Bound is its real profit, but a live node with a higher Cost could still hold a better packing. The search runs until no live node is left.</p>` },
      { tag: 'Complexity', q: 'What are the worst-case time and space?',
        a: `<p><b>Time O(2<sup>n</sup>).</b> Each node decides one item, so T(n) = 2T(n−1) + c, and the full tree has 2<sup>n+1</sup> − 1 nodes. Counting the O(n) Bound/Cost scan at every node makes it O(n·2<sup>n</sup>).</p>
          <p><b>Space O(2<sup>n</sup>).</b> In the worst case nothing is pruned and a whole level of the tree waits in the live list at once.</p>` },
      { tag: 'Complexity', ref: [9, 10], q: 'How do you compute Bound and Cost, and how long does it take?',
        a: `<p>Start from the node's weight and profit and walk the remaining items in order. Add whole items while they fit: that total is the <b>Bound</b>. At the first item that doesn't fit, add the fraction that fills the bag:</p>
          <pre>Cost = Bound + (W − Σw) · p_i / w_i</pre>
          <p>One pass over the items left: <b>O(n)</b> per node.</p>` },
      { tag: 'Complexity', q: 'Compare branch and bound with dynamic programming for 0/1 knapsack.',
        a: `<p><b>DP</b> fills an n × W table: O(n·W) time. That's pseudo-polynomial: fast when W is small, hopeless when W is huge (say 10<sup>9</sup>).</p>
          <p><b>Branch and bound</b> doesn't depend on W at all: O(2<sup>n</sup>) in the worst case, often far less with good bounds. DP for small capacities, branch and bound for few items with big weights.</p>` },
      worst,
      { tag: 'Pseudocode', q: 'Write the pseudocode for 0/1 knapsack branch and bound.',
        a: `<pre>knapsackBB(items, W):
  root = {};  Upper_bound = 0;  live = {root}
  while live is not empty:
    node = remove the live node with the highest Bound
    if every item is decided: continue     // a feasible solution
    for choice in (include, exclude) the next item:
      child = node + choice
      if child.weight > W: prune child; continue
      compute child.Bound and child.Cost   // O(n) scan
      Upper_bound = max(Upper_bound, child.Bound)
    explore the child with the higher Bound;
      keep the other only if its Cost is higher
    prune every live node whose Cost can't beat Upper_bound
  return Upper_bound</pre>` },
    ],
    cpp: [
      { ref: 'void bounds(const vector<Item>& items, int W, Node& x) {', q: 'Why const vector<Item>& for items but a plain Node& for x?',
        a: `<p>items is only read, so a const reference skips copying the whole list on every call and makes any write a compile error.</p>
          <p>x is written: bounds fills <code>x.bound</code> and <code>x.cost</code> in the caller's node, so it needs a non-const reference. Passed by value, those results would be lost.</p>` },
      { ref: 'struct Node { int level, weight, profit; double bound, cost; };', q: 'How big is a Node, and why is it so much smaller than a TSP node?',
        a: `<p>Three ints and two doubles: 32 bytes with padding, and no heap memory at all. level says which item is next, and weight and profit are running totals, so nothing else is needed to keep searching.</p>
          <p>A TSP node owns an n×n matrix. Copying a knapsack Node is just copying 32 bytes.</p>` },
      { ref: '(double)(W - weight) * items[i].p / items[i].w', q: 'Why the (double) cast, and why in that spot?',
        a: `<p>Without it the whole expression is int arithmetic and <code>/</code> truncates: 60 / 7 gives 8 instead of 8.57.</p>
          <p>The cast makes (W − weight) a double, so the multiply and the divide both happen in double. Casting the finished result would be too late: the division would already be truncated.</p>` },
      { ref: ['Node node = *top;', 'live.erase(top);'], q: 'Why copy the node before erasing it from live?',
        a: `<p><code>erase</code> destroys the element and invalidates iterators and references to it and to everything after it, so a reference would dangle. Copying the 32 bytes first is cheap and safe.</p>` },
      { ref: 'live.erase(remove_if(live.begin(), live.end(), [&](const Node& x) {', q: 'What do remove_if and erase each do on this line?',
        a: `<p><code>remove_if</code> doesn't shrink the vector. It moves every node to keep to the front, in order, and returns an iterator to the new logical end. <code>erase</code> then destroys the leftover tail.</p>
          <p>Together that's the erase-remove idiom: one O(L) pass. <code>[&amp;]</code> captures upperBound by reference, so the lambda sees its current value.</p>` },
      { ref: 'x.cost == upperBound', q: 'This compares doubles with ==. Why is that safe here?',
        a: `<p>Bounds are sums of whole profits, which a double stores exactly. A Cost can only equal Upper_bound when its value is a whole number, and IEEE arithmetic gives the exact result whenever the true result is representable. So rounding can't break the tie test.</p>
          <p>With truly fractional values, <code>==</code> on doubles is risky.</p>` },
    ],
    java: [
      { ref: ['static Node bounds(int[][] items, int W, int level, int weight, int profit) {', 'return new Node(level, weight, profit, bound, cost);'], q: 'Why does bounds() build a new Node instead of filling one in like the C++ version?',
        a: `<p>Node is a record, so its fields are final and can't be set after it's made. bounds works out bound and cost in locals first, then makes the finished node once.</p>
          <p>Every field is a primitive, so these nodes are truly immutable and safe to share.</p>` },
      { ref: ['final double ub = upperBound;', 'live.removeIf(x -> x.cost() < ub'], q: 'Why copy upperBound into a final local before the lambda?',
        a: `<p>A Java lambda can only capture local variables that are final or effectively final. upperBound is reassigned in the loop, so the lambda can't use it directly; ub is a fresh final copy each round.</p>
          <p><code>removeIf</code> then removes every match in one pass.</p>` },
      { ref: 'List<Node> live = new ArrayList<>(List.of(new Node(0, 0, 0, 0, 0)));', q: 'Why wrap List.of(...) in a new ArrayList?',
        a: `<p><code>List.of</code> returns an immutable list: <code>add</code>, <code>remove</code> and <code>removeIf</code> would throw UnsupportedOperationException. Copying it into an ArrayList gives the search a list it can change.</p>` },
      { ref: ['Node node = Collections.max(live,', 'live.remove(node);'], q: 'Which node does Collections.max pick, and how does remove find it?',
        a: `<p>The comparator orders by bound, then by cost, so max returns the highest Bound, and among equal Bounds the higher Cost (the first such node in the list).</p>
          <p><code>remove(Object)</code> uses the record's equals, which compares all five fields. Two nodes with identical fields are interchangeable, so removing either is correct. Both lines are O(L).</p>` },
      { ref: '(double) (W - w) * items[i][1] / items[i][0]', q: 'Why the (double) cast?',
        a: `<p>Java int division truncates: 60 / 7 is 8. The cast makes (W − w) a double before the multiply and divide, so Cost keeps its fraction (8.57…).</p>
          <p>A Cost that's too low could fall under Upper_bound and prune the best packing.</p>` },
    ],
    python: [
      { ref: 'live = [(0, 0, 0, 0, 0)]', q: 'Nodes are plain tuples here. What does that give you?',
        a: `<p>A tuple is immutable, so a node can't change after it's made: every child is a new tuple. Tuples are small and quick to compare.</p>
          <p>The price is naming: <code>x[3]</code> is the bound and <code>x[4]</code> the cost, and the comment on this line is the only key.</p>` },
      { ref: 'node = max(live, key=lambda x: (x[3], x[4]))', q: 'What does the key (x[3], x[4]) do?',
        a: `<p>Tuples compare element by element, so max picks the highest bound and, on a tie, the higher cost: the C++ and Java comparators in one line. On a full tie it returns the first such node.</p>` },
      { ref: 'cost = bound + (W - w) * pi / wi', q: 'C++ and Java need a (double) cast here. Why doesn\'t Python?',
        a: `<p>In Python 3, <code>/</code> is always true division and returns a float: 60 / 7 is 8.571…. Floor division is <code>//</code>. So Cost keeps its fraction with no cast.</p>` },
      { ref: 'for wi, pi in items[level:]:', q: 'What does items[level:] create, and what does the loop unpack?',
        a: `<p>A new list holding the items not decided yet: a shallow copy, O(n − level). Each item is a (weight, profit) tuple, unpacked into wi and pi. The scan is O(n) per node either way.</p>` },
      { ref: 'live = [x for x in live if not', q: 'Why build a new list instead of removing nodes from live in a loop?',
        a: `<p>Removing items from a list while looping over it shifts the later items left, so the loop skips the item right after each removal.</p>
          <p>The comprehension keeps the nodes to stay in one O(L) pass and rebinds live to the new list. The old list is freed by reference counting.</p>` },
    ],
  };

  return { tsp, knapsack };
})();
