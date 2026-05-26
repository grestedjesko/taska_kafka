resource "kubernetes_service_account" "workload" {
  for_each = local.service_accounts

  metadata {
    name      = each.value.name
    namespace = kubernetes_namespace.this[each.value.namespace].metadata[0].name
    labels = merge(local.common_labels, {
      "app.kubernetes.io/name" = each.value.name
    })
  }

  automount_service_account_token = true
}

resource "kubernetes_role" "apps_reader" {
  metadata {
    name      = "taska-apps-reader"
    namespace = kubernetes_namespace.this["apps"].metadata[0].name
    labels    = local.common_labels
  }

  rule {
    api_groups = [""]
    resources  = ["configmaps", "secrets"]
    verbs      = ["get", "list", "watch"]
  }
}

resource "kubernetes_role_binding" "apps_reader" {
  metadata {
    name      = "taska-apps-reader"
    namespace = kubernetes_namespace.this["apps"].metadata[0].name
    labels    = local.common_labels
  }

  role_ref {
    api_group = "rbac.authorization.k8s.io"
    kind      = "Role"
    name      = kubernetes_role.apps_reader.metadata[0].name
  }

  subject {
    kind      = "ServiceAccount"
    name      = kubernetes_service_account.workload["apps"].metadata[0].name
    namespace = kubernetes_namespace.this["apps"].metadata[0].name
  }
}
