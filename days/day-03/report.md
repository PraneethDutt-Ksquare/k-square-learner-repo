# Day 3 Field Report: ClaimDesk's Server, Built from Code

**Prepared for:** Ramesh and the Meridian Mutual team

## 1. Summary for Ramesh

ClaimDesk's infrastructure can be rebuilt using Terraform, which means the team does not have to manually recreate the server and its supporting resources every time. I tested this by destroying the original infrastructure and rebuilding it using a fresh copy of the project configuration. The rebuild completed successfully in 1 minute and 27 seconds. The new server, security group and document storage bucket were created, and Terraform provided the new connection details. Access to the application depends on the security group rules, which control who can connect to the server. This demonstrates that the infrastructure is reproducible, although application data must be backed up separately because rebuilding the infrastructure does not automatically restore previous claim records.

## 2. What I did

### Job A: A home for claim documents

- **My "Plan: ..." line:**

  `Plan: 1 to add, 0 to change, 0 to destroy.`

  Terraform planned to create an S3 bucket for storing ClaimDesk documents.

- **Why it matters to Meridian:**

  Claim documents should not depend on the storage available on an individual application server. I used Amazon S3 to provide a separate location for these documents. By defining the bucket through Terraform, it becomes part of the infrastructure configuration and can be recreated consistently. This is important for Meridian because claim documents are business records that need reliable storage and should remain separate from the lifecycle of the application server.

### Job B: Somebody left the door open

- **What `terraform plan` showed me (one or two lines):**

  I introduced an inbound HTTP rule on port 80 that allowed traffic from `0.0.0.0/0`, meaning any public IPv4 address could attempt to connect. Terraform detected this security group change and showed:

  `Plan: 0 to add, 1 to change, 0 to destroy.`

  After correcting the rule and applying the change, I ran `terraform plan` again. It returned `No changes`, confirming that the infrastructure matched the configuration.

- **What I would ask before closing the door at a real client:**

  I would ask Meridian's team who needs access to ClaimDesk and from where. I would check whether the application is intended to be publicly accessible or restricted to employees using the company network or VPN. I would also confirm whether HTTP access is required or whether HTTPS should be used. Security rules should be based on actual business requirements rather than blocking traffic without understanding who depends on it.

### Job C: The handover test

- **How long the rebuild took:**

  The Terraform rebuild took **1 minute and 27 seconds** from the apply operation.

- **What came back, and what did not:**

  To test whether the infrastructure could be handed over and recreated independently, I destroyed the original Terraform infrastructure, cloned a fresh copy of the training repository into `~/handover`, copied the required `storage.tf` configuration, and ran Terraform initialization, planning and apply.

  The rebuild completed successfully:

  `Apply complete! Resources: 3 added, 0 changed, 0 destroyed.`

  The new EC2 server, security group and S3 document bucket were created. Terraform also provided the new application URL, server IP, server ID, security group ID and bucket name. The application documentation endpoint was available at `http://16.113.86.48/docs`.

  However, the old application data was not automatically restored. PostgreSQL was configured afresh, so the previous claim records were not brought back as part of the infrastructure rebuild. I also attempted to verify the claims endpoint, but the request timed out. Therefore, I could confirm that the infrastructure was recreated, but not that the previous application data had been recovered.

## 3. One risk I see

The biggest risk is assuming that recreating the infrastructure also restores the business data. In an insurance company, claim documents and claim records are essential for processing claims and handling audits. If the server or database is destroyed, Terraform can recreate the infrastructure, but it cannot automatically recover information that was stored in the old database or storage environment. I would first check whether database backups and S3 versioning are configured, when the last successful backups were taken, and whether restoring them has actually been tested. A rebuild is only useful to the business if its important data can also be recovered.

## 4. How I used AI

- **The most useful question I asked, and what I learned:**

  I asked how Terraform can rebuild infrastructure after the original resources have been destroyed. I learned that Terraform uses configuration files to describe the required infrastructure and creates the resources based on that configuration. This helped me understand why I could clone a fresh repository, initialize Terraform and recreate the environment without manually setting up each resource.

- **One thing the AI told me that I checked in my own terminal, and what I found:**

  I asked how to confirm that the infrastructure had been recreated successfully. I checked the Terraform apply output myself and found that three resources had been created successfully. I also checked the Terraform outputs and confirmed that the new application URL, server details, security group and document bucket were available. This gave me evidence that the infrastructure rebuild had completed rather than relying only on an explanation.

## 5. One problem I hit

While working on the Ubuntu server, I initially tried navigating to `~/day3/server`, but the terminal returned `No such file or directory`. I also switched between the Ubuntu user and root, which caused confusion because the working directory changed depending on the user. I resolved this by checking the available directories and locating the correct project folder before continuing. This taught me to verify the current user and working directory before executing commands, especially when working with infrastructure files in different project locations.