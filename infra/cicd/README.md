# CI/CD — GitHub Actions + Kaniko + Argo CD

Репозиторий: **https://github.com/grestedjesko/taska_kafka** (ветка `infra`).

## Компоненты

| Компонент | Где | Назначение |
|-----------|-----|------------|
| taska-registry | platform, NodePort 30500 | Локальный OCI Registry |
| GitHub Actions self-hosted runner | хост с Minikube | Job'ы workflow на вашей машине |
| Kaniko | docker run в job | Сборка образов без Docker daemon в K8s |
| `.github/workflows/build.yml` | GitHub | Build → Push → Helm tag → Argo CD sync |
| Argo CD apps | platform | Deploy Helm charts из `charts/` |

## Установка

```bash
cd /Users/admin/Downloads/taska-kafka

# Registry + Postgres/Redis/Mongo
./infra/cicd/install.sh

# Self-hosted runner (token из GitHub UI)
export RUNNER_TOKEN=xxxxxxxxxxxx
./infra/cicd/github-runner/install.sh
cd infra/cicd/github-runner/actions-runner && ./run.sh

# Argo CD child apps
./infra/argocd/bootstrap/sync-local-apps.sh
```

### Token runner

GitHub → **Settings → Actions → Runners → New self-hosted runner** → скопировать token одноразовый.

На машине runner должны быть: **docker**, **kubectl** (`--context taska`), доступ к **localhost:30500**.

## Pipeline

Workflow `.github/workflows/build.yml`:

1. **Kaniko** — `services/<service>` → `localhost:30500/taska/<service>:<sha>`
2. **Helm** — `image.tag` в `charts/<service>/values.yaml`
3. **Git push** — commit `[skip ci]` (без зацикливания)
4. **Argo CD sync** — `./infra/cicd/argocd-sync.sh`

Ручной запуск: **Actions → Build and Deploy → Run workflow** → выбрать сервис.

## Локальная сборка без GitHub

```bash
./infra/cicd/local-build.sh auth-service v1
kubectl -n apps get pods -l app=auth-service
```

## Secrets (опционально)

| Secret | Зачем |
|--------|--------|
| `GITHUB_TOKEN` | выдаётся автоматически для push chart updates |
| `ARGOCD_TOKEN` | sync через API (если не используете kubectl на runner) |

## GitLab (альтернатива)

Файл `.gitlab-ci.yml` оставлен как запасной вариант; для GitHub используйте workflow выше.
