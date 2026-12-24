# Double Feature: plan for PetFinder.my - AI Fur Good

Deadline: 28 February 2027, 23:59 UTC. Winners: about 30 April 2027.

## In one sentence

You upload a photo of your pet, the site films a movie trailer with it in seconds, a rescue animal plays the second lead, and the ticket pays towards that animal's vet bill.

## Why people would pay

A donate button only asks. Here the buyer gets something funny with their own pet in it that they want to share. Every share shows the rescue animal too.

## Who pays

| Who | For what | Where it goes |
|---|---|---|
| Pet owner | RM 9.90 for 24 hours: all four movies in HD with an extra scene, no advert, and posters. Or RM 25, or the rest of the bill | RM 8.75 to the bill, RM 1.00 to run PetFinder.my, RM 0.15 fee |
| Shop or clinic | RM 50 for one animal, once or monthly. Its name ends the free trailers, and it gets a counter poster with a QR code | All of it to the bill |

Faking views earns no money, but it could move an animal down the line. So only one free trailer per visitor and day counts, and a sales rate never counts as less than half the average. In the simulation a bot with 10,000 fake trailers a day wins 17 days for its own animal; if the most watched animal went first, it would win 225.

## Who gets the second lead

Chance of a long wait, times how well this animal's trailers sell (softened by a square root), divided by what is left on the bill. The sales rate has some luck in it, so new animals get a try.

In a simulated first year with 1,000 trailers a month, bills of animals that really waited over 100 days stay open 210 days on average. With “smallest bill first” it is 218, and 251 if visitors pick. By the end of the year 31% of these bills are paid, against 25% and 7%. On a busy site it is 42, 53 and 116. The price is 45% less money at launch (14% on a busy site) than letting visitors pick, and large bills wait longest. In money this is little at first: about RM 1,170 for vets in that year, enough for about 6 of 29 bills. This is a simulation, not a trial. The animals in it are real PetFinder.my listings: their risk, their photo score and how long they really waited.

Measured on 10,035 of those listings: 35% of the animals with the plainest photos were still waiting after 100 days, against 12% of those with the most appealing ones. That is why visitors should not be the only ones to choose, and why rescuers can now compare several photos before they list an animal.

Trailers are too slow for emergencies. A reviewer can mark a bill as urgent, which puts it first in line for 14 days.

## Steps

| When | What |
|---|---|
| Done | Plan, photo models, first working site. Competition data: a photo score, a long-wait model checked by rescuer, a simulation on real listings |
| By 10 January | Test the photo score where it is weakest: several photos of one animal |
| By 24 January | Site online, shared ledger on a server, protection against abuse |
| By 7 February | 20 to 30 real people: is it clear, do they share, would they pay, at which price? A native speaker checks the Malay. iPhone and Android |
| By 21 February | Upload the notebook, film the video again with the public address, put the links into the text |
| 22 to 27 February | Spare time, link check, submission |

## Main risks

- Price and share of buyers are unknown. We show a range and test early.
- Competition data must not be redistributed. The demo uses open Oxford-IIIT Pet photos and invented profiles.
- Many teams will predict who waits long. Here it is one input of the casting, not the product.

## A trial with PetFinder.my

One button on listing pages until 3,000 trailers are made. 30 tickets or more: go on (happens 98 times in 100 if the true rate is 1.4%, 4 times if it is 0.7%). Fewer than 22: stop (56 times in 100 at 0.7%, almost never at 1.4%). In between: compare RM 5 with RM 9.90.
