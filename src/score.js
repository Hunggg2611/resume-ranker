import { readFileSync } from "fs";
import { resolve } from "path";
import { getClient, MODEL } from "./client.js";
import { extractResume } from "./extract.js";
import { calculateCost, formatCost } from "./cost.js";
import { parseJSON } from "./parse-json.js";

const SYSTEM_PROMPT = `You are a recruiting assistant. Given a job description and a candidate's structured resume, evaluate how well the candidate fits the role.

Return ONLY valid JSON with exactly these fields — no markdown, no explanation:
{
  "score": <integer 0-100>,
  "reason": "<one sentence explaining the score>"
}

Scoring guide:
- 90-100: Near-perfect match — meets all requirements, strong nice-to-haves
- 70-89: Strong match — meets most requirements, some gaps
- 50-69: Partial match — meets some requirements but significant gaps
- 30-49: Weak match — few relevant skills, different domain
- 0-29: No match — completely different field/level`;

export async function scoreResume(jdText, resumeJson) {
  const client = getClient();
  const prompt = `## Job Description\n${jdText}\n\n## Candidate Resume (structured)\n${JSON.stringify(resumeJson, null, 2)}`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 256,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  const text = response.content[0].text;
  const result = parseJSON(text);
  const cost = calculateCost(response.usage, MODEL);
  return { score: result.score, reason: result.reason, cost };
}

async function main() {
  const resumePath = process.argv[2] || "data/resumes/alex-chen.txt";
  const jdPath = process.argv[3] || "data/jd.txt";

  const jdText = readFileSync(resolve(jdPath), "utf-8");
  const rawResume = readFileSync(resolve(resumePath), "utf-8");

  console.log(`Extracting resume: ${resumePath}`);
  const { data: resumeJson, cost: extractCost } = await extractResume(rawResume);
  console.log(`  → ${resumeJson.name} (${resumeJson.role})`);
  console.log(`  Extract cost: ${formatCost(extractCost)}\n`);

  console.log(`Scoring against JD...`);
  const { score, reason, cost: scoreCost } = await scoreResume(jdText, resumeJson);
  console.log(`  Score: ${score}/100`);
  console.log(`  Reason: ${reason}`);
  console.log(`  Score cost: ${formatCost(scoreCost)}\n`);

  const totalCost = extractCost.totalCost + scoreCost.totalCost;
  console.log(`Total cost: $${totalCost.toFixed(6)}`);
}

main().catch(console.error);
