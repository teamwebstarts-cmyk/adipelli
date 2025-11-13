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

# Collections to migrate
# Collections to migrate
collections=("awards" "projects" "batchevents" "challenges" "tracks" "courses" "milestones" "excercises" "organizations" "subjects" "modules" "offerings" "forms" "subscriptions")


# Get source and target environments from arguments
lower_env="$1"
higher_env="$2"

if [[ -z "${env_uris[$lower_env]}" || -z "${env_uris[$higher_env]}" ]]; then
  echo "Usage: $0 [lower_env] [higher_env]"
  echo "d - Development, s - Stage, p - Production"
  exit 1
fi

# Get the current date
current_date=$(date +"%Y-%m-%d")
export_dir="${lower_env}_backup_$current_date"
mkdir -p "$export_dir"

# Export collections from lower environment
echo "Exporting collections from ${lower_env}..."
for collection in "${collections[@]}"; do
  echo "Exporting $collection..."
  mongoexport --uri="${env_uris[$lower_env]}" --collection="$collection" --out="$export_dir/$collection.json" --jsonArray
done

# Import collections into higher environment
echo "Importing collections into ${higher_env}..."
for collection in "${collections[@]}"; do
  if [[ -f "$export_dir/$collection.json" ]]; then
    echo "Importing $collection..."
    mongoimport --uri="${env_uris[$higher_env]}" --collection="$collection" --file="$export_dir/$collection.json" --jsonArray --mode=upsert
  else
    echo "⚠️  Skipping $collection: Export file not found."
  fi
done

echo "Migration completed from ${lower_env} to ${higher_env}"