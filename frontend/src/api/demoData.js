export const initialProjects = [
  { id: 1, name: 'Iris Classification', description: 'Multi-class flower classification benchmarking tree ensembles and linear boundaries.' },
  { id: 2, name: 'Customer Churn Predictor', description: 'Telecommunications attrition modeling with feature attribution and gradient boosting.' },
  { id: 3, name: 'Fraud Detection Engine', description: 'Real-time financial anomaly scoring and risk classification pipeline.' },
];

export const initialDatasets = {
  1: [
    { id: 1, project_id: 1, name: 'iris_clean_v1.parquet', description: 'Cleaned feature matrix with normalized scales', file_path: 's3://modellab-artifacts/datasets/iris_clean_v1.parquet' },
    { id: 2, project_id: 1, name: 'iris_holdout_test.csv', description: 'Stratified 20% holdout test evaluation split', file_path: 'data/holdout/iris_test.csv' },
  ],
  2: [
    { id: 3, project_id: 2, name: 'telecom_churn_train.parquet', description: 'Telecom user historical usage & billing telemetry', file_path: 's3://datasets/telecom_churn.parquet' },
  ],
};

export const initialExperiments = {
  1: [
    { id: 101, project_id: 1, name: 'Tree Ensemble Sweep', description: 'Hyperparameter grid search across Random Forest and Gradient Boosted Trees.' },
    { id: 102, project_id: 1, name: 'Linear Baseline Benchmark', description: 'Regularized Softmax regression baseline for comparative analysis.' },
  ],
  2: [
    { id: 103, project_id: 2, name: 'Gradient Boost Optimization', description: 'Tuning tree depth and subsample ratio for recall maximization.' },
  ],
};

export const initialRuns = {
  101: [
    {
      id: 24, experiment_id: 101, model_name: 'Random Forest', status: 'COMPLETED',
      started_at: '2026-10-17T11:45:00Z', completed_at: '2026-10-17T11:48:32Z',
      metrics: [
        { id: 1, run_id: 24, name: 'accuracy', value: 0.948 },
        { id: 2, run_id: 24, name: 'f1_score', value: 0.943 },
        { id: 3, run_id: 24, name: 'precision', value: 0.945 },
        { id: 4, run_id: 24, name: 'recall', value: 0.941 },
      ],
      parameters: [
        { id: 1, run_id: 24, name: 'learning_rate', value: '0.01' },
        { id: 2, run_id: 24, name: 'n_estimators', value: '100' },
        { id: 3, run_id: 24, name: 'max_depth', value: '10' },
      ],
      model_versions: [
        { id: 1, run_id: 24, version: 'v1.2', model_name: 'Random Forest', file_path: 'models/random_forest_v1.2.pkl', created_at: '2026-10-17T11:49:00Z' },
      ],
    },
    {
      id: 23, experiment_id: 101, model_name: 'XGBoost', status: 'COMPLETED',
      started_at: '2026-10-17T11:30:00Z', completed_at: '2026-10-17T11:33:14Z',
      metrics: [
        { id: 5, run_id: 23, name: 'accuracy', value: 0.939 },
        { id: 6, run_id: 23, name: 'f1_score', value: 0.935 },
        { id: 7, run_id: 23, name: 'precision', value: 0.937 },
      ],
      parameters: [
        { id: 4, run_id: 23, name: 'learning_rate', value: '0.05' },
        { id: 5, run_id: 23, name: 'n_estimators', value: '150' },
        { id: 6, run_id: 23, name: 'max_depth', value: '6' },
      ],
      model_versions: [
        { id: 2, run_id: 23, version: 'v1.1', model_name: 'XGBoost', file_path: 'models/xgboost_v1.1.json', created_at: '2026-10-17T11:34:00Z' },
      ],
    },
    {
      id: 25, experiment_id: 101, model_name: 'LightGBM Ensemble', status: 'RUNNING',
      started_at: '2026-10-17T12:10:00Z', completed_at: null,
      metrics: [{ id: 8, run_id: 25, name: 'accuracy', value: 0.952 }],
      parameters: [
        { id: 7, run_id: 25, name: 'learning_rate', value: '0.02' },
        { id: 8, run_id: 25, name: 'num_leaves', value: '31' },
      ],
      model_versions: [],
    },
  ],
  102: [
    {
      id: 22, experiment_id: 102, model_name: 'Logistic Regression', status: 'COMPLETED',
      started_at: '2026-10-17T10:15:00Z', completed_at: '2026-10-17T10:16:05Z',
      metrics: [
        { id: 9, run_id: 22, name: 'accuracy', value: 0.917 },
        { id: 10, run_id: 22, name: 'f1_score', value: 0.911 },
      ],
      parameters: [
        { id: 9, run_id: 22, name: 'C', value: '1.0' },
        { id: 10, run_id: 22, name: 'solver', value: 'lbfgs' },
      ],
      model_versions: [
        { id: 3, run_id: 22, version: 'v1.0', model_name: 'Logistic Regression', file_path: 'models/logistic_v1.0.joblib', created_at: '2026-10-17T10:17:00Z' },
      ],
    },
  ],
};
