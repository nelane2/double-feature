# Double Feature: your pet's movie trailer pays a rescue's vet bill

<!-- Draft. Links in [brackets] are filled in once the site, the code and the video are online. -->

## The idea

A donate button asks. We sell something people want: a 20-second movie trailer starring **their own pet**. The second lead is always a rescue with an open vet bill. A ticket costs RM 9.90, and RM 8.75 of it goes to that bill. Every trailer someone shares shows the rescue to people who never visit an adoption site.

Upload a photo, pick one of four movies, and the browser cuts out the pet, casts a rescue, and films. No account, and the photo never leaves the device.

## Who pays, and how the money moves

| Payer | Gets | Where it goes |
|---|---|---|
| Pet owner, RM 9.90 | All four movies in HD for 24 hours, a curtain-call scene, posters, no advert | RM 8.75 vet bill, RM 1.00 to run PetFinder.my, RM 0.15 payment fee |
| Pet owner, RM 25 or the rest of the bill | The same | All but the fee and RM 1.00 to vet bills |
| Shop or clinic, RM 50 once or monthly | Its name at the end of free trailers, a QR poster for its screen or counter | All of it to the bill |

We propose to pass the money through the medical fund PetFinder.my already runs, marked for one animal and released to the clinic against its invoice. Whether it can take routine bills such as neutering is a question for PetFinder.my. What a bill no longer needs goes to the next animal in line. Everything is digital; nothing is stocked or shipped.

**Simulated in the demo:** payments, sponsors, clinics, and the rescue profiles. The models, the casting, the filming and the ledger arithmetic are real.

## What the data science does

**The problem.** We scored the first photo of 10,035 past PetFinder.my listings. Of the animals with the plainest photos, 35% were still waiting after 100 days; of those with the most appealing, 12%. If visitors choose, money goes to the animals that need it least. So a rule casts the co-star:

> chance of a long wait × √(sales rate) ÷ money still needed

**1. Chance of a long wait.** Boosted trees on ten facts from the listing form. Trained on 14,993 listings; every score comes from rescuers the model had never seen. AUC 0.714, against 0.708 for logistic regression and 0.643 for age alone: the facts carry the signal, not the type of model. The probabilities are calibrated: of the riskiest fifth, 53% really waited, against 28% overall. Fee, photo count and text length are left out, because a lister could change them to jump the line.

**2. Which photo gets the most looks.** One linear layer on the network that already cuts out the pet, so it adds 4 KB. On 2,005 photos set aside, it puts 69% of clearly different pairs in the right order. Rescuers can compare six photos before they list. It is a hint: small differences are right only 54% of the time, so the site calls them a tie.

**3. Sales rate.** Learned per animal from its own trailers and tickets (gamma-Poisson, Thompson sampling), so new animals get a try. At launch it adds 9% money; it does not shorten the wait.

**4. PetCut and HeadNet.** Two networks we trained for the browser. PetCut's outline overlaps hand-drawn ones by 96.3% on the 3,669 official Oxford test photos, measured in a real browser, with refused photos counted as zero. The last cleaning step was tuned on this score; it is worth under half a point. It refuses photos without a pet (tested on empty scenery only) and recognises reused photos cropped by a quarter (99%; a standard image hash: 0%), with one false alarm in 326 same-breed pairs. On 14,652 PetFinder.my photos it found an animal in 98.8% and then told cats from dogs in 94.8%.

**Does the rule help?** We simulated a first year on real listings, 400 times. Of the animals that really waited long, 31% have their bill paid by the end of the year, against 25% with "smallest bill first" and 7% if visitors pick. Counted to the end of that year, their bills stay open 210, 218 and 251 days. The prices: 45% less money than letting visitors pick, and compared with "smallest bill first", everyone else waits 18 days longer and 6 of 29 bills are paid instead of 8. We accept that: the others find a home sooner anyway.

Two weak spots. If only 0.7% of trailers sell, the lead over "smallest bill first" is 3 days (give or take 2). And a simpler score does as well: 210 days with logistic regression, 214 with age alone, 222 without any risk score. It is a simulation: it does not show that people will buy.

## Bots and abuse

- Views, shares and remakes earn nothing, so there is no payout to farm.
- A bot could still film trailers without buying, to make rivals look unpopular. We simulated 10,000 fake trailers a day. With "most watched first", the cheater's bill is paid 225 days earlier. With our rule: 17 days, because a sales rate never counts as less than half the average.
- One free trailer per visitor and day counts. The demo checks this in the browser; a launch must do it on the server.
- Reused photos are flagged. A person checks every bill with the clinic.

## Why people come back

The site keeps a shelf of your films and tells a returning visitor what each co-star's bill got since. While it is open, you can film a sequel; when it is paid, the site introduces the next animal.

## Cost per 1,000 active users

| Per month, one trailer each | Low | Middle | High |
|---|---|---|---|
| Trailers that end in a ticket | 0.7% | 1.4% | 2.0%, one in ten pays RM 25 |
| **For vets:** tickets | RM 49 | RM 97 | RM 162 |
| **For vets:** gifts from shops | none | two, RM 100 | four, RM 200 |
| **To run PetFinder.my** | RM 6 | RM 11 | RM 16 |
| Inference (on the visitor's device) and hosting (free static plan) | RM 0 | RM 0 | RM 0 |
| Staff time to check bills, 10 minutes each | RM 3 | RM 7 | RM 10 |
| **Left over** | RM 3 | RM 4 | RM 6 |

If the shared ledger outgrows the free plan, hosting costs RM 21 a month, and the site covers its costs from about 3,000 trailers a month. Refunds, support and bookkeeping are not counted.

**The shares are guesses**, from published purchase rates of subscription apps: 0.7% in India and Southeast Asia, 2.0% in all regions. The 21% that our rule costs is already taken off. At this size tickets cover six bills a year. 45,000 trailers a month would bring about RM 54,000 a year in the same simulation.

**The trial that would settle it.** One button on PetFinder.my listing pages until 3,000 trailers are made. 30 tickets or more: go on. If the true rate is 1.4%, that happens 98 times in 100; if it is 0.7%, only 4 times. Fewer than 22: stop, which at 0.7% happens 56 times in 100. In between: try RM 5 against RM 9.90.

## Validation in the notebook

The Kaggle notebook runs from top to bottom: baselines, validation by rescuer, calibration, error analysis, the casting simulation with its assumptions varied, the bot attack (fewer runs than on the site, so numbers differ by a few days), and a check that the site's long-wait model matches the one trained there.

## Limits

- No real visitor has paid. The buy rate, the ticket price and the effect of an opening gift need a trial in Malaysia.
- Trailers are too slow for emergencies. A reviewer can put urgent bills first for 14 days.
- The photo score has not been shown to choose well between photos of one animal: the rescuer's own first photo beats the others only 53% of the time.
- Not tested in Safari or Firefox. The Malay text has not been checked by a native speaker.
- The demo ledger lives in the browser. A launch needs a server ledger and a payment provider.

## Running it

Static files, no build step. Weights, training code and a retraining guide are in the repository (`docs/MODELS.md`). Code: MIT. Text: CC BY 4.0.

**Data and credits.** PetFinder.my Adoption Prediction and Pawpularity data. Demo pets: Oxford-IIIT Pet Dataset (Parkhi, Vedaldi, Zisserman, Jawahar), CC BY-SA 4.0, with invented names and stories. Built with the help of an AI coding assistant (Claude).

Live site: https://double-feature-pets.pages.dev/ · Code: https://github.com/nelane2/double-feature · Video: https://youtu.be/dc2VVMhGiLw
