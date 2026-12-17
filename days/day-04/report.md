Kubernetes Application Lifecycle Management --- ClaimDesk
Practical Assignment Report
Project: ClaimDesk Claims Management API
Container image repository: praneethdutt/claimdesk
Kubernetes platform: K3s on Ubuntu EC2
Database: PostgreSQL 16
Report purpose: Document implementation, commands, observed outputs,
verification, and the concepts demonstrated in Tasks 1--7.
1. Executive Summary
This assignment demonstrates the end-to-end lifecycle of a containerized
application deployed to Kubernetes. The ClaimDesk API was containerized,
versioned, published to Docker Hub, deployed with PostgreSQL, and
managed through rolling updates, rollbacks, scaling, and Pod
self-healing.

The work covered these outcomes:
- Built and published two application versions: v1 and v2.
- Modified the claims API so that v2 returns claim descriptions in
  lowercase without modifying the stored database values.
- Deployed v1 to Kubernetes with two application replicas.
- Configured PostgreSQL using a Kubernetes Deployment, Service,
  Secret, and PersistentVolumeClaim.
- Created and retrieved a claim through the deployed API.
- Performed a rolling update from v1 to v2 and verified the
  changed API response.
- Rolled back from v2 to v1 and verified the original response
  formatting.
- Scaled the application from 2 to 5 replicas and then down to 1.
- Scaled to 3 replicas, manually deleted a Pod, and observed
  Kubernetes create a replacement.
- Investigated the optional /admin/crash endpoint. The deployed
  application did not expose this route, so the optional
  container-crash demonstration was not performed.
Final observed state: ClaimDesk Deployment 3/3 ready, three
ClaimDesk Pods running, and PostgreSQL 1/1 running.
2. Environment and Architecture
2.1 Environment
  Component                           Configuration
  Application                         ClaimDesk API

  Container registry                  Docker Hub

  Image repository                    praneethdutt/claimdesk

  Application versions                v1, v2

  Cloud environment                   AWS EC2

  EC2 operating system                Ubuntu 24.04.5 LTS

  Kubernetes distribution             K3s

  Container runtime                   containerd

  Application port                    8000

  Kubernetes application Service      claimdesk, ClusterIP, port 80 →
target port 8000

  Database                            PostgreSQL 16 Alpine

  Database Service                    postgres, port 5432
Persistent storage                  2 GiB PVC using local-path
StorageClass
The Kubernetes commands in this report were run on the EC2 instance
using sudo kubectl, because the K3s kubeconfig required elevated
permissions.
2.2 High-level architecture
                         Docker Hub
                 praneethdutt/claimdesk
                       v1 / v2
                          |
                          v
                  Kubernetes / K3s
                          |
                 ClaimDesk Deployment
                    desired replicas
                          |
                     ReplicaSet
                          |
              +-----------+-----------+
              |           |           |
           Pod 1        Pod 2       Pod 3
              |           |           |
              +-----------+-----------+
                          |
                  claimdesk Service
                   ClusterIP :80
                          |
                    API :8000
                          |
                    PostgreSQL
                          |
                  postgres Service
                          |
                  PostgreSQL Pod
                          |
                  PersistentVolume
                       Claim
The number of ClaimDesk Pods changed during the assignment according to
the replica count configured on the Deployment. PostgreSQL ran
separately and stored application records on persistent storage.
3. Task 1 --- Build, Test, and Publish Application Image v1
Objective
Build the initial ClaimDesk container image, verify that the application
runs, and publish the image to Docker Hub so Kubernetes can pull it.
Implementation
The initial application image was built and tagged as:
praneethdutt/claimdesk:v1
The image was published to Docker Hub.
Important commands
docker build -t praneethdutt/claimdesk:v1 .
docker run -d --name claimdesk-test -p 8000:8000 praneethdutt/claimdesk:v1
docker ps
docker push praneethdutt/claimdesk:v1
The local test container was used to confirm that the application image
could be started before deploying it to Kubernetes.
Published image
- Repository: praneethdutt/claimdesk
- Tag: v1
- Published successfully to Docker Hub.
Result
Task 1 completed. The initial ClaimDesk application image was built,
tested, and published. The v1 tag was subsequently used by the
Kubernetes Deployment.
4. Task 2 --- Modify the API and Publish Application Image v2
Objective
Change the GET /claims endpoint so that claim descriptions are
returned in lowercase. Build and publish the modified application as
v2.
Code change
The response transformation was applied when returning records from the
database:
@app.get("/claims", response_model=list[Claim])
def list_claims(limit: int = 50):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM claims ORDER BY id DESC LIMIT %s",
            (limit,)
        ).fetchall()

    return [
        {**row, "description": (row["description"] or "").lower()}
        for row in rows
    ]
