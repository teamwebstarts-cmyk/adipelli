#!/bin/bash

set -e  # Exit immediately if any command fails

SOURCE_DIR="./skillr"  # Source directory
DESTINATION_DIR="./skillr_deploy"
ARCHIVE_FILE="./skillr_deploy.tar.gz"

echo "🚀 Starting deployment process..."

# Navigate to the source directory and build the project
(
    cd "$SOURCE_DIR"
    echo "📦 Installing dependencies..."
    yarn install

    echo "🛠 Building project..."
    yarn build
)

# Function to remove directories safely
remove_dir() {
    if [ -d "$1" ]; then
        rm -rf "$1"
        echo "✅ Removed: $1"
    fi
}

# Remove previous deployment folder if it exists
if [ -d "$DESTINATION_DIR" ]; then
    echo "🗑 Removing existing deployment folder..."
    remove_dir "$DESTINATION_DIR"
fi

# Copy build files to deployment folder
echo "📁 Copying build files to deployment folder..."
cp -r "$SOURCE_DIR" "$DESTINATION_DIR"

# Copy .env and storage.json from vidzai to deployment folder
echo "📥 Copying .env and storage.json from vidzai..."
cp "./.env.skillr" "$DESTINATION_DIR/config/.env"
cp "./storage.json.skillr" "$DESTINATION_DIR/config/storage.json"
echo "✅ Files copied successfully."

# List and remove unnecessary directories
(
    cd "$DESTINATION_DIR"
    echo "🧹 Removing development artifacts..."

    { # List folders to be removed
      echo ".git"
      for group in server client shared
      do
         ls -d packages/$group/*/src 2>/dev/null || true
         ls -d node_modules/@${group}/*/src 2>/dev/null || true
      done
    } | while read -r d; do
      remove_dir "$d"
    done

    echo "✅ Development artifacts removed."
)

# Remove old archive file if it exists
if [ -f "$ARCHIVE_FILE" ]; then
    echo "🗑 Removing old archive file..."
    remove_dir "$ARCHIVE_FILE"
fi

# Create tar archive
echo "📦 Creating tar archive $ARCHIVE_FILE"
tar -czf "$ARCHIVE_FILE" -C "$(dirname "$DESTINATION_DIR")" "$(basename "$DESTINATION_DIR")"

echo "🎉 Bundle $ARCHIVE_FILE successfully generated"