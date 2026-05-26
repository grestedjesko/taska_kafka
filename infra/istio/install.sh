#!/usr/bin/env bash
# Install Istio for assignment 3.1 (Service Mesh on Minikube).
set -euo pipefail

ISTIO_VERSION="${ISTIO_VERSION:-1.24.2}"
KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
INSTALL_NAMESPACE="${INSTALL_NAMESPACE:-istio-system}"
FREE_CA_TEST="${FREE_CA_TEST:-true}"

ROOT="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "${ROOT}/../.." && pwd)"
BIN_DIR="${ROOT}/.bin"
ISTIO_HOME="${REPO_ROOT}/istio-${ISTIO_VERSION}"
mkdir -p "${BIN_DIR}"

resolve_istioctl() {
  if command -v istioctl >/dev/null 2>&1; then
    return 0
  fi
  if [[ -x "${ISTIO_HOME}/bin/istioctl" ]]; then
    export PATH="${ISTIO_HOME}/bin:${PATH}"
    return 0
  fi
  if [[ -x "${BIN_DIR}/istioctl" ]]; then
    export PATH="${BIN_DIR}:${PATH}"
    return 0
  fi
  return 1
}

if ! resolve_istioctl; then
  echo "==> Downloading Istio ${ISTIO_VERSION} into ${REPO_ROOT}"
  (cd "${REPO_ROOT}" && curl -fsSL "https://istio.io/downloadIstio" | ISTIO_VERSION="${ISTIO_VERSION}" sh -)
  if [[ ! -x "${ISTIO_HOME}/bin/istioctl" ]]; then
    echo "ERROR: istioctl not found at ${ISTIO_HOME}/bin/istioctl"
    exit 1
  fi
  export PATH="${ISTIO_HOME}/bin:${PATH}"
fi

echo "==> Using istioctl: $(command -v istioctl)"
istioctl version --remote=false 2>/dev/null || istioctl version -s

if [[ "${FREE_CA_TEST}" == "true" ]] && kubectl --context "${KUBE_CONTEXT}" get ns ca-test >/dev/null 2>&1; then
  echo "==> Freeing memory: scale down ca-test hog pods (Cluster Autoscaler demo)"
  kubectl --context "${KUBE_CONTEXT}" -n ca-test delete deployment --all --ignore-not-found
  kubectl --context "${KUBE_CONTEXT}" -n ca-test delete pod --all --ignore-not-found --force --grace-period=0 2>/dev/null || true
  sleep 5
fi

if kubectl --context "${KUBE_CONTEXT}" get ns istio-system >/dev/null 2>&1; then
  echo "==> Removing previous Istio install (if any)"
  istioctl uninstall -y --context "${KUBE_CONTEXT}" --purge 2>/dev/null || true
  kubectl --context "${KUBE_CONTEXT}" delete ns istio-system --ignore-not-found --wait=false
  sleep 10
fi

echo "==> Pre-install check"
istioctl x precheck --context "${KUBE_CONTEXT}" || true

echo "==> Installing Istio (reduced memory, HPA off for K8s 1.34)"
istioctl install -y \
  --context "${KUBE_CONTEXT}" \
  --set profile=default \
  --set values.global.proxy.autoInject=disabled \
  --set values.global.autoscalingv2API=true \
  --set values.pilot.autoscaleEnabled=false \
  --set 'components.ingressGateways[0].k8s.hpaSpec=' \
  --set values.pilot.resources.requests.cpu=100m \
  --set values.pilot.resources.requests.memory=256Mi \
  --set values.pilot.resources.limits.memory=512Mi \
  --set components.ingressGateways[0].k8s.resources.requests.cpu=50m \
  --set components.ingressGateways[0].k8s.resources.requests.memory=128Mi \
  --set components.ingressGateways[0].k8s.resources.limits.memory=256Mi \
  --set values.global.proxy.resources.requests.cpu=10m \
  --set values.global.proxy.resources.requests.memory=64Mi \
  --set values.global.proxy.resources.limits.memory=128Mi

echo "==> Enable sidecar injection for apps and platform"
kubectl --context "${KUBE_CONTEXT}" label namespace apps istio-injection=enabled --overwrite
kubectl --context "${KUBE_CONTEXT}" label namespace platform istio-injection=enabled --overwrite

echo "==> Wait for istiod and ingress gateway (up to 10 min)"
kubectl --context "${KUBE_CONTEXT}" -n "${INSTALL_NAMESPACE}" rollout status deploy/istiod --timeout=600s
kubectl --context "${KUBE_CONTEXT}" -n "${INSTALL_NAMESPACE}" rollout status deploy/istio-ingressgateway --timeout=600s

echo "==> Apply mesh manifests"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/manifests/"

echo "==> Done."
kubectl --context "${KUBE_CONTEXT}" -n istio-system get pods
echo "Tip: if still Pending, run: minikube stop -p taska && minikube start -p taska --memory=8192 --cpus=4"
