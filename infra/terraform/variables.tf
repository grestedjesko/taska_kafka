variable "kubeconfig_path" {
  description = "Path to kubeconfig file"
  type        = string
  default     = "~/.kube/config"
}

variable "kubeconfig_context" {
  description = "Kubernetes context name (Minikube profile taska)"
  type        = string
  default     = "taska"
}

variable "environment" {
  description = "Environment label for resources"
  type        = string
  default     = "dev"
}

variable "postgres_password" {
  description = "Postgres password stored in platform secret"
  type        = string
  sensitive   = true
  default     = "postgres"
}

variable "redis_password" {
  description = "Redis password stored in platform secret"
  type        = string
  sensitive   = true
  default     = ""
}

variable "mongo_password" {
  description = "MongoDB root password stored in platform secret"
  type        = string
  sensitive   = true
  default     = "mongo"
}
