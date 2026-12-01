# Storytelling bible

## Story spine
Every episode follows this spine.
1. **Hook** (5–15 s): a surprising fact, a contradiction or a dramatic question. Never "welcome back".
2. **Setup:** the characters, companies, countries and institutions, explained plainly.
3. **Conflict:** who wants what, who can lose, who holds power, and what is at stake.
4. **Hidden mechanism:** how the system works (money flows, incentives, rules).
5. **Escalation:** new evidence that raises the stakes.
6. **Turning point:** the key discovery, reversal or consequence.
7. **Consequences:** who wins, who loses, and what may happen next, labelled as analysis.
8. **Ending:** a strong conclusion that ties back to the wider world and leaves a real question. No invented cliffhangers.

## Accuracy rules
These are non-negotiable.
- **Sourcing:** every factual visual (a number, chart, map line, quote or date) cites an entry in the episode's `research/sources.md`.
- **Confidence:** separate *confirmed*, *claimed by X*, *disputed* and *unknown*, both in narration and on screen.
- **Fiction and illustration:** fictional or illustrative data is labelled ILLUSTRATIVE on screen.
- **No fabrication:** never fabricate quotes, statistics or events, and never present speculation as news.
- **Dates:** record both the event date and the publication date, and recheck breaking stories within 24 h of publishing.
- **Headlines and thumbnails:** never imply guilt, war, bankruptcy or crime that sources don't support.

## Trend discovery and topic scoring
1. **Discover:** collect candidates with WebSearch and news sources, plus vidIQ trends and keyword research (connected) and YouTube search where available.
2. **Verify:** check each candidate against at least two credible sources (Reuters, AP, Bloomberg, FT, WSJ, CNBC, BBC, NYT, or primary sources: .gov, SEC EDGAR, central banks, company investor-relations pages).
3. **Score** each candidate out of 100 and save it to `RESEARCH/TREND_DATABASE/<date>.json`, using `TEMPLATES/topic-candidates.template.json`.

| Factor | Points |
|---|---|
| Current relevance | 20 |
| Public interest | 20 |
| Storytelling potential | 20 |
| Financial or political impact | 15 |
| Visual animation potential | 15 |
| Competitive opportunity | 10 |

A gate applies: candidates with weak evidence are not proposed, whatever their score. Each research run presents the top 10, each with the 12 required fields.

## Formats
- **Long-form:** 12–20 min, 16:9, 40–90 scenes, 3–6 locations, recurring characters.
- **Shorts:** 45–60 s, 9:16, one idea, hook in the first second, large captions, a strong final line. Write Shorts as standalone stories, not random cut-downs.

## Episode stages
These are the approval gates.
1. Trend discovery.
2. **Topic approval** (wait for the user).
3. Research dossier.
4. **Script approval** (wait for the user).
5. Assets.
6. Storyboard.
7. Audio.
8. **Opening preview** (wait for the user).
9. Full animation.
10. Assembly.
11. Quality control.
12. Publishing package (never auto-publish).
