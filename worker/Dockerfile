FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# playwright browsers
RUN python -m playwright install --with-deps
COPY src/ ./src
CMD ["python", "src/consumer.py"]
