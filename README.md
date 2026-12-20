# Criti for AgentUX × Fireworks Nexus

[Try the interactive library](https://yamparalarahul27.github.io/criti-nexus/) · [AgentUX](https://agentux.hirahul.xyz/)

I remembered a wallet that offered email, Google and a wallet connection on one sign-up screen. I couldn't remember its name. Criti lets a designer start with that memory and end with references to compare.

## Try it in a minute

1. Press **Search** with “Find wallet onboarding screens”. Six of the twelve sample screens match. Open Orbit to see the three choices.
2. Press **Ask Criti** with “Put the first four on a moodboard”. Criti uses the order of the six matches.
3. Uncheck a screen, then press **Create board**. Refresh and reopen the saved board. Only the last board's sample IDs are stored in this browser.
4. Try “Show my latest three images”. **See the search plan** identifies the local shortcut.

The public page runs a small keyword and position parser in the browser. It supports these examples and simple variations. It makes no inference calls. The same interface can use real Nexus requests when run locally.

## Run with Nexus

Use Node.js 22 or newer. No packages need to be installed. From this repo, run `npm start` and visit `http://127.0.0.1:4173` to try the offline version.

To enable Nexus Auto on macOS, stop the server and run these commands in zsh. The prompt hides your key and the key stays out of shell history.

```sh
read -rs 'nexus_key?Nexus API key: '
echo
FIREWORKS_NEXUS_API_KEY="$nexus_key" node server.js
unset nexus_key
```

Reload the local page and select **Use Nexus Auto**. Real requests use your Fireworks account allowance and may incur charges. Keep personal data out of the prompt. The server sends the prompt, fictional titles and tags, and ordered names from the last search to Fireworks. The key is used only by the loopback server. There is no browser key field or public proxy.

## What runs where

- [Local adapter](server.js) calls Fireworks chat completions with model `auto` and a constrained JSON planning prompt. It accepts requests from its own local origin. If planning fails, the interface shows the error.
- [Search and validation](docs/engine.js) limits the plan to search, latest or refinement. A board flag can only request a preview. Invalid positions, unknown operations and unexpected fields are rejected.
- [Interface](docs/app.js) keeps the previous set in order and displays the plan. Only a click saves the selection. [Sample artwork](docs/art.js) draws each screen from original vector shapes.
- `npm test` runs the search and adapter checks with an injected test response. No real account or network request to Fireworks is needed.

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

The AgentUX mark and creator portrait come from [AgentUX](https://agentux.hirahul.xyz/) and [my portfolio](https://hirahul.xyz/). The UI follows [my motion and spacing guidelines](https://hirahul.xyz/md). [Phosphor Regular](https://phosphoricons.com/) SVGs are included under the [MIT license](PHOSPHOR-LICENSE.txt).
