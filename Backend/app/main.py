from fastapi import FastAPI

app = FastAPI(
    title="ARPS Event Management Backend",
    version="1.0.0"
)

@app.get("/health")
def health_check():
    return {"status": "ARPS Backend Running"}
