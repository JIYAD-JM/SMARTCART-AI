import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def recommend_products(products, product_id, limit=4):
    rows = [
        {
            "id": product.id,
            "name": product.name,
            "category": product.category,
            "brand": product.brand,
            "description": product.description,
            "price": product.price,
            "rating": product.rating,
            "image_url": product.image_url or "",
        }
        for product in products
    ]

    frame = pd.DataFrame(rows)
    selected_rows = frame.index[frame["id"] == product_id]

    if len(selected_rows) == 0:
        return []

    selected_index = selected_rows[0]
    selected_category = frame.loc[selected_index, "category"]

    # Recommendations selected product ki category se hi aayengi.
    candidates = frame[
        (frame["category"] == selected_category)
        & (frame["id"] != product_id)
    ].copy()

    if candidates.empty:
        return []

    text = (
        frame["category"].fillna("") + " "
        + frame["brand"].fillna("") + " "
        + frame["description"].fillna("")
    )

    matrix = TfidfVectorizer(stop_words="english").fit_transform(text)
    scores = cosine_similarity(matrix[selected_index], matrix).flatten()

    candidates["similarity"] = candidates.index.map(
        lambda index: scores[index]
    )

    candidates = candidates.sort_values(
        ["similarity", "rating"],
        ascending=[False, False],
    )

    results = candidates.head(limit).drop(columns=["similarity"]).to_dict(
        orient="records"
    )

    for product in results:
        product["reason"] = f"Same category: {selected_category}"

    return results