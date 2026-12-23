
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Preferences.css";

const API_URL = "/api";

const styles = [
  "Casual",
  "Streetwear",
  "Formal",
  "Minimalist"
];

const colors = [
  "Black",
  "White",
  "Navy",
  "Beige",
  "Brown",
  "Gray",
  "Blue",
  "Green"
];

const activities = [
  "College",
  "Work",
  "Hangout",
  "Sports"
];

function Preferences() {
  const { token } = useAuth();

  const [preferences, setPreferences] = useState({
    style: "",
    favorite_color: "",
    activity: ""
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // LOAD USER PREFERENCES
  useEffect(() => {
    async function fetchPreferences() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_URL}/preferences/`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (response.status === 404) {
          setPreferences({
            style: "",
            favorite_color: "",
            activity: ""
          });
          return;
        }

        if (!response.ok) {
          throw new Error(
            "Failed to load preferences."
          );
        }

        const data = await response.json();

        setPreferences({
          style: data.style || "",
          favorite_color: data.favorite_color || "",
          activity: data.activity || ""
        });

      } catch (err) {
        setError(err.message);

      } finally {
        setLoading(false);
      }
    }

    fetchPreferences();
  }, [token]);

  // HANDLE SELECTION
  function handleChange(field, value) {
    setPreferences((previous) => ({
      ...previous,
      [field]: value
    }));

    setMessage("");
    setError("");
  }

  // SAVE PREFERENCES
  async function handleSave() {
    if (
      !preferences.style ||
      !preferences.favorite_color ||
      !preferences.activity
    ) {
      setError("Please complete all preferences.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/preferences/`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(preferences)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Failed to save preferences."
        );
      }

      setMessage("Preferences saved successfully!");

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="preferences-page">
        <p>Loading preferences...</p>
      </div>
    );
  }

  return (
    <div className="preferences-page">

      <div className="preferences-header">
        <div>
          <p className="preferences-eyebrow">
            PERSONALIZATION
          </p>

          <h1>Your Preferences</h1>

          <p>
            Tell us about your personal style
            and daily activities.
          </p>
        </div>
      </div>

      {/* STYLE SELECTION */}
      <section className="preference-section">
        <h2>Preferred Style</h2>

        <p className="section-description">
          Which fashion style do you prefer?
        </p>

        <div className="preference-options">
          {styles.map((style) => (
            <button
              key={style}
              type="button"
              className={
                preferences.style === style
                  ? "preference-option selected"
                  : "preference-option"
              }
              onClick={() =>
                handleChange("style", style)
              }
            >
              {style}
            </button>
          ))}
        </div>
      </section>

      {/* COLOR SELECTION */}
      <section className="preference-section">
        <h2>Favorite Color</h2>

        <p className="section-description">
          Choose your favorite clothing color.
        </p>

        <div className="preference-options">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              className={
                preferences.favorite_color === color
                  ? "preference-option selected"
                  : "preference-option"
              }
              onClick={() =>
                handleChange("favorite_color", color)
              }
            >
              {color}
            </button>
          ))}
        </div>
      </section>

      {/* ACTIVITY SELECTION */}
      <section className="preference-section">
        <h2>Daily Activity</h2>

        <p className="section-description">
          What activities do you usually do?
        </p>

        <div className="preference-options">
          {activities.map((activity) => (
            <button
              key={activity}
              type="button"
              className={
                preferences.activity === activity
                  ? "preference-option selected"
                  : "preference-option"
              }
              onClick={() =>
                handleChange("activity", activity)
              }
            >
              {activity}
            </button>
          ))}
        </div>
      </section>

      {/* STATUS MESSAGE */}
      {message && (
        <div className="preferences-success">
          {message}
        </div>
      )}

      {error && (
        <div className="preferences-error">
          {error}
        </div>
      )}

      {/* SAVE BUTTON */}
      <div className="preferences-actions">
        <button
          className="save-preferences-button"
          onClick={handleSave}
          disabled={saving}
        >
          {saving
            ? "Saving..."
            : "Save Preferences"}
        </button>
      </div>

    </div>
  );
}

export default Preferences;

