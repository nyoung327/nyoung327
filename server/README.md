# Pokrillion — going live

The game is two folders:

- `site/` — the game itself (HTML, JS, data.json, dex.json, sprites.png). Works on its own as a static site: Daily Dive, Unlimited, packs, archive, Pokédex, Pearl shop, stats, Qwilfish Party (vs bots + pass-and-play) and Score Battle (vs bots + challenge links).
- `server/` — a Cloudflare Worker that serves `site/` **and** turns on the online modes: public/private Score Battles with Elo rankings + leaderboard, public/private Qwilfish Party rooms, the **Daily Dive leaderboard** with live "% of today's divers said this" stats, **accounts** (claimed names), **friend leagues**, **monthly ranked seasons**, **real rarity learned from players**, and your private **review page** for missing answers and reported names.

## Deploy WITHOUT installing anything (recommended)

Cloudflare can build and deploy straight from GitHub, so you never need Node on your computer.

1. Make a free account on **github.com** and a free account on **dash.cloudflare.com**.
2. On GitHub: **New repository** → name it `pokrillion` → Private → Create. Then **uploading an existing file** → drag in **everything inside** the unzipped Pokrillion folder (`site`, `server`, `build` and `wrangler.toml`), not the folder itself → Commit. On GitHub you should see those four at the top of the repo. (Never upload `server/.dev.vars`; it isn't in the zip.)
3. On Cloudflare: **Workers & Pages → Create → Import a repository** → connect GitHub → pick `pokrillion`.
   - Project name: `pokrillion` (it must match `name` in `server/wrangler.toml`)
   - **Root directory: `server`** (leaving it empty also works now: the repo has a `wrangler.toml` at the top too)
   - Build command: leave empty. Deploy command: `npx wrangler deploy`
   - **Save and Deploy.** About a minute later you get a link like `https://pokrillion.<you>.workers.dev`.
4. Worker → **Settings → Variables and Secrets → Add** (NOT the "Build" variables). For each one, type the name in **Key**, the password in **Value**, and tick the **secret / encrypt** box so nobody can read it back:
   - (Optional) Key `ADMIN_KEY`, Value = a long password. A spare key: it also opens the Hall of Origin and the /admin page. The normal Hall passcode stays **67420** either way.
   Click **Deploy** (or Save and deploy). Secrets survive every future deploy; an unticked plain variable can get wiped by the next one.
   Want a link without the random middle part? Change it in **Workers & Pages → (right side) Subdomain → Change**, or buy a domain (~$10/yr) and add it under your Worker → **Settings → Domains & Routes → Add → Custom domain**.
5. Open your link. Done. **Every time new files land in the GitHub repo, Cloudflare deploys them by itself.** Updates become: start the pause in the Hall of Origin → upload the changed files to GitHub (or connect the repo to Claude so it can push them for you) → wait a minute → resume.

## Deploy from your own computer (only if you prefer the terminal)


1. Install Node.js 20+ from nodejs.org.
2. Make a free account at dash.cloudflare.com.
3. In a terminal:
   ```
   cd server
   npm install
   npx wrangler login        # opens the browser, click Allow
   npx wrangler deploy
   ```
4. Set your admin key (this unlocks your private review page). Pick a long random password, then:
   ```
   npx wrangler secret put ADMIN_KEY
   ```
   Paste it when asked. Keep it secret; it is the only thing protecting /admin.
   Also set your own Hall of Origin passcode so the live gate does not use the starting code `67420`:
   ```
   npx wrangler secret put ADMIN_PASSCODE
   ```
   (Any numbers or words. You can change it later from the console's "The Gate" tab.)
5. Wrangler prints a URL like `https://pokrillion.<your-name>.workers.dev`. That's the live game with online modes on.
6. Own domain (optional): Cloudflare dashboard → Workers & Pages → pokrillion → Settings → Domains & Routes → Add custom domain.

To test locally first: make a file `server/.dev.vars` containing `ADMIN_KEY="anything"`, run `npx wrangler dev`, then open http://127.0.0.1:8787 in two different browsers.

## Pre-flight checklist (do these once before you share the link)

- [ ] `npx wrangler deploy --dry-run` runs with no errors (it lists the ROOM, LOBBY, LEAGUE and ASSETS bindings).
- [ ] `ADMIN_KEY` and `ADMIN_PASSCODE` are set with `npx wrangler secret put` (check with `npx wrangler secret list`).
- [ ] `server/.dev.vars` is NOT uploaded anywhere or shared. It is only for local testing and is listed in `.gitignore`.
- [ ] Open the live URL in two browsers: claim a name in one, start a private Score Battle and join it from the other.
- [ ] Open the Hall of Origin with your new passcode and check the Overview tab shows the visitor you just made.
- [ ] Logs: Cloudflare dashboard → Workers & Pages → pokrillion → Logs (turned on in `wrangler.toml`).

## Updating (the safe routine)

A deploy never erases progress: pearls, partners and streaks live on each player's device, and accounts, leaderboards and leagues live in the server's database, which a deploy doesn't touch. The only things an update can cut off are online matches that are mid-game and answers sent during the 30 seconds the server restarts. So:

1. Hall of Origin → **Updates** → pick "Online play only" (or "Everything") and a countdown (5 min is good) → **Start the countdown**. Every player sees a banner. A restore point is saved automatically.
2. **Download full backup** (keep the file).
3. Put the changed files in the GitHub repo (bump the version in `site/sw.js`). Cloudflare deploys them automatically in about a minute. (Terminal users: `npx wrangler deploy` in `server`.)
4. **Resume the game.** Players see "The update is done" within a minute.

If something goes wrong: Updates → **Rewind** (to a restore point or a time up to 30 days ago, live site only) or **Restore from a backup file**. Both save a restore point first, so they can be undone.
Daily Dive answers that fail to send are kept on the player's device and re-sent automatically. Players can also download/load their own save in Settings.

## Updating checklist

The site has a service worker (`site/sw.js`) so it installs like an app and loads instantly. When you deploy changes, bump `VERSION` at the top of `sw.js` (e.g. `pokrillion-v20` → `pokrillion-v21`) so players get the new files. This copy is already bumped for this release.

## Daily leaderboard + crowd %
- Every Daily Dive answer is checked **on the server** (the same answer key as the game), so nobody can post a fake score from the browser console.
- Each diver counts once per day (by their device id). Their first answer to each prompt is what counts.
- The percentage line appears after the reveal in Daily mode. The rank panel shows on the results screen. The full board is under More → Today's leaderboard.
- Without the server (for example the Claude preview), these quietly hide themselves. Everything else still works.

## Your review page (/admin)

Open `https://your-site/admin` and type your Hall passcode or your ADMIN_KEY. Easier: in the Hall of Origin, click **Answer review ↗** at the top and it opens already unlocked. Anyone can load that address, but without a key it shows a locked screen and the server refuses every action.

If `/admin` shows "The server code isn't running", your deploy only has the game files: set **Root directory** to `server` (or leave it empty; there's a `wrangler.toml` at the top of the repo too) and redeploy.

- **Missing answers**: everything players sent with "Missing an answer?", grouped and counted. Pick a tier and press **Add**, or **Dismiss**. Added answers go live for every player within about 10 minutes. No redeploy.
- **Add an answer**: search any prompt and add an answer yourself.
- **Added answers**: everything you added, with **Remove**.
- **Names**: names players reported with the ⚑ flag. **Reset name** renames them to DiverXXXX and frees the name. **Hide from boards** removes them from every leaderboard (and **Unhide** undoes it).
- **Rarity**: which prompts have switched to real player data.

## Accounts (no email, no password)

In Settings, a player types a name and taps **Claim this name**. The server checks it is free and not rude, then shows a **recovery code** (like `KX7P-2M9Q-R4TA`). Name + code logs them in on another device. A claimed name gets a ✓ on leaderboards, and nobody else can use it. Pearls, skins and dive history stay on each device; name, rankings and leagues follow the account.

## Friend leagues

More → Friend leagues → create one, then share the invite link (`…/#fl-CODE`). Members see a Daily Dive board with only their group, and their league rank shows on results. Up to 100 divers per league, 10 leagues per diver.

## Ranked seasons

Score Battle ratings reset softly every calendar month (halfway back to 1000). Finishing a season with 5+ battles earns a badge forever: 🏆 champion, 🥈 top 3, 🎖️ top 10, 🎗️ ranked.

## Real rarity

Every valid answer (Daily Dive, Unlimited, packs, archive and Score Battles) is counted once per diver per prompt. When a prompt reaches 150 answers it switches from my estimates to real percentages, updated every 6 hours. Every prompt still keeps all six tiers, so the best possible score never drops. The reveal line then says "X% of N divers named this" instead of "Est.".

## Special dives

Starting Sunday, Dec 6, 2026: every **Sunday** is an **Abyss Dive** (only the hardest prompts) and every **Wednesday** is a **theme day** that rotates weekly (Pokémon GO, Anime, Legends & Forms, Battle, Name Game, Looks, Pokédex, Type). Other days are normal. Past dives never change.

## Pokémon forms

205 forms are their own answers: every regional form (Alolan, Galarian, Hisuian, Paldean), every Mega and Primal (including Legends: Z-A), and big alternate forms like Wash Rotom, Origin Forme Giratina, Ice Rider Calyrex and Bloodmoon Ursaluna. Gigantamax, Totem and cosmetic forms (Pikachu caps, Vivillon patterns) are not included.

- A form is its own answer when it fits a prompt its normal version doesn't (Alolan Ninetales for Ice, Hisuian Samurott for Dark, Mega Charizard X for Dragon) and gets its own rarity.
- If both fit, the form counts as the normal Pokémon (Hisuian Samurott on "Water-type" = Samurott), so nobody farms points by adding "Mega".
- Typing the normal name when only a form fits gets the form ("Ninetales" on an Ice prompt = Alolan Ninetales).
- Prompts about the Pokémon itself (generation, evolution, name, anime, GO…) treat any form as its normal species.
- The Pokédex lists forms next to their Pokémon, with a filter for regional forms and Megas.

## Link previews and visitor stats

- Pasting your link in iMessage, Discord, etc. shows the `og.png` card automatically (the server fills in your site's address).
- Free visitor stats: Cloudflare dashboard → Analytics & Logs → Web Analytics → Add a site → copy the token. Then `npx wrangler secret put CF_ANALYTICS_TOKEN`, paste it, and `npx wrangler deploy`. No cookies, no banner needed.

## Costs (the free plan, in plain words)

Everything here runs on Cloudflare's **free** plan. The limits reset every day at midnight UTC:
- **Game files** (pictures, code, data): free and unlimited.
- **Worker requests** (every `/api/...` call): 100,000 a day.
- **Durable Objects** (accounts, leaderboards, online rooms): 100,000 requests a day, and 13,000 GB-s of "awake time" a day. Online-match messages count at 20 messages = 1 request.
- **Database storage**: 5 GB total. Pokrillion uses a few MB.
- **Logs**: 200,000 log lines a day, kept 3 days.

Rough math: one diver doing a Daily Dive plus a couple of Unlimited dives is ~25 requests. So ~3,000 active divers a day fits.
If you go over, extra requests **fail with an error until the daily reset** (solo dives still work offline-style; online parts error). No surprise bill: the free plan can't charge you. If it ever gets that big, Workers Paid is $5/month and includes 10 million requests.

## Keep it safe (legal)

- Never charge money, run ads or take donations. Fan projects that make money are the ones that get takedowns.
- Pearls are free-to-earn (shinies give 1, inside the same daily cap), cosmetic-only, and can't be bought. Keep it that way.
- Keep the "unofficial fan game" line (it's in More → footer).
- Don't pitch it to gaming press.

## The Hall of Origin (hidden admin)
On the home screen, click the light at the top of the lighthouse. Tap Arceus and speak the passcode (starts as `67420`).
- On the live site the **server** checks the passcode and gives your browser a 12-hour admin token. Five wrong tries lock the gate for 10 minutes.
- Change the passcode from the console's "The Gate" tab. It's stored (hashed) in the League database. To reset a forgotten passcode, set a Worker variable `ADMIN_PASSCODE` and delete the `passhash` row, or just use the `/admin` page with your `ADMIN_KEY`.
- In an offline copy (no server) the gate is checked on the device and only unlocks local tools (your own pearls, test buttons).
- Console tabs: Overview (players today, D1/D7 retention, pearl economy), Review (suspicious saves + late Daily answers, reported names, bans), Players (look up anyone: pearls, items, save history with roll back, ledger), Codes (Pelipper Post promo codes), Pearls, Flags (pearl multiplier, turn modes off, Delibird, home note), Broadcast, Test Lab, Updates (pause, backup, rewind), Team (mods + helpers with their own passcodes), The Gate, Log (who did what, and why).
- Roles: **owner** (your passcode / ADMIN_KEY: everything), **mod** (bans, gifts, codes, broadcasts, fixing saves), **helper** (reviews, lookups). Only the owner can pause, back up, rewind, change flags or manage the team.
- Bans need a reason and a length (1 day to forever); the player sees the reason. Every edit to a player asks "why" and is written to the Log with your name.
- Promo codes: Codes tab → make one (pearls and/or an item like `trainer:t_rocket`). Players open them in More → Mystery Gift. The server checks it, so each diver gets it once and nobody can fake one. Needs a claimed name.

## Easter eggs (owner's cheat sheet, keep this private)
All of them can be tested from the Hall of Origin console → Test Lab (practice battles never use up tries).
- **Kyogre**: tap Kyogre during the intro, then tap the sun 5 times. Weekly, 3 tries. Reward: Kyogre + Primordial Sea.
- **Groudon**: after Kyogre, tap the trembling island 5 times (on phones its head rises below the menu). Reward: Groudon + Desolate Land.
- **Rayquaza**: after Groudon, tap it when it flies across the sky. Reward: Rayquaza + Sky Pillar.
- **Darkrai**: midnight to 3 am, tap it drifting in the sea. Dark-only battle. Reward: Darkrai + New Moon.
- **Lugia**: during a Lapras ride, tap its silhouette crossing the moon. Reward: Lugia + Whirl Islands.
- **Jirachi**: during a Lapras ride, tap the golden shooting star. One wish a week (Jirachi, Starfall Sea or 150 pearls).
- **Lapras**: tap it when it swims by. Tap normal shooting stars for wishes (+1 pearl each, first ride of the day).
- **Gyarados**: tap your Magikarp 10 times.  **MissingNo.**: type "MissingNo" in the Pokédex.  **Mew**: appears during dives.
- **Ditto**: a swimmer with Ditto's face (every couple of minutes). **Wishiwashi**: tap the tiny fish 10 times (3 tries a day).
- **Manaphy**: reach 6,000 m in a dive, then do 3 Daily Dives on different days.
- **Delibird**: all of December + Jan 1 (or force it on/off in Flags), presents on the sea; the 10th present is Delibird.
- **Hoopa**: once a day after your 3rd dive, it steals your partner when you get home. 5 rings, 1 question each, no misses.
- **Deoxys**: a meteor falls a few times a day until you catch it. 30 seconds to name 12 Psychic types.
- **Unown**: about 1 dive in 3, Unown spell the name of an easter-egg Pokémon you haven't found yet, under the question.
