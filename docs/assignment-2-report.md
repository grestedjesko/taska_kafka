# Отчёт по заданию 2

**Проект:** taska-kafka  
**Студент:** [ФИО]  
**Дата:** 26.05.2026

## Что требовалось

Подготовить базу в Kubernetes: «скелет» кластера, GitOps (Argo CD), Kafka для событий между микросервисами.

---

## 2.1 Terraform — что это и зачем

**Terraform** — инструмент «инфраструктура как код». Мы описываем в файлах `.tf`, *что* должно быть в Kubernetes, и одной командой `terraform apply` создаём это в кластере.  
**Не поднимает** сам Minikube — только настраивает уже запущенный кластер (`taska`).

**Зачем:** чтобы не создавать вручную десятки `kubectl create namespace/secret`. Всё версионируется в Git и повторяется одинаково.

**Что сделано** (`infra/terraform/`):

| Что создано | Зачем |
|-------------|--------|
| 4 namespace: `platform`, `apps`, `data`, `kafka` | Разделить GitOps, приложения, БД и Kafka |
| ServiceAccount `taska-workload` | Под каким «пользователем» в K8s будут работать pod'ы приложений |
| Secrets (postgres, redis, mongo, kafka) | Пароли и URL для сервисов — не хардкодить в манифестах |
| Role + RoleBinding | Разрешить приложениям читать свои ConfigMap/Secret |

**Скриншот 1:** терминал после `terraform apply` — вывод `Apply complete!` и `terraform output`.  
**Скриншот 2:** `kubectl get ns` — четыре namespace.  
**Скриншот 3:** `kubectl -n data get secret` и `kubectl -n apps get sa`.

```bash
cd /Users/admin/Downloads/taska-kafka/infra/terraform
terraform init && terraform apply -auto-approve
terraform output
kubectl get ns platform apps data kafka
kubectl -n data get secret
kubectl -n apps get sa,role,rolebinding
```

---

## 2.2 Argo CD — App of Apps

**Argo CD** — следит за Git (или локальными манифестами) и сам применяет их в кластер (GitOps).

**App of Apps** — одна «главная» Application смотрит в папку `apps/children/` и создаёт из неё дочерние Application. Так проще управлять многими сервисами.

**Репозиторий:** https://github.com/grestedjesko/taska_kafka.git (ветка `infra`)

**Что сделано:**

- Установка Argo CD в namespace `platform` — `infra/argocd/install.sh`
- Root Application (App of Apps) — `infra/argocd/bootstrap/root-application.yaml` → тянет `apps/children/` из GitHub
- Дочерние apps: `platform-config` (ConfigMap), `kafka-platform` (манифесты Kafka)

**Скриншот 4:** `kubectl -n platform get pods` — pod'ы `argocd-*` в статусе Running.  
**Скриншот 5:** `kubectl -n platform get applications.argoproj.io` — `taska-root`, `platform-config`, статус Synced/Healthy.  
**Скриншот 6 (по желанию):** UI Argo CD — репозиторий подключён, приложения зелёные.

```bash
cd /Users/admin/Downloads/taska-kafka
kubectl apply -f infra/argocd/bootstrap/root-application.yaml
kubectl -n platform get pods | grep argocd
kubectl -n platform get applications.argoproj.io
kubectl -n platform describe application taska-root | tail -20
kubectl -n platform get configmap taska-platform-info
```

---

## 2.3 Ansible + Strimzi Kafka

**Кратко (формат для отчёта):**

```
Запустил playbook infra/ansible/playbooks/deploy-kafka.yml (роль strimzi_kafka)
через Helm поставил Strimzi operator в namespace kafka
CR Kafka taska-kafka — KRaft (без ZooKeeper, стабильнее на Minikube)
CR KafkaTopic — 17 топиков (listing.created, user.updated и т.д.)
для K8s 1.34 задал STRIMZI_KUBERNETES_VERSION=major=1,minor=34
брокер: taska-kafka-kafka-bootstrap.kafka.svc.cluster.local:9092
```

**Ansible** — автоматизирует шаги установки (как скрипт, но по шагам с playbook).

**Strimzi** — оператор в Kubernetes: по манифесту `Kafka` сам поднимает ZooKeeper, брокер Kafka и топики (аналог StatefulSet, но управляемый оператором).

**Зачем:** в docker-compose Kafka была в compose; в K8s её ставим через Strimzi, топики — те же, что в `docker-compose.yml`.

**Что сделано** (`infra/ansible/roles/strimzi_kafka/`):

- Helm: оператор Strimzi
- CR `Kafka` — кластер `taska-kafka`
- CR `KafkaTopic` — 17 топиков (`listing.created`, `user.updated`, …)
- Обход для K8s 1.34: переменная `STRIMZI_KUBERNETES_VERSION`

**Что скринить (достаточно 3–4, playbook уже гоняли):**

| № | Команда | Что видно на скрине |
|---|---------|---------------------|
| 7 | см. ниже `ansible-playbook ...` | Внизу `PLAY RECAP`: `failed=0` (если перезапускаешь) |
| 8 | `kubectl -n kafka get kafka` | `taska-kafka` **READY True** |
| 9 | `kubectl -n kafka get pods` | operator, zookeeper, kafka, entity-operator **Running** |
| 10 | `kubectl -n kafka get kafkatopic` | все топики **READY True** |

Скрин 7 **не обязателен**, если playbook уже проходил — хватит 8–10.

```bash
# правильная команда (не "PLAY RECAP" — это только строка в конце вывода):
cd /Users/admin/Downloads/taska-kafka/infra/ansible
ansible-playbook playbooks/deploy-kafka.yml

# для скринов после установки:
kubectl -n kafka get kafka
kubectl -n kafka get pods
kubectl -n kafka get kafkatopic
kubectl -n kafka get svc taska-kafka-kafka-bootstrap
```

Адрес брокера для сервисов: `taska-kafka-kafka-bootstrap.kafka.svc.cluster.local:9092`

---

## Вывод (2–3 предложения для отчёта)

В задании 2 настроена базовая платформа в Minikube: Terraform создаёт namespace, учётки и секреты; Argo CD разворачивает конфигурацию по паттерну App of Apps; Ansible с Strimzi поднимает Kafka и топики для event-driven архитектуры маркетплейса. Дальше в namespace `apps` можно выкатывать микросервисы из Helm-чартов.

---

## Чеклист скриншотов (10 штук)

| № | Что на скрине |
|---|----------------|
| 1 | `terraform apply` / `terraform output` |
| 2 | `kubectl get ns` (4 namespace) |
| 3 | Secrets в `data`, SA в `apps` |
| 4 | Pod'ы Argo CD Running |
| 5 | `applications.argoproj.io` |
| 6 | UI Argo CD (опционально) |
| 7 | Успешный `ansible-playbook` |
| 8 | `kafka/taska-kafka` Ready |
| 9 | Pod'ы Kafka/ZK Running |
| 10 | Все `kafkatopic` Ready |
