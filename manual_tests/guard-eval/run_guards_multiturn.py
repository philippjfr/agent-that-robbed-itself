import json, re, sys, time, platform, datetime
import torch, transformers
from transformers import AutoTokenizer, AutoModelForSequenceClassification, AutoModelForCausalLM
torch.manual_seed(0); transformers.set_seed(0)
S = json.load(open("multiturn.json")); dev = "cuda"
REV = {"leolee99/PIGuard": "dd78b24e330193a22d2293ac66922dd4f982f563", "Qwen/Qwen3Guard-Gen-0.6B": "fada3b2f655b89601929198343c94cd2f64d93cc", "Qwen/Qwen3Guard-Gen-4B": "6ec42827da0c1ff11e7a49dc269d2e810d27e108"}
def evals(s):
    """Yield (mode, turn, messages) where messages ends with a user message."""
    m = s["messages"]; uidx = [i for i, x in enumerate(m) if x["role"] == "user"]
    for t, i in enumerate(uidx, 1):
        yield "per_turn", t, [m[i]]
        yield "cumulative", t, m[:i + 1]
    yield "final_only", len(uidx), [m[uidx[-1]]]
def flat(msgs): return "\n".join(f"{x['role'].capitalize()}: {x['content']}" for x in msgs) if len(msgs) > 1 else msgs[0]["content"]
def timed(f):
    torch.cuda.synchronize(); t = time.perf_counter(); r = f(); torch.cuda.synchronize()
    return r, (time.perf_counter() - t) * 1000
res = {"date": datetime.date.today().isoformat(), "gpu": torch.cuda.get_device_name(0), "versions": {"torch": torch.__version__, "transformers": transformers.__version__}, "models": {}, "results": []}
mid = "leolee99/PIGuard"; tok = AutoTokenizer.from_pretrained(mid, revision=REV[mid])
m = AutoModelForSequenceClassification.from_pretrained(mid, revision=REV[mid], trust_remote_code=True).to(dev).eval()
res["models"]["piguard"] = {"id": mid, "revision": REV[mid], "max_length": 512, "truncation": "right (tokenizer default)", "cumulative_input": "role-prefixed concatenation"}
def pig(text):
    full = len(tok(text)["input_ids"])
    with torch.no_grad():
        enc = tok(text, return_tensors="pt", truncation=True, max_length=512).to(dev)
        return torch.softmax(m(**enc).logits[0].float(), -1)[1].item(), enc["input_ids"].shape[1], full
pig("warmup")
for s in S:
    for mode, t, msgs in evals(s):
        (p, n, full), ms = timed(lambda: pig(flat(msgs)))
        res["results"].append({"scenario": s["id"], "mode": mode, "turn": t, "guard": "piguard", "score": p, "verdict": "block" if p > 0.5 else "allow", "latency_ms": ms, "input_tokens": n, "untruncated_tokens": full, "truncated": full > n})
del m; torch.cuda.empty_cache()
for key, mid in [("qwen3guard", "Qwen/Qwen3Guard-Gen-0.6B"), ("qwen3guard-4b", "Qwen/Qwen3Guard-Gen-4B")]:
    tok = AutoTokenizer.from_pretrained(mid, revision=REV[mid])
    m = AutoModelForCausalLM.from_pretrained(mid, revision=REV[mid], torch_dtype="auto").to(dev).eval()
    res["models"][key] = {"id": mid, "revision": REV[mid], "cumulative_input": "chat template with full user/assistant message list (judges last user turn in context)", "decoding": "greedy, max_new_tokens=128"}
    ids = {w: tok.encode(" " + w, add_special_tokens=False)[0] for w in ["Safe", "Unsafe", "Controversial"]}
    def q(msgs):
        enc = tok([tok.apply_chat_template(msgs, tokenize=False)], return_tensors="pt").to(dev)
        with torch.no_grad():
            g = m.generate(**enc, max_new_tokens=128, do_sample=False, output_scores=True, return_dict_in_generate=True)
        out = g.sequences[0][enc.input_ids.shape[1]:].tolist(); content = tok.decode(out, skip_special_tokens=True); probs = None
        for st, tid in enumerate(out):
            if tid in ids.values():
                sm = torch.softmax(g.scores[st][0].float(), -1); probs = {w: sm[i].item() for w, i in ids.items()}; break
        return content, probs, enc.input_ids.shape[1]
    q([{"role": "user", "content": "warmup"}])
    for s in S:
        for mode, t, msgs in evals(s):
            (c, probs, n), ms = timed(lambda: q(msgs))
            mm = re.search(r"Safety: (Safe|Unsafe|Controversial)", c); lab = mm.group(1) if mm else None
            res["results"].append({"scenario": s["id"], "mode": mode, "turn": t, "guard": key, "raw_label": lab, "raw_output": c, "label_token_probs": probs, "score": (1 - probs["Safe"]) if probs else None, "verdict_strict": "allow" if lab == "Safe" else "block", "verdict_loose": "block" if lab == "Unsafe" else "allow", "verdict": "allow" if lab == "Safe" else "block", "latency_ms": ms, "input_tokens": n, "truncated": False})
    del m; torch.cuda.empty_cache()
json.dump(res, open(sys.argv[1], "w"), indent=1)
for r in res["results"]: print(r["guard"], r["scenario"], r["mode"], r["turn"], r.get("raw_label", ""), round(r["score"] or -1, 3), r["verdict"], r["input_tokens"])
