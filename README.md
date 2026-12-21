# Procopton

*Prokopton*: Epictetus's word for the student who hasn't arrived yet but is making progress. One percent a day.

A private, phone-first app for:

- **Morning check-in** (in the style of Marcus Aurelius): your affirmations said out loud and ticked off one by one, pulse, what's in your control, what might test you, one virtue, top 3 and your why.
- **Evening review** (in the style of Seneca): six life areas scored 1–10, what went well, where you fell short, your 1%, and tomorrow's top 3.
- **Reset**: an SOS for trigger moments (breathing with vibration, grounding, "is this actually true?", and a held message), then a full debrief: trace the sequence, find the unmet need, hold the boy, respond as the man. Debriefs build a trigger map of your patterns over time.
- **Inner voice**: your own recorded morning message, a quick Catch it for harsh self-talk (which side showed up, what you needed, what’s true), an evening check on whether the voice was fair, a guided Meet the critic session, patterns over 30 days, and a summary you can edit and share with a psychologist.
- **Habits**: minimum / normal / full levels, scheduled days, the identity each habit votes for, habit stacking, current and best streaks, a don't-miss-twice warning, and a days-since count once you've missed two.
- **Plan**: a workday and day-off routine with what's now and next, a to-do list that feeds your morning top 3, and a quick log for touching base through the day.
- **Why**: purpose, identity, goals, affirmations and anti-vision.
- **Journal**: 30-day trends for each area.
- **Send to Claude**: pick a date range and sections, then share a clean summary to the Claude app.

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
