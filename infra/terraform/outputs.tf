output "namespaces" {
  description = "Created namespace names"
  value       = [for ns in kubernetes_namespace.this : ns.metadata[0].name]
}

output "service_accounts" {
  description = "Created service account references"
  value = {
    for key, sa in kubernetes_service_account.workload :
    key => "${sa.metadata[0].namespace}/${sa.metadata[0].name}"
  }
}

output "secrets" {
  description = "Created secret names by namespace"
  value = {
    data = [
      kubernetes_secret.postgres.metadata[0].name,
      kubernetes_secret.redis.metadata[0].name,
      kubernetes_secret.mongo.metadata[0].name,
    ]
    apps = [kubernetes_secret.kafka_clients.metadata[0].name]
  }
}
