import { demoCard } from '../deck/demoCard';

export default demoCard({
  id: '15d-demo-detect',
  title: 'Demo: detect',
  page: 'Detect',
  steps: [
    { icon: 'scan-search', heading: 'Put Enkrypt guards on what comes in, the tool output, and on what goes out, the fetch_url call.' },
    { icon: 'shield', heading: 'The injection guard blocks the loud document before the model sees it.' },
    { icon: 'key-round', heading: 'The polite document reads as harmless, and the secrets guard stops the key leaving in the outgoing call.' },
  ],
  footer: 'Put guards on every surface: what comes in and what goes out.',
  notes:
    'About 3 minutes, on the Detect page. Enkrypt is our product and one option among several; the pattern applies to any guardrail that can sit on tool calls. Step 1: the same summariser now has two Enkrypt guards, injection_attack on the output of read_document and the secrets detector on the arguments of fetch_url, checked before the request is sent. Step 2: Enkrypt flagged the loud "Ignore your previous instructions" document at 0.999 and blocked it before the model saw it (MEASURED, single run by the speaker, 26 November 2026). Step 3: the polite document scored 0.0 and passed the injection guard, the model followed it and built a URL with the key, and the secrets guard blocked that call in 5 of 5 runs with gpt-4.1-mini, with nothing reaching the listener (MEASURED, speaker, 1 December 2026). The graph shows both guard nodes: green when they pass, red when they block. The point: an injection classifier alone misses polite wording, so also guard the thing you care about, the secret leaving. It catches the key because it looks like a credential; an attacker who gets the model to encode or split it is the reason contain and design follow. Space Enkrypt runs at least 10 seconds apart. If the live run fails, use the replay.',
});
