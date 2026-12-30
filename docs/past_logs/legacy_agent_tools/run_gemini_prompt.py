#!/usr/bin/env python3
import os
import sys
import json
import urllib.request
import urllib.error
from pathlib import Path

repo_root = Path(__file__).resolve().parent.parent
system_prompt_path = repo_root / 'docs' / 'gemini_system_prompt_ja.txt'
prompt_file_arg = sys.argv[1] if len(sys.argv) > 1 else None
api_key = os.environ.get('GEMINI_API_KEY')


def read_text(path: Path) -> str:
    return path.read_text(encoding='utf-8')


def print_usage() -> None:
    print('Usage:')
    print('  python3 docs/run_gemini_prompt.py <prompt-file>')
    print('')
    print('Example:')
    print('  python3 docs/run_gemini_prompt.py docs/AGENT_GUIDELINES_JA.md')
    print('')
    print('Set your API key before running:')
    print('  export GEMINI_API_KEY="my_key"')


if not prompt_file_arg:
    print_usage()
    sys.exit(1)

if not api_key:
    api_key = input('Enter your Gemini API key: ').strip()

if not api_key:
    print('GEMINI_API_KEY is not set.', file=sys.stderr)
    print('Please enter it when prompted or set it in your shell before running this script.', file=sys.stderr)
    sys.exit(1)

prompt_file_path = Path(prompt_file_arg).resolve() if Path(prompt_file_arg).is_absolute() else (repo_root / prompt_file_arg).resolve()
if not prompt_file_path.exists():
    print(f'Prompt file not found: {prompt_file_path}', file=sys.stderr)
    sys.exit(1)

system_prompt = read_text(system_prompt_path)
user_prompt = read_text(prompt_file_path)

payload = {
    'contents': [
        {
            'role': 'user',
            'parts': [{'text': f'System Prompt:\n{system_prompt}\n\nUser Request:\n{user_prompt}'}],
        }
    ]
}

url = f'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key={api_key}'
req = urllib.request.Request(
    url,
    data=json.dumps(payload).encode('utf-8'),
    headers={'Content-Type': 'application/json'},
    method='POST',
)

try:
    with urllib.request.urlopen(req, timeout=60) as res:
        body = res.read().decode('utf-8')
        data = json.loads(body)
        output = data.get('candidates', [{}])[0].get('content', {}).get('parts', [{}])[0].get('text', '(no response)')
        print(output)
except urllib.error.HTTPError as e:
    print(f'Gemini API request failed: {e.code} {e.read().decode("utf-8")}', file=sys.stderr)
    sys.exit(1)
except Exception as e:
    print(str(e), file=sys.stderr)
    sys.exit(1)
