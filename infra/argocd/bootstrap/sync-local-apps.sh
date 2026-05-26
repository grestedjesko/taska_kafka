#!/usr/bin/env bash
# Bootstrap App of Apps for local Minikube when repo is not pushed to GitHub.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
NAMESPACE="${ARGOCD_NAMESPACE:-platform}"

echo "==> Applying child Applications from ${ROOT}/apps/children"
kubectl apply -f "${ROOT}/apps/children/"

echo "==> Child apps:"
kubectl -n "${NAMESPACE}" get applications.argoproj.io 2>/dev/null || \
  kubectl get applications.argoproj.io -A
