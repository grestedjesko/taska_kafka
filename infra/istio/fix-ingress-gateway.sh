#!/usr/bin/env bash
# Install missing istio-ingressgateway (HPA bug on K8s 1.34)
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "${ROOT}/../.." && pwd)"
export PATH="${PATH}:${REPO_ROOT}/istio-1.24.2/bin"

echo "==> Install Ingress Gateway via IstioOperator (pilot HPA off, no broken HPA fields)"
istioctl install -y \
  --context "${KUBE_CONTEXT}" \
  -f "${ROOT}/istio-operator-ingress.yaml"

echo "==> Wait for ingress gateway"
kubectl --context "${KUBE_CONTEXT}" -n istio-system rollout status deploy/istio-ingressgateway --timeout=300s
kubectl --context "${KUBE_CONTEXT}" -n istio-system get pods,svc | grep -E 'NAME|ingress|istiod'

echo "==> Patch HAProxy config (DNS resolver) and restart"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/../ingress/haproxy/deployment.yaml"
kubectl --context "${KUBE_CONTEXT}" -n platform rollout restart deploy/haproxy-gateway
kubectl --context "${KUBE_CONTEXT}" -n platform rollout status deploy/haproxy-gateway --timeout=120s

echo "==> Apply Gateway routes"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/manifests/gateway-ingress.yaml"

INGRESS_PORT=$(kubectl --context "${KUBE_CONTEXT}" -n istio-system get svc istio-ingressgateway -o jsonpath='{.spec.ports[?(@.name=="http2")].nodePort}' 2>/dev/null || echo "")
echo "==> Test:"
echo "    HAProxy:  curl http://\$(minikube ip -p ${KUBE_CONTEXT}):30080/health"
if [[ -n "${INGRESS_PORT}" ]]; then
  echo "    Direct:   curl http://\$(minikube ip -p ${KUBE_CONTEXT}):${INGRESS_PORT}/health"
fi
