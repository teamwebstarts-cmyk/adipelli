#!/bin/bash

# Check if the script is being run as skillr user
if [[ $USER == "skillr" ]]; then
    echo "Running as skillr user"
else
    echo "This script must be run as skillr user" 1>&2
    exit 1
fi

# Validate argument
if [ $# -ne 1 ]; then
  echo "Usage: $0 <branch-name>"
  exit 1
fi

# Input
BRANCH_NAME=$1

# Variables
skillr_user="skillr"
exec_user="execution"

skillr_target="/home/$skillr_user/skillr"
execScripts="/home/$exec_user/skillr/scripts"

# Git Configuration
GIT_REPO_URL="bitbucket.org/vidzsolveit/skillr.git"
GIT_USERNAME="Jethaniya_20"
GIT_APP_PASSWORD="ATBBmNXwyG6nHyP5EWUUEeSyb8xsB89F36EC"
YARN_VERSION="4.3.1"

error() {
  echo "Error: $@" 1>&2
  exit 1
}

# Delete existing folder if present
if [ -d "$skillr_target" ]; then
    echo "Deleting existing $skillr_target folder..."
    rm -rf "$skillr_target" || error "Failed to delete existing folder"
fi

# Clone repo
echo "Cloning repository..."
git clone https://${GIT_USERNAME}:${GIT_APP_PASSWORD}@${GIT_REPO_URL} "$skillr_target" || error "Git clone failed."

cd "$skillr_target" || error "Failed to cd into skillr_target"

sudo corepack enable
yarn set version "$YARN_VERSION" || error "Failed to set yarn version"
git checkout "$BRANCH_NAME" || error "Failed to checkout branch $BRANCH_NAME"

# Set up Python virtual environment
echo "Creating virtual environment..."
python3 -m venv venv || error "Failed to create virtual environment"
source venv/bin/activate
pip install --upgrade pip || error "Failed to upgrade pip"
venv/bin/pip install -r packages/python/server/requirement.txt || error "Dependency install failed"

# Copy execution scripts
echo "Copying execution.py and requirements..."
cp "packages/python/execute/execution.py" "$execScripts"
cp "packages/python/execute/requirement.txt" "$execScripts"

(
  cd /home/"$exec_user"
  sudo -u "$exec_user" bash <<EOF
mkdir -p tmp
python3 -m venv venv &&
venv/bin/pip install -r "$execScripts/requirement.txt"
EOF
)

#allowing to run spawn childprocess
sudo setcap cap_setuid,cap_setgid+ep /usr/bin/node

#for assistant load the rag document
source venv/bin/activate 
python3 "$skillr_target/packages/python/server/vectorBuilder.py"

echo "Initial setup and clone complete."