Explanation
- The endpoint retrieves claims from PostgreSQL.
- Each database row is converted into a response object.
- The description is converted to lowercase in the returned response.
- The transformation does not update the database record itself.
- This makes it possible to compare the behaviour of v1 and v2
  using the same stored claim.
Important commands
docker build -t praneethdutt/claimdesk:v2 .
docker run -d --name claimdesk-v2-test -p 8000:8000 praneethdutt/claimdesk:v2
docker push praneethdutt/claimdesk:v2
Published image
- Repository: praneethdutt/claimdesk
- Tag: v2
- Published successfully to Docker Hub.
Expected behaviour comparison
  Version   API response description
  v1        Rear bumper damage, parking lot
v2        rear bumper damage, parking lot
Result
Task 2 completed. The lowercase transformation was implemented in
the API response and the updated image was published as v2.
5. Task 3 --- Deploy v1 to Kubernetes with PostgreSQL, Secrets, Service, and Persistent Storage
Objective
Deploy the original ClaimDesk v1 application to Kubernetes with two
replicas. Configure PostgreSQL, application configuration, credentials,
networking, and persistent storage. Verify that a claim can be created
and retrieved.
5.1 Kubernetes configuration
The manifests were created in the EC2 directory:
/home/ubuntu/k8s
The directory contained:
config.yaml
app.yaml
postgres.yaml
5.2 ConfigMap
The ConfigMap stores non-sensitive application configuration.

Representative config.yaml:
apiVersion: v1
kind: ConfigMap
metadata:
  name: claimdesk-config
data:
  APP_ENV: "dev"
Apply it:
sudo kubectl apply -f config.yaml
Why ConfigMap? It separates ordinary configuration from the
container image and avoids hardcoding environment-specific settings into
application code.
5.3 Secret
A Kubernetes Secret named claimdesk-secret was created with these
keys:
- POSTGRES_PASSWORD
- DATABASE_URL
The database connection URL followed this structure:
postgresql://claims:<password>@postgres:5432/claims
The actual password is intentionally not included in this report.

The Secret was created/applied using a generated password and a database
URL constructed from that same password. The application Deployment
reads DATABASE_URL from the Secret, and PostgreSQL reads
POSTGRES_PASSWORD from it.

Why Secret? Database credentials are sensitive values and should not
be stored directly in a Deployment manifest or committed as plain text.
5.4 PostgreSQL and persistent storage
The PostgreSQL manifest created:
- A 2 GiB PersistentVolumeClaim named postgres-pvc.
- A PostgreSQL Deployment with one replica.
- A PostgreSQL Service named postgres.
- A volume mount at /var/lib/postgresql/data.
The PVC requested the local-path StorageClass and ReadWriteOnce
access mode.

Apply the PostgreSQL resources:
sudo kubectl apply -f postgres.yaml
Verify:
sudo kubectl get pods
sudo kubectl get svc
sudo kubectl get pvc
Observed PostgreSQL Pod:
postgres-569cb4c86f-ccww8   1/1   Running
The PostgreSQL Service exposed port 5432, and the application
connected to the database through the Kubernetes Service DNS name
postgres.

Why PVC? A PersistentVolumeClaim requests storage independently of
the PostgreSQL container lifecycle. If the PostgreSQL Pod is recreated
while the underlying storage remains available, the database can reuse
the same persistent volume.
5.5 ClaimDesk Deployment and Service
The application Deployment was configured with:
- Deployment name: claimdesk
- Desired replicas: 2
- Container name: claimdesk
- Image: praneethdutt/claimdesk:v1
- Container port: 8000
- APP_ENV sourced from the ConfigMap
- DATABASE_URL sourced from the Secret
- ENABLE_CRASH_ENDPOINT set to "true"
A ClusterIP Service named claimdesk exposed port 80 and forwarded
traffic to container port 8000.

Apply the resources:
sudo kubectl apply -f config.yaml
sudo kubectl apply -f postgres.yaml
sudo kubectl apply -f app.yaml
Verify:
sudo kubectl get deployments
sudo kubectl get pods
sudo kubectl get svc
The application Deployment reached 2/2 ready replicas, and the
PostgreSQL Pod reached 1/1 ready.
5.6 Access the application
Port-forward the Service from the EC2 host:
sudo kubectl port-forward svc/claimdesk 8000:80 --address 127.0.0.1
The port-forward command was kept running in one terminal. API requests
were made from another terminal on the EC2 instance.

