# Models: what they are, how to run them, how to refresh them

For the people who will keep this running. Everything uses public tools (PyTorch, LightGBM, scikit-learn, ONNX) and no private framework. Nothing needs a large base model trained from scratch.

| Model | Job | Weights to keep training | File the site loads | Data |
|---|---|---|---|---|
| Wait | Chance that an animal is still listed after 100 days | `models/wait.txt` (LightGBM) | `web/models/wait.json`, 95 KB | PetFinder.my Adoption Prediction |
| Photo score | How many looks a photo will get, 0 to 100 | refitted in seconds, no checkpoint needed | output `appeal` of `web/models/petcut.onnx` | PetFinder.my Pawpularity |
| PetCut | Outline, cat / dog / no pet, photo fingerprint | `models/petcut.pt` (PyTorch, 14 MB) | `web/models/petcut.onnx`, 7 MB | Oxford-IIIT Pet, starting from ImageNet weights of torchvision |
| HeadNet | Where the head is in the cut-out | `models/head.pt` (PyTorch, 0.6 MB) | `web/models/head.onnx` | Oxford-IIIT Pet head boxes |

## Inputs and outputs

- **Wait.** `features` and `cats` in `wait.json` name the ten inputs and their allowed answers. Output: a probability. "Not Sure" is scored as whichever answer gives the lower risk (`fair` in `web/js/casting.js`).
- **PetCut.** Input `x`: one RGB photo on a 320 × 320 grey square, ImageNet normalisation (`square` in `ml/prep_competition.py`, the same as `web/js/model.js`). Outputs: `mask`, `species`, `emb`, `appeal`.
- **HeadNet.** Input: the cut-out at 96 × 96, colour times alpha, plus alpha. Output: centre and size of the head, 0 to 1.

## Refresh on new listings

When: twice a year, or when the share of long waits among animals that were said to have a 30% chance is no longer near 30%.

1. Export listings in the layout of the two Kaggle competitions:

   ```
   petfinder-adoption-prediction/train/train.csv          same columns, AdoptionSpeed 0 to 4
   petfinder-adoption-prediction/train_images/<PetID>-1.jpg, -2.jpg ...
   petfinder-adoption-prediction/breed_labels.csv, color_labels.csv
   petfinder-pawpularity-score/train.csv, train/<Id>.jpg   photos with a score from page views, 0 to 100
   ```

2. Point `DF_ZIP` at that folder (or at a zip of it) and run:

   ```
   pip install -r ml/requirements.txt
   python ml/prep_competition.py paw
   python ml/prep_competition.py adopt
   python ml/prep_competition.py more
   python ml/wait_model.py
   python ml/train_appeal.py
   python ml/eval_listings.py
   python ml/casting_sim.py launch & python ml/casting_sim.py full & wait
   python ml/casting_sim.py merge
   python ml/build_site.py
   node --test tests/unit.test.mjs
   ```

   A graphics card is used if there is one; the steps above also run without. If the new Pawpularity table has other rows, delete `ml/appeal_test_rows.json` first: a new test set is then drawn and saved.

3. Look at `ml/wait_metrics.json` and `ml/appeal_metrics.json` before you publish. On the competition data: AUC 0.714 for the wait model, rank correlation 0.35 for the photo score. Do not publish a model that is clearly worse.

## Fine-tune the networks

Only needed if cut-outs fail on a new kind of photo. Add outlines in the format of the Oxford dataset, then, with an NVIDIA card:

```
python ml/train_petcut.py --resume --epochs 5     starts from models/petcut.pt with a tenth of the learning rate
cp $DF_DATA/runs/petcut.pt models/petcut.pt
python ml/eval_petcut.py                          thresholds and export
python ml/prep_competition.py paw  (then adopt, more)
python ml/train_appeal.py                         puts the photo score back into the exported file
node tests/model_iou.mjs                          checks the shipped file in a real browser; fails below 0.96
```

`python ml/train_head.py` trains HeadNet from scratch in a few minutes and saves `models/head.pt`.

## Limits worth remembering

- The wait model ranks; it does not judge one animal. Most of its signal is age.
- The photo score is right about two photos less than 6 points apart only 54% of the time. The site calls that a tie.
- Neither may be used to refuse help.
- The outline was measured on Oxford photos (96.6% overlap). On PetFinder.my photos we only checked that an animal is found and that cats and dogs are told apart (94.8%).
