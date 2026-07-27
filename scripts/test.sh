#!/usr/bin/env bash

set -euo pipefail

COMPOSE_FILE="docker-compose.test.yml"
SERVICE_NAME="db-test"
MAX_ATTEMPTS=30

cleanup() {
  docker compose \
    -f "$COMPOSE_FILE" \
    down \
    --volumes \
    --remove-orphans \
    >/dev/null 2>&1 || true
}

# Always shut down the test database, including when tests fail.
trap cleanup EXIT

# Start every run from a clean database and volume.
cleanup

echo "Starting PostgreSQL test database..."

docker compose \
  -f "$COMPOSE_FILE" \
  up \
  --detach

echo "Waiting for PostgreSQL..."

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  if docker compose \
    -f "$COMPOSE_FILE" \
    exec \
    -T \
    "$SERVICE_NAME" \
    pg_isready \
    -U commissions \
    -d commissions_test \
    >/dev/null 2>&1; then

    echo "PostgreSQL test database is ready."
    break
  fi

  if [ "$attempt" -eq "$MAX_ATTEMPTS" ]; then
    echo "PostgreSQL did not become ready in time."

    docker compose \
      -f "$COMPOSE_FILE" \
      logs \
      "$SERVICE_NAME"

    exit 1
  fi

  sleep 1
done

echo "Running tests..."

npx vitest run