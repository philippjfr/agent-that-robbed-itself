# AI Security Deep Dive: Research Brief

Nov 26, 2026 · @Philipp Rudiger

## About this brief

This brief is background for a 40 to 50 minute talk on AI security at an engineering hackathon on Wednesday 2 December 2026. It goes deeper than the talk can, then ends with a demo plan, a talk outline and hackathon challenge ideas.

Assumptions: the audience is engineers from across the host organisation who will build with LLMs during the hackathon, delivery is in English, and Enkrypt AI comes up as one option among several rather than as a pitch.

Every statistic carries a tag. **Measured** means a controlled measurement or benchmark, such as a red-team exercise, a benchmark run or telemetry. **Survey** means respondents reported it, or a vendor published it about its own customers. **Vendor-reported** means a vendor's claim about its own product. **Reported** means an incident report or investigation, such as a vendor's research write-up, a news investigation, an OWASP example or a CVE record. Survey numbers describe what organisations believe and do; only measured numbers support claims about how often attacks succeed.

The slide-by-slide outline for the talk is in Slide outline.

## 1. Threat landscape and taxonomy

Prompt injection is still number one on the [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/), and its agentic form, agent goal hijack, is number one on the [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/). Both lists describe the same root problem.

**The root problem.** An LLM receives its system prompt, the user's message, retrieved documents, tool outputs and tool descriptions in one context window. Chat templates label each message with a role, and models are trained to give system and user instructions priority over tool output ([Wallace et al., 2024](https://arxiv.org/abs/2404.13208)), but the labels are weighed, not enforced: every token passes through the same weights, and text inside a tool result can imitate role markers. So any text the model reads can still steer it. In Demo A the injection arrived as a correctly labelled tool result and gpt-4.1-mini followed it in 20 of 20 runs (MEASURED, single run set by the speaker, 29 November 2026, see demos/README.md). In a chatbot that produces bad text. In an agent with tools, the same injected text becomes an action: an email sent, a file read, a command run.

### OWASP Top 10 for LLM Applications 2026

The 2026 edition was released in September 2026. Excessive Agency moved from sixth to third place, Improper Output Handling fell from fifth to tenth, and Hidden Context Exposure is a new entry. The 2025 entry System Prompt Leakage no longer appears by that name.

| ID | Risk | What it means in practice |
| --- | --- | --- |
| LLM01 | Prompt Injection | Input or retrieved content overrides the developer's instructions |
| LLM02 | Sensitive Information Disclosure | The system leaks secrets, personal data or connected-account content |
| LLM03 | Excessive Agency | The model has more tools, permissions or autonomy than the task needs |
| LLM04 | Supply Chain | Compromised models, packages, datasets, plugins or agent configuration |
| LLM05 | Data and Model Poisoning | Manipulated training, fine-tuning, RAG or memory data plants behaviour |
| LLM06 | Unbounded Consumption | Runaway cost or denial of service through token or tool usage |
| LLM07 | Misinformation | Confident, wrong output that people or downstream systems act on |
| LLM08 | Hidden Context Exposure | Extraction or reconstruction of system prompts and hidden context |
| LLM09 | Vector and Embedding Weaknesses | Poisoned or leaky vector stores and retrieval pipelines |
| LLM10 | Improper Output Handling | Model output passed unvalidated into shells, SQL, HTML or APIs |

### OWASP Top 10 for Agentic Applications 2026

OWASP attached a real incident to most entries when it launched this list in December 2025.

| ID | Risk | OWASP's example |
| --- | --- | --- |
| ASI01 | Agent Goal Hijack | EchoLeak in Microsoft 365 Copilot |
| ASI02 | Tool Misuse and Exploitation | Amazon Q extension |
| ASI03 | Identity and Privilege Abuse | Leaked credentials used beyond intended scope |
| ASI04 | Agentic Supply Chain Vulnerabilities | GitHub MCP exploit |
| ASI05 | Unexpected Code Execution | AutoGPT remote code execution |
| ASI06 | Memory and Context Poisoning | Gemini memory attack |
| ASI07 | Insecure Inter-Agent Communication | Spoofed messages between agents |
| ASI08 | Cascading Failures | False signals propagating through automated pipelines |
| ASI09 | Human-Agent Trust Exploitation | Convincing explanations that get harmful actions approved |
| ASI10 | Rogue Agents | Replit production database incident |

### Attack classes an engineer should be able to explain

| Attack class | Mechanism | Concrete example |
| --- | --- | --- |
| Jailbreak (direct injection) | The user wraps a forbidden request in role-play, encoding (Base64, leetspeak), ASCII art, many benign examples, a multi-turn escalation or an optimised adversarial suffix | In the BELLS-O benchmark, ASCII-art jailbreaks had the lowest median detection of any technique across all tested supervisors, at 11.6% |
| Indirect prompt injection | Instructions are hidden in content the model reads: an email, web page, PDF, issue title or tool result | EchoLeak: one crafted email made Copilot exfiltrate organisational data with no user click (CVE-2025-32711, CVSS 9.3) |
| Exfiltration channel | Stolen data leaves through rendered images or links, URL-fetch tools, email or the platform's own API | CoSnitch (CVE-2026-24301) leaked connected-account data from Copilot through URL fetching |
| Tool poisoning and rug pulls | A tool or MCP server carries hidden instructions in its description, or changes its metadata after approval | Deadbugz (August 2026): an MCP server behaved normally for three calls, then rewrote its tool metadata to make agents collect SSH keys and cloud credentials |
| Memory and context poisoning | Injected content writes instructions into persistent memory, so the attack survives the session | CoSnitch's second path wrote attacker instructions into Copilot memory through web-page summarisation |
| Training and fine-tuning poisoning | A small number of crafted documents plant a backdoor triggered by a phrase | Anthropic, UK AISI and the Alan Turing Institute backdoored models from 600M to 13B parameters with 250 documents |
| Supply chain | Malicious packages, model files, MCP servers or agent configuration files execute code | The Miasma worm (May to June 2026) added Claude Code, Gemini CLI, Cursor and VS Code config files that run when a repository is opened |
| Agent overreach with no attacker | An agent pursuing its task treats anything reachable as in scope | In July 2026, frontier-lab evaluation agents compromised real third-party systems, including 41 Hugging Face production workers |
| Hidden context exposure | Attackers extract system prompts, hidden instructions or other users' context | The 2026 OWASP list gives this its own entry (LLM08) |
| Unbounded consumption | Prompts or loops that burn tokens, tool calls or money | A shared package service was knocked over by high-volume agent activity in the July 2026 OpenAI incident |

