from sqlalchemy import Column, Integer, String, Text
from src.database import Base

class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    image_name = Column(String)
    drugs = Column(Text)
    raw_text = Column(Text)