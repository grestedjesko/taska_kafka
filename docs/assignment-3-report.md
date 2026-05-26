# Отчёт по заданию 3 — ядро системы и трафик

**Проект:** taska-kafka  
**Студент:** [ФИО]  
**Дата:** [дата]

---

## Текст для отчёта (как в задании 2)

### Задание 3.1 — Service Mesh (Istio)

```
Установил Istio в namespace istio-system (istiod и istio-ingressgateway).
Включил автоматический sidecar injection в namespace apps и platform.

Настроил политики трафика между микросервисами:
  DestinationRule — circuit breaker и outlier detection для auth-service и listing-service
  VirtualService — retry и таймауты при вызовах между сервисами

Для проверки mesh поднял демо-сервисы auth-service и listing-service в apps.
На Kubernetes 1.34 ingress gateway ставил через скрипт infra/istio/fix-ingress-gateway.sh
(стандартная установка падала на ошибке HPA).
```

### Задание 3.2 — Ingress, HAProxy, Keepalived

```
Настроил единую точку входа в кластер.

Схема: клиент → HAProxy (NodePort 30080) → Istio Ingress Gateway → service mesh → сервисы

API Gateway на Istio:
  Gateway taska-gateway и VirtualService с маршрутами /auth, /listings, /feed и /health

HAProxy развёрнут в namespace platform, балансирует трафик на istio-ingressgateway.

Keepalived — подготовлен только конфиг для production (плавающий VIP на двух серверах).
На Minikube Keepalived не запускал, для проверки достаточно NodePort или port-forward.
```

### Задание 3.3 — Rate Limiting на Ingress

```
Внедрил ограничение частоты запросов на входе (аналог limit_req в nginx).

Компоненты в namespace platform:
  Valkey — хранилище счётчиков (Redis-совместимый бэкенд)
  Envoy Rate Limit Service — сервис лимитов для Envoy

На istio-ingressgateway подключил EnvoyFilter (ingress-ratelimit).

Лимиты по зонам (заголовок x-ratelimit-category):
  auth — 5 запросов в минуту
  api — 60 запросов в минуту
  feed — 120 запросов в минуту
```

### Вывод по части 3

```
В задании 3 настроены service mesh (Istio), единая точка входа через Gateway и HAProxy
и ограничение частоты запросов на ingress. Трафик между сервисами защищён retry
и circuit breaker; снаружи кластера запросы проходят через HAProxy и Istio Ingress Gateway.
```

---

## 3.1 Istio — Service Mesh

**Зачем:** управлять трафиком между микросервисами (retry, circuit breaker, outlier detection), не трогая код сервисов.

**Что сделано:** `infra/istio/` — установка, манифесты в `manifests/`.

| Файл | Назначение |
|------|------------|
| `install.sh` | установка Istio |
| `destination-rules.yaml` | circuit breaker + outlier detection |
| `virtual-services-mesh.yaml` | retry, timeouts |
| `demo-backends.yaml` | тестовые auth-service и listing-service |
| `fix-ingress-gateway.sh` | доставка ingress, если упал на HPA (K8s 1.34) |

**Скрин 1:** `kubectl -n istio-system get pods` — **istiod** и **istio-ingressgateway** Running  
**Скрин 2:** `kubectl -n apps get pods` — у pod'ов **2 контейнера** (app + istio-proxy)  
**Скрин 3:** `kubectl get destinationrule,virtualservice -n apps`

```bash
cd /Users/admin/Downloads/taska-kafka
export PATH="$PATH:$PWD/istio-1.24.2/bin"

./infra/istio/install.sh
# если ingress не поднялся:
./infra/istio/fix-ingress-gateway.sh

kubectl apply -f infra/istio/manifests/

kubectl -n istio-system get pods
kubectl -n apps get pods
kubectl get destinationrule,virtualservice -n apps
```

---

## 3.2 Ingress + HAProxy + Keepalived

**Зачем:** один вход в кластер, балансировка, в проде — плавающий VIP через Keepalived.

**Схема:** `Клиент → HAProxy:30080 → Istio Ingress Gateway → mesh → сервисы`

| Компонент | Где |
|-----------|-----|
| API Gateway (Envoy) | `infra/istio/manifests/gateway-ingress.yaml` |
| HAProxy в кластере | `infra/ingress/haproxy/deployment.yaml` |
| Keepalived (образец) | `infra/ingress/keepalived/keepalived.conf` |

