#!/usr/bin/env bash
# Sync Argo CD Application after chart tag update.
set -euo pipefail

APP="${1:?application name required}"
NAMESPACE="${ARGOCD_NAMESPACE:-platform}"
KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"

echo "==> Refresh and sync Argo CD app ${APP}"
kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" patch application "${APP}" \
  --type merge \
  -p '{"metadata":{"annotations":{"argocd.argoproj.io/refresh":"hard"}}}' 2>/dev/null || true

if command -v argocd >/dev/null 2>&1; then
  argocd app sync "${APP}" --grpc-web
else
  kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" patch application "${APP}" \
    --type merge \
    -p '{"operation":{"initiatedBy":{"username":"ci"},"sync":{"revision":"HEAD"}}}' 2>/dev/null || \
  kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" get application "${APP}" -o yaml
  echo "Install argocd CLI or trigger sync from Argo CD UI for app ${APP}"
fi

kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" get application "${APP}" 2>/dev/null || true
