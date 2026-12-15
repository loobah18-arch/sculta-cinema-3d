# sculta-cinema-3d (v3.0)

Standalone **police / SWAT / rescue animated documentary + teaser Short generator** — **100% animation, narration, and open-license archive photos (zero raw bodycam footage)**.

## What It Generates Per Run
1. **Long Documentary (`1920×1080`, 16:9, ~25–28 min)** — 8 chapters blending:
   - **3D PBR diorama scenes** across 10 rooms (`command`, `street`, `house`, `rescue`, `museum`, `plane`, `vault`, `prison`, `desk`, `lighthouse`)
   - **Real open-license Wikimedia Commons archive photos** with smooth aspect-safe Ken Burns motion
   - **Animated chapter title cards**, **incident timelines**, and **schematic diagrams/maps**
   - **`chapters.txt`**, **`thumbnail.jpg`**, **`metadata-long.json`**, **`credits.md`**, **`sheet-long.jpg`**, and **`long-preview-75s.mp4`**
2. **Matching Teaser Short (`1080×1920`, 9:16, ~45–55 s)** — best hook and key clues from the exact same case, ending with a call-to-action pointing to the full documentary.

## Workflow Modes
- `long_and_short` *(default)* — builds both the 25–28 min documentary (`12` parallel runners) AND the matching teaser Short (`3` parallel runners) simultaneously.
- `long_only` — builds only the full widescreen documentary.
- `short_only` — builds a standalone Short using the 6 classic mystery cases or any custom topic.

## Flagship Built-In Case
- **`2010 San José Mine Rescue — 69 Days Underground`** (8 chapters, ~3,686 words, 12 verified Wikimedia Commons rescue photos, zero API keys required).
- Type any new police, SWAT, or rescue case into the `topic` workflow input to pull its full Wikipedia article and Wikimedia archive photos automatically (add `GROQ_API_KEY` in repo Secrets for AI chapter rewriting).

## Human Models (branch `feat/rocketbox-humans-long`)
The long documentary now stages **Microsoft Rocketbox rigged 3D humans** (MIT, via `ch-bas/rocketbox-threejs`) into every `3d` diorama beat: a male narrator figure and a female scene partner with real human proportions, eye blinks, word-synced mouth motion, and retargeted idle / walk / talk / listen / wave animations. Each narration beat picks the motion from its verbs (`src/actors.mjs`), so it works for any future topic without hand-authored scenes. The teaser Short and all 2D archival shots are unchanged.

Models and animation GLBs are downloaded once in `prep` and shipped with the `sculta-prep` artifact, so every sharded runner renders the same actors with no extra setup. If an asset fails to load, the documentary still renders normally without actors.
