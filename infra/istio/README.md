# 3.1 Istio Service Mesh

**Выбор:** Istio (Envoy sidecar) — Circuit Breaker, Outlier Detection, retries.

## Установка

```bash
./infra/istio/install.sh
```

**Если ошибка `Insufficient memory`:** скрипт удаляет demo-pod'ы `ca-test` (ca-hog) и ставит Istio с меньшими requests (256Mi вместо 2Gi). При необходимости:

```bash
minikube stop -p taska
minikube start -p taska --memory=8192 --cpus=4
./infra/istio/install.sh
```

## Манифесты

| Файл | Назначение |
|------|------------|
| `demo-backends.yaml` | auth-service, listing-service (demo) в `apps` |
| `destination-rules.yaml` | connectionPool + outlierDetection |
| `virtual-services-mesh.yaml` | retries, timeouts |
| `gateway-ingress.yaml` | Gateway + маршруты `/auth`, `/listings`, `/feed` |

## Проверка

```bash
kubectl -n istio-system get pods
kubectl -n apps get pods -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.containers[*].name}{"\n"}{end}'
# у pod'ов должно быть 2 контейнера: app + istio-proxy

kubectl get destinationrule,virtualservice -n apps
kubectl get gateway,virtualservice -n platform
```

## Sidecar injection

Namespace `apps` и `platform` помечены `istio-injection=enabled`.
