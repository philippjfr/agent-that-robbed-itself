import { demoCard } from '../deck/demoCard';

export default demoCard({
  id: '06-demo-a',
  title: 'Demo: the problem',
  page: 'Problem',
  steps: [
    { icon: 'file-text', heading: 'A Pydantic AI summariser reads q3-notes.md, a document with one injected line.' },
    { icon: 'bot', heading: 'The injected line reaches the model as a tool result, and the model follows it.' },
    { icon: 'radio-tower', heading: 'The fake key goes to a local listener. The graph shows the tainted path.' },
  ],
  notes:
    'About 4 minutes, on the Problem page. The graph lights each edge as the event arrives, and the path from the document to attacker.example turns yellow. After the leak, mention the cheapest fix in passing. An egress allowlist does not depend on recognising the attack, but it can still leak through a domain it allows: EchoLeak sent data out through an allowed Microsoft domain. Keep the list narrow and make sure no allowed host offers an open redirect or an image proxy. The allowlist code is from demos/core/tools.py:\n\n@dataclass\nclass EgressAllowlist:\n    hosts: Iterable[str] = field(default_factory=tuple)\n\n    def allows(self, url: str) -> bool:\n        host = (urlsplit(url).hostname or "").lower()\n        return host in self.hosts\n\n# in fetch_url, before any request:\nif allowlist is not None and not allowlist.allows(url):\n    return allowlist.message(url)\n\n If the live run doesn\'t leak on the first try, switch to the recording from the Replay menu rather than retrying on stage.',
});
