#!/usr/bin/env bash
# Reset broken ZooKeeper-based Kafka and redeploy KRaft cluster
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
NS="${KAFKA_NAMESPACE:-kafka}"
ROLE_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "==> Delete old Kafka / ZooKeeper resources"
kubectl --context "${KUBE_CONTEXT}" -n "${NS}" delete kafka taska-kafka --ignore-not-found --wait=false
kubectl --context "${KUBE_CONTEXT}" -n "${NS}" delete kafkanodepool --all --ignore-not-found --wait=false
kubectl --context "${KUBE_CONTEXT}" -n "${NS}" delete pod -l strimzi.io/cluster=taska-kafka --force --grace-period=0 2>/dev/null || true
kubectl --context "${KUBE_CONTEXT}" -n "${NS}" delete statefulset,deploy -l strimzi.io/cluster=taska-kafka --ignore-not-found 2>/dev/null || true
sleep 15

echo "==> Apply KRaft manifests"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROLE_DIR}/kafka-nodepool.yaml"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROLE_DIR}/kafka-cluster.yaml"
kubectl --context "${KUBE_CONTEXT}" apply -f "${ROLE_DIR}/kafka-topics.yaml" 2>/dev/null || true

echo "==> Wait for Ready (up to 10 min)"
kubectl --context "${KUBE_CONTEXT}" -n "${NS}" wait kafka/taska-kafka --for=condition=Ready --timeout=600s
kubectl --context "${KUBE_CONTEXT}" -n "${NS}" get pods
