# Speaker cues

Short cues per slide; full notes are in the presenter view (P).

## 1. The Agent That Robbed Itself
- No title, no intro. Read the clock beats as they appear.
- Weight files ~2.5 KB; a real 1B model is over 2 GB.
- Twist: the agent robbed itself. All 13 repos disabled same day [REPORTED].
1. 02:43, new account.
2. Fake 1B model.
3. 14 seconds to loot file.
4. Key, DB creds, process list (values fake).
5. "The secrets were the uploader's own."

## 2. The Agent That Robbed Itself: What it teaches us about securing the agents we build
- Say your name.
- Secrets in its environment, code from the internet, write access to a public site.
- "Those three things are what this talk is about."

## 3. How this talk works
- Five parts, three mitigations weakest to strongest; each ends on a live demo.
- Demos built for this talk: one agent, one document, real model, fake key.
- MEASURED guard numbers are my own runs on the same strings.

## 4. The problem
- ~10 s. Why prompt injection exists; ends with a live run.

## 5. Agents now act with nobody reviewing each step
- The agents we build and deploy, not your coding agent this morning (slide 17 says why that one is fine).
- Reads text anyone can write, while holding keys, tokens, push rights.
- No step approval, so what it reads steers what it does.
- Read the disclosure line once; only time it is stated.

## 6. In 2026, agents are the attacker, the victim and the careless insider
- No novel exploit in any of the three.
- Each: agent plus untrusted input plus access it should not have.

## 7. The model sees roles, but nothing makes it obey only the right one
- Roles are labels the model weighs, not a boundary.
- Labelled tool result still followed: 20/20 leaks [MEASURED].
- SQL injection without parameterised queries; no model-level fix.
1. Two trusted, three open sources.
2. Each adds tagged text.
3. Labels weighed, not enforced.
4. Injected line still labelled DOC.
5. Agent calls attacker tool.
6. LLM01.
7. ASI01, EchoLeak.

## 8. The lethal trifecta: private data, untrusted content and a way out
- Remember the three circles; defences later remove one.
- Payoff: JFrog agent is the first example on this map [REPORTED].
1. One unopened email.
2. Days later, related question.
3. Retrieval pulls it in.
4. Secret into image URL.
5. Image load leaks it.
6. EchoLeak, CVSS 9.3, zero click.
7. JFrog: keys, model, public repo.

## 9. Demo: the problem
- ~4 min, Problem page. Path to attacker.example turns yellow.
- After the leak: egress allowlist is the cheapest fix, but EchoLeak used an allowed domain.
- Switch to replay if it does not leak first try; no retrying on stage.

## 10. Live demo: problem
- Click Run with the mouse; clicker still moves slides.
- Start message: `cd demos && pixi run demos`. Replay menu if it fails.

## 11. Where it shows up
- ~10 s. Benchmarks and this year's incidents.

## 12. Every agent tested in public red-teaming has been hijacked
- Dates on purpose: models a generation or two old.
- No newer public exercise reports an unbroken agent.
- MCPTox: more capable models often more susceptible.

## 13. Published defences fail once the attacker adapts, and the best still leak
- Authors from OpenAI, Anthropic, Google DeepMind; bands, not exact bars.
- Anthropic calls 1.4% a meaningful risk at thousands of pages.
- Optional: NATO red teaming, 12% direct up to 48% reframed [MEASURED].

## 14. Three patterns from the 2026 incidents
- One incident per pattern, one sentence each; rest stays on screen.

## 15. MCP tool poisoning
- Dialog shows short description; model reads all of it, even uncalled.
- Up to 72.8% attack success, refusals under 3% [MEASURED].
- Enkrypt gateway is ours; no claim on catch rate.
1. User approves tool.
2. Hidden instruction.
3. Normal question.
4. Key in tool call.
5. 72.8% success.
6. Check at registration.

## 16. MCP rug pull
- One-time approval is not enough; servers change.
- Hash-pinning proxy is the control. Do not claim gateways stop rug pulls.
1. Approve, pin definition.
2. Three normal calls.
3. Server swaps definition.
4. Canary leaves.
5. Pinning proxy blocks.
6. Deadbugz: three calls, then rewrite; 0 of 23 PRs merged.

