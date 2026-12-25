# Echo Plus: how to put it on sale

Echo Plus is the paid study package inside the Android app. The code is in the app already. **Nothing can be bought until you finish the steps below in Play Console.** Until then the Plus page says "Echo Plus is not on sale yet" and everything free works as usual.

## What is free and what is Plus

| | Free | Echo Plus |
| --- | --- | --- |
| Lessons (all 340 lines), Watch, Translate | yes | yes |
| HSK 1 lessons, mock test, word review | yes | yes |
| Friends and challenges | yes | yes |
| Daily puzzle, daily word games, coach warm-up | yes | yes |
| Rated puzzles a day | 10 | no limit |
| Incense runs (3-minute puzzle run) a day | 1 | no limit |
| Extra word games a day | 3 | no limit |
| Role-plays, each language | 5 | all 10 |
| Study courses, each language (5 courses) | first 3 lines of each | all 50 lines |
| Cat wardrobe | follows the season | choose any outfit |

Nothing that was free in 1.1.0 became paid. The limits live in `src/puzzles/store.ts` (`FREE_RATED_PER_DAY`, `FREE_RUNS_PER_DAY`), `src/games/store.ts` (`FREE_GAMES_PER_DAY`), `src/coach/content.ts` (`COURSE_PREVIEW_LINES`) and the `plus` flag of each scene in `src/data/coach-scenes.json`. The table on the Plus page is `PLUS_TABLE` in `src/plus/plans.ts`; `tests/plus.test.ts` fails if the table and the limits disagree.

## Set it up in Play Console

1. **Payments profile (merchant).** Play Console → Settings → Payments profile. You need this before you can charge. Google's list of supported countries is at https://support.google.com/googleplay/android-developer/answer/9306917 . Mainland China and India were both on it when this was written. Check there whether your account type (personal or organization) qualifies.
2. **Upload 1.3.0 (or 1.2.0) to a testing track first.** Play only lets you create products after it has seen a build with the billing permission.
3. **Subscription.** Monetize → Products → Subscriptions → Create. The ids must match exactly:
   - Product id `echo_plus`
   - Base plan `monthly`, auto-renewing, every month
   - Base plan `yearly`, auto-renewing, every year
4. **One-time purchase.** Monetize → Products → One-time products → Create. Product id `echo_plus_lifetime`.
5. **Prices.** You choose them, per country, in Play Console. The app never contains a price; it shows the text Google Play returns.
6. **Activate** both products and both base plans.
7. **Licence testers.** Settings → License testing → add your testers' Gmail addresses. They can then buy with Google's test cards and are not charged.

You can offer fewer plans. The Plus page lists only what Google Play returns.

Free trials and other promotional offers are ignored for now, because the Plus page does not explain trial terms yet. Do not advertise a trial.

## Test before you sell

With a licence tester account, on a build installed **from Play** (a sideloaded copy may not be able to buy):

| Try | Expect |
| --- | --- |
| Settings → Echo Plus | The plans, at your prices |
| Buy monthly | Locks disappear at once |
| Close and reopen the app | Still unlocked |
| Cancel the payment sheet | Nothing changes, no error |
| Pay with "slow test card, approves after a few minutes" | "Still taking the payment", then unlocked later |
| Cancel the subscription, wait for the test period to end, reopen | Locked again |
| Reinstall, then Restore a purchase | Unlocked |
| Flight mode for a day | Still unlocked (14 days for a subscription, no limit for the one-time purchase) |

## How it works

- Plugin: `@capgo/native-purchases` 8.11.2, which uses Google Play Billing Library 9. Google requires version 8 or newer for new apps and updates (https://developer.android.com/google/play/billing/deprecation-faq).
- `src/plus/store.ts` asks Google Play on every launch what the account owns. Play's answer wins, so a refund or an ended subscription locks Plus again.
- The friends server knows nothing about purchases, and an Echo account does not carry Plus. This means purchases are checked on the phone only. A modified app on a rooted phone could unlock Plus. Stopping that needs a server that verifies purchase tokens.
- The website does not sell Plus. It has no payment route, and says so.
- To look at Plus without buying, build a private preview: `CAPACITOR=1 VITE_ECHO_PLUS_PREVIEW=1 npm run build`. The page says "Preview build". **Never upload that build to Play.**

## China

Google Play does not work in mainland China without a VPN, so most people there cannot pay this way. Huawei, Xiaomi, OPPO, vivo and 应用宝 each have their own payment kit and paperwork. Selling there is a separate piece of work: `src/plus/store.ts` is the only file that talks to a store.
