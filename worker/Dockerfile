FROM python:3.11-slim
WORKDIR /app

# Install system dependencies required by SeleniumBase
RUN apt-get update && apt-get install -y \
    wget \
    gnupg \
    unzip \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install Chrome/Chromium drivers for SeleniumBase
RUN python -m seleniumbase install chromedriver

COPY src/ ./src
CMD ["python", "src/consumer.py"]
