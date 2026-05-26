# Local Container Registry

Docker Registry v2 in namespace `platform` for CI-built images.

| Access | URL |
|--------|-----|
| In-cluster (Kaniko, pods) | `taska-registry.platform.svc.cluster.local:5000` |
| From host (docker push) | `localhost:30500` |

```bash
./infra/registry/install.sh
kubectl -n platform get svc taska-registry
curl -s http://localhost:30500/v2/_catalog
```

Image naming: `taska-registry.platform.svc.cluster.local:5000/taska/<service>:<tag>`
