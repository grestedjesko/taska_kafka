# Observability — Prometheus + Grafana + Loki + Promtail

Классический стек: метрики (Prometheus), логи (Loki), визуализация (Grafana).

| Компонент | Назначение |
|-----------|------------|
| **Prometheus** (kube-prometheus-stack) | сбор метрик K8s, node-exporter, kube-state-metrics, Istio |
| **Grafana** | дашборды, datasource Prometheus + Loki |
| **Loki** | агрегация и хранение логов |
| **Promtail** | агент сбора логов с pod'ов |

## Установка

```bash
./infra/observability/install.sh
```

## Проверка

```bash
kubectl -n platform get pods | grep -E 'grafana|prometheus|loki|promtail'

# Grafana — NodePort 30300 или port-forward
kubectl -n platform port-forward svc/observability-grafana 3000:80
# login: admin / taska-grafana
# Dashboards → Taska Kafka — Observability
# прямая ссылка: http://127.0.0.1:3000/d/taska-observability

# Prometheus targets
kubectl -n platform port-forward svc/observability-prometheus 9090:9090
# открыть http://127.0.0.1:9090/targets

# Loki — логи namespace platform
kubectl -n platform port-forward svc/loki-gateway 3100:80
curl -sG "http://127.0.0.1:3100/loki/api/v1/query_range" \
  --data-urlencode 'query={namespace="apps"}' --data-urlencode 'limit=5' | jq .
```

## Почему этот стек

- **Prometheus** — де-факто стандарт метрик в Kubernetes, нативная интеграция с ServiceMonitor/PodMonitor.
- **Loki** — лёгкое хранилище логов, индексирует labels (namespace, pod), не дублирует полный текст в Elasticsearch.
- **Grafana** — единая точка для метрик и логов, готовые дашборды для K8s и Istio.

Альтернативы (VictoriaMetrics/Logs, ELK, SigNoz, Jaeger) тяжелее для Minikube или требуют отдельный стек для трейсов.
