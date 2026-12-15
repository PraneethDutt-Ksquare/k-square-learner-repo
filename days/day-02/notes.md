# Day 2 – Kubernetes Deployment and Management on AWS EKS

## 1. Objective

The objective of Day 2 was to deploy the ClaimDesk application on Kubernetes, understand how Kubernetes manages containerized applications, configure networking and environment variables, and validate important Kubernetes capabilities such as replica management, service discovery, self-healing, and persistent storage behavior.

The original deployment workflow used Google Cloud Platform (GKE). For this implementation, I adapted the deployment to **Amazon Web Services (AWS)** using:

- Amazon EKS – Managed Kubernetes control plane.
- Amazon ECR – Container image registry.
- Amazon EC2 – Worker nodes.
- Kubernetes Deployments – Application and database workload management.
- Kubernetes Services – Internal networking and service discovery.
- ConfigMaps and Secrets – Application configuration and sensitive environment variables.

## 2. Deployment Architecture

The following architecture was implemented:

                 Amazon ECR
                     |
                     v
                Amazon EKS
                     |
               Deployment
                     |
              +------+------+
              |             |
          ClaimDesk Pod  ClaimDesk Pod
              |             |
              +------+------+
                     |
               PostgreSQL
                  Service
                     |
                     v
               PostgreSQL Pod

       ClaimDesk Service exposes the
       application to internal clients.

**Infrastructure configuration:**

| Component | Configuration |
|---|---|
| Cloud provider | AWS |
| AWS region | ap-south-2 |
| EKS cluster | vilas-cluster |
| Node group | vilas-nodegroup |
| Worker nodes | 3 EC2 instances |
| Container registry | Amazon ECR |
| ECR repository | dev/claimdesk |
| Application image | dev/claimdesk:latest |
| Application replicas | 2 |
| Application container port | 8000 |
| Kubernetes Service port | 80 |
| PostgreSQL port | 5432 |

## 3. Container Image and Amazon ECR

The optimized ClaimDesk Docker image created during Day 1 was used for the Kubernetes deployment.

Instead of pulling the image from Docker Hub, I adapted the deployment to use Amazon Elastic Container Registry (ECR).

**ECR image URI:**

```text
923788823755.dkr.ecr.ap-south-2.amazonaws.com/dev/claimdesk:latest
```

The image was available in the ECR repository and its digest matched the previously published Day 1 image:

```text
sha256:08d1ae958c6ff8acb35789d5d46e097becf4408645913137d467ccc81da856c2
```

This ensured that the Kubernetes deployment used the optimized application image rather than rebuilding the application inside the cluster.

**Important distinction:**

- Docker is responsible for building and packaging the application into an image.
- ECR stores and distributes the image.
- Kubernetes uses the image to create and manage running containers.

## 4. Understanding the EKS Cluster

I inspected the EKS cluster and its managed node group using AWS CLI.

```bash
aws eks describe-nodegroup \
  --cluster-name vilas-cluster \
  --nodegroup-name vilas-nodegroup \
  --region ap-south-2
```

The node group was in the `ACTIVE` state.

The cluster initially contained three worker nodes. Each node had a limited pod capacity, which became important during the deployment of the application and PostgreSQL.

I also inspected the Kubernetes resources:

```bash
kubectl get nodes
kubectl get pods -A
kubectl get deployments -A
kubectl get services -A
```

These commands helped me understand the relationship between the Kubernetes control plane, worker nodes, pods, deployments, and services.

## 5. Kubernetes Deployment Configuration

A Kubernetes Deployment was used to manage the ClaimDesk application.

The Deployment configuration defined:

- The desired number of application replicas.
- Pod labels and selectors.
- The container image.
- Container ports.
- Environment variables sourced from ConfigMaps and Secrets.

The application was configured with **two replicas** to provide basic redundancy.

### Deployment manifest

