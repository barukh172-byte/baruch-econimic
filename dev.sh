#!/bin/bash

# This script runs both the backend and frontend dev servers concurrently.
# It uses npx to run the 'concurrently' package without needing to install it globally.

npx --yes concurrently \
  --names "RETRIEVER,BACKEND,FRONTEND" \
  --prefix-colors "green,blue,magenta" \
  "npm run dev --prefix retriever" \
  "npm run dev --prefix backend" \
  "npm run dev --prefix frontend"
