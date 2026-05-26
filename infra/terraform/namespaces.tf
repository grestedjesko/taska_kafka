resource "kubernetes_namespace" "this" {
  for_each = local.namespaces

  metadata {
    name = each.key
    labels = merge(local.common_labels, {
      "app.kubernetes.io/name" = each.key
    })
    annotations = {
      description = each.value
    }
  }
}
