#!/usr/bin/env bash
set -o errexit

echo "=== Building React Frontend ==="
cd frontend
npm ci
npm run build

echo "=== Installing Backend & Training Models ==="
cd ../backend
pip install -r requirements.txt
python scripts/train.py
echo "=== Build Complete ==="
