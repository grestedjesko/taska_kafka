#!/usr/bin/env bash
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> Deploy local container registry (platform/taska-registry, NodePort 30500)"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/deployment.yaml"
kubectl --context "${KUBE_CONTEXT}" -n platform rollout status deploy/taska-registry --timeout=120s

if command -v minikube >/dev/null 2>&1; then
  echo "==> Configure Minikube insecure registry for localhost:30500"
  minikube -p "${KUBE_CONTEXT}" addons configure registry 2>/dev/null || true
fi

echo "==> Registry ready:"
echo "    in-cluster: taska-registry.platform.svc.cluster.local:5000"
echo "    from host:  localhost:30500 (NodePort)"
