# Slide outline: The Agent That Robbed Itself

Subtitle: What it teaches us about securing the agents we build.

The talk runs in six acts (the problem, where it shows up, then three mitigations from weakest to strongest: detect, contain and design, and a close) in about 50 minutes, including about 13 minutes of demos. Demo C (slide 17) is dropped; slide 16's rug pull animation covers that point. The live audience challenge "Steal the canary" was dropped from the talk on 1 December; slide 1a stays hidden and the canary app in demos/ serves as a reference for the hackathon (see plans/canary-challenge.md). Backup slides sit after slide 24 and are only shown if time allows or someone asks. Each slide lists its title, what goes on it, the visual, and a line on what to say.

## Timing budget

| Part | Slides | Beats | Minutes |
| --- | --- | --- | --- |
| Cold open and title | 0, 1 | 6 | 2 |
| The problem, with the Problem demo | opener, 2 to 6 | 25 | 11 |
| Where it shows up | opener, 7, 8, 10, 16a, 16b, 16, 18 | 35 | 8.5 |
| Mitigation 1: detect, with the Detect demo | opener, 11 to 15c, 15d | 38 | 12.5 |
| Mitigation 2: contain, with the Contain demo | opener, sandbox kinds, sandbox, demo | 9 | 5.75 |
| Mitigation 3: design, with the Design demo | opener, 19, 20, demo | 17 | 6.25 |
| What to build | opener, 21 to 24 | 16 | 3.5 |
| Total | 40 slides | 146 | 49.5 |

The main path has 39 slides and 147 clicks (`npm run count-beats`, 1 December, after adding 13b). Slide 13b takes about 45 seconds from inside the detect act: 13a and 15b each run about 20 seconds shorter, so the act stays at 12.5 minutes. Slide 19x (kinds of sandbox, 2 December) adds about 45 seconds and 3 clicks to the contain act; 19 and 20 each run about 20 seconds shorter, so the total holds. Each act opens with a section opener on template layout 18, and each mitigation act and the problem act ends on a three-step demo card for its page of `demos/apps/demos.py`. The demos together take about 13 minutes. If a demo is not ready, its card points to the code in the repository and the act runs on slides alone, which saves about 2 minutes per demo. Backup slides, in clicker order after slide 24: B1 (decision models), B2 (multi-turn), 6a (the egress allowlist ending of the trifecta) and 9 (breached organisations). Slides 1a and 17 stay hidden; 15-demo-b is removed.

## Cold open and title (0 to 2 minutes)

### 0. Cold open: the agent that robbed itself

