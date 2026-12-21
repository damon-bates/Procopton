# Procopton

*Prokopton*: Epictetus's word for the student who hasn't arrived yet but is making progress. One percent a day.

A private, phone-first app for daily Stoic check-ins, a trigger reset, habits and your why.

Both check-ins work like a habit: a **minimum**, **normal** and **full** level. The minimum takes about a minute and counts on its own. Reach the end of a level and it's done: finish there, or keep going.

- **Morning check-in** (in the style of Marcus Aurelius). Minimum: say your words out loud and tick each one off, a pulse check, and your top 3. Normal adds one Stoic question, a different one each day. Full adds today's line, the other two questions and your why.
- **Evening review** (in the style of Seneca). Minimum: your 1% and tomorrow's top 3. Normal adds six life areas scored 1 to 10 (skip any) and one check on your head: how you talked to yourself, and whether anything set you off. Full adds how the morning's plan went, your habits, a written review and whether the inner voice was fair.
- **Check-ins are counted like a habit, not a chain**: how many of the last 7 days, don't miss twice, and an honest count of days since your last one. Journal shows check-ins per week.
- **Reset**: an SOS for trigger moments (breathing with vibration, grounding, "is this actually true?", and a held message), then a full debrief: trace the sequence, find the unmet need, hold the boy, respond as the man. Debriefs build a trigger map of your patterns over time.
- **Inner voice**: a quick Catch it for harsh self-talk (which side showed up, what you needed, what's true), a guided Meet the critic session, patterns over 30 days, and a summary you can edit and share with a psychologist.
- **Habits**: minimum / normal / full levels, scheduled days, the identity each habit votes for, habit stacking, current and best streaks, a don't-miss-twice warning, and a days-since count once you've missed two.
- **Plan**: a to-do list that feeds your top 3, and a quick log for touching base through the day. Your calendar is the schedule, so there's no routine in here.
- **Why**: your why, **My words** (the lines you say every morning, plus one recording of you saying them), this year's goals, words for the soul, and your anti-vision.
- **Journal**: check-ins per week, 30-day trends for each area, and every day.
- **Send to Claude**: pick a date range and sections, then share a clean summary to the Claude app.

## Rules for changes

Until 21 January 2027: no new features. Only cuts and fixes. The one number to watch is check-ins per week, on the Journal tab.

## Folded and unfolded

The layout follows the shape of the screen and switches the moment the phone opens or closes.

- **Folded** (tall and narrow): tabs along the bottom. Today is three pages to swipe between: Day, Habits and To-dos.
- **Unfolded** (close to square, or any wide window): tabs down the left. Today, Habits, Journal and Why each show two sides at once.

The check-in you need now is always at the top of Today.

## Privacy

There is no account, server or database. Everything you enter, voice recordings included, is stored only in your browser's storage on your phone. This repo holds code only. Use **More → Back up now** every week or two and save the file somewhere safe.

## Install on Android

1. Open the site in Chrome.
2. Tap the three-dot menu, then **Install app** (or **Add to home screen**).
3. Press and hold the icon to jump straight into Reset or Catch it.

## Updating

Change the files, bump `VERSION` in `sw.js` and `P.VERSION` in `js/app.js`, then push. The app checks for a new version when it opens or comes back to the front, and shows a notice with an **Update** button when one is ready.

## Credits

Reset follows the five-step trigger process taught by Ryan Mosby White, written in our own words. Inner voice draws on Connor Beaton's ManTalks episode on the inner critic, also in our own words. Stoic lines are from public-domain translations: Marcus Aurelius (George Long, 1862), Epictetus (George Long, 1877), Seneca's Moral Letters (Richard M. Gummere, 1917–25) and On Anger (Aubrey Stewart, 1900). Font: Archivo (SIL Open Font License, see `fonts/OFL.txt`).
