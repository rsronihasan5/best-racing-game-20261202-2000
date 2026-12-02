# Haor Monsoon GP

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rsronihasan5/best-racing-game-20261202-2000/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/rsronihasan5/best-racing-game-20261202-2000/reward.svg)](https://make.fun)

A rain-slicked top-down racing game across the Bangladeshi haors, built for the make.fun **"Make the best racing game"** bounty ($100 pot, top 50 paid).

## The game

Three causeway circuits — **Causeway Loop** (Sunamganj), **Paddy Bend** (Kishoreganj) and **Ferry Crossing** (Barisal) — each with its own shape, rain level, puddles and boost pads. Six cars with genuinely different handling (top speed vs launch vs wet grip), five AI rivals who **telegraph their next move** (OVERTAKE / BRAKE / NITRO / HOLD LINE markers above each car), and rubber-banding that keeps the field close for all three laps.

A second system on top of the racing: a **championship** (points across all three circuits) plus **coins** earned per race, spent in the **garage** on nitro capacity, rain tyres and engine tunes.

Monsoon weather is a race condition, not decoration: rain cuts grip, puddles drag and spray, and the dry racing line rewards holding your line. Drift for style points, hit boost pads, watch the live log, minimap and position ribbon.

## Controls

- **Arrows / WASD** — drive · **SPACE** — nitro · **R** — respawn on track
- **P** — pause · **M** — mute · **Mouse** — menus, car picker, garage shop

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network: `game/` is plain static files. Sounds are synthesized with WebAudio.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
