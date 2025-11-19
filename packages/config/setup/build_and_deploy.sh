#!/bin/bash

# Check if the script is being run as skillr user
if [[ $USER == "skillr" ]]; then
    echo "Running as skillr user"
else
    echo "This script must be run as skillr user" 1>&2
    exit 1
fi

# Variables
skillr_target="/home/skillr/skillr"

error() {
  echo "Error: $@" 1>&2
  echo "Usage: $0 [environment: d|s|p] [servers: s e c...]"
  exit 1
}

# Input validation
if [ $# -lt 2 ]; then
  error "Invalid number of arguments."
fi

# Parse environment
case "$1" in
  d) NODE_ENV_VALUE="development" ;;
  s) NODE_ENV_VALUE="staging" ;;
  p) NODE_ENV_VALUE="production" ;;
  *) error "Invalid environment: $1" ;;
esac
shift

# Parse servers
servers=""
delim=""
for arg in "$@"; do
  case "$arg" in
    s) servers="${servers}${delim}server"; delim="," ;;
    e) servers="${servers}${delim}exec"; delim="," ;;
    c) servers="${servers}${delim}chatbot"; delim="," ;;
    *) error "Invalid server option: $arg" ;;
  esac
done

if [ -z "$servers" ]; then
  error "No valid server options provided."
fi

# Navigate to project
cd "$skillr_target" || error "Failed to cd into skillr directory."

# Pull latest changes
echo "Fetching and pulling latest code..."
git fetch --all || error "Git fetch failed."
git pull || error "Git pull failed."

# Install and build
yarn install || error "Yarn install failed."
yarn build || error "Yarn build failed."

# Setup env and storage config
cp config/.env.sample config/.env || error "Failed to copy .env"
cp config/storage.json.sample config/storage.json || error "Failed to copy storage.json"

# Start with PM2
echo "Starting with PM2..."
pm2 start config/ecosystem.config.js --only "$servers" --env "$NODE_ENV_VALUE" || error "PM2 start failed."

sleep 5
pm2 save || error "PM2 save failed."

echo "Services started successfully."
