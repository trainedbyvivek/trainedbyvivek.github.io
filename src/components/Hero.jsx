import { useEffect, useMemo, useState } from "react";
import { fetchHeroSectionContent } from "../lib/heroSection.js";

const FALLBACK_IMAGE_PATH = "assets/hero.jpg";
const FALLBACK_WRITEUP =
  "Vivek went from fat to toned and muscular. Now he helps 300–400+ clients build strength, lose fat, and keep it off with structured training and nutrition.";

const isAbsoluteUrl = (value) =>
  /^(https?:)?\/\//.test(value) || value.startsWith("data:");

const resolveImageUrl = (imageUrl, baseUrl) => {
  if (typeof imageUrl !== "string") {
    return "";
  }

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

const preloadImage = (url) =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });

export default function Hero() {
  const baseUrl = import.meta.env.BASE_URL;
  const fallbackImageUrl = `${baseUrl}${FALLBACK_IMAGE_PATH}`;
  const [heroImageUrl, setHeroImageUrl] = useState(fallbackImageUrl);
  const [heroWriteup, setHeroWriteup] = useState(FALLBACK_WRITEUP);

  useEffect(() => {
    let isMounted = true;

    const loadHeroContent = async () => {
      try {
        const heroContent = await fetchHeroSectionContent();
        if (!heroContent || !isMounted) {
          return;
        }

        if (heroContent.writeup) {
          setHeroWriteup(heroContent.writeup);
        }

        if (heroContent.imageUrl) {
          const resolvedImageUrl = resolveImageUrl(heroContent.imageUrl, baseUrl);
          if (resolvedImageUrl) {
            const hasLoaded = await preloadImage(resolvedImageUrl);
            if (hasLoaded && isMounted) {
              setHeroImageUrl(resolvedImageUrl);
            }
          }
        }
      } catch (error) {
        console.error("Unable to load hero content from Firestore.", error);
      }
    };

    loadHeroContent();

    return () => {
      isMounted = false;
    };
  }, [baseUrl]);

  const displayWriteup = useMemo(
    () => heroWriteup || FALLBACK_WRITEUP,
    [heroWriteup]
  );

  return (
    <section className="hero" id="about">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Transform your body, transform your life</p>
          <h1>
            Your transformation starts with <span>trainedbyvivek</span>
          </h1>
          <p className="subhead">{displayWriteup}</p>
          <div className="hero-actions">
            <a className="btn" href="#contact">
              Start Your Journey
            </a>
            <a className="btn btn-ghost" href="#transformations">
              See Results
            </a>
          </div>
          <div className="hero-stats">
            <div>
              <span className="stat">300–400+</span>
              <span className="label">Clients transformed</span>
            </div>
            <div>
              <span className="stat">12-week</span>
              <span className="label">Focused programs</span>
            </div>
            <div>
              <span className="stat">1:1</span>
              <span className="label">Coach support</span>
            </div>
          </div>
        </div>
        <div className="hero-media" aria-label="Coach Vivek">
          <img src={heroImageUrl} alt="Coach Vivek" />
        </div>
      </div>
    </section>
  );
}
