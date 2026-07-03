#!/bin/bash

# Configuration
IMAGE_NAME="finpulse-app"
CONTAINER_NAME="finpulse-container"
PORT_MAPPING="8085:8080"
ENV_FILE="backend/.env"

echo "🚀 Building Docker image: $IMAGE_NAME..."
docker build -t $IMAGE_NAME .

if [ $? -ne 0 ]; then
    echo "❌ Build failed. Exiting."
    exit 1
fi

echo "🛑 Stopping and removing existing container: $CONTAINER_NAME..."
docker rm -f $CONTAINER_NAME 2>/dev/null

echo "🏃 Running new container: $CONTAINER_NAME on port ${PORT_MAPPING%%:*}..."
docker run -d \
    -p $PORT_MAPPING \
    --env-file $ENV_FILE \
    --name $CONTAINER_NAME \
    $IMAGE_NAME

echo "✅ Success! App is running at http://localhost:${PORT_MAPPING%%:*}"
