#!/usr/bin/env bash
# Bump image.tag in charts/<service>/values.yaml
set -euo pipefail

SERVICE="${1:?service name required}"
TAG="${2:?image tag required}"
VALUES="charts/${SERVICE}/values.yaml"

if [[ ! -f "${VALUES}" ]]; then
  echo "Chart values not found: ${VALUES}" >&2
  exit 1
fi

if command -v yq >/dev/null 2>&1; then
  yq -i ".image.tag = \"${TAG}\"" "${VALUES}"
else
  sed -i.bak -E "s/^  tag:.*/  tag: ${TAG}/" "${VALUES}"
  rm -f "${VALUES}.bak"
fi

echo "Updated ${VALUES} -> tag ${TAG}"
