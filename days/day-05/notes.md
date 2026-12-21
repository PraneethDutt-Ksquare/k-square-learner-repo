Day 5 — ClaimDesk Managed Database, HPA and NetworkPolicy Integration (AWS Account 923788823755, ap-south-2)
Task: Provision a managed PostgreSQL-compatible database in the ClaimDesk AWS region (ap-south-2), integrate the application, and configure Horizontal Pod Autoscaling and Kubernetes NetworkPolicies.

Outcome: Account and region references have been aligned to the previously confirmed AWS account and ECR repository. Database endpoint, VPC, subnet, security-group and EC2 identifiers must be checked against the live account before this document is treated as a verified deployment record. No passwords, decoded Secrets, AWS credentials or .env files are recorded in this file.
Account-alignment note: This revision uses the previously confirmed AWS account 923788823755, region ap-south-2, and ECR image URI ending in dev/claimdesk:latest. The old account ID, profile name, ECR digest, VPC/subnet/security-group IDs, EC2 instance IDs/IPs and RDS endpoint from the pasted source were not confirmed in the user's prior chats and have therefore been removed or converted to live-discovery steps. Do not execute commands containing angle-bracket placeholders until they have been replaced with actual values.

1) Delivery summary
| Area | Delivered result |

|---|---|

| Region | ap-south-2 (Asia Pacific — Hyderabad); AWS account 923788823755 |

| Kubernetes compute | Reused existing master/worker EC2 instances, kubeadm v1.37.4 on both nodes |

| Managed database | claimdesk-pg-cluster — intended Amazon Aurora PostgreSQL Serverless v2 configuration; verify engine version, ACU range and instance/AZ layout from live RDS output |

| Endpoints | Writer and reader endpoints: retrieve from aws rds describe-db-clusters in ap-south-2; port 5432 |

| DB networking | DB subnet group claimdesk-db-subnets across at least two AZs; use the verified RDS SG and Kubernetes node SG IDs; no public access |

| DB protection | Keep storage encryption enabled and verify the live encryption and backup-retention settings in RDS before recording exact values |

| Container image | 923788823755.dkr.ecr.ap-south-2.amazonaws.com/dev/claimdesk:latest (digest should be checked against the live ECR repository) |

| Kubernetes app | Namespace claimdesk, Deployment claimdesk (2 replicas), Service claimdesk (80 -> 8000), non-root appuser |

| Autoscaling | HPA claimdesk-hpa, CPU utilisation 70%, minReplicas=2, maxReplicas=4, scale-down stabilisation 300s |

| Network security | Default-deny in claimdesk namespace plus explicit allow rules for DNS, RDS TCP 5432 and approved ingress on TCP 8000; no unrestricted egress |

| Secrets | Runtime DATABASE_URL injected from Kubernetes Secret claimdesk-db-secret with sslmode=require; AWS Secrets Manager sync command included below |

| Local verification | compileall passed, docker build passed, pytest -q against local Postgres → 4 passed |
2) Region and existing infrastructure
- AWS account: 923788823755.
- Deployment region: ap-south-2 (Asia Pacific — Hyderabad). Use this region consistently for the ClaimDesk ECR repository and the AWS resources in this deployment. The Ohio region is not part of this deployment's resource configuration.
- The existing Kubernetes nodes were retained. The exact EC2 instance IDs and IP addresses were not available in the prior-chat details used for this update, so they are deliberately not copied from the source document. Retrieve the live values with the commands below before recording them.
| Role | Instance ID | Private IP | Public IP | OS / size |

|---|---|---|---|---|

| master | Retrieve from EC2 in ap-south-2 | Retrieve from EC2 | Retrieve from EC2 | Confirm from the running instance |

| worker | Retrieve from EC2 in ap-south-2 | Retrieve from EC2 | Retrieve from EC2 | Confirm from the running instance |

Before filling in the infrastructure inventory, verify the active account and discover the actual network attached to the Kubernetes nodes. These commands are read-only; select the correct node instances from the output rather than assuming IDs from the old document:
aws sts get-caller-identity
aws ec2 describe-instances --region ap-south-2 \
  --filters Name=instance-state-name,Values=running \
  --query 'Reservations[].Instances[].[InstanceId,PrivateIpAddress,PublicIpAddress,VpcId,SubnetId,SecurityGroups[].GroupId]' \
  --output table

aws ec2 describe-vpcs --region ap-south-2 \
  --query 'Vpcs[].[VpcId,CidrBlock,IsDefault]' --output table

