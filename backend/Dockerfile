# Use stable Python runtime
FROM python:3.12-slim

# Set working directory
WORKDIR /app

# Install system utilities if needed
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy backend dependencies
COPY requirements.txt .

# Install dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend codebase
COPY . .

# Expose API port
EXPOSE 8000

# Start server
CMD ["python", "main.py"]
