# The Agent That Robbed Itself (talk deck)

Browser-based slide deck for "The Agent That Robbed Itself: what it teaches us about securing the agents we build", a 45-minute talk at the PwC engineering hackathon on Wednesday 2 December 2026, 11:00. The speaker is Philipp Rudiger (Anaconda). The deck is built with Vite, TypeScript, GSAP and D3, and must run offline from a local build.

## Where things are

- `docs/content/slide-outline.md`: the 24 slides, what goes on each, and speaker notes ("Say"). This is the content source of truth.
- `docs/content/research-brief.md`: every number, incident and source. Slide numbers must match it.
- `docs/DESIGN.md`: visual system (colour roles, type, grid, motifs, motion principles, slide archetypes).
- `docs/MOTION.md`: animation framework spec and the scene catalogue per slide, with priorities.
- `docs/brand/`: Anaconda 2026 brand references and the slide template (for extracting cover, section and closer motif clusters).
- `src/styles/tokens.css`: brand and semantic tokens. Use these variables; do not hardcode hexes elsewhere.
- `src/data/`: chart and timeline data taken from the research brief.
- `public/brand/`: Anaconda logo and logomark SVGs. Use only these for the logo.

## Rules

### Brand
- Colours only from `src/styles/tokens.css`. Never `#000000` backgrounds, never the retired hexes listed in `docs/DESIGN.md`.
- Fonts: Space Grotesk (headings, labels), Inter (body), Space Mono (anything a machine reads or writes). Self-host via Fontsource.
- Icons: Lucide line icons only.
- Yellow `#FFDD00` marks the attacker's payload and appears on at most one element per frame. Error red `#D00100` appears only when a control blocks something.
- Do not draw new decorative motifs on content slides. Covers, section openers and the closer reuse the template's motif clusters.

### Writing (slides, notes, captions, code comments, commit messages)
- Never use em dashes or en dashes as punctuation.
- Write plain, complete sentences. No clipped parallel fragments ("Two attacks, two fixes.") and no slogan-like lines that sound profound but say nothing specific.
- Every number carries its source and an evidence tag, taken from the research brief: `MEASURED` for a controlled measurement or benchmark; `SURVEY` for a self-reported survey; `VENDOR-REPORTED` for a vendor's claim about its own product; `REPORTED` for an incident report or investigation (JFrog, SecurityWeek, OWASP examples, CVE records). A ranking or taxonomy is not a number and gets no tag.

### Content safety
- Show only fake secrets and benign payloads: `CANARY-7F3A-DEMO-KEY`, `attacker.example`, and injected text that asks for the canary. Never put a working exploit, a real key format or a real attacker domain on screen.
- Enkrypt AI is an Anaconda product. The deck discloses this once (slide 2), labels Enkrypt numbers `VENDOR-REPORTED`, and states that Enkrypt has not yet been in an independent benchmark. It is one option on slide 21, not a pitch.

## Working method
- Build priority 1 scenes from `docs/MOTION.md` first, then priority 2.
- After every change to a slide or scene, run `npm run shots` and look at the PNGs before saying the change is done. Check sizes, overlaps, the one-yellow rule and the red-only-for-blocks rule.
- `npm run lint:copy` must pass (no em or en dashes in slide text and notes).
- Keep scenes deterministic (no unseeded randomness, no wall-clock reads) so frame export works.
