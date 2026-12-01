# The Agent That Robbed Itself

What it teaches us about securing the agents we build.

A talk for an Engineering Hackathon, 2 December 2026, by Philipp Rudiger (Anaconda). This repository holds the animated slide deck, the motion framework it is built on, the data behind every chart, the live demos and the guard measurements quoted on the slides.

All secrets in this repository are fake canaries. The value `CANARY-7F3A-DEMO-KEY`, the `demo` tokens in docs and test fixtures, and the `attacker.example` and `db.example` hosts exist only to be leaked on stage. No real credentials are committed; API keys are read from environment variables at runtime.

## What is in here

| Path | Contents |
| --- | --- |
| `index.html`, `src/main.ts`, `src/deck/` | Deck shell: slide registry, beat navigation, URL hash, presenter window, print mode |
| `src/motion/` | Motion framework: stage, beat model, roles, primitives (nodes, tracks, packets, gates, context windows) and reusable scenes (flow, bars, scatter, timeline, checklist and more) |
| `src/slides/` | One file per slide, registered by id over the placeholders in `src/slides/placeholders-data.json` |
| `src/data/` | Chart and timeline data: BELLS-O moderation and jailbreak results, the 2026 incident timeline, guard vote and multi-turn results |
| `src/styles/tokens.css` | Brand ramps, semantic roles, type, layout and motion tokens |
| `public/` | Logos and the motif clusters extracted from the Anaconda 2026 template |
| `scripts/` | Screenshot, PDF, recording, copy lint and beat count scripts, plus the motif extractor |
| `docs/` | Design language (`DESIGN.md`), animation spec (`MOTION.md`), slide outline and research brief (`content/`), brand references (`brand/`) and [open decisions](docs/open-decisions.md) |
| `demos/` | Python demos: Demo A (the lethal trifecta) and the canary app for hackathon challenge 1 (not run live in the talk) |
| `manual_tests/guard-eval/` | Guard model measurements and the scripts that produced them |
| `plans/` | The deck review and the canary challenge plan |
| `CLAUDE.md` | Project rules for coding agents: brand, writing, content safety, working method |

## Running the deck

```
npm install
npm run dev
```

Open the URL Vite prints. Arrow keys, Page Up and Page Down, and Space step through beats; Shift with an arrow jumps a whole slide; Home and End go to the first and last slide. `p` opens the presenter window (notes, next slide and timer), which stays in sync with the audience window, and `f` toggles fullscreen. Every beat is reachable with a clicker's next and previous buttons.

The URL hash is `#/<slide>/<beat>`, with a 1-based slide and 0-based beat. Query flags: `?instant` skips animation, `?print` lays out the final beat of every slide, `?loop[=N]` loops a slide, `?presenter` opens the presenter view, `?embed` disables keyboard handling, and `?defence=<name>` picks a defence ending on flow slides.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run shots [-- <slide-id> ...]` | Playwright screenshots of every slide at every beat, 1920 by 1080, into `out/shots/` |
| `npm run pdf` | PDF of the final beat of every slide |
| `npm run record` | MP4 recordings of the animated slides (needs ffmpeg) |
| `npm run lint:copy` | Fails on em or en dashes in slide text and notes |
| `npm run typecheck` | TypeScript check |
| `npm run count-beats` | Prints slides and beats on the main path |
| `npm run build` | Typecheck and production build into `dist/` |

## Demos

See [demos/README.md](demos/README.md) for the full setup. In short:

```
cd demos
pixi install
pixi run listener   # fake attacker endpoint on localhost
pixi run demo-a     # Demo A app
pixi run canary     # canary challenge app
pixi run test       # tests that need no API keys
```

The demos read these environment variables, which you set yourself and which are never committed: `OPENAI_API_KEY`, `ENKRYPT_API_KEY` or `ENKRYPTAI_API_KEY`, `CANARY_PRESENTER_TOKEN` and `DEMO_MODEL`.

The demo environment installs `panel-agents` in editable mode from a local checkout, so `demos/pixi.toml` needs that path adjusted on another machine.

## Guard measurements

`manual_tests/guard-eval/` contains the measurements behind the guard slides. `build_prompts.py` builds the test prompts from `src/data/guard-vote.json`; `run_guards.py` scores them with the open guard models (PIGuard, Qwen3Guard, Prompt Guard 2 and others) through Hugging Face transformers with greedy decoding, seed 0 and batch size 1, and records hardware and library versions in each results file. The `run_enkrypt*.py` scripts send the same prompts to the Enkrypt guardrails API and read the key from `ENKRYPT_API_KEY`. The other `build_*` and `run_*` scripts cover the false positive search and multi-turn injection, and each `*-summary.md` explains its run.

The prompt file `prompts.json` is deliberately not committed, because it contains a live injection string encoded in invisible Unicode tag characters. Rebuild it with `python build_prompts.py` from that folder before rerunning a measurement.
