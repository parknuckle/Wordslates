// Wordslates - Level 1: Circus.
// Engine and level content are separate: to add a level, add a LEVEL-like object.

const CONFIG = {
  scorePerLetter: 50,
  themeBonus: 1000,
  hintsStart: 3,
  hintsFromTheme: 3,
  maxGuesses: 6,
  trayMax: 10,
  starThresholds: [1200, 2250, 3200],
  saveKey: "wordslates.level1.v1",
  rewardMs: 1700,
};

const LEVEL = {
  id: "circus",
  name: "Circus",
  theme: "CIRCUS",
  // reward: temporary placeholder art. Swap each one for a real asset later.
  words: [
    { answer: "TENT", reward: "⛺", label: "Tent" },
    { answer: "CLOWN", reward: "🤡", label: "Clown" },
    { answer: "ELEPHANT", reward: "🐘", label: "Baby elephant" },
    { answer: "ACROBAT", reward: "🤸", label: "Acrobat" },
    { answer: "LION", reward: "🦁", label: "Lion" },
    { answer: "POPCORN", reward: "🍿", label: "Popcorn cart" },
    { answer: "RINGMASTER", reward: "🎩", label: "Ringmaster" },
  ],
};

const el = {
  board: document.getElementById("board"),
  checklist: document.getElementById("checklist"),
  theme: document.getElementById("theme"),
  themeInput: document.getElementById("theme-input"),
  themeGuess: document.getElementById("theme-guess"),
  themeNote: document.getElementById("theme-note"),
  score: document.getElementById("score"),
  stars: document.getElementById("stars"),
  chest: document.getElementById("chest"),
  reveal: document.getElementById("reveal"),
  controls: document.querySelector(".controls"),
  tray: document.getElementById("tray"),
  trayHint: document.getElementById("tray-hint"),
  hint: document.getElementById("hint"),
  hintCount: document.getElementById("hint-count"),
  submit: document.getElementById("submit"),
  message: document.getElementById("message"),
  restart: document.getElementById("restart"),
  finale: document.getElementById("finale"),
  finaleText: document.getElementById("finale-text"),
  finaleNote: document.getElementById("finale-note"),
  nextLevel: document.getElementById("next-level"),
  replay: document.getElementById("replay"),
};

function freshState() {
  return {
    v: 1,
    selected: null,
    tray: "",
    score: 0,
    hints: CONFIG.hintsStart,
    themeRevealed: false,
    attemptGate: 0,
    complete: false,
    rows: LEVEL.words.map(() => ({
      guess: null,
      marks: null,
      given: [],
      solved: false,
      tries: 0,
    })),
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(CONFIG.saveKey);
    if (!raw) return freshState();
    const saved = JSON.parse(raw);
    if (!saved || saved.v !== 1 || !Array.isArray(saved.rows)) return freshState();
    if (saved.rows.length !== LEVEL.words.length) return freshState();
    return Object.assign(freshState(), saved);
  } catch (error) {
    return freshState();
  }
}

let state = loadState();

function save() {
  try {
    window.localStorage.setItem(CONFIG.saveKey, JSON.stringify(state));
  } catch (error) {
    // Storage can be blocked. The level still plays, it just will not resume.
  }
}

function setMessage(text, tone) {
  el.message.textContent = text;
  el.message.className = "message" + (tone ? " " + tone : "");
}

function solvedCount() {
  return state.rows.filter((row) => row.solved).length;
}

function activeWord() {
  return state.selected === null ? null : LEVEL.words[state.selected].answer;
}

// Two passes, so a repeated letter is never marked more times than it appears.
function markGuess(guess, answer) {
  const marks = new Array(answer.length).fill("absent");
  const left = {};
  for (const letter of answer) left[letter] = (left[letter] || 0) + 1;

  for (let i = 0; i < answer.length; i += 1) {
    if (guess[i] === answer[i]) {
      marks[i] = "exact";
      left[guess[i]] -= 1;
    }
  }
  for (let i = 0; i < answer.length; i += 1) {
    if (marks[i] === "exact") continue;
    const letter = guess[i];
    if (left[letter] > 0) {
      marks[i] = "present";
      left[letter] -= 1;
    }
  }
  return marks;
}

