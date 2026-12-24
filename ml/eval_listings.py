"""PetCut on real PetFinder.my listing photos it never saw: does it find the animal, and does it tell cats from dogs?
Uses the features saved by prep_competition.py and the thresholds the site runs. The outline itself cannot be scored here: nobody drew one.
"""

import json
from pathlib import Path
import numpy as np, pandas as pd, torch
from prep_competition import DATA as D
from train_petcut import WEIGHTS, PetCut

HERE = Path(__file__).parent
net = PetCut().eval()
net.load_state_dict(torch.load(WEIGHTS, map_location="cpu", weights_only=True))
A = np.load(D / "adopt_f.npz")
with torch.no_grad():
    p = net.species(torch.tensor(A["g"])).softmax(1).numpy()  # cat, dog, no pet
gate = json.load(open(HERE.parent / "web/models/petcut.json"))["none"]
q = pd.DataFrame(dict(PetID=[n.split("/")[-1].rsplit("-", 1)[0] for n in A["names"]], cat=p[:, 0], dog=p[:, 1], none=p[:, 2]))
q = q.merge(pd.read_csv(D / "adoption.csv", usecols=["PetID", "Type"]), on="PetID")
ok = q.none <= gate
right = (q.dog > q.cat) == (q.Type == 1)
M = dict(
    n=len(q),
    refused=float((~ok).mean()),
    species=float(right[ok].mean()),
    cats=float(right[ok & (q.Type == 2)].mean()),
    dogs=float(right[ok & (q.Type == 1)].mean()),
)
json.dump(M, open(HERE / "listings_metrics.json", "w"), indent=1)
print(M)
