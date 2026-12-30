import json
import sqlite3
from contextlib import closing
from pathlib import Path
from hashlib import sha256
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from portable import score

ROOT = Path(__file__).resolve().parent
DB = ROOT / "history.sqlite3"
raw = (ROOT / "model.json").read_bytes()
model = json.loads(raw)
version = sha256(raw).hexdigest()[:10]
app = FastAPI(title="RetainIQ", version="1.0")


class Customer(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    reference: str = Field(pattern=r"^[a-zA-Z0-9_-]{1,28}$")
    tenure: int = Field(ge=0, le=72)
    MonthlyCharges: float = Field(ge=0, le=200)
    TotalCharges: float | None = Field(ge=0, le=15000)
    gender: str
    SeniorCitizen: int
    Partner: str
    Dependents: str
    Contract: str
    PaymentMethod: str
    PaperlessBilling: str
    InternetService: str
    PhoneService: str
    MultipleLines: str
    OnlineSecurity: str
    OnlineBackup: str
    DeviceProtection: str
    TechSupport: str
    StreamingTV: str
    StreamingMovies: str


def connect():
    con = sqlite3.connect(DB, timeout=10)
    con.row_factory = sqlite3.Row
    con.execute("""CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY, reference TEXT NOT NULL, inputs TEXT NOT NULL,
        score REAL NOT NULL, cutoff REAL NOT NULL, version TEXT NOT NULL,
        created TEXT DEFAULT CURRENT_TIMESTAMP)""")
    return con


@app.get("/api/model")
def metadata():
    return dict(name="Random Forest", version=version, **{
        k: model[k] for k in ("categories", "test", "validation", "cutoff")})


@app.post("/api/predictions", status_code=201)
def predict(customer: Customer):
    row = customer.model_dump()
    ref = row.pop("reference")
    for key, options in model["categories"].items():
        if row[key] not in options:
            raise HTTPException(422, f"Invalid {key}")
    for key in ("OnlineSecurity", "OnlineBackup", "DeviceProtection", "TechSupport",
                "StreamingTV", "StreamingMovies"):
        if (row[key] == "No internet service") != (row["InternetService"] == "No"):
            raise HTTPException(422, "Check the internet add-ons.")
    if (row["MultipleLines"] == "No phone service") != (row["PhoneService"] == "No"):
        raise HTTPException(422, "Check the phone lines.")
    value = score(model, row)
    with closing(connect()) as con, con:
        cursor = con.execute("""INSERT INTO predictions(reference,inputs,score,cutoff,version)
            VALUES(?,?,?,?,?)""", (ref, json.dumps(row), value, model["cutoff"], version))
        return dict(id=cursor.lastrowid, reference=ref, score=value, cutoff=model["cutoff"])


@app.get("/api/predictions")
def history():
    with closing(connect()) as con:
        rows = con.execute("SELECT * FROM predictions ORDER BY id DESC LIMIT 100")
        return [dict(dict(r), inputs=json.loads(r["inputs"])) for r in rows]


app.mount("/", StaticFiles(directory=ROOT.parent / "frontend" / "dist", html=True))

