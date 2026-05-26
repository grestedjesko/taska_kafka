#!/usr/bin/env bash
# Observability: Prometheus + Grafana + Loki + Promtail (namespace platform)
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
NAMESPACE="${NAMESPACE:-platform}"
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> Add Helm repos"
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts >/dev/null 2>&1 || true
helm repo add grafana https://grafana.github.io/helm-charts >/dev/null 2>&1 || true
helm repo update >/dev/null

echo "==> Install kube-prometheus-stack (Prometheus + Grafana)"
helm upgrade --install observability prometheus-community/kube-prometheus-stack \
  --kube-context "${KUBE_CONTEXT}" \
  --namespace "${NAMESPACE}" \
  --create-namespace \
  -f "${ROOT}/values-prometheus.yaml" \
  --wait \
  --timeout 10m

echo "==> Install Loki"
helm upgrade --install loki grafana/loki \
  --kube-context "${KUBE_CONTEXT}" \
  --namespace "${NAMESPACE}" \
  -f "${ROOT}/values-loki.yaml" \
  --wait \
  --timeout 10m

echo "==> Install Promtail"
helm upgrade --install promtail grafana/promtail \
  --kube-context "${KUBE_CONTEXT}" \
  --namespace "${NAMESPACE}" \
  -f "${ROOT}/values-promtail.yaml" \
  --wait \
  --timeout 5m

echo "==> Apply Istio ServiceMonitors"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROOT}/istio-monitors.yaml"

echo "==> Apply Grafana dashboard (Taska Kafka — Observability)"
kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" create configmap taska-grafana-dashboards \
  --from-file=taska-overview.json="${ROOT}/dashboards/taska-overview.json" \
  --dry-run=client -o yaml | \
  kubectl --context "${KUBE_CONTEXT}" label --local -f - \
    app.kubernetes.io/part-of=taska-kafka grafana_dashboard=1 --overwrite -o yaml | \
  kubectl --context "${KUBE_CONTEXT}" apply -f -

echo "==> Wait for core pods"
kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" rollout status deploy/observability-grafana --timeout=300s
kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" rollout status statefulset/loki --timeout=300s
kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" rollout status daemonset/promtail --timeout=300s
kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" rollout status statefulset/prometheus-observability-prometheus --timeout=300s

echo "==> Done."
kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" get pods -l 'app.kubernetes.io/part-of in (kube-prometheus-stack,loki,promtail)' 2>/dev/null || \
  kubectl --context "${KUBE_CONTEXT}" -n "${NAMESPACE}" get pods | grep -E 'grafana|prometheus|loki|promtail|observability' || true

echo ""
echo "Grafana:  kubectl -n ${NAMESPACE} port-forward svc/observability-grafana 3000:80"
echo "          login admin / taska-grafana"
echo "          Dashboard: Taska Kafka — Observability"
echo "Prometheus targets: kubectl -n ${NAMESPACE} port-forward svc/observability-prometheus 9090:9090"
