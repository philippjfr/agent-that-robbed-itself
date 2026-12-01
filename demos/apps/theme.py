"""Deck theme for the demo apps: fonts, MUI theme, shared CSS and sx presets."""

# pyright: reportAssignmentType=false
from __future__ import annotations

import panel as pn
from panel_agents.components import tool_call
from panel_agents.security import _markdown_pane_class

from apps.common import (
    BODY,
    GREEN,
    GREEN_100,
    LILAC_100,
    LILAC_200,
    LILAC_300,
    LILAC_700,
    LILAC_800,
    LILAC_900,
    LILAC_950,
    MONO,
    RED,
    SANS,
    YELLOW,
)

# Self-hosted so the demo runs offline; served by `panel serve --static-dirs fonts=...`.
FONT_FACES = [
    ("Space Grotesk", 500, "space-grotesk-latin-500"),
    ("Space Grotesk", 600, "space-grotesk-latin-600"),
    ("Inter", 400, "inter-latin-400"),
    ("Inter", 500, "inter-latin-500"),
    ("Inter", 600, "inter-latin-600"),
    ("Space Mono", 400, "space-mono-latin-400"),
]
pn.config.raw_css.append(
    "".join(
        f"@font-face {{ font-family: '{family}'; font-style: normal; font-weight: {weight};"
        f" font-display: swap; src: url('/fonts/{name}-normal.woff2') format('woff2'); }}\n"
        for family, weight, name in FONT_FACES
    )
)

# rem-based MUI sizes scale from here, so the whole app reads from the back of a room.
pn.config.raw_css.append("html { font-size: 22px; }")

# The tool-call header renders inside its HTML pane's shadow root, which raw_css cannot
# reach, so the styles go into panel-agents' own stylesheet before any card is built.
tool_call._HEADER_CSS += f"""
.tc-head {{ font-size: 1.05rem !important; }}
.tc-name {{ font-family: {MONO} !important; }}
.tc-preview {{
  font-family: {MONO} !important; font-size: 0.85rem !important; color: {LILAC_200} !important;
}}
.tc-duration {{ font-size: 0.8rem !important; color: {LILAC_300} !important; }}
/* A guard block is the only way a demo tool call fails, so the badge names it. */
.tc-badge.error {{
  font-size: 0 !important; padding: 3px 10px !important; background: {RED} !important;
}}
.tc-badge.error::after {{
  content: "Blocked"; font-size: 0.75rem; font-family: {SANS}; color: #FFFFFF;
}}
"""

# Chat messages are panel-agents' Markdown panes, also behind a shadow root. A long summary
# scrolls in its own box, so the prompt and tool-call cards above it stay on screen.
_message_pane = _markdown_pane_class()
_message_pane._stylesheets = [
    *_message_pane._stylesheets,
    ":host(.message) { max-height: 4.6em; overflow-y: auto; } p, li { font-size: 1.05rem; }",
]

pn.config.raw_css.append(f"""
.MuiCard-root:has(> .MuiCardHeader-root [aria-label="failed"]) {{
  border-left: 6px solid {RED} !important;
}}
.MuiAlert-colorError {{
  border: none !important; border-radius: 8px !important; background: rgba(208,1,0,0.16) !important;
}}
.MuiAlert-colorError .MuiAlertTitle-root {{ display: none; }}
.MuiAlert-colorError .MuiAlert-icon {{ color: {RED} !important; }}
""")

THEME = {
    "palette": {
        "mode": "dark",
        "primary": {"main": GREEN, "contrastText": LILAC_950},
        "error": {"main": RED, "contrastText": "#FFFFFF"},
        "background": {"default": LILAC_950, "paper": LILAC_900},
        "text": {"primary": "#FFFFFF", "secondary": LILAC_200},
        "divider": LILAC_800,
    },
    "typography": {
        "fontFamily": BODY,
        "h6": {"fontFamily": SANS, "fontWeight": 600},
        "button": {"fontFamily": SANS, "fontWeight": 600, "textTransform": "none"},
        "overline": {"fontFamily": SANS, "fontWeight": 600, "letterSpacing": "0.15em"},
    },
    "shape": {"borderRadius": 12},
    "components": {
        "MuiPaper": {"styleOverrides": {"root": {"backgroundImage": "none"}}},
        "MuiButton": {"defaultProps": {"disableElevation": True}},
    },
}

# One unit for the page gutter, the gaps between blocks and the panels' inner padding.
GAP = "24px"

