# RetainIQ

A local customer retention dashboard built with React 18, FastAPI and SQLite. Score a sample account, load an earlier scenario from History, and review model performance. The ZIP includes the compiled UI and a trained Random Forest model with its preprocessing parameters.

## Run locally

Extract the entire archive. Open PowerShell in the folder containing this README. Use Python 3.11 or 3.12.

~~~powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --port 8000
~~~

Open http://127.0.0.1:8000 and see http://127.0.0.1:8000/docs for the API. Stop with Ctrl+C. Alternatively double-click Start.bat if your default Python already has the runtime dependencies.

## Demo in two minutes

1. Select Score & save account. Compare the score with the 35% review cutoff.
2. Change the contract to Two year and score again. Both snapshots stay in History. Use Load to restore inputs and rerun under the current model.
3. Explain the difference between a score and an observed cancellation. A changed prediction does not prove changing contracts prevents churn.
4. Open Model report. Discuss the cost of contacting 213 customers who stayed versus missing 106 who left.

## Architecture

React sends 19 customer features and a sample alias to POST /api/predictions. FastAPI validates the plan, applies training-time standardization and one-hot encoding, and computes a logistic score. Each submission creates a separate SQLite row with inputs, alias, timestamp, score, cutoff and model version. GET /api/predictions returns the last 100 rows. GET /api/model supplies supported categories and evaluation results. The alias is never a predictor.

Use synthetic data only. The database is created automatically in backend/history.sqlite3 and stores inputs unencrypted. The demo has no authentication. Keep it on localhost. A public deployment would need access controls, data retention rules and a privacy and fairness review.

## Evidence

[IBM Telco Customer Churn on Kaggle](https://www.kaggle.com/datasets/blastchar/telco-customer-churn) has 7,043 customer rows. Raw records are excluded from this archive. The target records churn in the preceding month. A stratified random split with seed 42 yields 4,225 training, 1,409 validation and 1,409 test records. Medians, scales and category vocabularies are fitted on the training partition.


The 250-tree forest uses a minimum of five samples per leaf. At the validation-selected 35% cutoff it caught 268 of 374 churners, with precision 55.72%, recall 71.66%, F1 0.627 and ROC-AUC 0.839. The default predict method and the app cutoff can give different answers. This split has also been used to evaluate an earlier classifier, so it is not an independent future cohort.

## Learning and retraining

Open Churn_Random_Forest.ipynb in Colab. Run the cells in order. Place the Kaggle CSV beside the notebook or let the second part of the first cell read IBM's mirror. The notebook uses the training set to compute the median and one-hot columns. There is no feature scaling. For the same workflow with app export use the following commands from the project root after setup.

~~~powershell
.\.venv\Scripts\python.exe -m pip install -r training.txt
Set-Location backend
.\..\.venv\Scripts\python.exe -m unittest -v
.\..\.venv\Scripts\python.exe train.py
~~~

Close each chart when finished or set MPLBACKEND to Agg for noninteractive training. The export verifies every test score against scikit-learn before writing model.json. Restart FastAPI after retraining. To rebuild React run npm install and npm run build inside frontend.
