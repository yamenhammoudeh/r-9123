#!/bin/sh
# Lekebytte read-aloud voice: free, self-hosted Piper TTS (Norwegian), HTTP on :5000.
# Run in python:3.11-slim with this folder at /app and a volume at /voices.
set -e
pip install --cache-dir /voices/pip -q "piper-tts[http]==1.9.0"
cd /voices
for v in no_NO-talesyntese-medium no_NO-nvcc-medium; do
  [ -f "/voices/$v.onnx" ] || python3 -m piper_tts.download_voices --data-dir /voices "$v"
done
exec python3 -m piper_tts.http_server --data-dir /voices -m no_NO-talesyntese-medium --host 0.0.0.0 --port 5000
