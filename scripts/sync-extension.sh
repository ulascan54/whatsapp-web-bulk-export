#!/bin/sh
# Copy the shared exporter core into the extension folder.
cd "$(dirname "$0")/.." && cp wa-bulk-export.js extension/exporter.js && echo "extension/exporter.js updated"