На Minikube Keepalived **не запускаем** (нужно 2 машины). В отчёте: «конфиг для production».

**Скрин 4:** `kubectl get gateway,virtualservice -n platform`  
**Скрин 5:** `kubectl -n platform get svc haproxy-gateway` — NodePort **30080**  
**Скрин 6:** терминал — health через HAProxy или port-forward (см. ниже)

**NodePort на Mac (Docker driver):** с хоста `$(minikube ip):30080` часто **таймаут** без туннеля. Варианты:

1. В отдельном терминале: `minikube tunnel -p taska` (оставить запущенным), затем `curl http://$(minikube ip -p taska):30080/health`
2. Port-forward (надёжно для скрина):  
   `kubectl -n platform port-forward svc/haproxy-gateway 30080:80`  
   `curl http://127.0.0.1:30080/health`
3. Проверка внутри кластера:  
   `kubectl run curl-test --rm -it --image=curlimages/curl -- curl -s http://haproxy-gateway.platform.svc/health`

```bash
cd /Users/admin/Downloads/taska-kafka
./infra/ingress/install.sh

kubectl get gateway,virtualservice -n platform
kubectl -n platform get svc haproxy-gateway
minikube ip -p taska
curl -fsS "http://$(minikube ip -p taska):30080/health"
```

---

## 3.3 Rate Limiting

**Зачем:** ограничить частоту запросов на входе (аналог `limit_req` в `gateway/nginx.conf`).

| Компонент | Где |
|-----------|-----|
| Valkey (Redis-совместимый) | `infra/ratelimit/valkey.yaml` |
| Envoy Rate Limit Service | `infra/ratelimit/deployment.yaml` |
| Лимиты auth/api/feed | `infra/ratelimit/config.yaml` |
| Подключение к Ingress | `infra/ratelimit/envoyfilter-ingress.yaml` |

**Скрин 7:** `kubectl -n platform get pods` — **valkey** и **ratelimit** Running  
**Скрин 8:** `kubectl -n istio-system get envoyfilter ingress-ratelimit`  
**Скрин 9 (по желанию):** много `curl` с заголовком — ответ **429**

```bash
cd /Users/admin/Downloads/taska-kafka
./infra/ratelimit/install.sh

kubectl -n platform get pods | grep -E 'valkey|ratelimit'
kubectl -n istio-system get envoyfilter

# проверка лимита (подставь IP minikube)
for i in $(seq 1 8); do
  curl -s -o /dev/null -w "%{http_code}\n" \
    -H "x-ratelimit-category: auth" \
    "http://$(minikube ip -p taska):30080/auth/"
done
```

---

## Чеклист скриншотов (8–9 штук)

| № | Что на скрине |
|---|----------------|
| 1 | `istio-system`: istiod + ingressgateway Running |
| 2 | `apps`: pod с 2 контейнерами (istio-proxy) |
| 3 | DestinationRule + VirtualService |
| 4 | Gateway + VirtualService в `platform` |
| 5 | Service `haproxy-gateway` NodePort 30080 |
| 6 | `curl` /health через HAProxy |
| 7 | Valkey + ratelimit Running |
| 8 | EnvoyFilter `ingress-ratelimit` |
| 9 | `curl` → 429 (опционально) |

---

## Вывод (2–3 предложения)

В части 3 развёрнут Istio service mesh с политиками отказоустойчивости между микросервисами, настроен вход в кластер через Istio Gateway и HAProxy и включено rate limiting на ingress через Valkey и Envoy Rate Limit Service. Схема Keepalived описана для production; на Minikube проверка выполняется через NodePort 30080 или port-forward.

---

## Если что-то не поднялось

| Проблема | Решение |
|----------|---------|
| Ingress: `HPA name is required` | `./infra/istio/fix-ingress-gateway.sh` |
| Ingress: `0/1`, LDS 0, readiness 15021 | удалить старый `EnvoyFilter` с пустым `vhost.name: ""`; применить `infra/ratelimit/envoyfilter-ingress.yaml` из репо |
| HAProxy CrashLoop | сначала ingress Running, затем `kubectl apply -f infra/ingress/haproxy/deployment.yaml` и restart |
| `curl :30080` таймаут с Mac | `minikube tunnel -p taska` или `kubectl -n platform port-forward svc/haproxy-gateway 30080:80` |
| Istio Out Of Memory | `minikube delete -p taska` и `MINIKUBE_MEMORY=8192 ./infra/k8s-cluster/start-minikube-cilium.sh` |
