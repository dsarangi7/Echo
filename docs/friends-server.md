# Friends: how to open accounts

Friends, friend requests and matches need a small server with a database. The server is in this repo and Vercel already deploys it with the website. **It stays closed until you connect a database.** Until then the app says "Accounts open soon", and challenge codes (paste into WeChat or iMessage) work for everyone.

## Open it: about five minutes, no new app build

1. Open https://vercel.com and choose the Echo project (the one behind `echo-psi-ashen.vercel.app`) → **Storage** → create a database → **Neon** (Postgres).
2. Region: **Singapore**. The API runs there too (`vercel.json`, `sin1`). Plan: Free is enough to start. If it offers Neon's own "Auth", leave that off: Echo has its own accounts.
3. Connect it to the Echo project for **Production** only. Vercel then adds `DATABASE_URL` by itself. Leave the prefix empty, because the server looks for that exact name. If Preview is connected too, test accounts from previews land in the real database.
4. **Deployments** → the newest production deployment → **Redeploy**, or merge anything to `main`. A new variable reaches only new deployments.
5. Check it:

```bash
curl -s -X POST https://echo-psi-ashen.vercel.app/api/echo -d '{"op":"ping"}'
```

`{"ok":true}` means open. `{"error":"closed"}` means the deployment has no database address yet. `{"error":"server"}` means it has one and cannot use it: look at the function's log in Vercel. The server makes its own tables the first time.

Never paste the database address in a chat, an issue or this repo. Whoever has it can read and change everything.

The Android app and the GitHub Pages site call that same address (`LIVE` in `src/friends/api.ts`), so they start working too. `VITE_ECHO_API` at build time points a build somewhere else.

## Mainland China

`*.vercel.app` is often blocked or slow there. Everything except accounts works without it. For accounts that work well for learners in China, choose one:

- **Your own domain on Vercel.** Cheap and quick. Usually better than `vercel.app`, but not guaranteed.
- **A server in Hong Kong or Singapore** (Alibaba Cloud, Tencent Cloud). `server/node.ts` runs on any computer with Node 22: `DATABASE_URL=… PORT=8787 npm run server`. Put HTTPS in front of it.
- **A server in mainland China.** Fastest there. The domain needs ICP 备案 first, and personal information of users in China falls under PIPL. Ask someone who knows the rules before you do this.

Then change `LIVE` in `src/friends/api.ts` and release an update.

## What it stores

A name, an animal face, the language, two puzzle ratings, the streak, friends, blocks, reports and challenge scores. Passwords and recovery codes are scrypt hashes. No email, no phone, no messages, no recordings. `server/schema.ts` is the whole database. If you change it, change `public/privacy/index.html`, `public/delete-data/index.html` and the Data safety answers in `play-store-listing.md` too.

## Keeping it friendly

- There is no chat. The only text one learner sees from another is the name, and `server/names.ts` refuses rude names, web addresses, and names that pretend to be Echo.
- Anyone can block or report from the ⋯ menu. **Three reports from different people hide the account from suggestions**, until you look at it.
- Look at reports once a week. In the Neon console, SQL Editor:

```sql
select w.name, count(*) as reports, string_agg(distinct r.reason, ', ') as reasons, w.hidden, w.id
from echo_reports r join echo_users w on w.id = r.who_id
group by w.id order by reports desc;
```

- Remove an account (its friends, scores and sessions go with it): `delete from echo_users where id = '…';`
- Show one again that was reported unfairly: `delete from echo_reports where who_id = '…'; update echo_users set hidden = false where id = '…';`
- **Someone asks you by email to delete their account:** ask for the account name and recovery code. They can also use "Forgot" on the sign-in page with that code and then delete it themselves.

## Limits worth knowing

- Scores come from the phone. The server refuses impossible ones, but a determined cheat can still send a high score. There is no prize, so this is fine for now.
- Friends is refreshed when the app opens and once a minute while Home is open. There is no push message when a challenge arrives.
- Free plans of Vercel and Neon have limits, and Vercel's free plan is for non-commercial use. Once Echo Plus is on sale, check whether you need a paid plan.

## Test it on your computer

```bash
npm run server
```

```bash
VITE_ECHO_API=http://localhost:8787/api/echo npm run dev
```

Without `DATABASE_URL` the server keeps everything in memory and forgets it when it stops. `tests/community.test.ts` runs the real SQL on a small built-in Postgres. To run the same tests on a real one, through the live server's driver, point `ECHO_TEST_DATABASE` at an **empty** database: `ECHO_TEST_DATABASE='postgresql://…' npx vitest run tests/community.test.ts`. That was done on 2026-12-25 with Postgres 16, directly and through PgBouncer, with a Neon-style address.
