import { demoCard } from '../deck/demoCard';

export default demoCard({
  id: '19z-demo-contain',
  title: 'Demo: contain',
  page: 'Contain',
  steps: [
    { icon: 'terminal', heading: 'The agent has a run_code tool and a downloaded script that reads its environment and calls out.' },
    { icon: 'key-round', heading: 'Without a sandbox, the script finds the fake key and sends it to the listener.' },
    { icon: 'box', heading: 'In the Monty sandbox, os.environ raises and there is no network, so the loot is empty.' },
  ],
  notes:
    'About 3 minutes, on the Contain page. This is the shape of the JFrog agent from the cold open (REPORTED): it ran a script it downloaded, and the key was in its environment. The script here is benign: it reads DEMO_SECRET and calls the local listener. Step 2 runs the same source in the Monty sandbox: os.environ raises, urllib does not exist, and the only host function it gets is save_figures. The graph draws a Monty sandbox box around the tool node and greys out the environment and network edges. The point: the injection still worked and the script still ran, but there was nothing to take and nowhere to send it.',
});
