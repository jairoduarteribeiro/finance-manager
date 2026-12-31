#!/usr/bin/env sh
set -eu

printf '%s\n' 'Checking shell scripts with ShellCheck'
# Use the working tree so this also runs in the pre-commit snapshot without .git.
find . \( -name .git -o -name node_modules -o -name .agents -o -name .claude \
  -o -name .next -o -name out -o -name build -o -name coverage \
  -o -name playwright-report -o -name test-results -o -name blob-report \
  -o -path './playwright/.cache' -o -path './src/shared/infrastructure/generated' \
  -o -path './prototype/dist-proto' -o -path './prototype/.proto' \
  -o -path './.husky/_' \) -prune -o \
  -type f \( -name '*.sh' -o -path './.husky/pre-commit' \) -exec shellcheck {} +

printf '%s\n' 'Checking Markdown with markdownlint'
bun --bun markdownlint-cli2

printf '%s\n' 'Checking GitHub Actions workflows with actionlint'
find .github/workflows -maxdepth 1 -type f \( -name '*.yml' -o -name '*.yaml' \) \
  -exec actionlint -pyflakes= {} +

printf '%s\n' 'Checking Dockerfile with Hadolint'
hadolint Dockerfile
