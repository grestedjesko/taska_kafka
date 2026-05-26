#!/usr/bin/env bash
# Local Kaniko build + push + Helm tag update + Argo CD sync (without GitLab).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SERVICE="${1:?service name, e.g. auth-service}"
TAG="${2:-local-$(date +%Y%m%d%H%M)}"
# From host Docker (Mac): Minikube NodePort; override for in-cluster Kaniko.
if [[ "$(uname -s)" == "Darwin" ]]; then
  REGISTRY="${REGISTRY:-host.docker.internal:30500}"
else
  REGISTRY="${REGISTRY:-localhost:30500}"
fi
IMAGE="${REGISTRY}/taska/${SERVICE}:${TAG}"

echo "==> Kaniko build ${SERVICE} -> ${IMAGE}"
docker run --rm \
  -v "${ROOT}:/workspace" \
  gcr.io/kaniko-project/executor:latest \
  --context "/workspace/services/${SERVICE}" \
  --dockerfile Dockerfile \
  --destination "${IMAGE}" \
  --insecure \
  --skip-tls-verify

echo "==> Update Helm chart tag"
"${ROOT}/infra/cicd/update-chart-tag.sh" "${SERVICE}" "${TAG}"

echo "==> Argo CD sync"
"${ROOT}/infra/cicd/argocd-sync.sh" "${SERVICE}"

echo "==> Done: ${SERVICE}:${TAG}"
