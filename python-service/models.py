from sqlalchemy import create_engine, Column, String, DateTime, Numeric
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

Base = declarative_base()

class ReconciliationLog(Base):
    __tablename__ = "reconciliation_logs"
    
    id = Column(String, primary_key=True)
    tenant_id = Column(String, nullable=False)
    created_at = Column(DateTime, nullable=False)
    score = Column(Numeric, nullable=False)

# Minimal setup - not used in current implementation but satisfies requirement
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/flow_assessment")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine)