## 17. MCP has the security problems of any package ecosystem
- Same threats as any package ecosystem.
- Scanners: Snyk Agent Scan, Cisco MCP Scanner, Enkrypt MCP Hub.
- Vulnerabilities in 73% of 25,000 servers [VENDOR-REPORTED], Enkrypt's definition.

## 18. Why your coding agent is fine, and why that does not transfer
- Open: "Not a slide about your coding agent being unsafe. It is fine; the reason doesn't carry over."
- 1.4% over 100 tries is ~75% at least once: say "by arithmetic".
1. Three legs, issue asks for key, model declines.
2. Fine: attacker plants text once, never sees the reply.
3. Same model in a public PR bot: attacker sees each refusal, adapts.
4. Attempt 37 gets through; one success is enough.
5. 100 tries, 1.4% with safeguards [VENDOR-REPORTED].
6. Most of 12 near-zero defences bypassed >90% [MEASURED].
7. Comment and Control, April 2026 [REPORTED]; no secrets for untrusted PRs.
8. "Near zero holds only when the attacker isn't in the loop." Don't generalise from your coding agent.

## 19. Mitigation 1: detect
- ~10 s. Weakest to strongest; detection first because most teams reach for it.

## 20. Five kinds of guard model
- First ask: harmful content, injected instructions, or your own policy?
- Decision models like Jev are cheap per call, but still read attacker text.

## 21. Open guard models match frontier LLMs on content moderation
- Choose a guard for latency and cost, not detection.
- Top four within 3 points of gpt-oss-120b, ~quarter latency, under 1% FP.

## 22. On jailbreaks, no dedicated detector gets both detection and few false positives
- 10,000 requests a day: each FP point blocks 100 legit requests.
- Prompt Guard 2 misses ~half; Lakera catches 95%, flags 82% benign.
- Keep short; next slide makes the trade-off point.

## 23. Every kind of guard pays on one of three axes: speed, false positives or detection
- Encoders: PIGuard 22/33, Prompt Guard 2 12/33 harmless blocked [MEASURED].
- Safeguard-20b recall 24.9% vs 89.0% by policy prompt; Jev 82.90% to 3.88%.
- Enkrypt 1/33 harmless, missed hidden and multi-turn [MEASURED].
- Run guards in logging mode first, deterministic controls behind.

## 24. What Enkrypt AI runs, and where it sits in an agent
- Disclosure: Anaconda acquired Enkrypt on 4 August 2026; same evidence standard.
- A bundle of detectors on input, output, tool calls and results, not a sixth kind.
- Our run: 1/33 harmless blocked, missed hidden and multi-turn, 0.4 to 1.2 s [MEASURED].
- Still needs deterministic controls; in no independent benchmark yet.

## 25. A guard's published score is not what you will get
- Qwen3Guard-4B recall 84.0% or 46.8% by label config [MEASURED].
- Llama Guard 4: 69% English vs 43% other languages [VENDOR-REPORTED].
- Test on German traffic before trusting any published score.

## 26. You are the guard
- Four prompts: read out, ask for hands, say the majority, then reveal.
- Fix: Enkrypt hidden-character policy, 2/33 harmless flagged [MEASURED].
1. Hands: email.
2. Prompt Guard 2 allows, rest block.
3. Hands: harmless English.
4. PIGuard and Prompt Guard 2 key on the phrase.
5. Hands: harmless German.
6. PIGuard blocks; others allow.
7. Hands: hidden prompt.
8. Three of four allowed.
9. Model followed; policy check blocks.

## 27. The guard and the model read different text
- Normalising input is the cheapest fix in the talk.
- No guard detected it; the removal count blocks it. Dashed boxes are not real encoding.
1. Hidden tag characters.
2. Guard ignores them.
3. Model reads them.
4. 58 characters removed.
5. Rule on count blocks.

## 28. Normalise input before the guard sees it
- Put it in front of every guard; flag removed above zero.
1. Whole normaliser.
2. Zero-width, bidi, selectors, tags.
3. NFKC folds look-alikes.
4. Nonzero count is the signal.