function rowMax(length) {
  const size = length >= 9 ? 46 : length >= 7 ? 54 : 62;
  return size * length + 4 * (length - 1);
}

/* ---------------- rendering ---------------- */

function renderBoard() {
  el.board.replaceChildren(
    ...LEVEL.words.map((word, index) => {
      const row = state.rows[index];
      const length = word.answer.length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "row";
      button.style.setProperty("--n", String(length));
      button.style.setProperty("--rowmax", rowMax(length) + "px");
      if (row.solved) button.classList.add("row-solved");
      if (index === state.selected && !row.solved) button.classList.add("row-active");

      const cells = [];
      for (let i = 0; i < length; i += 1) {
        const cell = document.createElement("span");
        cell.className = "cell";
        let letter = "";
        let mark = null;

        if (row.solved) {
          letter = word.answer[i];
          mark = "exact";
        } else if (row.guess) {
          letter = row.guess[i] || "";
          mark = row.marks ? row.marks[i] : null;
          if (row.given.includes(i)) {
            letter = word.answer[i];
            cell.classList.add("given");
            if (mark !== "exact") mark = null;
          }
        } else if (row.given.includes(i)) {
          letter = word.answer[i];
          cell.classList.add("given");
        }

        if (!letter) cell.classList.add("empty");
        if (mark) cell.dataset.mark = mark;
        cell.textContent = letter;
        cells.push(cell);
      }

      button.append(...cells);
      const status = row.solved ? "solved" : "unsolved";
      // Do not name the reward here: it would give the answer away.
      button.setAttribute("aria-label", `Word ${index + 1}, ${length} letters, ${status}.`);
      button.disabled = row.solved;
      button.addEventListener("click", () => selectRow(index));
      return button;
    })
  );
}

function renderParchment() {
  el.checklist.replaceChildren(
    ...LEVEL.words.map((word, index) => {
      const row = state.rows[index];
      const item = document.createElement("li");
      if (row.solved) item.classList.add("solved");
      if (index === state.selected && !row.solved) item.classList.add("active");

      const box = document.createElement("span");
      box.className = "box";
      box.textContent = row.solved ? "✓" : "";

      const entry = document.createElement("span");
      entry.className = "entry";
      entry.textContent = row.solved ? word.answer : `${word.answer.length} Letters`;

      item.append(box, entry);
      return item;
    })
  );

  el.theme.textContent = state.themeRevealed ? LEVEL.theme : "______";

  const canGuess = !state.themeRevealed && solvedCount() >= Math.max(2, state.attemptGate);
  el.themeInput.disabled = !canGuess;
  el.themeGuess.disabled = !canGuess;

  if (state.themeRevealed) {
    el.themeNote.textContent = "Theme found. +1,000 points and +3 hints.";
  } else if (solvedCount() < 2) {
    el.themeNote.textContent = "Solve 2 words to guess the theme.";
  } else if (solvedCount() < state.attemptGate) {
    el.themeNote.textContent = "Not the theme yet. Solve one more word to try again.";
  } else {
    el.themeNote.textContent = "The theme guess is open.";
  }
}

function renderScore() {
  el.score.textContent = String(state.score);
  const earned = CONFIG.starThresholds.filter((line) => state.score >= line).length;
  el.stars.replaceChildren(
    ...[0, 1, 2].map((index) => {
      const star = document.createElement("span");
      star.textContent = "★";
      if (index < earned) star.className = "on";
      return star;
    })
  );
  el.stars.setAttribute("aria-label", `${earned} of 3 stars`);
}

