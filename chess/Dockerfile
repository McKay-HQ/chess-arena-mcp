FROM python:3.12-slim-bookworm AS dev

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt

FROM dev AS runtime

COPY . .
USER 10001:10001

CMD ["python", "-m", "chess_arena.cli"]
