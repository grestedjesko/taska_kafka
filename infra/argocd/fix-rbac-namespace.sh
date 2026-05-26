#!/usr/bin/env bash
# Argo CD install.yaml binds ClusterRoleBindings to namespace "argocd".
# When Argo CD runs in "platform", patch bindings to match.
set -euo pipefail

ARGOCD_NAMESPACE="${ARGOCD_NAMESPACE:-platform}"

for binding in \
  argocd-application-controller \
  argocd-applicationset-controller \
  argocd-server; do
  echo "==> Patching ClusterRoleBinding/${binding} -> namespace ${ARGOCD_NAMESPACE}"
  kubectl patch clusterrolebinding "${binding}" --type=json \
    -p="[{\"op\": \"replace\", \"path\": \"/subjects/0/namespace\", \"value\": \"${ARGOCD_NAMESPACE}\"}]"
done

echo "==> Restart Argo CD controllers to pick up RBAC"
kubectl -n "${ARGOCD_NAMESPACE}" rollout restart deployment/argocd-server
kubectl -n "${ARGOCD_NAMESPACE}" rollout restart statefulset/argocd-application-controller 2>/dev/null \
  || kubectl -n "${ARGOCD_NAMESPACE}" rollout restart deployment/argocd-application-controller 2>/dev/null \
  || true
kubectl -n "${ARGOCD_NAMESPACE}" rollout restart deployment/argocd-applicationset-controller 2>/dev/null || true

echo "==> Done. Wait ~30s, then: kubectl -n ${ARGOCD_NAMESPACE} get applications.argoproj.io"