File: `claims-app/k8s/app.yaml`

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: claimdesk
spec:
  replicas: 2
  selector:
    matchLabels:
      app: claimdesk
  template:
    metadata:
      labels:
        app: claimdesk
    spec:
      containers:
        - name: claimdesk
          image: 923788823755.dkr.ecr.ap-south-2.amazonaws.com/dev/claimdesk:latest
          ports:
            - containerPort: 8000
          env:
            - name: APP_ENV
              valueFrom:
                configMapKeyRef:
                  name: claimdesk-config
                  key: APP_ENV
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: claimdesk-secret
                  key: DATABASE_URL
            - name: ENABLE_CRASH_ENDPOINT
              value: "true"
---
apiVersion: v1
kind: Service
metadata:
  name: claimdesk
spec:
  selector:
    app: claimdesk
  ports:
    - port: 80
      targetPort: 8000
  type: ClusterIP
```

### Understanding the configuration

**Deployment:**

The Deployment maintains the desired state of the application. Setting `replicas: 2` instructs Kubernetes to maintain two ClaimDesk pods.

**Labels and selectors:**

The label `app: claimdesk` identifies application pods. The Deployment selector uses this label to identify the pods it manages, while the Service uses it to route network traffic to the correct pods.

**Container image:**

The image points to the ClaimDesk repository hosted in Amazon ECR.

**Container port:**

The application listens on port 8000 inside each container.

## 6. ConfigMaps and Secrets

Application configuration was separated from the application image using Kubernetes ConfigMaps and Secrets.

### ConfigMap

The ConfigMap provides non-sensitive configuration values.

For example:

- `APP_ENV` – Application environment.

The Deployment retrieves this value using `configMapKeyRef`.

### Secret

The Kubernetes Secret provides sensitive configuration values.

For example:

- `DATABASE_URL` – PostgreSQL connection string.

The Deployment retrieves this value using `secretKeyRef`.

This approach avoids hardcoding database credentials directly into the Deployment manifest or Docker image.

**Security consideration:**

The local Kubernetes configuration file containing credentials (`claims-app/k8s/config.yaml`) is intentionally excluded from the GitHub submission. Sensitive credentials should not be committed to a public or shared repository.

Kubernetes Secrets are not automatically encrypted merely because they are represented as Secret resources. Production deployments should also use appropriate encryption at rest, access controls, and secret-management practices.

## 7. Kubernetes Services and Networking

Kubernetes Services provide stable network endpoints for workloads whose underlying pod IP addresses can change.

Two services were used:

| Service | Type | Port | Purpose |
|---|---|---|---|
| claimdesk | ClusterIP | 80 | Internal access to ClaimDesk |
| postgres | ClusterIP | 5432 | Internal database connectivity |

The ClaimDesk Service forwards incoming traffic on port 80 to port 8000 on the application pods.

The PostgreSQL Service exposes port 5432 to workloads inside the cluster.

### Service discovery

Instead of connecting directly to a PostgreSQL pod IP address, the application can use the Kubernetes service name `postgres` to communicate with the database.

This is possible because Kubernetes provides internal DNS-based service discovery.

### Inspecting services and endpoints

```bash
kubectl get services
kubectl get endpoints
```

The ClaimDesk Service was assigned the ClusterIP:

```text
10.100.137.22
```

Its endpoints included both application pods:

```text
192.168.22.89:8000
192.168.30.126:8000
```

The PostgreSQL Service was assigned:

```text
10.100.29.233:5432
```

This confirmed that the services were selecting the intended pods and exposing their network endpoints.

## 8. Deployment and Verification

The Kubernetes manifests were applied using:

```bash
kubectl apply -f k8s/config.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/app.yaml
```

The deployment was verified using:

```bash
kubectl get deployments
kubectl get pods
kubectl get services
```

The ClaimDesk Deployment successfully reached its desired state with two running application replicas.

I also used:

```bash
kubectl describe deployment claimdesk
kubectl describe pod <pod-name>
kubectl logs <pod-name>
```

These commands are useful for inspecting deployment conditions, container events, scheduling issues, and application logs.

## 9. Troubleshooting: Kubernetes Pod Capacity

One of the main issues encountered during deployment was a PostgreSQL pod remaining in the `Pending` state.

### Problem

The PostgreSQL pod could not be scheduled because all three worker nodes had reached their available pod capacity.

The Kubernetes scheduler reported:

```text
0/3 nodes are available: 3 Too many pods
```

### Investigation

I inspected the worker nodes and their running workloads.

```bash
kubectl get nodes
kubectl get pods -A
```

This showed that the cluster had limited pod capacity. Existing workloads, including the application infrastructure and system components, were consuming the available pod slots.

### Attempted scaling

I attempted to increase the node group's desired capacity:

```bash
aws eks update-nodegroup-config \
  --cluster-name vilas-cluster \
  --nodegroup-name vilas-nodegroup \
  --scaling-config minSize=3,maxSize=5,desiredSize=5 \
  --region ap-south-2
