import { useEffect, useMemo, useState } from "react";
import { transformations as fallbackTransformations } from "./components/data.js";
import { fetchAllTransformations } from "./lib/transformations.js";

const isAbsoluteUrl = (value) =>
  /^(https?:)?\/\//.test(value) || value.startsWith("data:");

const resolveImageUrl = (imageUrl, baseUrl) => {
  const trimmed = String(imageUrl || "").trim();
  if (!trimmed) {
    return "";
  }

  if (isAbsoluteUrl(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return `${baseUrl}${trimmed.slice(1)}`;
  }

  return `${baseUrl}${trimmed}`;
};

const FALLBACK_ITEMS = fallbackTransformations.map((item) => ({
  id: `fallback-${item.id}`,
  imageUrl: `assets/${item.image}`,
  writeup: "",
  visibleOnTop: false,
}));

export default function TransformationsPage() {
  const baseUrl = import.meta.env.BASE_URL;
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadTransformations = async () => {
      try {
        const firestoreItems = await fetchAllTransformations();
        if (!isMounted) {
          return;
        }

        if (firestoreItems.length > 0) {
          setItems(firestoreItems);
        } else {
          setItems(FALLBACK_ITEMS);
        }
      } catch (error) {
        console.error("Unable to load transformations page data.", error);
        if (isMounted) {
          setItems(FALLBACK_ITEMS);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadTransformations();

    return () => {
      isMounted = false;
    };
  }, []);

  const displayItems = useMemo(
    () => (items.length > 0 ? items : FALLBACK_ITEMS),
    [items]
  );

  return (
    <main className="transformations-page">
      <div className="container">
        <header className="transformations-page-head">
          <a className="btn btn-ghost btn-small" href={`${baseUrl}`}>
            Back to Home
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
                <h2>User&apos;s experience in there own words</h2>
                <p>
                  {item.writeup ||
                    "Transformation details will be updated soon. Check back for this user's complete experience."}
                </p>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
