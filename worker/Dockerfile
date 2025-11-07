FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Install Chrome and dependencies including X11 for virtual display
RUN apt-get update && apt-get install -y --no-install-recommends \
    wget \
    gnupg \
    ca-certificates \
    xvfb \
    libxcb1 \
    libxi6 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libatspi2.0-0 \
    libgtk-3-0 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libgdk-pixbuf-2.0-0 \
    libcairo2 \
    libdrm2 \
    libgbm1 \
    libasound2 \
    libnss3 \
    libxss1 \
    fonts-liberation \
    && wget -q -O - https://dl.google.com/linux/linux_signing_key.pub | gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg \
    && echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] https://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install chromedriver before switching to non-privileged user
RUN python -m seleniumbase get chromedriver

# Create non-privileged user and setup permissions
RUN useradd --create-home --shell /bin/bash appuser \
    && mkdir -p /tmp/.X11-unix \
    && chmod 1777 /tmp/.X11-unix \
    && mkdir -p /tmp/browser_profiles \
    && mkdir -p /usr/local/lib/python3.11/site-packages/seleniumbase/drivers \
    && chown -R appuser:appuser /app /tmp/browser_profiles /usr/local/lib/python3.11/site-packages/seleniumbase/drivers

COPY src/ ./src

# Create startup script
RUN echo '#!/bin/bash\n\
rm -f /tmp/.X99-lock /tmp/.X11-unix/X99\n\
Xvfb :99 -screen 0 1920x1080x24 -nolisten tcp &\n\
sleep 2\n\
exec python src/consumer.py' > /entrypoint.sh \
    && chmod +x /entrypoint.sh \
    && chown appuser:appuser /entrypoint.sh

USER appuser
ENV CHROME_BIN=/usr/bin/google-chrome \
    DISPLAY=:99

ENTRYPOINT ["/entrypoint.sh"]