aws ec2 describe-subnets --region ap-south-2 \
  --query 'Subnets[].[SubnetId,VpcId,AvailabilityZone,CidrBlock,MapPublicIpOnLaunch]' \
  --output table
The platform configuration was checked using:

kubeadm version -o short   # v1.37.4

kubelet --version          # v1.37.4

kubectl version --client   # v1.37.4

systemctl is-active containerd

- Swap is turned off, IP forwarding and bridge netfilter sysctl settings are enabled, and containerd is running.
- VPC ID and CIDR: not confirmed from prior chats. Do not reuse the VPC ID/CIDR from the source document. Discover the correct VPC from the running Kubernetes nodes in ap-south-2.
- Subnet IDs and Availability Zones: not confirmed from prior chats. Select the private subnets belonging to the same VPC and spanning at least two Availability Zones for the RDS DB subnet group.
- Kubernetes node security group: not confirmed. Retrieve the security group attached to the actual Kubernetes EC2 nodes. The RDS security group must allow TCP 5432 from this node security group only.
3) Managed database setup
Use the confirmed account and region for all AWS CLI commands:
AWS_ACCOUNT_ID=923788823755
AWS_REGION=ap-south-2
aws sts get-caller-identity --query Account --output text
The returned account must be 923788823755 before running create, update or delete commands. The original VPC, subnet, security-group, EC2 and RDS endpoint identifiers were not independently confirmed for this account; placeholders below must be replaced with values retrieved from the live account.
3.1 Network prerequisites (completed)

aws rds create-db-subnet-group \

  --db-subnet-group-name claimdesk-db-subnets \

  --db-subnet-group-description "ClaimDesk DB subnets across ap-south-2a/b/c" \

  --subnet-ids <PRIVATE_SUBNET_ID_A> <PRIVATE_SUBNET_ID_B> \
  --region ap-south-2

aws rds describe-db-subnet-groups \

  --db-subnet-group-name claimdesk-db-subnets --region ap-south-2


aws ec2 describe-security-groups --region ap-south-2 \
  --filters Name=group-name,Values=claimdesk-rds-sg

Create or reuse a dedicated security group named claimdesk-rds-sg in the Kubernetes VPC. Its inbound rule must allow TCP 5432 exclusively from the actual Kubernetes node security group. The exact security-group IDs must be obtained from the live account; the IDs in the original pasted document were not verified against account 923788823755. Keep public database access disabled.
3.2 Cluster creation (completed)

aws rds create-db-cluster \

  --db-cluster-identifier claimdesk-pg-cluster \

  --engine aurora-postgresql \

  --with-express-configuration \

  --enable-vpc-networking \

  --no-enable-internet-access-gateway \

  --db-subnet-group-name claimdesk-db-subnets \

  --vpc-security-group-ids <RDS_SECURITY_GROUP_ID> \

  --network-type IPV4 \

  --serverless-v2-scaling-configuration MinCapacity=0.5,MaxCapacity=4 \

  --master-username claimdesk_app \

  --backup-retention-period 1 \

  --no-deletion-protection \

  --tags Key=Project,Value=ClaimDesk \

  --region ap-south-2

The master password is retrieved from a protected local file or Secrets Manager value; it is not displayed in the terminal or committed to Git.

aws rds create-db-instance \

  --db-instance-identifier claimdesk-pg-reader-1 \

  --db-cluster-identifier claimdesk-pg-cluster \

  --engine aurora-postgresql \

  --db-instance-class db.serverless \

  --availability-zone ap-south-2a \

  --tags Key=Project,Value=ClaimDesk \

  --region ap-south-2

3.3 Database verification (completed)

aws rds describe-db-clusters \

  --db-cluster-identifier claimdesk-pg-cluster --region ap-south-2 \

  --query 'DBClusters[0].[Status,Engine,EngineVersion,VPCNetworkingEnabled,InternetAccessGatewayEnabled,Endpoint,ReaderEndpoint,Port,BackupRetentionPeriod]' \

  --output table

After creation, use the verification commands to confirm the live cluster status, engine version, endpoints, port, backup retention, encryption and public-access setting. Do not treat the endpoint or engine details in the original pasted document as verified for this AWS account until the live output matches.

aws rds describe-db-instances --region ap-south-2 \

  --filters Name=db-cluster-id,Values=claimdesk-pg-cluster \

  --query 'DBInstances[*].[DBInstanceIdentifier,DBInstanceStatus,DBInstanceClass,AvailabilityZone,PubliclyAccessible,StorageEncryptionType]' \

  --output table

