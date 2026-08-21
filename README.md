# Digitale Pinterest Agent

A personal agent that researches current Pinterest trends for a topic (via live web
search) and drafts ready-to-post pin copy — title, description, hashtags, and a
visual concept for each idea. Built to exercise the same methodology sold in
Digitale's Pinterest Affiliate Success Kit.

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

Each run is a single Claude API request (model: `claude-sonnet-5`) with the
Anthropic-hosted `web_search` tool enabled. Claude searches for current Pinterest
trends related to your topic, then drafts the requested number of pin ideas grounded
in what it found — it's instructed not to invent trend/popularity claims.
