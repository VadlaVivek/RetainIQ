import unittest
import tempfile
from pathlib import Path
from fastapi.testclient import TestClient
import main

SAMPLE = dict(reference="DEMO-104", tenure=6, MonthlyCharges=85, TotalCharges=510,
              gender="Female", SeniorCitizen=0, Partner="No", Dependents="No",
              Contract="Month-to-month", PaymentMethod="Electronic check",
              PaperlessBilling="Yes", InternetService="Fiber optic", PhoneService="Yes",
              MultipleLines="No", OnlineSecurity="No", OnlineBackup="No", TechSupport="No",
              DeviceProtection="No", StreamingTV="No", StreamingMovies="No")


class Api(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(setattr, main, "DB", main.DB)
        main.DB = Path(tmp.name) / "sample.sqlite3"
        self.client = TestClient(main.app)

    def test_frontend(self):
        for uri in ["/", "/style.css", "/react.js", "/react-dom.js", "/app.js", "/api/model"]:
            self.assertEqual(self.client.get(uri).status_code, 200)

    def test_roundtrip(self):
        path = "/api/predictions"
        self.assertEqual(self.client.get(path).json(), [])
        response = self.client.post(path, json=SAMPLE)
        self.assertEqual(response.status_code, 201)
        record = TestClient(main.app).get(path).json()[0]
        self.assertEqual(record["score"], response.json()["score"])
        self.assertTrue(0 < record["score"] < 1)
        self.assertEqual(record["inputs"]["Contract"], SAMPLE["Contract"])

    def test_invalid(self):
        for edit in [dict(tenure=-1),dict(Contract="X"),dict(InternetService="No"),
                     dict(PhoneService="No"),dict(reference="!"),dict(Churn="Yes")]:
            self.assertEqual(self.client.post("/api/predictions", json=SAMPLE | edit).status_code, 422)
        self.assertEqual(self.client.get("/api/predictions").json(), [])
