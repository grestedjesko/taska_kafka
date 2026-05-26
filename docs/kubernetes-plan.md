# Kubernetes Implementation Plan

## Выбранный локальный вариант

Для локальной инфраструктуры используется `Minikube + Cilium`.

Причины:

- Minikube уже установлен на рабочей машине.
- Cilium поддерживается как CNI через `minikube start --cni cilium`.
- Такой вариант проще Talos/k3s/k0s и достаточен для учебной демонстрации eBPF CNI, сетевых политик и дальнейшего GitOps.

## Структура репозитория

- `infra/k8s-cluster` - запуск и проверка локального Kubernetes-кластера.
- `infra/terraform` - базовые namespaces, service accounts, secrets.
- `infra/argocd` - bootstrap ArgoCD.
- `infra/ansible` - роль для Strimzi Kafka.
- `charts` - Helm charts сервисов.
- `apps` - ArgoCD Applications.
- `load-tests` - Locust-сценарии.
- `docs` - документация для защиты.

## Следующие шаги

1. Поднять Minikube-кластер с Cilium. Готово: профиль `taska`, Kubernetes `v1.34.0`, node `Ready`, Cilium pod `Running`.
2. Установить Cluster Autoscaler. Готово: установлен `cert-manager`, Cluster API core provider, `cluster-autoscaler` в namespace `kube-system`, а также `metrics-server` для будущего HPA.
3. Terraform базовых namespaces/SA/Secrets. Готово: `infra/terraform`, отчёт `docs/assignment-2-report.md`.
4. ArgoCD App of Apps. Готово: `infra/argocd`, `apps/children/`.
5. CI/CD и Helm charts. Готово: `infra/registry`, `infra/cicd`, `charts/*`, `.gitlab-ci.yml`, отчёт `docs/assignment-5-report.md`.
6. Strimzi Kafka через Ansible. Готово: `infra/ansible/roles/strimzi_kafka`.
7. Задание 3 (трафик). Готово: `infra/istio`, `infra/ingress`, `infra/ratelimit`, отчёт `docs/assignment-3-report.md`.
8. Observability. Готово: `infra/observability` (Prometheus + Grafana + Loki + Promtail), отчёт `docs/observability-report.md`.

## Autoscaling

Для задания 1.2 выбран Cluster Autoscaler. Karpenter не выбран, потому что для него нужна среда, которая умеет автоматически создавать новые worker-node. Локальный Minikube работает на одном компьютере, поэтому полноценное создание новых node ограничено ресурсами этой машины.

В проект добавлены манифесты:

- `infra/autoscaling/install-cluster-api.sh` - установка `cert-manager` и Cluster API core provider.
- `infra/autoscaling/cluster-autoscaler.yaml` - RBAC и Deployment Cluster Autoscaler.
- `infra/autoscaling/README.md` - команды установки и проверки.

Проверка:

```bash
kubectl -n kube-system get deployment cluster-autoscaler
kubectl -n kube-system get pods -l app=cluster-autoscaler -o wide
kubectl -n capi-system get pods
kubectl -n kube-system get pods -l k8s-app=metrics-server
```