function renderTray() {
  const word = activeWord();
  const slots = [];
  for (let i = 0; i < CONFIG.trayMax; i += 1) {
    const letter = state.tray[i] || "";
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "slot";

    if (!word || i >= word.length) {
      slot.classList.add("off");
      slot.disabled = true;
      slot.setAttribute("aria-label", `Slot ${i + 1}, not in use`);
    } else if (letter) {
      slot.textContent = letter;
      slot.setAttribute("aria-label", `${letter}, click to remove`);
      slot.addEventListener("click", () => removeAt(i));
    } else {
      slot.classList.add("blank");
      slot.disabled = true;
      slot.setAttribute("aria-label", `Slot ${i + 1}, empty`);
    }
    slots.push(slot);
  }
  el.tray.replaceChildren(...slots);

  el.trayHint.textContent = word
    ? `Word ${state.selected + 1}: ${word.length} letters. Type, or click a slot to clear it.`
    : "Tap a word row to begin.";
}

function renderControls() {
  el.hintCount.textContent = String(state.hints);
  el.hint.disabled = state.hints <= 0;
}

function renderAll() {
  renderBoard();
  renderParchment();
  renderScore();
  renderTray();
  renderControls();
}

/* ---------------- actions ---------------- */

function selectRow(index) {
  const row = state.rows[index];
  if (row.solved) return;
  if (state.selected !== index) {
    state.selected = index;
    state.tray = "";
    setMessage("");
  }
  save();
  renderAll();
}

function addLetter(letter) {
  const word = activeWord();
  if (!word) {
    setMessage("Tap a word row first.", "bad");
    return;
  }
  if (state.rows[state.selected].solved) return;
  if (state.tray.length >= word.length) {
    setMessage("This row is full. Submit or clear a letter.", "bad");
    return;
  }
  state.tray += letter;
  save();
  renderTray();
}

function removeLast() {
  if (!state.tray) return;
  state.tray = state.tray.slice(0, -1);
  save();
  renderTray();
}

function removeAt(index) {
  if (index >= state.tray.length) return;
  state.tray = state.tray.slice(0, index) + state.tray.slice(index + 1);
  save();
  renderTray();
}

function submitGuess() {
  const word = activeWord();
  if (!word) {
    setMessage("Tap a word row first.", "bad");
    return;
  }
  const row = state.rows[state.selected];
  if (row.solved) return;

  if (state.tray.length !== word.length) {
    setMessage(`Enter ${word.length} letters.`, "bad");
    return;
  }

  const guess = state.tray;
  row.guess = guess;
  row.marks = markGuess(guess, word);
  row.tries += 1;
  state.tray = "";

  if (guess === word) {
    row.solved = true;
    row.guess = guess;
    state.score += word.length * CONFIG.scorePerLetter;
    setMessage(`Correct. ${word.length * CONFIG.scorePerLetter} points.`, "good");
    save();
    renderAll();
    openChest(state.selected);
    return;
  }

  if (row.tries >= CONFIG.maxGuesses) {
    row.tries = 0;
    row.guess = null;
    row.marks = null;
    setMessage("Out of tries. Start this word again.", "bad");
  } else {
    const left = CONFIG.maxGuesses - row.tries;
    setMessage(`Not this time. ${left} ${left === 1 ? "try" : "tries"} left.`, "bad");
  }

  save();
  renderAll();
}

function useHint() {
  if (state.hints <= 0) {
    setMessage("No hints left.", "bad");
    return;
  }
  const word = activeWord();
  if (!word) {
    setMessage("Tap a word row first.", "bad");
    return;
  }
  const row = state.rows[state.selected];
  if (row.solved) {
    setMessage("This word is already solved.", "bad");
    return;
  }

  const open = [];
  for (let i = 0; i < word.length; i += 1) {
    if (!row.given.includes(i)) open.push(i);
  }
  if (!open.length) {
    setMessage("Every letter is already revealed.", "bad");
    return;
  }

  const pick = open[0];
  row.given.push(pick);
  state.hints -= 1;
  setMessage(`Hint: letter ${pick + 1} is ${word[pick]}.`, "");
  save();
  renderAll();
}

