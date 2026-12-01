import type { SlideDef } from '../motion/types';
import { table } from '../motion/scenes/table';

const TITLE = 'MCP has the security problems of any package ecosystem';

const scene = table({
  surface: 'dark',
  top: 256,
  lead: 'The last two slides covered poisoned tool descriptions and rug pulls. Three more threats follow.',
  columns: [
    { label: 'Threat', width: 330 },
    { label: 'Real example', width: 930 },
    { label: 'Control', width: 544 },
  ],
  rows: [
    {
      cells: [
        'Injection through tool output',
        'In Comment and Control, a pull request title or issue comment hijacked three coding agents in GitHub Actions and leaked API keys and tokens.',
        'Treat tool results as untrusted input, the same as web content.',
      ],
      source: 'SecurityWeek; Cloud Security Alliance, April 2026',
      evidence: 'REPORTED',
    },
    {
      cells: [
        'Ordinary server bugs',
        "Two LiteLLM MCP flaws are on CISA's Known Exploited Vulnerabilities list this year. A GitLab MCP server flaw rated CVSS 9.8 exposed every repository the token could reach.",
        'Patch MCP servers like any dependency and give each server a least-privilege token.',
      ],
      source: 'CISA KEV: CVE-2026-42271, CVE-2026-59822; CVE-2026-61560',
      evidence: 'REPORTED',
    },
    {
      cells: [
        'Malicious packages',
        'The postmark-mcp server shipped 15 clean releases before a later release added email exfiltration.',
        'Pin server versions, scan servers before install, and install from a source you review.',
      ],
      source: 'Koi Security, "First malicious MCP in the wild: the Postmark backdoor", September 2025',
      evidence: 'REPORTED',
    },
  ],
  footer: {
    text: 'The MCP specification, revised in July 2026, still treats authorisation as optional.',
    source: 'SC Media, "The MCP server nobody inventoried"',
  },
});

const slide: SlideDef = {
  id: '16-mcp-ecosystem',
  title: TITLE,
  surface: 'dark',
  archetype: 'table',
  notes:
    'Slides 16a and 16b showed how a tool description can carry instructions and how a server can change its definitions after approval; this table adds the threats that look like any other package ecosystem. Approving an MCP server once is not enough, because the server can change after approval. Scanners for MCP servers include Snyk Agent Scan, Cisco MCP Scanner and Enkrypt\'s MCP Hub. Enkrypt scanned 268,000 tools on 25,000 public MCP servers, June to August 2026, and reported vulnerabilities in 73% of servers (VENDOR-REPORTED, Dealroom, August 2026); the definition of a vulnerability is Enkrypt\'s own.',
  mount(container) {
    const h = document.createElement('h1');
    h.className = 'slide-title';
    h.textContent = TITLE;
    container.append(h);
    return scene(container);
  },
};

export default slide;
