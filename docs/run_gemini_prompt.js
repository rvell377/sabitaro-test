#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const repoRoot = path.resolve(__dirname, '..');
const systemPromptPath = path.join(repoRoot, 'docs', 'gemini_system_prompt_ja.txt');
const promptFileArg = process.argv[2];

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function printUsage() {
  console.log('Usage:');
  console.log('  node docs/run_gemini_prompt.js <prompt-file>');
  console.log('');
  console.log('Example:');
  console.log('  node docs/run_gemini_prompt.js docs/AGENT_GUIDELINES_JA.md');
  console.log('');
  console.log('If GEMINI_API_KEY is not set, the script will prompt for it.');
}

function askForApiKey() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question('Enter your Gemini API key: ', (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  if (!promptFileArg) {
    printUsage();
    process.exit(1);
  }

  let apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    apiKey = await askForApiKey();
  }

  if (!apiKey) {
    console.error('GEMINI_API_KEY is not set.');
    console.error('Please enter it when prompted or set it in your shell before running this script.');
    process.exit(1);
  }

  const promptFilePath = path.isAbsolute(promptFileArg)
    ? promptFileArg
    : path.resolve(repoRoot, promptFileArg);

  if (!fs.existsSync(promptFilePath)) {
    console.error(`Prompt file not found: ${promptFilePath}`);
    process.exit(1);
  }

  const systemPrompt = readText(systemPromptPath);
  const userPrompt = readText(promptFilePath);

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `System Prompt:\n${systemPrompt}\n\nUser Request:\n${userPrompt}` }],
      },
    ],
  };

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Gemini API request failed: ${res.status} ${text}`);
  }

  const data = JSON.parse(text);
  const output = data?.candidates?.[0]?.content?.parts?.[0]?.text || '(no response)';
  console.log(output);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
