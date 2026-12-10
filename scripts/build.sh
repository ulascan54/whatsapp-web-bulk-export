#!/bin/sh
# Sync the exporter core and build the installable extension package in dist/.
set -e
cd "$(dirname "$0")/.."
cp wa-bulk-export.js extension/exporter.js
mkdir -p dist
rm -f dist/wa-bulk-export-extension.zip
(cd extension && zip -qrX ../dist/wa-bulk-export-extension.zip . -x '.*')
echo "built dist/wa-bulk-export-extension.zip (version $(sed -n 's/.*"version": "\(.*\)".*/\1/p' extension/manifest.json))"
