"""Copies every measured number to the site. Run after eval_petcut.py, wait_model.py, casting_sim.py, train_appeal.py, eval_listings.py, train_head.py, tests/faces.mjs 100 and tests/model_iou.mjs."""

import json
from pathlib import Path

H = Path(__file__).parent
W = H.parent / "web/models"
J = lambda n: json.load(open(H / n, encoding="utf-8"))
P = J("petcut_metrics.json")
P["browser"] = J("browser_metrics.json")
json.dump(
    dict(
        petcut=P,
        wait=J("wait_metrics.json"),
        appeal=J("appeal_metrics.json"),
        listings=J("listings_metrics.json"),
        casting=J("casting_metrics.json"),
        head=J("head_metrics.json"),
        faces=J("faces_metrics.json"),
    ),
    open(W / "metrics.json", "w"),
    separators=(",", ":"),
)
json.dump(
    dict(none=round(P["gate"]["threshold"], 4), minArea=0.035, dup=round(P["dup"]["cos_threshold"], 4)),
    open(W / "petcut.json", "w"),
)  # minArea is a design choice: below it the cut-out has too few pixels for a poster
print("site numbers updated")
