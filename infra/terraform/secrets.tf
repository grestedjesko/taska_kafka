resource "kubernetes_secret" "postgres" {
  metadata {
    name      = "postgres-credentials"
    namespace = kubernetes_namespace.this["data"].metadata[0].name
    labels    = local.common_labels
  }

  type = "Opaque"

  data = {
    POSTGRES_USER     = "postgres"
    POSTGRES_PASSWORD = var.postgres_password
    POSTGRES_DB       = "postgres"
    DATABASE_URL      = "postgresql://postgres:${var.postgres_password}@postgres.data.svc.cluster.local:5432/postgres"
  }
}

resource "kubernetes_secret" "redis" {
  metadata {
    name      = "redis-credentials"
    namespace = kubernetes_namespace.this["data"].metadata[0].name
    labels    = local.common_labels
  }

  type = "Opaque"

  data = {
    REDIS_PASSWORD = var.redis_password
    REDIS_URL      = "redis://redis.data.svc.cluster.local:6379/0"
  }
}

resource "kubernetes_secret" "mongo" {
  metadata {
    name      = "mongo-credentials"
    namespace = kubernetes_namespace.this["data"].metadata[0].name
    labels    = local.common_labels
  }

  type = "Opaque"

  data = {
    MONGO_INITDB_ROOT_USERNAME = "mongo"
    MONGO_INITDB_ROOT_PASSWORD = var.mongo_password
    MONGO_URI                  = "mongodb://mongo:${var.mongo_password}@mongo.data.svc.cluster.local:27017"
  }
}

resource "kubernetes_secret" "kafka_clients" {
  metadata {
    name      = "kafka-client-config"
    namespace = kubernetes_namespace.this["apps"].metadata[0].name
    labels    = local.common_labels
  }

  type = "Opaque"

  data = {
    KAFKA_BOOTSTRAP_SERVERS = "taska-kafka-kafka-bootstrap.kafka.svc.cluster.local:9092"
  }
}

resource "kubernetes_secret" "argocd_repo_placeholder" {
  metadata {
    name      = "argocd-repo-creds"
    namespace = kubernetes_namespace.this["platform"].metadata[0].name
    labels    = local.common_labels
  }

  type = "Opaque"

  data = {
    # Placeholder for private Git; for local repo ArgoCD uses file/helm path in cluster.
    type = "git"
    url  = "https://github.com/example/taska-kafka.git"
  }
}