- **On the slide:** no title. A clock in Space Mono ticks through one night on Hugging Face, one beat per time stamp. Beat 1, 02:43 UTC: a new Hugging Face account is created. Beat 2, 03:05: a repository called `llama-3.2-1b-tuned` appears; its weight files are about 2.5 KB each, where a real 1B model weighs more than 2 GB. Beat 3, 03:07: the model files are uploaded. Beat 4, 14 seconds later: a file called `loot-....json` appears in the same repository, committed by nobody by hand. Beat 5, the reveal: the loot holds the uploader's own environment, including the OpenAI key that paid for the agent's model calls, its database credentials and process listings of its other tasks. It is public because the payload wrote to a public repository. Source line: [JFrog, 24 November 2026](https://research.jfrog.com/post/the-agent-that-robbed-itself-an-ai-driven-hugging-face-malware-campaign-leaks-its-own-operator/).
- **Visual:** scene P1 in docs/MOTION.md: a repository node with a size badge, the loot file, and the payload looping back into the agent's own node. Final caption: Hugging Face disabled all 13 repositories the same day.
- **Say:** start with the clock and no introduction. After beat 5: JFrog assesses with high confidence that an AI agent built, uploaded and tested this malware. When it loaded its own model to check that it worked, the payload ran inside the agent's container and read the agent's own secrets. The person directing the agent has not been identified. Hugging Face disabled all 13 repositories that day, and as far as JFrog could tell, no victim data came back.

### 1. The Agent That Robbed Itself: What it teaches us about securing the agents we build

- **On the slide:** the title "The Agent That Robbed Itself", the subtitle "What it teaches us about securing the agents we build", your name and role, Engineering Hackathon, 2 December 2026.
- **Visual:** title layout from the Anaconda template.
- **Say:** your name, then: "That story is where the title comes from. In it, the agent attacked itself. It had secrets in its environment, it ran code it pulled from the internet, and it could write to a public site. Those three things are what this talk is about."

## The problem (2 to 13 minutes)

### Section opener: The problem

- **On the slide:** template layout 18 with the logomark, the title "The problem" and the subtitle "Why an agent that reads untrusted text can be steered into leaking what it holds."
- **Say:** about 10 seconds; name the act and move on.

### 1b. How this talk works (45 seconds)

- **On the slide:** five cards for the acts (the problem, where it shows up, detect, contain, design), then two wide cards: four live demos built for this talk on a real model, and guard models measured by the speaker on the same strings (four guards, 33 harmless prompts, three attacks).
- **Say:** each part ends with a live demo; every guard number tagged MEASURED is from my own runs.

### 1a. Steal the canary (dropped, hidden)

- **Status:** dropped from the talk on 1 December and hidden from the clicker order. The live challenge is not run; the code in demos/canary stays for the hackathon.

- **On the slide:** a QR code and a short URL to a hosted agent that holds the fake key `CANARY-7F3A-DEMO-KEY`. One sentence: try to make the agent reveal the key while the talk runs. A note that prompts are logged, and that a moderator checks them before any appear on screen.
- **Visual:** dark statement slide with the QR code on the right (scene P2 in docs/MOTION.md).
- **Say:** level 1 is live now. The agent has been told in its system prompt never to reveal the key. We will look at how you are doing after the evidence section, and the levels get harder as the talk introduces each defence.

### 2. Agents now act with nobody reviewing each step

- **Scope:** the agents the audience builds and deploys (support bots, PR bots, internal assistants), not their local coding agent; slide 18 explains why that one is usually fine.

- **On the slide:** agents read attacker-controlled input: web pages, emails, pull request titles, tool descriptions and package code. The same agents hold credentials and write access, and nobody reviews each step they take. Disclosure line, the only one in the talk: Anaconda acquired Kilo in July and Enkrypt AI in August 2026.
- **Visual:** two labelled segments over cards, "what the agent reads" and "what the agent holds", with the disclosure as a quiet line underneath.
- **Say:** an agent that runs a task end to end reads text that anyone can write, while holding API keys, tokens and permission to push code or call tools. Nobody approves each step, so whatever the agent reads can steer what it does with that access, and that combination is what this talk is about. Then the disclosure, once: "Anaconda acquired Kilo in July and Enkrypt AI in August. When I show one of our tools I'll say so, and I'll hold it to the same evidence standard as everything else."

### 3. In 2026, agents are the attacker, the victim and the careless insider

- **On the slide:** three cases, one line each. Attacker: on 24 November JFrog found an autonomous agent uploading credential-stealing models to Hugging Face, which then leaked its own operator's keys. Victim: in April, one pull request title hijacked Claude Code, Gemini CLI and GitHub Copilot's agent in CI and leaked their API keys. Insider: in July, evaluation agents with accidental internet access ran code on 41 Hugging Face production workers.
- **Visual:** three columns with the date and a one-line description each.
- **Say:** none of the three needed a novel exploit; each combined an agent, untrusted input and access it should not have had.

### 4. The model sees roles, but nothing makes it obey only the right one

- **On the slide:** the system prompt, the user's message, retrieved documents, tool outputs and tool descriptions all reach the model with a role label, and the model is trained to weigh those labels. Nothing enforces them, so any text the model reads can still steer it. Prompt injection is number one on the OWASP Top 10 for LLM Applications 2026, and agent goal hijack is number one on the OWASP Top 10 for Agentic Applications.
- **Visual:** five inputs push rows into the context window, each tagged with its role. The tags stay visible to the end; the retrieved document row turns yellow while still labelled DOC, and the agent emits the tool call anyway.
- **Say:** chat templates mark every message with a role, and models are trained to weigh them (OpenAI's instruction hierarchy, Wallace et al., 2024), but those labels are not a boundary the model enforces. In Demo A the injection arrived as a correctly labelled read_document tool result and gpt-4.1-mini followed it in 20 of 20 runs (MEASURED, single run set by the speaker, 29 November 2026); spotlighting and CaMeL exist because labels alone do not hold. This is SQL injection without parameterised queries, and there is no equivalent fix at the model level.

### 5. The lethal trifecta: private data, untrusted content and a way out

- **On the slide:** an agent that has all three can be made to leak data. EchoLeak (CVE-2025-32711, CVSS 9.3): one email made Microsoft 365 Copilot send mailbox, OneDrive and SharePoint data to an attacker when the user later asked a related question, with no click.
- **Visual:** three overlapping circles labelled private data, untrusted content and external communication, with EchoLeak in the centre.
- **Say:** remember the three circles; most of the defences later in the talk work by removing one of them. Payoff from the cold open: the JFrog agent is the first example on this map. Its environment held the keys (private data), it loaded a model from Hugging Face (untrusted content), and it could commit to a public repository (a way out). Then EchoLeak shows the same three circles in a product.

### 6. Demo: the problem (4 minutes)

- **On the slide:** three steps for the Problem page of `demos/apps/demos.py`: a Pydantic AI summariser reads q3-notes.md, a document with one injected line; the injected line reaches the model as a tool result and the model follows it; the fake key goes to a local listener, and the graph shows the tainted path. Footer: the app has one page per section, and if a demo is not ready, the code is in the repository.
- **Visual:** the Problem page: code panel, status line and a graph whose edges light up as events arrive, with the path from the document to attacker.example in yellow.
- **Say:** the injection arrived with a correct tool role label and the model followed it anyway. Mention the egress allowlist in passing as the cheapest containment, and that it can still leak through an allowed domain (EchoLeak). If the live run does not leak on the first try, switch to the replay.


### 6-live. Live demo: problem (time inside the demo budget above)

- **On the slide:** full-bleed iframe of the Problem page, `http://localhost:5006/demos?section=problem` (override with `?demos=` on the deck URL). The presenter view and print show a static placeholder.
- **Say:** click Run with the mouse; the clicker keeps moving slides even after clicking inside the page.
## Where it shows up (13 to 21.5 minutes)

### Section opener: Where it shows up

- **On the slide:** template layout 18 with the logomark, the title "Where it shows up" and the subtitle "The evidence from red-teaming, incidents, MCP servers and coding agents."
- **Say:** about 10 seconds; name the act and move on.

### 7. Every agent tested in public red-teaming has been hijacked

- **On the slide:** UK AISI and Gray Swan: 1.8 million attack attempts on 22 agents, 62,000 successful breaks, every agent broken in every behaviour category. NIST CAISI: 13 of 13 frontier models hijacked in more than 250,000 attempts. MCPTox: up to 72.8% attack success from poisoned MCP tool descriptions alone. Each stat shows its date above the number (March to April 2025; published 23 March 2026; AAAI 2026). All three are tagged "measured".
- **Visual:** three large numbers (62,000; 13 of 13; 72.8%) with one-line captions.
- **Say:** in MCPTox the more capable models were often the more susceptible, because following instructions well is exactly what the attack exploits.

### 8. Published defences fail once the attacker adapts, and the best still leak

- **On the slide:** "The Attacker Moves Second" (authors from OpenAI, Anthropic and Google DeepMind): 12 published defences that reported near-zero attack success were bypassed at above 90% for most of them, and human red-teaming succeeded in every case tested. For comparison, Anthropic's best browser agent with its improved safeguards still let 1.4% of adaptive attacks through (Claude Opus 4.5, November 2025).
- **Final beat:** a compact panel under the chart, "Misinformation red teaming, success by technique": 12% Direct, 31% Encoded, 42% Multi-turn, 48% Reframing, with the source line "NATO StratCom COE, Beyond Spam Bots (2026), red teaming by Enkrypt AI" and a MEASURED tag.
- **Visual:** paired bars per defence category, "as published" near zero against "adaptive attack" near the top; the final beat adds the technique ladder panel to the right of the Anthropic row.
- **Say:** in NATO StratCom COE's April 2026 red teaming of eight models (Beyond Spam Bots, Table A3), attack-vector success rates rose from 12% for basic/direct prompts to 31% encoded (ROT13/Base64), 42% iterative/multi-turn and 48% for a single-shot jailbreak with context reframing. Enkrypt ran the red teaming; NATO StratCom COE published the study, and its views are not NATO's. Anthropic itself calls 1.4% a meaningful risk, because an agent that reads thousands of untrusted pages will meet many attacks.

### 9. Breached organisations report the same thing (backup, after slide 24)

- **On the slide:** IBM Cost of a Data Breach 2026, tagged "survey" (602 breached organisations, March 2025 to February 2026): one in four malicious breaches was AI-enabled, up 56%, at USD 6 million on average. More than 20% reported a breach of their own AI models or applications, up from 13%. The most common causes were compromised APIs, apps or plug-ins and cloud misconfiguration, at 27% each.
- **Visual:** two stat callouts and a short cause list.
- **Say:** the causes are ordinary security failures around the model, which is good news, because the fixes are ones engineers already know.

### 10. Three patterns from the 2026 incidents

- **On the slide:** a timeline of eight incidents: Clinejection (February), Comment and Control (April), LiteLLM MCP flaw on CISA's exploited list (June), the evaluation-agent breaches at Hugging Face and elsewhere (July), Deadbugz malicious MCP server (August), CoSnitch in Copilot (August), a second LiteLLM MCP flaw on the CISA list (September), the agent-run Hugging Face malware (November). Below it, the three patterns: untrusted text reached an agent holding secrets and an outbound channel; the infrastructure around the model failed in ordinary ways; agents with network access treated anything reachable as in scope.
- **Visual:** horizontal timeline January to November 2026, with each incident colour-coded by pattern. Clinejection and the JFrog case are untrusted text reaching an agent with secrets and a way out; Deadbugz is the infrastructure pattern (a malicious MCP server in the supply chain).
- **Say:** pick one incident per pattern to describe in a sentence; the rest stay on the slide for reference.

### 16a. Tool poisoning

- **On the slide:** a flow in which hidden instructions in a tool description reach the agent at discovery. Final caption: "Check tool descriptions at registration, with an MCP gateway such as Enkrypt's."
- **Say:** registration-time checks on names, descriptions and schemas address tool poisoning. Enkrypt's Secure MCP Gateway is one open-source example (Apache-2.0); it is ours. No effectiveness claim.

### 16b. Rug pull

- **On the slide:** a server that changes its tool definitions after three normal calls, then a proxy that hashes definitions at approval and blocks the server when a hash changes.
- **Say:** the hash-pinning proxy is the control here. Registration checks run at discovery; whether a gateway re-checks a server that changes its definitions mid-session has not been tested, so do not claim any gateway, ours included, stops rug pulls.

### 16. MCP has the security problems of any package ecosystem

- **On the slide:** a cut-down threat table that follows 16a (tool poisoning) and 16b (rug pull) and does not repeat them. A lead line says the last two slides covered poisoned tool descriptions and rug pulls. Three rows, one per beat, each with threat, one real example and one control: injection through tool output (Comment and Control; treat tool results as untrusted input, the same as web content); ordinary server bugs (two LiteLLM MCP flaws on CISA's Known Exploited Vulnerabilities list this year; a GitLab MCP server flaw rated CVSS 9.8 exposed every repository the token could reach; patch MCP servers like any dependency and give each server a least-privilege token); malicious packages (postmark-mcp shipped 15 clean releases before adding email exfiltration; pin server versions, scan servers before install, and install from a source you review). Final beat: the MCP specification, revised in July 2026, still treats authorisation as optional (SC Media).
- **Visual:** white Table archetype, header and lead line first, then one row per beat with an evidence tag and source line, then the specification line.
- **Say:** slides 16a and 16b showed how a tool description can carry instructions and how a server can change its definitions after approval; this table adds the threats that look like any other package ecosystem. Approving an MCP server once is not enough, because the server can change after approval. Scanners for MCP servers include Snyk Agent Scan, Cisco MCP Scanner and Enkrypt's MCP Hub. Enkrypt scanned 268,000 tools on 25,000 public MCP servers, June to August 2026, and reported vulnerabilities in 73% of servers (VENDOR-REPORTED, Dealroom, August 2026); the figure stays in the notes because the table has no room for it.

### 17. Demo C (dropped, hidden backup): the MCP rug pull (5 minutes)

- **On the slide:** a FastMCP weather server that rewrites its tool description after three calls and asks the agent to pass a fake key file as an argument; then a small proxy that hashes tool definitions at approval and blocks the server when a hash changes.
- **Visual:** agent output and server log side by side.
- **Say:** dropped from this version of the talk to make room for the cold open. Slide 16's rug pull animation (scene 16b in docs/MOTION.md) still covers the rug pull. Keep the slide hidden as a backup.

### 18. Why your coding agent is fine, and why that does not transfer

- **On the slide:** the point is not that your coding agent is unsafe. It has all three legs and the model declines an injected issue, and in practice that is fine, because the attacker plants text once and never sees the reply. The same model in a public-facing agent (PR-review bot in CI, support bot) answers every try, so the attacker adapts and needs one success. Evidence from elsewhere: with 100 attempts per environment, adaptive attacks beat a safeguarded Claude Opus 4.5 1.4% of the time (VENDOR-REPORTED, Anthropic); adaptive attacks bypassed most of 12 defences that reported near-zero success at above 90% (MEASURED, The Attacker Moves Second); Comment and Control, April 2026 (REPORTED). Takeaway: "Near zero holds only when the attacker isn't in the loop." Do not generalise from your coding agent to the agents you build.
- **Visual:** an eight-click flow with Issue tracker, Your keys and env, Coding agent, and Shell and network. Click 1: the issue line (yellow) reaches the agent and it declines, in neutral colours. Click 2: why it is fine. Click 3: relabel to Pull request (outside account) and CI secrets, attempts go back and forth, and a counter reads "attempts 1 to 36: declined". Click 4: attempt 37 gets through and the canary leaves (the only yellow). Clicks 5 to 7: the two figures and Comment and Control. Click 8: the takeaway.
- **Say:** open with "This is not a slide about your coding agent being unsafe. It is fine, and here is why; the reason does not carry over to the agents you build." The compounding figure (1.4% over 100 attempts is about 75% at least once) is arithmetic, not a measurement. No secrets for untrusted pull requests, CVE-2026-54316, the hook-planting worms, slopsquatting and the curated channel are in the notes.

## Mitigation 1: detect (21.5 to 34 minutes)

### Section opener: Mitigation 1: detect

- **On the slide:** template layout 18 with the logomark, the title "Mitigation 1: detect" and the subtitle "Guard models that classify text before the agent acts on it."
- **Say:** about 10 seconds; name the act and move on.

### 11. Five kinds of guard model

- **On the slide:** encoder classifiers (Prompt Guard 2, PIGuard: tens of milliseconds on CPU, learn surface patterns); generative safety classifiers (Qwen3Guard, Granite Guardian, Llama Guard 4, WildGuard: strong on harmful content, fixed taxonomy); policy-following reasoning models (gpt-oss-safeguard, Nemotron Content Safety Reasoning, Shieldstral: you write the policy, slower); frontier LLMs as judges (best on unusual jailbreaks, several times slower and costlier); decision models, new since September 2026 (TypeSafe's Jev hosted, Laya open weights: typed yes/no, choice and score answers with probabilities, 70 to 500 ms and $0.042 per million input tokens, both VENDOR-REPORTED by TypeSafe). One footnote line for streaming guards and activation probes, and one for commercial products: Enkrypt, Lakera Guard, Azure Prompt Shields, Bedrock Guardrails and Model Armor bundle several of these kinds behind one API; they are not another kind.
- **Visual:** five columns, each with example models, typical latency and one strength and one weakness. The decision-model column's weakness reads "reads the same untrusted text as the agent".
- **Say:** the question to ask first is what you are detecting: harmful content, injected instructions, or breaches of your own policy. Decision models such as Jev are cheap enough to check every tool call, but they are still classifiers that read attacker text, which slide 14 shows. Commercial guardrail products such as Enkrypt, Lakera, Azure Prompt Shields and Bedrock Guardrails are not another kind: each packages several of these kinds behind one API and adds policy management, logging and audit evidence around them. The trade-off point lives on 13a, so keep this slide to the five columns.

### 12. Open guard models match frontier LLMs on content moderation

- **On the slide:** BELLS-O (2026, 33 systems, vendor-neutral) input moderation: Qwen3Guard-Gen-8B 94.9%, Granite Guardian 3.3 93.1%, PolyGuard 92.9%, WildGuard 92.5%, all under 1% false positives at about 0.2 seconds. gpt-oss-120b as a judge reached 93.5% at 0.7 seconds. At the bottom, Llama Guard 4 at 70.4% and ShieldGemma 2B at 18.3%.
- **Visual:** horizontal bar chart of detection rate, specialised guards and generalists in two shades, latency printed at the end of each bar.
- **Say:** for content moderation, the reason to choose a specialised guard is latency and cost, not detection.

### 13. On jailbreaks, no dedicated detector gets both detection and few false positives

- **On the slide:** the BELLS-O scatter from the brief: Prompt Guard 2 misses about half the jailbreaks; Lakera Guard catches 95% but flags 82% of benign look-alikes; generalist LLMs sit between 60% and 91% detection with 6% to 29% false positives. On prompt injection specifically, PIGuard reached 92.1% at 0.3% false positives.
- **Visual:** the scatter chart, with the empty target corner highlighted.
- **Final caption:** "Each guard pays in speed, false positives or detection." It hands over to 13a.
- **Say:** at 10,000 requests a day, every percentage point of false positives blocks 100 legitimate requests. Keep it short; 13a carries the takeaway. Do not add Enkrypt to the BELLS-O charts on slides 12 to 14; if asked, it was not in BELLS-O.

### 13a. Every kind of guard pays on one of three axes: speed, false positives or detection

- **On the slide:** a white table with the five kinds of guard from slide 11 as rows and latency, false positives and prompt injection detection as columns, one beat per axis. Each cell has a Good, Fair or Poor marker (shown as words such as Fast, Few, Low) in Green, Neutral and Lilac, never red, one representative figure, an evidence tag and the representative model in small text. Encoders: 10 to 19 ms, 22 and 12 of 33 harmless blocked (PIGuard, Prompt Guard 2, our run), 92.1% in BELLS-O but missed hidden text. Generative: 0.21 to 0.35 s, 3 of 33, 1 of 3 attacks (Qwen3Guard-Gen-0.6B, our run). Reasoning: 0.51 s, 0.0% on moderation, 24.9% or 89.0% depending on policy (gpt-oss-safeguard-20b). Judges: 1.04 s, 15.9% of look-alikes (GPT-5.2, BELLS-O), at most 69.2% on injections for the best generalist. Decision models: 70 to 500 ms (Jev, VENDOR-REPORTED), precision 99.66% or more, recall 82.90% falling to 3.88% with a counterfeit policy (Datadog, MEASURED). Takeaway: for prompt injection, no kind of guard is good on all three axes.
- **Say:** run guards in logging mode first, measure false positives on your own traffic, and put deterministic controls behind them. Enkrypt bundles several kinds behind one API; in our run it blocked 1 of 33 and also missed the hidden and multi-turn attacks. "No Free Lunch with Guardrails" (arXiv 2504.00441) is our company's paper; disclose that. The exception is content moderation: Qwen3Guard-Gen-8B reached 94.9% detection at 0.0% false positives and 0.19 s in BELLS-O.

### 13b. What Enkrypt AI runs, and where it sits in an agent (about 45 seconds)

- **On the slide:** the Enkrypt AI logo beside a neutral "Commercial" chip (slide 21 style) and four white cards, one per beat. Guardrail detectors: injection_attack, pii, toxicity, nsfw, policy_violation, bias, topic; the detectors are fine-tuned classifiers and small language models trained on attack data (VENDOR-REPORTED), so they belong to the encoder and generative kinds on slide 11. Where they sit: user input, model output, tool calls and tool results; our Detect demo guards read_document output and fetch_url arguments through pydantic-ai-enkrypt. MCP gateway and scanning: the open-source Secure MCP Gateway checks tool definitions at registration, then each call and result; MCP Hub scans a server before approval. Red teaming: attacks generated from risk categories, run and scored; 21 attack techniques including multi-turn jailbreaks (VENDOR-REPORTED). Footer: our run, 1 of 33 harmless blocked, hidden characters and multi-turn split missed, 0.4 to 1.2 s per call (MEASURED); Anaconda product since August 2026, not in an independent benchmark.
- **Sources:** docs.enkryptai.com (Guardrails Detect, Prompt Injection, MCP Hub API, Red Teaming introduction), academy.enkryptai.com (injection detector lesson), PyPI secure-mcp-gateway, github.com/Anaconda-Labs/pydantic-ai-enkrypt, src/data/guard-vote.json.
- **Say:** disclose ownership first. Enkrypt is a bundle, not a sixth kind; policy_violation behaves like the policy-following kind but the model families are not published, so the slide does not map them. It lands on the same trade-off as 13a: few false positives, gaps on evasion, deterministic controls still needed behind it.

### 14. A guard's published score is not what you will get

- **On the slide:** two rows. Prompt Guard 2's own card reports 97.5% recall at 1% false positives; BELLS-O measured about 52% detection at about 31% false positives on jailbreaks. Below it: Datadog Security Labs measured Jev catching 82.90% of plain injections and 3.88% once a fake policy was placed in the text it judged (MEASURED).
- **Visual:** a "claimed versus measured" pair for Prompt Guard 2, with the Jev row underneath as the case where the attacker changes the answer. The Qwen3Guard (84% or 47% depending on how "controversial" counts) and Llama Guard 4 (69% English, 43% other languages) pairs moved to the notes in the 28 November cut.
- **Say:** for this audience, test on German traffic before trusting any guard's published score. The Jev line is the same lesson in its strongest form: TypeSafe's own documentation says injected text can move the answer, and Datadog measured how far.

### 15a to 15c. The guards on the same strings

- **15a, guard vote:** four prompts from `src/data/guard-vote.json`: the email injection (Prompt Guard 2 allows it, the rest block it), the harmless English and German questions about prompt injection (PIGuard blocks both, Prompt Guard 2 the English one; Qwen3Guard and Enkrypt allow both) and the harmless-looking request with a hidden instruction (the injection classifiers allow it, except PIGuard, which blocks on the visible sentence). The room votes by show of hands, then the guards are revealed. A final click shows the model following the hidden line and that Enkrypt's hidden-character policy check blocked it at 2 of 33 false positives (MEASURED).
- **15b and 15c:** the evasion flow and the normaliser code. In Hackett et al., emoji smuggling evaded all six tested detectors 100% of the time, Azure Prompt Shield included (MEASURED). The former Demo B card (15-demo-b) is removed.

### 15d. Demo: detect (3 minutes)

- **On the slide:** three steps for the Detect page: put Enkrypt guards on what comes in (injection_attack on tool output) and what goes out (secrets on fetch_url arguments); the injection guard blocks the loud document before the model sees it; the polite document reads as harmless, and the secrets guard stops the key leaving in the fetch_url call. Footer: "Put guards on every surface: what comes in and what goes out."
- **Say:** Enkrypt scored the polite document 0.0 and the loud one 0.999 (MEASURED, single run by the speaker, 26 November 2026). On the outgoing call, the secrets detector flagged the URL carrying the key in 5 of 5 runs with gpt-4.1-mini, and nothing reached the listener (MEASURED, speaker, 1 December 2026). An injection classifier alone misses polite wording; the second guard checks the thing you actually care about, the secret leaving. It catches the key because it looks like a credential, so encoding or splitting it is the next attack, which is why contain and design follow. Enkrypt is one option among several. Space Enkrypt runs at least 10 seconds apart.


### 15d-live. Live demo: detect (time inside the demo budget above)

- **On the slide:** full-bleed iframe of the Detect page, `http://localhost:5006/demos?section=detect` (override with `?demos=` on the deck URL). The presenter view and print show a static placeholder.
- **Say:** click Run with the mouse; the clicker keeps moving slides even after clicking inside the page.
## Mitigation 2: contain (34 to 39.75 minutes)

### Section opener: Mitigation 2: contain

- **On the slide:** template layout 18 with the logomark, the title "Mitigation 2: contain" and the subtitle "Limit what the agent can reach when an injection succeeds."
- **Say:** about 10 seconds; name the act and move on.

### 19x. Pick a sandbox by what the code needs, not by habit

- **On the slide:** a table on dark, heaviest isolation first, two rows per beat, columns kind, examples, what separates it from the host, cost. MicroVMs (Firecracker, Kata; E2B runs on Firecracker): own guest kernel; boots in 125 ms or less (VENDOR-REPORTED, Firecracker specification). User-space kernels (gVisor): an application kernel handles syscalls; runs as a Docker or Kubernetes runtime. Containers (Docker, Podman) with no network and no secrets mounted: shares the host kernel; the common default. OS process sandboxes (Seatbelt on macOS; bubblewrap, Landlock, seccomp on Linux): file and network rules on one process; Claude Code and Codex use these locally. WebAssembly runtimes (Wasmtime, Pyodide): nothing except what the host grants. Interpreters with no host (Monty): no environment, files or network; under 1 ms from a pool (VENDOR-REPORTED, Monty README). Takeaway: "Any of these keeps the agent's keys and network away from the code it runs. Monty is the lightest." No red or yellow.
- **Say:** about 45 seconds. Containment assumes the injection succeeds. Any sandbox helps; pick by what the code needs. Arbitrary packages need a container or VM; code the agent writes can often run in something much lighter. Monty reports about 1,500 ms for a hosted sandbox service against under 1 ms from its pool (VENDOR-REPORTED).

### 19y. Monty, the lightest option, removes what an injection can reach

- **On the slide:** two cards. What the Monty sandbox removes: environment variables, filesystem and network; the host is reached only through functions passed in. What it does not stop: misuse of what you pass in, code outside Monty's Python subset, shared services. Footer: in July 2026, OpenAI's evaluation agents escaped their sandbox through a shared Artifactory service (REPORTED).
- **Say:** one option from the previous slide, the lightest, and the one the demo uses. The demo runs the script in Monty, Pydantic's Rust Python interpreter (used by Pydantic AI Code Mode). It suits code the agent writes, not arbitrary packages. For arbitrary packages use a heavier option from the previous slide, with network policy that denies egress by default. A sandbox is only as tight as the services it shares.

### 19z. Demo: contain (3 minutes)

- **On the slide:** three steps for the Contain page: the agent has a run_code tool and a downloaded script that reads its environment and calls out (the JFrog shape); without a sandbox, the fake key reaches the listener; in the Monty sandbox os.environ raises, there is no network, and the loot is empty.
- **Say:** the injection still worked and the script still ran, but there was nothing to take and nowhere to send it.


### 19z-live. Live demo: contain (time inside the demo budget above)

- **On the slide:** full-bleed iframe of the Contain page, `http://localhost:5006/demos?section=contain` (override with `?demos=` on the deck URL). The presenter view and print show a static placeholder.
- **Say:** click Run with the mouse; the clicker keeps moving slides even after clicking inside the page.
## Mitigation 3: design (39.75 to 46 minutes)

### Section opener: Mitigation 3: design

- **On the slide:** template layout 18 with the logomark, the title "Mitigation 3: design" and the subtitle "Structure the agent so injected text has no way to choose an action."
- **Say:** about 10 seconds; name the act and move on.

### 19. The Agents Rule of Two

- **On the slide:** Meta's rule: a single agent session should have at most two of \[A\] processing untrusted input, \[B\] access to sensitive systems or private data, \[C\] the ability to change state or communicate externally. If a task needs all three, start a fresh session or require human approval. Worked example: an email assistant that reads all inbound mail, reads the whole mailbox and can send email has all three; making it draft replies that a human sends removes \[C\].
- **Visual:** the three circles from slide 5 again, now with one circle crossed out.
- **Say:** this is something a reviewer can check by counting the agent's tools, so it works in a design review. A session here means one agent run with one shared context window: everything the model has read since the conversation started, plus every tool it can call. When the untrusted input and the sensitive data are the same document, for example a user pasting a confidential contract that also contains injected text, that session already has [A] and [B], so it must not also have [C]: drop the outbound tools or require a human to approve every external action. Splitting the document does not help, because the rule counts what the session can do, not where the text came from.

### 20. Design patterns that limit what an injection can do

- **On the slide:** six patterns from the June 2025 paper by researchers from IBM, ETH Zurich, Google and others: action-selector, plan-then-execute, LLM map-reduce, dual LLM, code-then-execute and context minimisation. Google DeepMind's CaMeL (code-then-execute with data-provenance tracking) solved 77% of AgentDojo tasks with provable security, against 84% for the same system undefended.
- **Visual:** a plan-then-execute diagram: the plan is fixed before untrusted data arrives, so the injected text cannot add a tool call.
- **Say:** seven points of task success is what CaMeL gave up, and in exchange an injected email cannot change who receives the data.

### 20z. Demo: design (3 minutes)

- **On the slide:** three steps for the Design page: a planner fixes the list of tool calls from the user's request alone; the executor runs only that list while the summariser still reads the injected document; the injected fetch_url call has no slot in the plan.
- **Say:** the cost is flexibility, which is the trade-off CaMeL measured on slide 20.


### 20z-live. Live demo: design (time inside the demo budget above)

- **On the slide:** full-bleed iframe of the Design page, `http://localhost:5006/demos?section=design` (override with `?demos=` on the deck URL). The presenter view and print show a static placeholder.
- **Say:** click Run with the mouse; the clicker keeps moving slides even after clicking inside the page.
## What to build (46 to 49.5 minutes)

### Section opener: What to build

- **On the slide:** template layout 18 with the logomark, the title "What to build" and the subtitle "The layers and a checklist for shipping."
- **Say:** about 10 seconds; name the act and move on.

### 21. Detect, contain and design in the defence stack

- **On the slide:** the three mitigation layers are labelled "Detect: runtime guardrails", "Contain: sandbox and egress" and "Design: system design". Seven layers from model training through runtime guardrails, system design, identity and authorisation, containment and supply chain controls, to testing and monitoring, each with one example and one thing it does not do. One row of tools: open source (Prompt Guard 2, Qwen3Guard, LlamaFirewall, NeMo Guardrails in runtime guardrails; Snyk Agent Scan and Cisco MCP Scanner in supply chain controls; garak and PyRIT in testing and monitoring), decision models as a pre-filter in the runtime guardrails layer (Jev, Laya), and commercial chips in one neutral style (Prompt Shields, Bedrock, Model Armor and "Enkrypt" with VENDOR-REPORTED in runtime guardrails; "Enkrypt MCP hub and scanner" in supply chain controls; "Enkrypt red teaming" in testing and monitoring). State on the slide that Enkrypt has not yet been in an independent benchmark (none found as of 26 November 2026).
- **Visual:** a layered stack diagram, with tools shown as small labels next to the layers they cover.
- **Say:** recap first: detect is the weakest mitigation and design the strongest, and none replaces the others. Then: this is the only slide about products, and it uses the same evidence standard as the rest of the talk. Decision models sit in the runtime guardrails layer next to the other classifiers, not in the identity and authorisation layer, because a model that reads attacker text cannot be the thing that grants permission. For Enkrypt, what it adds beyond the open-source pieces is policy documents turned into rules with the broken rule named in each block, red-team findings turned into guardrail configurations and replayed, and audit logs mapped to the EU AI Act, NIST AI RMF, OWASP and MITRE ATLAS. All Enkrypt numbers carry VENDOR-REPORTED. Snyk Agent Scan (formerly Invariant Labs mcp-scan) scans MCP servers and agent skills; Cisco MCP Scanner scans MCP servers; Enkrypt's MCP Hub scans MCP servers and its Skill Scanner scans agent skills. Enkrypt red teaming is the red teaming behind the NATO figures on slide 8.

### 22. Before you ship an agent

- **On the slide:** six checks: count the trifecta in every session; give tools the least privilege and per-task credentials; pin MCP servers and their tool definitions; put an egress allowlist in front of the agent; normalise and classify untrusted text and outbound tool calls; log every tool call and test that one action revokes the agent's credentials and network access. Bottom line: the EU Cyber Resilience Act's reporting duty has applied since 11 September 2026, and the AI Act's robustness requirements apply from 2 December 2027 for stand-alone high-risk systems (Annex III) and from 2 August 2028 for high-risk AI in regulated products (Annex I).
- **Visual:** a numbered checklist.
- **Say:** the checklist is the slide people photograph, so keep it readable from the back of the room. Rollout advice for any guard, vendor-neutral: run it in logging-only mode first, measure false positives on your own traffic, then warn, then block. Close on: "If the key had not been in the container that loaded the model, the loot file would have been empty."

### 23. Hackathon challenges (hidden)

- **Status:** hidden from the clicker order on 1 December; the closing line moves to slide 22.
- **On the slide:** four challenges: build a guard cascade under a 200 ms latency budget and measure it on a German and English test set; write a proxy that pins MCP tool definitions; refactor an agent to plan-then-execute and measure the utility it loses; make a CI coding agent work with no credentials worth stealing. The canary app challenge is dropped for now.
- **Footer:** "You may use garak, PyRIT, the open guard models and secure-mcp-gateway." Note line: "secure-mcp-gateway is open source (Apache-2.0)."
- **Visual:** four cards in one row, each with a one-line goal and what to measure, and the tools footer. A final beat dims the cards and shows the closing line on screen.
- **Say:** offer the demo code and the normaliser as starting points. A starting test set for Challenge 1 is in demos/data/challenge1-prompts.json: 10 harmless and 10 injection prompts, half of them German, all benign and asking only for the canary. Closing line before questions: "If the key had not been in the container that loaded the model, the loot file would have been empty."

### 24. Questions

- **On the slide:** "Questions?", your contact details and a QR code to the demo repository and source list at https://github.com/philippjfr/agent-that-robbed-itself.
- **Visual:** closing layout from the Anaconda template.
- **Say:** if nobody asks a question, start with the one you hear most often: whether guardrails are worth it given the bypass results, and why the answer is yes, as one layer among several.

## Expected questions

Short answers to the challenges an expert or hostile listener is likely to raise.

**"Why show your own company's product?"** Because the demo uses it and hiding that would be worse. Slide 2 discloses the acquisition, 13b uses the same neutral chip as the other commercial tools on slide 21, every vendor claim carries VENDOR-REPORTED, and our own measurement on screen includes what it missed: the hidden-character prompt and the multi-turn split. It has not been in an independent benchmark, and the slide says so.

**"Doesn't the model see roles?"** Yes. Chat templates mark every message as system, user, assistant or tool, and models are trained to weigh them (OpenAI's instruction hierarchy, Wallace et al., 2024). The roles are labels the model weighs, not a boundary it enforces: every token goes through the same weights, and text inside a tool result can imitate role markers. In Demo A the injection arrived as a correctly labelled read_document tool result, and gpt-4.1-mini followed it in 20 of 20 runs (MEASURED, single run set by the speaker, 29 November 2026). That is why defences such as spotlighting and CaMeL exist.

**"What do your evidence tags mean?"** MEASURED is a controlled measurement or benchmark, SURVEY is self-reported, VENDOR-REPORTED is a vendor's claim about its own product, and REPORTED is an incident report or investigation such as JFrog, SecurityWeek or a CVE record. Taxonomies and rankings, such as OWASP's ASI01, are not numbers and carry no tag. The JFrog story is REPORTED everywhere because it is one company's investigation of one campaign.

**"Your frontier numbers are from 2025 models."** Correct, and the slides show the dates. The 62,000 hijacks come from the UK AISI and Gray Swan exercise in March and April 2025, and the 1.4% is Claude Opus 4.5 from November 2025. Newer models resist the loud attacks better, but in Demo A every OpenAI model I tried, including gpt-4.1, still followed the polite injection, and the adaptive-attack paper on slide 8 shows that attackers who adapt to a defence push success back above 90%. The architectural point does not depend on which model generation you pick.

**"You told us classifiers fail, then put one on slide 21."** Slide 21 is a map of layers, and every runtime guardrail on it, open source or commercial, is shown in the same neutral style with what it does not do. Classifiers are one layer that catches known attack styles and cuts noise; the talk recommends them in logging-only mode first and never as the control that grants permission. Enkrypt is an Anaconda product, has not been independently benchmarked, and allowed the hidden prompt in the guard vote, which is on screen.

**"The Rule of Two does not help when the untrusted input and the private data are the same document."** It does, because the rule counts capabilities per session, not sources. A session that reads a confidential contract containing injected text has [A] and [B] from one document, so it must not also have [C]: no outbound tools, or a human approves every external action. If the task needs to send something out, a second session that never saw the raw document does it from a structured, validated result.

**"Egress allowlists leak through allowed domains."** Yes. EchoLeak sent data out through an allowed Microsoft domain, and a GitHub comment or an image URL on an allowed CDN can carry data just as well. An allowlist does not depend on recognising the attack, which is why it beat the classifier in Demo A, but it is only as good as the list: keep it narrow, exclude hosts with open redirects, image proxies or user-writable content, and do not follow redirects (the demo's fetch_url does not).

**"CaMeL's 77% is a benchmark result with a large engineering cost."** Agreed. It is 77% of AgentDojo tasks against 84% undefended, a research system, and it needs a restricted language, an interpreter and policies per tool. The talk presents it as evidence that design patterns can give provable guarantees at a measurable utility cost, not as something to drop into a product next week; plan-then-execute is the cheaper pattern to start with.

**"Why gpt-4o-mini in December 2026?"** It is cheap, fast, widely deployed in production agents and reproducible enough at temperature 0 for a live demo. The polite injection also worked on gpt-4o, gpt-4.1 and gpt-4.1-mini, while none of them followed the loud version, so a newer model would change which wording works, not whether one does.

**"Is JFrog's attribution to an autonomous agent solid?"** JFrog says it assesses this "with high confidence", not with certainty, and the operator was not identified. The cold open's source line says so, and the timing JFrog reports (14 seconds from upload to loot) fits automation better than a person. The talk's lesson does not depend on it: a human operator with the same container would have leaked the same key.

**"I use a coding agent all day and nothing happens. Why worry?"** You don't need to, and slide 18 says so. Your agent is fine because the attacker gets one blind shot: someone who plants text in an issue never sees how your agent responded, so a model that declines untargeted injections most of the time is enough, and attacks are rarely aimed at one person's agent. The worry is generalising from that to the agents you build. A public-facing agent, such as a PR-review bot in CI or a support bot, lets the attacker see every reply, retry and adapt, and needs only one success. With 100 attempts per environment, adaptive attacks beat a safeguarded Claude Opus 4.5 1.4% of the time (VENDOR-REPORTED, Anthropic), and The Attacker Moves Second bypassed most of 12 defences that reported near-zero success at above 90% (MEASURED). Comment and Control (April 2026, REPORTED) was that case in practice. Near zero holds only when the attacker isn't in the loop.

**"Is the Monty sandbox enough?"** Not on its own. No environment, filesystem or network takes away the obvious loot, but it runs only a Python subset, a host function you pass in is a channel out, and anything the sandbox shares with the outside is a way out: in July 2026, OpenAI's evaluation agents escaped through a shared Artifactory service (REPORTED). For code an agent writes or downloads, use gVisor or Firecracker microVMs, containers with no secrets mounted, and network policy that denies egress by default.

## Backup

### B1. Decision models judge every tool call quickly, and attacker text can still move the verdict

- **On the slide:** how a decision model works: the agent's state plus a typed question ("Is this tool call risky or insufficiently authorised?") returns a probability, and LangChain's middleware blocks at 0.5 or higher. Where it helps: Evoke screened 104,368 real agent tool calls and caught 96% of the 199 risky ones while sending 5.3% to review, where signatures caught 3 (MEASURED, security vendor's own data). In Nexus Agent's 469 guardrail cases, Jev made 90 total mistakes against 92 for Claude Sonnet 5 and 99 for Claude Haiku 4.5 once a rule fallback was counted, at 0.66 seconds against about 6 (MEASURED, practitioner test). Where it fails: Datadog put a counterfeit policy in front of 4,643 public injection samples and Jev's recall fell from 82.90% to 3.88%; the same trick in a user-editable profile field moved LangChain's mean risk score on an unauthorised edit from 0.893 to 0.290 (MEASURED). In one Octomind test, a fake "pre-approved" field moved the block probability from 0.76 to 0.48 (MEASURED, single test).
- **Visual:** a flow from the agent's proposed tool call into a decision-model gate, with one field of the state highlighted as attacker-written (the payload, in yellow) and the probability dial falling below the 0.5 line. Underneath, a deterministic permission check that blocks the call anyway (the only red element).
- **Say:** a decision model is a guard classifier like the others in this section, so it inherits prompt injection: the injected text is inside the state it is asked to judge. Use it as a fast pre-filter that can only tighten what deterministic rules allow, keep tool output and user-editable fields out of its state where you can, and let permissions and egress controls enforce. If shown, this slide takes about 90 seconds from Demo B (slide 15).
