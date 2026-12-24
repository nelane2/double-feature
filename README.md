# Double Feature

Live demo: https://double-feature-pets.pages.dev/

**Your pet gets a movie trailer. Your ticket helps pay a rescue's vet bill.**
Entry for the Kaggle hackathon *PetFinder.my - AI Fur Good*. Payments, sponsors and rescue profiles in the demo are simulated.

![The studio, a scene from each movie, and the curtain call that comes with a ticket](docs/overview.jpg)

## The problem

A donate button only asks. And when people choose who to help, the most appealing animals win. A plain dog that has waited since last year gets the least money, although its bill is no smaller.

## What we built

1. An owner drops in a photo. Two small networks on the phone cut out the pet and find its head. The photo is never uploaded.
2. A rule casts a rescue as co-star, by its chance of a long wait, how well its trailers sell, and how much is left on its vet bill.
3. The browser draws and films a trailer of about 20 seconds with music. Making it costs RM 0.
4. The free version ends with a sponsor's card. A ticket (RM 9.90) adds an extra scene, HD and posters: RM 8.75 goes to the vet bill, RM 1.00 to PetFinder.my, RM 0.15 to the payment fee.

## What we measured

| Question | Result | How |
|---|---|---|
| How clean is the cut-out? | 96.6% overlap with hand-drawn outlines (96.3% if refused photos count as zero) | All 3,669 official Oxford test photos, in the real browser code |
| Does it find the head? | 98% of 100 held-out photos | Predicted centre inside the hand-drawn head box |
| Are faces visible in the movies? | 98.8% of the hand-drawn head box on average | 6,400 frames of all four movies |
| Can it tell who waits long for a home? | AUC 0.714, against 0.708 for logistic regression with the same facts and 0.643 for age alone | 14,993 PetFinder.my listings, always tested on rescuers it had never seen |
| Which photo will get the most looks? | 69% of photo pairs in the right order when their real scores are 20 or more points apart (guessing: 50%). Rank correlation 0.35 | 2,005 photos set aside before any setting was compared, scored once |
| Do animals with plain photos wait longer? | Yes: 35% of the fifth with the lowest photo scores were still listed after 100 days, 12% of the highest fifth | 10,035 listings of single animals whose photo was not used in training |
| Does it work on PetFinder.my photos? | Finds the animal in 98.8% and tells cats from dogs in 94.8% (cats 90%, dogs 99%). The outline could not be scored | 14,652 first photos of listings |
| Does the casting rule help them? | At launch size, bills of animals that really waited over 100 days stay open 210 days in the first year, against 218 with “smallest bill first” and 251 if visitors pick. By the end of the year 31% of them are paid, against 25% and 7%. On a busy site: 42, 53 and 116 days | Simulated year on real listings (risk, photo score and outcome of the same animals), 400 runs at launch size and 60 for a busy site; standard errors of the differences are at most 2 days |
| What does that cost? | At launch 45% less money than letting visitors pick (14% on a busy site), about two paid bills fewer a year than “smallest bill first”, and large bills wait longest | Same simulation |
| How much is it in money? | Little at launch: about RM 1,170 for vets in the first year with 1,000 trailers a month, enough for about 6 of 29 bills. A busy site with 1,500 trailers a day would raise about RM 54,000 | Same simulation, tickets only, at our guessed 1.4% share of buyers |
| What if the link between looks and waiting is stronger than measured? | The lead over “smallest bill first” shrinks from 8 to 6 days at launch, and from 11 to 8 on a busy site | Correlation of -0.45 in place of the measured -0.18 |
| What if only 0.7% buy? | The lead over “smallest bill first” shrinks to 3 days (give or take 2) | 400 simulated years at launch size |
| Does the model behind the risk matter? | Hardly. Bills of long waiters stay open 210 days with the trees and with logistic regression, 214 with age alone, 222 without any risk score | Same simulation |
| What can a bot win? | With 10,000 fake trailers a day, the cheater’s bill is paid 17 days earlier. If the most watched animal went first, it would be 225 days | 400 simulated years at launch size |
| Will people buy? | **Not known yet.** We guess 1.4% and show the whole range | Needs real visitors |

The page “Behind the scenes” on the site has the full tables and the limits.

## What is where

Everything runs in the visitor's browser: photo models, casting, drawing, music and recording. The site is static files.

