# Open decisions

Decisions recorded while building the deck. Moved here from the original README.

1. **Footer.** The template footer says "Confidential & Proprietary © 2026 Anaconda". Decide whether that clause belongs on slides shared with the host after the talk, or whether the footer should read "© 2026 Anaconda" with the slide number.
2. **Timeline patterns (resolved).** Clinejection and the November JFrog agent-run malware are assigned to the untrusted-text pattern and the Deadbugz campaign to the infrastructure pattern, following the brief's descriptions of each incident; `src/data/incidents-2026.json` records the reasoning.
3. **Slides 16 and 18.** Each now has an animated flow as well as text content. Either split each into two slides (flow on dark, then table or list on white) or let the flow occupy the first beats and the text the last.
4. **Section openers.** The outline has five sections but no opener slides. Template section openers would add about five seconds each and give the dark and white rhythm a clear reset.
5. **Projector.** Check the venue's resolution and connection. The deck is designed for 1920 by 1080; at 16:10 it letterboxes, which is fine on a dark slide but shows bars on white ones.
6. **Canary challenge network.** The host must approve participants reaching an external URL during the talk; otherwise the challenge falls back to prompts shouted during Demo A (see plans/canary-challenge.md).
7. **Canary challenge hosting.** Choose where the hosted agent runs and which model provider it uses; the build takes about a day.
8. **Questions for the Enkrypt team** (see `enkrypt.md` section 7), to settle before 2 December: (1) may Enkrypt's unpublished benchmark numbers be cited publicly, and will updated numbers be ready in time; (2) does `injection_attack` catch Unicode tag characters and emoji variation selectors, and does the API normalise input first; (3) how do the injection and policy detectors perform on German; (4) what the "under 15 ms" MCP Gateway figure measures; (5) whether the gateway re-runs registration guardrails when a server's tool definitions change mid-session; (6) free-tier access or credits for hackathon teams; (7) what kinds of models sit behind the injection and policy detectors, at a level that can be said in public.