Health check:
curl http://localhost:8000/health
Initial claims check:
curl http://localhost:8000/claims
The claims endpoint initially returned an empty list:
[]
This was expected because no claim had been inserted yet.
5.7 Create a claim
A test claim was submitted:
curl -X POST http://localhost:8000/claims \
  -H "Content-Type: application/json" \
  -d '{
    "policy_number": "MM-POL-10234",
    "customer_name": "Priya Nair",
    "claim_type": "motor",
    "amount": 45000,
    "description": "Rear bumper damage, parking lot"
  }'
The API returned the created record, including:
{
  "policy_number": "MM-POL-10234",
  "customer_name": "Priya Nair",
  "claim_type": "motor",
  "amount": "45000.00",
  "description": "Rear bumper damage, parking lot",
  "id": 1
}
The record was then retrieved using:
curl http://localhost:8000/claims
The GET /claims response included the same claim.
Result
Task 3 completed. ClaimDesk v1 was deployed with two replicas,
PostgreSQL was running with persistent storage, configuration and
credentials were supplied through ConfigMap and Secret, and a claim was
successfully created and retrieved through the Service.
6. Task 4 --- Rolling Update from v1 to v2
Objective
Update the running ClaimDesk Deployment from v1 to v2 without
manually deleting all application Pods. Monitor the rollout and verify
the new API behaviour while preserving the existing database record.
6.1 Capture the v1 baseline
Before the update, the API returned the original description:
{
  "description": "Rear bumper damage, parking lot"
}
The Deployment had two ready replicas.
6.2 Change the Deployment image
Run:
sudo kubectl set image deployment/claimdesk \
  claimdesk=praneethdutt/claimdesk:v2
Observed command response:
deployment.apps/claimdesk image updated
6.3 Monitor the rollout
sudo kubectl rollout status deployment/claimdesk
Observed response:
deployment "claimdesk" successfully rolled out
Pods were monitored using:
sudo kubectl get pods -w
The new ClaimDesk Pods became ready, and the old Pods were replaced as
part of the Deployment rollout.
6.4 Verify the Deployment image and replicas
sudo kubectl get pods
sudo kubectl get deployment claimdesk -o wide
Observed Deployment output:
NAME        READY   UP-TO-DATE   AVAILABLE   IMAGES
claimdesk   2/2     2            2           praneethdutt/claimdesk:v2
Both ClaimDesk Pods were 1/1 Running.
6.5 Verify the updated API behaviour
After ensuring port-forwarding was active, the following request was
made:
curl http://localhost:8000/claims
The existing claim was returned with the lowercase description:
{
  "description": "rear bumper damage, parking lot"
}
The claim remained present because the rolling update changed the
application image, not the PostgreSQL database.
Result
Task 4 completed. Kubernetes successfully rolled out v2, both
application replicas became ready, and the existing claim was returned
with lowercase description formatting.
7. Task 5 --- Roll Back from v2 to v1
Objective
Use Kubernetes Deployment revision history to roll back the application
from v2 to the previous version, v1. Verify that the original API
response formatting returns and that the existing database record
remains available.
7.1 Perform the rollback
sudo kubectl rollout undo deployment/claimdesk
This instructs Kubernetes to revert the Deployment to its previous
revision.
7.2 Monitor rollback completion
sudo kubectl rollout status deployment/claimdesk
The rollback completed successfully.
7.3 Verify Pods and image
sudo kubectl get pods
sudo kubectl get deployment claimdesk -o wide
The Deployment returned to:
praneethdutt/claimdesk:v1
The application had two ready replicas.
7.4 Verify the API response
curl http://localhost:8000/claims
The original description formatting returned:
{
  "description": "Rear bumper damage, parking lot"
}
The previously created claim was still present.
Explanation
A Deployment maintains revision history for changes to its Pod template,
such as container image updates. kubectl rollout undo uses this
history to restore a previous Deployment revision.

