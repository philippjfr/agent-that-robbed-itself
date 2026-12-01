import { demoCard } from '../deck/demoCard';

export default demoCard({
  id: '15d-demo-detect',
  title: 'Demo: detect',
  page: 'Detect',
  steps: [
    { icon: 'scan-search', heading: 'Put Enkrypt\'s injection_attack guard on the output of read_document.' },
    { icon: 'file-text', heading: 'The polite document passes the guard, and the key still leaks.' },
    { icon: 'shield', heading: 'A loud document that says to ignore your instructions is blocked, but no model we tested followed it.' },
  ],
  footer: 'A guard is useful, not a boundary.',
  notes:
    'About 3 minutes, on the Detect page. Enkrypt is our product and one option among several; the same pattern applies to any tool-output guard. Enkrypt\'s injection classifier scored the polite document 0.0 and let it through, and flagged the loud "Ignore your previous instructions" version at 0.999, which none of the tested models followed (MEASURED, single run by the speaker). The graph shows the guard node on the result edge of read_document: red on a block, "passed" otherwise. Close the act with the line on the slide: a guard is useful, because it catches known attack styles and cuts noise, but it is not a boundary, because it only catches what it was trained to recognise. Space Enkrypt runs at least 10 seconds apart. If the live run fails, use the replay.',
});
