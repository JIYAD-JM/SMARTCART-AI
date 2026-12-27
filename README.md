# SmartCart AI

An intelligent product recommendation demo built with React, FastAPI, and SQLite.

## Features

- Search products and filter by category or maximum price
- Sort by rating and price
- Recommend similar products from the selected product's category
- Show a reason for each recommendation
- Save preferred categories and product feedback in the browser
- Show product details, ratings, prices, and optional image URLs

## Tech Stack

- Frontend: React, Vite
- Backend: Python, FastAPI
- Database: SQLite, SQLAlchemy
- Recommendations: TF-IDF and cosine similarity
- Data: CSV product catalog

## Run Locally

### Backend

```cmd
cd backend
.venv\Scripts\activate.bat
python -m uvicorn main:app --host 127.0.0.1 --port 8000