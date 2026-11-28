# The Agent That Robbed Itself: starter bundle

Everything needed to build the talk deck in a Claude Code session: the content, the research, the design language, the animation framework spec, brand tokens, logos and chart data.

## What is in here

| Path | Contents |
| --- | --- |
| `CLAUDE.md` | Project rules Claude Code reads automatically: brand, writing, content safety, working method |
| `docs/DESIGN.md` | Design language: colour as trust level, type scale, 48 px flow grid, motifs, components, motion principles, slide archetypes |
| `docs/MOTION.md` | Animation framework: stack, architecture, beat model, primitives, and the animated scene for every slide (attacks, defences, timeline, charts, counters, stack, checklist, code) with priorities |
| `docs/content/slide-outline.md` | The 24-slide outline, exported from the research doc |
| `docs/content/research-brief.md` | The full research brief, exported from the research doc |
| `docs/brand/` | Anaconda brand references (core rules, motifs, SVG and chart rules, template layout guide) and the 2026 slide template |
| `src/styles/tokens.css` | Brand ramps, semantic roles, type sizes, layout and motion tokens |
| `src/data/` | BELLS-O moderation and jailbreak data, and the 2026 incident timeline |
| `public/brand/` | Logo on dark, logo on light, logomark (SVG) |

The original research doc, with both tabs, is at https://claude.ai/artifact/GoumaWDirUqDUyQQZYhBQt.

## Getting started

1. Unzip into a working folder, for example `~/talks/2026-12-pwc-who-attacks-the-agent/`.
2. `git init` there, then start Claude Code in that folder.
3. Paste the kickoff prompt below.

## Kickoff prompt

> Read `CLAUDE.md`, `docs/DESIGN.md` and `docs/MOTION.md` in full, and skim `docs/content/slide-outline.md`.
>
> Set up the project: Vite with TypeScript, and install `gsap`, `d3-scale`, `d3-axis`, `d3-shape`, `d3-array`, `d3-time`, `d3-time-format`, `lucide`, `shiki`, `qrcode`, `@fontsource/space-grotesk`, `@fontsource/inter` and `@fontsource/space-mono`, plus `playwright` as a dev dependency. Import `src/styles/tokens.css` globally.
>
> Build in this order, and after each step run the screenshot script and look at the output before moving on:
>
> 1. The deck shell from `docs/MOTION.md` section 1 and 2: slide registry, keyboard and clicker navigation by beat, URL hash `#/slide/beat`, a presenter window with the "Say" notes from the outline and a timer, and print mode. Add `npm run shots` (Playwright, every slide at every beat, 1920 by 1080) and `npm run lint:copy` (fails on em or en dashes in slide text and notes).
> 2. The motion core: `stage.ts`, `beats.ts`, `roles.ts` and the primitives `node`, `track`, `packet`, `contextWindow`, `gate`, `badge`, `caption` and `tag`.
> 3. The `flow` builder, proved on slide 5 (the lethal trifecta) using the spec in `docs/MOTION.md` section 2, including the `egress-allowlist` defence variant. Stop here and show me screenshots of every beat before continuing.
> 4. The remaining priority 1 scenes: slides 4, 7, 10, 12, 13, 15 (evasion flow and normaliser code), 16 (tool poisoning and rug pull), 19 and 22.
> 5. All other slides as static layouts on the archetypes in `docs/DESIGN.md` section 8, then priority 2 animations.
> 6. `npm run pdf` (final beat of every slide) and `npm run record` (MP4 of every priority 1 animated slide via ffmpeg).
>
> Extract the cover, section opener and closer motif clusters from `docs/brand/Anaconda_Company_Template_2026.pptx` (zero-based layout indices 13, 18 and 24, as in `docs/brand/pptx.md`) instead of drawing new ones.

## Schedule

The talk is on Wednesday 2 December at 11:00. A workable plan: shell, motion core and the trifecta scene by Friday 27 November; all priority 1 scenes by Sunday 29 November; every slide in place by Monday 30 November; rehearsal, PDF and MP4 fallbacks on Tuesday 1 December, with no new features after that.

## Open decisions

1. **Footer.** The template footer says "Confidential & Proprietary © 2026 Anaconda". Decide whether that clause belongs on slides shared with PwC after the talk, or whether the footer should read "© 2026 Anaconda" with the slide number.
2. **Timeline patterns (resolved).** Clinejection and the November JFrog agent-run malware are assigned to the untrusted-text pattern and the Deadbugz campaign to the infrastructure pattern, following the brief's descriptions of each incident; `src/data/incidents-2026.json` records the reasoning.
3. **Slides 16 and 18.** Each now has an animated flow as well as text content. Either split each into two slides (flow on dark, then table or list on white) or let the flow occupy the first beats and the text the last.
4. **Section openers.** The outline has five sections but no opener slides. Template section openers would add about five seconds each and give the dark and white rhythm a clear reset.
5. **Projector.** Check the venue's resolution and connection. The deck is designed for 1920 by 1080; at 16:10 it letterboxes, which is fine on a dark slide but shows bars on white ones.
6. **Canary challenge network.** PwC must approve participants reaching an external URL during the talk; otherwise the challenge falls back to prompts shouted during Demo A (see plans/canary-challenge.md).
7. **Canary challenge hosting.** Choose where the hosted agent runs and which model provider it uses; the build takes about a day.
8. **Questions for the Enkrypt team** (see `enkrypt.md` section 7), to settle before 2 December: (1) may Enkrypt's unpublished benchmark numbers be cited publicly, and will updated numbers be ready in time; (2) does `injection_attack` catch Unicode tag characters and emoji variation selectors, and does the API normalise input first; (3) how do the injection and policy detectors perform on German; (4) what the "under 15 ms" MCP Gateway figure measures; (5) whether the gateway re-runs registration guardrails when a server's tool definitions change mid-session; (6) free-tier access or credits for hackathon teams; (7) what kinds of models sit behind the injection and policy detectors, at a level that can be said in public.
