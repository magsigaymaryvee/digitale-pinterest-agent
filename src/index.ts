import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MODEL = "claude-sonnet-5";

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

Ground your pin ideas in whatever current Pinterest search trends you find via web
search for the given topic — don't invent trends. If search results are thin, say so
plainly rather than fabricating popularity claims.`;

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

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error(
      "ANTHROPIC_API_KEY is not set. Copy .env.example to .env and add your key from console.anthropic.com."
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
    `Research current Pinterest trends for this topic, then draft ${count} distinct pin ideas.`,
    `Format the output as a numbered list of pins, each with Title / Description / Hashtags / Visual concept on their own lines.`,
  ]
    .filter(Boolean)
    .join("\n");

  const anthropic = new Anthropic();

  console.log(`Researching "${topic}" and drafting ${count} pin ideas...\n`);

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 3 }],
    messages: [{ role: "user", content: userPrompt }],
  });

  const textBlocks = response.content.filter(
    (block): block is Anthropic.TextBlock => block.type === "text"
  );
  const output = textBlocks.map((b) => b.text).join("\n\n");

  if (!output.trim()) {
    console.error("No text content returned. Full response:", JSON.stringify(response, null, 2));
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
