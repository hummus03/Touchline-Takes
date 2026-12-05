# Prompt: add Touchline Takes to my personal website

Copy everything below the line into an AI coding assistant that has access to my website's code.
Attach or upload the files from this kit (`PROJECT_FACTS.md`, `COPY.md`, `CREDITS.md`, and the
`media/` and `shots/` folders plus `og-image.jpg` and `card-square.jpg`).

---

Add my project **Touchline Takes** to my personal website. Recruiters will see this, so it has
to be accurate, fast and polished. Follow my site's existing design system, components and
routing; don't introduce a new look.

## Source of truth

- Use only facts from `PROJECT_FACTS.md` and wording from `COPY.md`. If you want to say something
  that isn't in those files, don't: leave it out or ask me.
- Links: live site https://touchlinetakes.com/, App Store https://apps.apple.com/app/id6841189899,
  code https://github.com/hummus03/Touchline-Takes.

## 1. Project card (on my projects list or home page)

- Title: Touchline Takes.
- Line: "An AI football newsroom: eight agents write original takes, check every claim against its source, and a human approves each one."
- Image: `shots/desktop-1-home.jpg` (or `og-image.jpg` if the card is landscape and small), with its alt text from the table in `PROJECT_FACTS.md`.
- Tags: Python, LangGraph, Claude API, scikit-learn, Expo / React Native, GitHub Actions.
- Links: the project page, plus "Live site" and "Code".

## 2. Project page

In this order:
1. **Header:** name, tagline ("An AI football newsroom that checks every claim against its source."), three buttons: Live site, App Store, Code.
2. **Hero video:** `media/walkthrough-desktop` (see the video rules below).
3. **The problem and the idea:** two or three sentences from the "Longer description" in `COPY.md`.
4. **Main feature:** "Every claim cites its source", with the `media/feature-sources` video and the three points about checking, cutting or rewriting, and reader-checkable sources.
5. **How it works:** the 8 agents as a numbered list or simple diagram, marking which are rules, machine learning and generative AI (table in `PROJECT_FACTS.md`).
6. **iPhone app:** the `media/tour-phone-app` video in a phone-shaped frame, plus 3 to 5 of the `shots/phone-app-*` screenshots.
7. **In production:** four numbers (163 takes, 2,083 claims checked, 437 unsupported claims caught, about $0.002 per article), labelled "as of 4 December 2026", with a link to https://touchlinetakes.com/how-we-check/ for the live figures.
8. **Stack:** the three groups from `PROJECT_FACTS.md` (newsroom, website and hosting, app).
9. **What I'd do next** (optional): a labelled test set built from real production drafts, deeper player-level claim checks, and an Android app. Mark these clearly as future work.
10. **Credits and notes:** the content of `CREDITS.md`, shortened, including that the captures show real published content and that the app captures are the app rendered in a browser.

## 3. Social preview tags (on the project page)

- `og:title` "Touchline Takes", `og:description` the one-line description, `og:image` the absolute URL of `og-image.jpg` (1200×630) with `og:image:width`/`height` and `og:image:alt`.
- `twitter:card` "summary_large_image", same title, description and image.
- Use `card-square.jpg` (1080×1080) wherever my site needs a square image.

## 4. Video rules

- Use `<video autoplay muted loop playsinline preload="metadata" poster="…-poster.jpg">`, with the **MP4 source first** and WebM second.
- Give each video an `aria-label` describing what happens (use the alt-text column in `PROJECT_FACTS.md`).
- Respect `prefers-reduced-motion`: don't autoplay; show the poster and controls instead.
- Don't add sound, captions that invent narration, or speed changes.
- Lazy-load videos below the fold. Keep their aspect ratio (set width and height or `aspect-ratio`) so the page doesn't jump.

## 5. Images and alt text

- Use the alt text from `PROJECT_FACTS.md` for every screenshot. Don't use "screenshot of…" or keyword stuffing.
- Serve responsive sizes. The originals are 2x: desktop shots are 3840 px wide, phone shots 780 px. Generate smaller widths if my site has an image pipeline. Never stretch them; keep `height: auto`.
- Don't crop away the source markers or the Sources and data list in screenshots that show them; they're the point of the project.

## 6. Honesty rules (strict)

- No invented metrics: no user counts, downloads, ratings, traffic, uptime or "used by" claims. None exist.
- Quote the production numbers only with their date, or link to the live How we check page.
- Don't say the model "beats the bookmaker". The scorecard covered only 29 matches.
- Call the VGG16 photo tagger optional, or leave it out; it's off in production.
- Don't describe the app recordings as filmed on an iPhone: they're the app's code rendered at iPhone size in a browser.
- Don't use club or league logos, player photos or publisher logos. The project uses none.
- Keep my role line as in `COPY.md` unless I change it.

## 7. Done when

- The card and the project page match my site's style in light and dark mode.
- At 390 px and 1280 px wide there's no sideways scrolling, and every video plays (MP4 first).
- Every image has meaningful alt text, and every link works.
- Lighthouse shows no layout shift from the media.
- Show me screenshots at both widths before you finish.
