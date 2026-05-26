# Отчёт — Observability (метрики и логи)

**Проект:** taska-kafka  
**Студент:** [ФИО]  
**Дата:** [дата]

---

## Текст для отчёта

### Выбор стека

```
Рассмотрел варианты для observability:

Логи: Loki, VictoriaLogs, ELK, SigNoz
Метрики: Prometheus, VictoriaMetrics, InfluxDB
Трейсы: Jaeger, Uptrace

Выбрал классический стек Grafana + Prometheus + Loki:
  Prometheus — стандарт метрик в Kubernetes, ServiceMonitor/PodMonitor из коробки
  Loki — лёгкое хранилище логов по labels (namespace, pod), меньше ресурсов чем ELK
  Grafana — единая точка для метрик и логов, готовые дашборды K8s/Istio

VictoriaMetrics/Logs и ELK тяжелее для Minikube; SigNoz/Uptrace — all-in-one,
но для учебного проекта достаточно раздельного проверенного стека без APM-сложности.
```

### Развёртывание

```
Настроил observability в namespace platform.

Компоненты:
  kube-prometheus-stack (release observability) — Prometheus + Grafana + node-exporter + kube-state-metrics
  Loki (SingleBinary) — хранение логов, gateway loki-gateway
  Promtail — сбор логов с pod'ов кластера

Grafana подключена к Prometheus и Loki (datasource).
ServiceMonitor istiod и PodMonitor istio-ingressgateway — метрики Istio mesh.

Доступ:
  Grafana — NodePort 30300 (admin / taska-grafana)
  Prometheus — port-forward svc/observability-prometheus 9090:9090
  Loki — port-forward svc/loki-gateway 3100:80
```

### Пример что работает

```
# pod'ы observability Running
kubectl -n platform get pods | grep -E 'grafana|prometheus|loki|promtail'

# метрики Istio в Prometheus (targets UP)
kubectl -n platform port-forward svc/observability-prometheus 9090:9090
# http://127.0.0.1:9090/targets — job istiod, istio-ingressgateway

# логи приложений в Loki
kubectl -n platform port-forward svc/loki-gateway 3100:80
curl -sG "http://127.0.0.1:3100/loki/api/v1/query_range" \
  --data-urlencode 'query={namespace="apps"}' --data-urlencode 'limit=5'

# Grafana — Explore → Loki: {namespace="platform"} или Prometheus: up{job="istiod"}

# Dashboard (для скрина)
kubectl -n platform port-forward svc/observability-grafana 3000:80
# http://127.0.0.1:3000/d/taska-observability  (admin / taska-grafana)
```

### Вывод

```
Развёрнут классический observability-стек: Prometheus собирает метрики Kubernetes и Istio,
Promtail отправляет логи pod'ов в Loki, Grafana визуализирует метрики и логи в одном UI.
Стек укладывается в ресурсы Minikube и покрывает базовые требования мониторинга платформы.
```

---

## Установка

```bash
cd /Users/admin/Downloads/taska-kafka
./infra/observability/install.sh
```

Файлы: `infra/observability/` — `install.sh`, `values-*.yaml`, `istio-monitors.yaml`.

---

## Чеклист скриншотов

| № | Что на скрине |
|---|----------------|
| 1 | `kubectl -n platform get pods` — grafana, prometheus, loki, promtail Running |
| 2 | Prometheus `/targets` — istiod и kube-state-metrics UP |
| 3 | Grafana → **Taska Kafka — Observability** — метрики + логи |
| 4 | Grafana → Explore → Loki, запрос `{namespace="apps"}` — строки логов (опционально) |

---

## Если что-то не поднялось

| Проблема | Решение |
|----------|---------|
| Loki CrashLoop `read-only file system` | в `values-loki.yaml` включён PVC (`singleBinary.persistence.enabled: true`), переустановить: `helm uninstall loki -n platform && ./infra/observability/install.sh` |
| Prometheus Pending (PVC) | `kubectl -n platform get pvc`; при нехватке места уменьшить `storage: 2Gi` в values-prometheus |
| Istio targets DOWN | проверить `kubectl -n istio-system get servicemonitor,podmonitor`; ingress — PodMonitor (порт http-envoy-prom) |
| OOM на Minikube | `minikube stop -p taska && MINIKUBE_MEMORY=8192 ./infra/k8s-cluster/start-minikube-cilium.sh` |
