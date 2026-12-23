import { PlusIcon, WardrobeIllustration } from "../components/Icons";
import { useEffect, useState } from "react";
import "./Wardrobe.css";
import { useAuth } from "../context/AuthContext";

const API_URL = "/api";

function Wardrobe() {
  const { token } = useAuth();

  const [items, setItems] = useState([]);
  const [category, setCategory] = useState("All Items");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const categories = [
    "All Items",
    "Tops",
    "Bottoms",
    "Shoes",
    "Outerwear",
  ];

  // Load wardrobe data when page opens
  useEffect(() => {
    async function fetchWardrobe() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/wardrobe/`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error("Failed to load wardrobe.");
        }

        const data = await response.json();

        setItems(
          data.map((item) => ({
            ...item,
            image: `${API_URL}${item.image}`,
          }))
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    if (token) {
      fetchWardrobe();
    }
  }, [token]);

  // Upload clothing images
  async function handleUpload(event) {
    const files = Array.from(event.target.files);

    if (files.length === 0) return;

    setUploading(true);
    setError("");

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(`${API_URL}/wardrobe/upload`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.detail || "Upload failed.");
        }

        setItems((previous) => [
          {
            ...result,
            image: `${API_URL}/uploads/${result.filename}`,
          },
          ...previous,
        ]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Update clothing category
  async function handleCategoryChange(itemId, newCategory) {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/wardrobe/${itemId}/category`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            category: newCategory
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Failed to update category."
        );
      }

      setItems((previous) =>
        previous.map((item) =>
          item.id === itemId
            ? { ...item, category: result.category }
            : item
        )
      );
    } catch (err) {
      setError(err.message);
    }
  }

  // Delete clothing item
  async function handleDelete(itemId) {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/wardrobe/${itemId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Failed to delete item."
        );
      }

      setItems((previous) =>
        previous.filter((item) => item.id !== itemId)
      );
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredItems =
    category === "All Items"
      ? items
      : items.filter((item) => item.category === category);

  return (
    <div className="wardrobe-page">
      <header className="wardrobe-header">
        <div>
          <span className="eyebrow">
            YOUR PERSONAL COLLECTION
          </span>
          <h1>My Wardrobe</h1>
          <p>All your favorite pieces, in one place.</p>
        </div>

        <label className="upload-button">
          <PlusIcon size={17} />
          {uploading ? "Uploading..." : "Add New Item"}

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleUpload}
            disabled={uploading}
            hidden
          />
        </label>
      </header>

      {error && (
        <p className="upload-error">
          {error}
        </p>
      )}

      <div className="wardrobe-summary">
        <div>
          <strong>{items.length}</strong>
          <span>Total Items</span>
        </div>

        <div>
          <strong>{categories.length - 1}</strong>
          <span>Categories</span>
        </div>
      </div>

      <div className="wardrobe-toolbar">
        <h2>Your Clothing Collection</h2>

        <div className="category-list">
          {categories.map((item) => (
            <button
              key={item}
              className={
                category === item
                  ? "category active"
                  : "category"
              }
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="clothing-grid">
        {loading ? (
          <p>Loading your wardrobe...</p>
        ) : filteredItems.length === 0 ? (
          <div className="empty-wardrobe">
            <WardrobeIllustration size={110} />
            <h3>Your wardrobe is waiting!</h3>
            <p>
              Upload your first clothing item to get started.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <div className="clothing-card" key={item.id}>
              <img src={item.image} alt={item.name} />

              <div className="clothing-info">
                <strong>{item.name}</strong>
                <small>{item.category}</small>

                <select
                  value={item.category}
                  onChange={(event) =>
                    handleCategoryChange(
                      item.id,
                      event.target.value
                    )
                  }
                >
                  <option value="Tops">Tops</option>
                  <option value="Bottoms">Bottoms</option>
                  <option value="Shoes">Shoes</option>
                  <option value="Outerwear">Outerwear</option>
                </select>

                <button
                  className="delete-button"
                  onClick={() => handleDelete(item.id)}
                >
                  Remove Item
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Wardrobe;
