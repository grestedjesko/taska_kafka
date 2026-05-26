# Local Kubernetes Cluster

Локальный кластер для проекта поднимается через Minikube с Cilium CNI.

## Требования

- Docker Desktop запущен.
- Установлены `minikube`, `kubectl`, `helm`.

Проверка:

```bash
minikube version
kubectl version --client=true
helm version --short
```

## Запуск

```bash
./infra/k8s-cluster/start-minikube-cilium.sh
```

По умолчанию используется профиль `taska`, 4 CPU и 6 GB RAM. Параметры можно переопределить:

```bash
MINIKUBE_PROFILE=taska MINIKUBE_CPUS=4 MINIKUBE_MEMORY=6144 ./infra/k8s-cluster/start-minikube-cilium.sh
```

## Проверка

```bash
./infra/k8s-cluster/check-cluster.sh
```

Минимальный успешный результат:

- node находится в состоянии `Ready`;
- в `kube-system` запущен `cilium`;
- системные pod'ы Kubernetes работают.

## Остановка

```bash
minikube stop --profile taska
```

## Удаление

```bash
minikube delete --profile taska
```
