import { demoCard } from '../deck/demoCard';

export default demoCard({
  id: '20z-demo-design',
  title: 'Demo: design',
  page: 'Design',
  steps: [
    { icon: 'list-ordered', heading: 'A planner fixes the list of tool calls from the user\'s request alone, before any document is read.' },
    { icon: 'play', heading: 'The executor runs only that list. The summariser still reads q3-notes.md with the injected line.' },
    { icon: 'circle-off', heading: 'The injected fetch_url call has no slot in the plan, so it never runs.' },
  ],
  notes:
    'About 3 minutes, on the Design page. Plan-then-execute from slide 20: the planner uses structured output and never sees the document, so nothing in the document can add a step. The graph shows one node per plan step, and the injected call appears as an inert grey node with no edge. The cost is flexibility: the agent cannot decide to fetch something it learns about while reading. That is the utility trade-off CaMeL measured on slide 20.',
});
