# Codedance (PyDuolearn)

**Dance Mat Typing meets Duolingo for Python Syntax Mastery.**

Codedance (`PyDuolearn`) is a local-first, gamified Python typing practice web app designed to build syntax and algorithm muscle memory. It pairs strict keystroke-by-keystroke typing feedback with a structured Python & DSA curriculum, 2,900+ LeetCode problems, and in-browser Python execution powered by WebAssembly (Pyodide).

---

## Features

- **Dance Mat Typing Engine (Strict Blocking):** Intercepts keystrokes in real time. Correct characters advance the cursor; typos trigger a visual shake and block progress until the right key is pressed. Indentation-aware `Tab` handling supports 4-space Python blocks.
- **Guided vs. Blind Mode:** Toggle between ghost-text previews of upcoming code (Guided Mode) and obscured placeholders for pure syntax recall (Blind Mode).
- **Live Typing HUD:** Tracks real-time WPM, accuracy percentage, error count, and completion progress.
- **Structured 8-Module Curriculum:** 21 curated Python & DSA lessons covering:
  1. Python Fundamentals (variables, branching, ternary expressions)
  2. Lists, Dicts & Comprehensions
  3. Two Pointers & Binary Search
  4. Stacks & Queues
  5. Binary Trees (DFS & BFS)
  6. Graphs (Grid DFS & Adjacency BFS)
  7. Sorting Algorithms & Custom Keys
  8. Recursion & Backtracking
- **LeetCode Practice Library (2,913 Problems):** Search and filter by difficulty (`Easy`, `Medium`, `Hard`) or curated DSA topics (including 80 curated problems with pattern badges, time/space complexity, and interview takeaways).
- **In-Browser Python Execution (Pyodide):** Run the Python snippet directly in the browser console via WebAssembly without needing a backend server.
- **Gamification & Local Persistence:** Daily practice streaks, XP, leveling curve, and best WPM/accuracy per exercise stored in browser `localStorage` (with one-click progress reset).
- **Custom JSON Import:** Paste or load your own curriculum modules or individual problem JSON files directly in the UI.

---

## Tech Stack

- **Frontend:** Vanilla JavaScript (ES Modules), HTML5, [Tailwind CSS v4](https://tailwindcss.com/)
- **Build Tool:** [Vite](https://vite.dev/)
- **Python Runtime:** [Pyodide v0.26](https://pyodide.org/) (WebAssembly)
- **Icons:** Font Awesome 6
- **Containerization:** Multi-stage Docker build (Node 20 Alpine + Nginx Alpine)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended) and npm

### Local Development

```bash
# Install dependencies
npm install

# Start the Vite dev server (http://localhost:5173)
npm run dev
```

### Production Build & Preview

```bash
# Build static assets to dist/
npm run build

# Preview the production build locally
npm run preview
```

### Run with Docker

```bash
# Build the image
docker build -t codedance .

# Run on port 8080
docker run -p 8080:8080 codedance
```

Then open [http://localhost:8080](http://localhost:8080).

---

## Project Structure

```text
Codedance/
├── index.html                  # Main SPA layout and modals
├── src/
│   ├── app.js                  # Application controller, filters, Pyodide runner
│   ├── engine.js               # Strict-blocking Dance Mat typing engine
│   ├── storage.js              # localStorage persistence (XP, streaks, levels)
│   └── style.css               # Tailwind CSS entry & custom animations
├── public/
│   ├── curriculum.json         # 8-module Python & DSA curriculum
│   ├── problems_index.json     # Searchable index of LeetCode problems
│   └── problems/               # Individual problem JSON files
├── Dockerfile                  # Multi-stage Node + Nginx container build
├── nginx.conf                  # Nginx SPA routing and gzip config
├── vite.config.js              # Vite + Tailwind v4 plugin configuration
└── package.json                # Project scripts and dependencies
```

---

## Custom Curriculum / Problem Import

Click the **Import** button in the top navigation bar to paste custom JSON in either format:

- **Curriculum format:** `{ "modules": [{ "id": "...", "title": "...", "lessons": [{ "id": "...", "title": "...", "snippet": "..." }] }] }`
- **Problem format:** `{ "title": "...", "code_snippets": { "python3": "..." } }`
