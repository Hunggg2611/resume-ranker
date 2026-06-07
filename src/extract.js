import { readFileSync, readdirSync } from "fs";
import { join, resolve } from "path";
import { getClient, MODEL } from "./client.js";
import { calculateCost, formatCost } from "./cost.js";
import { parseJSON } from "./parse-json.js";

const SCHEMA = {
  name: "string",
  role: "string",
  summary: "string (2-3 sentences)",
  skills: ["string"],
  experience: [
    {
      company: "string",
      title: "string",
      dates: "string",
      bullets: ["string"],
    },
  ],
  education: [{ school: "string", degree: "string", year: "string" }],
  certifications: ["string"],
};

const SYSTEM_PROMPT = `You are a resume parser. Extract structured JSON from raw resume text.
Return ONLY valid JSON matching this schema — no markdown, no explanation:
${JSON.stringify(SCHEMA, null, 2)}

Rules:
- Clean up formatting (remove stray bullets, normalize dates)
- Keep content factual — do not embellish or invent
- If a field is missing, use an empty string or empty array
- Standardize skill names (e.g. "javascript" → "JavaScript")`;

export async function extractResume(rawText) {
  const client = getClient();
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: rawText }],
  });

  const text = response.content[0].text;
  const json = parseJSON(text);
  const cost = calculateCost(response.usage, MODEL);
  return { data: json, cost };
}

async function main() {
  const resumeDir = resolve("data/resumes");
  const target = process.argv[2];

  if (target) {
    const raw = readFileSync(resolve(target), "utf-8");
    const { data, cost } = await extractResume(raw);
    console.log(JSON.stringify(data, null, 2));
    console.log(`\nCost: ${formatCost(cost)}`);
    return;
  }

  const files = readdirSync(resumeDir).filter((f) => f.endsWith(".txt"));
  console.log(`Found ${files.length} resumes in ${resumeDir}\n`);

  for (const file of files) {
    const raw = readFileSync(join(resumeDir, file), "utf-8");
    const { data, cost } = await extractResume(raw);
    console.log(`--- ${file} → ${data.name} (${data.role}) ---`);
    console.log(`  Skills: ${data.skills.join(", ")}`);
    console.log(`  Experience: ${data.experience.length} roles`);
    console.log(`  Cost: ${formatCost(cost)}\n`);
  }
}

main().catch(console.error);
