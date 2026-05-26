#!/usr/bin/env bash
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> Deploy HAProxy gateway (L7 LB -> Istio Ingress)"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/haproxy/deployment.yaml"
kubectl --context "${KUBE_CONTEXT}" -n platform rollout status deploy/haproxy-gateway --timeout=120s

echo "==> Entry points:"
echo "    Istio Ingress:  kubectl -n istio-system get svc istio-ingressgateway"
echo "    HAProxy NodePort: http://\$(minikube ip -p taska):30080"
echo "    Keepalived VIP: see infra/ingress/keepalived/keepalived.conf (prod, 2 nodes)"
