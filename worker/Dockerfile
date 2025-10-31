FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# playwright browsers
RUN python -m playwright install --with-deps
COPY src/ ./src
CMD ["uvicorn", "src.extractor.app:app", "--host", "0.0.0.0", "--port", "9000"]
