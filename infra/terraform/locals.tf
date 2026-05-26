locals {
  common_labels = {
    "app.kubernetes.io/part-of" = "taska-kafka"
    environment                   = var.environment
    managed-by                    = "terraform"
  }

  namespaces = {
    platform = "GitOps, ingress, observability"
    apps     = "Backend microservices"
    data     = "Postgres, Redis, MongoDB"
    kafka    = "Strimzi Kafka cluster and topics"
  }

  service_accounts = {
    apps = {
      namespace = "apps"
      name      = "taska-workload"
    }
    kafka = {
      namespace = "kafka"
      name      = "kafka-client"
    }
  }
}
