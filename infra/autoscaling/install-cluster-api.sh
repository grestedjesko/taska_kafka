#!/usr/bin/env bash
set -euo pipefail

CAPI_VERSION="${CAPI_VERSION:-v1.13.2}"
CERT_MANAGER_VERSION="${CERT_MANAGER_VERSION:-v1.20.2}"

kubectl apply -f "https://github.com/cert-manager/cert-manager/releases/download/${CERT_MANAGER_VERSION}/cert-manager.yaml"
kubectl -n cert-manager rollout status deployment/cert-manager --timeout=180s
kubectl -n cert-manager rollout status deployment/cert-manager-cainjector --timeout=180s
kubectl -n cert-manager rollout status deployment/cert-manager-webhook --timeout=180s

kubectl apply -f "https://github.com/kubernetes-sigs/cluster-api/releases/download/${CAPI_VERSION}/core-components.yaml"
kubectl -n capi-system patch deployment capi-controller-manager --type=json -p='[{"op":"replace","path":"/spec/template/spec/containers/0/args","value":["--leader-elect","--diagnostics-address=:8443","--insecure-diagnostics=false","--feature-gates=MachinePool=true,ClusterTopology=false,RuntimeSDK=false,MachineSetPreflightChecks=true,PriorityQueue=true,ReconcilerRateLimiting=true,InPlaceUpdates=false,MachineTaintPropagation=false"]}]'
kubectl -n capi-system rollout status deployment/capi-controller-manager --timeout=180s
