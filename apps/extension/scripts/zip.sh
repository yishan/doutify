#!/bin/bash

# Define paths
DIST_DIR="./dist"
OUTPUT_ZIP="doutify.zip"

# Ensure dist exists
if [ ! -d "$DIST_DIR" ]; then
    echo "Error: 'dist' directory not found. Please run 'npm run build' first."
    exit 1
fi

# Remove old zip if exists
if [ -f "$OUTPUT_ZIP" ]; then
    rm "$OUTPUT_ZIP"
fi

echo "Zipping extension from $DIST_DIR..."

# Navigate to dist to zip relative paths (so manifest.json is at root)
cd "$DIST_DIR" || exit
zip -r "../$OUTPUT_ZIP" .

cd ..

if [ -f "$OUTPUT_ZIP" ]; then
    echo "Success! Created $OUTPUT_ZIP"
    echo "You can now upload $OUTPUT_ZIP to the Chrome Web Store."
else
    echo "Something went wrong. The .zip file was not created."
fi
