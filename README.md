# Resume Ranker

AI-powered resume ranking agent for recruiters. Input a job description + a folder of resumes → get ranked candidates with fit scores, one-line reasons, and per-resume cost tracking.

Built with Claude (Anthropic SDK). Designed for US recruiting/staffing firms processing high volumes of candidates.

## How it works

```
Raw resume text → Claude extracts structured JSON → Claude scores against JD → Ranked output
```

Each resume goes through two LLM calls:
1. **Extract** — messy resume text → clean JSON (name, skills, experience, education)
2. **Score** — structured resume + job description → 0–100 fit score + one-sentence reason

Results are sorted by score and printed with token cost per resume.

## Quick start

```bash
npm install
export ANTHROPIC_API_KEY=sk-ant-...

# Step 1: Extract one resume to JSON
node src/extract.js data/resumes/alex-chen.txt

# Step 2: Score one resume against a JD
node src/score.js

# Step 3: Rank all resumes in a folder
node src/rank.js

# Step 4: Run eval against hand-labeled rankings
node src/eval.js
```

## Sample output

```
======================================================================
RANKED CANDIDATES
======================================================================

  #1  Alex Chen — 92/100  [██████████████████░░]
      Excellent match: 6+ yrs React/Node/AWS, mentoring, microservices.
      Cost: $0.0168

  #2  Rachel Nguyen — 25/100  [█████░░░░░░░░░░░░░░░]
      Strong PM background but lacks hands-on engineering skills.
      Cost: $0.0190

  #3  Jordan Taylor — 15/100  [███░░░░░░░░░░░░░░░░░]
      Recent grad, no software development experience.
      Cost: $0.0142

  #4  Maria Santos — 5/100  [█░░░░░░░░░░░░░░░░░░░]
      Registered nurse, completely different field.
      Cost: $0.0153

  #5  Priya Patel — 5/100  [█░░░░░░░░░░░░░░░░░░░]
      Marketing coordinator, no engineering background.
      Cost: $0.0179

----------------------------------------------------------------------
TOTAL: 12,859 tokens | $0.083
  Per resume avg: $0.017
----------------------------------------------------------------------
```

## Eval

Hand-labeled 5 candidates against a Senior Full-Stack Engineer JD, then checked whether the agent's ranking agrees:

```
Exact rank match:   5/5 (100%)
Top candidate correct: YES
Avg rank displacement: 0.0 positions
```

To run your own eval, edit `data/eval-labels.json` with your expected rankings.

## Cost

Uses Claude Sonnet. ~$0.017 per resume (extract + score). A batch of 100 resumes costs ~$1.70.

## Project structure

```
resume-ranker/
├── src/
│   ├── extract.js      # Resume → structured JSON
│   ├── score.js        # JD + resume → fit score
│   ├── rank.js         # Batch rank + cost tracking
│   ├── eval.js         # Eval against labeled data
│   ├── client.js       # Anthropic SDK setup
│   ├── cost.js         # Token cost calculation
│   └── parse-json.js   # Strip markdown fences from LLM output
├── data/
│   ├── jd.txt          # Sample job description
│   ├── eval-labels.json
│   └── resumes/        # Sample resume text files
└── package.json
```

## License

MIT
