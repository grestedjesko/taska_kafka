#!/usr/bin/env bash
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> Apply Postgres, Redis, MongoDB in namespace data"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/postgres.yaml"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/redis.yaml"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/mongo.yaml"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/app-secrets.yaml"

kubectl --context "${KUBE_CONTEXT}" -n data rollout status deploy/postgres --timeout=180s
kubectl --context "${KUBE_CONTEXT}" -n data rollout status deploy/redis --timeout=120s
kubectl --context "${KUBE_CONTEXT}" -n data rollout status deploy/mongo --timeout=180s

echo "==> Data layer ready in namespace data"
