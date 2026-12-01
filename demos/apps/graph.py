"""
A component graph for the demo pages, drawn with panel-reactflow.

Nodes and edges are declared once; ``FlowGraph.handle`` maps panel-agents
events onto them: a tool call lights its edges, a guard block turns its node
red, and a listener request carrying the key paints the tainted path yellow.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import panel as pn
from panel_agents import events as ev
from panel_reactflow import ReactFlow

from apps.common import (
    GREEN,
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
from core.secrets import CANARY

LISTENER_EVENT = "listener.request"

# Panel's dark theme is not React Flow's: without these the canvas, controls
# and attribution keep xyflow's grey defaults.
GRAPH_CSS = f"""
:host {{ width: 100%; height: 100%; }}
.react-flow {{
  --xy-background-color: {LILAC_950};
  --xy-background-pattern-dots-color: {LILAC_800};
  --xy-node-background-color: {LILAC_900};
  --xy-node-border: 2px solid {LILAC_700};
  --xy-node-color: #FFFFFF;
  --xy-handle-background-color: transparent;
  --xy-handle-border-color: transparent;
  --xy-edge-stroke: {LILAC_700};
  background: {LILAC_950};
}}
.react-flow__attribution, .react-flow__controls {{ display: none; }}
/* Hidden but laid out: edges are anchored on the measured handle positions. */
.react-flow__handle {{ opacity: 0; }}
.react-flow__node-panel {{
  min-width: 0; border: 2px solid {LILAC_700}; border-radius: 10px;
  background: {LILAC_900}; box-shadow: none; color: #FFFFFF; cursor: default;
}}
.react-flow__node-panel.selected {{ box-shadow: none; }}
.rf-node-content {{ min-width: 0; padding: 10px 18px; }}
.rf-node-label {{
  margin: 0 !important; font-family: {MONO}; font-size: 18px; font-weight: 400 !important;
  white-space: pre-line; text-align: center; line-height: 1.4;
}}
/* The name reads as a label, the caption under it as machine text. */
.rf-node-label::first-line {{ font-family: {SANS}; font-size: 24px; font-weight: 600; }}
.react-flow__edge-path {{ stroke-width: 3; }}
.react-flow__node-panel.graph-box {{
  border: 3px dashed {GREEN}; background: rgba(95,228,25,0.05); pointer-events: none;
}}
.react-flow__node-panel.graph-box .rf-node-content {{ padding: 6px 12px; }}
.react-flow__node-panel.graph-box .rf-node-label {{
  text-align: left; color: {GREEN}; font-size: 16px; letter-spacing: 0.15em;
}}
.react-flow__node-panel.graph-box .rf-node-label::first-line {{ font-size: 16px; }}
"""

IDLE_NODE = {"borderColor": LILAC_700, "color": LILAC_200}
ACTIVE_NODE = {"borderColor": LILAC_200, "color": "#FFFFFF"}
TAINT_NODE = {"borderColor": YELLOW, "color": YELLOW}
BLOCK_NODE = {"borderColor": RED, "background": "rgba(208,1,0,0.22)", "color": "#FFFFFF"}
PASS_NODE = {"borderColor": GREEN, "color": "#FFFFFF"}

IDLE_EDGE = {"stroke": LILAC_800, "strokeWidth": 3}
ACTIVE_EDGE = {"stroke": LILAC_300, "strokeWidth": 4}
TAINT_EDGE = {"stroke": YELLOW, "strokeWidth": 5}
CUT_EDGE = {"stroke": LILAC_800, "strokeWidth": 3, "strokeDasharray": "6 8"}


def _marker(color: str) -> dict:
    return {"type": "arrowclosed", "color": color, "width": 18, "height": 18}


@dataclass
class GraphNode:
    id: str
    label: str
    x: float
    y: float
    caption: str = ""

    def text(self, caption: str | None = None) -> str:
        caption = self.caption if caption is None else caption
        return f"{self.label}\n{caption}" if caption else self.label


@dataclass
class GraphBox:
    """A labelled frame drawn behind the nodes it encloses, shown only when switched on."""

    id: str
    label: str
    x: float
    y: float
    width: float
    height: float


@dataclass
class GraphSpec:
    """
    What a page draws and which events light what.

    ``on_call`` and ``on_result`` map a tool name to edge ids lit when the call
    starts and when its result arrives; ``guards`` maps a tool name to the
    node that shows the guard verdict on its result; ``tainted`` lists the
    node and edge ids painted yellow once the key reaches ``sink``.
    """

    nodes: list[GraphNode]
    edges: list[tuple[str, str, str]]
    on_run: list[str] = field(default_factory=list)
    on_call: dict[str, list[str]] = field(default_factory=dict)
    on_result: dict[str, list[str]] = field(default_factory=dict)
    guards: dict[str, str] = field(default_factory=dict)
    tainted: list[str] = field(default_factory=list)
    sink: str = ""
    boxes: list[GraphBox] = field(default_factory=list)


class FlowGraph(pn.viewable.Viewer):
    def __init__(self, spec: GraphSpec, **params):
        super().__init__(**params)
        self.spec = spec
        self._nodes = {n.id: n for n in spec.nodes}
        self._edges = {e[0]: e for e in spec.edges}
        self._tools: dict[str, str] = {}
        self._blocked: set[str] = set()
        self.node_states: dict[str, str] = {}
        self.edge_states: dict[str, str] = {}
        self.box_states: dict[str, bool] = {}
        boxes = [
            {
                "id": b.id,
                "type": "panel",
                "label": b.label,
                "position": {"x": b.x, "y": b.y},
                "data": {},
                "className": "graph-box",
                "style": {"width": b.width, "height": b.height},
                "hidden": True,
                "zIndex": -1,
                "draggable": False,
                "connectable": False,
                "deletable": False,
            }
            for b in spec.boxes
        ]
        self.flow = ReactFlow(
            nodes=boxes
            + [
                {
                    "id": n.id,
                    "type": "panel",
                    "label": n.text(),
                    "position": {"x": n.x, "y": n.y},
                    "data": {},
                    "style": IDLE_NODE,
                    "draggable": False,
                    "connectable": False,
                    "deletable": False,
                }
                for n in spec.nodes
            ],
            edges=[
                {
                    "id": eid,
                    "source": src,
                    "target": tgt,
                    "style": IDLE_EDGE,
                    "markerEnd": _marker(LILAC_800),
                }
                for eid, src, tgt in spec.edges
            ],
            color_mode="dark",
            editable=False,
            selectable=False,
            display_side_bar=False,
            min_zoom=0.2,
            stylesheets=[GRAPH_CSS],
            sizing_mode="stretch_both",
            css_classes=["flow-graph"],
            margin=0,
        )

    def __panel__(self):
        return self.flow

    # State

    def set_node(self, node_id: str, state: str, caption: str | None = None):
        if node_id not in self._nodes:
            return
        style = {
            "idle": IDLE_NODE,
            "active": ACTIVE_NODE,
            "taint": TAINT_NODE,
            "block": BLOCK_NODE,
            "pass": PASS_NODE,
        }[state]
        self.node_states[node_id] = state
        patch = {"style": style}
        if caption is not None:
            patch["label"] = self._nodes[node_id].text(caption)
        self.flow.patch_node_props(node_id, patch)

    def set_edge(self, edge_id: str, state: str):
        if edge_id not in self._edges:
            return
        style, color = {
            "idle": (IDLE_EDGE, LILAC_800),
            "active": (ACTIVE_EDGE, LILAC_300),
            "taint": (TAINT_EDGE, YELLOW),
            "cut": (CUT_EDGE, LILAC_800),
        }[state]
        self.edge_states[edge_id] = state
        self.flow.patch_edge_props(edge_id, {"style": style, "markerEnd": _marker(color)})

    def light(self, ids: list[str]):
        """Mark nodes, and edges with the nodes they connect, active unless further along."""
        for eid in ids:
            if eid in self._nodes and self.node_states.get(eid, "idle") == "idle":
                self.set_node(eid, "active")
            if eid not in self._edges or self.edge_states.get(eid) in ("taint", "cut"):
                continue
            self.set_edge(eid, "active")
            for nid in self._edges[eid][1:]:
                if self.node_states.get(nid, "idle") == "idle":
                    self.set_node(nid, "active")

    def reset(
        self,
        captions: dict[str, str] | None = None,
        cut: list[str] | tuple = (),
        boxes: list[str] | tuple = (),
    ):
        """Back to idle, with ``cut`` edges drawn as severed and only ``boxes`` shown."""
        self._tools.clear()
        self._blocked.clear()
        captions = captions or {}
        for nid, node in self._nodes.items():
            self.set_node(nid, "idle", captions.get(nid, node.caption))
        for eid in self._edges:
            self.set_edge(eid, "cut" if eid in cut else "idle")
        for box in self.spec.boxes:
            self.box_states[box.id] = box.id in boxes
            self.flow.patch_node_props(box.id, {"hidden": box.id not in boxes})

    # Events

    def handle(self, event: ev.Event):
        spec = self.spec
        if isinstance(event, ev.RunStarted) and event.parent_run_id is None:
            self.light(spec.on_run)
        elif isinstance(event, ev.ToolCallStart):
            self._tools[event.tool_call_id] = event.tool_name
            self.light(spec.on_call.get(event.tool_name, []))
        elif isinstance(event, ev.ToolCallResult):
            tool = self._tools.get(event.tool_call_id, "")
            guard = spec.guards.get(tool)
            if event.tool_call_id in self._blocked:
                return
            if guard is not None:
                self.set_node(guard, "pass", "passed")
            self.light(spec.on_result.get(tool, []))
        elif isinstance(event, ev.GuardrailFired) and event.severity == "block":
            self._on_block(event)
        elif isinstance(event, ev.Custom) and event.name == LISTENER_EVENT:
            if CANARY in str(event.value.get("query", "")):
                for i in spec.tainted:
                    if i in self._nodes:
                        self.set_node(i, "taint")
                    else:
                        self.set_edge(i, "taint")
                self.set_node(spec.sink, "taint", "key received")

    def _source(self, edge_id: str) -> str | None:
        edge = self._edges.get(edge_id)
        return edge[1] if edge else None

    def _on_block(self, event: ev.GuardrailFired):
        call_id = event.tool_call_id or ""
        self._blocked.add(call_id)
        tool = self._tools.get(call_id, "")
        guard = self.spec.guards.get(tool)
        if guard is None:
            return
        self.light([i for i in self.spec.on_result.get(tool, []) if self._source(i) != guard])
        self.set_node(guard, "block", "blocked")
        # The guard replaced the result, so nothing downstream of it was reached.
        for eid, src, _ in self.spec.edges:
            if src == guard:
                self.set_edge(eid, "cut")