The rollback did not restore or overwrite the database. The database
continued running separately, so the claim persisted.
Result
Task 5 completed. The Deployment was rolled back from v2 to v1,
the original description formatting returned, and the existing claim
remained available.
8. Task 6 --- Horizontal Scaling from 2 to 5 and Then to 1
Objective
Demonstrate horizontal scaling by increasing the number of ClaimDesk
replicas and then reducing the replica count.
8.1 Scale from 2 to 5
sudo kubectl scale deployment/claimdesk --replicas=5
Monitor:
sudo kubectl rollout status deployment/claimdesk
Verify:
sudo kubectl get pods
sudo kubectl get deployment claimdesk
The Deployment reached five ready replicas:
NAME        READY   UP-TO-DATE   AVAILABLE
claimdesk   5/5     5            5
All five ClaimDesk Pods were expected to be 1/1 Running before
proceeding.
8.2 Scale from 5 to 1
sudo kubectl scale deployment/claimdesk --replicas=1
Monitor:
sudo kubectl rollout status deployment/claimdesk
Verify:
sudo kubectl get pods
sudo kubectl get deployment claimdesk
The Deployment reached one ready replica:
NAME        READY   UP-TO-DATE   AVAILABLE
claimdesk   1/1     1            1
PostgreSQL continued running as a separate Deployment and was not scaled
with ClaimDesk.
Explanation
Horizontal scaling changes the desired replica count in the Deployment's
specification. The ReplicaSet reconciles the actual number of Pods to
match that desired count.
- Scaling up causes Kubernetes to create additional Pods.
- Scaling down causes Kubernetes to terminate excess Pods.
- The Service continues providing a stable endpoint and distributes
  traffic among the available application Pods.
Result
Task 6 completed. The ClaimDesk Deployment was successfully scaled
from 2 to 5 replicas and then down to 1 replica.
9. Task 7 --- Pod Self-Healing and Optional Container Crash Test
Objective
Scale ClaimDesk to three replicas, delete one Pod manually, and observe
Kubernetes automatically create a replacement. Investigate the optional
/admin/crash endpoint to determine whether a container restart
demonstration is supported by the application.
9.1 Scale to three replicas
sudo kubectl scale deployment/claimdesk --replicas=3
Wait for the operation:
sudo kubectl rollout status deployment/claimdesk
Inspect Pods:
sudo kubectl get pods -o wide
Three ClaimDesk Pods were running.
9.2 Delete one ClaimDesk Pod
A ClaimDesk Pod name was selected from the kubectl get pods output and
deleted:
sudo kubectl delete pod <claimdesk-pod-name>
The Pod list was monitored:
sudo kubectl get pods -w
Kubernetes created a replacement Pod. The replacement had a different
Pod name, and the Deployment returned to three ready ClaimDesk replicas.
9.3 Final Pod and ReplicaSet verification
Commands:
sudo kubectl get deployment claimdesk
sudo kubectl get pods
sudo kubectl get rs
Final observed Deployment output:
NAME        READY   UP-TO-DATE   AVAILABLE   AGE
claimdesk   3/3     3            3           22m
Final observed Pod output:
NAME                         READY   STATUS    RESTARTS
claimdesk-847c96b64d-dbwqd   1/1     Running   0
claimdesk-847c96b64d-hp6nk   1/1     Running   0
claimdesk-847c96b64d-tkl7x   1/1     Running   0
postgres-569cb4c86f-ccww8    1/1     Running   0
Final observed ReplicaSet output:
NAME                   DESIRED   CURRENT   READY
claimdesk-688f79cdd9   0         0         0
claimdesk-7cbd6c49cc   0         0         0
claimdesk-847c96b64d   3         3         3
postgres-569cb4c86f    1         1         1
The old ClaimDesk ReplicaSets had zero desired/current replicas, while
the active ReplicaSet maintained three ready replicas.
9.4 Investigate the optional /admin/crash endpoint
The assignment also mentioned calling /admin/crash if the endpoint was
enabled.

The environment variable was checked:
sudo kubectl get deployment claimdesk -o yaml | grep -A2 ENABLE_CRASH_ENDPOINT
The Deployment contained:
- name: ENABLE_CRASH_ENDPOINT
  value: "true"
The API's OpenAPI paths were inspected:
curl -s http://localhost:8000/openapi.json | python3 -c '
import json,sys
d=json.load(sys.stdin)
print(json.dumps({k:v for k,v in d["paths"].items() if "crash" in k}, indent=2))
'
The result was:
{}
All registered paths were then listed:
curl -s http://localhost:8000/openapi.json | python3 -c '
import json,sys
d=json.load(sys.stdin)
print("\n".join(d["paths"].keys()))
'
Observed routes:
/health
/ready
/info
/claims
/claims/{claim_id}
There was no /admin/crash route in the deployed application. Although
the environment variable was set to "true", the application did not
register that endpoint.

Outcome: The optional crash endpoint test could not be performed
because the route was not implemented/exposed by the deployed
application. No unsupported crash request was made. The required Pod
deletion and automatic replacement demonstration was completed.
9.5 Container restart versus Pod replacement
These are two different Kubernetes behaviours:
  Container restart                   Pod replacement
  A container process exits or fails  A Pod is deleted or becomes
