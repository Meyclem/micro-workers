#!/bin/bash
INPUT=$(cat)

FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty')

if [ -z "$FILE_PATH" ]; then
  exit 0
fi

PLANS_DIR="$CLAUDE_PROJECT_DIR/.claude/plans"

case "$FILE_PATH" in
  "$PLANS_DIR"/*) ;;
  *) exit 0 ;;
esac

FILENAME=$(basename "$FILE_PATH")

if [[ "$FILENAME" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}- ]]; then
  exit 0
fi

TITLE=$(grep -m 1 '^#' "$FILE_PATH" | sed 's/^#\+\s*//' | sed 's/\s*$//')

if [ -z "$TITLE" ]; then
  exit 0
fi

SLUG=$(echo "$TITLE" | tr '[:upper:]' '[:lower:]' | sed 's/[^a-z0-9-]/-/g' | sed 's/--*/-/g' | sed 's/^-//;s/-$//')
DATE_PREFIX=$(date +%Y-%m-%d)
NEW_FILENAME="${DATE_PREFIX}-${SLUG}.md"
NEW_PATH="${PLANS_DIR}/${NEW_FILENAME}"

if [ "$FILE_PATH" != "$NEW_PATH" ] && [ -f "$FILE_PATH" ]; then
  mv "$FILE_PATH" "$NEW_PATH"
fi

exit 0
