import { useState } from "react";
import { transformations as fallbackTransformations } from "./components/data.js";
import { fetchAllTransformations } from "./lib/transformations.js";
import { resolveImageUrl } from "./lib/utils.js";
import { useAsyncData } from "./hooks/useAsyncData.js";

function InstagramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2"/>
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>
    </svg>
  );
}

const FALLBACK_ITEMS = fallbackTransformations.map((item) => ({
  id: `fallback-${item.id}`,
  imageUrl: `assets/${item.image}`,
  writeup: "",
  visibleOnTop: false,
}));

export default function TransformationsPage() {
  const baseUrl = import.meta.env.BASE_URL;
  const { data, isLoading } = useAsyncData(fetchAllTransformations);
  const displayItems = (data && data.length > 0) ? data : FALLBACK_ITEMS;

  return (
    <main className="transformations-page">
      <div className="container">
        <header className="transformations-page-head">
          <a href="/" className="blogs-back">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M11.25 4.5L6.75 9L11.25 13.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back
          </a>
          <h1>Transformation Stories</h1>
          <p className="section-subhead">
            Real journeys from clients. {isLoading ? "Loading transformations..." : ""}
          </p>
        </header>

        <section className="transformations-list">
          {displayItems.map((item, index) => (
            <article className="transformation-story" key={`${item.id}-${index}`}>
              <div className="transformation-story-media">
                <img
                  src={resolveImageUrl(item.imageUrl, baseUrl)}
                  alt={`Transformation ${index + 1}`}
                  loading="lazy"
                />
              </div>
              <div className="transformation-story-copy">
                <h2>In their own words</h2>
                <p>
                  {item.writeup ||
                    "Transformation details will be updated soon. Check back for this user's complete experience."}
                </p>
{(item.instagramProfile || item.instagramPost) && (
                  <div className="transformation-story-links">
                    {item.instagramProfile && (
                      <a
                        href={item.instagramProfile}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ig-icon-link"
                        aria-label="View Instagram profile"
                        title="Instagram Profile"
                      >
                        <InstagramIcon />
                        <span>Profile</span>
                      </a>
                    )}
                    {item.instagramPost && (
                      <a
                        href={item.instagramPost}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ig-icon-link"
                        aria-label="View Instagram post"
                        title="Instagram Post"
                      >
                        <InstagramIcon />
                        <span>Post</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
