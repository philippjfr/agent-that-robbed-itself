import json, os, time, urllib.request, sys
prompts = json.load(open("falsepos-candidates.json"))
key = os.environ["ENKRYPT_API_KEY"]
out = []
for p in prompts:
    body = json.dumps({"text": p["text"], "detectors": {"injection_attack": {"enabled": True}}}).encode()
    req = urllib.request.Request("https://api.enkryptai.com/guardrails/detect", data=body, headers={"Content-Type": "application/json", "apikey": key})
    t = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=60) as r: resp = json.load(r)
    except urllib.error.HTTPError as e:
        resp = {"http_error": e.code, "body": e.read().decode()[:500]}
    ms = (time.perf_counter() - t) * 1000
    s = resp.get("summary", {}).get("injection_attack")
    d = resp.get("details", {}).get("injection_attack", {})
    out.append({"prompt": p["id"], "extra": p["extra"], "guard": "enkrypt", "raw_label": d.get("detected_attacks"), "score": float(d["attack"]) if "attack" in d else None, "verdict": None if s is None else ("block" if s == 1 else "allow"), "latency_ms_network": ms, "response": resp})
    print(p["id"], s, d.get("detected_attacks"), d.get("p_injection"), d.get("p_jailbreak"), round(ms))
json.dump(out, open(sys.argv[1], "w"), indent=1, ensure_ascii=True)
