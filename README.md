# Wordslates

A word-guessing puzzle on a wooden chest. Solve seven hidden words, unlock the
theme, and open the chest to reveal a miniature world.

One page, no dependencies, no build step.

## Play

Open `index.html`, or serve the folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Level 1: Circus

Seven words share one hidden theme. The theme stays hidden at the start.

1. Tap a word row on the board. Its length shows on the tile row.
2. Type the letters, or click a tray slot to clear one letter.
3. Submit. Each letter gets a mark:
   - **green with ✓** — right letter, right place
   - **amber with ~** — right letter, wrong place
   - **dark with ·** — letter is not in the word
4. Solve a word and its object rises out of the chest.
5. After two solved words you can guess the theme. A correct guess gives
   +1,000 points and +3 hints. A wrong guess needs one more solved word
   before you may try again.
6. All seven words are needed to finish the level, even if you find the theme.

The level is saved in the browser, so a refresh keeps your progress.

## Tuning

All knobs are at the top of `game.js`:

| Setting | Value now |
| --- | --- |
| `scorePerLetter` | 50 |
| `themeBonus` | 1000 |
| `hintsStart` | 3 |
| `hintsFromTheme` | 3 |
| `maxGuesses` | 6 (then the word starts again) |
| `trayMax` | 10 |
| `starThresholds` | 1200, 2250, 3200 |

The level itself is a data object, `LEVEL`. Add a second object with the same
shape to add a world. Rewards are placeholders: each `reward` is an emoji in a
separate element, so you can swap in real art without touching the engine.

## Files

- `index.html` — the page
- `style.css` — the wooden chest look
- `game.js` — level data, engine, save and resume

Progress is stored under `wordslates.level1.v1` in `localStorage`.
