import Anthropic from "@anthropic-ai/sdk";

let _client;

export function getClient() {
  if (!_client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error("Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add your key.");
      process.exit(1);
    }
    _client = new Anthropic();
  }
  return _client;
}

export const MODEL = "claude-sonnet-4-20250514";
