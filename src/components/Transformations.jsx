import { useEffect, useMemo, useRef, useState } from "react";
import { transformations } from "./data.js";
import { fetchVisibleTransformations } from "../lib/transformations.js";

const FALLBACK_ITEMS = transformations.map((item) => ({
  id: String(item.id),
  imageUrl: `assets/${item.image}`,
}));

const isAbsoluteUrl = (value) =>
  /^(https?:)?\/\//.test(value) || value.startsWith("data:");

const resolveImageUrl = (imageUrl, baseUrl) => {
  const trimmed = imageUrl.trim();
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

const MIN_MARQUEE_ITEMS = Number(import.meta.env.VITE_MIN_MARQUEE_ITEMS || 10);
const CARD_WIDTH = 240;
const CARD_GAP = 24;

const preloadImages = (urls) =>
  Promise.all(
    urls.map(
      (url) =>
        new Promise((resolve) => {
          const image = new Image();
          image.onload = resolve;
          image.onerror = resolve;
          image.src = url;
        })
    )
  );

const expandForMarquee = (items, minimumCount) => {
  if (items.length === 0) {
    return [];
  }

  const targetCount = Math.max(minimumCount, items.length);
  const expanded = [];

  while (expanded.length < targetCount) {
    expanded.push(...items);
  }

  return expanded.slice(0, targetCount);
};

export default function Transformations() {
  const baseUrl = import.meta.env.BASE_URL;
  const stripRef = useRef(null);
  const [firestoreItems, setFirestoreItems] = useState([]);
  const [hasLoadedFirestore, setHasLoadedFirestore] = useState(false);
  const [requiredItemCount, setRequiredItemCount] = useState(MIN_MARQUEE_ITEMS);

  useEffect(() => {
    let isMounted = true;

    const loadTransformations = async () => {
      try {
        const items = await fetchVisibleTransformations();
        const imageUrls = items.map((item) => resolveImageUrl(item.imageUrl, baseUrl));
        await preloadImages(imageUrls);

        if (isMounted) {
          setFirestoreItems(items);
        }
      } catch (error) {
        console.error("Unable to load Firestore transformations.", error);
      } finally {
        if (isMounted) {
          setHasLoadedFirestore(true);
        }
      }
    };

    loadTransformations();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const stripElement = stripRef.current;
    if (!stripElement) {
      return undefined;
    }

    const updateRequiredItems = () => {
      const stripWidth = stripElement.clientWidth;
      if (!stripWidth) {
        return;
      }

      const minimumForViewport =
        Math.ceil((stripWidth + CARD_GAP) / (CARD_WIDTH + CARD_GAP)) + 1;

      setRequiredItemCount(Math.max(MIN_MARQUEE_ITEMS, minimumForViewport));
    };

    updateRequiredItems();

    const observer = new ResizeObserver(updateRequiredItems);
    observer.observe(stripElement);
    window.addEventListener("resize", updateRequiredItems);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateRequiredItems);
    };
  }, []);

  const marqueeItems = firestoreItems.length > 0 ? firestoreItems : FALLBACK_ITEMS;
  const trackItems = useMemo(() => {
    const expanded = expandForMarquee(marqueeItems, requiredItemCount);
    return [...expanded, ...expanded];
  }, [marqueeItems, requiredItemCount]);

  return (
    <section className="transformations" id="transformations">
      <div className="container section-head">
        <p className="eyebrow">Real results</p>
        <h2>
          300+ lives <span>transformed</span>
        </h2>
        <p className="section-subhead">
          Showing marquee transformations from Firestore where
          <code> visible_on_top </code>is true.
          {!hasLoadedFirestore ? " Loading..." : ""}
        </p>
        <p className="transform-page-link">
          <a className="btn btn-ghost btn-small" href={`${baseUrl}transformations`}>
            View All Transformations
          </a>
        </p>
      </div>
      <div
        ref={stripRef}
        className="transform-strip"
        aria-label="Transformation gallery"
      >
        <div className="transform-track">
          {trackItems.map((item, index) => (
            <article className="transform-card" key={`${item.id}-${index}`}>
              <img
                src={resolveImageUrl(item.imageUrl, baseUrl)}
                alt={`Transformation result ${index + 1}`}
                loading="eager"
              />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
