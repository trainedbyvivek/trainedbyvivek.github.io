import { fetchBlogPosts, resolveThumbnail } from "./lib/blogs.js";
import { formatDate } from "./lib/utils.js";
import { useAsyncData } from "./hooks/useAsyncData.js";

export default function BlogsPage() {
  const { data: posts, isLoading, error } = useAsyncData(fetchBlogPosts);

  return (
    <main className="blogs-page">
      <div className="container">       
        <a href="/" className="blogs-back">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M11.25 4.5L6.75 9L11.25 13.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Back
        </a>
        <div className="blogs-header">
          <p className="eyebrow">From the mind of</p>
          <h1 className="blogs-title">
            Feel Strong, <span>Live Strong</span>
          </h1>
          <p className="blogs-subtitle">
            Thoughts on fitness, mindset, and building a better life.
          </p>
        </div>

        {isLoading && (
          <div className="blogs-state">
            <p className="blogs-state-text">Loading posts…</p>
          </div>
        )}

        {!isLoading && error && (
          <div className="blogs-state">
            <p className="blogs-state-text blogs-error">Unable to load blog posts right now.</p>
          </div>
        )}

        {!isLoading && !error && (
          <ul className="blogs-list">
            {(posts || []).map((post) => {
              const thumbnail = resolveThumbnail(post);
              return (
                <li key={post.guid || post.link}>
                  <a
                    className="blog-card"
                    href={post.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <div className="blog-card-image">
                      {thumbnail ? (
                        <img src={thumbnail} alt={post.title} loading="lazy" />
                      ) : (
                        <div className="blog-card-placeholder" aria-hidden="true" />
                      )}
                    </div>
                    <div className="blog-card-body">
                      <p className="blog-card-date">{formatDate(post.pubDate)}</p>
                      <h2 className="blog-card-title">{post.title}</h2>
                      <p className="blog-card-excerpt">{post.description}</p>
                      <span className="blog-card-read">Read on Substack →</span>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
