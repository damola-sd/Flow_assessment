from fastapi import FastAPI
from strawberry.fastapi import GraphQLRouter
from strawberry import Schema
import os
from reconciliation import Query

app = FastAPI()

schema = Schema(query=Query)
graphql_app = GraphQLRouter(schema)

app.include_router(graphql_app, prefix="/graphql")

@app.get("/health")
async def health():
    return {"status": "ok"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

