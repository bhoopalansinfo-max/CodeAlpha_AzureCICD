# Azure CI/CD for a containerized web dashboard

**CodeAlpha DevOps Internship · Task 1**  
Built by [Bhoopalan Sampathkumar](https://github.com/bhoopalansinfo-max)

[Open the dashboard](https://codealpha-bhoopalan.azurewebsites.net/) · [Check application health](https://codealpha-bhoopalan.azurewebsites.net/health) · [View the pipeline](azure-pipelines.yml)

A push to `main` starts an Azure Pipelines run that builds a Docker image, tests it, publishes it to Azure Container Registry (ACR), and deploys it to Azure App Service. The dashboard is a static HTML, CSS, and JavaScript application served by Nginx.

The deployment checks answer two different questions. Does the server respond? Is it serving the build that just passed testing? A previous release can still return HTTP 200 while Azure starts a new container. The pipeline checks the build ID in the live page to catch that case.

## Architecture

```mermaid
flowchart TD
    A[Push to main on GitHub] --> B[Build Nginx image in Azure Pipelines]
    B --> C{Container tests pass?}
    C -->|No| D[Stop before publishing]
    C -->|Yes| E[Push tagged image to ACR]
    E --> F[Update Azure App Service]
    E -->|Image pull| G[Linux web app]
    F --> G
    G --> H[Check health, page title and build ID]
```

## How the pipeline works

| Stage | Action | Verification |
| --- | --- | --- |
| Continuous integration | Add the Azure build ID to the page and build the Docker image. | Nginx validates its configuration during the build. |
| Container testing | Start the image on the build agent using port 8080. | Check the health response, dashboard text and build ID. |
| Image publishing | Tag the tested image with the build ID and push it to ACR. | Publish only after successful tests on `main`. |
| Continuous deployment | Configure App Service to run the published image. | Retry the live checks while the new container starts. Require the expected build ID. |

The CI job collects container logs and removes the test container even when a test fails. A failed live check requires investigation. The pipeline does not automatically roll back a release.

## Verified deployment

On 25 December 2026, Azure Pipelines run **#20261225.1** completed both stages in **3 minutes 6 seconds** for [commit 2d6faba](https://github.com/bhoopalansinfo-max/CodeAlpha_AzureCICD/commit/2d6faba).

| Check | Recorded result |
| --- | --- |
| Build, test and publish | Passed in 29 seconds |
| Deploy to Azure | Passed in 1 minute 49 seconds |
| Dashboard | Version `v1.0.1` displayed **Healthy** |
| Health endpoint | HTTP 200 with body `OK` |

The dashboard version identifies the application release. The Azure build ID identifies a particular pipeline execution. Multiple builds can display the same application version.

## Repository guide

| File | Purpose |
| --- | --- |
| [azure-pipelines.yml](azure-pipelines.yml) | Defines the CI and deployment stages. |
| [Dockerfile](Dockerfile) | Packages the site with Nginx and defines the container health check. |
| [nginx.conf](nginx.conf) | Configures static file serving, response headers and the health endpoint. |
| [index.html](index.html) | Contains the dashboard layout and release version. |
| [style.css](style.css) | Styles the dashboard for desktop and mobile screens. |
| [script.js](script.js) | Checks application health and updates the dashboard. |
| [.dockerignore](.dockerignore) | Excludes unnecessary files from the Docker build context. |
| [.gitignore](.gitignore) | Excludes local files from version control. |

## Run locally

For a visual preview, open `index.html` in a browser. To test Nginx and the health endpoint, use Git and a running Docker engine with Linux container support. Azure credentials are unnecessary for the local test.

From a directory where you want to clone the project, run the following in PowerShell.

```powershell
git clone https://github.com/bhoopalansinfo-max/CodeAlpha_AzureCICD.git
Set-Location CodeAlpha_AzureCICD
docker build -t codealpha-webapp:local .
docker run --detach --rm --name codealpha-local --publish 127.0.0.1:8080:80 codealpha-webapp:local
```

Open [the local dashboard](http://127.0.0.1:8080/) and check the health endpoint.

```powershell
curl.exe -i http://127.0.0.1:8080/health
```

Expect HTTP 200 and the text `OK`. Stop the container when finished.

```powershell
docker stop codealpha-local
```

## Azure deployment setup

To reproduce the deployment in a separate Azure environment, use your own resource names and update the matching values in [azure-pipelines.yml](azure-pipelines.yml).

1. Create a resource group, an Azure container registry and a Linux App Service plan in a region available to your subscription. This deployment used India South Central.
2. Connect Azure Pipelines to your GitHub repository and select the existing YAML file.
3. Create the Docker Registry service connection listed below. Authorize the pipeline to use it and publish an initial tested image to the `codealpha-webapp` repository.
4. Create a container-based web app using that image. Enable HTTPS and a system-assigned managed identity. Grant the identity `AcrPull` on the registry and configure App Service to use it for image pulls.
5. Create the Azure Resource Manager connection, authorize the deployment pipeline and update the target web app name.
6. Run the pipeline on `main`. Check both stages and confirm that the live application serves the expected build.

| Service connection | Type | Purpose |
| --- | --- | --- |
| `codealpha-acr-connection` | Docker Registry | Push the tested image to ACR. |
| `codealpha-azure-connection` | Azure Resource Manager | Update the App Service deployment. |

Both connections use workload identity federation. The web app uses its own managed identity to pull images. Registry admin access is disabled. Keep credentials, tokens and session cookies out of the repository and deployment screenshots.

**Cost note** — This project used an F1 App Service plan and a Basic container registry. The registry can incur charges even when the website receives no traffic. Review resource costs before leaving a demo environment running.

## Verify the deployed site

Run these commands in Windows PowerShell while the demo is hosted.

```powershell
$site = "https://codealpha-bhoopalan.azurewebsites.net"
curl.exe -fsS "$site/health"
curl.exe -fsS "$site/" | Select-String -Pattern "CI/CD Deployment Dashboard", "build-id"
```

Expect `OK` from the first command. Compare the build ID in the HTML with the ID used to tag the image in the publish step.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| Pipeline waits for permission | Review the requested service connection and authorize the intended pipeline. |
| No image appears in ACR | Inspect the test and push logs, then confirm the registry and repository names. |
| App Service cannot pull the image | Check the image tag, managed identity settings and registry role assignment. |
| Health returns OK but the previous page appears | Compare the live build ID with the published image tag and review container startup logs. |