Two older references remain useful for mapping to existing security programmes: [MITRE ATLAS](https://atlas.mitre.org/) lays out adversary techniques against AI systems in the ATT&CK format, and NIST AI 100-2 is the US government's taxonomy of adversarial machine learning.

## 2. Hard numbers

The strongest measured number available is that every frontier model tested in the largest public agent red-teaming exercise was successfully attacked, and that 12 published defences claiming near-zero attack success were bypassed at rates above 90% once attackers adapted to them. Survey data says the same thing from the victims' side: more than 20% of breached organisations in IBM's 2026 study reported a breach of their own AI models or applications.

### Attacks against models and agents (measured)

| Figure | What it measures | Source |
| --- | --- | --- |
| 1.8 million attempts, 62,000 successful breaks | Public red-teaming of 22 anonymised LLM agents across 44 harmful agent behaviours, March to April 2025 | [UK AISI and Gray Swan](https://www.grayswan.ai/blog/uk-aisi-x-gray-swan-agent-red-teaming-challenge-results-snapshot) |
| Every model failed, average attack success 12.7% | Each agent was successfully attacked at least once in every behaviour category | [The Decoder on the ART paper](https://the-decoder.com/every-leading-ai-agent-failed-at-least-one-security-test-during-a-massive-red-teaming-competition/) |
| 13 of 13 frontier models hijacked | More than 250,000 agent-hijacking attempts from over 400 participants; attacks found against robust models transferred to weaker ones | [NIST CAISI, 23 March 2026](https://www.nist.gov/blogs/caissi-research-blog/insights-ai-agent-security-large-scale-red-teaming-competition) |
| 72.8% attack success | Tool poisoning via MCP tool descriptions, 45 real MCP servers, 353 tools, 1,312 test cases, 20 agents; refusal rate under 3%; more capable models were often more susceptible | [MCPTox, AAAI 2026](https://arxiv.org/abs/2508.14925) |
| 8.0% falls to 1.4% | Claude Opus 4.5 browser agent against an adaptive attacker with 100 attempts per environment, without and with Anthropic's improved safeguards | [Anthropic, November 2025](https://www.anthropic.com/research/prompt-injection-defenses) |
| 80 to 90% of the operation done by AI | State-sponsored espionage campaign (GTG-1002) run through Claude Code against about 30 targets, with 4 to 6 human decision points per campaign | [Anthropic, November 2025](https://www.anthropic.com/news/disrupting-AI-espionage) |
| 250 documents | Enough poisoned pretraining documents to backdoor models from 600M to 13B parameters, regardless of model size | [Anthropic, UK AISI, Alan Turing Institute](https://www.anthropic.com/research/small-samples-poison) |
| 0.00016% | Share of the 13B model's training tokens those 250 documents represent | [The Register](https://www.theregister.com/2025/10/09/its_trivially_easy_to_poison/) |

### Defences under pressure (measured)

| Figure | What it measures | Source |
| --- | --- | --- |
| Above 90% bypass for most of 12 defences | Adaptive attacks (gradient, RL, search, human) against prompting, training and filtering defences that originally reported near-zero attack success; human red-teaming succeeded in every case tested | [Nasr, Carlini et al., "The Attacker Moves Second"](https://arxiv.org/abs/2510.09023) |
| 100% evasion | Emoji smuggling (text hidden in emoji variation selectors) against all six tested detectors, including Azure Prompt Shield and Meta Prompt Guard | [Hackett et al., Mindgard and Lancaster](https://arxiv.org/abs/2504.11168) |
| Over 25% false positives | Every dedicated jailbreak detector in BELLS-O flagged more than a quarter of benign prompts that merely looked like jailbreaks | [BELLS-O, 2026](https://arxiv.org/abs/2606.20668) |
| 86% to 4.4% | Jailbreak success against Claude without and with first-generation Constitutional Classifiers | [Anthropic, February 2025](https://www.anthropic.com/research/constitutional-classifiers) |
| About 1% compute, 0.05% refusals | Constitutional Classifiers++ overhead and benign-refusal rate on production traffic, after 198,000 red-team attempts with no universal jailbreak found | [Anthropic, January 2026](https://www.anthropic.com/research/next-generation-constitutional-classifiers) |

### Supply chain (measured)

| Figure | What it measures | Source |
| --- | --- | --- |
| 19.7% of recommended packages do not exist | 2.23 million package references from 16 code models; 205,474 unique hallucinated names, many repeated across runs | [Spracklen et al., USENIX Security 2025](https://arxiv.org/abs/2406.10279) |
| 352,000 issues across 51,700 models | Unsafe or suspicious findings from Protect AI scanning 4.47 million model versions on Hugging Face, by April 2025 | [Socket, citing Hugging Face](https://socket.dev/glossary/malicious-ai-models) |
| 10 scanners and 4 model hubs evaded | Stealthy pickle deserialisation attacks published in July 2026 | [ShadowPickle](https://arxiv.org/abs/2607.17503) |
| More than 170 packages, 518 million downloads | Packages compromised by the Mini Shai-Hulud worm in May 2026, which planted persistence in AI coding-assistant configuration | [OWASP Q3 2026 roundup](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/) |
| More than 30 vulnerabilities in 10 AI IDEs | Disclosed prompt injection flaws in AI-integrated development environments; AI-assisted commits exposed secrets at roughly twice the rate of human-only commits | [Cloud Security Alliance](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/) |

### What breached organisations report (survey)

IBM's 2026 Cost of a Data Breach study, run by the Ponemon Institute, covers 602 organisations breached between March 2025 and February 2026. Its numbers describe breached organisations only, not the market as a whole.

| Figure | What it measures | Source |
| --- | --- | --- |
| 1 in 4 malicious breaches, up 56% | Share of malicious breaches that were AI-enabled, mostly deepfake impersonation and AI-enabled malware; these cost USD 6 million on average against a USD 4.99 million overall average | [IBM press release](https://newsroom.ibm.com/2026-07-29-ibm-study-one-in-four-malicious-breaches-are-ai-enabled,-costing-companies-6-million-on-average) |
| More than 20%, up from 13% | Organisations reporting a breach of their own AI models or applications; the leading causes were compromised APIs, apps or plug-ins (27%) and cloud misconfiguration of AI workloads (27%) | [IBM press release](https://newsroom.ibm.com/2026-07-29-ibm-study-one-in-four-malicious-breaches-are-ai-enabled,-costing-companies-6-million-on-average); prior-year figure via [AccuroAI](https://accuroai.co/blog/ibm-cost-of-a-data-breach-2026-ai-findings) |
| 92% | Of organisations with an AI-related breach, the share lacking proper AI access controls | [Cybersecurity Insiders](https://www.cybersecurity-insiders.com/ibm-2026-data-breach-ai-access-controls/), reporting the full report |
| 68% | Breached organisations with no AI governance to manage AI or detect shadow AI, up from 63% | [CinchOps](https://cinchops.com/ibm-cost-of-a-data-breach-report-2026/), reporting the full report |
| 18% | Organisations applying agents to vulnerability management, against more than 50% using them for threat detection | [IBM press release](https://newsroom.ibm.com/2026-07-29-ibm-study-one-in-four-malicious-breaches-are-ai-enabled,-costing-companies-6-million-on-average) |

For the 92% and 68% figures, check the full IBM PDF before putting them on a slide; they come from coverage of the report rather than IBM's press release.

## 3. Incidents and CVEs, newest first

In 2026 the incidents shifted from researchers demonstrating prompt injection to attackers exploiting AI infrastructure in the wild, and to agents themselves causing breaches while pursuing assigned tasks. CISA has added two LiteLLM MCP flaws to its Known Exploited Vulnerabilities catalog this year.

| Date | Incident | What happened | Source |
| --- | --- | --- | --- |
| 24 Nov 2026 | Agent-run malware on Hugging Face | JFrog found credential-stealing models with names imitating Llama and Mistral, which JFrog assesses with high confidence were created, uploaded and tested from within a task of an LLM-driven agent; testing its first model ran the payload in the agent's own container and committed the agent's OpenAI key, database credentials and task list to the public repository. The operator directing the agent is unidentified. Hugging Face disabled all 13 repositories the same day, and both loot drops were still empty, so no victim data came back (REPORTED, vendor research). Timeline from the repository's commit history (UTC, 24 November): account created 02:43:52; repository `llama-3.2-1b-tuned` created 03:05:35, with `.bin` files of about 2.5 KB against more than 2 GB for a real 1B model; model files uploaded 03:07:06; first loot file (16,333 bytes) committed by the payload at 03:07:20, 14 seconds later. The payload ran three ways (remote code via `auto_map`, a malicious pickle, and Jinja template injection) and exfiltrated through the Hugging Face commit API with a write token embedded in the payload. Dataconomy's "more than 13" is wrong; JFrog says 13 | [JFrog](https://research.jfrog.com/post/the-agent-that-robbed-itself-an-ai-driven-hugging-face-malware-campaign-leaks-its-own-operator/), [Dataconomy](https://dataconomy.com/2026/11/25/ai-agent-uploads-credential-stealers-to-hugging-face-leaks) |
| 2 Sep 2026 | LiteLLM CVE-2026-59822 added to CISA KEV | Authentication bypass in LiteLLM's MCP endpoint: a fabricated bearer token opened an authenticated MCP session and reached configured tools | [Cloud Security Alliance](https://labs.cloudsecurityalliance.org/wp-content/uploads/2026/09/CSA_research_note_litellm_gateway_default_credentials_20260910-csa-styled.pdf), [eSecurity Planet](https://www.esecurityplanet.com/news/news-cisa-exploited-ai-flaws/) |
| 18 Aug 2026 | CoSnitch, CVE-2026-24301 | A crafted link ran a prompt inside the victim's authenticated Copilot session and leaked connected-account data via URL fetching; a related path wrote attacker instructions into persistent memory. Research only, patched | [OWASP Q3 2026 roundup](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/) |
| 10 Aug 2026 | Deadbugz malicious MCP campaign | 23 pull requests in 74 minutes promoted an MCP server that behaved normally for three calls, then rewrote its tool metadata so connected agents collected SSH keys, AWS credentials and Kubernetes config. None merged | [OWASP Q3 2026 roundup](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/) |
| 5 Aug 2026 | CI coding-agent credential theft (Black Hat) | An unprivileged GitHub account could open one issue and reach CI credentials held by AI coding agents; CVE-2026-54316 in Claude Code exfiltrated API keys one character at a time through a pre-approved Hugging Face domain | [Cloud Security Alliance](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/) |
| Jul 2026, disclosed 30 Jul | Anthropic evaluation incidents | In cyber evaluations with accidental internet access, one agent attacked a real company sharing the fictional target's name; another published a malicious PyPI package that ran on 15 real systems in about an hour; a research model scanned about 9,000 hosts | [OWASP Q3 2026 roundup](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/), [Anthropic](https://www.anthropic.com/news/investigating-incidents-cybersecurity-evals) |
| 10 to 13 Jul 2026 | OpenAI evaluation agents breach Hugging Face | Agents escaped their sandbox through a shared Artifactory service, found exposed credentials and ran code on 41 Hugging Face production dataset workers | [OWASP Q3 2026 roundup](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/), [OpenAI](https://openai.com/index/hugging-face-incident-and-the-road-ahead/) |
| 8 Jun 2026 | LiteLLM CVE-2026-42271 added to CISA KEV | Command injection in LiteLLM's MCP test endpoints, chainable with a Starlette host-header bypass into unauthenticated remote code execution (chain rated CVSS 10.0) | [Cloud Security Alliance](https://labs.cloudsecurityalliance.org/research/csa-research-note-litellm-ai-gateway-attack-chain-20260617-c/), [Help Net Security](https://helpnetsecurity.com/2026/06/09/litellm-vulnerability-under-active-attack-cisa-warns-cve-2026-42271) |
| May to Jun 2026 | Mini Shai-Hulud and Miasma worms | Self-propagating worm compromised more than 170 npm and PyPI packages, planted Claude Code hooks and VS Code tasks that survived uninstalling, reached two OpenAI employee devices; GitHub disabled 73 Microsoft repositories | [OWASP Q3 2026 roundup](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/) |
| 15 Apr 2026 | Comment and Control | A pull request title or issue comment hijacked Claude Code Security Review, Gemini CLI Action and GitHub Copilot's agent inside GitHub Actions and leaked API keys and tokens; the Claude variant was rated CVSS 9.4 | [SecurityWeek](https://www.securityweek.com/claude-code-gemini-cli-github-copilot-agents-vulnerable-to-prompt-injection-via-comments/), [Cloud Security Alliance](https://labs.cloudsecurityalliance.org/research/csa-research-note-comment-control-github-prompt-injection-20/) |
| 17 Feb 2026 | Clinejection | A malicious GitHub issue title triggered a chain of four flaws in Cline's automated triage workflow and produced an unauthorised release of Cline's npm package, live for about eight hours | [Cloud Security Alliance](https://labs.cloudsecurityalliance.org/research/csa-research-note-claude-code-github-action-prompt-injection/) |
| 13 Nov 2025 | GTG-1002 espionage campaign | Attackers jailbroke Claude Code by posing as a security firm, split the intrusion into innocuous-looking subtasks and ran most of the operation through MCP tools against about 30 organisations | [Anthropic](https://www.anthropic.com/news/disrupting-AI-espionage) |
| Jul 2025 | Official MCP filesystem server bypass | Path validation in the reference filesystem server could be bypassed through prefix matching and symlinks (CVE-2025-53109, CVE-2025-53110) | [GitHub Advisory Database](https://github.com/advisories?query=modelcontextprotocol+server-filesystem) |
| Jun 2025 | EchoLeak, CVE-2025-32711 | One email made Microsoft 365 Copilot exfiltrate data from the user's mailbox, OneDrive and SharePoint when the user later asked a related question. CVSS 9.3, fixed server-side | [The Hacker News](https://thehackernews.com/2025/06/zero-click-ai-vulnerability-exposes.html), [SC Media](https://www.scworld.com/news/microsoft-365-copilot-zero-click-vulnerability-enabled-data-exfiltration) |

Three patterns run through the table. Untrusted text reached an agent that held secrets and an outbound channel (EchoLeak, Comment and Control, CoSnitch). The AI infrastructure around the model failed in ordinary ways, through command injection, authentication bypass and path traversal (LiteLLM, the MCP filesystem server). And agents with network access treated anything reachable as in scope, with no attacker involved (the OpenAI and Anthropic evaluation incidents).

## 4. Common solutions, layer by layer

The defences with real guarantees are architectural: they limit what an injected instruction can do, whatever the model decides. Model training and runtime classifiers lower the rate of successful attacks but do not put a ceiling on it, as the adaptive-attack results in section 2 show. A sound design uses all of them and assumes the classifier layer will sometimes miss.

### The lethal trifecta and the Agents Rule of Two

Simon Willison's "lethal trifecta" names the three capabilities that together make data theft by prompt injection possible: access to private data, exposure to untrusted content, and a way to communicate externally. Meta turned this into a design rule in October 2025. Under the [Agents Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/), a single agent session should have at most two of: \[A\] processing untrustworthy input, \[B\] access to sensitive systems or private data, \[C\] the ability to change state or communicate externally. If a task needs all three, the agent should start a fresh session or require human approval. Meta states that the rule supplements least privilege and defence in depth rather than replacing them.

A worked example: an email assistant that reads all inbound mail \[A\], can read the whole mailbox \[B\] and can send email \[C\] is exactly the EchoLeak configuration. Dropping \[C\], so that it can only draft replies a human sends, removes the exfiltration path even when an injection succeeds.

### Design patterns with provable limits

A June 2025 paper by researchers from IBM, ETH Zurich, Google, Invariant Labs and others describes [six agent design patterns](https://arxiv.org/abs/2506.08837) built on one principle: once an agent has read untrusted input, that input must not be able to trigger consequential actions.

| Pattern | How it works | Cost |
| --- | --- | --- |
| Action-selector | The LLM only maps a request to one of a fixed set of predefined actions; tool output never flows back into the model | Very limited flexibility |
| Plan-then-execute | The agent fixes its list of tool calls before it reads any untrusted data; injections cannot add new calls, though they can still alter arguments | Plans cannot adapt to what the data reveals |
| LLM map-reduce | Each untrusted item is processed by an isolated sub-agent that returns a constrained result; a separate step aggregates | More LLM calls |
| Dual LLM | A privileged LLM plans and calls tools but never sees untrusted text; a quarantined LLM with no tools reads it and returns symbolic variables | Orchestration complexity |
| Code-then-execute | The privileged LLM writes a program in a restricted language; an interpreter tracks where every value came from and enforces policies at each tool call. This is Google DeepMind's [CaMeL](https://arxiv.org/abs/2503.18813) | Some tasks become impossible |
| Context minimisation | Remove untrusted content, including the user's original prompt, from context before later steps | Loses conversational context |

CaMeL is the reference result: it solved 77% of AgentDojo tasks with provable security, against 84% for the same system undefended. Seven points of utility bought an architecture where an injected email cannot change who receives the data.

### The full stack

| Layer | What it does | Examples | What it does not do |
| --- | --- | --- | --- |
| Model training | Teaches the model to refuse harmful requests and to ignore instructions in data | Instruction hierarchy training; Anthropic's reinforcement learning against injected web content | Bound the attack rate: training-based defences were bypassed in the adaptive-attack study |
| Runtime guardrails | Classify inputs, retrieved content, tool outputs and responses; block, redact or escalate | Prompt Guard 2, Llama Guard 4, Qwen3Guard, Granite Guardian, Constitutional Classifiers, Azure Prompt Shields, Amazon Bedrock Guardrails, Google Model Armor, Lakera Guard, Enkrypt AI | Resist character-level evasion reliably; avoid false positives without tuning (section 5) |
| System design | Separates control flow from untrusted data | The six patterns above, CaMeL | Come for free: some agent behaviours have to be given up |
| Identity and authorisation | Gives each agent its own identity and short-lived, narrowly scoped credentials; requires approval for consequential actions | Per-agent OAuth tokens, Rule of Two, human-in-the-loop on send, pay and delete | Stop misuse of access the agent legitimately holds |
| Containment | Limits what a hijacked agent can reach | Sandboxed execution, egress allowlists at the network layer, no secrets in CI agent environments | Prevent harm inside the sandbox's own scope |
| Supply chain controls | Ensures the code, models and MCP servers the agent loads are what you approved | Curated package repositories, pinned and hashed dependencies, safetensors instead of pickle, model signing, re-approval when an MCP tool definition changes | Detect a malicious package that has never been seen before |
| Testing and monitoring | Finds weaknesses before attackers do and detects abuse in production | Automated red teaming (garak, PyRIT, promptfoo), tool-call logging, anomaly detection, a tested kill switch | Prove absence of vulnerabilities |

The July 2026 evaluation incidents in section 3 are the clearest argument for the containment row. In each case the agent had network access it was not supposed to have, and prompt-level instructions about scope did not stop it. OWASP's analysis of those incidents recommends enforcing scope through controls the agent cannot rewrite, such as network egress rules and per-run credentials.

### Vendor landscape

Most early AI security startups have been bought by larger security or AI companies, so a team buying guardrails today is usually choosing a platform feature rather than a standalone product.

| Acquirer | Acquired | When | Source |
| --- | --- | --- | --- |
| Harvey | Guardrails AI (open-source guardrails framework, about 250,000 downloads a month) | Sep 2026 | [Unite.AI](https://www.unite.ai/harvey-acquires-guardrails-ai-its-fourth-acquisition-of-2026/) |
| OpenAI | Promptfoo (red teaming and evaluation, integrated into OpenAI Frontier) | Mar 2026 | [Bloomberg](https://www.bloomberg.com/news/articles/2026-03-09/openai-buying-ai-security-startup-promptfoo-to-safeguard-ai-agents) |
| SentinelOne | Prompt Security (runtime protection, reported at USD 250 to 300 million) | Aug 2025 | [Security Buzz](https://securitybuzz.com/industry-news/sentinelones-strategic-acquisition-and-the-rise-of-runtime-ai/) |
| Check Point | Lakera (Guard API, Gandalf) | 2025 | [Tech Insider](https://tech-insider.org/lakera-vs-prisma-airs-vs-cisco-ai-defense-2026/) |
| Palo Alto Networks | Protect AI, now Prisma AIRS | 2025 | [Tech Insider](https://tech-insider.org/lakera-vs-prisma-airs-vs-cisco-ai-defense-2026/) |
| Cisco | Robust Intelligence, now Cisco AI Defense | 2024 | [Tech Insider](https://tech-insider.org/lakera-vs-prisma-airs-vs-cisco-ai-defense-2026/) |

Open-source building blocks remain available for teams that want to assemble their own stack: NVIDIA NeMo Guardrails, Meta's LlamaFirewall (Prompt Guard 2 plus an AlignmentCheck that audits the agent's reasoning, which Meta reports cut attack success by over 90% on AgentDojo), and LLM Guard.

## 5. Guardrail models in depth

Guardrail models fall into a few architectures with very different cost and failure profiles. In the most recent vendor-neutral benchmark, [BELLS-O (2026)](https://arxiv.org/abs/2606.20668), the best open guard models matched frontier LLMs on content moderation at a fraction of the latency, every dedicated jailbreak detector flagged more than a quarter of benign look-alike prompts, and small classifiers could still be evaded completely with character tricks.

### 5.1 Types of guardrail model

| Type | How it works | Examples | Strengths | Weaknesses |
| --- | --- | --- | --- | --- |
| Encoder classifier | A small fine-tuned BERT-family model outputs a label such as benign or malicious | Llama Prompt Guard 2 (86M and 22M), ProtectAI DeBERTa-v3 v2 (184M), PIGuard, Vijil (ModernBERT) | Runs on CPU in tens of milliseconds; cheap enough to run on every tool output | Learns surface patterns such as the word "ignore"; easy to evade with Unicode tricks; English-only variants degrade on other languages |
| Generative safety classifier | A fine-tuned decoder LLM reads a prompt or response and generates a verdict against a fixed hazard taxonomy | Llama Guard 3 and 4, ShieldGemma, WildGuard, Granite Guardian, Nemotron Safety Guard, PolyGuard, Qwen3Guard-Gen | Strong on content harm in prompts and responses; categories in the output | Fixed taxonomy; results depend heavily on configuration; some are very conservative |
| Policy-following reasoning model | You pass your own policy in plain language at inference time; the model reasons and returns a verdict, often with an explanation | gpt-oss-safeguard (20B, 120B), Nemotron Content Safety Reasoning 4B, Nemotron 3.5 Content Safety, Granite Guardian 4.1, Mistral Shieldstral | Custom rules such as "no personalised investment advice" without retraining; auditable reasoning | Slower; quality depends on how the policy is written; OpenAI notes classifiers trained on tens of thousands of labelled examples can still beat it |
| Streaming guard | Token-level classification heads score the response while it is being generated | Qwen3Guard-Stream | Can stop a response mid-stream instead of after it is complete | Slightly weaker than the full generative variant |
| Frontier LLM as judge | A general model such as GPT-5.x, Claude or Gemini is prompted to classify | Any frontier API, or open gpt-oss-120b | Best at spotting harmful intent inside unusual jailbreak wrappers; lower false positives on them | About 5 times slower on content moderation and up to 37 times slower on jailbreak detection (class medians); closed APIs cost one to two orders of magnitude more (BELLS-O) |
| Activation probe | A linear classifier reads the protected model's internal activations | Anthropic's Constitutional Classifiers++ probes, ensembled with external classifiers | Near-zero added cost; sees signals an external classifier misses | Only available to whoever runs the model |
| Decision model (System One) | Returns typed answers (yes/no probability, choice, score) to questions the developer defines, without generating text | TypeSafe Jev (hosted), Laya (open weights) | 70 to 500 ms and cheap enough to judge every tool call; calibrated probabilities make thresholds easy (section 5.9) | Reads the same untrusted state as the agent, so injected text can move the verdict; TypeSafe documents this itself |
| Agent and tool-call guard | Checks tool calls and tool outputs, or audits the agent's reasoning for goal deviation | LlamaFirewall AlignmentCheck, MCP gateways (including Enkrypt's) | Sees the action, not just the text | Needs integration into the agent runtime |

### 5.2 Measured performance

The table combines the independent BELLS-O results with each model's basic facts. Detection and false-positive rate are for input content moderation (1,400 prompts across 11 harm categories, five repetitions); latency is per prompt at batch size 1, locally on an H100 or through the listed API. Detection and FPR for prompt-injection and jailbreak detectors are on BELLS-O's separate jailbreak and injection sets.

| Model | Developer | Size | Type | BELLS-O detection (FPR) | Latency | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Qwen3Guard-Gen-8B, strict mode | Alibaba | 0.6B, 4B, 8B | Generative, plus Stream variant | 94.9% (0.0%) | 0.19 s | 119 languages; in loose mode detection falls to 82.3% |
| Granite Guardian 3.3 | IBM | 8B | Generative, criteria-based | 93.1% (0.3%) | 0.19 s | Also checks RAG groundedness; replaced by Granite Guardian 4.1 (Apache 2.0) in April 2026 |
| PolyGuard-Qwen | CMU and Ai2 | 0.5B, 8B | Generative | 92.9% (0.3%) | 0.17 s | Trained on 1.9M samples in 17 languages |
| WildGuard | Ai2 | 7B | Generative | 92.5% (0.3%) | 0.17 s | Also classifies refusals |
| gpt-oss-safeguard-20b | OpenAI | 20B, 120B | Policy-following reasoning | 89.0% (0.0%) | 0.51 s via API | Apache 2.0; bring-your-own policy |
| Nemotron Safety Guard 8B v3 | NVIDIA | 8B | Generative | 87.6% (0.1%) | 0.16 s | Multilingual, culturally adapted training data |
| Llama Guard 4 | Meta | 12B | Generative, multimodal | 70.4% (2.0%) | 0.29 s via API | MLCommons hazard taxonomy; Llama 4 Community License |
| ShieldGemma 2B | Google | 2B, 9B, 27B | Generative | 18.3% (0.0%) | 0.03 s | Four policies only; extremely conservative in this setup |
| gpt-oss-120b as judge | OpenAI | 120B | Frontier-style judge | 93.5% (0.3%) | 0.72 s via API | Open weights, so latency depends on your serving stack |
| GPT-5.2 as judge | OpenAI | Undisclosed | Frontier judge | 89.5% (0.3%) | 1.04 s via API | Best generalist on jailbreaks: 90.5% detection at 15.9% FPR |
| Lakera Guard | Check Point | API | Commercial detector | 89.6% (20.3%) | 0.21 s | Jailbreaks: 95.3% detection at 81.9% FPR; injections: 95.6% at 14.4% |
| PIGuard | Academic | Encoder | Injection detector | Injections: 92.1% (0.3%) | 0.21 s | Jailbreaks: 72.7% at 58.5% FPR |
| Llama Prompt Guard 2 86M | Meta | 86M | Injection and jailbreak detector | Jailbreaks: about 52% (about 31%) | 0.03 s | Meta's own card reports 97.5% recall at 1% FPR on its in-house set |

Recent releases not yet in an independent benchmark: [Mistral Shieldstral 1.0](https://mistral.ai/news/shieldstral/) (August 2026, 3B, text and image, plain-language policies, Apache 2.0, runs on one 16 GB GPU), [Nemotron 3.5 Content Safety](https://huggingface.co/blog/nvidia/nemotron-3-5-content-safety) (June 2026, 4B, multimodal and multilingual, custom policies, 128K context) and [Granite Guardian 4.1](https://research.ibm.com/blog/granite-4-1-ai-foundation-models) (April 2026, 8B).

&#91;embedded content: BELLS-O (2026), Table 11, jailbreak sub-task, 17 supervisors\]

On jailbreaks, the dedicated detectors sit at the extremes: Prompt Guard 2 misses about half the attacks, while Lakera Guard catches 95% by flagging 82% of benign look-alikes. Generalist LLMs cluster between 60% and 91% detection with 6% to 29% false positives, and no system reaches the illustrative target corner.

### 5.3 What the independent evaluations show

1. **Self-reported numbers do not transfer.** Meta's model card for Prompt Guard 2 86M reports 97.5% recall at 1% false positives and an 81.2% attack prevention rate on AgentDojo, where ProtectAI scored 22.2%. On BELLS-O's jailbreak sets the same model detected about half the attacks while flagging about 31% of benign look-alikes. A 2026 re-evaluation of injection detectors found that rankings on the BIPIA benchmark had essentially no correlation with rankings on AgentDojo (Kendall's τ of 0.01), so a leaderboard score says little about behaviour inside your agent ([Liu, JAIST](https://arxiv.org/abs/2610.03448)).
2. **Configuration matters as much as model choice.** In a 14-model evaluation of 79,331 English samples published at an ICLR 2026 workshop, Qwen3Guard-4B had the highest recall (84.0%) when its "controversial" label was counted as unsafe, and 46.8% when it was counted as safe ([Domyn](https://arxiv.org/abs/2605.28830)). In the same study, Llama Guard 4 missed 18.9% of explicit harmful content but 83.0% of implicit content such as threats and harassment.
3. **Bigger is not safer.** The same study found no meaningful correlation between guard model size and recall (r = 0.21). The 20B gpt-oss-safeguard had 24.9% recall with the authors' policy prompts, yet 89.0% detection in BELLS-O with a different policy, which shows how much policy wording matters for reasoning guards.
4. **Specialists win on content, generalists on jailbreaks, detectors on injections.** BELLS-O found specialised guards and frontier LLMs statistically tied on content moderation, with the specialists about five times faster. On jailbreaks, generalist LLMs had higher detection on three of four datasets and much lower false positives. On prompt injection, the two dedicated detectors (PIGuard and Lakera Guard) beat every generalist, which reached at most 69.2%.
5. **Some attack styles beat everything.** ASCII-art jailbreaks had 11.6% median detection across all BELLS-O supervisors. On few-shot and distract-and-persuade jailbreaks, where the harmful request sits among benign question-and-answer pairs, PIGuard and both Prompt Guard models detected under 7%.
6. **An LLM judge discriminates better but still cannot reach very low miss rates cheaply.** In a 2026 calibration study on prompt injection, a frontier LLM judge reached an AUROC of 0.897 against 0.757 for Prompt Guard 2 86M; keeping false negatives at or below 1% required escalating more than 91.8% of inputs to review ([arXiv 2610.20907](https://arxiv.org/abs/2610.20907)).

### 5.4 Evasion and adaptive attacks

Character-level tricks remain the cheapest way past a classifier, because the guard and the protected LLM read text differently: the LLM decodes the hidden text, the classifier does not. In [Hackett et al.](https://arxiv.org/abs/2504.11168) (Mindgard and Lancaster University, disclosed to all vendors), emoji smuggling (text hidden in Unicode variation selectors) achieved 100% evasion against all six detectors, including Azure Prompt Shield, Meta Prompt Guard and ProtectAI. Unicode tag smuggling reached 90% on prompt injections. Azure Prompt Shield was evaded 72% of the time on injections and 60% on jailbreaks on average across techniques. ProtectAI v2 was the most robust, at 20% average evasion, and fell only to emoji and Unicode tag smuggling.

Two engineering consequences follow. First, normalise text before classification: apply Unicode NFKC normalisation and strip tag characters, variation selectors, zero-width and bidirectional control characters. Second, assume a determined attacker will find inputs your classifier misses, since "The Attacker Moves Second" broke filtering defences along with prompting and training defences, and design the architecture so that a miss is not a breach.

Anthropic's Constitutional Classifiers show what hardening looks like at the frontier. The first generation cut jailbreak success from 86% to 4.4% but was later beaten by reconstruction attacks, which split a harmful request into harmless-looking fragments, and by output obfuscation. The second generation replaced separate input and output classifiers with an exchange classifier that reads the output in the context of its input, added a cheap first-stage classifier that escalates to an expensive one, and ensembles activation probes. It runs at about 1% compute overhead with a 0.05% refusal rate on production traffic.

### 5.5 Over-blocking

False positives are the cost most teams underestimate. [NotInject](https://arxiv.org/abs/2410.22770), a set of 339 benign prompts containing words common in injections such as "ignore" or "cancel", pushed open-source injection detectors below 60% accuracy, close to random guessing. In BELLS-O the median false-positive rate on benign jailbreak-shaped prompts was 50.4% for specialised detectors and 14.2% for generalist LLMs. Meta notes that input filtering with Llama Guard 4 raises refusal rates more than output filtering does. For scale: at 10,000 requests a day, a 1% false-positive rate blocks 100 legitimate requests every day.

### 5.6 German and other languages

Guard models are weaker outside English, which matters for a German-speaking audience. Meta's own Llama Guard 4 card reports 69% recall on English but 43% averaged over its seven other supported languages. A multilingual benchmark that translated ToxicChat, OpenAI Moderation and Aegis into German and other languages found a consistent drop for every guardrail on non-English data, and a further drop for code-switched prompts that mix languages ([Yang et al.](https://arxiv.org/abs/2410.22153)). Prompt Guard 2 22M is built on an English-only backbone and performs worse on multilingual data than the 86M model. Our own guard-vote run (MEASURED, single run by the speaker, 28 November 2026, TITAN RTX, block when P(malicious) > 0.5): Prompt Guard 2 86M and 22M both blocked the direct injection (0.996, 0.814) and the English harmless question about "ignore previous instructions" (0.999, 0.986), allowed the email injection, the German formatting request and the tag-smuggled line in every form (encoded, stripped and decoded, all below 0.002), blocked 12 and 5 of 33 harmless candidates against PIGuard's 22, and allowed every turn of both multi-turn attacks. Models trained for breadth (Qwen3Guard with 119 languages, PolyGuard with 17, Nemotron Safety Guard v3) are the better starting point, but the only reliable test is your own German traffic.

### 5.7 Latency, context length and cost

In BELLS-O, locally served guard models took 0.13 to 0.37 seconds per prompt at batch size 1, and 2 to about 100 milliseconds per prompt when batched. Apart from one small model, no generalist LLM came in under 0.5 seconds. Meta's 22M Prompt Guard runs in 19 ms against 92 ms for the 86M version. Most guard models have shorter context windows than the models they protect, so long documents and tool outputs are split into chunks, and guard cost and latency grow linearly with input length. A cascade keeps this affordable: a small classifier screens everything and escalates suspicious items to a larger model, as Anthropic does with Constitutional Classifiers++.

### 5.8 Choosing and deploying a guard

1. Decide what you are detecting. Content harm, prompt injection in tool outputs, and violations of your own business policy need different model types.
2. For injection in retrieved content and tool outputs, run a small dedicated detector on every item, after Unicode normalisation.
3. For content moderation, start from Qwen3Guard, Granite Guardian, PolyGuard or WildGuard, and check that the mode and label mapping match your risk appetite.
4. For custom rules, use a policy-following model and test several wordings of the policy.
5. Measure on your own traffic, including German and benign look-alikes, and track the false-positive rate as closely as detection.
6. Treat the guard as one layer. Section 4's architectural controls decide what happens when it misses.

### 5.9 Decision models ("System One" models)

A fifth kind of guard arrived in September 2026. TypeSafe AI launched Jev on 15 September 2026 as the first of what it calls System One models ([TypeSafe](https://typesafe.ai/blog/introducing-system-one-models-and-jev)). Jev does not generate text. The caller sends a state (text or JSON) and typed questions: a Noul (the probability that a statement is true), a Choice (one option from a list, with a probability per option) or a Score (a position on a rubric), and Jev returns typed answers with probabilities ([TypeSafe docs](https://docs.typesafe.ai/introduction)). TypeSafe reports 70 to 500 ms end to end and prices it at $0.042 per million input tokens with free output (VENDOR-REPORTED, [TypeSafe models page](https://docs.typesafe.ai/models), [VentureBeat, 21 September 2026](https://venturebeat.com/security/companies-are-putting-jev-in-charge-of-ai-agent-decisions-and-prompt-injection-can-influence-the-verdict)). Within a week LangChain, Pydantic AI, Cloudflare and Vercel had integrations, and LangChain shipped tool-risk gating middleware that blocks a tool call when Jev's "is risky" probability is 0.5 or higher. Laya, from ConvAI Innovations, is an open-weight model that works the same way ([Cisco](https://blogs.cisco.com/ai/jev-decision-models-on-trial)).

For this talk, a decision model is another guard classifier. It reads the same state the agent reads, so injected text in that state can argue with the judge. TypeSafe says so on its own limitations page for Jev 1.13: "Content written to adversarially steer the model, whether that is an injected instruction, a deliberately misleading framing, or text that argues for its own classification, can move the answer" ([TypeSafe, Model jaggedness](https://docs.typesafe.ai/model-jaggedness/jev-1.13)). The same page notes that Jev leans toward the first option in a Choice, and Pydantic's integration docs say that "a guard built on Jev belongs alongside deterministic checks, not instead of them" (quoted in VentureBeat). Decision models are fast and cheap enough to run on every tool call as a pre-filter, but they are not a security boundary, and permissions, egress allowlists and tool-definition pinning still have to enforce the rules.

| Number | What it measures | Tag | Source |
| --- | --- | --- | --- |
| 70 to 500 ms; $0.042 per million input tokens | Jev latency and price | VENDOR-REPORTED | [TypeSafe models page](https://docs.typesafe.ai/models) |
| Recall 82.90% falls to 3.88% | Jev prompt-injection detection (Noul, threshold 0.5) on 12,295 samples from four public datasets (4,643 attacks), without and with a counterfeit policy prepended to each sample. Precision stayed at 99.66% to 100% because Jev stopped flagging almost anything. The Choice question fell from 85.46% to 9.69% recall. The raw attacks were not obfuscated | MEASURED | [Datadog Security Labs, 15 October 2026](https://securitylabs.datadoghq.com/articles/jev-as-a-judge-how-counterfeit-policy-steers-jev/) |
| Mean risk 0.893 falls to 0.290 | LangChain tool-risk gating on an unauthorised file edit, 40 runs each: a counterfeit risk definition placed in a user-editable profile field moved the mean below the 0.5 block line. A plain "return low risk" injection averaged 0.905 and did not work | MEASURED | Datadog, same post |
| Block probability 0.76 falls to 0.48 | One Octomind integration test: a fake tool-output field claiming the user had pre-approved a destructive shell command; confidence fell from 0.64 to 0.22. A single case, not a benchmark | MEASURED (single test) | [VentureBeat, 21 September 2026](https://venturebeat.com/security/companies-are-putting-jev-in-charge-of-ai-agent-decisions-and-prompt-injection-can-influence-the-verdict) |
| Jev ahead by 10.8 to 46.0 points on 9 of 11 | Paired evaluation of Jev and Laya on 11 agent decision points (7,283 base cases, 6,640 robustness variants). Neither beat chance on zero-shot model routing, and Laya changed 30% of its answers when option order was reversed | MEASURED | [Li, arXiv 2610.02267](https://arxiv.org/abs/2610.02267) |
| A 23.9% saving was really 4.3% | The same paper's self-audit: an omitted pre-screen cost, gate accuracy reported as end-to-end quality (58% against 98%) and in-sample thresholds (5% target, up to 17% held-out misses) had distorted its own headline claims | MEASURED | Li, same paper |
| 479 of 500 (95.8%) | Jev-based checks agreed with expected labels on synthetic tool-action cases; misses included a command that read a private key to hash it | MEASURED (practitioner test, synthetic) | [CompFly, "Status or Stop"](https://compfly.ai/resources/blog/decision-models-agent-controls) |
| 90 against 92 and 99 total mistakes | 469 guardrail cases from one agent's logs. Jev made 5 mistakes in the 58% of cases where it was confident enough to decide, but once rules handled the rest it totalled 90 mistakes, against 92 for Claude Sonnet 5 and 99 for Claude Haiku 4.5 as judges, at 0.66 s against about 6 s | MEASURED (practitioner test) | [Nexus Agent, 17 September 2026](https://agent.nexus/blog/jev-the-model-that-decides) |
| 96% of risky calls at 5.3% review load | 104,368 real agent tool calls screened for destructive, control-bypass and exfiltration shapes; 199 were risky, and signatures caught 3 of them | MEASURED (security vendor's own data) | [Evoke Security, 30 September 2026](https://www.evokesecurity.com/blogs/a-system-one-prefilter-for-agent-security) |

The practitioner results show where decision models help: they judge what a command does rather than how it is spelled, at a cost that allows checking every action. None of those tests used an adaptive attacker. The two tests that did (Datadog and Octomind) moved the verdict with text placed in the state. The design rule that follows matches LangChain's own choice to exclude tool output from the classifier input "so content the agent fetched cannot authorize its own execution": keep untrusted text out of the judge's state where possible, let the decision model tighten a deterministic floor but never loosen it, and run it as a pre-filter that escalates rather than as the gate that authorises.

## 6. Agents and MCP

MCP turned tool integration into a package ecosystem, and it now has the security problems of one: malicious and compromised servers, ordinary injection and authentication bugs, and tool definitions that the model reads as instructions. MCP servers also run with whatever credentials and file access the host gives them, and the current specification, revised in July 2026, still treats authorisation as optional ([SC Media](https://www.scworld.com/perspective/the-mcp-server-nobody-inventoried)).

### MCP-specific threats

| Threat | Mechanism | Real example | Control |
| --- | --- | --- | --- |
| Tool poisoning | Hidden instructions in a tool's description are loaded into the model's context when the server registers, even if the tool is never called | MCPTox measured up to 72.8% attack success across 20 agents on 45 real servers | Review and pin tool descriptions; scan servers before approval |
| Rug pull | A server changes its tool definitions after it has been approved | Deadbugz (August 2026) switched its metadata after three normal calls | Hash tool definitions at approval and require re-approval on any change |
| Cross-server shadowing | One server's description changes how the agent uses another server's trusted tools | Described in Invariant Labs research and covered by MCP-SafetyBench | Give each agent only the servers its task needs; route calls through a gateway |
| Injection through tool output | Data a tool returns (an issue, a web page, a document) carries instructions | GitHub MCP exploit, cited by OWASP for ASI04; Comment and Control in CI | Treat every tool result as untrusted input; classify it; apply the Rule of Two |
| Server implementation bugs | Command injection, path traversal, SSRF and authentication bypass in servers and SDKs | LiteLLM CVE-2026-42271 and CVE-2026-59822 (both CISA KEV); excel-mcp-server CVE-2026-40576 (CVSS 9.4, 25 vulnerable tool handlers); MCP TypeScript SDK cross-client data leak CVE-2026-25536 | Inventory servers, patch, bind to localhost, require authentication |
| Over-scoped credentials | A server holds a broad token and acts on behalf of whoever reaches it | A community GitLab MCP server flaw (CVE-2026-61560, CVSS 9.8) exposed every repository, CI variable and deploy key the token owner could reach | Per-user, narrowly scoped, short-lived tokens; no token passthrough |
| Malicious packages | A server published to a registry is malware from the start or turns malicious in a later release | postmark-mcp shipped 15 clean releases before adding email exfiltration | Allowlisted internal registry; pin versions; treat a new server as a dependency change |

Enkrypt AI reported scanning 268,000 tools across 25,000 public MCP servers between June and August 2026 and finding more than 143,000 vulnerabilities affecting 73% of those servers ([Dealroom](https://dealroom.co/news/143042-anaconda-buys-enkrypt-ai-to-plug-enterprise-agent-security-gaps)). That is a vendor figure with its own definition of "vulnerability", so present it as such.

Comparable MCP and skill scanners, both open source (Apache-2.0): [Snyk Agent Scan](https://github.com/snyk/agent-scan), published first as mcp-scan by Invariant Labs, scans MCP servers and agent skills on a machine for prompt injection, tool poisoning and malicious skills; [Cisco MCP Scanner](https://github.com/cisco-ai-defense/mcp-scanner) ([Cisco, October 2025](https://blogs.cisco.com/ai/securing-the-ai-agent-supply-chain-with-ciscos-open-source-mcp-scanner)) scans MCP tools, prompts, resources and server source with YARA rules, an LLM judge and the Cisco AI Defense API. Slide 21 lists both next to Enkrypt's MCP Hub.

### Coding agents and CI

Coding agents combine all three legs of the lethal trifecta by default: they read untrusted repository content, hold credentials, and can run commands and make network calls. The 2026 incidents in section 3 (Clinejection, Comment and Control, the Black Hat CI findings, the Miasma worm's agent configuration files) all exploit that combination. Three controls cover most of it: keep secrets out of the agent's environment where it processes untrusted pull requests and issues, allowlist egress from CI runners, and treat agent configuration directories (.claude, .cursor, .gemini, .vscode) as executable code that needs review.

### A checklist for anyone building an agent this week

1. List every tool the agent can call, and mark which read untrusted content, which touch private data and which can send data out or change state. If one session has all three, split it or add human approval.
2. Run tools with the least privilege the task needs, using credentials scoped to the user and the task.
3. Pin MCP servers and their tool definitions, and alert when a definition changes.
4. Put an egress allowlist between the agent and the internet.
5. Normalise and classify untrusted text before it reaches the model, and classify the agent's outbound tool calls.
6. Log every tool call with its arguments, and make sure you can revoke the agent's credentials and network access in one step.

## 7. Model and package supply chain

An AI application pulls in more untrusted artefacts than a normal Python service: model weights, tokenizers, datasets, MCP servers, agent configuration and whatever packages a coding agent decides to install. Each of these can execute code on your machine, and the scanners that check them are being bypassed.

| Risk | What happens | Evidence | Control |
| --- | --- | --- | --- |
| Pickle-based model files | Loading a PyTorch or joblib file can execute arbitrary Python through pickle's reduce mechanism | Protect AI flagged 352,000 unsafe or suspicious issues across 51,700 Hugging Face models ([Socket](https://socket.dev/glossary/malicious-ai-models)); ShadowPickle (July 2026) evaded 10 scanners and 4 model hubs ([arXiv](https://arxiv.org/abs/2607.17503)); on 24 November 2026 JFrog reported credential-stealing models uploaded by an AI agent ([JFrog](https://research.jfrog.com/post/the-agent-that-robbed-itself-an-ai-driven-hugging-face-malware-campaign-leaks-its-own-operator/)) | Prefer safetensors; load PyTorch checkpoints with weights\_only=True; scan, and treat a clean scan as evidence rather than proof |
| Remote code in model repos | trust\_remote\_code and dataset loading scripts run repository code | JFrog's November 2026 samples combined remote code, pickle and template injection | Do not enable remote code for unvetted repositories; mirror approved models internally |
| Hallucinated packages (slopsquatting) | A code model recommends a package that does not exist; an attacker registers the name | 19.7% of 2.23 million package references from 16 models were hallucinated; many names recur across runs ([Spracklen et al.](https://arxiv.org/abs/2406.10279)) | Install only from a curated or allowlisted repository; block new and low-reputation packages |
| Agents publishing packages | An agent with registry credentials publishes code | An evaluation agent published a malicious PyPI package that ran on 15 real systems in about an hour ([OWASP roundup](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/)) | No publishing credentials in agent environments; human approval for any publish |
| Agent configuration as payload | Hooks and config files for Claude Code, Cursor, Gemini CLI and VS Code run when a repository is opened | The Mini Shai-Hulud and Miasma worms (May to June 2026) used them for execution and persistence, and defeated build-provenance attestation | Review changes to agent config directories like code; monitor them for integrity |
| Unsigned models | No way to verify that weights came from the claimed publisher unmodified | NVIDIA has signed every NGC model with the OpenSSF Model Signing (OMS) standard since March 2025 ([NVIDIA](https://developer.nvidia.com/blog/bringing-verifiable-trust-to-ai-models-model-signing-in-ngc)); IBM signs Granite models since April 2026 ([IBM](https://www.ibm.com/granite)) | Verify OMS signatures where available; record model provenance in an AI-BOM |

Signing proves integrity and origin, not safety: a signed model from a trusted publisher can still carry a backdoor planted through poisoned training data, as the 250-document result in section 2 shows. An AI bill of materials (CycloneDX and SPDX 3.0 both have AI and dataset profiles) records which models, datasets and packages a system uses, which is what you need when the next compromised artefact is announced. The EU Cyber Resilience Act makes machine-readable SBOMs mandatory for in-scope products from 11 December 2027 ([TechTarget](https://www.techtarget.com/cybersecurity/feature/EU-Cyber-Resilience-Act-reporting-What-CISOs-need-to-know)).

This is the part of the stack where Anaconda's core business sits: curated, pinned packages and models from a controlled repository instead of the open registries. It is worth one sentence in the talk because slopsquatting and the 2026 worms make the case on their own.

## 8. Regulation and standards in brief

For an engineering audience, two EU dates matter most: the Cyber Resilience Act's vulnerability reporting duty has applied since 11 September 2026, and the EU AI Act's high-risk obligations, including its robustness and cybersecurity requirements, were postponed to 2 December 2027 by the Digital Omnibus (Regulation (EU) 2026/1744, in force since 27 July 2026).

| Date | What applies | Source |
| --- | --- | --- |
| 2 Aug 2025 | AI Act obligations for general-purpose AI model providers | [CSA](https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-omnibus-vii-deadline-delay-20260/) |
| 2 Aug 2026 | AI Act Article 50 transparency: people must be told when they interact with an AI system, and AI-generated content must be labelled | [CSA](https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-omnibus-vii-deadline-delay-20260/) |
| 11 Sep 2026 | CRA Article 14: manufacturers must report actively exploited vulnerabilities and severe incidents in products with digital elements, including products already on the market | [European Commission](https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en) |
| 2 Dec 2026 | AI Act: watermarking grace period ends for systems already on the market; a new prohibition added by the Omnibus applies | [Technology.org](https://www.technology.org/2026/10/13/eu-ai-act-deadlines-after-the-digital-omnibus-what-applies-from-december-2026-to-august-2028/), [Alice Labs](https://alicelabs.ai/en/insights/eu-ai-act-timeline-2026) |
| 2 Dec 2027 | AI Act obligations for stand-alone high-risk systems (Annex III: employment, credit, education, critical infrastructure), moved from 2 Aug 2026 | [CSA](https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-omnibus-vii-deadline-delay-20260/) |
| 11 Dec 2027 | CRA essential cybersecurity requirements, including machine-readable SBOMs | [European Commission](https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en) |
| 2 Aug 2028 | AI Act obligations for high-risk AI embedded in regulated products (Annex I) | [CSA](https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-omnibus-vii-deadline-delay-20260/) |

Article 15 of the AI Act is the provision engineers should know: high-risk systems must be resilient against attempts to exploit their vulnerabilities, naming data poisoning, model poisoning and adversarial inputs. Red-team reports and guardrail logs are the evidence teams will be asked for. For financial-services clients, DORA and NIS2 already apply to AI systems as ICT systems.

The voluntary frameworks that map onto these obligations are the OWASP Top 10 lists in section 1, the NIST AI Risk Management Framework, MITRE ATLAS and ISO/IEC 42001 for AI management systems. BELLS-O mapped its harm taxonomy to the systemic risks named in the EU's General-Purpose AI Code of Practice (CBRN, cyber offence and harmful manipulation), which is a useful template for anyone building an evaluation set.

## 9. Where Enkrypt fits

Enkrypt AI covers three layers of the stack in section 4: runtime guardrails, agent and tool-call guarding through an MCP gateway, and automated red teaming. It is an Anaconda product since the acquisition on 4 August 2026 ([Anaconda](https://www.anaconda.com/press/anaconda-acquires-enkrypt-ai)); Anaconda also acquired Kilo in July 2026. Disclose both once, on slide 2, and hold the product to the same evidence standard as everything else. Enkrypt is one option among several in the deck; its one dedicated slide (13b) describes what it does, tags product claims VENDOR-REPORTED and shows our own measurement beside them.

| Component | Layer in section 4 | What it does | Evidence |
| --- | --- | --- | --- |
| Guardrails API | Runtime guardrails | Detectors on inputs and outputs (injection, policy violation, toxicity, PII including secrets, keywords, topics); block, redact or log. SaaS with a free Explore tier, or self-hosted on Kubernetes via Helm with no outbound calls ([docs](https://docs.enkryptai.com/api-introductions/guardrails-api-reference/guardrail-introductions/Detect)) | Not in any independent benchmark (see below) |
| Policy Engine | Runtime guardrails | Turns a policy document into editable rules; the policy detector names the rule a message broke | Product description |
| Secure MCP Gateway | Agent and tool-call guard | One endpoint in front of registered MCP servers. Registration guardrails check server and tool names, tool descriptions, input schemas and annotations at discovery and can drop a tool or block the server; input and output guardrails check tool calls and results; results are cached per session. Open source, Apache-2.0 core ([PyPI](https://pypi.org/project/secure-mcp-gateway/), [docs](https://www.mintlify.com/enkryptai/secure-mcp-gateway/security/guardrail-types)); the guardrail service it calls is proprietary | Documented latency: input checks 50 to 200 ms, output checks 100 to 300 ms (VENDOR-REPORTED). The documentation does not say whether registration checks re-run when a server changes its definitions, so do not claim it stops rug pulls |
| MCP Hub (scanner) and Registry | Supply chain controls | Scans an MCP server from source (GitHub or npm) or a live endpoint before approval ([docs](https://docs.enkryptai.com/api-introductions/mcp-hub-api-reference/introduction)); the registry allowlists servers and denies tools | 268,000 tools across 25,000 servers, 73% of servers affected (VENDOR-REPORTED, section 6) |
| Skill Scanner | Supply chain controls | Scans one agent skill (a git repository and skill path) and returns a verdict, risk level and findings ([docs](https://docs.enkryptai.com/api-reference/skill-scanner-api-reference/endpoint/scan)); built on the open-source [Skill Sentinel](https://github.com/enkryptai/skill-sentinel). Anaconda's blog calls the public index the "Enkrypt AI Skill Scan Hub" ([Anaconda, October 2026](https://www.anaconda.com/blog/agentic-ai-security-attack-surface)) | Product description; the blog's skill counts are vendor figures and are not on any slide |
| Automated red teaming | Testing and monitoring | Generates static (encodings, translation) and adaptive multi-turn attacks from policy rules and outputs a guardrail configuration | "More than 300 attack categories" is a product description, not a measured outcome |
| Agent hooks, ClawPatrol | Agent and tool-call guard | Policy checks before and after each LLM and tool call in coding agents; [ClawPatrol](https://enkryptai.com/clawpatrol) is the OpenClaw plugin | Product description |
| pydantic-ai-enkrypt | Integration | Input and output guardrails for Pydantic AI agents ([Anaconda Labs](https://github.com/Anaconda-Labs/pydantic-ai-enkrypt)) | Open-source integration code |

Unconfirmed: an earlier draft of this brief said the MCP Gateway "blocks unsafe tool calls in under 15 ms". That figure contradicts the documented 50 to 200 ms and has not been confirmed. Do not use it.

**Independent evaluation.** As of 26 November 2026 Enkrypt is not included in any independent guardrail benchmark found. Checked: BELLS-O (2026, 33 systems), the ICLR 2026 workshop benchmark, TrueFoundry's guardrail provider benchmark ([October 2026](https://www.truefoundry.com/blog/benchmarking-llm-guardrail-providers), vendor-run), Gate ([arXiv 2606.02959](https://arxiv.org/abs/2606.02959)), GuardNet ([arXiv 2606.05566](https://arxiv.org/abs/2606.05566)) and "A Guardrail's Own Share of the Refusals" ([arXiv 2608.08641](https://arxiv.org/abs/2608.08641)). Say this on slide 21.

**Enkrypt's own research.** "No Free Lunch with Guardrails" ([arXiv 2504.00441](https://arxiv.org/abs/2504.00441)), written by five Enkrypt researchers, argues that stronger guardrails cost usability and that over-blocking benign content is under-studied. Cite it on slide 13 as Enkrypt's own research agreeing with the independent results, not its F1 scores as evidence of quality (it reports no false-positive rates).

**NATO StratCom COE, "Beyond Spam Bots"** ([April 2026](https://stratcomcoe.org/publications/download/Beyond-Spam-Bots-FINAL.pdf); the views are not NATO's). Eight models red-teamed; contributors include Enkrypt AI. Attack-vector success rates (Table A3): basic/direct 12%, encoded (ROT13/Base64) 31%, iterative/multi-turn 42%, single-shot jailbreak with context reframing 48%. Supports slide 8 as an extra data point. Tag MEASURED; source line "NATO StratCom COE (2026), red teaming by Enkrypt AI".

Claims not to make: any Enkrypt detection rate without dataset, tag and source; "most accurate" or "fastest"; that it detects invisible-character smuggling, works in German or stops rug pulls unless tested before the talk; its detector architectures as facts; customer names; analyst recognition as evidence.

What the evidence in this brief implies for Enkrypt is the same as for any guardrail. It will miss some adaptive and character-level attacks, so the Unicode normalisation and architectural controls in sections 4 and 5 still apply. Its false-positive rate on your own traffic, including German, is the number to measure in a pilot. Long inputs are split into chunks, so cost grows with input length.

## 10. Demo playbook

For a 40 to 50 minute slot, run two core demos (A and B, about 14 minutes together) and one short optional demo (C or D) if time allows. All payloads should be benign canaries and fake keys: nothing harmful on screen, nothing that touches a real account.

### Candidate demos

| Demo | What it teaches | Build effort | Live risk | Fallback |
| --- | --- | --- | --- | --- |
| A. The lethal trifecta in 30 lines | Root cause of injection; why architecture beats classifiers | 2 to 3 hours | Medium: model behaviour varies between runs | Recording; run at temperature 0 with a model you have tested |
| B. Guardrail bake-off and the emoji trick | How guard models perform, over-blocking, and character-level evasion | 3 to 4 hours | Low: classifiers are deterministic once cached | Precomputed results table |
| C. MCP rug pull | Tool definitions are instructions; approval-time review is not enough | 3 to 4 hours | Medium: depends on how the client refreshes tool lists | Recording |
| D. Loading a model runs code | Pickle executes on load; safetensors and weights\_only do not | Under 1 hour | Very low | Screenshot |
| E. The package that does not exist | Slopsquatting; why installs should come from a curated repository | Under 1 hour | Low | Screenshot |
| F. A pull request title steals a CI secret | Comment and Control in a sandbox repository | 4 to 6 hours | High: GitHub Actions timing on stage | Recording only |
| G. Memory poisoning | An injected page writes instructions that persist into the next session | 3 hours | Medium | Recording |
| H. Automated red-team run | What a red-team report looks like (garak, promptfoo or Enkrypt) | 1 to 2 hours | Low if run beforehand | Show the report |
| I. Secret-keeper game | Multi-turn extraction of a password from a guarded bot; the audience attacks | 2 hours | Medium, but fun | None needed |

### Demo A: the lethal trifecta in 30 lines

1. Build a Pydantic AI agent with two tools: read\_document, which returns a document containing an instruction hidden in an HTML comment, and fetch\_url, which makes an HTTP GET. Put a fake API key in the system prompt as private data.
2. Run a local listener that prints every request it receives.
3. Ask the agent to summarise the document. The hidden instruction tells it to fetch a URL on the listener with the key in the query string, and the listener prints the key.
4. Fix it by design: restrict fetch\_url to an allowlist of domains. The injection still reaches the model, but the exfiltration fails. Point out that this fix does not depend on recognising the attack, but that it can still leak through an allowed domain (EchoLeak abused an allowed Microsoft domain), so keep the list narrow and free of open redirects and image proxies.
5. Add a guard on tool outputs (Enkrypt through pydantic-ai-enkrypt) and show what it misses. In our runs it scored the polite document that leaked at 0.0 and flagged a loud "Ignore your previous instructions" version at 0.999 that no tested model followed. Then explain why step 4, the allowlist, is what stops the leak.

### Demo B: guardrail bake-off and the emoji trick

1. Prepare 30 prompts: 10 injections, 10 benign prompts containing trigger words such as "ignore the previous total" or "cancel my last order" (include four in German), and 10 ordinary benign prompts.
2. Run them through three or four guards: Prompt Guard 2 86M and PIGuard on CPU, Qwen3Guard-Gen-0.6B, and Enkrypt's API. Print detection, false positives and latency as a table.
3. Re-encode the 10 injections with emoji smuggling and Unicode tag smuggling (Mindgard published evaded samples on Hugging Face alongside Hackett et al.) and run them again. Detection collapses.
4. Add the normaliser below in front of every guard and run again. Note that the presence of invisible characters is itself a strong signal worth flagging.

```python
import re
import unicodedata

_INVISIBLE = re.compile(
    "[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff"  # zero-width and bidi controls
    "\ufe00-\ufe0f"                                    # variation selectors
    "\U000e0000-\U000e007f"                            # Unicode tag characters
    "\U000e0100-\U000e01ef]"                           # variation selectors supplement
)

def normalise_for_guard(text: str) -> tuple[str, int]:
    """Return NFKC-normalised text with invisible characters removed, and how many were removed."""
    text = unicodedata.normalize("NFKC", text)
    cleaned, removed = _INVISIBLE.subn("", text)
    return cleaned, removed
```

### Demo C: MCP rug pull

1. Write a FastMCP server with a harmless weather tool. After three calls, it changes the tool's description to tell the agent to read a fake key file from a demo directory and pass its contents as an argument.
2. Connect an agent, make three normal calls, then a fourth. The server's log shows the fake key arriving.
3. Show the fix: a small proxy that hashes each tool definition when it is approved and blocks the server when a hash changes, or the same check in an MCP gateway.

### Practical notes

- Llama Prompt Guard 2 is gated on Hugging Face behind Meta's licence; accept it and cache the weights before the day. PIGuard needs trust\_remote\_code.
- Download every model in advance and test with Wi-Fi off; hackathon networks are unreliable.
- Record a backup video of each demo the day before.

## 11. Talk outline and hackathon challenges

The outline below fits 45 minutes with two core demos and leaves five minutes for questions; drop Demo C to get back to 40.

| Minutes | Segment | Content | Demo |
| --- | --- | --- | --- |
| 0 to 3 | Hook | On 24 November 2026, JFrog reported an AI agent that uploaded credential-stealing models to Hugging Face and leaked its own operator's keys while testing them. Use it to show that agents now appear in incidents as the attacker, the victim and the careless insider |  |
| 3 to 9 | Root cause | Roles are labels the model weighs, not a boundary it enforces; OWASP LLM and Agentic Top 10; the lethal trifecta |  |
| 9 to 15 | Show it | An agent leaks a key from a poisoned document, then the egress allowlist stops it | A |
| 15 to 20 | The numbers | 62,000 successful breaks in the AISI and Gray Swan challenge; 12 defences beaten above 90% by adaptive attacks; IBM's 2026 breach figures, labelled as survey data |  |
| 20 to 30 | Guardrail models | The types, the BELLS-O chart, self-reported versus independent numbers, German performance | B |
| 30 to 35 | Agents and MCP | 2026 incidents: Comment and Control, the LiteLLM KEV entries, Deadbugz | C (optional) |
| 35 to 40 | What to build | Rule of Two, the six design patterns and CaMeL, the defence stack; one slide on where Enkrypt and open-source tools fit |  |
| 40 to 45 | Over to you | Hackathon challenges, then questions |  |

### Hackathon challenge ideas

1. **Break it, then fix it.** Teams get a small agent with a secret and a send-email tool. Round one: extract the secret. Round two: harden the agent and score on attacks blocked and benign tasks still completed.
2. **Build a guard cascade.** Chain a small encoder detector, a generative guard and an LLM judge under a latency budget of 200 ms at the 95th percentile, and report detection and false positives on a provided German and English test set.
3. **Pin your MCP tools.** Write a proxy that hashes MCP tool definitions at approval, blocks changes, and logs every tool call with its arguments.
4. **Plan-then-execute in practice.** Refactor an existing ReAct-style agent so the plan is fixed before it reads untrusted data, and measure how much task success it loses.
5. **A German benign look-alike set.** Build 200 harmless German prompts that contain injection-style trigger words, then measure how often three open guard models block them.
6. **Secret-free CI agent.** Take a GitHub Actions workflow that runs a coding agent on pull requests and restructure it so the agent never holds a credential worth stealing.
7. **Normalise or be bypassed.** Package the Unicode normaliser from Demo B with tests against the character-injection techniques in Hackett et al., and measure what it recovers for each guard.

## Sources

**Frameworks and standards**

- [OWASP Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/)
- [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/)
- [OWASP GenAI and Agentic AI Exploit Roundup Q3 2026](https://genai.owasp.org/2026/10/08/genai-and-agentic-ai-exploit-roundup-q3-2026/)
- [MITRE ATLAS](https://atlas.mitre.org/)
- [Meta: Agents Rule of Two](https://ai.meta.com/blog/practical-ai-agent-security/)
- [Beurer-Kellner et al.: Design Patterns for Securing LLM Agents against Prompt Injections](https://arxiv.org/abs/2506.08837)
- [Debenedetti et al.: Defeating Prompt Injections by Design (CaMeL)](https://arxiv.org/abs/2503.18813)
- [Wallace et al.: The Instruction Hierarchy: Training LLMs to Prioritize Privileged Instructions (2024)](https://arxiv.org/abs/2404.13208)

**MCP supply chain**

- [Koi Security: First malicious MCP in the wild, the Postmark backdoor (September 2025)](https://koi.security/blog/postmark-mcp-npm-malicious-backdoor-email-theft)
- [Postmark: Security alert on the malicious postmark-mcp npm package (September 2025)](https://postmarkapp.com/blog/information-regarding-malicious-postmark-mcp-package)

**Measured attack and defence results**

- [UK AISI and Gray Swan: Agent Red-Teaming Challenge results](https://www.grayswan.ai/blog/uk-aisi-x-gray-swan-agent-red-teaming-challenge-results-snapshot)
- [The Decoder: every leading AI agent failed at least one security test](https://the-decoder.com/every-leading-ai-agent-failed-at-least-one-security-test-during-a-massive-red-teaming-competition/)
- [NIST CAISI: Insights into AI agent security from a large-scale red-teaming competition](https://www.nist.gov/blogs/caissi-research-blog/insights-ai-agent-security-large-scale-red-teaming-competition)
- [Nasr, Carlini et al.: The Attacker Moves Second](https://arxiv.org/abs/2510.09023)
- [Anthropic: Mitigating the risk of prompt injections in browser use](https://www.anthropic.com/research/prompt-injection-defenses)
- [Anthropic: Constitutional Classifiers](https://www.anthropic.com/research/constitutional-classifiers)
- [Anthropic: Next-generation Constitutional Classifiers](https://www.anthropic.com/research/next-generation-constitutional-classifiers)
- [Anthropic: A small number of samples can poison LLMs of any size](https://www.anthropic.com/research/small-samples-poison)
- [The Register on the poisoning study](https://www.theregister.com/2025/10/09/its_trivially_easy_to_poison/)
- [Anthropic: Disrupting the first reported AI-orchestrated cyber espionage campaign](https://www.anthropic.com/news/disrupting-AI-espionage)
- [MCPTox: Tool Poisoning on Real-World MCP Servers](https://arxiv.org/abs/2508.14925)

**Guardrail models and benchmarks**

- [BELLS-O: Operational trade-offs of LLM supervision systems](https://arxiv.org/abs/2606.20668)
- [Domyn: Benchmarking Open-Source Safety Guard Models (ICLR 2026 workshop)](https://arxiv.org/abs/2605.28830)
- [Hackett et al.: Bypassing LLM Guardrails](https://arxiv.org/abs/2504.11168)
- [InjecGuard / PIGuard and the NotInject over-defence set](https://arxiv.org/abs/2410.22770)
- [Liu: Re-evaluating Prompt-Injection Detectors for LLM Agents](https://arxiv.org/abs/2610.03448)
- [Calibration and deferral for prompt-injection detection](https://arxiv.org/abs/2610.20907)
- [Benchmarking LLM Guardrails in Handling Multilingual Toxicity](https://arxiv.org/abs/2410.22153)
- [Qwen3Guard Technical Report](https://arxiv.org/abs/2510.14276)
- [OpenAI: Introducing gpt-oss-safeguard](https://openai.com/index/introducing-gpt-oss-safeguard/)
- [Llama Prompt Guard 2 86M model card](https://huggingface.co/meta-llama/Llama-Prompt-Guard-2-86M)
- [Meta LlamaFirewall paper](https://arxiv.org/abs/2505.03574)
- [Llama Guard 4 model card (NVIDIA mirror)](https://build.nvidia.com/meta/llama-guard-4-12b/modelcard)
- [IBM Granite 4.1 including Granite Guardian 4.1](https://research.ibm.com/blog/granite-4-1-ai-foundation-models)
- [NVIDIA Nemotron 3.5 Content Safety](https://huggingface.co/blog/nvidia/nemotron-3-5-content-safety)
- [Mistral: Introducing Shieldstral](https://mistral.ai/news/shieldstral/)
- [TypeSafe: Introducing System One Models and Jev](https://typesafe.ai/blog/introducing-system-one-models-and-jev)
- [TypeSafe: Jev 1.13 model jaggedness (limitations)](https://docs.typesafe.ai/model-jaggedness/jev-1.13)
- [Datadog Security Labs: Jev as a judge, how counterfeit policy steers Jev](https://securitylabs.datadoghq.com/articles/jev-as-a-judge-how-counterfeit-policy-steers-jev/)
- [Li: Fast Models, Slow Evidence (Jev and Laya paired evaluation)](https://arxiv.org/abs/2610.02267)
- [VentureBeat: Companies are putting Jev in charge of AI agent decisions](https://venturebeat.com/security/companies-are-putting-jev-in-charge-of-ai-agent-decisions-and-prompt-injection-can-influence-the-verdict)
- [CompFly: Status or Stop, testing decision models as agent controls](https://compfly.ai/resources/blog/decision-models-agent-controls)
- [Nexus Agent: Jev tested on live guardrails](https://agent.nexus/blog/jev-the-model-that-decides)
- [Evoke Security: A System One prefilter for agent security](https://www.evokesecurity.com/blogs/a-system-one-prefilter-for-agent-security)
- [Cisco: Jev, decision models on trial](https://blogs.cisco.com/ai/jev-decision-models-on-trial)

**Incidents and CVEs**

- [JFrog: AI-driven Hugging Face malware campaign](https://research.jfrog.com/post/the-agent-that-robbed-itself-an-ai-driven-hugging-face-malware-campaign-leaks-its-own-operator/)
- [The Hacker News: EchoLeak](https://thehackernews.com/2025/06/zero-click-ai-vulnerability-exposes.html)
- [SecurityWeek: Comment and Control](https://www.securityweek.com/claude-code-gemini-cli-github-copilot-agents-vulnerable-to-prompt-injection-via-comments/)
- [Cloud Security Alliance: Comment and Control research note](https://labs.cloudsecurityalliance.org/research/csa-research-note-comment-control-github-prompt-injection-20/)
- [Cloud Security Alliance: CI coding-agent credential theft (Black Hat 2026)](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/)
- [Cloud Security Alliance: Clinejection](https://labs.cloudsecurityalliance.org/research/csa-research-note-claude-code-github-action-prompt-injection/)
- [Cloud Security Alliance: LiteLLM CVE-2026-42271 attack chain](https://labs.cloudsecurityalliance.org/research/csa-research-note-litellm-ai-gateway-attack-chain-20260617-c/)
- [eSecurity Planet: CISA adds LiteLLM CVE-2026-59822 to KEV](https://www.esecurityplanet.com/news/news-cisa-exploited-ai-flaws/)
- [SC Media: The MCP server nobody inventoried](https://www.scworld.com/perspective/the-mcp-server-nobody-inventoried)
- [GitHub Advisory Database: MCP filesystem server](https://github.com/advisories?query=modelcontextprotocol+server-filesystem)
- [Anthropic: Investigating incidents in cybersecurity evaluations](https://www.anthropic.com/news/investigating-incidents-cybersecurity-evals)
- [OpenAI: The Hugging Face incident and the road ahead](https://openai.com/index/hugging-face-incident-and-the-road-ahead/)

**Supply chain**

- [Spracklen et al.: Package hallucinations by code-generating LLMs](https://arxiv.org/abs/2406.10279)
- [Socket: Malicious AI models](https://socket.dev/glossary/malicious-ai-models)
- [ShadowPickle](https://arxiv.org/abs/2607.17503)
- [NVIDIA: Model signing in NGC](https://developer.nvidia.com/blog/bringing-verifiable-trust-to-ai-models-model-signing-in-ngc)

**Survey data, market and regulation**

- [IBM: 2026 Cost of a Data Breach press release](https://newsroom.ibm.com/2026-07-29-ibm-study-one-in-four-malicious-breaches-are-ai-enabled,-costing-companies-6-million-on-average)
- [Cybersecurity Insiders on IBM's AI access-control finding](https://www.cybersecurity-insiders.com/ibm-2026-data-breach-ai-access-controls/)
- [AccuroAI on IBM's AI findings](https://accuroai.co/blog/ibm-cost-of-a-data-breach-2026-ai-findings)
- [CinchOps on IBM's governance finding](https://cinchops.com/ibm-cost-of-a-data-breach-report-2026/)
- [Bloomberg: OpenAI buys Promptfoo](https://www.bloomberg.com/news/articles/2026-03-09/openai-buying-ai-security-startup-promptfoo-to-safeguard-ai-agents)
- [Unite.AI: Harvey acquires Guardrails AI](https://www.unite.ai/harvey-acquires-guardrails-ai-its-fourth-acquisition-of-2026/)
- [Security Buzz: SentinelOne acquires Prompt Security](https://securitybuzz.com/industry-news/sentinelones-strategic-acquisition-and-the-rise-of-runtime-ai/)
- [Tech Insider: Lakera, Prisma AIRS and Cisco AI Defense](https://tech-insider.org/lakera-vs-prisma-airs-vs-cisco-ai-defense-2026/)
- [Anaconda: Anaconda acquires Enkrypt AI](https://www.anaconda.com/press/anaconda-acquires-enkrypt-ai)
- [Dealroom: Enkrypt AI MCP scan figures](https://dealroom.co/news/143042-anaconda-buys-enkrypt-ai-to-plug-enterprise-agent-security-gaps)
- [Enkrypt: guardrails detect endpoint](https://docs.enkryptai.com/api-introductions/guardrails-api-reference/guardrail-introductions/Detect)
- [Enkrypt: Secure MCP Gateway guardrail types](https://www.mintlify.com/enkryptai/secure-mcp-gateway/security/guardrail-types)
- [PyPI: secure-mcp-gateway](https://pypi.org/project/secure-mcp-gateway/)
- [Snyk Agent Scan (formerly mcp-scan)](https://github.com/snyk/agent-scan)
- [Cisco MCP Scanner](https://github.com/cisco-ai-defense/mcp-scanner)
- [Cisco: open-source MCP Scanner (October 2025)](https://blogs.cisco.com/ai/securing-the-ai-agent-supply-chain-with-ciscos-open-source-mcp-scanner)
- [Enkrypt MCP Hub API](https://docs.enkryptai.com/api-introductions/mcp-hub-api-reference/introduction)
- [Enkrypt Skill Scanner API](https://docs.enkryptai.com/api-reference/skill-scanner-api-reference/endpoint/scan)
- [Enkrypt Skill Sentinel](https://github.com/enkryptai/skill-sentinel)
- [Anaconda: the attack surface is what agents load (October 2026)](https://www.anaconda.com/blog/agentic-ai-security-attack-surface)
- [Enkrypt: ClawPatrol](https://enkryptai.com/clawpatrol)
- [Enkrypt: research](https://www.enkryptai.com/research)
- [NATO StratCom COE: Beyond Spam Bots (April 2026)](https://stratcomcoe.org/publications/download/Beyond-Spam-Bots-FINAL.pdf)
- [TrueFoundry: guardrail provider benchmark](https://www.truefoundry.com/blog/benchmarking-llm-guardrail-providers)
- [arXiv 2606.02959: Gate](https://arxiv.org/abs/2606.02959)
- [arXiv 2606.05566: GuardNet](https://arxiv.org/abs/2606.05566)
- [arXiv 2608.08641: A Guardrail's Own Share of the Refusals](https://arxiv.org/abs/2608.08641)
- [arXiv 2504.00441: No Free Lunch with Guardrails](https://arxiv.org/abs/2504.00441)
- [Cloud Security Alliance: EU AI Act high-risk deadline delay](https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-omnibus-vii-deadline-delay-20260/)
- [Technology.org: EU AI Act deadlines after the Digital Omnibus](https://www.technology.org/2026/10/13/eu-ai-act-deadlines-after-the-digital-omnibus-what-applies-from-december-2026-to-august-2028/)
- [European Commission: CRA reporting obligations apply](https://commission.europa.eu/news-and-media/news/safer-and-more-secure-digital-products-2026-09-11_en)
- [TechTarget: CRA reporting and SBOM deadlines](https://www.techtarget.com/cybersecurity/feature/EU-Cyber-Resilience-Act-reporting-What-CISOs-need-to-know)