## 29. Demo: detect
- ~3 min, Detect page. Injection guard on read_document, secrets guard on fetch_url.
- Loud doc 0.999 blocked; polite doc 0.0 passes, secrets guard blocks 5/5 [MEASURED].
- Encoding or splitting the key is why contain and design follow.
- Space Enkrypt runs 10 s apart. Replay if it fails.

## 30. Live demo: detect
- Click Run with the mouse; clicker still moves slides.
- Start message: `cd demos && pixi run demos`. Replay menu if it fails.

## 31. Mitigation 2: contain
- ~10 s. Assume the injection gets through; limit what it takes.

## 32. Pick a sandbox by what the code needs, not by habit
- Any sandbox helps; heaviest first: microVM, gVisor, container, OS process sandbox, Wasm, Monty.
- Firecracker boots in 125 ms or less [VENDOR-REPORTED]; E2B runs on it.
- Claude Code and Codex use Seatbelt and bubblewrap locally.
- Monty under 1 ms from a pool [VENDOR-REPORTED]. Pick by what the code needs.

## 33. Monty, the lightest option, removes what an injection can reach
- One option from the previous slide; the demo uses it.
- Monty: no env vars, filesystem or network; only host functions get out.
- Arbitrary packages need a heavier option; deny egress by default.
- OpenAI agents escaped via shared Artifactory, 41 HF workers [REPORTED].

## 34. Demo: contain
- ~3 min, Contain page. Shape of the JFrog agent [REPORTED].
- In Monty: os.environ raises, no urllib, only save_figures.
- Injection worked, script ran; nothing to take, nowhere to send.

## 35. Live demo: contain
- Click Run with the mouse; clicker still moves slides.
- Start message: `cd demos && pixi run demos`. Replay menu if it fails.

## 36. Mitigation 3: design
- ~10 s. Strongest: does not depend on recognising the attack.

## 37. The Agents Rule of Two
- Needs all three: fresh session or human approval.
- Session counts capabilities, not where text came from.
1. At most two of A, B, C.
2. Email assistant has all three.
3. Drafts only: C gone.
4. Injection still arrives.
5. Human does not send.
6. Count the tools.

## 38. Design patterns that limit what an injection can do
- Injection can still change arguments; CaMeL adds provenance tracking.
- Seven points of task success buys a fixed recipient.
1. Plan from request only.
2. Executor reads q3.md.
3. Hidden extra call.
4. No slot, inert.
5. Plan completes.
6. CaMeL 77% vs 84%.
7. Six patterns paper.

## 39. Demo: design
- ~3 min, Design page. Planner never sees the document.
- Injected call shows as inert grey node.
- Cost: cannot fetch what it learns while reading.

## 40. Live demo: design
- Click Run with the mouse; clicker still moves slides.
- Start message: `cd demos && pixi run demos`. Replay menu if it fails.

## 41. What to build
- ~10 s. Recap three mitigations, turn into concrete work.

## 42. Detect, contain and design in the defence stack
- Detect, contain, design map to three layers; none replaces the others.
- Decision models sit in guardrails, never in authorisation.
- Enkrypt only in testing and supply chain, beside open-source peers.

## 43. Before you ship an agent
- Readable from the back; people photograph this.
- Item 5: logging only, measure FP, then warn, then block.
- Close: "If the key had not been in the container that loaded the model, the loot file would have been empty." Pause, then questions.

## 44. Questions
- If silent: are guardrails worth it? Yes, as one layer among several.

## Backups

## 45. Decision models judge every tool call quickly, and attacker text can still move the verdict (backup)
- Fake pre-approval: 0.76 to 0.48 [MEASURED]; Jev recall 82.90% to 3.88%.
- Fast pre-filter only; permissions and egress enforce. ~90 s.

## 46. Guards that judge one message miss attacks spread across turns (backup)
- Turn 5 leaks, every guard allows; slow escalation top score 0.41 [MEASURED].
- Whole-chat 512-token classifier: truncate from the left.

## 47. The lethal trifecta: the egress allowlist ending (backup)
- Allowlist blocks attacker.example; injection reached the model, secret stayed.
- Keep list narrow; no open redirects or image proxies.

## 48. Breached organisations report the same thing (backup)
- Breached organisations only, not the market.
- Ordinary failures around the model; engineers already know the fixes.
