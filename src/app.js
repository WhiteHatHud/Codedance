import { StorageManager } from './storage.js';
import { TypingEngine } from './engine.js';

class PyDuoLearnApp {
  constructor() {
    this.curriculum = null;
    this.problemsIndex = [];
    this.activeExercise = null;
    this.activeTab = 'curriculum'; // 'curriculum' or 'leetcode'
    this.activeDifficultyFilter = 'all';
    this.activeTopicFilter = 'all';
    this.searchQuery = '';

    // DOM Elements
    this.streakCountEl = document.getElementById('streak-count');
    this.xpCountEl = document.getElementById('xp-count');
    this.levelLabelEl = document.getElementById('level-label');
    this.levelPercentEl = document.getElementById('level-percent');
    this.levelProgressBarEl = document.getElementById('level-progress-bar');

    this.tabCurriculumBtn = document.getElementById('tab-curriculum');
    this.tabLeetcodeBtn = document.getElementById('tab-leetcode');
    this.filterBar = document.getElementById('filter-bar');
    this.sidebarList = document.getElementById('sidebar-list');
    this.problemSearchInput = document.getElementById('problem-search');
    this.curatedTopicFilter = document.getElementById('curated-topic-filter');
    this.diffFilters = document.querySelectorAll('.diff-filter');

    this.activeBadge = document.getElementById('active-badge');
    this.activeTopics = document.getElementById('active-topics');
    this.activeTitle = document.getElementById('active-title');
    this.codeFileName = document.getElementById('code-file-name');

    this.hudWpm = document.getElementById('hud-wpm');
    this.hudAccuracy = document.getElementById('hud-accuracy');
    this.hudErrors = document.getElementById('hud-errors');
    this.hudProgressBar = document.getElementById('hud-progress-bar');
    this.hudProgressText = document.getElementById('hud-progress-text');

    // Concept / Interview Explanation Elements
    this.conceptPanel = document.getElementById('concept-panel');
    this.conceptToggleBtn = document.getElementById('concept-toggle-btn');
    this.conceptPatternBadge = document.getElementById('concept-pattern-badge');
    this.conceptChevron = document.getElementById('concept-chevron');
    this.conceptBody = document.getElementById('concept-body');
    this.conceptComplexityBar = document.getElementById('concept-complexity-bar');
    this.conceptTimeBadge = document.getElementById('concept-time-badge');
    this.conceptTimeVal = document.getElementById('concept-time-val');
    this.conceptSpaceBadge = document.getElementById('concept-space-badge');
    this.conceptSpaceVal = document.getElementById('concept-space-val');
    this.conceptSummary = document.getElementById('concept-summary');
    this.conceptTakeawaysContainer = document.getElementById('concept-takeaways-container');
    this.conceptTakeawaysList = document.getElementById('concept-takeaways-list');
    this.isConceptCollapsed = false;

    this.problemDesc = document.getElementById('problem-desc');
    this.problemConstraintsContainer = document.getElementById('problem-constraints-container');
    this.problemConstraints = document.getElementById('problem-constraints');
    this.problemHintsContainer = document.getElementById('problem-hints-container');
    this.btnToggleHint = document.getElementById('btn-toggle-hint');
    this.problemHintsContent = document.getElementById('problem-hints-content');

    this.typingContainer = document.getElementById('typing-container');
    this.toggleBlind = document.getElementById('toggle-blind');
    this.btnRestart = document.getElementById('btn-restart');

    // Console & Pyodide Execution Elements
    this.consoleDrawer = document.getElementById('console-drawer');
    this.consoleOutput = document.getElementById('console-output');
    this.pyodideStatus = document.getElementById('pyodide-status');
    this.btnRunCode = document.getElementById('btn-run-code');
    this.btnClearConsole = document.getElementById('btn-clear-console');
    this.pyodide = null;
    this.isPyodideLoading = false;

    // Modals
    this.completedModal = document.getElementById('completed-modal');
    this.modalWpm = document.getElementById('modal-wpm');
    this.modalAccuracy = document.getElementById('modal-accuracy');
    this.modalXp = document.getElementById('modal-xp');
    this.modalBtnRetry = document.getElementById('modal-btn-retry');
    this.modalBtnNext = document.getElementById('modal-btn-next');

    this.importModal = document.getElementById('import-modal');
    this.btnCustomCurriculum = document.getElementById('btn-custom-curriculum');
    this.importModalClose = document.getElementById('import-modal-close');
    this.importBtnCancel = document.getElementById('import-btn-cancel');
    this.importBtnLoad = document.getElementById('import-btn-load');
    this.importJsonInput = document.getElementById('import-json-input');

    this.btnResetProgress = document.getElementById('btn-reset-progress');

    // Typing engine initialization
    this.engine = new TypingEngine({
      container: this.typingContainer,
      blindMode: false,
      onProgress: (metrics) => this.updateHUD(metrics),
      onComplete: (metrics) => this.handleExerciseCompleted(metrics),
      onError: () => this.handleTypo()
    });

    this.init();
  }

