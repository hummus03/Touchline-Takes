# Credits

## Photos

None. Touchline Takes uses no photos, and every image in this kit is a screenshot or screen
recording of the running project. No stock or third-party photos were used, so there is
nothing to credit.

## Content shown in the captures

- **Not demo data.** The articles, clubs, fixtures and numbers in the recordings and screenshots are
  real Touchline Takes output, published on touchlinetakes.com, captured on 4–5 December 2026.
- The takes cite and link to reports by **BBC Sport**, **The Guardian** and **Sky Sports**. Those
  reports, and the headlines quoted as attribution, belong to their publishers.
- Results and Bet365 odds: **Football-Data.co.uk**. Fixtures: **football-data.org**.
- Touchline Takes is independent and not affiliated with any club, league or news organisation.

## Fonts

- **DM Sans**, © The DM Sans Project Authors, SIL Open Font License 1.1.
- **Yellowtail**, © Astigmatic, Apache License 2.0.

## How the captures were made

- **Website:** a production build of the site (`python -m touchline_takes.static build` with
  `ENVIRONMENT=production`, `ALLOW_SAMPLE_DATA=false`), served locally and captured with Playwright.
- **App:** the Expo app's own code exported for web (`expo export --platform web`) against the same
  data, at iPhone size in a browser. This is not a recording from a physical device.
- Videos are trimmed to remove loading time. The phone tour is played at 1.25× speed, and a small gold
  ring marks the pointer, since headless recordings don't show one.
