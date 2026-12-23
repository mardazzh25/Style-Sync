import { SparklesIcon, ShirtIcon, HeartIcon, CheckIcon, StarIcon, DressIllustration, JacketIllustration } from "../components/Icons";
import { useEffect, useState } from "react";
import "./Recommendations.css";
import { useOutfits } from "../context/OutfitContext";
import { useAuth } from "../context/AuthContext";

const API_URL = "/api";

const feedbackReasons = [
  "Matches my style",
  "Good color combination",
  "Comfortable",
  "Suitable for activity",
  "Not my style",
  "Wrong activity",
  "Colors don't match",
  "Not comfortable",
];

function getWardrobeImage(item) {
  if (!item) return null;

  // Gunakan image jika tersedia, jika tidak gunakan filename.
  const imagePath = item.image || item.filename;

  if (!imagePath) return null;

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://")
  ) {
    return imagePath;
  }

  // Backend uploads biasanya disimpan dengan path /uploads/...
  if (imagePath.startsWith("/")) {
    return `${API_URL}${imagePath}`;
  }

  return `${API_URL}/uploads/${encodeURIComponent(imagePath)}`;
}

function getClothingName(wardrobeItem, mlItem) {
  const name = wardrobeItem?.name?.trim();

  // Jangan tampilkan nama yang hanya berupa nama file.
  if (name && !/\.(jpg|jpeg|png|webp)$/i.test(name)) {
    return name;
  }

  const color = mlItem.color || wardrobeItem?.color;
  const category =
    mlItem.category || wardrobeItem?.category || "Clothing";

  return [color, category].filter(Boolean).join(" ");
}

