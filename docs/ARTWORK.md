# Artwork list

The pictures that the site uses. Set 1 (18 pictures) completes the play site. All three sets are 39 pictures.

[ARTWORK_PROMPTS.md](ARTWORK_PROMPTS.md) has an image generator prompt for each picture.

All 39 pictures are connected. The site uses `public/images/artwork/<name>.webp`. The full-size originals are in `artwork-originals/`, which Git ignores, so keep your own backup of them.

To replace a picture, prepare it at its final size and keep the same file name (symbols use 384×384 px):

```text
cwebp -q 80 -metadata none -resize 600 800 original.jpeg -o public/images/artwork/cover-slot.webp
```

## Rules for every picture

- **Text:** Do not put game names or other words in the picture. The site has two languages and adds its own text.
- **Style:** Dark, burgundy, and gold, to match the existing mascot `public/images/mindslot888.png`.
- **Rights:** Use original pictures or pictures with a license that allows this use. Do not use logos, names, or artwork from real games or brands.
- **Not allowed:** People as decoration, sexualized imagery, banknotes, or real money.

## Set 1: Play site (18 pictures)

### Game covers

Portrait 3:4, 600×800 px. The page puts text over the bottom edge and a badge in the top left corner, so keep the main subject away from both.

| Done | File                 | Game                     | Picture idea                      |
| ---- | -------------------- | ------------------------ | --------------------------------- |
| [x]  | `cover-golden-reels` | Golden Reels (วงล้อทองคำ) | Golden slot reels with a 7        |
| [x]  | `cover-crown-vault`  | Crown Vault (คลังมงกุฎ)    | A crown in a vault, purple        |
| [x]  | `cover-cherry-lane`  | Cherry Lane (ตรอกเชอร์รี)  | Cherries in a neon alley, pink    |
| [x]  | `cover-night-bells`  | Night Bells (ระฆังราตรี)   | Golden bells in a night sky, blue |
| [x]  | `cover-quick-draw`   | Quick Draw (หวยด่วน)      | Number balls, green               |
| [x]  | `cover-vip-draw`     | VIP Draw (หวยด่วน VIP)    | Golden balls, rich red            |

### Page background

A fixed picture behind the pages of the play site and of the Lab in the dark theme. Keep it very dark, and keep the middle empty, because text sits on it.

| Done | File                | Size                           | Used for          |
| ---- | ------------------- | ------------------------------ | ----------------- |
| [x]  | `bg-casino-desktop` | 16:9, 2560×1440 (now 1344×756) | Landscape screens |
| [x]  | `bg-casino-mobile`  | 9:16, 1440×2560 (now 756×1344) | Portrait screens  |

### Banners

Landscape 3:1, 1920×640 px. Put the main subject on the right, and keep the left side dark and empty for the text and button. Phones crop the picture to 4:3.

| Done | File              | Subject                    |
| ---- | ----------------- | -------------------------- |
| [x]  | `banner-welcome`  | 1,000 free virtual credits |
| [x]  | `banner-check-in` | 7-day check-in             |
| [x]  | `banner-cashback` | 5% cashback                |

### Slot symbols

Square, 512×512 px, PNG with a transparent background. Use one style for the whole set. Each symbol must be easy to recognize at about 90 px.

| Done | File            | Symbol |
| ---- | --------------- | ------ |
| [x]  | `symbol-seven`  | Seven  |
| [x]  | `symbol-crown`  | Crown  |
| [x]  | `symbol-bell`   | Bell   |
| [x]  | `symbol-gem`    | Gem    |
| [x]  | `symbol-clover` | Clover |
| [x]  | `symbol-cherry` | Cherry |
| [x]  | `symbol-blank`  | Blank  |

`symbol-blank` must look dull and empty, so that it does not look like a prize. `lottery-ball` needs no picture, because the code draws its digits.

## Set 2: MindsLot Lab home (6 pictures)

For the `hero-*` pictures, keep the main subject in the center. Phones crop them to 16:9.

| Done | File                 | Size     | Picture idea                                                  |
| ---- | -------------------- | -------- | ------------------------------------------------------------- |
| [x]  | `hero-try`           | 1920×640 | Try it without real money                                     |
| [x]  | `hero-odds`          | 1920×640 | The odds behind the game                                      |
| [x]  | `hero-cost`          | 1920×640 | Yearly cost in money and time, such as a calendar and a clock |
| [x]  | `cover-slot`         | 600×800  | Slot                                                          |
| [x]  | `cover-lottery`      | 600×800  | Lottery                                                       |
| [x]  | `cover-coming-later` | 600×800  | One shared picture for games that are not open yet            |

## Set 3: Lab topics and articles (15 pictures)

Landscape 16:9, 1280×720 px. Each topic and article has its own picture.

### Psychology Lab

| Done | File                             | Topic                               |
| ---- | -------------------------------- | ----------------------------------- |
| [x]  | `psychology-near-miss`           | Near Miss                           |
| [x]  | `psychology-gamblers-fallacy`    | Gambler's Fallacy                   |
| [x]  | `psychology-loss-chasing`        | Loss Chasing                        |
| [x]  | `psychology-illusion-of-control` | Illusion of Control                 |
| [x]  | `psychology-sunk-cost`           | Sunk Cost                           |
| [x]  | `psychology-variable-rewards`    | Variable Rewards                    |
| [x]  | `psychology-confirmation-bias`   | Confirmation Bias                   |
| [x]  | `psychology-losses-as-wins`      | Losses Disguised as Wins            |
| [x]  | `psychology-advertising`         | Advertising and turnover conditions |

### Knowledge Center

| Done | File                      | Article                    |
| ---- | ------------------------- | -------------------------- |
| [x]  | `article-rtp`             | How RTP works              |
| [x]  | `article-house-edge`      | Why the house wins         |
| [x]  | `article-short-term-luck` | Luck in the short term     |
| [x]  | `article-pay-table`       | How to read a pay table    |
| [x]  | `article-fair-game`       | What a fair game means     |
| [x]  | `article-support`         | Harm awareness and support |
