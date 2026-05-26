# 3.3 Rate Limiting (Envoy RLS + Valkey)

Как в `gateway/nginx.conf`: auth 5/min, api 60/min, feed 120/min.

- **Valkey** — Redis-совместимый бэкенд для счётчиков
- **envoyproxy/ratelimit** — gRPC Rate Limit Service
- **EnvoyFilter** — подключает RLS к `istio-ingressgateway`

Заголовок `x-ratelimit-category` задаётся в `gateway-ingress.yaml` (auth / api / feed).

## Установка

После Istio:

```bash
./infra/ratelimit/install.sh
```

## Проверка

```bash
kubectl -n platform get pods -l app=valkey
kubectl -n platform get pods -l app=ratelimit
kubectl -n istio-system get envoyfilter ingress-ratelimit

# много запросов — ожидаем 429 (если RLS активен)
for i in $(seq 1 10); do curl -s -o /dev/null -w "%{http_code}\n" \
  -H "x-ratelimit-category: auth" \
  "http://$(minikube ip -p taska):$(kubectl -n istio-system get svc istio-ingressgateway -o jsonpath='{.spec.ports[?(@.name=="http2")].nodePort}')/auth/"; done
```