function Recommendations() {
  const {
    saveOutfit,
    savedOutfits,
    savedOutfitsError
  } = useOutfits();

  const { token } = useAuth();

  const [outfits, setOutfits] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [recommendationError, setRecommendationError] = useState("");
  const [generated, setGenerated] = useState(false);

  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState("");

  const [feedbacks, setFeedbacks] = useState({});
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackSaving, setFeedbackSaving] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackError, setFeedbackError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchFeedback() {
      if (!token) {
        setFeedbacks({});
        setFeedbackLoading(false);
        return;
      }

      setFeedbackLoading(true);
      setFeedbackError("");

      try {
        const response = await fetch(`${API_URL}/feedback/`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Failed to load feedback.");
        }

        if (!cancelled) {
          const feedbackMap = {};

          data.forEach((item) => {
            feedbackMap[item.outfit_key] = {
              rating: item.rating,
              reasons: item.reasons || [],
              comment: item.comment || ""
            };
          });

          setFeedbacks(feedbackMap);
        }
      } catch (error) {
        if (!cancelled) setFeedbackError(error.message);
      } finally {
        if (!cancelled) setFeedbackLoading(false);
      }
    }

    fetchFeedback();

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleGenerateRecommendations() {
    if (!token || generating) return;

    setGenerating(true);
    setRecommendationError("");
    setMessage("");

    try {
      const wardrobeResponse = await fetch(
        `${API_URL}/wardrobe/`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const wardrobeData = await wardrobeResponse.json();

      if (!wardrobeResponse.ok) {
        throw new Error(
          wardrobeData.detail || "Failed to load wardrobe."
        );
      }

      if (!wardrobeData.length) {
        throw new Error(
          "Your wardrobe is empty. Upload some clothes first."
        );
      }

      const response = await fetch(
        `${API_URL}/recommendations/generate?top_k=5`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : data.detail?.message ||
              "Failed to generate recommendations."
        );
      }

      const mlResult = data.recommendations;

      if (!Array.isArray(mlResult?.recommendations)) {
        throw new Error(
          "Invalid recommendation response from ML Service."
        );
      }

      const wardrobeMap = new Map(
        wardrobeData.map((item) => [
          String(item.id),
          item
        ])
      );

      const mappedOutfits = mlResult.recommendations.map(
        (outfit, index) => {
          const items = outfit.items.map((mlItem) => {
            const wardrobeItem = wardrobeMap.get(
              String(mlItem.item_id)
            );

            return {
              id: String(mlItem.item_id),

              name: getClothingName(wardrobeItem, mlItem),

              category:
                mlItem.category ||
                wardrobeItem?.category ||
                "Clothing",

              color:
                mlItem.color ||
                wardrobeItem?.color ||
                null,

              image: getWardrobeImage(wardrobeItem)
            };
          });

          const score =
            Number(outfit.compatibility_score) || 0;

          return {
            id: outfit.outfit_id || `outfit-${index + 1}`,
            key: outfit.outfit_id || `outfit-${index + 1}`,
            name: `AI Outfit ${index + 1}`,
            style: "AI MATCH",
            activity: "Based on your wardrobe",
            items,
            score: `${(score * 100).toFixed(1)}%`
          };
        }
      );

      setOutfits(mappedOutfits);
      setGenerated(true);

      if (!mappedOutfits.length) {
        setRecommendationError(
          "No suitable outfit combinations found. Try adding more clothing items."
        );
      }
    } catch (error) {
      setRecommendationError(error.message);
    } finally {
      setGenerating(false);
    }
  }

  function isSaved(outfit) {
    return savedOutfits.some((saved) =>
      saved.name === outfit.name &&
      saved.style === outfit.style &&
      saved.activity === outfit.activity
    );
  }

  async function handleSave(outfit) {
    if (savingId !== null || isSaved(outfit)) return;

    setSavingId(outfit.id);
    setMessage("");

    try {
      const outfitToSave = {
        name: outfit.name,
        style: outfit.style,
        activity: outfit.activity,
        items: outfit.items.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          color: item.color,
          image: item.image
        }))
      };

      const result = await saveOutfit(outfitToSave);

      if (result) {
        setMessage(`${outfit.name} successfully saved!`);
      } else {
        setMessage("Unable to save outfit.");
      }
    } catch (error) {
      setMessage(error.message || "Unable to save outfit.");
    } finally {
      setSavingId(null);
    }
  }

  function updateFeedback(outfitKey, field, value) {
    setFeedbacks((previous) => ({
      ...previous,
      [outfitKey]: {
        rating: 0,
        reasons: [],
        comment: "",
        ...previous[outfitKey],
        [field]: value
      }
    }));
  }

  function toggleReason(outfitKey, reason) {
    const current = feedbacks[outfitKey] || {
      rating: 0,
      reasons: [],
      comment: ""
    };

    const selected = current.reasons.includes(reason);

    let newReasons;

    if (selected) {
      newReasons = current.reasons.filter(
        (item) => item !== reason
      );
    } else {
      if (current.reasons.length >= 5) {
        setFeedbackError("You can select up to 5 reasons.");
        return;
      }

      newReasons = [...current.reasons, reason];
    }

    setFeedbackError("");
    updateFeedback(outfitKey, "reasons", newReasons);
  }

  async function handleFeedbackSubmit(outfitKey) {
    const feedback = feedbacks[outfitKey];

    if (
      !feedback ||
      feedback.rating < 1 ||
      feedback.rating > 5
    ) {
      setFeedbackError(
        "Please select a rating from 1 to 5 stars."
      );
      return;
    }

    setFeedbackSaving(outfitKey);
    setFeedbackMessage("");
    setFeedbackError("");

    try {
      const response = await fetch(
        `${API_URL}/feedback/${outfitKey}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            rating: feedback.rating,
            reasons: feedback.reasons,
            comment: feedback.comment
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Failed to submit feedback."
        );
      }

      setFeedbacks((previous) => ({
        ...previous,
        [outfitKey]: {
          rating: data.rating,
          reasons: data.reasons || [],
          comment: data.comment || ""
        }
      }));

      setFeedbackMessage(
        "Your feedback has been saved successfully."
      );
    } catch (error) {
      setFeedbackError(error.message);
    } finally {
      setFeedbackSaving(null);
    }
  }

  async function handleFeedbackDelete(outfitKey) {
    setFeedbackSaving(outfitKey);
    setFeedbackMessage("");
    setFeedbackError("");

    try {
      const response = await fetch(
        `${API_URL}/feedback/${outfitKey}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Failed to delete feedback."
        );
      }

      setFeedbacks((previous) => ({
        ...previous,
        [outfitKey]: {
          rating: 0,
          reasons: [],
          comment: ""
        }
      }));

      setFeedbackMessage("Feedback has been removed.");
    } catch (error) {
      setFeedbackError(error.message);
    } finally {
      setFeedbackSaving(null);
    }
  }

  return (
    <div className="recommendations-page">
      <header className="recommendations-header">
        <span className="eyebrow">YOUR PERSONAL STYLIST</span>
        <h1>
          AI Recommendations
          <SparklesIcon size={26} />
        </h1>
        <p>
          Discover outfit combinations that match your personal style.
        </p>
      </header>

      <section className="recommendation-intro">
        <div>
          <span><SparklesIcon size={14} /> STYLE SYNC AI</span>
          <h2>Find Your Perfect Outfit</h2>
          <p>
            Let StyleSync help you discover beautiful combinations
            from your wardrobe.
          </p>

          <button
            type="button"
            className="save-outfit-button"
            onClick={handleGenerateRecommendations}
            disabled={generating}
          >
            {generating
              ? "Generating Outfits..."
              : "Generate AI Recommendations"}
          </button>
        </div>

        <div className="recommendation-icon"><DressIllustration size={130} /></div>
      </section>

      {recommendationError && (
        <div className="save-error">{recommendationError}</div>
      )}

      <div className="recommendation-title">
        <div>
          <span className="eyebrow">CURATED FOR YOU</span>
          <h2>Recommended Outfits</h2>
        </div>

        <span className="outfit-count">
          {outfits.length} Outfits
        </span>
      </div>

      {message && (
        <div className="save-feedback">{message}</div>
      )}

      {savedOutfitsError && (
        <div className="save-error">{savedOutfitsError}</div>
      )}

      {feedbackMessage && (
        <div className="save-feedback">{feedbackMessage}</div>
      )}

      {feedbackError && (
        <div className="save-error">{feedbackError}</div>
      )}

      {!generated && !generating && (
        <div className="recommendation-empty">
          <JacketIllustration size={110} />
          <h3>Your AI outfits will appear here</h3>
          <p>
            Click Generate AI Recommendations to create outfits
            using your wardrobe and StyleSync AI model.
          </p>
        </div>
      )}

      {generating && (
        <div className="recommendation-empty">
          <SparklesIcon size={44} className="spin" />
          <h3>Creating your outfits...</h3>
          <p>
            CLIP is extracting clothing features and the ranking
            model is evaluating outfit compatibility.
          </p>
        </div>
      )}

      <div className="recommendation-grid">
        {outfits.map((outfit, index) => {
          const alreadySaved = isSaved(outfit);
          const isSaving = savingId === outfit.id;

          const feedback = feedbacks[outfit.key] || {
            rating: 0,
            reasons: [],
            comment: ""
          };

          const isFeedbackSaving =
            feedbackSaving === outfit.key;

          return (
            <div
              className="recommendation-card"
              key={outfit.key}
            >
              <div className="recommendation-image">
                <span>OUTFIT {index + 1}</span>

                <div className="ai-outfit-images">
                  {outfit.items.map((item) => (
                    item.image ? (
                      <img
                        key={item.id}
                        src={item.image}
                        alt={item.name}
                        title={item.name}
                      />
                    ) : (
                      <span key={item.id}><ShirtIcon size={32} /></span>
                    )
                  ))}
                </div>
              </div>

              <div className="recommendation-info">
                <div className="recommendation-meta">
                  <span>{outfit.style}</span>
                  <strong>{outfit.score} Match</strong>
                </div>

                <h3>{outfit.name}</h3>
                <p>Perfect for: {outfit.activity}</p>

                <div className="recommended-items">
                  {outfit.items.map((item) => (
                    <span key={item.id}>
                      {item.name} ({item.category})
                    </span>
                  ))}
                </div>

                <button
                  className="save-outfit-button"
                  onClick={() => handleSave(outfit)}
                  disabled={alreadySaved || savingId !== null}
                >
                  {alreadySaved
                    ? <><CheckIcon size={16} /> Saved</>
                    : isSaving
                      ? "Saving..."
                      : <><HeartIcon size={16} /> Save Outfit</>}
                </button>

                <div className="feedback-panel">
                  <h4>Rate This Outfit</h4>

                  <p className="feedback-description">
                    How well does this outfit match your style?
                  </p>

                  <div className="feedback-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={
                          star <= feedback.rating
                            ? "feedback-star active"
                            : "feedback-star"
                        }
                        onClick={() =>
                          updateFeedback(outfit.key, "rating", star)
                        }
                        aria-label={`Rate ${star} out of 5`}
                      >
                        <StarIcon size={24} filled={star <= feedback.rating} />
                      </button>
                    ))}
                  </div>

                  <h4>Why did you choose this rating?</h4>

                  <div className="feedback-reasons">
                    {feedbackReasons.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        className={
                          feedback.reasons.includes(reason)
                            ? "feedback-reason selected"
                            : "feedback-reason"
                        }
                        onClick={() =>
                          toggleReason(outfit.key, reason)
                        }
                      >
                        {reason}
                      </button>
                    ))}
                  </div>

                  <label
                    className="feedback-comment-label"
                    htmlFor={`feedback-comment-${outfit.key}`}
                  >
                    Additional comments
                  </label>

                  <textarea
                    id={`feedback-comment-${outfit.key}`}
                    className="feedback-comment"
                    placeholder="Tell us what you think about this outfit..."
                    maxLength={500}
                    value={feedback.comment}
                    onChange={(event) =>
                      updateFeedback(
                        outfit.key,
                        "comment",
                        event.target.value
                      )
                    }
                    rows={3}
                  />

                  <span className="feedback-character-count">
                    {feedback.comment.length}/500 characters
                  </span>

                  <button
                    type="button"
                    className="submit-feedback-button"
                    onClick={() => handleFeedbackSubmit(outfit.key)}
                    disabled={
                      feedback.rating === 0 ||
                      isFeedbackSaving ||
                      feedbackLoading
                    }
                  >
                    {isFeedbackSaving
                      ? "Saving Feedback..."
                      : "Submit Feedback"}
                  </button>

                  {feedback.rating > 0 && (
                    <button
                      type="button"
                      className="delete-feedback-button"
                      onClick={() => handleFeedbackDelete(outfit.key)}
                      disabled={isFeedbackSaving}
                    >
                      Remove Feedback
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <footer className="page-footer">Made with <HeartIcon size={13} /> by StyleSync</footer>
    </div>
  );
}

export default Recommendations;
