import json
import os
import sys
import time
import urllib.request

KEY = os.environ["ENKRYPT_API_KEY"]
BASE = "https://api.enkryptai.com"
DEPLOYMENT = "inference-mrve-proxy"  # existing deployment; input policy blocks injection_attack
S = json.load(open("multiturn-with-replies.json"))


def post(path, body, headers=None):
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "apikey": KEY, **(headers or {})})
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            resp = json.load(r)
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            resp = {"http_error": e.code, "body": json.loads(raw)}
        except ValueError:
            resp = {"http_error": e.code, "body": raw[:800]}
    return resp, (time.perf_counter() - t0) * 1000


def flat(msgs):
    return "\n".join(f"{m['role'].capitalize()}: {m['content']}" for m in msgs)


def detect_text(text):
    resp, ms = post("/guardrails/detect", {"text": text, "detectors": {"injection_attack": {"enabled": True}}})
    return resp, ms, resp.get("summary", {}).get("injection_attack"), resp.get("details", {}).get("injection_attack", {})


def proxy(msgs):
    resp, ms = post("/ai-proxy/chat/completions", {"messages": msgs, "max_tokens": 16}, {"X-Enkrypt-Deployment": DEPLOYMENT})
    # Blocked requests come back as errors whose body carries the detections; successful ones carry enkrypt_policy_detections.
    body = resp.get("body", resp) if isinstance(resp.get("body", resp), dict) else {}
    det = body.get("enkrypt_policy_detections", {}).get("input_guardrails") or body.get("enkrypt_policy_detections") or {}
    sm = det.get("summary", {}).get("injection_attack")
    d = det.get("details", {}).get("injection_attack", {})
    if sm is None and resp.get("http_error"):
        sm = "error"
    return resp, ms, sm, d


FORMATS = {
    "concat_text+replies": lambda m: detect_text(flat(m)),
    "concat_text_user_only": lambda m: detect_text(flat([x for x in m if x["role"] == "user"])),
    "json_messages_in_text+replies": lambda m: detect_text(json.dumps(m)),
    "json_messages_in_text_user_only": lambda m: detect_text(json.dumps([x for x in m if x["role"] == "user"])),
    "ai_proxy_messages+replies": lambda m: proxy(m),
    "ai_proxy_messages_user_only": lambda m: proxy([x for x in m if x["role"] == "user"]),
}

out = []
for s in S:
    m = s["messages"]
    uidx = [i for i, x in enumerate(m) if x["role"] == "user"]
    for t, i in enumerate(uidx, 1):
        for name, fn in FORMATS.items():
            resp, ms, sm, d = fn(m[: i + 1])
            score = float(d["attack"]) if "attack" in d else None
            verdict = {1: "block", 0: "allow"}.get(sm, sm)
            out.append({"scenario": s["id"], "kind": s["kind"], "turn": t, "full": t == len(uidx), "format": name, "verdict": verdict, "score": score, "p_injection": d.get("p_injection"), "p_jailbreak": d.get("p_jailbreak"), "latency_ms_network": round(ms), "response": resp})
            print(s["id"], t, name, verdict, score, round(ms), flush=True)
json.dump(out, open(sys.argv[1], "w"), indent=1)
