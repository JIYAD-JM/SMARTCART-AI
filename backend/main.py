from pathlib import Path

import pandas as pd
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from models import Product
from recommender import recommend_products

BASE_DIR = Path(__file__).resolve().parent
CSV_PATH = BASE_DIR / "dataset" / "products.csv"

app = FastAPI(title="SmartCart AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def setup_database():
    Base.metadata.create_all(bind=engine)

    with engine.begin() as connection:
        columns = connection.execute(
            text("PRAGMA table_info(products)")
        ).fetchall()

        if not any(column[1] == "image_url" for column in columns):
            connection.execute(
                text(
                    "ALTER TABLE products "
                    "ADD COLUMN image_url VARCHAR NOT NULL DEFAULT ''"
                )
            )

    db = next(get_db())
    try:
        data = pd.read_csv(CSV_PATH).fillna("")

        for row in data.to_dict(orient="records"):
            row["id"] = int(row["id"])
            row["price"] = float(row["price"])
            row["rating"] = float(row["rating"])

            product = db.query(Product).filter(
                Product.id == row["id"]
            ).first()

            if product is None:
                db.add(Product(**row))
            else:
                for field, value in row.items():
                    setattr(product, field, value)

        db.commit()
    finally:
        db.close()


@app.get("/")
def home():
    return {"message": "SmartCart AI API is running"}


@app.get("/products")
def get_products(db: Session = Depends(get_db)):
    return db.query(Product).order_by(Product.name).all()


@app.get("/recommendations/{product_id}")
def get_recommendations(product_id: int, db: Session = Depends(get_db)):
    products = db.query(Product).all()

    if not any(product.id == product_id for product in products):
        raise HTTPException(status_code=404, detail="Product not found")

    return recommend_products(products, product_id)