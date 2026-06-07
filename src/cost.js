const PRICING = {
  "claude-sonnet-4-20250514": { input: 3.0, output: 15.0 },
  "claude-haiku-4-5-20251001": { input: 0.80, output: 4.0 },
};

export function calculateCost(usage, model) {
  const rates = PRICING[model] || PRICING["claude-sonnet-4-20250514"];
  const inputCost = (usage.input_tokens / 1_000_000) * rates.input;
  const outputCost = (usage.output_tokens / 1_000_000) * rates.output;
  return { inputCost, outputCost, totalCost: inputCost + outputCost, ...usage };
}

export function formatCost(cost) {
  return `$${cost.totalCost.toFixed(6)} (${cost.input_tokens} in / ${cost.output_tokens} out)`;
}
