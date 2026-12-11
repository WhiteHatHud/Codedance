// Dance Mat Typing Engine for Python Syntax
// Features: Strict-blocking input, Guided vs Blind mode, indentation awareness, real-time WPM/Accuracy

export class TypingEngine {
  constructor(options = {}) {
    this.container = options.container; // DOM container for code display
    this.targetCode = '';
    this.currentIndex = 0;
    this.startTime = null;
    this.endTime = null;
    this.errorsCount = 0;
    this.totalKeypresses = 0;
    this.blindMode = !!options.blindMode;
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onError = options.onError || (() => {});
    this.active = false;

    this.handleKeyDown = this.handleKeyDown.bind(this);
  }

  loadCode(code) {
    // Normalize newlines and trailing whitespace
    this.targetCode = code.replace(/\r\n/g, '\n').trimEnd();
    this.currentIndex = 0;
    this.startTime = null;
    this.endTime = null;
    this.errorsCount = 0;
    this.totalKeypresses = 0;
    this.active = true;
    this.render();
  }

  setBlindMode(enabled) {
    this.blindMode = enabled;
    this.render();
  }

  startListening() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keydown', this.handleKeyDown);
  }

  stopListening() {
    window.removeEventListener('keydown', this.handleKeyDown);
    this.active = false;
  }

  handleKeyDown(e) {
    if (!this.active || this.currentIndex >= this.targetCode.length) return;

    // Ignore modifiers and control keys
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      return;
    }

    // Prevent default browser scrolling or navigation
    if (e.key === 'Tab' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
    }

    if (!this.startTime) {
      this.startTime = performance.now();
    }

    this.totalKeypresses++;
    const expectedChar = this.targetCode[this.currentIndex];

    // Handle Tab key: match 4 spaces or single tab character
    if (e.key === 'Tab') {
      if (expectedChar === '\t') {
        this.advanceSuccess();
        return;
      }
      // If code uses 4 spaces for indent, let Tab advance 4 spaces (or remaining spaces in indentation block)
      if (this.targetCode.slice(this.currentIndex, this.currentIndex + 4) === '    ') {
        this.currentIndex += 4;
        this.onProgress(this.getMetrics());
        this.render();
        this.checkFinished();
        return;
      }
      if (expectedChar === ' ') {
        this.advanceSuccess();
        return;
      }
      this.triggerError();
      return;
    }

    // Handle Enter / Return key
    if (e.key === 'Enter') {
      if (expectedChar === '\n') {
        this.advanceSuccess();
        // Auto-skip leading whitespace if configured, or let the user type indents.
        // In Dance Mat style, learners learn indenting! We match next chars.
        return;
      }
      this.triggerError();
      return;
    }

    // Normal characters comparison
    if (e.key === expectedChar) {
      this.advanceSuccess();
    } else {
      this.triggerError();
    }
  }

  advanceSuccess() {
    this.currentIndex++;
    this.onProgress(this.getMetrics());
    this.render();
    this.checkFinished();
  }

  triggerError() {
    this.errorsCount++;
    this.onError({
      expected: this.targetCode[this.currentIndex],
      index: this.currentIndex
    });
    this.render(true);
  }

  checkFinished() {
    if (this.currentIndex >= this.targetCode.length) {
      this.endTime = performance.now();
      this.active = false;
      window.removeEventListener('keydown', this.handleKeyDown);
      this.onComplete(this.getMetrics());
    }
  }

  getMetrics() {
    const elapsedSeconds = this.startTime
      ? ((this.endTime || performance.now()) - this.startTime) / 1000
      : 0;
    const elapsedMinutes = elapsedSeconds / 60;

    // Standard formula: (all correct chars / 5) / minutes
    const wordsTyped = this.currentIndex / 5;
    const wpm = elapsedMinutes > 0 ? Math.round(wordsTyped / elapsedMinutes) : 0;
    const accuracy = this.totalKeypresses > 0
      ? Math.max(0, Math.round(((this.totalKeypresses - this.errorsCount) / this.totalKeypresses) * 100))
      : 100;
    const progress = this.targetCode.length > 0
      ? Math.round((this.currentIndex / this.targetCode.length) * 100)
      : 0;

    return {
      wpm,
      accuracy,
      progress,
      errorsCount: this.errorsCount,
      completedChars: this.currentIndex,
      totalChars: this.targetCode.length,
      elapsedSeconds: Math.round(elapsedSeconds)
    };
  }

  render(hasError = false) {
    if (!this.container) return;

    const completed = this.targetCode.slice(0, this.currentIndex);
    const currentChar = this.targetCode[this.currentIndex] || '';
    const upcoming = this.targetCode.slice(this.currentIndex + 1);

    // Build markup
    let html = '<div class="typing-code-display font-mono text-base leading-relaxed select-none">';

    // Render completed text
    if (completed.length > 0) {
      html += `<span class="text-emerald-400 font-semibold">${this.escapeHtml(completed)}</span>`;
    }

    // Render current active character / cursor
    if (this.currentIndex < this.targetCode.length) {
      const displayCurrent = currentChar === '\n' ? '↵\n' : (currentChar === ' ' ? '·' : currentChar);
      const cursorClasses = hasError
        ? 'bg-rose-500 text-white animate-shake ring-2 ring-rose-400 rounded-sm'
        : 'bg-amber-400 text-slate-950 animate-pulse font-bold rounded-sm';

      html += `<span class="cursor-char px-0.5 inline-block ${cursorClasses}">${this.escapeHtml(displayCurrent)}</span>`;
    }

    // Render upcoming ghost text or blind obscured text
    if (upcoming.length > 0) {
      if (this.blindMode) {
        // Blind mode obscures upcoming code into subtle dots or placeholders
        const obscured = upcoming.replace(/[^\n]/g, '·');
        html += `<span class="text-slate-600 opacity-40">${this.escapeHtml(obscured)}</span>`;
      } else {
        html += `<span class="text-slate-500 opacity-60">${this.escapeHtml(upcoming)}</span>`;
      }
    }

    html += '</div>';
    this.container.innerHTML = html;

    // Scroll active cursor into view if overflowed
    const cursorEl = this.container.querySelector('.cursor-char');
    if (cursorEl) {
      cursorEl.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
