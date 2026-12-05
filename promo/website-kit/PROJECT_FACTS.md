# Touchline Takes: verified project facts

Every fact here was checked against the code and the production build on 4–5 December 2026.
Use only these facts when describing the project. Anything not listed is unverified: leave it out.

## Links

- Live website: https://touchlinetakes.com/
- iPhone app (App Store): https://apps.apple.com/app/id6841189899
- Code: https://github.com/hummus03/Touchline-Takes (public)

## What it is

An AI football (soccer) newsroom. Twice a day it reads the football news, writes original
takes with Claude, tests every factual sentence against the source it cites, and sends each
draft to a human editor as a GitHub pull request. Merging the pull request publishes the
article to the website, and the iPhone app picks it up from the site's JSON feed.

## The pipeline (8 agents, in order)

A LangGraph `StateGraph` runs them, with a conditional rewrite loop (at most 2 rewrites).

| # | Agent | What it does | Kind |
|---|---|---|---|
| 1 | Ingest | Pulls the BBC Sport, Guardian and Sky Sports RSS feeds; drops duplicates (same URL, or 80%+ TF-IDF similarity); sets aside live blogs, videos, newsletters, other sports and women's football | Rules |
| 2 | Classifier | Tags league, clubs and topic using rules and a club directory | Rules |
| 3 | Research | RAG over the newsroom's own archive of stored stories (TF-IDF vectors; Chroma locally, an in-memory store in the scheduled runs) | Rules |
| 4 | Analyst | Win/draw/loss predictions: logistic regression on Elo difference and recent form, chronological train/test split | Machine learning |
| 5 | Writer | Claude Haiku 5.5 writes an original take from an evidence pack (S stories, ST form tables, F fixtures, M predictions); every factual sentence cites an id | Generative AI |
| 6 | Fact-checker | Tests each claim against its cited evidence: names and numbers present, score and winner match, statistics tied to the right club, units match. Unsupported lines are cut; wrong facts send the draft back | Rules |
| 7 | Editor | Length, tone, headline names a club, a real opinion, no 10-word run copied from a source | Rules |
| 8 | Publisher | Writes the article file and opens a GitHub pull request with its sources and a "Post to X" link | Rules |

Only the Writer makes model calls. There is also a VGG16 photo tagger in the code; it is
**switched off in production** (`PHOTO_TAGGER: "false"` in the newsroom workflow), so call it optional.

## Production numbers (How we check page, as built 4 December 2026; records since 11 November 2026)

| Figure | Value |
|---|---|
| Newsroom runs | 51 |
| News items collected | 2,884 |
| Set aside as not football news | 1,693 |
| Drafts written | 194 |
| Articles published | 163 |
| Factual claims checked | 2,083 |
| Unsupported claims caught | 437 (21%) |
| Claims that contradicted a source | 10 |
| Rewrites requested | 121 |
| Drafts rejected outright | 22 |
| Claude calls / total cost | 280 calls, about $0.32 |
| Cost per published article | about $0.002 |
| Prediction scorecard | 29 graded matches: model picked 62% of results (Brier 0.585), Bet365 52% (0.647), always-home 48%. Too small a sample to draw conclusions; don't present it as "beats the bookmaker". |
| Model on held-out matches | 46% correct, ROC-AUC 0.62 |

These numbers change as the newsroom runs. Quote them with their date, or link to
https://touchlinetakes.com/how-we-check/ for the live figures.

## Stack

- **Newsroom:** Python 3.13, LangGraph 1.2, Anthropic API (Claude Haiku 5.5), scikit-learn 1.9, pandas, SQLite, feedparser, ChromaDB.
- **Website:** Flask and Jinja templates rendered to a static site; GitHub Pages; GitHub Actions (newsroom at 07:23 and 19:23 UTC, deploy on merge); state on a git branch (`newsroom-state`).
- **iPhone app:** Expo SDK 58, React Native 0.88, Expo Router, TypeScript; reads `/api/v1/*.json` written by the site build; Firebase Cloud Messaging topics for push alerts (no device tokens stored); built and submitted with EAS.
- **Quality:** 207 automated tests that run offline (no network or API keys); pylint 10/10; CI also typechecks the app.
- **Size:** about 7,700 lines of Python in `touchline_takes/` and about 950 lines of TypeScript in `mobile/src/`.

