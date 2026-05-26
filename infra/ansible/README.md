# Ansible — деплой Kafka через Strimzi (задание 2.3)

Роль `strimzi_kafka` автоматизирует:

1. namespace `kafka`
2. установку Strimzi Operator через Helm
3. Kafka CR (StatefulSet-подобные pod'ы управляются оператором)
4. KafkaTopic CR для событий маркетплейса

## Требования

- `kubectl`, `helm`, `ansible-playbook` >= 2.14
- namespace `kafka` (создаётся Terraform или ролью)
- kube-context `taska`

**Kubernetes 1.32+:** Strimzi 0.45 падает с `emulationMajor` в логах оператора. Роль задаёт `STRIMZI_KUBERNETES_VERSION=major=1,minor=34` (см. [issue #11386](https://github.com/strimzi/strimzi-kafka-operator/issues/11386)).

```bash
pip install ansible
ansible-galaxy collection install -r requirements.yml
```

## Запуск

```bash
cd /Users/admin/Downloads/taska-kafka/infra/ansible
ansible-playbook playbooks/deploy-kafka.yml
```

Скрипты Argo/Istio — только из **корня** репозитория: `cd /Users/admin/Downloads/taska-kafka`.

Если оператор в `CrashLoopBackOff` и в логах `emulationMajor`:

```bash
kubectl -n kafka set env deployment/strimzi-cluster-operator \
  STRIMZI_KUBERNETES_VERSION="major=1,minor=34"
kubectl -n kafka rollout status deployment/strimzi-cluster-operator
```

Или переустановить через playbook (Helm values уже содержат fix).

Если Helm падает с `rolebindings ... already exists` (оборванная установка):

```bash
kubectl -n kafka delete rolebinding \
  strimzi-cluster-operator-entity-operator-delegation \
  strimzi-cluster-operator \
  strimzi-cluster-operator-watched \
  --ignore-not-found
ansible-playbook playbooks/deploy-kafka.yml
```

## Проверка

```bash
kubectl -n kafka get pods
kubectl -n kafka get kafka,kafkatopic
kubectl -n kafka get svc taska-kafka-kafka-bootstrap
```

Bootstrap для сервисов:

`taska-kafka-kafka-bootstrap.kafka.svc.cluster.local:9092`
