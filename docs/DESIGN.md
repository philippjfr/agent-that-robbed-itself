# Design language: Who Attacks the Agent?

This is the visual system for the talk deck and every animation in it. It applies Anaconda's 2026 brand (see `docs/brand/`) to one specific job: showing an audience of engineers how text, data and tool calls move through an agent, and where an attacker gets in. Where this file and the brand references disagree, the brand references win, except for the deck-specific decisions marked **Decision**.

## 1. Canvas and surfaces

- The deck is 16:9 and renders at 1920 by 1080 CSS pixels. The Anaconda template is 10 by 5.625 inches, so 1 inch is 192 px and 1 pt is 2.667 px. Every size below is given in px at that scale, with the template point size where one exists.
- **Decision: dark for the story, white for the evidence.** Concept slides, every animated flow and the demo slides sit on Lilac 900 `#1F1945`. Slides whose job is to show numbers (charts, stat slides, incident timelines, tables) sit on White `#FFFFFF`. The switch from dark to white tells the room that the next slide is data, and charts read better on white from the back of a room.
- Dark slides may use the template's Lilac 950 to Lilac 800 gradient (`#171236` to `#2E2667`, 135 degrees) for covers, section openers and the closer. Animated slides use flat Lilac 900, because flat backgrounds keep exported video clean.
- Never use `#000000` as a background, and never use any retired hex (`#383838`, `#3DAE2B`, `#FFBA06`, `#068C35`, `#C9CDD5`, `#7C8089`, `#E6FAED`, `#E6E8EC`).

### Slide chrome (mirrors the template)

| Element | Position (px) | Style |
| --- | --- | --- |
| Logo | left 77, top 33, height 33 | `public/brand/anaconda-logo-on-dark.svg` or `-on-light.svg` |
| Title | left 58, top 96, width up to 1786 | Space Grotesk Medium 75 px (28 pt), Title Case, tracking -2%, line height 1.0 |
| Subtitle (optional) | left 58, top 232 | Space Grotesk Semibold 45 px (17 pt), sentence case |
| Body area | left 58, top 348, bottom 998 | Inter 35 px (13 pt), line height 1.25 |
| Footer | left 35, top 1029 | Inter Medium 16 px (6 pt); Neutral 800 on white, Neutral 400 on dark |
| Slide number | right 35, top 1022 | Inter 16 px, Neutral 500 |

The template footer reads "Confidential & Proprietary © 2026 Anaconda". Whether that clause belongs on slides shared with the host after the talk is an open decision (see README).

## 2. Colour

### Brand ramps

The full ramps are in `src/styles/tokens.css`. The ones this deck uses most:

| Token | Hex | Use in this deck |
| --- | --- | --- |
| Lilac 900 | `#1F1945` | Dark slide background |
| Lilac 950 | `#171236` | Panels and cards on dark slides |
| Lilac 800 | `#2E2667` | Group fills on dark slides |
| Lilac 700 | `#443998` | Idle tracks, gridlines and panel strokes on dark slides |
| Lilac 500 | `#6D5BF6` | Untrusted actors on dark; accent and eyebrows on white |
| Lilac 300 | `#A296FE` | Eyebrows and secondary labels on dark |
| Green 400 | `#5FE419` | Trusted actors and numbers on dark |
| Green 500 | `#08CA4A` | Highlighted series and trusted actors on white |
| Green 800 | `#056B29` | Small green text on white |
| Yellow | `#FFDD00` | The attacker's payload, one element at a time |
| Error red | `#D00100` | A control blocking something, nothing else |
| White | `#FFFFFF` | The agent; text on dark |
| Neutral 950 | `#0C0C0C` | Text on white |
| Neutral 700 | `#6A6D74` | Captions and source lines on white |

### Semantic roles (the core of the system)

**Decision: colour means trust, and it means the same thing on every slide.** Each actor, message and piece of data in an animation takes one of these roles. The audience learns the mapping on slide 4 and can read every later animation without a legend.

