# Autoscaling

Для задания 1.2 выбран Cluster Autoscaler.

## Почему Cluster Autoscaler

Cluster Autoscaler проще показать в учебном проекте: он отвечает именно за масштабирование worker-node, когда pod'ам не хватает ресурсов для запуска.

Karpenter не выбран, потому что ему нужна инфраструктура, которая умеет по запросу создавать новые worker-node. Локальный Minikube работает на одном компьютере и не предоставляет полноценный внешний node provider. Поэтому в локальной среде Karpenter будет менее полезен и сложнее для демонстрации.

## Установка

Cluster Autoscaler в этом проекте настроен через provider `clusterapi`, поэтому сначала ставятся `cert-manager` и core provider Cluster API:

```bash
./infra/autoscaling/install-cluster-api.sh
```

После этого применяется сам Cluster Autoscaler:

```bash
kubectl apply -f infra/autoscaling/cluster-autoscaler.yaml
```

Проверка:

```bash
kubectl -n kube-system get deployment cluster-autoscaler
kubectl -n kube-system get pods -l app=cluster-autoscaler
kubectl -n kube-system logs deploy/cluster-autoscaler --tail=80
```

## Ограничение Minikube

В локальном Minikube Cluster Autoscaler можно установить как компонент кластера, но реальное автоматическое добавление новых worker-node ограничено. Причина простая: кластер работает внутри ресурсов одного компьютера. Для полноценного node autoscaling нужна среда, где Kubernetes может создавать или удалять worker-node через внешний провайдер ресурсов.

Для демонстрации нагрузки на приложения дальше можно использовать HPA. Разница такая:

```text
HPA масштабирует pod'ы приложения.
Cluster Autoscaler масштабирует worker-node.
```
