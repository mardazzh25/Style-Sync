
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import { useAuth } from "./AuthContext";

const OutfitContext = createContext(null);
const API_URL = "/api";

export function OutfitProvider({ children }) {
  const { token } = useAuth();

  const [savedOutfits, setSavedOutfits] = useState([]);
  const [loadingSavedOutfits, setLoadingSavedOutfits] = useState(true);
  const [savedOutfitsError, setSavedOutfitsError] = useState("");

  // Ambil data saved outfits dari backend saat user login.
  useEffect(() => {
    async function fetchSavedOutfits() {
      if (!token) {
        setSavedOutfits([]);
        setLoadingSavedOutfits(false);
        return;
      }

      setLoadingSavedOutfits(true);
      setSavedOutfitsError("");

      try {
        const response = await fetch(`${API_URL}/saved-outfits/`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail || "Failed to load saved outfits."
          );
        }

        setSavedOutfits(data);
      } catch (error) {
        setSavedOutfitsError(error.message);
      } finally {
        setLoadingSavedOutfits(false);
      }
    }

    fetchSavedOutfits();
  }, [token]);

  // Simpan outfit ke database.
  async function saveOutfit(outfit) {
    if (!token) {
      setSavedOutfitsError("Please login first.");
      return null;
    }

    setSavedOutfitsError("");

    const items = Array.isArray(outfit.items) ? outfit.items : [];

    // Hindari penyimpanan duplikat berdasarkan isi outfit.
    const alreadySaved = savedOutfits.some((item) => (
      item.name === outfit.name &&
      item.style === outfit.style &&
      item.activity === outfit.activity &&
      JSON.stringify(item.items) === JSON.stringify(items)
    ));

    if (alreadySaved) {
      setSavedOutfitsError("This outfit is already saved.");
      return null;
    }

    try {
      const response = await fetch(`${API_URL}/saved-outfits/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: outfit.name,
          style: outfit.style,
          activity: outfit.activity,
          items
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Failed to save outfit."
        );
      }

      setSavedOutfits((previous) => [data, ...previous]);
      return data;
    } catch (error) {
      setSavedOutfitsError(error.message);
      return null;
    }
  }

  // Hapus outfit dari database.
  async function removeOutfit(id) {
    if (!token) {
      setSavedOutfitsError("Please login first.");
      return;
    }

    setSavedOutfitsError("");

    try {
      const response = await fetch(
        `${API_URL}/saved-outfits/${id}`,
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
          data.detail || "Failed to remove outfit."
        );
      }

      setSavedOutfits((previous) =>
        previous.filter((item) => item.id !== id)
      );
    } catch (error) {
      setSavedOutfitsError(error.message);
    }
  }

  return (
    <OutfitContext.Provider
      value={{
        savedOutfits,
        saveOutfit,
        removeOutfit,
        loadingSavedOutfits,
        savedOutfitsError
      }}
    >
      {children}
    </OutfitContext.Provider>
  );
}

export function useOutfits() {
  return useContext(OutfitContext);
}

