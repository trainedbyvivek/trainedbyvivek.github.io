export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="brand footer-logo">
            <span className="brand-mark">trained</span>
            <span className="brand-accent">byvivek</span>
          </div>
          <p className="footer-tagline">
            Results-driven coaching for fat loss and muscle building.
          </p>
        </div>
        <div className="footer-block">
          <p className="footer-title">Contact</p>
          <div className="footer-list">
            <a href="mailto:trainedbyvivek@gmail.com">
              trainedbyvivek@gmail.com
            </a>
            <span>Online coaching worldwide</span>
            <a href="#contact">Start a consultation</a>
          </div>
        </div>
        <div className="footer-block">
          <p className="footer-title">Socials</p>
          <div className="footer-list">
            <a
              href="https://www.instagram.com/trainedbyvivek/"
              target="_blank"
              rel="noreferrer"
            >
              Instagram
            </a>
            {/* <a href="https://youtube.com/" target="_blank" rel="noreferrer">
              YouTube
            </a>
            <a href="https://facebook.com/" target="_blank" rel="noreferrer">
              Facebook
            </a> */}
          </div>
        </div>
        <div className="footer-block">
          <p className="footer-title">Explore</p>
          <div className="footer-list">
            <a href="#transformations">Transformations</a>
            <a href="#services">Services</a>
            <a href="#contact">Contact</a>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <p>(c) {year} trainedbyvivek. All rights reserved.</p>
      </div>
    </footer>
  );
}