  async init() {
    this.bindEvents();
    this.updateUserStatsDisplay();

    // Load curriculum & problems index
    await Promise.all([
      this.loadCurriculum(),
      this.loadProblemsIndex()
    ]);

    // Select first curriculum lesson by default
    if (this.curriculum && this.curriculum.modules && this.curriculum.modules[0]?.lessons[0]) {
      this.loadExercise(this.curriculum.modules[0].lessons[0], 'curriculum');
    }

    // Initialize Pyodide WebAssembly runtime in background
    this.initPyodide();
  }

  async initPyodide() {
    if (this.pyodide || this.isPyodideLoading) return;
    this.isPyodideLoading = true;

    try {
      if (typeof window.loadPyodide === 'function') {
        this.pyodide = await window.loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.0/full/'
        });
        if (this.pyodideStatus) {
          this.pyodideStatus.innerHTML = `
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
            Python 3.12 Ready
          `;
          this.pyodideStatus.classList.replace('text-slate-400', 'text-emerald-400');
        }
        if (this.btnRunCode) {
          this.btnRunCode.disabled = false;
        }
      } else {
        throw new Error('Pyodide script not loaded on window');
      }
    } catch (err) {
      console.warn('Pyodide loading error:', err);
      if (this.pyodideStatus) {
        this.pyodideStatus.innerHTML = `
          <span class="w-1.5 h-1.5 rounded-full bg-rose-400 inline-block"></span>
          Runtime Offline
        `;
        this.pyodideStatus.classList.replace('text-slate-400', 'text-rose-400');
      }
    } finally {
      this.isPyodideLoading = false;
    }
  }

  bindEvents() {
    // Tab switching
    this.tabCurriculumBtn.addEventListener('click', () => this.switchTab('curriculum'));
    this.tabLeetcodeBtn.addEventListener('click', () => this.switchTab('leetcode'));

    // Search and filter
    this.problemSearchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.toLowerCase().trim();
      this.renderSidebar();
    });

    if (this.curatedTopicFilter) {
      this.curatedTopicFilter.addEventListener('change', (e) => {
        this.activeTopicFilter = e.target.value;
        this.renderSidebar();
      });
    }

    this.diffFilters.forEach(btn => {
      btn.addEventListener('click', () => {
        this.diffFilters.forEach(b => b.classList.remove('bg-slate-700', 'font-bold'));
        btn.classList.add('bg-slate-700', 'font-bold');
        this.activeDifficultyFilter = btn.dataset.diff;
        this.renderSidebar();
      });
    });

    // Blind mode toggle
    this.toggleBlind.addEventListener('change', (e) => {
      this.engine.setBlindMode(e.target.checked);
    });

    // Restart button
    this.btnRestart.addEventListener('click', () => {
      if (this.activeExercise) {
        this.startExercise(this.activeExercise);
      }
    });

    // Escape key shortcut to restart
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.completedModal.classList.contains('flex')) {
        if (this.activeExercise) {
          this.startExercise(this.activeExercise);
        }
      }
    });

    // Hint toggle
    this.btnToggleHint.addEventListener('click', () => {
      this.problemHintsContent.classList.toggle('hidden');
    });

    // Concept / Interview Explanation toggle
    if (this.conceptToggleBtn) {
      this.conceptToggleBtn.addEventListener('click', () => {
        this.isConceptCollapsed = !this.isConceptCollapsed;
        if (this.isConceptCollapsed) {
          this.conceptBody.classList.add('hidden');
          this.conceptChevron.classList.add('-rotate-90');
        } else {
          this.conceptBody.classList.remove('hidden');
          this.conceptChevron.classList.remove('-rotate-90');
        }
      });
    }

    // Modal buttons
    this.modalBtnRetry.addEventListener('click', () => {
      this.completedModal.classList.add('hidden');
      this.completedModal.classList.remove('flex');
      if (this.activeExercise) {
        this.startExercise(this.activeExercise);
      }
    });

    this.modalBtnNext.addEventListener('click', () => {
      this.completedModal.classList.add('hidden');
      this.completedModal.classList.remove('flex');
      this.advanceToNextExercise();
    });

    // Import modal handlers
    this.btnCustomCurriculum.addEventListener('click', () => {
      this.importModal.classList.remove('hidden');
      this.importModal.classList.add('flex');
    });

    const closeImport = () => {
      this.importModal.classList.add('hidden');
      this.importModal.classList.remove('flex');
    };
    this.importModalClose.addEventListener('click', closeImport);
    this.importBtnCancel.addEventListener('click', closeImport);

    this.importBtnLoad.addEventListener('click', () => {
      this.handleCustomImport();
      closeImport();
    });

    // Reset progress
    this.btnResetProgress.addEventListener('click', () => {
      if (confirm('Are you sure you want to reset your streak and XP stats?')) {
        StorageManager.resetProgress();
        this.updateUserStatsDisplay();
        this.renderSidebar();
      }
    });

    // Console controls
    if (this.btnRunCode) {
      this.btnRunCode.addEventListener('click', () => {
        this.runCurrentCode();
      });
    }

    if (this.btnClearConsole) {
      this.btnClearConsole.addEventListener('click', () => {
        this.consoleOutput.innerHTML = '<span class="text-slate-500 italic">Console cleared. Click "Run Code" or complete an exercise to re-run.</span>';
      });
    }
  }

  async loadCurriculum() {
    try {
      const res = await fetch('/curriculum.json');
      this.curriculum = await res.json();
      this.renderSidebar();
    } catch (e) {
      console.error('Failed to load curriculum.json:', e);
    }
  }

  async loadProblemsIndex() {
    try {
      const res = await fetch('/problems_index.json');
      this.problemsIndex = await res.json();
      document.getElementById('leetcode-total').textContent = this.problemsIndex.length.toLocaleString();
    } catch (e) {
      console.error('Failed to load problems_index.json:', e);
    }
  }

  switchTab(tab) {
    this.activeTab = tab;
    if (tab === 'curriculum') {
      this.tabCurriculumBtn.classList.add('border-emerald-500', 'text-emerald-400', 'font-semibold');
      this.tabCurriculumBtn.classList.remove('border-transparent', 'text-slate-400');
      this.tabLeetcodeBtn.classList.remove('border-emerald-500', 'text-emerald-400', 'font-semibold');
      this.tabLeetcodeBtn.classList.add('border-transparent', 'text-slate-400');
      this.filterBar.classList.add('hidden');
      this.filterBar.classList.remove('flex');
    } else {
      this.tabLeetcodeBtn.classList.add('border-emerald-500', 'text-emerald-400', 'font-semibold');
      this.tabLeetcodeBtn.classList.remove('border-transparent', 'text-slate-400');
      this.tabCurriculumBtn.classList.remove('border-emerald-500', 'text-emerald-400', 'font-semibold');
      this.tabCurriculumBtn.classList.add('border-transparent', 'text-slate-400');
      this.filterBar.classList.remove('hidden');
      this.filterBar.classList.add('flex');
    }
    this.renderSidebar();
  }

  renderSidebar() {
    this.sidebarList.innerHTML = '';
    const completed = StorageManager.getCompletedLessons();

    if (this.activeTab === 'curriculum') {
      if (!this.curriculum || !this.curriculum.modules) return;

      this.curriculum.modules.forEach(mod => {
        const modHeader = document.createElement('div');
        modHeader.className = 'pt-2 pb-1 text-xs font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider';
        modHeader.innerHTML = `<span>${mod.icon || '📘'}</span> <span>${mod.title}</span>`;
        this.sidebarList.appendChild(modHeader);

        mod.lessons.forEach(lesson => {
          const isDone = !!completed[lesson.id];
          const isActive = this.activeExercise?.id === lesson.id;

          const item = document.createElement('div');
          item.className = `p-2.5 rounded-xl cursor-pointer text-xs border transition flex items-center justify-between ${
            isActive
              ? 'bg-emerald-950/40 border-emerald-500/50 text-white shadow-sm'
              : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`;

          item.innerHTML = `
            <div class="flex items-center gap-2.5 truncate">
              <span class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                isDone ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'bg-slate-800 text-slate-500'
              }">
                ${isDone ? '✓' : '•'}
              </span>
              <span class="truncate font-medium">${lesson.title}</span>
            </div>
            <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">+${lesson.xp}xp</span>
          `;

          item.addEventListener('click', () => {
            this.loadExercise(lesson, 'curriculum');
          });

          this.sidebarList.appendChild(item);
        });
      });
    } else {
      // LeetCode Problem Browser
      let filtered = this.problemsIndex;

      if (this.activeDifficultyFilter !== 'all') {
        filtered = filtered.filter(p => p.difficulty.toLowerCase() === this.activeDifficultyFilter.toLowerCase());
      }

      if (this.activeTopicFilter !== 'all') {
        if (this.activeTopicFilter === 'curated') {
          filtered = filtered.filter(p => p.has_explanation || p.module_topic);
        } else {
          filtered = filtered.filter(p => p.module_topic === this.activeTopicFilter);
        }
      }

      if (this.searchQuery) {
        filtered = filtered.filter(p =>
          p.title.toLowerCase().includes(this.searchQuery) ||
          p.id.includes(this.searchQuery) ||
          (p.module_topic && p.module_topic.toLowerCase().includes(this.searchQuery)) ||
          p.topics.some(t => t.toLowerCase().includes(this.searchQuery))
        );
      }

      // Display up to 100 items for snappy responsiveness
      const displayBatch = filtered.slice(0, 100);

      if (displayBatch.length === 0) {
        this.sidebarList.innerHTML = `<div class="p-4 text-center text-xs text-slate-500">No matching problems found</div>`;
        return;
      }

      displayBatch.forEach(prob => {
        const isDone = !!completed[`lc_${prob.id}`];
        const isActive = this.activeExercise?.id === `lc_${prob.id}`;

        const diffColor = prob.difficulty === 'Easy'
          ? 'text-emerald-400 border-emerald-500/20 bg-emerald-500/10'
          : prob.difficulty === 'Medium'
            ? 'text-amber-400 border-amber-500/20 bg-amber-500/10'
            : 'text-rose-400 border-rose-500/20 bg-rose-500/10';

        const item = document.createElement('div');
        item.className = `p-2.5 rounded-xl cursor-pointer text-xs border transition flex items-center justify-between gap-2 ${
          isActive
            ? 'bg-emerald-950/40 border-emerald-500/50 text-white shadow-sm'
            : 'bg-slate-900/60 border-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
        }`;

        item.innerHTML = `
          <div class="flex items-center gap-2 truncate flex-1 min-w-0">
            <span class="w-4 h-4 shrink-0 rounded-full flex items-center justify-center text-[10px] ${
              isDone ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'text-slate-500 font-mono'
            }">
              ${isDone ? '✓' : prob.id}
            </span>
            <span class="truncate font-medium">${prob.title}</span>
            ${prob.module_topic ? `
              <span class="shrink-0 text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium" title="Curated topic: ${prob.module_topic}">
                💡 ${prob.module_topic}
              </span>
            ` : (prob.has_explanation ? `
              <span class="shrink-0 text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium" title="Has interview explanation">
                💡 Concept
              </span>
            ` : '')}
          </div>
          <span class="shrink-0 text-[10px] px-1.5 py-0.5 rounded border font-medium ${diffColor}">${prob.difficulty}</span>
        `;

        item.addEventListener('click', async () => {
          await this.loadLeetCodeProblem(prob);
        });

        this.sidebarList.appendChild(item);
      });
    }
  }

  async loadLeetCodeProblem(prob) {
    try {
      const res = await fetch(`/problems/${prob.file}`);
      const data = await res.json();

      const pySnippet = data.code_snippets?.python3 || data.code_snippets?.python || '';
      if (!pySnippet) {
        alert('This problem does not contain a Python code snippet.');
        return;
      }

      const exercise = {
        id: `lc_${prob.id}`,
        title: `${prob.id}. ${data.title}`,
        category: data.difficulty,
        xp: prob.difficulty === 'Easy' ? 30 : prob.difficulty === 'Medium' ? 50 : 80,
        snippet: pySnippet,
        description: data.description,
        constraints: data.constraints || [],
        hints: data.hints || [],
        topics: data.topics || [],
        module_topic: data.module_topic || null,
        concept_explanation: data.concept_explanation || null,
        isLeetCode: true
      };

      this.loadExercise(exercise, 'leetcode');
    } catch (e) {
      console.error('Failed to load problem file:', e);
    }
  }

  loadExercise(exercise, source) {
    this.activeExercise = exercise;
    this.activeTitle.textContent = exercise.title;
    this.codeFileName.textContent = exercise.isLeetCode ? `${exercise.id}.py` : 'lesson.py';

    if (exercise.isLeetCode) {
      this.activeBadge.textContent = exercise.category;
      this.activeBadge.className = `px-2 py-0.5 rounded text-xs font-semibold border ${
        exercise.category === 'Easy'
          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
          : exercise.category === 'Medium'
            ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
            : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
      }`;
      const topicPrefix = exercise.module_topic ? `[${exercise.module_topic}] ` : '';
      this.activeTopics.textContent = exercise.topics ? `• ${topicPrefix}${exercise.topics.slice(0, 3).join(', ')}` : (exercise.module_topic ? `• ${exercise.module_topic}` : '');
    } else {
      this.activeBadge.textContent = 'Curriculum';
      this.activeBadge.className = 'px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
      this.activeTopics.textContent = exercise.category ? `• ${exercise.category}` : '';
    }

    // Problem Description
    this.problemDesc.innerHTML = exercise.description || 'Type the Python code snippet strictly to build your syntax muscle memory.';

    // Constraints
    if (exercise.constraints && exercise.constraints.length > 0) {
      this.problemConstraintsContainer.classList.remove('hidden');
      this.problemConstraints.innerHTML = exercise.constraints.map(c => `<li>${c}</li>`).join('');
    } else {
      this.problemConstraintsContainer.classList.add('hidden');
    }

    // Hints
    if (exercise.hints && exercise.hints.length > 0) {
      this.problemHintsContainer.classList.remove('hidden');
      this.problemHintsContent.classList.add('hidden');
      this.problemHintsContent.innerHTML = exercise.hints.map((h, i) => `<div class="mb-1.5"><strong>Hint ${i+1}:</strong> ${h}</div>`).join('');
    } else {
      this.problemHintsContainer.classList.add('hidden');
    }

    // Interview Explanation & Complexity (concept or concept_explanation)
    this.renderConceptExplanation(exercise);

    this.startExercise(exercise);
    this.renderSidebar();
  }

  renderConceptExplanation(exercise) {
    if (!this.conceptPanel) return;

    // Check for either curriculum concept or leetcode concept_explanation
    const concept = exercise.concept || exercise.concept_explanation;

    if (!concept) {
      // Gracefully hide when not present
      this.conceptPanel.classList.add('hidden');
      return;
    }

    // Determine values safely
    const summary = concept.summary || concept.intuition || '';
    const pattern = concept.concept || null;
    const timeComplexity = concept.time_complexity || null;
    const spaceComplexity = concept.space_complexity || null;
    const takeaways = Array.isArray(concept.key_takeaways) ? concept.key_takeaways : [];

    // If completely empty object, hide
    if (!summary && !pattern && !timeComplexity && !spaceComplexity && takeaways.length === 0) {
      this.conceptPanel.classList.add('hidden');
      return;
    }

    // Pattern Badge (e.g. "Pattern Name" in LeetCode)
    if (pattern) {
      this.conceptPatternBadge.textContent = pattern;
      this.conceptPatternBadge.classList.remove('hidden');
    } else {
      this.conceptPatternBadge.classList.add('hidden');
    }

    // Time / Space Complexity Badges
    let hasComplexity = false;
    if (timeComplexity) {
      this.conceptTimeVal.textContent = timeComplexity;
      this.conceptTimeBadge.classList.remove('hidden');
      this.conceptTimeBadge.classList.add('flex');
      hasComplexity = true;
    } else {
      this.conceptTimeBadge.classList.add('hidden');
      this.conceptTimeBadge.classList.remove('flex');
    }

    if (spaceComplexity) {
      this.conceptSpaceVal.textContent = spaceComplexity;
      this.conceptSpaceBadge.classList.remove('hidden');
      this.conceptSpaceBadge.classList.add('flex');
      hasComplexity = true;
    } else {
      this.conceptSpaceBadge.classList.add('hidden');
      this.conceptSpaceBadge.classList.remove('flex');
    }

    if (hasComplexity) {
      this.conceptComplexityBar.classList.remove('hidden');
      this.conceptComplexityBar.classList.add('flex');
    } else {
      this.conceptComplexityBar.classList.add('hidden');
      this.conceptComplexityBar.classList.remove('flex');
    }

    // Summary / Intuition
    if (summary) {
      this.conceptSummary.textContent = summary;
      this.conceptSummary.parentElement.classList.remove('hidden');
    } else {
      this.conceptSummary.parentElement.classList.add('hidden');
    }

    // Key Takeaways List
    if (takeaways.length > 0) {
      this.conceptTakeawaysList.innerHTML = takeaways
        .map(t => `<li class="flex items-start gap-2"><span class="text-emerald-400 font-bold leading-none mt-1">•</span><span class="leading-relaxed">${t}</span></li>`)
        .join('');
      this.conceptTakeawaysContainer.classList.remove('hidden');
    } else {
      this.conceptTakeawaysContainer.classList.add('hidden');
    }

    // Ensure body is visible (or respects collapse state)
    if (this.isConceptCollapsed) {
      this.conceptBody.classList.add('hidden');
      this.conceptChevron.classList.add('-rotate-90');
    } else {
      this.conceptBody.classList.remove('hidden');
      this.conceptChevron.classList.remove('-rotate-90');
    }

    // Show panel
    this.conceptPanel.classList.remove('hidden');
  }

  startExercise(exercise) {
    // Reset HUD
    this.hudWpm.textContent = '0';
    this.hudAccuracy.textContent = '100%';
    this.hudErrors.textContent = '0';
    this.hudProgressBar.style.width = '0%';
    this.hudProgressText.textContent = '0%';

    // Reset console output placeholder
    if (this.consoleOutput) {
      this.consoleOutput.innerHTML = '<span class="text-slate-500 italic">Type and complete the code above to execute and inspect real output...</span>';
    }

    this.engine.loadCode(exercise.snippet);
    this.engine.startListening();
  }

  async runCurrentCode() {
    if (!this.activeExercise || !this.consoleOutput) return;

    if (!this.pyodide) {
      this.consoleOutput.innerHTML = '<span class="text-amber-400">⏳ Python runtime is initializing, please try again in a moment...</span>';
      await this.initPyodide();
      if (!this.pyodide) {
        this.consoleOutput.innerHTML = '<span class="text-rose-400">❌ Python runtime could not be loaded. Check your internet connection.</span>';
        return;
      }
    }

    const codeToRun = this.activeExercise.snippet;
    this.consoleOutput.innerHTML = '<span class="text-emerald-400/80 animate-pulse">Running Python script in WebAssembly...</span>';

    try {
      // Capture stdout and stderr
      let stdoutBuffer = [];
      let stderrBuffer = [];
      this.pyodide.setStdout({ batched: (str) => stdoutBuffer.push(str) });
      this.pyodide.setStderr({ batched: (str) => stderrBuffer.push(str) });

      // Build execution script with optional test harness for classes/functions
      let script = `
import sys
# Clean up globals between runs if desired
${codeToRun}
`;
      // If code defines a class or function without top-level print, try running a quick test case if it's Two Sum or similar
      const result = await this.pyodide.runPythonAsync(script);

      let outputHtml = '';
      if (stdoutBuffer.length > 0) {
        const out = stdoutBuffer.join('\n').trim();
        outputHtml += `<span class="text-emerald-300">${this.escapeHtml(out)}</span>`;
      }
      if (stderrBuffer.length > 0) {
        const err = stderrBuffer.join('\n').trim();
        outputHtml += (outputHtml ? '\n' : '') + `<span class="text-rose-400">${this.escapeHtml(err)}</span>`;
      }
      if (result !== undefined && result !== null && String(result) !== 'None') {
        outputHtml += (outputHtml ? '\n' : '') + `<span class="text-teal-300 font-semibold">Return Value: ${this.escapeHtml(String(result))}</span>`;
      }

      if (!outputHtml) {
        outputHtml = '<span class="text-slate-400">Code executed successfully with code 0 (no print statements or return values).</span>';
      }

      this.consoleOutput.innerHTML = outputHtml;
      this.consoleOutput.scrollTop = this.consoleOutput.scrollHeight;
    } catch (err) {
      this.consoleOutput.innerHTML = `<span class="text-rose-400 font-mono">Traceback (most recent call last):\n${this.escapeHtml(err.message || String(err))}</span>`;
      this.consoleOutput.scrollTop = this.consoleOutput.scrollHeight;
    }
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  updateHUD(metrics) {
    this.hudWpm.textContent = metrics.wpm;
    this.hudAccuracy.textContent = `${metrics.accuracy}%`;
    this.hudErrors.textContent = metrics.errorsCount;
    this.hudProgressBar.style.width = `${metrics.progress}%`;
    this.hudProgressText.textContent = `${metrics.progress}%`;
  }

  handleTypo() {
    // Animate errors HUD counter
    this.hudErrors.classList.add('scale-125');
    setTimeout(() => this.hudErrors.classList.remove('scale-125'), 150);
  }

  handleExerciseCompleted(metrics) {
    const gainedXp = this.activeExercise.xp || 25;
    const stats = StorageManager.markCompleted(this.activeExercise.id, {
      title: this.activeExercise.title,
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      xp: gainedXp
    });

    this.updateUserStatsDisplay();
    this.renderSidebar();

    // Auto-run the code in Python console upon completion
    this.runCurrentCode();

    // Show completion trophy modal
    this.modalWpm.textContent = metrics.wpm;
    this.modalAccuracy.textContent = `${metrics.accuracy}%`;
    this.modalXp.textContent = `+${gainedXp}`;

    this.completedModal.classList.remove('hidden');
    this.completedModal.classList.add('flex');
  }

  advanceToNextExercise() {
    if (!this.curriculum || !this.curriculum.modules) return;

    if (this.activeTab === 'curriculum') {
      const allLessons = this.curriculum.modules.flatMap(m => m.lessons);
      const currentIndex = allLessons.findIndex(l => l.id === this.activeExercise.id);
      if (currentIndex >= 0 && currentIndex < allLessons.length - 1) {
        this.loadExercise(allLessons[currentIndex + 1], 'curriculum');
      } else {
        alert('🎉 Congratulations! You have finished all current curriculum lessons!');
      }
    } else {
      const currentIndex = this.problemsIndex.findIndex(p => `lc_${p.id}` === this.activeExercise.id);
      if (currentIndex >= 0 && currentIndex < this.problemsIndex.length - 1) {
        this.loadLeetCodeProblem(this.problemsIndex[currentIndex + 1]);
      }
    }
  }

  updateUserStatsDisplay() {
    const stats = StorageManager.getStats();
    this.streakCountEl.textContent = stats.streak || 0;
    this.xpCountEl.textContent = (stats.xp || 0).toLocaleString();

    const levelInfo = StorageManager.getLevel(stats.xp || 0);
    this.levelLabelEl.textContent = `Lvl ${levelInfo.level}`;
    this.levelPercentEl.textContent = `${levelInfo.progress}%`;
    this.levelProgressBarEl.style.width = `${levelInfo.progress}%`;
  }

  handleCustomImport() {
    const text = this.importJsonInput.value.trim();
    if (!text) return;

    try {
      const data = JSON.parse(text);

      if (data.modules && Array.isArray(data.modules)) {
        // Full curriculum
        this.curriculum = data;
        StorageManager.saveCustomCurriculum(data);
        this.switchTab('curriculum');
        if (data.modules[0]?.lessons[0]) {
          this.loadExercise(data.modules[0].lessons[0], 'curriculum');
        }
      } else if (data.code_snippets || data.snippet) {
        // Single custom problem JSON
        const pySnippet = data.snippet || data.code_snippets?.python3 || data.code_snippets?.python || '';
        const customExercise = {
          id: `custom_${Date.now()}`,
          title: data.title || 'Custom Exercise',
          category: data.difficulty || 'Custom',
          xp: 30,
          snippet: pySnippet,
          description: data.description || 'Custom user-provided problem snippet.',
          constraints: data.constraints || [],
          hints: data.hints || [],
          topics: data.topics || ['Custom'],
          concept: data.concept || null,
          concept_explanation: data.concept_explanation || null
        };
        this.loadExercise(customExercise, 'custom');
      } else {
        alert('Unrecognized JSON format. Provide either a curriculum with modules or a problem with code_snippets.');
      }
    } catch (e) {
      alert(`Invalid JSON: ${e.message}`);
    }
  }
}

// Start application on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  new PyDuoLearnApp();
});
