# Branch and Bound Visualizations

Step-by-step visualizations of two branch and bound problems: **0/1 Knapsack** and the **Traveling Salesperson Problem (TSP)**. Each step explains what to do next in plain English, and colors match between the step list and the picture.
<img width="1200" height="573" alt="Screenshot 2026-12-15 at 2 40 49 PM" src="https://github.com/user-attachments/assets/67aa90cb-545d-4742-aaa1-bb078abce82b" />

### Knapsack I/O
<img width="1483" height="811" alt="Screenshot 2026-12-15 at 2 42 41 PM" src="https://github.com/user-attachments/assets/d49d2125-5053-4cc5-a035-f5c75fdf7afb" />

### Traveling Salesperson (TSP)
<img width="1485" height="824" alt="Screenshot 2026-12-15 at 2 44 59 PM" src="https://github.com/user-attachments/assets/1c7a9ee4-d38f-4610-9181-146cb6c4f58a" />
## Pages

- **Home (`index.html`):** a card for each problem, plus a dark and light mode toggle.
- **0/1 Knapsack (`knapsack.html`):** the full state-space tree, with B and C for every node, which nodes are explored, kept alive or pruned, and how each item counts toward B and C.
- **TSP (`tsp.html`):** the cost matrix as it gets reduced, with row mins, column mins, the cost cell and the cells just set to ∞, plus the state-space tree with B for every node.

## Features

- **Three examples per problem:** pick Example 1, 2 or 3 at the top. Each one shows something different, like going straight to the answer, keeping a node alive or jumping between branches.
- **Steps tab:** a short "what to do" list that highlights the current step, plus the rules box (B and C rules for knapsack, ∞ rules for TSP).
- **Common questions:** steps that usually cause confusion answer the question right there (for example, "Where does the cost come from?").
- **Next preview:** every step shows what comes next.
- **Color coding:**
  - Knapsack: blue = B, purple = C, pink = new node, red = pruned, green = best and answer.
  - TSP: blue = row reduction, green = column reduction, purple = B, pink = cost, black/white = ∞.
- **Pseudocode, Iterations, Table and Code tabs:** follow the pseudocode line by line, jump to any step, see every node in one table, or read a working C++, Java or Python version with the matching lines highlighted.

## Run it

Open `index.html` in a browser. There's nothing to install or build. The fonts load from Google Fonts, and a fallback font is used offline.

**Keyboard shortcuts:** `←` and `→` step through the iterations, and `Space` plays or pauses.

The look and the shared player come from [sort-algorithm-visualizations](https://github.com/windtell-dev/sort-algorithm-visualizations).
