# Sponge Bust

An interactive **Block Blast**-style puzzle game set in **Bikini Bottom**. Place colorful pieces on an 8×8 board, clear full rows and columns, chain combos, and beat your best score before time runs out.

**[Live demo](https://sponge-bust.netlify.app)**

![Sponge Bust](hero.avif)

---

## About

**Sponge Bust** is **Project 3** built as a vanilla front-end game with a SpongeBob-inspired ocean theme — animated background, character art, custom font, and themed UI.

Made by **Liubomyr Kinash**.

---

## Features

- **8×8 board** with drag-and-drop piece placement
- **3 pieces** in the tray at a time; **Shuffle** to get a new set
- **Line clearing** — full rows and columns disappear with bubble animations
- **Combo system** — consecutive clears increase your multiplier
- **Score & Best** — best score saved in `localStorage`
- **Countdown timer** — 9:59 time limit; game ends when time is up or no moves remain
- **Sound & music** toggles with a first-visit music prompt
- **Responsive layout** — adaptive header, score panel, and piece tray on mobile
- **Themed modals** — welcome, game over (Mr. Krabs), and time's up (Sandy)
- **Decorative ocean background** — bubbles, seaweed, coral, and Bikini Bottom houses (desktop)

---

## How to Play

1. Open the game and choose whether to enable background music.
2. Drag a piece from the **Pieces** tray onto the board.
3. Fill entire **rows** or **columns** to clear them and earn points.
4. When all 3 pieces are used, a new set appears automatically.
5. Use **Shuffle** to replace the current 3 pieces (board and score stay the same).
6. Use **New Game** to reset the board, score, and timer.
7. Game ends when you can't place any piece or when the timer hits **0:00**.

### Scoring

| Action | Points |
|--------|--------|
| Each block placed | 10 |
| Each line cleared | 100 |
| Multi-line bonus | +50 per extra line |
| Combo bonus | +25 × combo × lines cleared |

---

## Tech Stack

- **HTML5** — semantic markup, accessibility attributes
- **CSS3** — custom properties, flexbox, grid, animations, responsive design
- **JavaScript (ES6+)** — vanilla JS, no frameworks or build tools
- **localStorage** — best score and music preference
- **Web Audio API** — sound effects
- **HTML5 Audio** — background music

---

## Project Structure

```
sponge-bust/
├── index.html          # Main page
├── css/
│   └── style.css       # Styles & Bikini Bottom theme
├── js/
│   └── script.js       # Game logic
├── fonts/
│   └── Spongeboy.woff2 # Custom display font
├── images/             # Characters, houses, modal art, icons
├── sounds/
│   └── bg-music.mp3    # Background music
├── favicons/           # App icons & web manifest
└── README.md
```

---

## Getting Started

No install or build step required.

1. Clone or download the repository.
2. Open `index.html` in a modern browser (Chrome, Firefox, Safari, Edge).
3. For local audio to work reliably, serve via a local server if needed:

```bash
# Python 3
python3 -m http.server 8080

# Node.js (npx)
npx serve .
```

Then visit `http://localhost:8080`.

---

## Browser Support

Works best in modern browsers with support for:

- CSS Grid & Flexbox
- `pointer` events (drag and drop)
- `localStorage`
- Web Audio API

---

## License

Educational project.  
SpongeBob SquarePants characters and related imagery are property of their respective owners; this project is a fan-themed student work for learning purposes.

---

<p align="center">
  <strong>Made by Liubomyr Kinash</strong>
</p>
