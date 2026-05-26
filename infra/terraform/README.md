# Terraform — базовая инфраструктура кластера (задание 2.1)

Создаёт через Kubernetes provider:

- namespaces: `platform`, `apps`, `data`, `kafka`
- ServiceAccounts: `taska-workload` (apps), `kafka-client` (kafka)
- Role/RoleBinding для чтения ConfigMap/Secret в `apps`
- базовые Secrets для Postgres, Redis, Mongo, Kafka-клиентов

## Требования

- Рабочий kube-context (`taska` для Minikube)
- [Terraform](https://developer.hashicorp.com/terraform/install) >= 1.5

## Применение

```bash
cd infra/terraform
terraform init
terraform plan
terraform apply -auto-approve
```

Проверка:

```bash
kubectl get ns platform apps data kafka
kubectl -n apps get sa,secret
kubectl -n data get secret
terraform output
```

## Переменные

| Переменная | По умолчанию | Описание |
|------------|--------------|----------|
| `kubeconfig_context` | `taska` | context Minikube |
| `postgres_password` | `postgres` | пароль Postgres |
| `mongo_password` | `mongo` | пароль Mongo |

Пример с другим паролем:

```bash
terraform apply -var='postgres_password=changeme'
```
