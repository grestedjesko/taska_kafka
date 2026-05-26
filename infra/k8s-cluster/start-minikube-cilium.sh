#!/usr/bin/env bash
set -euo pipefail

PROFILE="${MINIKUBE_PROFILE:-taska}"
CPUS="${MINIKUBE_CPUS:-4}"
MEMORY="${MINIKUBE_MEMORY:-6144}"
KUBERNETES_VERSION="${KUBERNETES_VERSION:-stable}"

minikube start \
  --profile "${PROFILE}" \
  --driver docker \
  --container-runtime docker \
  --cni cilium \
  --cpus "${CPUS}" \
  --memory "${MEMORY}" \
  --kubernetes-version "${KUBERNETES_VERSION}" \
  --addons storage-provisioner,default-storageclass

kubectl config use-context "${PROFILE}"
kubectl wait --for=condition=Ready node --all --timeout=180s
kubectl -n kube-system rollout status daemonset/cilium --timeout=180s
