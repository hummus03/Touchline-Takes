# Touchline Takes: copy

All copy below is true to the code and the production records (see PROJECT_FACTS.md).

## Name

Touchline Takes

## Taglines (pick one)

- An AI football newsroom that checks every claim against its source.
- Football takes, checked line by line.
- AI-written football news with the receipts attached.

## One line (project card, about 20 words)

An AI football newsroom: eight agents write original takes, check every claim against its source, and a human approves each one.

## Short description (about 50 words)

Touchline Takes is a football news site and iPhone app run by a multi-agent pipeline. Twice a day it reads the news, has Claude write original takes that cite their evidence, checks every factual sentence against its source with a rule-based fact-checker, and sends each draft to a human editor as a pull request.

## Longer description (project page)

Touchline Takes is an AI newsroom for football. A LangGraph pipeline of eight agents runs on GitHub Actions twice a day: it pulls the BBC Sport, Guardian and Sky Sports feeds, tags each story, retrieves related past coverage, predicts upcoming fixtures with a logistic-regression model, and has Claude Haiku write an original take from an evidence pack.

Every sentence with a name or a number must cite its evidence, and a rule-based fact-checker tests it: the names and numbers must be there, a score must match the result and the winner, and a statistic must belong to the right club. Unsupported lines are cut and wrong facts send the draft back for a rewrite. An editor agent checks tone, length and originality, and every draft becomes a GitHub pull request that a person approves.

Published takes appear on a static site on GitHub Pages and in an Expo iPhone app on the App Store, which reads the site's JSON feed and sends push alerts for followed clubs. As of 4 December 2026 the newsroom had checked 2,083 factual claims and caught 437 unsupported ones, at about $0.002 of Claude usage per published article.

## Bullet highlights

- 8-agent LangGraph pipeline; only the writer uses generative AI.
- Citation-grounded fact-checking that tests scores, winners and statistics, not just words.
- Human in the loop: every article is a GitHub pull request.
- Free infrastructure: GitHub Actions and GitHub Pages; about $0.32 of Claude usage for the first 163 articles.
- iPhone app (Expo, React Native) on the App Store, with push alerts through Firebase topics and no stored device tokens.
- 207 offline tests; pylint 10/10.

## Role line (for a resume or portfolio)

Designed and built the whole project: the agent pipeline, fact-checker, prediction model, website, iPhone app and deployment.

> Check this role line before using it: it reflects what's in the repository, but only you can confirm what you personally did.
