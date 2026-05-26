# Argo CD — GitOps (задание 2.2)

## Паттерн App of Apps

```text
taska-root (root Application)
    └── apps/children/*.yaml
            ├── platform-config  → apps/manifests/platform/
            └── kafka-platform   → infra/ansible/roles/strimzi_kafka/files/
```

Root Application описан в `bootstrap/root-application.yaml` и указывает на каталог `apps/children` с `directory.recurse: true`. Argo CD создаёт дочерние Application из YAML-файлов в этом каталоге.

## Установка

1. Сначала Terraform (namespace `platform`):

```bash
cd infra/terraform && terraform apply -auto-approve
```

2. Argo CD:

```bash
chmod +x infra/argocd/install.sh
./infra/argocd/install.sh
```

3. Локальная демонстрация без публичного Git:

```bash
chmod +x infra/argocd/bootstrap/sync-local-apps.sh
./infra/argocd/bootstrap/sync-local-apps.sh
kubectl apply -f apps/manifests/platform/
```

4. С репозиторием GitHub (ветка `infra`):

```bash
kubectl apply -f infra/argocd/bootstrap/root-application.yaml
```

Репозиторий: `https://github.com/grestedjesko/taska_kafka.git`

## Проверка в терминале

```bash
kubectl -n platform get pods -l app.kubernetes.io/name=argocd-server
kubectl -n platform get applications.argoproj.io
kubectl -n platform describe application platform-config
minikube service argocd-server -n platform --url
```

Пароль admin (первый вход):

```bash
kubectl -n platform get secret argocd-initial-admin-secret -o jsonpath='{.data.password}' | base64 -d; echo
```
