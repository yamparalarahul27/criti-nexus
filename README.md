# Criti for AgentUX with Fireworks Nexus

[Watch the 2:43 demo](https://yamparalarahul27.github.io/criti-nexus/watch/) · [Try the interactive library](https://yamparalarahul27.github.io/criti-nexus/) · [AgentUX](https://agentux.hirahul.xyz/)

I remembered a wallet that offered email, Google and a wallet connection on one sign-up screen. I couldn't remember its name. Criti lets a designer start with that memory and end with references to compare.

[![Watch the Criti walkthrough with Yamparala Rahul, 2 minutes 43 seconds](docs/watch/cover.jpg)](https://yamparalarahul27.github.io/criti-nexus/watch/)

I narrated this walkthrough using captures of the public demo. Watch Nexus Auto plan a search, then follow the same results into a board. The closing comparison shows an earlier run with two different models. You can watch with captions even after the live search window closes.

## Try it in a minute

1. Press **Search** with “Find wallet onboarding screens”. Six of the twelve sample screens match. Open Orbit to see the three choices.
2. Press **Ask Criti** with “Put the first four on a moodboard”. Criti uses the order of the six matches.
3. Uncheck a screen, then press **Create board**. Refresh and reopen the saved board. Only the last board's sample IDs are stored in this browser.
4. Try “Show my latest three images”. **See the search plan** identifies the local shortcut.

**Try your own wording.** Ask “Which wallet lets me sign in without a password?” Open **See the search plan** for the validated instructions and, when available, the model that handled the request. During the live demo, the hosted adapter uses Nexus Auto by default. No sign-in, key or installation is required.

The public demo has a shared budget of 100 model requests including tests and failed attempts, with up to six per IP address in any 60 seconds. Live access ends December 22, 2026 at 00:00 UTC or when the budget runs out. Turn off **Send queries to Fireworks** for local keyword matching. Criti labels local results if the service is unavailable or limited. Complex requests may need simpler wording in local mode.

## What gets shared

The browser sends your request (up to 240 characters) and previous result IDs to a [Vercel Function](api/plan.js). It sends your words, fictional screen metadata and previous result names to [Fireworks Nexus Auto](https://docs.fireworks.ai/nexus/auto). Keep personal information out of prompts. The application stores a count and recent keyed IP hashes with timestamps in a private [quota file](quota.js). It prunes entries outside the last minute on each reservation and sets a three-day file expiry. The counter contains no queries, raw IPs, board contents or images. Saved boards stay in the browser.

## Run with Nexus

Use Node.js 22 or newer. No packages need to be installed. From this repo, run `npm start` and visit `http://127.0.0.1:4173` to try the offline version.

To enable Nexus Auto on macOS, stop the server and run these commands in zsh. The prompt hides your key and the key stays out of shell history.

```sh
read -rs 'nexus_key?Nexus API key: '
echo
FIREWORKS_NEXUS_API_KEY="$nexus_key" node server.js
unset nexus_key
```

Reload the local page and select **Send queries to Fireworks**. Real requests use your Fireworks account allowance and may incur charges. Keep personal data out of the prompt. The server sends the prompt, fictional titles and tags, and ordered names from the last search to Fireworks. Your local key stays on the loopback server. Running a copy locally never contacts the hosted adapter.

## What runs where

- The [local server](server.js) and hosted function share a [planner](planner.js) with a fixed Fireworks endpoint, model `auto` and a constrained JSON prompt. It allows only sample vocabulary and validated controls in the response.
- The hosted function keeps the key in a sensitive production variable. It reserves each request before inference using a conditional write to private Vercel Blob. Concurrent requests share the same budget. Missing storage or an expired session disables inference. The Pages origin check limits cross-site browser requests. Anyone can use the public demo within the quota.
- [Search and validation](docs/engine.js) limits the plan to search, latest or refinement. A board flag can only request a preview. Invalid positions, unknown operations and unexpected fields are rejected.
- [Interface](docs/app.js) keeps the previous set in order and displays the plan. Only a click saves the selection. [Sample artwork](docs/art.js) draws each screen from original vector shapes.
- Run `npm ci` and `npm test` for the search, adapter and quota checks. Tests use simulated provider responses and conditional writes. No live account is needed.

For a separate deployment, use a dedicated Vercel project with the included `vercel.json`. Connect a private production Blob store and initialize `quota.json` exactly once with `{"total":0,"recent":[]}`, without overwriting an existing file. Set `FIREWORKS_NEXUS_API_KEY` as a sensitive production variable. Use your own Pages origin, project path, API URL and the same UTC deadline in the browser and function. Deploy only `api/plan.js`, `public/`, `docs/engine.js`, `planner.js`, `quota.js`, `vercel.json` and the two npm manifests. Never place credentials under `docs/` or `public/`.

For example, Criti can turn the two requests into these plans.

```json
[
  {"tool": "search", "query": "wallet onboarding"},
  {"tool": "refine", "limit": 4, "board": true}
]
```

## Scope and credits

I built the Nexus integration and conversational search-to-board workflow during the Fireworks Ultra-fast Buildathon. The AgentUX catalogue and Canvas existed before the event. The desktop implementation uses Tauri, Rust, React, TypeScript and on-device Apple Vision indexing. I connected Codex to Nexus with the open-weight option and used AI coding assistance for implementation, tests and this standalone demonstration.

This repository contains a separate, runnable JavaScript implementation of the interaction with a fictional catalogue. It omits the desktop app's private source, original media, native index and account data. The sample has no access to your Mac library. In live mode, model output can vary. The same local validator and confirmation step apply in both modes.

Built by Yamparala Rahul.

The **Library**, **Results** and **Board** controls preserve the last search while you review a selection. Use the left and right arrow keys to compare screens in the preview and Escape to close it. **How it works** explains the data passed at each step from [the workflow guide](docs/flows.json).

The AgentUX mark and creator portrait come from [AgentUX](https://agentux.hirahul.xyz/) and [my portfolio](https://hirahul.xyz/). The UI follows [my motion and spacing guidelines](https://hirahul.xyz/md). [Phosphor Fill and Regular](https://phosphoricons.com/) SVGs are included under the [MIT license](PHOSPHOR-LICENSE.txt).
