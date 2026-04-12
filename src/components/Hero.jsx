import { useEffect, useState } from "react";
import { fetchHeroSectionContent } from "../lib/heroSection.js";
import { config } from "../lib/config.js";
import { preloadImage, resolveImageUrl } from "../lib/utils.js";

export default function Hero() {
  const baseUrl = import.meta.env.BASE_URL;
  const fallbackImageUrl = `${baseUrl}${config.hero.fallbackImagePath}`;
  const [heroImageUrl, setHeroImageUrl] = useState(fallbackImageUrl);
  const [heroWriteup, setHeroWriteup] = useState(config.hero.fallbackWriteup);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        const heroContent = await fetchHeroSectionContent();
        if (!heroContent || !isMounted) return;
        if (heroContent.writeup) setHeroWriteup(heroContent.writeup);
        if (heroContent.imageUrl) {
          const resolved = resolveImageUrl(heroContent.imageUrl, baseUrl);
          if (resolved && await preloadImage(resolved) && isMounted) {
            setHeroImageUrl(resolved);
          }
        }
      } catch (err) {
        console.error("Unable to load hero content from Firestore.", err);
      }
    };
    load();
    return () => { isMounted = false; };
  }, [baseUrl]);

    return (
    <section className="hero" id="about">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Transform your body, transform your life</p>
          <h1>
            Your transformation starts with <span>trainedbyvivek</span>
          </h1>
          <p className="subhead">{heroWriteup}</p>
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
