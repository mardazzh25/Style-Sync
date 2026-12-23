import { HeartIcon, ShirtIcon, HeartIllustration, DressIllustration } from "../components/Icons";
import { useOutfits } from "../context/OutfitContext";
import "./SavedOutfits.css";

const API_URL = "/api";

function getImageUrl(item) {
  if (!item) return "";

  // Format data baru
  if (typeof item === "object") {
    if (!item.image) return "";

    if (
      item.image.startsWith("http://") ||
      item.image.startsWith("https://")
    ) {
      return item.image;
    }

    // buang "/api" yang sudah ada, lalu tambahkan satu saja
const path = item.image.replace(/^(\/?api\/)+/, "/");
return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
  }

  // Format data lama
  if (typeof item === "string") {
    if (
      item.startsWith("http://") ||
      item.startsWith("https://")
    ) {
      return item;
    }

    return `/api/uploads/${encodeURIComponent(item)}`;
  }

  return "";
}

function getItemName(item) {
  if (typeof item === "object" && item !== null) {
    if (item.name && !item.name.match(/\.(jpg|jpeg|png|webp)$/i)) {
      return item.name;
    }

    const description = [item.color, item.category]
      .filter(Boolean)
      .join(" ");

    return description || "Clothing Item";
  }

  if (typeof item === "string") {
    return item.replace(/\.(jpg|jpeg|png|webp)$/i, "");
  }

  return "Clothing Item";
}

function SavedOutfits() {
  const {
    savedOutfits,
    removeOutfit,
    loadingSavedOutfits,
    savedOutfitsError
  } = useOutfits();

  return (
    <div className="saved-page">
      <header className="saved-header">
        <span className="eyebrow">YOUR FAVORITE LOOKS</span>
        <h1>
          Saved Outfits
          <HeartIcon size={26} filled />
        </h1>
        <p>All your favorite outfit combinations in one place.</p>
      </header>

      <div className="saved-summary">
        <div>
          <strong>{savedOutfits.length}</strong>
          <span>Saved Outfits</span>
        </div>
      </div>

      <div className="saved-title">
        <h2>Your Collection</h2>
      </div>

      {savedOutfitsError && (
        <div className="saved-error">{savedOutfitsError}</div>
      )}

      {loadingSavedOutfits ? (
        <div className="saved-empty">
          <h3>Loading your outfits...</h3>
        </div>
      ) : savedOutfits.length === 0 ? (
        <div className="saved-empty">
          <HeartIllustration size={110} />
          <h3>No saved outfits yet</h3>
          <p>
            Visit AI Recommendations and save your favorite outfits.
          </p>
        </div>
      ) : (
        <div className="saved-grid">
          {savedOutfits.map((outfit) => (
            <div className="saved-card" key={outfit.id}>
              <div className="saved-image">
                <span>YOUR FAVORITE</span>

                {outfit.items?.length > 0 &&
                getImageUrl(outfit.items[0]) ? (
                  <img
                    src={getImageUrl(outfit.items[0])}
                    alt={getItemName(outfit.items[0])}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <DressIllustration size={110} />
                )}
              </div>

              <div className="saved-info">
                <span className="saved-style">{outfit.style}</span>

                <h3>{outfit.name}</h3>

                <p>Perfect for: {outfit.activity}</p>

                <div className="saved-items">
                  {outfit.items?.map((item, index) => {
                    const imageUrl = getImageUrl(item);
                    const itemName = getItemName(item);

                    return (
                      <div
                        className="saved-item-image"
                        key={`${outfit.id}-${index}`}
                      >
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={itemName}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <ShirtIcon size={28} />
                        )}

                        <span>{itemName}</span>
                      </div>
                    );
                  })}
                </div>

                <button
                  className="remove-saved-button"
                  onClick={() => removeOutfit(outfit.id)}
                >
                  Remove from Saved
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <footer className="page-footer">Made with <HeartIcon size={13} /> by StyleSync</footer>
    </div>
  );
}

export default SavedOutfits;
