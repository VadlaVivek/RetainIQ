@echo off
cd /d "%~dp0"
python -c "import fastapi,uvicorn,pydantic; assert int(pydantic.__version__.split('.')[0]) >= 2"
if errorlevel 1 (
 echo Install requirements with python -m pip install -r requirements.txt
 pause
 exit /b 1
)
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000
pause
