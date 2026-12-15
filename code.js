// Real code for each algorithm. In each line, the number before "|" is the pseudocode line it runs for (blank = none).
const LISTINGS = {
  knapsack: {
    cpp: `
|#include <algorithm>
|#include <iostream>
|#include <vector>
|using namespace std;
|
|struct Item { int w, p; };
|struct Node { int level, weight, profit; double bound, cost; };
|
|// Bound = profit + whole items, in order, until one doesn't fit; Cost = Bound + a fraction of that item.
|void bounds(const vector<Item>& items, int W, Node& x) {
9|  int weight = x.weight;
9|  x.bound = x.cost = x.profit;
|  for (size_t i = x.level; i < items.size(); i++) {
9|    if (weight + items[i].w <= W) {
9|      weight += items[i].w;
9|      x.bound += items[i].p;
9|      x.cost = x.bound;
|    } else {
10|      if (weight < W) x.cost = x.bound + (double)(W - weight) * items[i].p / items[i].w;
10|      return;
|    }
|  }
|}
|
1|double knapsackBB(const vector<Item>& items, int W) {  // items stay in the given order
|  int n = items.size();
2|  double upperBound = 0, upperCost = 0;
2|  vector<Node> live{{0, 0, 0, 0, 0}};  // A = {}
3|  while (!live.empty()) {
4|    auto top = max_element(live.begin(), live.end(), [](const Node& a, const Node& b) {
4|      return a.bound < b.bound || (a.bound == b.bound && a.cost < b.cost); });
4|    Node node = *top;
4|    live.erase(top);
5|    if (node.level == n) continue;  // feasible solution
|    vector<Node> kids;
6|    for (bool take : {true, false}) {
7|      Node child{node.level + 1, node.weight, node.profit, 0, 0};
7|      if (take) { child.weight += items[node.level].w; child.profit += items[node.level].p; }
8|      if (child.weight > W) continue;  // infeasible: prune
9|      bounds(items, W, child);
11|      upperBound = max(upperBound, child.bound);
11|      upperCost = max(upperCost, child.cost);
|      kids.push_back(child);
|    }
12|    if (kids.size() == 2) {  // rules table: the higher Bound is explored
12|      bool first = kids[0].bound != kids[1].bound ? kids[0].bound > kids[1].bound : kids[0].cost >= kids[1].cost;
12|      Node hi = first ? kids[0] : kids[1], lo = first ? kids[1] : kids[0];
12|      live.push_back(hi);
12|      if (lo.cost > hi.cost) live.push_back(lo);  // lower Bound, higher Cost: keep alive
12|    } else {
12|      for (const Node& k : kids) live.push_back(k);
12|    }
13|    live.erase(remove_if(live.begin(), live.end(), [&](const Node& x) {
13|      return x.cost < upperBound || (x.cost == upperBound && x.bound < upperBound); }), live.end());
|  }
14|  return upperBound;
|}
|
|int main() {
|  vector<Item> items = {{5, 50}, {7, 60}, {4, 40}, {3, 30}};  // {weight, profit}
|  cout << knapsackBB(items, 15) << endl;  // 140
|}`,
    java: `
|import java.util.*;
|
|public class Knapsack {
|  record Node(int level, int weight, int profit, double bound, double cost) {}
|
|  // Bound = profit + whole items, in order, until one doesn't fit; Cost = Bound + a fraction of that item.
|  static Node bounds(int[][] items, int W, int level, int weight, int profit) {
9|    int w = weight;
9|    double bound = profit, cost = profit;
|    for (int i = level; i < items.length; i++) {
9|      if (w + items[i][0] <= W) {
9|        w += items[i][0];
9|        bound += items[i][1];
9|        cost = bound;
|      } else {
10|        if (w < W) cost = bound + (double) (W - w) * items[i][1] / items[i][0];
10|        break;
|      }
|    }
|    return new Node(level, weight, profit, bound, cost);
|  }
|
1|  static double knapsackBB(int[][] items, int W) {  // items stay in the given order
|    int n = items.length;
2|    double upperBound = 0, upperCost = 0;
2|    List<Node> live = new ArrayList<>(List.of(new Node(0, 0, 0, 0, 0)));  // A = {}
3|    while (!live.isEmpty()) {
4|      Node node = Collections.max(live, Comparator.comparingDouble(Node::bound).thenComparingDouble(Node::cost));
4|      live.remove(node);
5|      if (node.level() == n) continue;  // feasible solution
|      List<Node> kids = new ArrayList<>();
6|      for (boolean take : new boolean[] {true, false}) {
7|        int w = node.weight() + (take ? items[node.level()][0] : 0);
7|        int p = node.profit() + (take ? items[node.level()][1] : 0);
8|        if (w > W) continue;  // infeasible: prune
9|        Node child = bounds(items, W, node.level() + 1, w, p);
11|        upperBound = Math.max(upperBound, child.bound());
11|        upperCost = Math.max(upperCost, child.cost());
|        kids.add(child);
|      }
12|      if (kids.size() == 2) {  // rules table: the higher Bound is explored
12|        Node a = kids.get(0), b = kids.get(1);
12|        boolean first = a.bound() != b.bound() ? a.bound() > b.bound() : a.cost() >= b.cost();
12|        Node hi = first ? a : b, lo = first ? b : a;
12|        live.add(hi);
12|        if (lo.cost() > hi.cost()) live.add(lo);  // lower Bound, higher Cost: keep alive
12|      } else {
12|        live.addAll(kids);
12|      }
13|      final double ub = upperBound;
13|      live.removeIf(x -> x.cost() < ub || (x.cost() == ub && x.bound() < ub));
|    }
14|    return upperBound;
|  }
|
|  public static void main(String[] args) {
|    int[][] items = {{5, 50}, {7, 60}, {4, 40}, {3, 30}};  // {weight, profit}
|    System.out.println(knapsackBB(items, 15));  // 140.0
|  }
|}`,
    python: `
|# Bound = profit + whole items, in order, until one doesn't fit; Cost = Bound + a fraction of that item.
|def bounds(items, W, level, weight, profit):
9|    w, bound = weight, profit
9|    cost = bound
|    for wi, pi in items[level:]:
9|        if w + wi <= W:
9|            w += wi
9|            bound += pi
9|            cost = bound
|        else:
10|            if w < W:
10|                cost = bound + (W - w) * pi / wi
10|            break
|    return bound, cost
|
|
1|def knapsack_bb(items, W):  # items stay in the given order
|    n = len(items)
2|    upper_bound = upper_cost = 0
2|    live = [(0, 0, 0, 0, 0)]  # A = {}: (level, weight, profit, bound, cost)
3|    while live:
4|        node = max(live, key=lambda x: (x[3], x[4]))
4|        live.remove(node)
4|        level, weight, profit = node[:3]
5|        if level == n:
5|            continue  # feasible solution
|        kids = []
6|        for take in (True, False):
7|            w = weight + (items[level][0] if take else 0)
7|            p = profit + (items[level][1] if take else 0)
8|            if w > W:
8|                continue  # infeasible: prune
9|            bound, cost = bounds(items, W, level + 1, w, p)
11|            upper_bound = max(upper_bound, bound)
11|            upper_cost = max(upper_cost, cost)
|            kids.append((level + 1, w, p, bound, cost))
12|        if len(kids) == 2:  # rules table: the higher Bound is explored
12|            a, b = kids
12|            first = a[3] > b[3] if a[3] != b[3] else a[4] >= b[4]
12|            hi, lo = (a, b) if first else (b, a)
12|            live.append(hi)
12|            if lo[4] > hi[4]:
12|                live.append(lo)  # lower Bound, higher Cost: keep alive
12|        else:
12|            live += kids
13|        live = [x for x in live if not (x[4] < upper_bound or (x[4] == upper_bound and x[3] < upper_bound))]
14|    return upper_bound
|
|
|print(knapsack_bb([(5, 50), (7, 60), (4, 40), (3, 30)], 15))  # 140
|`,
  },
  tsp: {
    cpp: `
|#include <algorithm>
|#include <climits>
|#include <iostream>
|#include <vector>
|using namespace std;
|
|const int INF = INT_MAX;
|using Matrix = vector<vector<int>>;
|struct Node { int B; vector<int> path; Matrix R; };
|
|// Subtracts each row's (or column's) minimum and returns the total.
|int reduce(Matrix& M, bool byRows) {
|  int n = M.size(), total = 0;
|  for (int a = 0; a < n; a++) {
|    int low = INF;
|    for (int b = 0; b < n; b++) low = min(low, byRows ? M[a][b] : M[b][a]);
|    if (low == 0 || low == INF) continue;
|    total += low;
|    for (int b = 0; b < n; b++) {
|      int& v = byRows ? M[a][b] : M[b][a];
|      if (v != INF) v -= low;
|    }
|  }
|  return total;
|}
|
1|pair<int, vector<int>> tspBB(const Matrix& C) {
|  int n = C.size();
2|  Matrix R = C;
2|  int rows = reduce(R, true);
3|  int cols = reduce(R, false);
4|  vector<Node> live{{rows + cols, {0}, R}};
4|  int best = INF;
4|  vector<int> tour;
5|  while (!live.empty()) {
6|    auto low = min_element(live.begin(), live.end(),
6|                           [](const Node& a, const Node& b) { return a.B < b.B; });
6|    Node node = *low;
6|    live.erase(low);
7|    if (node.B > best) break;  // a tie can still be another best tour
8|    if ((int)node.path.size() == n) {
8|      best = node.B;
8|      tour = node.path;
8|      tour.push_back(0);
8|      continue;
|    }
|    int i = node.path.back();
9|    for (int j = 0; j < n; j++) {
9|      if (find(node.path.begin(), node.path.end(), j) != node.path.end()) continue;
10|      Matrix M = node.R;
11|      for (int t = 0; t < n; t++) M[i][t] = M[t][j] = INF;
11|      M[j][0] = INF;
12|      int r = reduce(M, true);
13|      r += reduce(M, false);
14|      int cost = node.R[i][j];
14|      vector<int> path = node.path;
14|      path.push_back(j);
15|      live.push_back({cost + node.B + r, path, M});
|    }
|  }
16|  return {best, tour};
|}
|
|int main() {
|  Matrix C = {{INF, 3, 7, 4}, {2, INF, 5, 6}, {6, 4, INF, 3}, {5, 2, 4, INF}};
|  auto [cost, tour] = tspBB(C);
|  cout << cost << ":";
|  for (int c : tour) cout << " V" << c;
|  cout << endl;  // 14: V0 V2 V3 V1 V0
|}`,
    java: `
|import java.util.*;
|
|public class TSP {
|  static final int INF = Integer.MAX_VALUE;
|  record Node(int B, List<Integer> path, int[][] R) {}
|
|  // Subtracts each row's (or column's) minimum and returns the total.
|  static int reduce(int[][] M, boolean byRows) {
|    int n = M.length, total = 0;
|    for (int a = 0; a < n; a++) {
|      int low = INF;
|      for (int b = 0; b < n; b++) low = Math.min(low, byRows ? M[a][b] : M[b][a]);
|      if (low == 0 || low == INF) continue;
|      total += low;
|      for (int b = 0; b < n; b++) {
|        if (byRows && M[a][b] != INF) M[a][b] -= low;
|        if (!byRows && M[b][a] != INF) M[b][a] -= low;
|      }
|    }
|    return total;
|  }
|
|  static int[][] copy(int[][] M) {
|    int[][] out = new int[M.length][];
|    for (int r = 0; r < M.length; r++) out[r] = M[r].clone();
|    return out;
|  }
|
1|  static int tspBB(int[][] C, List<Integer> tour) {
|    int n = C.length;
2|    int[][] R = copy(C);
2|    int rows = reduce(R, true);
3|    int cols = reduce(R, false);
4|    List<Node> live = new ArrayList<>(List.of(new Node(rows + cols, List.of(0), R)));
4|    int best = INF;
5|    while (!live.isEmpty()) {
6|      Node node = Collections.min(live, Comparator.comparingInt(Node::B));
6|      live.remove(node);
7|      if (node.B() > best) break;  // a tie can still be another best tour
8|      if (node.path().size() == n) {
8|        best = node.B();
8|        tour.clear();
8|        tour.addAll(node.path());
8|        tour.add(0);
8|        continue;
|      }
|      int i = node.path().get(node.path().size() - 1);
9|      for (int j = 0; j < n; j++) {
9|        if (node.path().contains(j)) continue;
10|        int cost = node.R()[i][j];
11|        int[][] M = copy(node.R());
11|        for (int t = 0; t < n; t++) M[i][t] = M[t][j] = INF;
11|        M[j][0] = INF;
12|        int r = reduce(M, true);
13|        r += reduce(M, false);
14|        List<Integer> path = new ArrayList<>(node.path());
14|        path.add(j);
15|        live.add(new Node(cost + node.B() + r, path, M));
|      }
|    }
16|    return best;
|  }
|
|  public static void main(String[] args) {
|    int[][] C = {{INF, 3, 7, 4}, {2, INF, 5, 6}, {6, 4, INF, 3}, {5, 2, 4, INF}};
|    List<Integer> tour = new ArrayList<>();
|    System.out.println(tspBB(C, tour) + " " + tour);  // 14 [0, 2, 3, 1, 0]
|  }
|}`,
    python: `
|INF = float("inf")
|
|
|def reduce(M, by_rows):
|    """Subtracts each row's (or column's) minimum in place and returns the total."""
|    n, total = len(M), 0
|    for a in range(n):
|        line = [M[a][b] if by_rows else M[b][a] for b in range(n)]
|        low = min(line)
|        if 0 < low < INF:
|            total += low
|            for b in range(n):
|                if by_rows:
|                    M[a][b] -= low
|                else:
|                    M[b][a] -= low
|    return total
|
|
1|def tsp_bb(C):
|    n = len(C)
2|    R = [row[:] for row in C]
2|    rows = reduce(R, True)
3|    cols = reduce(R, False)
4|    live = [(rows + cols, [0], R)]  # (B, path, reduced matrix)
4|    best, tour = INF, None
5|    while live:
6|        node = min(live, key=lambda x: x[0])
6|        live.remove(node)
6|        B, path, R = node
7|        if B > best:  # a tie can still be another best tour
7|            break
8|        if len(path) == n:
8|            best, tour = B, path + [0]
8|            continue
|        i = path[-1]
9|        for j in range(n):
9|            if j in path:
9|                continue
10|            cost = R[i][j]
11|            M = [row[:] for row in R]
11|            for t in range(n):
11|                M[i][t] = M[t][j] = INF
11|            M[j][0] = INF
12|            r = reduce(M, True)
13|            r += reduce(M, False)
14|            child_B = cost + B + r
15|            live.append((child_B, path + [j], M))
16|    return best, tour
|
|
|if __name__ == "__main__":
|    C = [[INF, 3, 7, 4], [2, INF, 5, 6], [6, 4, INF, 3], [5, 2, 4, INF]]
|    print(tsp_bb(C))  # (14, [0, 2, 3, 1, 0])`,
  },
};
