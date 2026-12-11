# Project Requirements Document (PRD): PyDuolearn
**Dance Mat Typing meets Duolingo for Python Syntax Mastery**

---

## 1. Executive Summary & Vision
**PyDuolearn** is a gamified daily Python typing practice web application designed to build syntax muscle memory. By combining the rigorous keystroke repetition of *Dance Mat Typing* (strict blocking error handling) with the habit-forming engagement of *Duolingo* (daily streaks, XP, and progressive skill trees), learners can internalize Python syntax without the friction of a blank-screen editor.

* **Target Audience:** Beginners and intermediate developers looking to build rapid Python muscle memory for functions, loops, conditionals, and data structures.
* **Storage Strategy:** 100% local (browser `localStorage` coupled with a user-supplied local JSON curriculum) — no external server or heavy cloud database required for MVP.
* **Tech Stack for VS Code / Agy Setup:** Node.js, Vite (or Express), HTML5, Tailwind CSS, and Vanilla JavaScript.

---

## 2. Core Features & User Stories

### A. Problem Dataset & Curriculum Management (`problems/*.json`, `merged_problems.json`)
* **User Story:** As a learner, I want typing exercises loaded from real LeetCode problems (either individual files from `problems/*.json` or `merged_problems.json`) so I can practice typing real-world algorithmic Python code.
* **Problem JSON Schema Requirements:**
  Each problem adheres to the following specification:
  - `title` (*string*): Problem title (e.g., "Two Sum").
  - `problem_id` (*string*): Internal problem ID.
  - `frontend_id` (*string*): LeetCode frontend display ID.
  - `difficulty` (*string*): Difficulty level (`Easy`, `Medium`, or `Hard`).
  - `problem_slug` (*string*): URL-friendly slug identifier (e.g., `two-sum`).
  - `topics` (*string[]*): Array of tags/categories (e.g., `["Array", "Hash Table"]`).
  - `description` (*string*): Full problem description and instructions.
  - `examples` (*object[]*): Array of example objects containing:
    - `example_num` (*number*): Index number of the example.
    - `example_text` (*string*): Example input, output, and explanation.
    - `images` (*string[]*): Array of example image URLs if applicable.
  - `constraints` (*string[]*): Array of constraint descriptions.
  - `follow_ups` (*string[]*): Optional follow-up challenge prompts.
  - `hints` (*string[]*): Array of problem-solving hints.
  - `code_snippets` (*Record<string, string>*): Starter code dictionary keyed by language identifier (specifically `python` or `python3` for PyDuolearn exercises, alongside `cpp`, `java`, `javascript`, `typescript`, etc.).
  - `solutions` (*string, optional*): Editorial / solution HTML content if available.
* **Curriculum Ingestion Requirements:**
  * Support loading snippets directly from individual problem JSON files (`problems/{id}-{slug}.json`) or bulk dataset `merged_problems.json`.
  * Extract starter code templates from `code_snippets.python3` (fallback to `code_snippets.python`).
  * Display problem metadata (difficulty badge, topic tags, hints, description, and constraints) alongside the typing area.
  * Allow users to upload or select specific problem files or custom JSON curricula directly into the app interface.

### B. Typing Engine ("Dance Mat" Style)
* **User Story:** As a learner, I want strict error handling so I cannot progress past a typo until I hit the correct key.
* **Requirements:**
  * **Option 1 Strict Blocking:** Keydown event listeners intercept input. Correct keys advance the cursor (turn green); incorrect keys trigger an error shake animation and block advancement until corrected.
  * **Progressive Hint Fading / Toggle:** A toggle switch enables "Guided Mode" (full ghost text preview of upcoming code) vs. "Blind Mode" (pure recall).

### C. Gamification & Local SQL/Storage Loop
* **User Story:** As a learner, I want my daily streak and XP tracked locally so I stay motivated to practice every day.
* **Requirements:**
  * **Daily Streaks:** Tracks consecutive calendar days where at least one exercise is completed, stored in browser `localStorage`.
  * **XP Points:** Awards experience points per completed snippet.
  * **Progress Reset:** Ability to wipe local progress for testing or restarting.

---

## 3. Project Directory Structure (`agy` & `VS Code` Ready)

Set up your local workspace in VS Code with the following structure:

```text
pyduolearn/
├── package.json
├── vite.config.js (or server setup)
├── public/
│   └── curriculum.json
└── src/
    ├── index.html
    ├── style.css
    ├── app.js
    └── storage.js
```

---

## 4. Step-by-Step Execution Plan (`npm start`)

### Step 1: Initialize the Project Workspace
Open your terminal in VS Code and run:
```bash
mkdir pyduolearn
cd pyduolearn
npm init -y
```

### Step 2: Configure `package.json`
Update your `package.json` scripts to support a local dev server (e.g., using Vite or a simple static server like `serve` or `http-server`):
```json
{
  "name": "pyduolearn",
  "version": "1.0.0",
  "description": "Duolingo meets Dance Mat Typing for Python",
  "main": "index.js",
  "scripts": {
    "start": "npx vite",
    "build": "npx vite build"
  },
  "dependencies": {},
  "devDependencies": {
    "vite": "^5.0.0"
  }
}
```

### Step 3: Install Dependencies
```bash
npm install
```

### Step 4: Create the Core Files
1. **`public/curriculum.json`**: Populate with your initial Python modules and lesson snippets.
2. **`src/index.html`**: The single-page interface with Tailwind CSS and FontAwesome CDN links.
3. **`src/app.js`**: The main controller handling the typing engine, event listeners, streak calculation, and local storage persistence.

### Step 5: Run the App
```bash
npm start
```
Open the local development URL provided by Vite in your browser to start typing!