#!/usr/bin/env bash
# Quick demo for assignment 2 (requires: terraform, helm, kubectl, ansible-playbook)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

echo "=== 2.1 Terraform ==="
(cd infra/terraform && terraform init -input=false && terraform apply -auto-approve)

echo "=== 2.2 Argo CD ==="
chmod +x infra/argocd/install.sh infra/argocd/bootstrap/sync-local-apps.sh
./infra/argocd/install.sh
./infra/argocd/bootstrap/sync-local-apps.sh
kubectl apply -f apps/manifests/platform/

echo "=== 2.3 Ansible Kafka ==="
(cd infra/ansible && ansible-playbook playbooks/deploy-kafka.yml)

echo "=== Done. Run checks from docs/assignment-2-report.md ==="
