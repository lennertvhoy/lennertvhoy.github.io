# lennertvhoy.github.io

I teach IT in Belgium and publish practical engineering guides, browser-native labs, and open-source and source-available tools for people who want to understand what their systems and AI coding agents are actually doing.

- **[Live Hub](https://lennertvhoy.github.io/):** Start-here overview with a 2:20 spoken English audio orientation, site-wide audio guide cross-links, `Overview | Practical | Deep Dive` depth switcher, symptom search (`⌘K` / `/`), 4 browser labs, and 8 open-source and source-available tools.
- **[Governing AI Agents](https://lennertvhoy.github.io/governing-ai-agents/):** Ten plain-English chapters opening in an executive-friendly Overview mode (with Practical and Deep Dive views on demand), covering shared file memory, independent verification, 2026 harness &amp; security boundaries, six real limits, why less scaffolding is needed as tools mature, human governance above AI execution (Layer 9), 11 inline diagrams, 38 curated copy-paste prompt templates, 4 execution shapes, 5 durable multi-agent workflow patterns, and a starter checklist, with printable A4 PDF and 10-chapter audio guide.
- **[Lenny Guides](https://lennertvhoy.github.io/Lenny_Guides/):** Practical guides on AI coding workflows, real failure postmortems, Linux and AMD ROCm (AMD's open-source Linux GPU stack) setups, Tailscale (mesh VPN) networking, and classroom teaching toolkits (all 36 guides in English, Dutch, and French, with English spoken audio companions).
- **[Interactive Labs](https://lennertvhoy.github.io/Lenny_Guides/interactive/):** Four runnable browser tools: Mutation Testing Lab, Context-Burn Simulator, FSRS-5 (a spaced-repetition memory model) Memory Decay Visualizer, and the 3D Aim Curve Benchmark.
- **[Tor-Routed Local Agent](https://lennertvhoy.github.io/field-notes/tor-routed-agent/):** Long-form field note (with spoken audio companion) on running a local open-weight model inside a Tor-only VM on a 16 GB AMD GPU.

## Repository layout & local verification

- `navigation.json` & `scripts/render_navigation.py`: single source of truth for the cross-site navigation (`Guides`, `Interactive Labs`, `Tools`, plus `GitHub` in the desktop header and `AI Agents Guide` + `GitHub` in the mobile bar; the Hub header also includes a `Field Notes` shortcut alongside those 3 canonical sections to surface standalone long-form essays routed under the `Guides` prefix).
- `index.html`, `styles.css`, `app.js`: main hub page, audio orientation player, and dynamic command palette loaded from `public-index.json`.
- `public-index.json`, `scripts/refresh_public_index.py`, `llms.txt`, `sitemap.xml`, `feed.xml`: machine-readable catalog and live URL/MP3 health verifier.

```bash
python3 scripts/render_navigation.py --check index.html
python3 scripts/refresh_public_index.py --check-urls --strict-new-urls
```

## License

Site code: MIT License. Guides and prose: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0). `ProjectState_Template`: ProjectState Free Use License (Teaching Rights Reserved).
