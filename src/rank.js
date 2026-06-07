import { readFileSync, readdirSync } from "fs";
import { join, resolve } from "path";
import { extractResume } from "./extract.js";
import { scoreResume } from "./score.js";
import { formatCost } from "./cost.js";

async function main() {
  const resumeDir = resolve(process.argv[2] || "data/resumes");
  const jdPath = resolve(process.argv[3] || "data/jd.txt");

  const jdText = readFileSync(jdPath, "utf-8");
  const files = readdirSync(resumeDir).filter((f) => f.endsWith(".txt"));

  console.log(`Job: ${jdPath}`);
  console.log(`Resumes: ${files.length} in ${resumeDir}\n`);
  console.log("Processing...\n");

  const results = [];
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalDollars = 0;

  for (const file of files) {
    const raw = readFileSync(join(resumeDir, file), "utf-8");

    const { data: resumeJson, cost: extractCost } = await extractResume(raw);
    const { score, reason, cost: scoreCost } = await scoreResume(
      jdText,
      resumeJson
    );

    const perResumeCost = extractCost.totalCost + scoreCost.totalCost;
    totalInputTokens += extractCost.input_tokens + scoreCost.input_tokens;
    totalOutputTokens += extractCost.output_tokens + scoreCost.output_tokens;
    totalDollars += perResumeCost;

    results.push({
      file,
      name: resumeJson.name,
      role: resumeJson.role,
      score,
      reason,
      cost: perResumeCost,
    });

    process.stdout.write(`  ✓ ${resumeJson.name} — ${score}/100\n`);
  }

  results.sort((a, b) => b.score - a.score);

  console.log("\n" + "=".repeat(70));
  console.log("RANKED CANDIDATES");
  console.log("=".repeat(70));

  results.forEach((r, i) => {
    const bar = "█".repeat(Math.round(r.score / 5)) + "░".repeat(20 - Math.round(r.score / 5));
    console.log(
      `\n  #${i + 1}  ${r.name} — ${r.score}/100  [${bar}]`
    );
    console.log(`      ${r.reason}`);
    console.log(`      Cost: $${r.cost.toFixed(6)}`);
  });

  console.log("\n" + "-".repeat(70));
  console.log(
    `TOTAL: ${totalInputTokens + totalOutputTokens} tokens | $${totalDollars.toFixed(6)}`
  );
  console.log(
    `  Per resume avg: $${(totalDollars / results.length).toFixed(6)}`
  );
  console.log("-".repeat(70));
}

main().catch(console.error);
