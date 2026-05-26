#!/usr/bin/env bash
set -euo pipefail

KUBE_CONTEXT="${KUBE_CONTEXT:-taska}"
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "==> Registry"
"${ROOT}/../registry/install.sh"

echo "==> Data layer (Postgres, Redis, MongoDB)"
"${ROOT}/../data/install.sh"

cat <<EOF

==> CI/CD base ready (GitHub Actions)

Next steps:
  1. Register self-hosted runner:
       GitHub → grestedjesko/taska_kafka → Settings → Actions → Runners → New self-hosted runner
       RUNNER_TOKEN=xxx ./infra/cicd/github-runner/install.sh
       cd infra/cicd/github-runner/actions-runner && ./run.sh

  2. Argo CD apps:
       ./infra/argocd/bootstrap/sync-local-apps.sh

  3. Push to branch infra — workflow .github/workflows/build.yml runs on runner.

Local build without GitHub:
  ./infra/cicd/local-build.sh auth-service v1
EOF
