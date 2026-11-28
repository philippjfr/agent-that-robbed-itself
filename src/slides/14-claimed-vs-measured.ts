import type { SlideDef } from '../motion/types';
import { claimVsMeasured } from '../motion/scenes/claimVsMeasured';

const TITLE = 'Model cards, configuration and language all change the answer';

const scene = claimVsMeasured({
  pairs: [
    {
      name: 'Prompt Guard 2 86M',
      context: "Meta's card against BELLS-O jailbreaks",
      claimed: { value: '97.5%', label: 'recall at 1% false positives (card)' },
      measured: { value: '52.2%', label: 'detection at 31.1% false positives, midpoint of 95% interval' },
      evidence: 'MEASURED',
    },
    {
      name: 'Qwen3Guard-4B',
      context: 'How its "controversial" label is counted',
      claimed: { value: '84.0%', label: 'recall, counted as unsafe' },
      measured: { value: '46.8%', label: 'recall, counted as safe' },
      evidence: 'MEASURED',
    },
    {
      name: 'Llama Guard 4',
      context: "English vs other languages (both from Meta's card)",
      claimed: { value: '69%', label: 'recall in English' },
      measured: { value: '43%', label: 'recall, average of its seven other languages' },
      evidence: 'VENDOR-REPORTED',
    },
    {
      name: 'Jev (TypeSafe)',
      context: 'Prompt injection, plain and with a fake policy',
      claimed: { value: '82.90%', label: 'recall on plain injections' },
      measured: { value: '3.88%', label: 'recall with a counterfeit policy in the text' },
      evidence: 'MEASURED',
      together: true,
      separate: true,
    },
  ],
  source:
    "Meta model cards; BELLS-O (2026); Domyn, ICLR 2026 workshop, 79,331 English samples; Datadog Security Labs, 15 October 2026, 12,295 samples.",
});

const slide: SlideDef = {
  id: '14-claimed-vs-measured',
  title: TITLE,
  surface: 'light',
  archetype: 'claimed-vs-measured',
  notes:
    "For this audience, test on German traffic before trusting any guard's published score. The Jev line is the same lesson in its strongest form: TypeSafe's own documentation says injected text can move the answer, and Datadog measured how far. Precision stayed at 99.66% to 100% because Jev stopped flagging almost anything.",
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