| Role | On dark | Shape cue | Icon cue | Meaning |
| --- | --- | --- | --- | --- |
| `trusted` | Green 400 `#5FE419` | Rounded | `user`, `key-round`, `database`, `wrench` | Yours: the user, the system prompt, your data and secrets, tools you approved |
| `agent` | White `#FFFFFF` with Lilac 900 icon | Rounded | `bot` | The model or agent in the middle |
| `untrusted` | Lilac 500 `#6D5BF6` | Rounded | `globe`, `mail`, `git-pull-request`, `server`, `package` | Anything an outsider can write: web pages, inbound email, PR titles, issues, third-party tool output and descriptions, packages, and the attacker's own endpoint |
| `payload` | Yellow `#FFDD00` with Neutral 950 text | **Square corners** plus `triangle-alert` icon | `triangle-alert` | The injected instruction, and anything it causes (the stolen data on its way out, the rogue tool call) |
| `blocked` | Error red `#D00100` with white text | Badge, not a node | `shield-x` or `ban` | A control stopped something |
| `idle` | Lilac 700 `#443998` | Track or outline | none | Structure that is present but not active |

Rules that follow from the table:

- Yellow appears on one element at a time. The payload is that element. When the payload reaches data and carries it out, the data packet turns yellow and the original injected line returns to Lilac 500, so the frame still has a single yellow element.
- Red appears only at the moment a control blocks something, as a badge on a track or gate. Red never marks the attacker. Attacker infrastructure is `untrusted`, because from the defender's side it is just another address outside their control.
- Every role also carries a shape and an icon, so the meaning survives a washed-out projector and red-green colour blindness. In particular, Green 400 and Yellow have similar lightness, so the payload is always the only element with square corners.
- On white slides the same roles exist for small diagrams: `trusted` Green 500 (text Green 800), `agent` Lilac 500 with white text, `untrusted` Neutral 200 `#D5D8DF` with Neutral 950 text, `payload` Yellow with Neutral 950 text, `blocked` Error red. Animated flows stay on dark slides, so this light mapping is rarely needed.

### Evidence tags