## Things not to claim

- No user counts, download numbers, ratings or traffic figures exist. Don't invent any.
- Don't say it "beats the bookmaker" (29 matches is too few).
- Don't call the photo tagger a live feature.
- Push alerts work on the published app but aren't shown in the recordings.
- The app recordings are the app's code rendered at iPhone size in a browser, not a device recording.

## Media files

All captures are of real, published Touchline Takes content (no demo data), taken on 4–5 December 2026.
Desktop screenshots are 3840 × 2160 (1920 px wide at 2x); phone screenshots are 780 × 1688 (390 px at 2x).

| File | What it shows | Suggested alt text |
|---|---|---|
| `media/walkthrough-desktop.mp4` / `.webm` (27.6 s, 1920×1080) | Website tour: home, a preview article with sources, How we check, Clubs, Arsenal page | Walkthrough of the Touchline Takes website: the home page, an article with its sources, the How we check page and a club page. |
| `media/walkthrough-desktop-poster.jpg` | First frame of the tour | The Touchline Takes home page. |
| `media/feature-sources.mp4` / `.webm` (19.0 s, 1440×900) | Clicking S1, ST1 and S2 markers in a match report jumps to and highlights each source | Clicking the source markers in a match report highlights the cited report or form table in the Sources and data list. |
| `media/feature-sources-poster.jpg` | The match report mid-read | A Brentford 2-2 Arsenal match report with source markers. |
| `media/tour-phone-app.mp4` / `.webm` (15.9 s, 780×1688) | App: scrolling Latest, opening a take, following Arsenal and Chelsea, My clubs | The iPhone app: scrolling the Latest feed, opening a take, following Arsenal and Chelsea, and the My clubs feed. |
| `media/tour-phone-app-poster.jpg` | The app's Latest tab | The Touchline Takes app's Latest tab. |
| `shots/desktop-1-home.jpg` | Home page | Website home page: a "Football takes, checked line by line" header, fact-checking numbers, the latest takes and upcoming fixtures with probability bars. |
| `shots/desktop-2-article.jpg` | Top of a match report | A Brentford 2-2 Arsenal match report on the website, with source markers after each claim. |
| `shots/desktop-3-sources.jpg` | Report body, verdict and sources | A match report with source markers, the "Touchline Take" verdict box and the Sources and data list. |
| `shots/desktop-4-preview.jpg` | Preview citing the model | A Chelsea v Liverpool preview citing the fixture, the prediction model's probabilities and both clubs' form. |
| `shots/desktop-5-how-we-check.jpg` | Transparency page | The How we check page with tiles for newsroom runs, drafts, published articles and fact-checking totals. |
| `shots/desktop-6-club.jpg` | Arsenal club page | The Arsenal club page listing its takes and an upcoming fixture with probabilities. |
| `shots/desktop-7-home-dark.jpg` | Home page in dark mode | The website home page in dark mode. |
| `shots/phone-app-1-latest.jpg` | App, Latest tab | App: the Latest tab with the Touchline Takes wordmark and a list of takes. |
| `shots/phone-app-2-clubs.jpg` | App, Clubs tab | App: the Clubs tab with search and Premier League clubs, Arsenal and Chelsea starred. |
| `shots/phone-app-3-my-clubs.jpg` | App, My clubs | App: My clubs showing takes about Arsenal and Chelsea. |
| `shots/phone-app-4-article.jpg` | App, a take | App: the Brentford 2-2 Arsenal take with Follow buttons for both clubs. |
| `shots/phone-app-5-sources.jpg` | App, end of a take | App: the verdict box and the Sources and data list at the end of a take. |
| `shots/phone-site-1-home.jpg` | Website on a phone | Website on a phone: the home page header with the wordmark and navigation. |
| `shots/phone-site-2-article.jpg` | A take on a phone | Website on a phone: the Brentford 2-2 Arsenal match report. |
| `og-image.jpg` (1200×630) | Social preview | Touchline Takes: a match report on the website and the app's Latest screen, with the line "An AI football newsroom that checks every claim against its source." |
| `card-square.jpg` (1080×1080) | Square card | Same as og-image, square format. |
