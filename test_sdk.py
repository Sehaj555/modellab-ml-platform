"""
ModelLab Python SDK - Test Script

This script demonstrates how to use the ModelLab Python SDK to interact
with the ModelLab REST API.

Before running this script:
1. Start the ModelLab FastAPI backend.
2. Make sure PostgreSQL is running and the database is connected.
3. Register/login a ModelLab user and obtain a JWT access token.
4. Replace TOKEN below with the JWT token obtained from the login endpoint.
5. Run this file from the ModelLab project root.

Run:
    python test_sdk.py
"""

from sdk.modelLab.client import ModelLab


# -------------------------------------------------------------------
# CONFIGURATION
# -------------------------------------------------------------------

# Paste the JWT access token returned by:
# POST /api/v1/auth/login
#
# IMPORTANT:
# Do not include "Bearer" here.
# The SDK automatically adds "Bearer" when sending the Authorization header.
TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3IiwiZXhwIjoxNzkyNTc5NDMwfQ.t94aiu2PGMcaysRtpzkBjukd5JsUUmAsENsXTOulRAw'"


# Base URL of the ModelLab FastAPI backend.
# The SDK uses this URL to send API requests.
client = ModelLab(
    base_url="http://127.0.0.1:8000/api/v1",
    token=TOKEN
)


# -------------------------------------------------------------------
# PROJECT
# -------------------------------------------------------------------

# Create a new project through the ModelLab SDK.
project = client.create_project(
    "SDK Test Project",
    "Testing ModelLab Python SDK"
)

print("\nPROJECT:")
print(project)

# Store the generated project ID.
# This ID is required when creating an experiment inside the project.
project_id = project["id"]


# -------------------------------------------------------------------
# EXPERIMENT
# -------------------------------------------------------------------

# Create an experiment inside the project.
experiment = client.create_experiment(
    project_id,
    "SDK Experiment",
    "Testing experiment through SDK"
)

print("\nEXPERIMENT:")
print(experiment)

# Store the generated experiment ID.
experiment_id = experiment["id"]


# -------------------------------------------------------------------
# RUN
# -------------------------------------------------------------------

# Create a model run inside the experiment.
run = client.create_run(
    experiment_id,
    "RandomForest"
)

print("\nRUN:")
print(run)

# Store the generated run ID.
run_id = run["id"]


# Start the run.
# This changes the run status from PENDING to RUNNING.
started_run = client.start_run(
    experiment_id,
    run_id
)

print("\nSTARTED RUN:")
print(started_run)


# -------------------------------------------------------------------
# PARAMETERS
# -------------------------------------------------------------------

# Record a parameter used by the model.
# Parameters represent the configuration/hyperparameters of a run.
parameter = client.create_parameter(
    run_id,
    "n_estimators",
    "100"
)

print("\nPARAMETER:")
print(parameter)


# -------------------------------------------------------------------
# METRICS
# -------------------------------------------------------------------

# Record a metric produced by the model run.
# Metrics represent measurable results such as accuracy or F1 score.
metric = client.create_metric(
    run_id,
    "accuracy",
    0.94
)

print("\nMETRIC:")
print(metric)


# -------------------------------------------------------------------
# MODEL VERSION
# -------------------------------------------------------------------

# Record the model version associated with this run.
# file_path represents the location where the trained model is stored.
model_version = client.create_model_version(
    run_id,
    "v1",
    "RandomForest",
    "models/random_forest_v1.pkl"
)

print("\nMODEL VERSION:")
print(model_version)


# -------------------------------------------------------------------
# COMPLETE RUN
# -------------------------------------------------------------------

# Mark the run as completed.
# This changes the run status from RUNNING to COMPLETED.
completed_run = client.complete_run(
    experiment_id,
    run_id
)

print("\nCOMPLETED RUN:")
print(completed_run)


# -------------------------------------------------------------------
# RUN COMPARISON
# -------------------------------------------------------------------

# Retrieve all runs belonging to the experiment,
# including their parameters and metrics.
comparison = client.compare_runs(
    project_id,
    experiment_id
)

print("\nRUN COMPARISON:")
print(comparison)


# -------------------------------------------------------------------
# PROJECT SUMMARY
# -------------------------------------------------------------------

# Retrieve an overall summary of the project,
# including experiment count and run statistics.
summary = client.get_project_summary(
    project_id
)

print("\nPROJECT SUMMARY:")
print(summary)