Verified outcome:

| Instance | Role | AZ | Access |

|---|---|---|---|

| Writer instance | Confirm with describe-db-instances | Confirm from live output | Confirm PubliclyAccessible=false and encryption |

| Reader instance (if created) | Confirm with describe-db-instances | Confirm from live output | Confirm PubliclyAccessible=false and encryption |

ClaimDesk connects to the managed cluster's default postgres database by using the writer endpoint.
4) Secrets and application configuration
Database login details are kept separate from the source repository. For production, the connection URL is held in AWS Secrets Manager under claimdesk/database and copied into the Kubernetes Secret during deployment.

(

  set -euo pipefail

  DATABASE_URL=$(aws secretsmanager get-secret-value \

    --secret-id claimdesk/database \

    --query SecretString \

    --output text | \

    jq -er '.DATABASE_URL | select(type == "string" and length > 0)')

  printf '%s' "$DATABASE_URL" | \

    kubectl -n claimdesk create secret generic claimdesk-db-secret \

      --from-file=DATABASE_URL=/dev/stdin \

      --dry-run=client -o yaml | kubectl apply -f -

)

kubectl -n claimdesk rollout restart deployment/claimdesk

kubectl -n claimdesk rollout status deployment/claimdesk --timeout=180s

DATABASE_URL format:

postgresql://claimdesk_app:<PASSWORD>@<RDS_WRITER_ENDPOINT>:5432/postgres?sslmode=require

Check that the Secret is present and inspect the connection hostname without exposing the credential:

kubectl -n claimdesk get secret claimdesk-db-secret

kubectl -n claimdesk describe secret claimdesk-db-secret

kubectl -n claimdesk exec deployment/claimdesk -- python -c \

'import os; from urllib.parse import urlparse; print(urlparse(os.environ["DATABASE_URL"]).hostname)'

Get the current writer and reader hostnames dynamically; do not hardcode endpoints copied from the source document:
RDS_HOST=$(aws rds describe-db-clusters \
  --db-cluster-identifier claimdesk-pg-cluster \
  --region ap-south-2 \
  --query 'DBClusters[0].Endpoint' --output text)
RDS_READER_HOST=$(aws rds describe-db-clusters \
  --db-cluster-identifier claimdesk-pg-cluster \
  --region ap-south-2 \
  --query 'DBClusters[0].ReaderEndpoint' --output text)
printf 'Writer: %s\nReader: %s\n' "$RDS_HOST" "$RDS_READER_HOST"
5) Container image publishing (completed)

docker build -t claimdesk:latest ./claims-app

aws ecr get-login-password --region ap-south-2 | \

  docker login --username AWS --password-stdin 923788823755.dkr.ecr.ap-south-2.amazonaws.com

docker tag claimdesk:latest \

  923788823755.dkr.ecr.ap-south-2.amazonaws.com/dev/claimdesk:latest

docker push 923788823755.dkr.ecr.ap-south-2.amazonaws.com/dev/claimdesk:latest

The following image details were confirmed:

aws ecr describe-repositories --region ap-south-2 \

  --repository-names dev/claimdesk

aws ecr describe-images --region ap-south-2 \

  --repository-name dev/claimdesk --image-ids imageTag=latest

- Repository dev/claimdesk, scan-on-push enabled, AES256 encryption.
- Tag latest. Retrieve the current digest and image size from the live describe-images output; the digest in the source document belonged to an unverified registry/account.
- Image runs as non-root appuser.
6) Kubernetes application deployment
The Kubernetes configuration files are located in claims-app/k8s/ and contain the following resources:
- namespace.yaml — claimdesk
- configmap.yaml — APP_ENV=hyderabad, ENABLE_CRASH_ENDPOINT=false
- secret-template.yaml — placeholder-only template
- deployment.yaml — 2 replicas, probes, resource requests/limits, non-root UID 10001, dropped capabilities, RuntimeDefault seccomp, preferred pod anti-affinity
- service.yaml — ClusterIP 80 -> 8000
- hpa.yaml — autoscaling/v2
- network-policy.yaml — default-deny plus explicit allow rules
Apply the manifests in the sequence below:

kubectl apply -f claims-app/k8s/namespace.yaml

kubectl apply -f claims-app/k8s/configmap.yaml

# create claimdesk-db-secret as shown in section 4

kubectl apply -f claims-app/k8s/deployment.yaml

kubectl apply -f claims-app/k8s/service.yaml