function guessTheme() {
  const guess = el.themeInput.value.trim().toUpperCase();
  if (!guess) return;

  if (guess === LEVEL.theme) {
    state.themeRevealed = true;
    state.score += CONFIG.themeBonus;
    state.hints += CONFIG.hintsFromTheme;
    el.themeInput.value = "";
    el.chest.classList.add("theme-found");
    window.setTimeout(() => el.chest.classList.remove("theme-found"), 2800);
    setMessage(`Theme found: ${LEVEL.theme}. +1,000 points and 3 hints.`, "good");
    save();
    renderAll();
    return;
  }

  state.attemptGate = solvedCount() + 1;
  el.themeInput.value = "";
  setMessage("Not the theme. Solve one more word to try again.", "bad");
  save();
  renderAll();
}

function openChest(index) {
  const word = LEVEL.words[index];
  el.reveal.textContent = word.reward;
  el.reveal.classList.remove("pop");
  // Restart the animation on every reward.
  void el.reveal.offsetWidth;
  el.reveal.classList.add("pop");
  el.chest.classList.add("open");

  window.setTimeout(() => {
    el.reveal.classList.remove("pop");
    el.reveal.textContent = "";
    el.chest.classList.remove("open");
    if (solvedCount() === LEVEL.words.length) finishLevel(true);
  }, CONFIG.rewardMs);
}

function finishLevel(showCard) {
  state.complete = true;
  el.chest.classList.add("final");
  el.chest.classList.remove("open");

  const world = document.createElement("div");
  world.className = "world";
  LEVEL.words.forEach((word, index) => {
    const item = document.createElement("span");
    item.textContent = word.reward;
    item.style.animationDelay = `${index * 90}ms`;
    world.append(item);
  });
  el.reveal.replaceChildren(world);

  el.controls.hidden = true;
  const stars = CONFIG.starThresholds.filter((line) => state.score >= line).length;
  el.finaleText.textContent =
    `You solved all 7 words and scored ${state.score} points. ` +
    `Stars: ${stars} of 3. ` +
    (state.themeRevealed ? `Theme found: ${LEVEL.theme}.` : `The theme was ${LEVEL.theme}.`);
  el.finale.hidden = !showCard;
  save();
}

function restart() {
  state = freshState();
  el.finale.hidden = true;
  el.controls.hidden = false;
  el.chest.classList.remove("final", "open", "theme-found");
  el.reveal.replaceChildren();
  el.themeInput.value = "";
  setMessage("New level started.", "");
  save();
  renderAll();
}

/* ---------------- wiring ---------------- */

el.submit.addEventListener("click", submitGuess);
el.hint.addEventListener("click", useHint);
el.themeGuess.addEventListener("click", guessTheme);
el.themeInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") guessTheme();
});
el.restart.addEventListener("click", () => {
  if (window.confirm("Start the level again? Your score and progress will be lost.")) restart();
});
el.replay.addEventListener("click", restart);
el.nextLevel.addEventListener("click", () => {
  el.finaleNote.textContent = "Level 2 is not built yet. Level 1 must be reviewed first.";
});

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  if (target instanceof HTMLInputElement) return;

  if (event.key === "Enter") {
    if (!el.finale.hidden) return;
    event.preventDefault();
    submitGuess();
    return;
  }

  if (event.key === "Backspace") {
    event.preventDefault();
    removeLast();
    return;
  }

  if (event.key.length !== 1) return;
  const letter = event.key.toUpperCase();
  if (!/^[A-Z]$/.test(letter)) return;
  event.preventDefault();
  addLetter(letter);
});

/* ---------------- start ---------------- */

renderAll();

if (state.complete) {
  finishLevel(true);
} else if (state.selected === null) {
  const firstOpen = state.rows.findIndex((row) => !row.solved);
  if (firstOpen !== -1) {
    state.selected = firstOpen;
    save();
    renderAll();
  }
}