```

Although the EKS update was accepted, additional EC2 instances could not be launched.

The Auto Scaling activities reported:

```text
VcpuLimitExceeded
```

This indicated that the AWS account's On-Demand vCPU quota did not permit launching the additional instances.

**Important learning:**

Changing an EKS node group's desired capacity does not guarantee that additional worker nodes will launch. Actual capacity also depends on EC2 instance availability, account quotas, subnet capacity, and Auto Scaling constraints.

### Resolution

Rather than depending on additional EC2 instances, I optimized the existing cluster's pod usage.

I removed an unnecessary demonstration deployment:

```bash
kubectl delete deployment vilas-nginx -n vilas
```

I also temporarily scaled down the metrics-server deployment:

```bash
kubectl scale deployment metrics-server \
  -n kube-system --replicas=0
```

This freed pod capacity for the PostgreSQL workload.

After freeing the required capacity, PostgreSQL was successfully scheduled and reached the `Running` state.

This demonstrated the importance of understanding Kubernetes resource scheduling and the difference between node resources and pod-capacity limits.

## 10. Application Testing

After the application and database were running, I tested the application through Kubernetes port forwarding.

```bash
kubectl port-forward svc/claimdesk 8080:80
```

This forwarded local port 8080 to port 80 of the ClaimDesk Service.

The application could then be accessed locally:

```bash
curl http://localhost:8080/claims
```

Initially, the endpoint returned an empty list:

```json
[]
```

This confirmed that the API was reachable, although no claim records had been inserted yet.

### Seeding test data

I prepared a Python virtual environment and installed the required HTTP client dependency.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install httpx
```

I then executed the application's seed script:

```bash
python scripts/seed.py http://localhost:8080
```

The script successfully created four sample claims:

1. Priya Nair
2. Arjun Mehta
3. Fatima Shaikh
4. Rahul Verma

I verified the inserted records by calling:

```bash
curl http://localhost:8080/claims
```

The API returned the four seeded claim records successfully.

This validated the application deployment, Service routing, and database interaction.

## 11. Testing Kubernetes Self-Healing

One of the most important Kubernetes capabilities demonstrated was self-healing.

A Deployment continuously attempts to maintain the desired number of replicas.

### Test procedure

I manually deleted one of the running ClaimDesk pods:

```bash
kubectl delete pod claimdesk-7c97f48d45-htz6s
```

I then inspected the pods:

```bash
kubectl get pods
```

### Observation

The deleted pod was replaced by a new pod:

```text
claimdesk-7c97f48d45-64frm
```

The replacement pod successfully reached the `Running` state and became ready.

### Explanation

The Deployment's ReplicaSet continuously monitors the actual number of matching pods.

Since the desired replica count was two and one pod had been deleted, Kubernetes detected the difference and created a replacement.

This demonstrated that Kubernetes can automatically recover from individual pod failures without requiring manual recreation of the application.

**Key concept:** Kubernetes maintains the declared desired state rather than simply executing a one-time deployment command.

## 12. Testing PostgreSQL Storage Behavior

I also tested what happens to database data when a PostgreSQL pod is deleted.

The PostgreSQL configuration used an `emptyDir` volume.

An `emptyDir` volume provides temporary storage associated with a pod's lifecycle.

### Test procedure

I deleted the PostgreSQL pod:

```bash
kubectl delete pod -l app=postgres
```

Kubernetes recreated the PostgreSQL pod through its managing workload.

After the replacement pod started, I queried the ClaimDesk API again:

```bash
curl http://localhost:8080/claims
```

