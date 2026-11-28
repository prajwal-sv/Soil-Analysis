#!/bin/bash

# Install frontend dependencies
echo "Installing frontend dependencies..."
npm install --prefix frontend

# Build frontend
echo "Building frontend..."
npm run build --prefix frontend

# Install Python dependencies
echo "Installing Python dependencies..."
pip install -r backend/requirements.txt

# Train and tune the crop recommendation model
echo "Training crop recommendation model..."
cd backend
python -m api.ml.train
cd ..

echo "Build completed successfully!"
