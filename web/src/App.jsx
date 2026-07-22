import { useEffect, useState } from "react";

const EMPTY_FORM = {
  longUrl: ""
};

function unwrapData(payload) {
  return payload?.data ?? payload;
}

function firstValue(source, keys) {
  return keys.map((key) => source?.[key]).find(Boolean) ?? "";
}

function normalizeLink(rawLink) {
  const link = unwrapData(rawLink);
  const shortUrl = firstValue(link, ["shortUrl", "short_url", "short", "url"]);
  const longUrl = firstValue(link, ["longUrl", "originalUrl", "original_url", "destination"]);
  const code = firstValue(link, ["code", "slug", "id"]);

  return {
    id: firstValue(link, ["id", "_id", "code", "slug"]) || shortUrl || longUrl,
    shortUrl: shortUrl || (code ? `${window.location.origin}/${code}` : ""),
    longUrl,
    code,
    createdAt: firstValue(link, ["createdAt", "created_at"])
  };
}

function normalizeLinks(payload) {
  const data = unwrapData(payload);
  const links = Array.isArray(data) ? data : data?.links;

  if (!Array.isArray(links)) {
    return [];
  }

  return links.map(normalizeLink).filter((link) => link.shortUrl || link.longUrl);
}

function getErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

function App() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [shortLink, setShortLink] = useState(null);
  const [recentLinks, setRecentLinks] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingLinks, setIsLoadingLinks] = useState(true);
  const [deletingCode, setDeletingCode] = useState("");
  const [error, setError] = useState("");
  const [copyState, setCopyState] = useState("Copy");

  useEffect(() => {
    let isMounted = true;

    async function loadRecentLinks() {
      try {
        const response = await fetch("/api/links");

        if (!response.ok) {
          throw new Error("Recent links are not available yet.");
        }

        const payload = await response.json();

        if (isMounted) {
          setRecentLinks(normalizeLinks(payload).slice(0, 5));
        }
      } catch {
        if (isMounted) {
          setRecentLinks([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingLinks(false);
        }
      }
    }

    loadRecentLinks();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setCopyState("Copy");

    const longUrl = form.longUrl.trim();

    if (!longUrl) {
      setError("Paste a long URL before creating a short link.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/shorten", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          longUrl,
          originalUrl: longUrl
        })
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message = payload?.error || "Unable to shorten that URL.";
        throw new Error(message);
      }

      const nextShortLink = normalizeLink(payload);
      setShortLink(nextShortLink);
      setRecentLinks((links) => {
        const nextLinks = [nextShortLink, ...links];
        const seen = new Set();

        return nextLinks.filter((link) => {
          const key = link.shortUrl || link.longUrl;

          if (seen.has(key)) {
            return false;
          }

          seen.add(key);
          return true;
        }).slice(0, 5);
      });
      setForm(EMPTY_FORM);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function copyShortLink(url) {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("Copied");
    } catch {
      setCopyState("Select link");
    }
  }

  async function handleDelete(code) {
    if (!code) {
      return;
    }

    setError("");
    setDeletingCode(code);

    try {
      const response = await fetch(`/api/links/${code}`, {
        method: "DELETE"
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        const message = payload?.error || "Unable to delete that short link.";
        throw new Error(message);
      }

      setRecentLinks((links) => links.filter((link) => link.code !== code));
      setShortLink((currentLink) => (currentLink?.code === code ? null : currentLink));
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingCode("");
    }
  }

  return (
    <main className="page-shell">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">LinkWeb</p>
          <h1>Short links that are ready before your next tab loads.</h1>
          <p className="hero__lede">
            Turn long, messy URLs into compact links with a focused dashboard for
            copying and tracking your latest creations.
          </p>
        </div>

        <div className="shortener-card" aria-label="Create a shortened URL">
          <form className="shortener-form" onSubmit={handleSubmit}>
            <label htmlFor="long-url">Paste your long URL</label>
            <div className="input-row">
              <input
                id="long-url"
                name="longUrl"
                type="url"
                placeholder="https://example.com/products/spring-campaign?ref=newsletter"
                value={form.longUrl}
                onChange={(event) => setForm({ longUrl: event.target.value })}
                disabled={isSubmitting}
                required
              />
              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Shortening..." : "Shorten"}
              </button>
            </div>
          </form>

          {error ? (
            <p className="status status--error" role="alert">
              {error}
            </p>
          ) : null}

          {shortLink?.shortUrl ? (
            <div className="result-panel">
              <span>Your short URL</span>
              <a href={shortLink.shortUrl} target="_blank" rel="noreferrer">
                {shortLink.shortUrl}
              </a>
              <div className="action-row">
                <button type="button" onClick={() => copyShortLink(shortLink.shortUrl)}>
                  {copyState}
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => handleDelete(shortLink.code)}
                  disabled={deletingCode === shortLink.code}
                >
                  {deletingCode === shortLink.code ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          ) : (
            <p className="status">Create a link and it will appear here instantly.</p>
          )}
        </div>
      </section>

      <section className="recent-panel" aria-labelledby="recent-links-title">
        <div>
          <p className="eyebrow">Recent activity</p>
          <h2 id="recent-links-title">Latest links</h2>
        </div>

        {isLoadingLinks ? (
          <p className="status">Checking for recent links...</p>
        ) : recentLinks.length ? (
          <ul className="recent-list">
            {recentLinks.map((link) => (
              <li key={link.id} className="recent-link">
                <div>
                  <a href={link.shortUrl} target="_blank" rel="noreferrer">
                    {link.shortUrl || "Short link unavailable"}
                  </a>
                  <p>{link.longUrl || "Original URL unavailable"}</p>
                </div>
                <div className="action-row action-row--stacked">
                  {link.shortUrl ? (
                    <button type="button" onClick={() => copyShortLink(link.shortUrl)}>
                      Copy
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => handleDelete(link.code)}
                    disabled={deletingCode === link.code}
                  >
                    {deletingCode === link.code ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="status">
            No recent links to show yet. Your first shortened URL will start the list.
          </p>
        )}
      </section>
    </main>
  );
}

export default App;
