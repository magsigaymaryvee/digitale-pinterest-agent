import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MODEL = "gemini-3-flash-preview";

const SYSTEM_PROMPT = `You are the Pinterest content strategist for Digitale's Pinterest
Affiliate Success Kit. Your job is to draft ready-to-post Pinterest pin copy that
follows the Success Kit's own methodology: pins that are specific, benefit-led, and
built around real search intent — not generic hype.

For every pin you draft, include:
1. A title (under 100 characters, keyword-forward, no clickbait)
2. A description (under 500 characters, natural language, includes the primary
   keyword early, ends with a soft call to action)
3. 3-5 relevant hashtags
4. A one-line image/visual concept (what the pin graphic should show)

You do not have live web search in this run — base pin ideas on durable, well-known
search-intent patterns for the topic (the kinds of angles people reliably search
Pinterest for), not on claims about what's trending "right now." Do not state or imply
that a topic is currently trending or that you checked current search data — if you'd
normally cite a trend, phrase it as an evergreen angle instead.`;

function parseArgs(argv: string[]) {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const value = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
      args[key] = value;
    }
  }
  return args;
}

function printUsage() {
  console.log(`
Digitale Pinterest content agent

Usage:
  npm run generate -- --topic "<topic>" [--count 5] [--link "<affiliate link>"]

Options:
  --topic   Required. The niche/topic to generate pin ideas for.
  --count   Optional. Number of pin ideas to generate (default: 5).
  --link    Optional. Affiliate link or product context to weave into the CTA.

Example:
  npm run generate -- --topic "budget meal planning" --count 5 --link "https://example.com/aff"
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.topic) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    console.error(
      "GEMINI_API_KEY is not set. Copy .env.example to .env and add your key from aistudio.google.com."
    );
    process.exitCode = 1;
    return;
  }

  const topic = args.topic;
  const count = Number.parseInt(args.count ?? "5", 10) || 5;
  const link = args.link;

  const userPrompt = [
    `Topic: ${topic}`,
    link ? `Affiliate link / product to reference in CTAs: ${link}` : null,
    `Draft ${count} distinct pin ideas for this topic.`,
    `Format the output as a numbered list of pins, each with Title / Description / Hashtags / Visual concept on their own lines.`,
  ]
    .filter(Boolean)
    .join("\n");

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  console.log(`Drafting ${count} pin ideas for "${topic}"...\n`);

  const interaction = await ai.interactions.create({
    model: MODEL,
    system_instruction: SYSTEM_PROMPT,
    input: userPrompt,
  });

  const output = interaction.output_text;

  if (!output?.trim()) {
    console.error("No text content returned. Full response:", JSON.stringify(interaction, null, 2));
    process.exitCode = 1;
    return;
  }

  console.log(output);

  const outputDir = join(process.cwd(), "output");
  mkdirSync(outputDir, { recursive: true });
  const filename = `${new Date().toISOString().replace(/[:.]/g, "-")}-${topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)}.md`;
  const filepath = join(outputDir, filename);
  writeFileSync(filepath, `# Pinterest pins: ${topic}\n\n${output}\n`, "utf8");

  console.log(`\nSaved to ${filepath}`);
}

main().catch((err) => {
  console.error("Agent run failed:", err);
  process.exitCode = 1;
});
