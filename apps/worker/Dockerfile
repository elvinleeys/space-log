# 가공 서버 이미지. 배포 방법은 apps/worker/CLAUDE.md '배포'
FROM python:3.11-slim

# 글자 인식(Tesseract, 한국어·영어)과 svg를 그림으로 바꾸는 cairo
RUN apt-get update \
    && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-kor libcairo2 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .

RUN useradd --create-home worker
USER worker

# 배포한 곳(Render 등)이 PORT를 넣어 준다
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
