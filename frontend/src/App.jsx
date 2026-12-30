import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function App() {
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailProduct, setDetailProduct] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [preferredCategories, setPreferredCategories] = useState(() => {
  return JSON.parse(localStorage.getItem("smartcart-preferences") || "[]");
  });
  const [feedback, setFeedback] = useState(() => {
  return JSON.parse(localStorage.getItem("smartcart-feedback") || "{}");
  });
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/products`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(setProducts)
      .catch(() => setError("Backend se products load nahi hue."));
  }, []);

  const categories = useMemo(
    () => ["All", ...new Set(products.map((product) => product.category))],
    [products]
  );

  function togglePreference(item) {
  const updated = preferredCategories.includes(item)
    ? preferredCategories.filter((category) => category !== item)
    : [...preferredCategories, item];

  setPreferredCategories(updated);
  localStorage.setItem("smartcart-preferences", JSON.stringify(updated));
}

  function saveFeedback(productId, value) {
  const updated = { ...feedback, [productId]: value };
  setFeedback(updated);
  localStorage.setItem("smartcart-feedback", JSON.stringify(updated));

  setRecommendations((current) =>
    [...current].sort(
      (a, b) => (updated[b.id] === "like" ? 1 : 0) -
                (updated[a.id] === "like" ? 1 : 0)
    )
  );
}
  const visibleProducts = products
    .filter((product) => {
      const matchesSearch =
        `${product.name} ${product.brand}`.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === "All" || product.category === category;
      const matchesPrice = maxPrice === "" || Number(product.price) <= Number(maxPrice);
      return matchesSearch && matchesCategory && matchesPrice;
    })
    .sort((a, b) => {
      if (sortBy === "rating") return Number(b.rating) - Number(a.rating);
      if (sortBy === "price-low") return Number(a.price) - Number(b.price);
      if (sortBy === "price-high") return Number(b.price) - Number(a.price);
      return (
  Number(preferredCategories.includes(b.category)) -
  Number(preferredCategories.includes(a.category))
);
    });

  async function showRecommendations(product) {
    setSelectedProduct(product);
    setRecommendations([]);
    setError("");

    try {
      const response = await fetch(`${API}/recommendations/${product.id}`);
      if (!response.ok) throw new Error();
      setRecommendations(await response.json());
    } catch {
      setError("Recommendations load nahi ho paaye.");
    }
  }

  function productCard(product) {
  return (
    <article className="product-card" key={product.id}>
      <img
  className="product-image"
  src={
    product.image_url ||
    `https://placehold.co/600x320/e9e5ff/5542bd?text=${encodeURIComponent(product.name)}`
  }
  alt={product.name}
  loading="lazy"
/>
      <div className="product-category">{product.category}</div>
      <h3>{product.name}</h3>
      <p>{product.brand}</p>

      {product.reason && (
        <p className="recommendation-reason">
          Why this match? {product.reason}
        </p>
      )}

      <p>⭐ {Number(product.rating).toFixed(1)}</p>
      <strong>${Number(product.price).toFixed(2)}</strong>

      <button onClick={() => setDetailProduct(product)}>
      View details
      </button>

      <button onClick={() => showRecommendations(product)}>
        Find similar
      </button>

      {product.reason && (
        <div className="feedback-buttons">
          <button
            className={feedback[product.id] === "like" ? "active" : ""}
            onClick={() => saveFeedback(product.id, "like")}
          >
            👍 Like
          </button>

          <button
            className={feedback[product.id] === "dislike" ? "active" : ""}
            onClick={() => saveFeedback(product.id, "dislike")}
          >
            👎 Dislike
          </button>
        </div>
      )}
    </article>
  );
}

  return (
    <main className="container">
      <header>
        <h1>SmartCart AI</h1>
        <p>Discover products picked for your interests.</p>
      </header>

      <div className="filters">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search products or brands"
        />

        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>

        <input
          type="number"
          min="0"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
          placeholder="Maximum price"
        />

        <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
          <option value="default">Sort: Recommended</option>
          <option value="rating">Highest rating</option>
          <option value="price-low">Price: Low to high</option>
          <option value="price-high">Price: High to low</option>
        </select>
      </div>

      <div className="preferences">
  <span>My preferred categories:</span>

  {categories
    .filter((item) => item !== "All")
    .map((item) => (
      <button
        key={item}
        className={preferredCategories.includes(item) ? "selected" : ""}
        onClick={() => togglePreference(item)}
      >
        {preferredCategories.includes(item) ? "✓ " : "+ "}
        {item}
      </button>
    ))}
</div>

      {error && <p className="error">{error}</p>}

      <section>
        <h2>Browse products ({visibleProducts.length})</h2>
        <div className="product-grid">{visibleProducts.map(productCard)}</div>
      </section>

      {selectedProduct && (
        <section>
          <h2>Similar to {selectedProduct.name}</h2>
          <div className="product-grid">{recommendations.map(productCard)}</div>
        </section>
      )}

      {detailProduct && (
  <div
    className="modal-backdrop"
    onClick={() => setDetailProduct(null)}
  >
    <section
      className="detail-modal"
      role="dialog"
      aria-modal="true"
      aria-label={`${detailProduct.name} details`}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        className="close-modal"
        onClick={() => setDetailProduct(null)}
      >
        Close
      </button>

      <img
        className="detail-image"
        src={
          detailProduct.image_url ||
          `https://placehold.co/600x320/e9e5ff/5542bd?text=${encodeURIComponent(detailProduct.name)}`
        }
        alt={detailProduct.name}
      />

      <div className="product-category">{detailProduct.category}</div>
      <h2>{detailProduct.name}</h2>
      <p className="detail-brand">{detailProduct.brand}</p>
      <p>{detailProduct.description}</p>
      <p>⭐ {Number(detailProduct.rating).toFixed(1)} / 5</p>
      <strong>${Number(detailProduct.price).toFixed(2)}</strong>
    </section>
  </div>
)}
    </main>
  );
}

export default App;