# Digitale Pinterest Agent

A personal agent that drafts ready-to-post Pinterest pin copy — title, description,
hashtags, and a visual concept for each idea — for a given topic. Built to exercise
the same methodology sold in Digitale's Pinterest Affiliate Success Kit.

**No live web search**: Gemini's Google Search grounding tool requires a paid tier
(confirmed by testing — it 429s on the free tier even though plain generation
doesn't). Pin ideas are based on the model's general knowledge of durable
search-intent patterns, not real-time trend data. The prompt explicitly avoids
claiming anything is "currently trending." If you later add Cloud Billing to your
Google AI Studio project, grounding can be re-enabled by adding
`tools: [{ type: "google_search" }]` back to the `interactions.create` call in
`src/index.ts`.

## Setup

```bash
npm install
cp .env.example .env
# then edit .env and add your ANTHROPIC_API_KEY from console.anthropic.com
```

## Usage

```bash
npm run generate -- --topic "budget meal planning" --count 5
```

With an affiliate link to weave into the calls to action:

```bash
npm run generate -- --topic "budget meal planning" --count 5 --link "https://example.com/aff"
```

Output prints to the terminal and is also saved as a timestamped Markdown file under
`output/` (gitignored).

## How it works

Each run is a single Gemini API request (model: `gemini-3-flash-preview`, via the
`interactions.create` API) that drafts the requested number of pin ideas based on
the model's own knowledge of the topic — see the note above on why live search
grounding isn't used.
