# Wordslates

A small word tile game. One page, no dependencies, no build step.

## Play

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

Each round shows a clue and the letters of one word, shuffled on tiles.

- Click a tile to put it in the next free slot.
- Click a filled slot to take the letter back.
- **Check** tests your answer. A correct word scores 100.
- **Hint** fills the first letter for you, and that word scores 50 instead.
- **Clear** sends all tiles back.
- A round has 10 words. The last screen shows your score and time.

## Keyboard

- Type a letter to place that tile in the next free slot.
- Backspace takes the last letter back.
- Enter checks your answer, and moves to the next word when the current one is correct.

## Best score

The best score is saved in your browser with `localStorage`, under the key
`wordslates.best`. It stays on that browser and is not sent anywhere. Clear the
site data to reset it.

## Files

- `index.html` — the page
- `style.css` — the look
- `game.js` — the words, the logic and the scoring
