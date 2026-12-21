#!/usr/bin/env bash

set -euo pipefail

if [ ! -f .env ]; then
    printf '.env file not found. Create it from .env.prod.example first.\n' >&2
    exit 1
fi

backup_postgres() {
    local backup_dir="${BACKUP_DIR:-/var/backups/hmlogistik}"
    local stamp
    local dump_path
    local dump_size

    mkdir -p "$backup_dir"
    chmod 700 "$backup_dir"

    stamp="$(date -u +%Y%m%dT%H%M%SZ)"
    dump_path="${backup_dir}/pre-migrate-${stamp}.dump"

    docker compose -f docker-compose.prod.yml exec -T postgres \
        sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner --no-acl' \
        >"$dump_path"

    dump_size="$(wc -c <"$dump_path" | tr -d ' ')"
    if [ "$dump_size" -lt 100 ]; then
        printf 'Postgres backup is too small (%s bytes): %s\n' "$dump_size" "$dump_path" >&2
        exit 1
    fi

    chmod 600 "$dump_path"
    printf 'Postgres backup written: %s (%s bytes)\n' "$dump_path" "$dump_size"

    ls -1t "$backup_dir"/pre-migrate-*.dump 2>/dev/null | tail -n +15 | while read -r old_dump; do
        rm -f "$old_dump"
    done || true
}

docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d --wait postgres minio
backup_postgres
docker compose -f docker-compose.prod.yml --profile tools run --rm migrate
docker compose -f docker-compose.prod.yml up -d api web
docker compose -f docker-compose.prod.yml ps
