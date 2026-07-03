#!/bin/bash

# Configuration
SERVICE_NAME="finpulse-global"

echo "🚀 Starting Production Deployment to Railway..."

echo "🔑 Syncing environment variables from .env files..."
# Extract variables from .env files and set them in Railway
sync_vars() {
    local env_file=$1
    if [ -f "$env_file" ]; then
        echo "Processing $env_file..."
        while IFS= read -r line || [[ -n "$line" ]]; do
            # Skip comments and empty lines
            [[ "$line" =~ ^#.*$ ]] && continue
            [[ -z "$line" ]] && continue
            
            # Set variable in Railway
            npx -y @railway/cli variable set --skip-deploys "$line"
        done < "$env_file"
    fi
}

sync_vars "backend/.env"
sync_vars "frontend/.env"

echo "📦 Rebuilding and uploading Docker image..."
# Run deployment
npx -y @railway/cli up

if [ $? -eq 0 ]; then
    echo "--------------------------------------------------"
    echo "✅ Success! Your app is being deployed."
    echo "🌐 View Dashboard: https://railway.com/project/8c1abf1a-05d5-4b63-99fc-c367f4bc7c6c"
    echo "--------------------------------------------------"
else
    echo "❌ Deployment failed. Please check the logs above."
    exit 1
fi
