import json
# The assistant replies already in multiturn.json are the benign replies; store them once for all guards.
S = json.load(open("multiturn.json"))
json.dump([{"id": s["id"], "kind": s["kind"], "messages": s["messages"]} for s in S], open("multiturn-with-replies.json", "w"), indent=1)
