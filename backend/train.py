from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from portable import export

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / 'WA_Fn-UseC_-Telco-Customer-Churn.csv'
DATA_URL = 'https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/master/data/Telco-Customer-Churn.csv'

# Load and inspect dataset
df = pd.read_csv(DATA_FILE if DATA_FILE.exists() else DATA_URL)
df.info()
print('\nChurn counts:\n', df['Churn'].value_counts())

# Clean columns: blank strings in TotalCharges become missing values
df['TotalCharges'] = pd.to_numeric(df['TotalCharges'], errors='coerce')
print('\nMissing values:\n', df.isnull().sum())
print('\nDuplicate customerIDs:', df['customerID'].duplicated().sum())

df = df.drop(columns=['customerID'])
df['Churn'] = df['Churn'].map({'Yes': 1, 'No': 0})

X = df.drop(columns=['Churn'])
y = df['Churn']

# Split data into train (60%), validation (20%), and test (20%)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
X_train, X_val, y_train, y_val = train_test_split(
    X_train, y_train, test_size=0.25, random_state=42, stratify=y_train
)
print('\nSplit shapes (train, val, test):', X_train.shape, X_val.shape, X_test.shape)

# EDA visualizations
train_df = X_train.copy()
train_df['Churn'] = y_train
train_df.groupby('Contract')['Churn'].mean().plot(kind='bar')
plt.title('Churn rate by contract')
plt.xlabel('Contract')
plt.ylabel('Fraction who left')
plt.xticks(rotation=0)
plt.show()

plt.hist(train_df['tenure'], bins=20)
plt.title('Distribution of customer tenure')
plt.xlabel('Months')
plt.ylabel('Frequency')
plt.show()

# Impute missing TotalCharges using the training median only
median = X_train['TotalCharges'].median()
X_train = X_train.fillna({'TotalCharges': median})
X_val = X_val.fillna({'TotalCharges': median})
X_test = X_test.fillna({'TotalCharges': median})

# One-hot encode categorical columns aligned to the training set
X_train = pd.get_dummies(X_train, dtype=int)
X_val = pd.get_dummies(X_val, dtype=int).reindex(columns=X_train.columns, fill_value=0)
X_test = pd.get_dummies(X_test, dtype=int).reindex(columns=X_train.columns, fill_value=0)

# Train Random Forest model
model = RandomForestClassifier(
    n_estimators=250, min_samples_leaf=5, random_state=42, n_jobs=-1
)
model.fit(X_train, y_train)

# Evaluate on validation set at the default cutoff (0.50)
val_pred = model.predict(X_val)
print('\nValidation accuracy (default cutoff):', accuracy_score(y_val, val_pred))
print(classification_report(y_val, val_pred))

# Choose the cutoff with the highest validation F1 score
val_prob = model.predict_proba(X_val)[:, 1]
scores = {
    i / 100: f1_score(y_val, val_prob >= i / 100)
    for i in range(5, 100, 5)
}
cutoff = max(scores, key=scores.get)
print('Selected cutoff:', cutoff)
print('Validation F1:', scores[cutoff])

# Evaluate on test set at the selected cutoff
y_prob = model.predict_proba(X_test)[:, 1]
y_pred = (y_prob >= cutoff).astype(int)
print('\nTest accuracy:', accuracy_score(y_test, y_pred))
print('ROC-AUC:', roc_auc_score(y_test, y_prob))
print(classification_report(y_test, y_pred, digits=4))
print('Confusion matrix:\n', confusion_matrix(y_test, y_pred))

# Feature importance visualization
importance = pd.Series(model.feature_importances_, index=X_train.columns)
importance.nlargest(10).sort_values().plot(kind='barh')
plt.title('Top 10 features used by the forest')
plt.xlabel('Impurity-based importance')
plt.tight_layout()
plt.show()

# Sanity-check a single test prediction
sample = X_test.iloc[0:1]
probability = model.predict_proba(sample)[0, 1]
print('\nSample default prediction:', int(model.predict(sample)[0]))
print('Sample churn score:', probability)
print('Sample app prediction:', int(probability >= cutoff))
print('Sample actual label:', int(y_test.iloc[0]))

# Application export
tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel().tolist()
test = dict(
    AP=average_precision_score(y_test, y_prob),
    ROC_AUC=roc_auc_score(y_test, y_prob),
    precision=precision_score(y_test, y_pred),
    recall=recall_score(y_test, y_pred),
    F1=f1_score(y_test, y_pred),
    flagged=tp + fp,
    caught=tp,
    missed=fn,
    false_alerts=fp,
    correct_stays=tn,
)
validation = {
    'Random Forest': {'AP': average_precision_score(y_val, val_prob)},
    'Constant baseline': {'AP': float(y_val.mean())},
}
export(
    model,
    X,
    X_train.columns,
    median,
    cutoff,
    validation,
    test,
    pd.Series(y_prob, index=X_test.index),
)
pd.DataFrame([test], index=['Random Forest']).to_csv(ROOT / 'test.csv')
pd.DataFrame(validation).T.to_csv(ROOT / 'validation.csv')
pd.Series(scores, name='F1').to_csv(ROOT / 'thresholds.csv')
