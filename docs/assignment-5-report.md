# Отчёт по заданию 5 — CI/CD и Helm charts

**Проект:** taska-kafka  
**Репозиторий:** https://github.com/grestedjesko/taska_kafka  
**Студент:** [ФИО]  
**Дата:** [дата]

---

## Текст для отчёта

### Задание 5.1 — GitHub Actions Self-Hosted Runner

```
Рассмотрел варианты CI-раннеров:
  GitHub Actions Self-Hosted Runner
  GitLab Runner (Kubernetes executor)
  Jenkins agent на Kubernetes

Выбрал GitHub Actions Self-Hosted Runner:
  проект размещён на GitHub (grestedjesko/taska_kafka), workflow в .github/workflows/
  runner на локальной машине с Minikube — Kaniko через docker run, kubectl для Argo CD
  не нужен отдельный GitLab; push в infra автоматически запускает pipeline

На рабочей машине настроил:
  taska-registry в namespace platform — локальный OCI Registry (NodePort 30500)
  self-hosted runner с labels self-hosted, taska-k8s (скрипт infra/cicd/github-runner/install.sh)
  docker + kubectl --context taska на хосте runner'а
```

### Задание 5.2 — Pipeline: Kaniko → Registry → Helm → Argo CD

```
Настроил workflow .github/workflows/build.yml (ветка infra):

  build — Kaniko (docker run gcr.io/kaniko-project/executor)
    context: services/<имя-сервиса>
    push: localhost:30500/taska/<service>:<short-sha>

  deploy — обновление Helm chart
    image.tag в charts/<service>/values.yaml
    git commit + push [skip ci] (GitOps)
    Argo CD sync через infra/cicd/argocd-sync.sh

Схема: push в GitHub → self-hosted runner → Kaniko → taska-registry →
       обновление values.yaml → Argo CD подхватывает tag → rollout в namespace apps.
```

### Задание 5.3 — Helm charts для микросервисов

```
Написал Helm charts для 4 микросервисов (3+ по заданию):

  charts/auth-service      — Postgres (auth_db), Redis, Kafka
  charts/listing-service   — Postgres (listing_db), Kafka
  charts/feed-service      — Redis (кэш ленты), Kafka consumer
  charts/listing-archive   — MongoDB (NoSQL, холодный архив), Kafka consumer

Подключения через Kubernetes Secrets в namespace apps:
  kafka-client-config     — KAFKA_BOOTSTRAP_SERVERS (Strimzi bootstrap)
  auth-service-env и др.  — DATABASE_URL / REDIS_URL / MONGO_URL
  jwt-secret              — JWT для auth и listing

Data layer в namespace data: Postgres, Redis, MongoDB (infra/data/).
Argo CD child apps: apps/children/auth-service.yaml, listing-service, feed-service,
listing-archive, data-layer (repoURL → GitHub, branch infra).
```

### Вывод

```
Развернут CI/CD на GitHub Actions: self-hosted runner собирает образы через Kaniko,
пушит в taska-registry, обновляет Helm values и синхронизирует Argo CD.
Микросервисы описаны Helm-чартами с подключением к Kafka (Strimzi), Redis и Postgres/MongoDB.
```

---

## Установка

```bash
cd /Users/admin/Downloads/taska-kafka

# 1. Registry + Postgres/Redis/Mongo
./infra/cicd/install.sh

# 2. GitHub self-hosted runner
# GitHub → Settings → Actions → Runners → New self-hosted runner → token
export RUNNER_TOKEN=xxxxxxxx
./infra/cicd/github-runner/install.sh
cd infra/cicd/github-runner/actions-runner && ./run.sh

# 3. Argo CD apps
./infra/argocd/bootstrap/sync-local-apps.sh

# 4. Push в GitHub (ветка infra) — workflow запустится на runner
git push origin infra
```

---

## Структура файлов

| Путь | Назначение |
|------|------------|
| `.github/workflows/build.yml` | GitHub Actions: Kaniko + Helm + Argo CD |
| `infra/cicd/github-runner/install.sh` | Регистрация self-hosted runner |
| `infra/registry/` | Локальный Docker Registry |
| `infra/data/` | Postgres, Redis, MongoDB + app secrets |
| `charts/*` | Helm charts микросервисов |
| `apps/children/*.yaml` | Argo CD Applications → GitHub infra |

---

## Проверка

```bash
curl -s http://localhost:30500/v2/_catalog
kubectl -n platform get applications | grep -E 'auth|listing|feed|data'
kubectl -n apps get pods
```

---

## Чеклист скриншотов

| № | Что на скрине |
|---|----------------|
| 1 | GitHub → **Settings → Actions → Runners** — runner **taska-k8s-*** online, labels `self-hosted`, `taska-k8s` |
| 2 | GitHub → **Actions** → workflow **Build and Deploy** — зелёный run (jobs build-deploy) |
| 3 | `kubectl -n platform get pods` — **taska-registry** Running |
| 4 | `curl http://localhost:30500/v2/_catalog` — репозитории `taska/auth-service` и др. |
| 5 | `kubectl -n platform get applications` — auth/listing/feed **Synced / Healthy** |
| 6 | `kubectl -n apps get pods` — образы `taska-registry.../taska/...`, не http-echo |
| 7 | `kubectl -n data get pods` — postgres, redis, mongo Running |
| 8 | GitHub → commit **ci: bump auth-service to ...** — обновление `charts/*/values.yaml` |

---

## Если что-то не поднялось

| Проблема | Решение |
|----------|---------|
| Workflow queued, не стартует | runner offline: `./run.sh` в `actions-runner/`; labels `self-hosted, taska-k8s` |
| Kaniko не пушит | registry: `./infra/registry/install.sh`; URL `localhost:30500`, флаги `--insecure` |
| git push failed в workflow | Settings → Actions → General → **Read and write** для GITHUB_TOKEN |
| Argo CD OutOfSync | `./infra/cicd/argocd-sync.sh auth-service`; проверить repoURL в Application |
| ImagePullBackOff | tag в `charts/*/values.yaml`; образ in-cluster: `taska-registry.platform.svc.cluster.local:5000` |

---

## Локальная сборка без GitHub

```bash
./infra/cicd/local-build.sh auth-service v1
```
