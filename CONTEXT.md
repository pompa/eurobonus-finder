# EuroBonus Finder

An iOS app plus Safari extension that shows which shops are EuroBonus partners while the user browses and searches, and helps them earn points through SAS Online Shopping.

## Language

### Shopping

**Partner**:
A shop where purchases earn EuroBonus points through SAS Online Shopping.
_Avoid_: Shop (when the partner status matters), store, merchant

**Badge**:
The EB mark the extension places next to a Partner in Google search results.

**EB pill**:
The small blue button the extension shows on a Partner's website, just above Safari's bottom bar; tapping it activates. It hides with Safari's bars while scrolling.
_Avoid_: Banner, smart banner, bubble, floating button, FAB

**SAS Shopping return**:
The user goes from a Partner's website to SAS Online Shopping, logs in there, and is sent back to the Partner.
_Avoid_: SAS return, affiliate return, pending return

### Getting started

**Setup**:
The app's first-run flow: choosing a region, turning on the extension, granting it website access, and confirming that on the Test page. Shown until finished; a Reset or "Set up again" shows it again.
_Avoid_: Onboarding, intro

**Test page**:
The page on eurobonus.pompa.se that Setup opens in Safari to confirm the extension runs on every website.
_Avoid_: Verification page, permission check

**Tutorial**:
The coaching the extension does in Safari to show the user how Badges, the EB pill and the SAS Shopping return work. The app starts it; the extension runs it.
_Avoid_: Guided test, tour, try-out, extension onboarding

**Tutorial step**:
A single thing the Tutorial teaches, in order: tapping a Badge, tapping the EB pill, the SAS Shopping return, and closing the done dialog. A step is completed by the real tap, never by closing its Coachmark.

**Tutorial progress**:
One object of timestamps, one per completed Tutorial step, plus `dismissed` for Skip tour. The app and the extension share one copy. The Tutorial is over when it is finished or dismissed.

**Coachmark**:
A popover in the Tutorial, anchored to the thing it explains, on a blurred overlay. Closing a Coachmark shows the Hint for its step.
_Avoid_: Popover, tooltip, tip

**Hint**:
A one-line bubble in the Tutorial pointing at the thing to tap next, with no overlay. It goes away when that thing is tapped.
_Avoid_: Tooltip, nudge, callout

**Reset**:
Wiping everything the app and the extension have stored, so the user starts again from Setup. Shown to users as "Reset settings".
_Avoid_: Reset onboarding, reset setup
