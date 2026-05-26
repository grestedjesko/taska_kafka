# 3.2 Ingress / API Gateway + HAProxy + Keepalived

## Схема

```text
Client → [Keepalived VIP] → HAProxy → Istio Ingress Gateway → mesh → microservices
```

**Minikube:** Keepalived не запускаем (нужно 2+ VM). HAProxy — Deployment в `platform`, NodePort `30080`. Istio Gateway — основной API Gateway (Envoy).

## Установка

```bash
./infra/ingress/install.sh
```

## Файлы

- `haproxy/deployment.yaml` — HAProxy в кластере → `istio-ingressgateway`
- `haproxy/haproxy.cfg` — пример для bare-metal
- `keepalived/keepalived.conf` — VRRP VIP для продакшена

## Проверка

```bash
kubectl -n platform get svc haproxy-gateway
kubectl -n istio-system get svc istio-ingressgateway
minikube ip -p taska
curl -fsS "http://$(minikube ip -p taska):30080/health"
curl -fsS -H "x-ratelimit-category: api" "http://$(minikube ip -p taska):30080/listings/"
```
