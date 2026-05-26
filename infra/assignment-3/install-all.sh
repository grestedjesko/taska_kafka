#!/usr/bin/env bash
# Assignment 3: Istio mesh + Ingress/HAProxy + Rate limiting
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"

chmod +x "${ROOT}/istio/install.sh"
chmod +x "${ROOT}/ingress/install.sh"
chmod +x "${ROOT}/ratelimit/install.sh"

"${ROOT}/istio/install.sh"
"${ROOT}/ingress/install.sh"
"${ROOT}/ratelimit/install.sh"

echo "==> Assignment 3 stack installed"
echo "    minikube service -p taska istio-ingressgateway -n istio-system --url"
echo "    minikube ip -p taska -> HAProxy :30080"
