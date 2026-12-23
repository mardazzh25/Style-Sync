import { useState } from "react";
import "./App.css";
import {
  HomeIcon, ShirtIcon, SparklesIcon, HeartIcon, SlidersIcon,
  SunIcon, BellIcon, ArrowRightIcon, LogOutIcon, LookIllustration
} from "./components/Icons";

import Wardrobe from "./pages/Wardrobe";
import Recommendations from "./pages/Recommendations";
import SavedOutfits from "./pages/SavedOutfits";
import Preferences from "./pages/Preferences";

import AuthPage from "./pages/AuthPage";

import { OutfitProvider } from "./context/OutfitContext";
import { useAuth } from "./context/AuthContext";

function App() {
  const { isAuthenticated, username, logout } = useAuth();

  const [activePage, setActivePage] = useState("dashboard");

  function handleNavigation(page) {
    setActivePage(page);
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <OutfitProvider>
      <div className="app-container">

        {/* SIDEBAR */}
        <aside className="sidebar">

          <h2 className="logo">
            Style<span>Sync.</span>
          </h2>

          <p className="menu-label">MENU</p>

          <nav>
            <a
              className={
                activePage === "dashboard"
                  ? "nav-link active"
                  : "nav-link"
              }
              href="#dashboard"
              onClick={() => handleNavigation("dashboard")}
            >
              <HomeIcon size={19} />
              Dashboard
            </a>

            <a
              className={
                activePage === "wardrobe"
                  ? "nav-link active"
                  : "nav-link"
              }
              href="#wardrobe"
              onClick={() => handleNavigation("wardrobe")}
            >
              <ShirtIcon size={19} />
              My Wardrobe
            </a>

            <a
              className={
                activePage === "recommendations"
                  ? "nav-link active"
                  : "nav-link"
              }
              href="#recommendations"
              onClick={() => handleNavigation("recommendations")}
            >
              <SparklesIcon size={19} />
              Recommendations
            </a>

            <a
              className={
                activePage === "saved"
                  ? "nav-link active"
                  : "nav-link"
              }
              href="#saved"
              onClick={() => handleNavigation("saved")}
            >
              <HeartIcon size={19} />
              Saved Outfits
            </a>

            {/* PREFERENCES NAVIGATION */}
            <a
              className={
                activePage === "preferences"
                  ? "nav-link active"
                  : "nav-link"
              }
              href="#preferences"
              onClick={() => handleNavigation("preferences")}
            >
              <SlidersIcon size={19} />
              Preferences
            </a>

          </nav>

          {/* SIDEBAR BOTTOM */}
          <div className="sidebar-bottom">

            <div className="profile">
              <div className="avatar">
                {username?.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{username}</strong>
                <small>Fashion Lover</small>
              </div>
            </div>

            <button
              className="logout-button"
              onClick={logout}
            >
              <LogOutIcon size={17} />
              <span>Logout</span>
            </button>

          </div>

        </aside>

        {/* MAIN CONTENT */}
        <main className="main-content">

          {/* DASHBOARD */}
          {activePage === "dashboard" && (
            <>
              <header className="topbar">

                <div>
                  <span className="date">
                    STYLE YOUR DAY
                  </span>

                  <h1>
                    Good Morning!
                    <SunIcon size={26} />
                  </h1>

                  <p>
                    Let's find something beautiful to wear today.
                  </p>
                </div>

                <div className="topbar-right">
                  <span className="notification">
                    <BellIcon size={19} />
                  </span>

                  <div className="avatar">
                    {username?.charAt(0).toUpperCase()}
                  </div>
                </div>

              </header>

              {/* OUTFIT OF THE DAY */}
              <section className="outfit-section">

                <div className="section-heading">
                  <div>
                    <span className="eyebrow">
                      YOUR DAILY INSPIRATION
                    </span>

                    <h2>Outfit of the Day</h2>
                  </div>

                  <span className="date-tag">
                    <SparklesIcon size={14} />
                    Today's Pick
                  </span>
                </div>

                <div className="outfit-card">

                  <div className="outfit-image">
                    <span className="image-label">
                      TODAY'S LOOK
                    </span>

                    <LookIllustration size={170} />
                  </div>

                  <div className="outfit-info">

                    <span className="tag">
                      CASUAL STYLE
                    </span>

                    <h2>Effortlessly Elegant</h2>

                    <p>
                      A simple combination for your everyday
                      activities. Comfortable, stylish, and timeless.
                    </p>

                    <div className="outfit-items">
                      <span><i className="dot" style={{ background: "#fff" }} />White Shirt</span>
                      <span><i className="dot" style={{ background: "#cdb79a" }} />Beige Pants</span>
                      <span><i className="dot" style={{ background: "#e6e1d8" }} />Sneakers</span>
                    </div>

                    <button
                      className="primary-button"
                      onClick={() => handleNavigation("recommendations")}
                    >
                      Explore Outfit
                      <ArrowRightIcon size={16} />
                    </button>

                  </div>
                </div>

              </section>

              {/* STATISTICS */}
              <section className="stats-section">

                <div className="section-heading">
                  <div>
                    <span className="eyebrow">
                      YOUR COLLECTION
                    </span>

                    <h2>Wardrobe Overview</h2>
                  </div>
                </div>

                <div className="stats-grid">

                  <div className="stat-card">
                    <span className="stat-icon"><ShirtIcon size={20} /></span>
                    <p>Total Clothing Items</p>
                    <h2>12</h2>
                    <small>Items in your wardrobe</small>
                  </div>

                  <div className="stat-card">
                    <span className="stat-icon"><HeartIcon size={20} /></span>
                    <p>Saved Outfits</p>
                    <h2>5</h2>
                    <small>Your favorite combinations</small>
                  </div>

                  <div className="stat-card">
                    <span className="stat-icon"><SparklesIcon size={20} /></span>
                    <p>Favorite Style</p>
                    <h2>Casual</h2>
                    <small>Your preferred fashion style</small>
                  </div>

                </div>

              </section>

              {/* STYLE PREFERENCES PREVIEW */}
              <section className="preferences-section">

                <div className="section-heading">
                  <div>
                    <span className="eyebrow">
                      MAKE IT YOUR STYLE
                    </span>

                    <h2>Your Style Preferences</h2>
                  </div>
                </div>

                <div className="preference-card">

                  <h3>Manage Your Preferences</h3>

                  <p>
                    Customize your fashion style, favorite colors,
                    and daily activities.
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => handleNavigation("preferences")}
                  >
                    Manage Preferences
                    <ArrowRightIcon size={16} />
                  </button>

                </div>

              </section>

              <footer>
                <span className="page-footer">Made with <HeartIcon size={13} /> by StyleSync</span>
              </footer>

            </>
          )}

          {/* WARDROBE */}
          {activePage === "wardrobe" && (
            <Wardrobe />
          )}

          {/* RECOMMENDATIONS */}
          {activePage === "recommendations" && (
            <Recommendations />
          )}

          {/* SAVED OUTFITS */}
          {activePage === "saved" && (
            <SavedOutfits />
          )}

          {/* PREFERENCES */}
          {activePage === "preferences" && (
            <Preferences />
          )}

        </main>

      </div>
    </OutfitProvider>
  );
}

export default App;
