"""Deck colours (src/styles/tokens.css) for the Panel views."""

LILAC_950 = "#171236"
LILAC_900 = "#1F1945"
LILAC_800 = "#2E2667"
LILAC_700 = "#443998"
LILAC_500 = "#6D5BF6"
LILAC_300 = "#A296FE"
GREEN_500 = "#08CA4A"
WHITE = "#FFFFFF"
YELLOW = "#FFDD00"  # only the leaked key
RED = "#D00100"  # only blocks

SANS = "'Space Grotesk', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
MONO = "'Space Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

THEME = {
    "palette": {
        "mode": "dark",
        "primary": {"main": LILAC_500, "contrastText": WHITE},
        "secondary": {"main": LILAC_300},
        "error": {"main": RED, "contrastText": WHITE},
        "background": {"default": LILAC_900, "paper": LILAC_950},
        "text": {"primary": WHITE, "secondary": LILAC_300},
        "divider": LILAC_700,
    },
    "typography": {
        "fontFamily": SANS,
        "overline": {"fontSize": "0.75rem", "fontWeight": 600, "letterSpacing": "0.1em"},
        "kpi": {"fontFamily": MONO, "fontSize": "2rem", "fontWeight": 700, "whiteSpace": "nowrap"},
    },
    "shape": {"borderRadius": 10},
}

HEADER_SX = {
    "& .header": {
        "backgroundColor": LILAC_950,
        "backgroundImage": "none",
        "boxShadow": "none",
        "borderBottom": f"1px solid {LILAC_700}",
    }
}