### Observation

The API returned:

```json
[]
```

The previously seeded claim records were no longer available.

### Explanation

The database was using `emptyDir` storage, which is temporary and tied to the lifetime of the pod.

When the original PostgreSQL pod was deleted, its associated `emptyDir` data was lost. The replacement pod started with a fresh database.

### Learning and production consideration

This experiment demonstrated why ephemeral storage is unsuitable for production databases.

For a production deployment, PostgreSQL should use persistent storage through Kubernetes PersistentVolumes and PersistentVolumeClaims, backed by an appropriate storage provider such as Amazon EBS.

A StatefulSet is also commonly used for stateful workloads because it provides stable pod identities and integrates with persistent storage.

Persistent storage should be combined with a backup and recovery strategy. A StatefulSet alone does not guarantee data durability.

## 13. Important Kubernetes Concepts Learned

| Concept | Understanding |
|---|---|
| Cluster | A collection of worker nodes managed by Kubernetes. |
| Node | A machine that runs Kubernetes workloads. |
| Pod | The smallest deployable Kubernetes unit, containing one or more containers. |
| Deployment | Manages application replicas and desired state. |
| ReplicaSet | Ensures the required number of matching pods exists. |
| Service | Provides a stable network endpoint for pods. |
| ClusterIP | Exposes a service internally within the cluster. |
| ConfigMap | Stores non-sensitive application configuration. |
| Secret | Stores sensitive configuration data. |
| Scheduler | Assigns pending pods to suitable worker nodes. |
| Self-healing | Kubernetes recreates workloads when managed pods fail or disappear. |
| emptyDir | Temporary storage that is removed when its pod is removed. |
| PersistentVolume | Represents storage provisioned for persistent workloads. |

## 14. Final Verification

The following checks were used during the deployment and testing process:

```bash
kubectl get nodes
kubectl get pods -A
kubectl get deployments
kubectl get services
kubectl get endpoints
kubectl describe deployment claimdesk
kubectl logs <pod-name>
```

The following outcomes were verified:

- The EKS cluster was accessible through `kubectl`.
- The ClaimDesk image was available in Amazon ECR.
- The ClaimDesk Deployment successfully ran two application replicas.
- PostgreSQL was successfully scheduled after resolving the pod-capacity issue.
- Kubernetes Services exposed the application and database internally.
- ClaimDesk's `/claims` endpoint was reachable through port forwarding.
- Four sample claims were inserted and retrieved successfully.
- Deleting an application pod triggered automatic replacement.
- Deleting the PostgreSQL pod demonstrated the data-loss behavior of `emptyDir` storage.

## 15. Challenges and Key Takeaways

### Challenge 1: Adapting GKE instructions to EKS

The original workflow used Google Cloud services. I adapted it to AWS by using EKS for Kubernetes, ECR for image storage, and EC2 worker nodes.

This helped me understand that Kubernetes concepts are largely cloud-independent, while infrastructure provisioning, image registries, authentication, and resource management differ between cloud providers.

### Challenge 2: Pod scheduling and EC2 quotas

The PostgreSQL pod initially remained pending because the worker nodes had reached their pod capacity.

Attempting to increase the node count also exposed an AWS vCPU quota limitation.

I resolved the immediate scheduling issue by removing unnecessary workloads and temporarily reducing the metrics-server replica count.

This helped me understand how Kubernetes scheduling constraints and cloud-provider quotas interact.

### Challenge 3: Understanding stateful workloads

Deleting the PostgreSQL pod caused the seeded records to disappear because the database used `emptyDir`.

This demonstrated the distinction between restarting a container and preserving application data.

For production environments, persistent storage, backups, and recovery mechanisms are essential.

### Overall learning

This exercise provided practical experience with deploying a multi-component application on AWS EKS, managing container images through ECR, configuring Kubernetes resources, troubleshooting pod scheduling, validating application networking, and testing Kubernetes self-healing.

More importantly, it demonstrated that successfully deploying an application is not just about creating pods. It also requires understanding scheduling constraints, networking, configuration management, storage lifecycle, application availability, and cloud infrastructure limitations.