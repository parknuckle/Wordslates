// Wordslates - a small word tile game.
// Click a tile to place it in the next empty slot. Click a filled slot to take it back.

const WORDS = [
  { word: "PLANET", hint: "A world that moves around a star." },
  { word: "GARDEN", hint: "Ground where you grow flowers." },
  { word: "MIRROR", hint: "Glass that shows your face." },
  { word: "POCKET", hint: "A small bag sewn into clothes." },
  { word: "WINTER", hint: "The coldest season." },
  { word: "ORANGE", hint: "A round fruit and a colour." },
  { word: "BASKET", hint: "A woven holder with a handle." },
  { word: "CANDLE", hint: "Wax with a wick that gives light." },
  { word: "PUZZLE", hint: "Pieces that fit together to make a picture." },
  { word: "RIVER", hint: "Water that flows to the sea." },
  { word: "ISLAND", hint: "Land with water on every side." },
  { word: "SILVER", hint: "A shiny grey metal." },
  { word: "THUNDER", hint: "The loud sound after lightning." },
  { word: "KITCHEN", hint: "The room where you cook." },
  { word: "HARVEST", hint: "The grain you gather in autumn." },
  { word: "LANTERN", hint: "A lamp that you carry." },
  { word: "MEADOW", hint: "A field of grass and flowers." },
  { word: "SAILOR", hint: "A person who works on a ship." },
  { word: "JOURNEY", hint: "A long trip." },
  { word: "MONKEY", hint: "A climbing animal with a long tail." },
  { word: "BASEMENT", hint: "The room below the ground floor." },
  { word: "PICTURE", hint: "A painting or a photo." },
  { word: "VILLAGE", hint: "A small group of houses in the country." },
  { word: "COMPASS", hint: "A tool that points north." },
  { word: "RAINBOW", hint: "Coloured light in the sky after rain." },
  { word: "SANDWICH", hint: "Food between two slices of bread." },
  { word: "TREASURE", hint: "Gold and jewels you hide." },
  { word: "BLANKET", hint: "A warm cover for a bed." },
  { word: "FEATHER", hint: "A light part of a bird's wing." },
  { word: "MUSEUM", hint: "A building that shows old things." },
  { word: "ROCKET", hint: "A vehicle that flies into space." },
  { word: "SPIDER", hint: "A small animal with eight legs." },
  { word: "UMBRELLA", hint: "A cover you hold in the rain." },
  { word: "WHISPER", hint: "To speak very quietly." },
  { word: "DOLPHIN", hint: "A smart sea animal." },
  { word: "FOREST", hint: "A large area of trees." },
  { word: "MACHINE", hint: "A thing built to do work." },
  { word: "PIANO", hint: "An instrument with black and white keys." },
  { word: "SHADOW", hint: "A dark shape made by blocked light." },
  { word: "TUNNEL", hint: "A passage through the ground." },
];

const ROUNDS = 10;
const WORD_SCORE = 100;
const HINT_COST = 50;
const BEST_KEY = "wordslates.best";

const el = {
  score: document.getElementById("score"),
  progress: document.getElementById("progress"),
  time: document.getElementById("time"),
  best: document.getElementById("best"),
  clue: document.getElementById("clue"),
  slots: document.getElementById("slots"),
  tiles: document.getElementById("tiles"),
  message: document.getElementById("message"),
  check: document.getElementById("check"),
  hint: document.getElementById("hint"),
  clear: document.getElementById("clear"),
  next: document.getElementById("next"),
  board: document.querySelector(".board"),
  done: document.getElementById("done"),
  summary: document.getElementById("summary"),
  again: document.getElementById("again"),
};

const state = {
  queue: [],
  round: 0,
  entry: null,
  tiles: [], // [{ id, letter, slot }] slot = null or slot index
  slots: [], // letter per slot, or null
  score: 0,
  best: 0,
  solved: 0,
  hintUsed: false,
  locked: false,
  startedAt: 0,
  timerId: null,
};

function shuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The best score lives in this browser only. Nothing is sent anywhere.
function loadBest() {
  try {
    const value = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch (error) {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch (error) {
    // Storage can be blocked. The game still works, it just forgets the best score.
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function setMessage(text, tone) {
  el.message.textContent = text;
  el.message.className = "message" + (tone ? ` ${tone}` : "");
}

function startTimer() {
  state.startedAt = Date.now();
  clearInterval(state.timerId);
  state.timerId = setInterval(() => {
    el.time.textContent = formatTime(Math.floor((Date.now() - state.startedAt) / 1000));
  }, 500);
}

function startGame() {
  state.queue = shuffle(WORDS).slice(0, ROUNDS);
  state.round = 0;
  state.score = 0;
  state.solved = 0;
  state.best = loadBest();
  el.score.textContent = "0";
  el.best.textContent = String(state.best);
  el.done.hidden = true;
  el.board.hidden = false;
  startTimer();
  loadRound();
}

function loadRound() {
  state.entry = state.queue[state.round];
  const letters = state.entry.word.split("");
  // Keep at least one tile out of place so the puzzle is not already solved.
  let shuffled = letters;
  if (letters.length > 1) {
    do {
      shuffled = shuffle(letters);
    } while (shuffled.join("") === letters.join(""));
  }

  state.tiles = shuffled.map((letter, i) => ({ id: i, letter, slot: null }));
  state.slots = letters.map(() => null);
  state.hintUsed = false;
  state.locked = false;

  el.clue.textContent = state.entry.hint;
  el.progress.textContent = `${state.round + 1} / ${ROUNDS}`;
  el.next.hidden = true;
  el.check.hidden = false;
  el.hint.disabled = false;
  el.clear.disabled = false;
  setMessage("");
  render();
}

function slotsFull() {
  return state.slots.every((letter) => letter !== null);
}

function placeTile(tileId) {
  if (state.locked) return;
  const tile = state.tiles.find((t) => t.id === tileId);
  if (!tile || tile.slot !== null) return;
  const empty = state.slots.indexOf(null);
  if (empty === -1) return;
  state.slots[empty] = tile.letter;
  tile.slot = empty;
  setMessage("");
  render();
}

function takeBack(slotIndex) {
  if (state.locked) return;
  if (state.slots[slotIndex] === null) return;
  const tile = state.tiles.find((t) => t.slot === slotIndex);
  state.slots[slotIndex] = null;
  if (tile) tile.slot = null;
  setMessage("");
  render();
}

function checkAnswer() {
  if (state.locked) return;
  if (!slotsFull()) {
    setMessage("Fill every slot first.", "bad");
    return;
  }
  if (state.slots.join("") === state.entry.word) {
    const points = state.hintUsed ? WORD_SCORE - HINT_COST : WORD_SCORE;
    state.score += points;
    state.solved += 1;
    state.locked = true;
    el.score.textContent = String(state.score);
    setMessage(`Correct. +${points} points.`, "good");
    el.next.hidden = false;
    el.check.hidden = true;
    el.hint.disabled = true;
    el.clear.disabled = true;
  } else {
    setMessage("Not quite. Try again.", "bad");
  }
}

function useHint() {
  if (state.locked || state.hintUsed) return;
  const empty = state.slots.indexOf(null);
  if (empty === -1) {
    setMessage("Clear a slot to use a hint.", "bad");
    return;
  }
  const wanted = state.entry.word[empty];
  const tile = state.tiles.find((t) => t.slot === null && t.letter === wanted);
  if (!tile) {
    setMessage("Clear the tiles to use a hint.", "bad");
    return;
  }
  state.slots[empty] = wanted;
  tile.slot = empty;
  state.hintUsed = true;
  el.hint.disabled = true;
  setMessage("Hint used. This word is worth 50 points.", "");
  render();
}

function clearSlots() {
  if (state.locked) return;
  state.tiles.forEach((t) => {
    t.slot = null;
  });
  state.slots = state.slots.map(() => null);
  setMessage("");
  render();
}

function nextWord() {
  state.round += 1;
  if (state.round >= ROUNDS) {
    endGame();
    return;
  }
  loadRound();
}

function endGame() {
  if (!el.done.hidden) return;
  clearInterval(state.timerId);
  const seconds = Math.floor((Date.now() - state.startedAt) / 1000);
  el.board.hidden = true;
  el.done.hidden = false;
  let text =
    `You solved ${state.solved} of ${ROUNDS} words in ${formatTime(seconds)}. ` +
    `Score: ${state.score}.`;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
    el.best.textContent = String(state.best);
    text += " New best score.";
  } else {
    text += ` Best: ${state.best}.`;
  }
  el.summary.textContent = text;
}

function render() {
  el.slots.replaceChildren(
    ...state.slots.map((letter, index) => {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "slot" + (letter ? " filled" : "");
      slot.textContent = letter || "";
      slot.disabled = !letter;
      slot.setAttribute("aria-label", letter ? `Slot ${index + 1}: ${letter}. Click to take back.` : `Slot ${index + 1}: empty`);
      slot.addEventListener("click", () => takeBack(index));
      return slot;
    })
  );

  el.tiles.replaceChildren(
    ...state.tiles.map((tile) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tile" + (tile.slot !== null ? " used" : "");
      button.textContent = tile.letter;
      button.disabled = tile.slot !== null || state.locked;
      button.setAttribute("aria-label", `Tile ${tile.letter}`);
      button.addEventListener("click", () => placeTile(tile.id));
      return button;
    })
  );
}

// Keyboard: type a letter, Backspace to take one back, Enter to check or to go on.
document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  if (event.key === "Enter") {
    if (!el.next.hidden) {
      event.preventDefault();
      nextWord();
    } else if (!el.check.hidden) {
      event.preventDefault();
      checkAnswer();
    }
    return;
  }

  if (event.key === "Backspace") {
    if (state.locked) return;
    event.preventDefault();
    let last = -1;
    state.slots.forEach((letter, index) => {
      if (letter !== null) last = index;
    });
    if (last !== -1) takeBack(last);
    return;
  }

  if (event.key.length !== 1) return;
  const letter = event.key.toUpperCase();
  if (!/^[A-Z]$/.test(letter) || state.locked) return;

  const tile = state.tiles.find((t) => t.slot === null && t.letter === letter);
  if (!tile) {
    setMessage(`No free tile for ${letter}.`, "bad");
    return;
  }
  event.preventDefault();
  placeTile(tile.id);
});

el.check.addEventListener("click", checkAnswer);
el.hint.addEventListener("click", useHint);
el.clear.addEventListener("click", clearSlots);
el.next.addEventListener("click", nextWord);
el.again.addEventListener("click", startGame);

startGame();
