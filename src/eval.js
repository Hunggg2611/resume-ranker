import { readFileSync, readdirSync } from "fs";
import { join, resolve } from "path";
import { extractResume } from "./extract.js";
import { scoreResume } from "./score.js";

async function main() {
  const labelsPath = resolve(process.argv[2] || "data/eval-labels.json");
  const labels = JSON.parse(readFileSync(labelsPath, "utf-8"));
  const jdText = readFileSync(resolve(labels.jd), "utf-8");
  const resumeDir = resolve("data/resumes");

  console.log(`Eval: ${labels.description}`);
  console.log(`Labels: ${labels.labels.length} candidates\n`);

  const results = [];

  for (const label of labels.labels) {
    const raw = readFileSync(join(resumeDir, label.file), "utf-8");
    const { data: resumeJson } = await extractResume(raw);
    const { score, reason } = await scoreResume(jdText, resumeJson);
    results.push({ ...label, name: resumeJson.name, score, reason });
    process.stdout.write(`  ✓ ${resumeJson.name}: ${score}/100\n`);
  }

  results.sort((a, b) => b.score - a.score);
  const predictedRanks = new Map();
  results.forEach((r, i) => predictedRanks.set(r.file, i + 1));

  console.log("\n" + "=".repeat(60));
  console.log("EVAL RESULTS");
  console.log("=".repeat(60));

  let matches = 0;
  let topMatch = false;
  let totalDisplacement = 0;

  for (const label of labels.labels) {
    const predicted = predictedRanks.get(label.file);
    const expected = label.expected_rank;
    const match = predicted === expected;
    if (match) matches++;
    if (label.expected_rank === 1 && predicted === 1) topMatch = true;
    totalDisplacement += Math.abs(predicted - expected);

    const result = results.find((r) => r.file === label.file);
    console.log(
      `\n  ${match ? "✓" : "✗"} ${result.name}`
    );
    console.log(`    Expected: #${expected}  |  Predicted: #${predicted}  |  Score: ${result.score}/100`);
    console.log(`    Reason: ${result.reason}`);
  }

  const accuracy = matches / labels.labels.length;
  const avgDisplacement = totalDisplacement / labels.labels.length;

  console.log("\n" + "-".repeat(60));
  console.log(`Exact rank match:   ${matches}/${labels.labels.length} (${(accuracy * 100).toFixed(0)}%)`);
  console.log(`Top candidate correct: ${topMatch ? "YES" : "NO"}`);
  console.log(`Avg rank displacement: ${avgDisplacement.toFixed(1)} positions`);
  console.log("-".repeat(60));
}

main().catch(console.error);
