# Daybreak

A five-minute, mobile-first morning brief for Aisyah, who manages communications for Teratai Digital Bank. This private assessment edition covers 22–24 November 2026. All times are Malaysia time. The bank, outlets and events are fictional.

**Private assessment material.** Keep the repository private. Limit access to authorised reviewers. No analytics, remote font requests, tracking, remote model requests or sending tools.

The entire interface uses Figtree. The unmodified variable font and its SIL Open Font License are embedded in `src/figtree.css` and travel with the offline HTML.

## Run locally

1. Download the private repository as a ZIP and extract it, or clone it.
2. Open `dist/index.html` in a current browser. The page includes all 60 articles and runs without internet access. No account or key is required.
3. To change the source, edit `src/` or the supplied `articles.csv`. With Node.js 18 or later, run `node build.mjs` at the project root and reload the page. No packages to install.
4. Run `node --test tests/*.test.cjs` to check the rebuilt edition.

Use the included edition as-is for the assessment. The CSV is the source of truth. A build validates all six columns, unique IDs, dates and a 60-record count. Only the generated single file in `dist/` needs to be served.

## A quick walkthrough

- Open **Morning brief**. Seven reports describe concerns about account balances. Review sources to compare Watchdog MY (#18) with the bank's statement in Bahasa Malaysia (#57). The highlighted sentence is a relevance cue. Check the attribution before making a claim.
- Open **Outage timeline** on the Kuala Lumpur illustration. Expand any of the nine reports to see its original text. The timestamps mark publication, not the time an incident occurred.
- Swipe across the headline strip, use its arrows or press the left and right keys while it has focus. Open any headline to inspect the sources. The six headlines come from this edition. The lead stays in place.
- Use the pause button to stop the illustrations and automatic rotation. Daybreak starts paused if your device requests reduced motion. The strip also waits while you read a source or focus a headline.
- Open **Briefing notes** for the question to ask at 11 am and the announcement (#55).
- Open the disputed job cuts update. Compare the anonymously sourced claim (#9) with the spokesperson’s denial (#16). Bookmark the update and visit **Saved**.
- In **Articles**, filter by language or coverage, search a source or enter an exact number such as `#15`. Originals remain available even when excluded from the brief. Filters and search combine. Bookmarks live on this device and can be removed by tapping again.

## AI model and reasoning

This is an offline hybrid NLP system. The brief is assembled in the browser from the supplied data on every load. I used OpenAI ChatGPT (Codex, GPT-6) to help analyse the sample, draft English summaries and Malay glosses, and implement the app and tests. There is no hosted LLM at runtime.

1. **Prepare evidence.** Keep untouched articles for review, strip the embedded AI note from the analysis text, exclude obvious namesakes and collapse exact body matches after normalising whitespace and case. This leaves 52 distinct relevant reports from 60 inputs. Five name matches are unrelated, and three additional article bodies repeat earlier text.
2. **Classify and retrieve.** Fit TF-IDF on the distinct reports and compare each headline-weighted article vector to English and Bahasa Malaysia topic descriptions using cosine similarity. Short topic-specific checks prevent common overlaps, such as a digital wallet announcement being grouped with service restoration. The same vocabulary supports ranked search.
3. **Prioritise.** Rank groups by editorial risk weight plus a capped logarithmic bonus for distinct coverage, minus a capped age penalty. Time is relative to the newest article in the sample. The weights are editorial decisions, not probabilities. A repeated wire story cannot inflate a topic's ranking.
4. **Highlight evidence.** TextRank builds a graph of sentences within each topic from word-vector similarity. After 20 iterations with damping of 0.85, the highest scoring passage in each report receives a light highlight. A small lead-sentence preference suits short news articles. The model also provides verbatim extracts for fallback summaries.
5. **Compose with safeguards.** Evidence checks control the wording of the lead, the bank response, the denial, the regulatory deadline and the scheduled event. For example, the bank's assurance disappears when its matching source is removed. English paraphrases and BM glosses are tailored to this edition. They are not general-purpose machine translation. The app does not infer a financial loss from screenshots or automatically send anything to a client.

This model keeps sensitive text on the device, runs without network latency and lets a reviewer trace decisions. It sacrifices generalisation to new clients, paraphrases and unfamiliar topics. Duplicate detection will miss rewrites. The note filter addresses the supplied example. Article text is treated as data throughout. A human still needs to verify material claims.

## Daily cost

**RM 0.00 in marginal model/API fees per 60-article run.** Computation runs on the reader's device. There are no paid inference calls, API tokens or required server processes. This excludes device electricity, existing subscriptions, development time and any optional hosting charges.

## With one more week

Prototype a four-client view and time whether Aisyah can identify the right first call in five minutes. Add bilingual evaluation on unseen stories, group near-duplicate coverage, and test whether a new denial changes an older summary. I would prepare an approval workflow only after testing the evidence review with an account team.

## Source map

| File | Responsibility |
| --- | --- |
| `articles.csv` | Unmodified 60-article export |
| `src/analysis.js` | Text model, filtering, scoring, evidence and summaries |
| `src/interface.js` | Views, article details, glosses, filters and local saves |
| `src/shell.html`, `src/style.css`, `src/skyline.svg` | Layout, original Kuala Lumpur illustration and styling |
| `build.mjs` | CSV validation and offline bundling |
| `dist/index.html` | Ready-to-open app |
| `tests/edition.test.cjs` | Automated regression checks |

Automated checks cover this edition and controlled changes to its inputs. They are separate from the candidate's manual accuracy review.
