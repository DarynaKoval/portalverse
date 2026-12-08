import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { CharacterCard, Icon, PageTitle } from "../../app/ui";
import { getPage, type Character } from "../../app/rick-and-morty";

export default function Characters() {
  const [searchParams] = useSearchParams();
  const initialName = searchParams.get("name") ?? "";
  const [search, setSearch] = useState(initialName); // what the user is typing
  const [query, setQuery] = useState(initialName); // what we actually send (after a pause)
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0); // "Try again" reloads the same page
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Wait until the user stops typing, then start a new search from page 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Load one page; page 1 replaces the list, next pages are appended to it.
  useEffect(() => {
    const controller = new AbortController();
    const filters: Record<string, string> = {};
    if (query) filters.name = query;
    if (status) filters.status = status;

    setLoading(true);
    setError("");

    getPage<Character>("character", page, filters, controller.signal)
      .then((data) => {
        setCharacters((current) => {
          if (page === 1) return data.results;
          const known = new Set(current.map((person) => person.id));
          return [...current, ...data.results.filter((person) => !known.has(person.id))];
        });
        setCount(data.info.count);
        setHasMore(page < data.info.pages);
      })
      .catch((reason) => {
        if (reason.name !== "AbortError")
          setError("Unable to load characters. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [query, status, page, retry]);

  // Infinite scroll: when the marker under the grid becomes visible, load the next page.
  // While a request is running (loading) no new one is started.
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || loading || !hasMore || error) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setPage((value) => value + 1);
      },
      { rootMargin: "400px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loading, hasMore, error, characters.length]);

  const updateStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  const firstLoad = loading && page === 1;

  return (
    <section className="page-section">
      <PageTitle
        eyebrow="CHARACTER DATABASE"
        title="CHARACTERS"
        copy="Explore the people, creatures, and strange lifeforms documented across the multiverse."
      />
      <div className="filter-bar">
        <label>
          <Icon name="search" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search characters..."
          />
        </label>
        <div>
          {[
            ["", "All"],
            ["Alive", "Alive"],
            ["Dead", "Dead"],
            ["unknown", "Unknown"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={status === value ? "active" : ""}
              onClick={() => updateStatus(value)}
              disabled={loading}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="api-count">
        {firstLoad
          ? "Searching the multiverse…"
          : `Showing ${characters.length} of ${count.toLocaleString()} characters`}
      </p>

      {firstLoad ? (
        <div className="empty-state">LOADING CHARACTER RECORDS...</div>
      ) : characters.length ? (
        <div className="characters-grid">
          {characters.map((person) => (
            <CharacterCard key={person.id} person={person} />
          ))}
        </div>
      ) : error ? null : (
        <div className="empty-state">NO CHARACTERS FOUND</div>
      )}

      <div ref={sentinelRef} className="scroll-sentinel" aria-hidden="true" />

      {loading && page > 1 && (
        <div className="scroll-status" role="status">
          <span className="loading-indicator" /> LOADING MORE CHARACTERS...
        </div>
      )}
      {error && (
        <div className="scroll-status" role="alert">
          {error}
          <button className="outline-button" onClick={() => setRetry((value) => value + 1)}>
            Try again
          </button>
        </div>
      )}
      {!loading && !error && !hasMore && characters.length > 0 && (
        <div className="scroll-status">ALL {count.toLocaleString()} CHARACTERS LOADED</div>
      )}
    </section>
  );
}
