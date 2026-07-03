#!/bin/bash
# FinPulse Israel - Cloud Run Deployment Script

set -e

PROJECT_ID="finpulse-israel"
REGION="me-west1"
SERVICE_NAME="finpulse-app"
IMAGE_TAG="gcr.io/$PROJECT_ID/$SERVICE_NAME:latest"

echo "==========================================="
echo " Deploying FinPulse Israel to Cloud Run    "
echo "==========================================="

echo "1. Building Docker image..."
docker build -t $IMAGE_TAG .

echo "2. Pushing image to Google Container Registry..."
# Ensure you are authenticated with gcloud before running this:
# gcloud auth configure-docker
docker push $IMAGE_TAG

echo "3. Deploying to Cloud Run..."
gcloud run deploy $SERVICE_NAME \
  --image $IMAGE_TAG \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars NODE_ENV=production

echo "==========================================="
echo " Deployment Complete!"
echo "==========================================="
