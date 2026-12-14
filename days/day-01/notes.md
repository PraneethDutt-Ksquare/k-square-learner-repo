# Docker Image Optimization and Docker Hub Deployment

## 1. Objective

The objective was to optimize the existing Claims Application Docker image, reduce its size, improve container security, and publish the optimized image to Docker Hub.

The work included Dockerfile optimization, multi-stage builds, `.dockerignore` configuration, image size comparison, non-root user verification, and GitHub submission.

## 2. Original Docker Image

The initial image was inspected using:

```bash
docker images
```

| Metric | Original Image |
|---|---:|
| Image name | `claim:latest` |
| Disk usage | 1.75 GB |
| Content size | 456 MB |

The image was relatively large, so the goal was to reduce unnecessary dependencies and runtime files.

## 3. Dockerfile Optimization

The Dockerfile was redesigned using a **multi-stage build**.

Key improvements:

- Switched to `python:3.12-slim` as the base image.
- Separated dependency installation into a dedicated build stage.
- Copied only installed dependencies into the final image.
- Included only the required `app` and `scripts` directories.
- Created a dedicated non-root user named `appuser`.
- Configured the application to run as `appuser`.

### Final Dockerfile

```dockerfile
FROM python:3.12-slim AS build

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

FROM python:3.12-slim

WORKDIR /app

COPY --from=build /install /usr/local

COPY app ./app
COPY scripts ./scripts

RUN useradd --create-home appuser

USER appuser

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health', timeout=2)" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## 4. Creating .dockerignore

Created a `.dockerignore` file to exclude unnecessary files from the Docker build context.

```dockerignore
.git
tests/
k8s/
__pycache__/
*.pyc
```

This prevents Git metadata, test files, Kubernetes configurations, and Python cache files from being included in the build context.

## 5. Building and Comparing Images

Built the optimized image:

```bash
docker build -t claimdesk:day1 .
```

### Image Size Comparison

| Metric | Original | Optimized |
|---|---:|---:|
| Image | `claim:latest` | `claimdesk:day1` |
| Disk usage | 1.75 GB | 252 MB |
| Content size | 456 MB | 60.6 MB |

**Optimization results:**

- Disk usage reduced by approximately 85.6%.
- Content size reduced by approximately 86.7%.
- Approximately 1.50 GB of Docker disk usage saved.

## 6. Verifying Non-Root Execution

Verified that the container runs using the dedicated application user:

```bash
docker run --rm claimdesk:day1 whoami
```

Output:

```text
appuser
```

This confirmed that the container runs as a non-root user instead of root.

## 7. Docker Hub Repository and Authentication

Created a Docker Hub repository with the following details:

| Field | Value |
|---|---|
| Username | `praneethdutt` |
| Repository | `claimdesk` |
| Tag | `day1` |

Generated a Docker Hub Personal Access Token (PAT) with Read & Write permissions through:

https://hub.docker.com/settings/security

Authenticated the Docker CLI:

```bash
docker login -u praneethdutt
```

The generated PAT was entered when prompted for the password.

## 8. Tagging and Publishing the Image

Tagged the optimized image with the Docker Hub repository name:

```bash
docker tag claimdesk:day1 praneethdutt/claimdesk:day1
```

Pushed the image to Docker Hub:

```bash
docker push praneethdutt/claimdesk:day1
```

The push completed successfully.

**Published image:** `praneethdutt/claimdesk:day1`

**Image digest:**

```text
sha256:08d1ae958c6ff8acb35789d5d46e097becf4408645913137d467ccc81da856c2
```

Docker Hub repository: https://hub.docker.com/r/praneethdutt/claimdesk

Docker Hub tags: https://hub.docker.com/r/praneethdutt/claimdesk/tags

## 9. GitHub Submission

After completing the optimization and Docker Hub deployment, the changes and task documentation were committed and pushed to the GitHub repository.

The Git workflow involved:

**1. Check repository changes**

```bash
git status
```

**2. Stage the modified files**

```bash
git add .
```

**3. Commit the changes**

```bash
git commit -m "Complete Docker image optimization and deployment"
```

**4. Push to GitHub**

```bash
git push origin main
```

The repository was updated with the Dockerfile changes, `.dockerignore`, and task documentation.

**GitHub Repository:**  
https://github.com/PraneethDutt-Ksquare/k-square-learner-repo

## 10. Final Results

| Task | Status |
|---|---|
| Inspected original Docker image | Completed |
| Implemented multi-stage Docker build | Completed |
| Optimized base image and dependencies | Completed |
| Created `.dockerignore` | Completed |
| Built and compared optimized image | Completed |
| Verified non-root execution | Completed |
| Created Docker Hub repository | Completed |
| Authenticated using Docker Hub PAT | Completed |
| Tagged and pushed optimized image | Completed |
| Committed and pushed changes to GitHub | Completed |

**Final Docker Image:** `praneethdutt/claimdesk:day1`

**Final Disk Usage:** 252 MB

**Final Content Size:** 60.6 MB

**GitHub Submission:** https://github.com/PraneethDutt-Ksquare/k-square-learner-repo

### Conclusion

Successfully optimized the Claims Application Docker image from 1.75 GB to 252 MB in disk usage, achieving an approximately 85.6% reduction. Implemented multi-stage builds, lightweight dependencies, and non-root container execution. Published the optimized image to Docker Hub and committed the implementation and documentation to GitHub.