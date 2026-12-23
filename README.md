# Class Act

**Print a card for everyone in the room, and your class becomes a neural network.**

![A cartoon class passes a torn-up doodle from row to row by raising hands, then says what it is](demo.gif)

Someone draws a secret doodle and cuts it in four. Each table sees one piece. Everyone does one tiny sum and puts a hand up, or doesn't. The hands travel back through the room, and the last row says what the drawing was. None of them has seen it whole.

**[Try it and print the pack](https://ayazai.github.io/class-act/)**. No account, no API key, nothing to install.

> **Not tried with a real class yet.** Every number below comes from a computer playing all the parts. If you run it with real people, please [open an issue](https://github.com/AyazAI/class-act/issues) and say what went wrong.

## What you print

Choose what the class will recognise and how many people you have (16, 21, 26 or 32). The pack is 17 to 25 pages, A4 or US Letter, fine in black and white:

- two pages for the teacher: how to sit, what to say, what to ask, how to break it
- eight ready-made doodles, and blank grids to draw your own
- a fold-up card for each person, with their name tag on one side and their job on the other
- four learning sheets for a second lesson

A card says something like: *"Add 1 for each of these with a hand up: A2, A4, B3. Take away 1 for C2 and D1. Hand up if you have 1 or more."* That is all a neuron does.

## The second lesson

The cards were trained by a computer. In the second lesson the four answers throw theirs away and start with a sheet of zeros. After each wrong guess they add or take away 1, following one rule (it's the perceptron rule, from the 1950s). In simulation, a typical class gets 85% to 92% right after 16 doodles, depending on the set and size.

## How well it does

Tested on 14,000 doodles per set, drawn by real people and not used in training. A tie counts as wrong. Guessing gets 25%.

| Set | People | No slips | Slips | One asleep |
|---|---|---|---|---|
| Daydream: apple, ice cream, hourglass, rainbow | 16 | 90% | 66% | 76% |
| Daydream: apple, ice cream, hourglass, rainbow | 21 | 92% | 75% | 82% |
| Daydream: apple, ice cream, hourglass, rainbow | 26 | 93% | 79% | 90% |
| Daydream: apple, ice cream, hourglass, rainbow | 32 | 95% | 88% | 94% |
| Lost property: candle, envelope, umbrella, pants | 16 | 86% | 65% | 74% |
| Lost property: candle, envelope, umbrella, pants | 21 | 89% | 70% | 76% |
| Lost property: candle, envelope, umbrella, pants | 26 | 89% | 73% | 82% |
| Lost property: candle, envelope, umbrella, pants | 32 | 92% | 83% | 90% |
| Beach bag: sailboat, t-shirt, envelope, lollipop | 16 | 88% | 66% | 76% |
| Beach bag: sailboat, t-shirt, envelope, lollipop | 21 | 91% | 76% | 82% |
| Beach bag: sailboat, t-shirt, envelope, lollipop | 26 | 94% | 84% | 90% |
| Beach bag: sailboat, t-shirt, envelope, lollipop | 32 | 94% | 87% | 93% |

"Slips" means one hand in twenty is wrong, at random. "One asleep" means one person never raises a hand, averaged over everyone in the first two rows.

The class only knows its four things. Draw a bicycle and it will still pick one of them.

## How it works

It's a small neural network where every number is one a child can work with.

| Row | Who | What they see | What they do |
|---|---|---|---|
| Tables | 8 to 20 people | 9 of the 36 squares | count lines in up to 4 marked squares, hand up or down |
| M row | 4 to 8 people | hands at the tables | count up to 5 hands, hand up or down |
| Answers | 4 people | hands in the M row | count, hold up fingers |

Every weight is +1, −1 or nothing. Nobody watches more than six things, and training punishes any card whose hand would almost never move, so nobody gets a boring job. It also trains with random wrong hands, so that small slips don't always ruin the answer.

The doodles come from Google's [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) dataset (CC BY 4.0), using only ones that Quick, Draw! itself recognised at the time. That makes them a bit easier than whatever your class will draw.

## Run it yourself

Download the folder and open `index.html`. `node test.js` plays every shipped doodle by reading the text on the printed cards, and checks that the cards and the page agree.

| File | What it does |
|---|---|
| `class.js` | the network |
| `cards.js` | the printed pack |
| `scene.js`, `page.js`, `style.css`, `index.html` | the page |
| `nets.js` | the trained cards and sample doodles |
| `tools/` | `prepare.py`, `train.cpp`, `train_all.py` and `evaluate.py` make `nets.js`, in that order |

## Others worth using

Acting out a neural network in class is not a new idea. [Brain-in-a-bag](https://www.cs4fn.org/teachers/activities/braininabag/braininabag.pdf) from cs4fn has seven people play Snap with ropes and tubes. [Embodied ML](https://github.com/philippschmitt/embodied-ml) has small groups invent their own features for handwritten digits. [Contour to Classification](https://raise.mit.edu/wp-content/uploads/2023/09/contours_eaai2021.pdf) from MIT is an online game for ten. What Class Act adds is cards with real trained weights, for a whole class at once.

## Licence

MIT. The fonts are Bagel Fat One and Andika, both under the SIL Open Font License (see `font/`).