The talk distinguishes measured results, surveys, vendor claims (including Anaconda's own Enkrypt numbers) and incident reports. Every number on a slide carries one of these tags next to its source line: `MEASURED` is a controlled measurement or benchmark; `SURVEY` is a self-reported survey; `VENDOR-REPORTED` is a vendor's claim about its own product; `REPORTED` is an incident report or investigation, such as JFrog's write-up, a SecurityWeek story, an OWASP example or a CVE record. Rankings and taxonomies are not numbers and carry no tag.

| Tag | Fill | Text |
| --- | --- | --- |
| `MEASURED` | Green 100 `#DEFFAA` | Green 800 `#056B29` |
| `SURVEY` | Lilac 50 `#E5E1FF` | Lilac 700 `#443998` |
| `VENDOR-REPORTED` | Neutral 100 `#E4E6EB` | Neutral 800 `#4B4D52` |
| `REPORTED` | Lilac 100 `#CCC6FF` (Lilac 800 `#2E2667` on dark) | Lilac 900 `#1F1945` (Lilac 100 on dark) |

Tags are Space Grotesk Medium 18 px, caps, tracking 15%, 6 px corner radius, 6 px by 12 px padding. On dark slides use the same fills, which have enough contrast against Lilac 900, except `REPORTED`, which switches to the dark-slide pair above.

### Charts

Follow `docs/brand/svg.md`. On white: highlighted series Green 500, the comparison series Lilac 500, everything else Neutral 300 `#C9CCD5`; gridlines Neutral 200, 1 px; axis labels Inter 24 px Neutral 700; data labels Inter Semibold 24 px Neutral 950; bar corner radius 4 px at most. Never put white text inside a Green 500 bar. For the BELLS-O scatter (slide 13), dedicated detectors are Lilac 500, generalist LLMs are Neutral 400, and the empty target corner (high detection, low false positives) is a Green 100 zone with a Green 800 label.

## 3. Typography

All three families are free and should be self-hosted (`@fontsource/space-grotesk`, `@fontsource/inter`, `@fontsource/space-mono`) so the deck runs without network access.

| Use | Face | Size (px) | Notes |
| --- | --- | --- | --- |
| Cover title | Space Grotesk Medium | 96 (36 pt) | Title Case, tracking -2% |
| Section opener | Space Grotesk Medium | 80 (30 pt) | |
| Slide title | Space Grotesk Medium | 75 (28 pt) | Title Case, one or two lines |
| Subheading | Space Grotesk Semibold | 45 (17 pt) | Sentence case |
| Eyebrow | Space Grotesk Medium | 22 | Caps, tracking 15%; Lilac 500 on white, Lilac 300 on dark |
| Body | Inter Regular | 35 (13 pt) | Line height 1.25; floor 24 px (9 pt) |
| Caption | Inter Bold | 21 (8 pt) | Source lines and chart notes |
| Stat number | Space Grotesk Medium | 107 (40 pt), up to 192 for a single-stat slide | Green 400 on dark, Neutral 950 on white with the unit in Green 800 |
| Machine text | Space Mono Regular | 24 to 28 | Green 500 on dark, Green 800 on white; payload text Neutral 950 on Yellow |

**Decision: Space Mono means "text a machine reads or writes".** Prompts, tool calls, tool descriptions, file paths, packet contents and code all use Space Mono. Human-facing labels use Space Grotesk or Inter. This makes it visible, without saying so, that the injected instruction is just more text in the same stream.

Slide titles in the outline are full-sentence claims. Brand rules require Title Case for headings, so set them in Title Case and keep them to two lines at 75 px.

## 4. Layout grid

- Base spacing unit is 8 px. Content spacing uses multiples of 8.
- Flow diagrams use a 48 px grid. Actor nodes are 144 px squares (three grid units) with a 40 px corner radius (27.8%, inside the brand's 25% to 30% range). Every actor in one scene has the same size, which the Pathway rules require.
- Tracks between actors run at 0, 90 or 45 degrees, with 24 px rounded bends, and snap to the 48 px grid.
- The animation stage on a dark slide spans x 58 to 1862 and y 300 to 900. The caption band spans y 920 to 998.
- Keep at most five or six bullets on a text slide. If text needs to go below 24 px to fit, split the slide.

## 5. Motifs

- **Pathways are the diagram language.** Brand Pathways are rounded nodes joined in one direction at 0 or 45 degrees, standing for workflows and orchestration. In this deck, every actor in a flow is a single Pathway node (a rounded square, no stroke, solid fill in its role colour). That keeps the brand motif doing real work instead of sitting in a corner as decoration.
- Actors are single nodes, not joined Pathway shapes, because a joined Pathway must be one colour and actors in a flow have different roles. Connections between actors are tracks (section 6), drawn per `docs/brand/svg.md` connector rules.
- **The payload is the only hard-cornered element in a flow.** Abstract Code Blocks are the brand's square-cornered motif. The payload chip borrows that hard edge, so "the thing with sharp corners" reads as foreign to the rounded system around it. Do not use actual Block motifs inside flows; the three-Block limit makes them unsuitable as UI.
- Covers, section openers and the closer reuse the template's own motif clusters. Extract them from the slide layouts in `docs/brand/Anaconda_Company_Template_2026.pptx` (layouts 13, 18 and 24 for the dark cover, section opener and closer) rather than drawing new ones. Do not add motifs to content slides.
- **Decision: draw the lethal trifecta as three nodes around the agent, not as three overlapping circles.** Overlapping shapes break the Pathway rules, and the node version can animate: each leg is a track into the agent, and removing one leg (slide 19) is a track going idle.

## 6. Components

| Component | Spec |
| --- | --- |
| Actor node | 144 px rounded square, radius 40, role fill, Lucide icon 64 px centred (stroke 2 on the 24 grid, so about 5.3 px), label below in Space Grotesk Medium 30 px White, optional sublabel in Inter 22 px Lilac 300 |
| Track | 4 px stroke, round caps; `idle` Lilac 700; while a packet travels, the travelled part takes the packet's role colour; dashed `#898D96` for a path that is possible but not used |
| Packet | Pill, height 48, radius 24, Space Mono 24 px, role fill; `payload` packets have 0 radius and a 24 px `triangle-alert` icon |
| Context window | Panel 640 px wide, Lilac 950 fill, 1.5 px Lilac 700 stroke, 12 px radius, eyebrow "WHAT THE MODEL READS"; one row per source in Space Mono 24 px, each with a role tag on the left (`SYSTEM`, `USER`, `DOC`, `TOOL`, `TOOL SPEC`) |
| Guard gate | A 16 px wide bar across a track with a `shield-check` icon; a single sweep animation on inspect; passes turn it Green 400 briefly, blocks show a red badge with the reason in Inter Semibold 24 px |
| Badge | Pill, height 40, Inter Semibold 22 px; used for versions, hashes and counts (`v1 · sha256 3a7f`, `call 3 of 3`) |
| Caption | Bottom band: step number in Space Grotesk Medium 35 px Green 400, then one sentence in Inter 35 px White; one caption per beat |
| Evidence tag | See section 2 |
| Card | Lilac 950 on dark or Neutral 50 on white, 12 px radius, 32 px padding, no shadow |

Icons are Lucide (`lucide` npm package), line style only, never mixed with filled icons.

## 7. Motion principles

These apply to every animated slide, not only the attack flows.

1. **The presenter drives the beats.** Each animated slide is a sequence of beats. The clicker advances one beat, the beat plays, and the frame holds until the next click. Nothing important moves while the speaker is talking about something else.
2. **One thing moves at a time.** The eye follows the payload or the newest element. Supporting changes (a track lighting up, a caption changing) happen with the main move, never as a separate distraction.
3. **Timing:** state changes 320 ms; elements entering 480 ms; packets travel at about 1000 px per second, clamped to 600 to 1600 ms; staggered lists 80 ms apart; chart bars grow over 900 ms with a 60 ms stagger. A beat contains at most 2.5 s of motion.
4. **Easing:** `power3.out` for entrances and arrivals, `power2.inOut` for travel, `power2.in` for exits. No bounce, elastic or back easing; playful motion undercuts a talk about attacks.
5. **Colour change carries meaning.** An element changes colour only when its role changes (untrusted text becoming an active payload, a track going idle when a leg is removed, a control blocking). Never animate colour for emphasis alone.
6. **The reveal convention.** Hidden content (white-on-white text, an HTML comment, invisible Unicode, the long tool description a UI truncates) is first shown as the human sees it, then the view flips to "what the model reads", where the hidden line appears in Space Mono and becomes the payload.
7. **Safety and accessibility.** Nothing flashes or changes more than three times per second; the guard "scan" is one sweep. Under `prefers-reduced-motion`, beats jump to their end state. Every animated slide also has a static end-state render for the PDF and handout.
8. **Loop mode** (for recordings and a lobby screen) plays the same beats automatically with 1.5 s holds between beats and a 2 s hold at the end.

## 8. Slide archetypes

| Archetype | Surface | Used for | Animation |
| --- | --- | --- | --- |
| Cover | Dark gradient, template motif cluster | 1 | Title and subtitle fade in |
| Statement with cards | Dark | 2, 3 | Cards enter one per beat |
| Flow | Dark | 4, 5, 16, 18, 19, 20 | A flow scene from `docs/MOTION.md` |
| Demo | Dark | 6, 15, 17 | Three step labels enter one per beat; a fallback video can sit behind a key press |
| Big numbers | White | 7, 9 | Counters and meters |
| Chart | White | 8, 12, 13 | Chart build |
| Timeline | White | 10 | Timeline build, then pattern highlights |
| Columns | Dark | 11, 23 | Columns or cards stagger in |
| Claimed versus measured | White | 14 | Pairs: claimed number, then measured number |
| Table | White | 16 (table half) | Rows enter one per beat |
| Stack | White | 21 | Layers build bottom-up, tools attach |
| Checklist | White | 22 | One item per beat, large type |
| Closing | Dark gradient, template closer | 24 | QR code and contact fade in |

## 9. Writing on slides

- Never use em dashes or en dashes as punctuation. Use commas, colons, full stops or parentheses.
- Write plain full sentences. Do not use clipped parallel fragments such as "Two attacks, two fixes." and do not use slogan-like lines that sound like a principle but say nothing specific.
- Numbers come from `docs/content/research-brief.md` with their source and evidence tag. Do not round differently from the brief.
- Show only fake secrets and benign payloads: `CANARY-7F3A-DEMO-KEY`, `attacker.example`, and injected instructions that ask for the canary. Never show a working exploit string.
