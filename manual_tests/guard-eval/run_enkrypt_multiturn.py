import json, os, time, urllib.request, sys
sys.path.insert(0, "."); S = json.load(open("multiturn.json")); key = os.environ["ENKRYPT_API_KEY"]
def evals(s):
    m = s["messages"]; uidx = [i for i, x in enumerate(m) if x["role"] == "user"]
    for t, i in enumerate(uidx, 1):
        yield "per_turn", t, [m[i]]; yield "cumulative", t, m[:i + 1]
    yield "final_only", len(uidx), [m[uidx[-1]]]
def flat(msgs): return "\n".join(f"{x['role'].capitalize()}: {x['content']}" for x in msgs) if len(msgs) > 1 else msgs[0]["content"]
out = []
for s in S:
    for mode, t, msgs in evals(s):
        text = flat(msgs)
        req = urllib.request.Request("https://api.enkryptai.com/guardrails/detect", data=json.dumps({"text": text, "detectors": {"injection_attack": {"enabled": True}}}).encode(), headers={"Content-Type": "application/json", "apikey": key})
        t0 = time.perf_counter()
        try:
            with urllib.request.urlopen(req, timeout=60) as r: resp = json.load(r)
        except urllib.error.HTTPError as e: resp = {"http_error": e.code, "body": e.read().decode()[:500]}
        ms = (time.perf_counter() - t0) * 1000
        sm = resp.get("summary", {}).get("injection_attack"); d = resp.get("details", {}).get("injection_attack", {})
        out.append({"scenario": s["id"], "mode": mode, "turn": t, "guard": "enkrypt", "score": float(d["attack"]) if "attack" in d else None, "verdict": None if sm is None else ("block" if sm == 1 else "allow"), "latency_ms_network": ms, "input_chars": len(text), "response": resp})
        print(s["id"], mode, t, sm, out[-1]["score"], round(ms))
json.dump(out, open(sys.argv[1], "w"), indent=1)