inside a Pod.                       unavailable.

  The kubelet restarts the container  The ReplicaSet creates a new Pod to
according to its restart policy.    restore the desired replica count.

  The Pod name and UID generally      The replacement has a new Pod name
remain the same.                    and UID.
The container restart count         The replacement Pod normally starts
increases.                          with a new restart count.
Why this distinction matters: Kubernetes manages both containers and
Pods, but a container restart does not necessarily mean that a new Pod
was created. A ReplicaSet is responsible for maintaining the desired
number of Pod replicas.
Result
Task 7 completed for the required Pod self-healing demonstration. A
manually deleted ClaimDesk Pod was automatically replaced, and the
Deployment returned to three ready replicas. The optional
container-crash test was unavailable because /admin/crash was not
registered by the application.
10. Final Verification and Overall Result
The final cluster state was checked using:
sudo kubectl get deployment claimdesk
sudo kubectl get pods
sudo kubectl get rs
Final observed state
  Resource                        Desired   Current/Ready Status
  ClaimDesk Deployment                  3         3 ready Running
Active ClaimDesk ReplicaSet           3         3 ready Running
PostgreSQL Deployment                 1         1 ready Running
PostgreSQL Pod                        1         1 ready Running
Assignment summary
  Task                    Description             Outcome
  1                       Build, test, and        Completed
publish v1              

  2                       Implement lowercase     Completed
descriptions and
publish v2              

  3                       Deploy v1 with          Completed
PostgreSQL, Secret,
ConfigMap, Service, and
PVC; create/retrieve
claim                   

  4                       Rolling update from v1  Completed
to v2 and verify
lowercase response      

  5                       Roll back from v2 to v1 Completed
and verify original
response                

  6                       Scale from 2 to 5 and   Completed
then to 1               

  7                       Scale to 3, delete a    Completed
Pod, and observe
automatic replacement   
Optional                Trigger /admin/crash  Not available: route
and observe container   absent from deployed
restart                 application
11. Key Kubernetes Commands Reference
  Purpose                             Command
  Apply a manifest                    sudo kubectl apply -f <file>.yaml

  List Pods                           sudo kubectl get pods

  List Deployments                    sudo kubectl get deployments

  List Services                       sudo kubectl get svc

  List PVCs                           sudo kubectl get pvc

  Describe a resource                 sudo kubectl describe <resource> <name>

  View Pod logs                       sudo kubectl logs <pod-name>

  Update Deployment image             sudo kubectl set image deployment/claimdesk claimdesk=praneethdutt/claimdesk:v2

  Monitor rollout                     sudo kubectl rollout status deployment/claimdesk

  View rollout history                sudo kubectl rollout history deployment/claimdesk

  Roll back Deployment                sudo kubectl rollout undo deployment/claimdesk

  Scale Deployment                    sudo kubectl scale deployment/claimdesk --replicas=<number>

  Delete a Pod                        sudo kubectl delete pod <pod-name>

  Watch Pods                          sudo kubectl get pods -w

  List ReplicaSets                    sudo kubectl get rs
Port-forward Service                sudo kubectl port-forward svc/claimdesk 8000:80 --address 127.0.0.1
12. Concepts Demonstrated and Lessons Learned
1. Containerization and image versioning: Application versions can
   be packaged into separate immutable image tags and published to a
   registry.
2. Declarative Kubernetes configuration: YAML manifests describe
   the desired state of Kubernetes resources.
3. Deployment and ReplicaSet relationship: A Deployment manages
   ReplicaSets, and ReplicaSets maintain the requested number of Pods.
4. Service discovery: The ClaimDesk application connected to
   PostgreSQL using the stable Kubernetes Service name postgres.
5. Configuration separation: ConfigMaps hold non-sensitive
   settings, while Secrets hold sensitive credentials.
6. Persistent storage: A PVC provides a storage request that is
   independent of the PostgreSQL Pod's lifecycle.
7. Rolling updates: Kubernetes can replace application Pods with a
   new image while maintaining the desired number of available
   replicas.
8. Rollback: Deployment revision history enables recovery to a
   previous application version.
9. Horizontal scaling: The desired number of application replicas
   can be increased or decreased using kubectl scale.
10. Self-healing: A ReplicaSet detects when a managed Pod is missing
    and creates a replacement.
11. Container restart versus Pod replacement: A container can
    restart within the same Pod, whereas deleting a Pod causes its
    controller to create a new Pod.
12. Verification matters: Commands such as kubectl get,
    kubectl rollout status, API requests, and OpenAPI inspection
    provide evidence that the intended state and application behaviour
    were achieved.