| Path | What |
|---|---|
| `web/` | The site. No build step. `node tools/server.mjs` then http://localhost:8420 |
| `web/js/app.js` | Start-up and routing |
| `web/js/studio.js`, `tickets.js`, `showing.js`, `rescuers.js`, `sponsors.js`, `how.js` | One module per page, and the ticket window |
| `web/js/shared.js`, `dom.js` | State and helpers the pages share |
| `web/js/model.js` | PetCut: cut-out, cat/dog/no-pet gate, photo fingerprint, photo score. HeadNet: where the head is (ONNX Runtime Web) |
| `web/js/casting.js` | Casting index (with a random draw of the sales rate) and the long-wait model |
| `web/js/engine.js`, `genres/`, `score.js` | Trailer timeline, four movies, synthesised music |
| `web/js/i18n.js`, `ms.js` | Bahasa Melayu: page, messages and all movie scripts |
| `web/js/store.js` | Simulated ledger, whole sen, browser only |
| `ml/train_petcut.py`, `eval_petcut.py` | Train; score once on the official Oxford test split; export |
| `ml/train_head.py` | HeadNet: trains on the Oxford head boxes, scores on 369 photos kept aside |
| `ml/gap_labels.py` | Scores the rule that tells a collar from a real gap. Labels were set by eye by the AI assistant, on training photos only |
| `ml/prep_competition.py` | Reads the competition archive; keeps tables and photo features outside the project |
| `ml/wait_model.py` | Long-wait model, cross-validated by rescuer. Animal facts only |
| `ml/train_appeal.py` | Photo score as one more layer on PetCut, and what it says about waiting |
| `ml/eval_listings.py` | PetCut on real listing photos |
| `ml/casting_sim.py` | Casting rules compared in a simulated year |
| `tools/make_cast.mjs`, `frames.mjs` | Build demo cast; contact sheets of a genre |
| `tools/share_pages.mjs` | One small page and picture per animal, so links in chats have a preview |
| `models/` | Weights to keep training: PetCut and HeadNet (PyTorch), the wait model (LightGBM). See `docs/MODELS.md` |
| `notebook/` | The script that writes and runs the Kaggle notebook. The notebook itself is on Kaggle only, because it shows example photos |
| `docs/WRITEUP.md`, `docs/PLAN.en.md` | Text of the entry; plan |
| `tools/film/` | The contest film, drawn frame by frame with the site's own engine and models and cut to the beat. The song and the effects are licensed from Epidemic Sound and are not in this repository |
| `tools/gallery.mjs` | The cover and pictures for the entry, from the running site |
| `ml/build_site.py` | Copies every measured number to the site |
| `tests/unit.test.mjs` | Money, casting and model parity: `node --test tests/unit.test.mjs` |
| `tests/e2e.mjs` | The whole site in Edge: `node tests/e2e.mjs` |
| `tests/e2e_edges.mjs` | Lost files, two tabs, blocked storage, 320 px screens, partner posters: `node tests/e2e_edges.mjs` |
| `tests/malay.mjs` | Walks the site in Malay and fails on any English sentence: `node tests/malay.mjs` |
| `tests/faces.mjs` | How much of each hand-drawn head box is visible, twice per shot, in all movies: `node tests/faces.mjs 100` |
| `tests/model_iou.mjs` | The shipped cut-out in the browser on all 3,669 official test photos |

## Rebuild the numbers

Put the data in one folder and point `DF_DATA` at it (default `~/.cache/double-feature`): `pets/images`, `pets/annotations`, `weights/`, and `npm/` with `playwright-core`. Point `DF_ZIP` at `petfinder-ai-fur-good.zip` from the competition page. It is read without unpacking.
`eval_petcut.py` writes a fresh `petcut.onnx`, so run `train_appeal.py` after it: that adds the photo score to the network.

```
pip install -r ml/requirements.txt
python ml/train_petcut.py
python ml/eval_petcut.py
python ml/train_head.py
python ml/prep_competition.py paw
python ml/prep_competition.py adopt
python ml/prep_competition.py more
python ml/wait_model.py
python ml/train_appeal.py
python ml/eval_listings.py
python ml/casting_sim.py launch & python ml/casting_sim.py full & wait
python ml/casting_sim.py merge
node tools/make_cast.mjs
node tools/share_pages.mjs
node tests/model_iou.mjs
node tests/faces.mjs 100
python ml/build_site.py
```

## Before publishing

Run `SITE=https://your.address/ node tools/share_pages.mjs`. Chat apps only show a preview picture if the page names its full address.

## Known limits

- It is too slow for emergencies. A reviewer can mark a bill as urgent, which puts it first in line for 14 days. The simulation has no urgent cases.
- Tested in Edge on Windows, including phone-sized windows. Not tried yet on a real phone, or in Safari or Firefox.
- Most of the help for long waiters comes from the risk score. The learned sales rate mainly brings in more money.
- The network and its thresholds were set without the test photos. The later repair step for collars and gaps in `web/js/model.js` was adjusted while watching demo animals and test overlap; that added less than half a point. The figure above is for the shipped code. The last cleaning step removes background colour from the edge; it makes the picture better and does not change the overlap.
- A match of two photos means "a person should look". Different animals of one breed are flagged in about 1 of 326 pairs. New photos of the same animal were not tested.
- The photo score is a hint. Below 6 points of difference it is right only 54% of the time, so the site calls that a tie. In 1,333 listings with several photos, the one the rescuer put first beat the others 53% of the time, so we cannot show that it picks well among photos of one animal.
- No native speaker has checked the Malay text yet. It was written with AI help.
- One free trailer per visitor and day counts. The demo checks this in the browser only, where it can be reset.
- “Repeat every month” is a stored choice in the demo. Nothing is charged later.
- Side-on pets that look to the right are mirrored in shots with two animals, so the co-star does not cover the face.
- The price ranges a reviewer sees are our own rough guide, not clinic data.
- PetCut was trained on 90% of the photos that carry head boxes, so cut-outs in the face check are slightly better than for a new photo. HeadNet never saw those 369 photos.
- The casting comparison is a simulation. Waits are counted to the end of the year, also for bills still open. The effect of looks on sales is an assumption.
- The ledger is in the browser. A launch needs a server ledger and a real payment provider.

## Data and licences

- Oxford-IIIT Pet Dataset (Parkhi, Vedaldi, Zisserman, Jawahar), CC BY-SA 4.0: training photos and demo animals, modified (cut out). Names and stories are invented.
- PetFinder.my competition data on Kaggle (Adoption Prediction and Pawpularity): used under the competition rules and not included here. Only fitted models and totals ship, no rows and no photos.
- Fonts under SIL OFL. ONNX Runtime Web and qrcode-generator under MIT.
