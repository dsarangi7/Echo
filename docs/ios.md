# Echo on the iPhone

Version 1.3.0 (10), bundle id `com.ayk.echo`, iPhone only. The same web app as on Android, inside a Capacitor shell in `ios/`.

## What works today without the App Store

Open https://dsarangi7.github.io/Echo/ in **Safari** → Share → **Add to Home Screen**. It gets an icon and opens full screen. Limits compared with the app: the voice model downloads on first use (about 44 MB), reminders cannot ring while Echo is closed, and Echo Plus cannot be bought there.

## On your own iPhone, with your own Mac

This works with a free Apple Account, before the paid program is approved. The app then runs for 7 days and can be installed again.

1. Install **Xcode 26** or newer from the Mac App Store and open it once. Install Node 22 from https://nodejs.org.
2. In Terminal:

```bash
git clone https://github.com/dsarangi7/Echo.git && cd Echo && npm ci
```

```bash
CAPACITOR=ios npm run build && npx cap sync ios && npx cap open ios
```

3. In Xcode: click **App** on the left → **Signing & Capabilities** → **Team** → your name. If Xcode says the bundle id is not available, do not change it in the code that goes to GitHub. Change it on this Mac only.
4. Connect the iPhone with a cable, choose it at the top, press ▶. The iPhone asks you to turn on Developer Mode, and to trust the developer in Settings → General → VPN & Device Management.

Try Hear it, Say it, a reminder two minutes ahead, and the silent switch.

## Who does what

- **The owner:** legal name, identity check, 2FA codes, payment, agreements, bank and tax, prices, and the final "submit".
- **The store agent (Juan):** the websites developer.apple.com and appstoreconnect.apple.com, forms, texts, screenshots, tester lists. No code, no merging.
- **The coding agent (Claude):** everything in this repository, builds, tests, texts and screenshots in `docs/`, and fixing what Apple's reviewers ask for.

## Getting it into the App Store

GitHub's Macs can build, sign and upload it. With your own Mac you can also do it in Xcode: Product → Archive → Distribute App.

### 1. Join the Apple Developer Program (only you can do this)

https://developer.apple.com/programs/enroll/ . It is a yearly fee, and Apple checks who you are, which can take days. Choose *Individual* unless the app should be sold in a company's name.

### 2. Make the app in App Store Connect

1. https://developer.apple.com/account → Certificates, IDs & Profiles → Identifiers → **+** → App IDs → App. Bundle ID: *Explicit*, `com.ayk.echo`. Tick nothing extra. (In-App Purchase is on by default.)
2. https://appstoreconnect.apple.com → Apps → **+** → New App. iOS, name `课猫 Echo`, language English (U.S.), the bundle id from step 1, SKU `kemao-echo`.

If Apple says the name or the bundle id is taken, tell whoever maintains the code. The id is in `capacitor.config.ts` and `ios/App/App.xcodeproj/project.pbxproj`.

### 3. Give GitHub a key

App Store Connect → Users and Access → Integrations → App Store Connect API → **+**. Role: **Admin** (signing in the cloud needs it). Download the `.p8` file. Apple lets you download it once.

GitHub → the Echo repository → Settings → Secrets and variables → Actions → New repository secret. Four times:

| Name | Value |
| --- | --- |
| `APPLE_TEAM_ID` | 10 characters, from https://developer.apple.com/account → Membership details |
| `ASC_KEY_ID` | the key's Key ID |
| `ASC_ISSUER_ID` | the Issuer ID above the list of keys |
| `ASC_KEY_P8` | the whole text of the `.p8` file |

Never put these in a chat, an issue or the code. Whoever has the key can publish under your name.

### 4. Upload

GitHub → Actions → **iPhone app to TestFlight** → Run workflow. (The button appears once the workflow is on `main`.) About 20 minutes later the build is in App Store Connect → TestFlight. Install Apple's TestFlight app on an iPhone and test. Up to 100 people of your own team can test without a review; other testers need a short one.

**This step has never been run**, because it needs your account. The compile step in it is the same one that `iPhone app` runs on every push.

### 5. Echo Plus on the iPhone

Google Play and Apple are separate shops. A purchase in one does not open Plus in the other.

1. App Store Connect → Business → sign the **Paid Apps** agreement, and fill in bank and tax.
2. The app → Subscriptions → a group `Echo Plus` with `echo_plus_monthly` (1 month) and `echo_plus_yearly` (1 year). Then In-App Purchases → non-consumable `echo_plus_lifetime`.
3. For the free trial, add an *Introductory Offer* → Free, 1 week, to the yearly subscription ([echo-plus.md](echo-plus.md)).
4. Submit the products **together with** the first version. Until Apple returns them, the Plus page says "not on sale yet", and a reviewer can turn the app away for that.

### 6. The listing

| Field | Value |
| --- | --- |
| Subtitle (30) | Speak Chinese & English |
| Category | Education. **Not Games**: in mainland China a game needs its own licence. |
| Promotional text and description | `play-store-listing.md`, but take out the words Google Play and Android |
| Keywords (100) | `chinese,mandarin,pinyin,tones,speaking,english,口语,英语,练口语,HSK,learn,word game` |
| Privacy policy | https://dsarangi7.github.io/Echo/privacy/ |
| Support URL | https://dsarangi7.github.io/Echo/ |
| Age | No to everything, except: users can interact (names and challenges, no chat) |
| Encryption | Already answered in `Info.plist`: only standard HTTPS |

**App privacy** (the same facts as Google's Data safety form)

- Identifiers → **User ID**: linked to the person, app functionality, no tracking. The name of someone who joins Friends.
- Usage data or other → **Gameplay content**: linked, app functionality. Ratings, streak, scores and friends of someone who joins.
- User content → **Other user content**: not linked, app functionality. A sentence typed in Translate.
- Audio: **not collected**. It stays on the phone.

**Notes for the reviewer**

```text
No account is needed. Lessons, puzzles, games and shows work right away.
Say it: tap Learn → a lesson → Say it, allow the microphone, and read the line. Speech is recognized on the device.
Friends (top right) is optional: a name and a password, no email. There is no chat. A person can be blocked or reported from the ⋯ menu. An account can be deleted in Friends → My account → Delete account.
Echo Plus: tap the diamond.
```

Screenshots: `docs/app-store/iphone-6.9/`, eight pictures of 1320×2868, in the order of their numbers. Apple scales them for smaller iPhones. For the Simplified Chinese page put `08-home-cn.png` first.

### Mainland China

Apple shows an app in the mainland China store only with an **ICP filing number** (备案号), and the name must match the filing. Every other country works without it. Leave China mainland off at first and add it when the filing is done. The same filing is needed for the Chinese Android stores.

## For whoever maintains the code

- `CAPACITOR=ios npm run build && npx cap sync ios`. This leaves out Whisper base. iOS ends a web view that uses too much memory, and nobody has measured base on a real iPhone yet.
- `scripts/ios-selftest.sh` starts the simulator, and `src/dev/selftest.ts` runs inside the app: speech in both languages, the microphone, sound, and every main screen, which must not say Google or Android. The self-test is in that build only.
- `src/native/platform.ts` says where Echo runs. `src/plus/plans.ts` has Apple's product ids.
- The version is in three places: `package.json`, `android/app/build.gradle`, and `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` in the Xcode project. A test compares them.
- `node scripts/make-brand-art.cjs ios/` draws the icon and the launch picture.
