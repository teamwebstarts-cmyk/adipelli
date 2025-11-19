#!/bin/bash

# Load environment variables from the correct .env path
env_path="$(dirname "$(dirname "$0")")/.env"

if [[ -f "$env_path" ]]; then
  source "$env_path"
else
  echo "Error: .env file not found at $env_path!"
  exit 1
fi

# Map environment to URIs
declare -A env_uris=(
  [d]="$MONGO_DEV_URI"
  [s]="$MONGO_STAGE_URI"
  [p]="$MONGO_PROD_URI"
)

# Get environment from arguments
selected_env="$1"
if [[ -z "$selected_env" || -z "${env_uris[$selected_env]}" ]]; then
  echo "Usage: $0 [d|s|p]"
  echo "d - Development, s - Stage, p - Production"
  exit 1
fi

# Get the current date
current_date=$(date +"%Y-%m-%d")
backup_dir="skillr_${selected_env}_dump_$current_date"

# Create backup directory
mkdir -p "$backup_dir"

# Perform MongoDB backup
echo "Backing up ${selected_env} database..."
mongodump --uri="${env_uris[$selected_env]}" --out="./$backup_dir"

echo "Backup completed: $backup_dir"