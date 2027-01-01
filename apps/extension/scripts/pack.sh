#!/bin/bash

# Define paths
DIST_DIR="./dist"
KEY_FILE="./key.pem"
OUTPUT_CRX="./doutify.crx"

# Ensure dist exists
if [ ! -d "$DIST_DIR" ]; then
    echo "Error: 'dist' directory not found. Please run 'npm run build' first."
    exit 1
fi

# Check for Chrome/Chromium
if [ -d "/Applications/Google Chrome.app" ]; then
    CHROME_EXEC="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
elif [ -d "/Applications/Chromium.app" ]; then
    CHROME_EXEC="/Applications/Chromium.app/Contents/MacOS/Chromium"
else
    echo "Error: Google Chrome or Chromium not found in /Applications."
    echo "Please update this script with the path to your browser executable."
    exit 1
fi

echo "Packing extension from $DIST_DIR..."

if [ -f "$KEY_FILE" ]; then
    "$CHROME_EXEC" --pack-extension="$DIST_DIR" --pack-extension-key="$KEY_FILE"
    echo "Packed with existing key."
else
    "$CHROME_EXEC" --pack-extension="$DIST_DIR"
    echo "Packed with NEW key. A key.pem file has been generated."
    echo "KEEP THIS KEY SAFE. You will need it to release updates."
    mv "$DIST_DIR.pem" "$KEY_FILE" 2>/dev/null || true
fi

mv "$DIST_DIR.crx" "$OUTPUT_CRX" 2>/dev/null || true

if [ -f "$OUTPUT_CRX" ]; then
    echo "Success! Created $OUTPUT_CRX"
else
    echo "Something went wrong. The .crx file was not found."
fi
