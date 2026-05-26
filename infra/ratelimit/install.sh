#!/usr/bin/env bash
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> Deploy Valkey + Envoy Rate Limit Service"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/valkey.yaml"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/config.yaml"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/deployment.yaml"

kubectl --context "${KUBE_CONTEXT}" -n platform rollout status deploy/valkey --timeout=120s
kubectl --context "${KUBE_CONTEXT}" -n platform rollout status deploy/ratelimit --timeout=120s

echo "==> Apply EnvoyFilter on ingress gateway (requires Istio)"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/envoyfilter-ingress.yaml"

echo "==> Done. Test: curl ingress with header x-ratelimit-category: auth"