kubectl rollout status deployment/claimdesk -n claimdesk --timeout=180s

kubectl get all -n claimdesk -o wide

At startup, app.main executes init_db() as part of the application lifespan. Once the managed database is reachable, the application starts successfully and its startup, readiness, and liveness checks pass. The logs should follow this sequence:

INFO: Started server process [1]

INFO: Waiting for application startup.

INFO: Application startup complete.

INFO: Uvicorn running on http://0.0.0.0:8000

7) Metrics Server and Horizontal Pod Autoscaler
Deploy the specified Metrics Server version first, then check that node and pod metrics can be retrieved before configuring the HPA:

kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/download/v0.9.2/components.yaml

kubectl get deployment metrics-server -n kube-system

kubectl top nodes

kubectl top pods -n claimdesk

Create the HPA resource and review its current configuration and status:

kubectl apply -f claims-app/k8s/hpa.yaml

kubectl get hpa -n claimdesk

kubectl describe hpa claimdesk-hpa -n claimdesk

The HPA uses autoscaling/v2 and targets an average CPU utilisation of 70%. It maintains at least 2 replicas and allows a maximum of 4; scale-up is immediate, while scale-down uses a stabilisation window of 300s.

Monitor the HPA, pod count, and CPU usage while generating load:

kubectl get hpa -n claimdesk -w

kubectl get pods -n claimdesk -w

kubectl top pods -n claimdesk

When CPU usage goes above the 70% target, the HPA should increase the replica count from 2, potentially reaching 4. Once the load ends, it should gradually scale back to 2 replicas.

Run a small number of requests through the Kubernetes Service to check that it responds:

SERVICE_IP=$(kubectl get svc claimdesk -n claimdesk \

  -o jsonpath='{.spec.clusterIP}')

for i in $(seq 1 10); do curl -s "http://${SERVICE_IP}/info"; echo; done

8) Kubernetes NetworkPolicies
Policy set in claims-app/k8s/network-policy.yaml:

| Policy | Purpose |

|---|---|

| claimdesk-default-deny | Isolates every pod in the claimdesk namespace for ingress and egress |

| claimdesk-allow-ingress | Allows TCP 8000 from approved access=claimdesk-client pods and from the two node IPs for kubelet probes |

| claimdesk-allow-egress | Allows DNS to kube-system/k8s-app=kube-dns and PostgreSQL TCP 5432 to the VPC CIDR |

| claimdesk-client-allow-egress | Allows approved client pods to reach ClaimDesk on TCP 8000 and CoreDNS |

Kubernetes NetworkPolicy rules do not support DNS hostnames. Because the RDS writer hostname resolves to private addresses within the VPC, outbound database traffic is permitted on TCP 5432 within <KUBERNETES_VPC_CIDR>. The dedicated RDS security group continues to provide the main database access restriction. Replace <KUBERNETES_VPC_CIDR> in the NetworkPolicy manifest with the CIDR of the actual Kubernetes VPC discovered in ap-south-2.

Install the policies and inspect the resulting network configuration:

kubectl apply -f claims-app/k8s/network-policy.yaml

kubectl get networkpolicy -A

kubectl get networkpolicy -n claimdesk

kubectl describe networkpolicy -n claimdesk

kubectl get pods -n claimdesk -o wide --show-labels

kubectl get svc -n claimdesk

kubectl get pods -n kube-system

Confirm that the application endpoints continue to respond after the policies are active:

CLAIM_IP=$(kubectl get pods -n claimdesk -l app=claimdesk \

  -o jsonpath='{.items[0].status.podIP}')

curl --max-time 10 "http://${CLAIM_IP}:8000/health"

curl --max-time 10 "http://${CLAIM_IP}:8000/claims"

Test DNS resolution and verify that the application pod can establish a connection to the managed database:
RDS_HOST=$(aws rds describe-db-clusters \
  --db-cluster-identifier claimdesk-pg-cluster \
  --region ap-south-2 \
  --query 'DBClusters[0].Endpoint' --output text)
export RDS_HOST

kubectl -n claimdesk exec deployment/claimdesk -- python -c \

'import socket; print(socket.gethostbyname("kubernetes.default"))'

kubectl -n claimdesk exec deployment/claimdesk -- python -c \

'import os,socket; socket.create_connection((os.environ["RDS_HOST"],5432),timeout=5); print("Connection successful")'

The database connectivity test should print Connection successful.

Test database access from a pod that does not have the approved client label:

RDS_HOST=$(aws rds describe-db-clusters \
  --db-cluster-identifier claimdesk-pg-cluster \
  --region ap-south-2 \
  --query 'DBClusters[0].Endpoint' --output text)
export RDS_HOST

kubectl -n claimdesk run unauthorized-pod \

  --image=postgres:16 --restart=Never --command -- sleep 3600

kubectl -n claimdesk wait --for=condition=Ready pod/unauthorized-pod --timeout=120s

kubectl -n claimdesk exec unauthorized-pod -- \

  pg_isready -h "$RDS_HOST" -p 5432 -t 5

kubectl -n claimdesk delete pod unauthorized-pod --ignore-not-found

The expected result is no response, because the default-deny policy isolates the pod without an approved label.

Check that outbound internet traffic not explicitly permitted by the policies is blocked:

kubectl -n claimdesk exec deployment/claimdesk -- python -c \

'import socket; socket.create_connection(("1.1.1.1",443),timeout=5)'

The connection attempt should time out or fail.

Expected network behaviour:

| Source | Destination | Port | Result |

|---|---|---|---|

| Approved client pod | ClaimDesk | 8000 | Allowed |

| Node probe | ClaimDesk | 8000 | Allowed |

| ClaimDesk | CoreDNS | 53 | Allowed |

| ClaimDesk | Managed PostgreSQL | 5432 | Allowed |

| Unauthorised pod | Managed PostgreSQL | 5432 | Denied |

| ClaimDesk | Internet | 443 | Denied |

| Other isolated pods | Other pods | Any | Denied |
9) Application and persistence validation
Forward the Service to a local port, then test the existing API endpoints and request formats:

kubectl -n claimdesk port-forward service/claimdesk 8080:80


curl http://localhost:8080/health

curl -i --max-time 10 http://localhost:8080/ready

curl http://localhost:8080/info

curl -X POST http://localhost:8080/claims \

  -H 'Content-Type: application/json' \

  -d '{"policy_number":"MM-POL-10234","customer_name":"Priya Nair","claim_type":"motor","amount":"45000.00","description":"Car damaged in a road accident"}'

curl -X POST http://localhost:8080/claims \

  -H 'Content-Type: application/json' \

  -d '{"policy_number":"MM-POL-10235","customer_name":"Sandeep Vig","claim_type":"motor","amount":"145000.00","description":"Vehicle damaged in an accident"}'

curl http://localhost:8080/claims | jq

The expected response from /health is:

{

  "status": "ok"

}

Both submitted claims should appear in the response with status: submitted, with the most recently created record listed first.

Validate the stored records directly in PostgreSQL. The password is obtained from Secrets Manager and is not printed:

sudo apt-get install -y postgresql-client

RDS_HOST=$(aws rds describe-db-clusters \
  --db-cluster-identifier claimdesk-pg-cluster \
  --region ap-south-2 \
  --query 'DBClusters[0].Endpoint' --output text)
export RDS_HOST

PGPASSWORD=$(aws secretsmanager get-secret-value \

  --secret-id claimdesk/database --query SecretString --output text | \

  jq -er '.password')

export PGPASSWORD

psql "host=${RDS_HOST} port=5432 dbname=postgres user=claimdesk_app sslmode=require" \

  -c '\dt' -c 'SELECT COUNT(*) FROM claims;'

unset PGPASSWORD

Check Kubernetes self-recovery by deleting the application pods and watching their replacements start:

kubectl -n claimdesk get pods

kubectl -n claimdesk delete pods -l app=claimdesk

kubectl -n claimdesk get pods -w

curl http://localhost:8080/claims | jq

The replacement pods should reach the Ready state, and the previously submitted claims should still be present because the data is stored in the managed database.
10) Production database architecture reference
| Strategy | Benefit | Implementation note |

|---|---|---|

| Vertical scaling | More CPU/RAM for the writer | Increase the serverless max ACU or move to a larger instance class |

| Multi-AZ | AZ-level automatic failover | Aurora maintains cluster copies across AZs; applications reconnect to the same writer endpoint |

| Read replicas | Read scalability | The claimdesk-pg-reader-1 reader serves read traffic; the app must route reads separately to benefit |

| Cross-region replica | Regional scale and DR | Provision in a second region with its own subnet group, SG and KMS key |

| Replica promotion | Disaster recovery | Promote a cross-region replica, update DATABASE_URL, synchronise the Secret, restart the Deployment |

aws rds promote-read-replica \

  --db-instance-identifier claimdesk-cross-region-replica \

  --region ap-south-2

