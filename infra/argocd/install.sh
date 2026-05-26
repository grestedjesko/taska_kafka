#!/usr/bin/env bash
# Install Argo CD into namespace platform (created by Terraform).
set -euo pipefail

ARGOCD_NAMESPACE="${ARGOCD_NAMESPACE:-platform}"
ARGOCD_VERSION="${ARGOCD_VERSION:-2.14.2}"

echo "==> Installing Argo CD ${ARGOCD_VERSION} into namespace ${ARGOCD_NAMESPACE}"

kubectl get namespace "${ARGOCD_NAMESPACE}" >/dev/null 2>&1 || {
  echo "Namespace ${ARGOCD_NAMESPACE} not found. Run: cd infra/terraform && terraform apply"
  exit 1
}

kubectl apply -n "${ARGOCD_NAMESPACE}" -f \
  "https://raw.githubusercontent.com/argoproj/argo-cd/v${ARGOCD_VERSION}/manifests/install.yaml"

ROOT="$(cd "$(dirname "$0")" && pwd)"
chmod +x "${ROOT}/fix-rbac-namespace.sh"
ARGOCD_NAMESPACE="${ARGOCD_NAMESPACE}" "${ROOT}/fix-rbac-namespace.sh"

kubectl -n "${ARGOCD_NAMESPACE}" wait --for=condition=available deployment/argocd-server --timeout=300s
kubectl -n "${ARGOCD_NAMESPACE}" wait --for=condition=available deployment/argocd-repo-server --timeout=300s
kubectl -n "${ARGOCD_NAMESPACE}" wait --for=condition=available deployment/argocd-applicationset-controller --timeout=300s || true

echo "==> Patching argocd-server Service to NodePort (Minikube demo)"
kubectl -n "${ARGOCD_NAMESPACE}" patch svc argocd-server -p \
  '{"spec": {"type": "NodePort"}}' --type=merge

echo "==> Argo CD installed. Bootstrap root Application:"
echo "    kubectl apply -f infra/argocd/bootstrap/root-application.yaml"
