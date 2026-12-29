# Exit Door Gunner

![Concept art: Side-scrolling mayhem: the hero leaps between jungle girders, shotgun blazing at a robot walker and turret.](docs/concept-art.svg)

Side-scrolling run-and-gun through three episodes. Fight to the exit door.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://exit-door-gunner.vercel.app

![exit-door-gunner Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["begin, layer, sky, wrapX"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Three.js"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Three episodes** — jungle road, fortress, and gunner hq, each
  ending at a glowing EXIT door; completing all three wins the game.
- **Run-and-gun platforming** — run, jump across platforms, and
  shoot in eight directions with the mouse.
- **Three weapons** — pistol (unlimited), shotgun (five-pellet
  spread), and chaingun, cycled with Q.
- **action-hero defense** — armor absorbs damage before health,
  shown as separate HP and armor bars.
- **Three enemy types** — walkers and heavies that patrol and
  chase, plus turrets that fire aimed three-round bursts when the
  player enters range.
- **Pickups** — medkits, armor, and ammo dropped by enemies and
  placed through the levels.
- **Fall damage** — dropping below the world costs health and
  returns you to the episode start.
- **Score and kill tracking** — points persist across episodes.

## How to Play / Controls

- **A/D or arrow keys** — move left/right
- **SPACE, W, or arrow up** — jump
- **Mouse** — aim (faint aim line shows firing direction)
- **Left click or J** — fire
- **Q** — cycle weapons
- **ENTER** — start or restart

## Getting Started

Open `game/index.html` in a modern browser — no build step, no
dependencies, no network access. The simulation core is DOM-free:
`node game/tests/smoke.js` runs the full 14-check suite including
movement, jumping, shooting, a complete three-episode winning run,
and a lethal death path.

## Game Content

Episode 1 (the jungle road) teaches movement and shooting with
walkers and one turret. Episode 2 (the fortress) adds heavies and
denser turret coverage across taller platforms. Episode 3 (gunner hq) combines everything across the longest level. Turrets sit on
pillars and platforms — some require a jump shot, rewarding the
platforming the genre demands. Weapon ammo is limited for the
shotgun and chaingun, so pickups matter on the longer episodes.

## Project Structure

```
game/
  index.html        — canvas shell
  js/data.js        — player, weapons, enemies, 3 episode layouts
  js/sim.js         — headless sim: physics, combat, AI, pickups
  js/render.js      — parallax side-scroller renderer + HUD
  js/game.js        — input, menus
  tests/smoke.js    — 14-check headless suite
docs/               — build plan, known issues, playtest notes
wiki/               — design documentation pages
```

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
