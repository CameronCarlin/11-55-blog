#!/bin/bash
# Watches the Obsidian vault and syncs whenever a note changes.
# Installed as the launchd agent com.eleven55.blogsync. Change a note's
# status to live and it publishes itself.

VAULT="${VAULT_BLOG_DIR:-$HOME/Blog}"
DIR="$(cd "$(dirname "$0")" && pwd)"

fswatch -o -r -l 3 --exclude '\.obsidian' --exclude '\.trash' --exclude '\.git' "$VAULT" \
| while read -r _; do
    sleep 1
    "$DIR/sync-blog.sh" --push
  done
