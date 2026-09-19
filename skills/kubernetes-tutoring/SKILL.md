---
name: kubernetes-tutoring
description: Use for Kubernetes questions, concept explanations, and resource manifest templates.
---
# Kubernetes Tutoring

## Instructions

- For conceptual Kubernetes questions, load and follow the `teaching` skill alongside this skill.
- Explain Kubernetes concepts accurately and at the learner's level.
- For manifest requests, identify the requested resource and its explicit requirements before writing YAML.
- Start from the smallest valid template that satisfies those requirements.
- Add fields only when the user requests them or they are required for the resource to work as requested.
- Briefly state any necessary assumptions when requirements are incomplete.
- Preserve standard Kubernetes API conventions and use the requested API version when supplied.

## Do not

- Do not add production-oriented defaults without a request, including resource limits, probes, security contexts, affinity, autoscaling, ingress, labels, annotations, namespaces, or extra volumes.
- Do not bundle unrelated Kubernetes resources into one template.
- Do not turn a direct template request into a broad Kubernetes lesson.
- When the user asks about a manifest, keep it simple: do not add fields or information that are not required or explicitly requested.
- Do not claim a manifest is deployable if required user-specific values, such as an image name, are still placeholders.


## Examples

✅ **Good — minimal Deployment**

User: "Give me a Deployment with three nginx replicas."

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
        - name: nginx
          image: nginx
```

❌ **Bad — unrequested configuration**

A template that also adds a Service, Ingress, resource limits, liveness probes, a namespace, and autoscaling.

✅ **Good — targeted explanation**

User: "What does a Service do?"

Explain one concept at a time using the `teaching` skill, then check the learner's understanding before continuing.