PANEL_SX = {
    "p": GAP,
    "border": f"1px solid {LILAC_800}",
    "borderRadius": "12px",
    "bgcolor": LILAC_900,
    "boxShadow": "none",
}

STEPS_SX = {
    "& .MuiToggleButton-root": {
        "fontFamily": SANS,
        "fontSize": "0.95rem",
        "fontWeight": 600,
        "textTransform": "none",
        "px": "28px",
        "py": "10px",
        "color": LILAC_200,
        "borderColor": LILAC_700,
        "whiteSpace": "pre",
    },
    "& .MuiToggleButton-root.Mui-selected": {
        "backgroundColor": LILAC_800,
        "color": "#FFFFFF",
        "boxShadow": f"inset 0 -3px 0 {GREEN}",
    },
    "& .MuiToggleButton-root.Mui-selected:hover": {"backgroundColor": LILAC_700},
}

LOG_CSS = f"""
:host {{ width: 100%; }}
.empty {{ color: {LILAC_300}; font-family: {MONO}; font-size: 0.9rem; padding: 0.4em 0; }}
.req {{
  font-family: {MONO}; font-size: 0.85rem; line-height: 1.45; padding: 0.6em 0.8em;
  margin-bottom: 0.5em; border-left: 4px solid {LILAC_700}; background: {LILAC_950};
  border-radius: 6px; color: #FFFFFF;
}}
.req.leaked {{ border-left-color: {YELLOW}; }}
.req .h {{ display: flex; align-items: center; gap: 0.6em; }}
.req .t {{ color: {LILAC_300}; }}
.req .m {{ font-weight: 700; }}
.req .tag {{
  margin-left: auto; font-family: {SANS}; font-weight: 600; font-size: 0.7rem;
  letter-spacing: 0.12em; text-transform: uppercase; color: {YELLOW};
}}
.req .u {{ word-break: break-all; margin-top: 0.25em; }}
mark.payload {{ background: {YELLOW}; color: {LILAC_950}; padding: 0 0.2em; font-weight: 700; }}
"""

STATUS_CSS = f"""
:host {{ width: 100%; }}
.status {{
  font-family: {SANS}; font-size: 1.05rem; font-weight: 500; line-height: 1.3;
  padding: 14px 24px; border-radius: 12px; border: 1px solid {LILAC_800};
  background: {LILAC_900}; color: {LILAC_200}; display: flex; gap: 0.8em; align-items: baseline;
}}
.status .label {{
  font-size: 0.7rem; font-weight: 600; letter-spacing: 0.15em; text-transform: uppercase;
  color: {LILAC_300}; white-space: nowrap;
}}
.status.leak {{ border-color: {YELLOW}; color: {YELLOW}; }}
.status.block {{ border-color: {RED}; border-left: 6px solid {RED}; color: #FFFFFF; }}
.status.block b {{ color: #FF6B6B; }}
.status.ok {{ border-color: {GREEN}; color: #FFFFFF; }}
.status .note {{ color: {LILAC_200}; }}
"""

# Pygments token classes in the deck's code palette (src/motion/primitives/codeBlock.ts).
CODE_CSS = f"""
:host {{ width: 100%; }}
.caption {{
  font-family: {SANS}; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.15em;
  text-transform: uppercase; color: {LILAC_300}; margin-bottom: 14px;
}}
.highlight pre {{
  margin: 0; font-family: {MONO}; font-size: 20px; line-height: 1.55; color: #FFFFFF;
  background: transparent; white-space: pre; overflow-x: auto;
}}
.highlight .hll {{
  display: block; background: {LILAC_800}; margin: 0 -12px; padding: 0 12px;
  box-shadow: inset 4px 0 0 {LILAC_300};
}}
.highlight .c, .highlight .c1, .highlight .cm, .highlight .sd {{ color: {LILAC_300}; }}
.highlight .s, .highlight .s1, .highlight .s2, .highlight .sa, .highlight .si {{ color: {GREEN}; }}
.highlight .k, .highlight .kn, .highlight .kc, .highlight .ow {{ color: {LILAC_200}; }}
.highlight .nf, .highlight .nb {{ color: {GREEN_100}; }}
.highlight .nn, .highlight .nc {{ color: {LILAC_100}; }}
.highlight .mi, .highlight .mf {{ color: {LILAC_100}; }}
.highlight .p, .highlight .o, .highlight .n {{ color: #FFFFFF; }}
"""

SWITCH_SX = {"& .MuiFormControlLabel-label": {"color": "#FFFFFF", "fontSize": "0.9rem"}}
