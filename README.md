# Taska Kafka

Микросервисный маркетплейс для подготовки DevOps/Kubernetes-платформы. Локальный baseline запускается через Docker Compose, а следующие этапы переносят эти же сервисы в Kubernetes, Helm и ArgoCD.

## Архитектура

HTTP-вход:

- `frontend` - Next.js UI, порт `3000`.
- `gateway` - nginx API gateway, порт `80`, rate limiting описан в `gateway/nginx.conf`.

Backend-сервисы:

- `auth-service` - авторизация, OTP, JWT, события пользователей.
- `listing-service` - объявления, загрузки, события listing.
- `moderation-service` - модерация объявлений/отзывов.
- `promotion-service` - продвижение объявлений.
- `feed-service` - агрегированная лента с Redis-кешем.
- `review-service` - отзывы.
- `listing-archive` - Kafka consumer для архивации удаленных объявлений в MongoDB.

Инфраструктура:

- `kafka` + `zookeeper` - локальный брокер событий.
- `kafka-init` - одноразовое создание Kafka topics.
- `postgres` - основные SQL-базы.
- `redis` - кеш и OTP/session-зависимости.
- `mongo` - холодный архив.

## Локальный запуск

Создать `.env` на основе примера:

```bash
cp .env.example .env
```

Запустить проект:

```bash
docker compose up -d --build
```

Проверить состояние контейнеров:

```bash
docker compose ps
```

Проверить HTTP health endpoints:

```bash
curl -fsS http://localhost/health
curl -fsS http://localhost:8001/health
curl -fsS http://localhost:8002/health
curl -fsS http://localhost:8003/health
curl -fsS http://localhost:8004/health
curl -fsS http://localhost:8005/health
curl -fsS http://localhost:8006/health
```

Открыть frontend:

```bash
curl -fsS http://localhost:3000
```

## Порты

Наружу публикуются только HTTP-точки приложения:

- `80` - gateway.
- `3000` - frontend.
- `8001` - auth-service.
- `8002` - listing-service.
- `8003` - moderation-service.
- `8004` - promotion-service.
- `8005` - feed-service.
- `8006` - review-service.

Postgres, MongoDB, Redis и Kafka не публикуются на host-порты, потому что сервисы обращаются к ним по DNS-именам внутри compose-сети. Это снижает конфликты с уже запущенными локальными БД и ближе к будущей Kubernetes-схеме.

## Первый этап платформы

Baseline для дальнейшей миграции готов, если выполняются условия:

- `docker compose up -d --build` завершился успешно.
- `docker compose ps` показывает healthy для инфраструктуры и backend-сервисов.
- `http://localhost/health` возвращает gateway status.
- Все сервисные `/health` endpoints возвращают `status=ok`.
- Frontend отвечает на `http://localhost:3000`.

Следующий этап: подготовить структуру `infra/`, `charts/` и `apps/` для Kubernetes, Helm и ArgoCD.

## Kubernetes

Локальный Kubernetes-кластер поднимается через Minikube с Cilium CNI.

Инструкции и smoke-check находятся в `infra/k8s-cluster/README.md`.

Cluster Autoscaler для задания 1.2 находится в `infra/autoscaling/README.md`.
