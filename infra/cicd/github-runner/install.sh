#!/usr/bin/env bash
# Register GitHub Actions self-hosted runner for grestedjesko/taska_kafka
set -euo pipefail

REPO="${GITHUB_REPO:-grestedjesko/taska_kafka}"
RUNNER_VERSION="${RUNNER_VERSION:-2.321.0}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
RUNNER_DIR="${RUNNER_DIR:-${ROOT}/actions-runner}"

if [[ -z "${RUNNER_TOKEN:-}" ]]; then
  cat <<EOF
Set RUNNER_TOKEN from GitHub:
  ${REPO} → Settings → Actions → Runners → New self-hosted runner → copy token

Then:
  RUNNER_TOKEN=XXXX ./infra/cicd/github-runner/install.sh
EOF
  exit 1
fi

OS="$(uname -s)"
ARCH="$(uname -m)"
case "${OS}-${ARCH}" in
  Darwin-arm64)  PKG="actions-runner-osx-arm64-${RUNNER_VERSION}.tar.gz" ;;
  Darwin-x86_64) PKG="actions-runner-osx-x64-${RUNNER_VERSION}.tar.gz" ;;
  Linux-x86_64)  PKG="actions-runner-linux-x64-${RUNNER_VERSION}.tar.gz" ;;
  Linux-aarch64) PKG="actions-runner-linux-arm64-${RUNNER_VERSION}.tar.gz" ;;
  *)
    echo "Unsupported OS/ARCH: ${OS} ${ARCH}" >&2
    exit 1
    ;;
esac

URL="https://github.com/actions/runner/releases/download/v${RUNNER_VERSION}/${PKG}"

mkdir -p "${RUNNER_DIR}"
cd "${RUNNER_DIR}"

if [[ ! -f ./config.sh ]]; then
  echo "==> Download ${URL}"
  curl -fsSL -o runner.tgz "${URL}"
  tar xzf runner.tgz
  rm -f runner.tgz
fi

echo "==> Configure runner (labels: self-hosted, taska-k8s)"
./config.sh \
  --url "https://github.com/${REPO}" \
  --token "${RUNNER_TOKEN}" \
  --name "taska-k8s-$(hostname -s)" \
  --labels "self-hosted,taska-k8s" \
  --unattended \
  --replace

cat <<EOF

==> Runner configured in ${RUNNER_DIR}

Start (foreground):
  cd ${RUNNER_DIR} && ./run.sh

Start as service (macOS/Linux):
  cd ${RUNNER_DIR} && sudo ./svc.sh install && sudo ./svc.sh start

Requirements on this machine:
  - docker (Kaniko build)
  - kubectl --context taska (Argo CD sync)
  - Minikube registry NodePort 30500 reachable as localhost:30500
EOF
