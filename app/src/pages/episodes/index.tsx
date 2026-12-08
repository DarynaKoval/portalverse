import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { Frame, Icon, PageTitle } from "../../app/ui";
import { apiRequest, formatDate, userAvatarUrl } from "../../app/api";
import { useSession } from "../../app/session";
import { Stars } from "../../app/UserActivity";
import {
  characterImage,
  getMany,
  getPage,
  idFromUrl,
  type Character,
  type Episode,
} from "../../app/rick-and-morty";

const PER_PAGE = 20; // the API returns 20 episodes per page

interface RatingSummary {
  average: number;
  count: number;
}

interface EpisodeComment {
  id: number;
  text: string;
  createdAt: string;
  user: { id: number; name: string; hasAvatar: boolean };
}

interface CommentsPage {
  items: EpisodeComment[];
  page: number;
  pages: number;
  total: number;
}

function castIds(episode: Episode): number[] {
  return episode.characters
    .map(idFromUrl)
    .filter((id): id is number => id !== null);
}

export default function Episodes() {
  const [searchParams] = useSearchParams();
  const focusId = Number(searchParams.get("id")) || null; // /episodes?id=51

  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [page, setPage] = useState(focusId ? Math.ceil(focusId / PER_PAGE) : 1);
  const [pages, setPages] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<number | null>(focusId);
  const [cast, setCast] = useState<Character[]>([]);
  const [castLoading, setCastLoading] = useState(false);
  const [castError, setCastError] = useState("");
  const [castRetry, setCastRetry] = useState(0);
  const [ratings, setRatings] = useState<Record<number, RatingSummary>>({});
  const openRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    getPage<Episode>("episode", page, {}, controller.signal)
      .then((data) => {
        setEpisodes(data.results);
        setPages(data.info.pages);
        setCount(data.info.count);
      })
      .catch((reason) => {
        if (reason.name !== "AbortError")
          setError("Unable to load episodes. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page]);

  // Full cast (names) of the opened episode, loaded in one request.
  const openEpisode = episodes.find((episode) => episode.id === openId);
  useEffect(() => {
    if (!openEpisode) return;
    const controller = new AbortController();
    setCast([]);
    setCastError("");
    setCastLoading(true);

    getMany<Character>("character", castIds(openEpisode).slice(0, 50), controller.signal)
      .then(setCast)
      .catch((reason) => {
        if (reason.name !== "AbortError")
          setCastError(reason instanceof Error ? reason.message : "Could not load the cast.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setCastLoading(false);
      });

    return () => controller.abort();
  }, [openEpisode?.id, castRetry]);

  // Average stars for all episodes on this page (one request).
  useEffect(() => {
    if (!episodes.length) return;
    apiRequest<Record<number, RatingSummary>>(
      `/episodes/ratings?ids=${episodes.map((episode) => episode.id).join(",")}`,
    )
      .then(setRatings)
      .catch(() => setRatings({}));
  }, [episodes]);

  // Coming from the home page (?id=...): scroll to the opened episode.
  useEffect(() => {
    if (!loading && focusId && openRef.current)
      openRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [loading, focusId]);

  return (
    <section className="page-section">
      <PageTitle
        eyebrow="TRANSMISSION ARCHIVE"
        title="EPISODES"
        copy="Browse every episode of Rick and Morty, with original air dates and the characters who appear in them."
      />
      <div className="episode-toolbar">
        <span>{count} episodes indexed</span>
        <span>CLICK AN EPISODE TO SEE ITS CAST</span>
      </div>
      {loading ? (
        <div className="empty-state">LOADING EPISODES...</div>
      ) : error ? (
        <div className="empty-state">{error}</div>
      ) : (
        <div className="episodes-list">
          {episodes.map((episode) => {
            const ids = castIds(episode);
            const isOpen = openId === episode.id;
            return (
              <div key={episode.id} ref={isOpen ? openRef : undefined}>
                <Frame className={`episode-row ${isOpen ? "open" : ""}`}>
                  <div className="episode-number">
                    {String(episode.id).padStart(2, "0")}
                  </div>
                  <div className="episode-collage" aria-hidden="true">
                    {ids.slice(0, 4).map((id) => (
                      <img key={id} src={characterImage(id)} alt="" loading="lazy" />
                    ))}
                  </div>
                  <div className="episode-details">
                    <span>
                      {episode.episode} // {episode.air_date}
                    </span>
                    <h2>{episode.name}</h2>
                    <p>{episode.characters.length} characters appear in this episode</p>
                    {ratings[episode.id] && (
                      <p className="episode-rating">
                        <Stars value={Math.round(ratings[episode.id].average)} />{" "}
                        {ratings[episode.id].average} · {ratings[episode.id].count} votes
                      </p>
                    )}
                  </div>
                  <div className="episode-action">
                    <span>{episode.episode}</span>
                    <button
                      onClick={() => setOpenId(isOpen ? null : episode.id)}
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? "Hide" : "Show"} cast of ${episode.name}`}
                    >
                      <Icon name="arrow" />
                    </button>
                  </div>
                </Frame>
                {isOpen && (
                  <div className="episode-cast">
                    <h3 className="cast-title">Characters in this episode</h3>
                    {castLoading ? (
                      <div className="empty-state">LOADING CAST...</div>
                    ) : castError ? (
                      <div className="scroll-status" role="alert">
                        {castError}
                        <button className="outline-button" onClick={() => setCastRetry((value) => value + 1)}>
                          Try again
                        </button>
                      </div>
                    ) : (
                      <div className="residents-grid">
                        {cast.map((person) => (
                          <Link
                            key={person.id}
                            className="resident"
                            to={`/characters?name=${encodeURIComponent(person.name)}`}
                            title={`${person.name} — ${person.species}`}
                          >
                            <img src={person.image} alt="" loading="lazy" />
                            <span>{person.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                    <EpisodeExtras
                      episodeId={episode.id}
                      onRated={(summary) =>
                        setRatings((current) => ({ ...current, [episode.id]: summary }))
                      }
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {pages > 1 && (
        <div className="api-pagination">
          <button disabled={page === 1 || loading} onClick={() => setPage((value) => value - 1)}>
            Previous
          </button>
          <span>
            Page {page} of {pages}
          </span>
          <button disabled={page === pages || loading} onClick={() => setPage((value) => value + 1)}>
            Next
          </button>
        </div>
      )}
    </section>
  );
}

// Rating (1-5 stars) and comments of one episode. Comments are loaded in
// portions of 5: "Show more" sends ?page=2, ?page=3 ... to our API.
function EpisodeExtras({
  episodeId,
  onRated,
}: {
  episodeId: number;
  onRated: (summary: RatingSummary) => void;
}) {
  const user = useSession();
  const [myRating, setMyRating] = useState<number | null>(null);
  const [hover, setHover] = useState(0);
  const [comments, setComments] = useState<EpisodeComment[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    apiRequest<{ value: number | null }>(`/episodes/${episodeId}/rating/me`, {}, true)
      .then((result) => setMyRating(result.value))
      .catch(() => setMyRating(null));
  }, [episodeId, user?.id]);

  const loadComments = async (nextPage: number) => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest<CommentsPage>(
        `/episodes/${episodeId}/comments?page=${nextPage}`,
      );
      setComments((current) => {
        if (nextPage === 1) return result.items;
        const known = new Set(current.map((comment) => comment.id));
        return [...current, ...result.items.filter((comment) => !known.has(comment.id))];
      });
      setPage(result.page);
      setPages(result.pages);
      setTotal(result.total);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load comments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadComments(1);
  }, [episodeId]);

  const rate = async (value: number) => {
    try {
      setError("");
      const result = await apiRequest<RatingSummary & { value: number }>(
        `/episodes/${episodeId}/rating`,
        { method: "PUT", body: JSON.stringify({ value }) },
        true,
      );
      setMyRating(result.value);
      onRated({ average: result.average, count: result.count });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save rating.");
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      const created = await apiRequest<EpisodeComment>(
        `/episodes/${episodeId}/comments`,
        { method: "POST", body: JSON.stringify({ text: text.trim() }) },
        true,
      );
      setComments((current) => [created, ...current]);
      setTotal((value) => value + 1);
      setText("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not post comment.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await apiRequest(`/episodes/comments/${id}`, { method: "DELETE" }, true);
      setComments((current) => current.filter((comment) => comment.id !== id));
      setTotal((value) => value - 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete comment.");
    }
  };

  return (
    <div className="episode-extras">
      <div className="rating-box">
        <h3>Your rating</h3>
        {user ? (
          <div className="rating-input" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className={(hover || myRating || 0) >= value ? "on" : ""}
                onMouseEnter={() => setHover(value)}
                onFocus={() => setHover(value)}
                onBlur={() => setHover(0)}
                onClick={() => void rate(value)}
                aria-label={`Rate ${value} of 5`}
                aria-pressed={myRating === value}
              >
                ★
              </button>
            ))}
          </div>
        ) : (
          <p className="activity-empty">
            <Link to="/login">Log in</Link> to rate and comment.
          </p>
        )}
      </div>

      <div className="comments-box">
        <h3>Comments ({total})</h3>
        {user && (
          <form className="comment-form" onSubmit={submit}>
            <label htmlFor={`comment-${episodeId}`} className="visually-hidden">
              Your comment
            </label>
            <textarea
              id={`comment-${episodeId}`}
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={500}
              rows={2}
              placeholder="What did you think of this episode?"
            />
            <button className="cta" type="submit" disabled={busy || !text.trim()}>
              Post
            </button>
          </form>
        )}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <ul className="comment-list">
          {comments.map((comment) => {
            const avatar = userAvatarUrl(comment.user.id, comment.user.hasAvatar);
            return (
              <li key={comment.id}>
                <Link className="comment-avatar" to={`/users/${comment.user.id}`} aria-hidden="true" tabIndex={-1}>
                  {avatar ? <img src={avatar} alt="" /> : comment.user.name.slice(0, 1).toUpperCase()}
                </Link>
                <div>
                  <div className="comment-meta">
                    <Link to={`/users/${comment.user.id}`}>@{comment.user.name}</Link>
                    <time>{formatDate(comment.createdAt)}</time>
                    {user && (user.id === comment.user.id || user.isAdmin) && (
                      <button onClick={() => void remove(comment.id)}>Delete</button>
                    )}
                  </div>
                  <p>{comment.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
        {!loading && comments.length === 0 && <p className="activity-empty">No comments yet. Be the first!</p>}
        {page < pages && (
          <button className="outline-button" disabled={loading} onClick={() => void loadComments(page + 1)}>
            {loading ? "Loading…" : "Show more comments"}
          </button>
        )}
      </div>
    </div>
  );
}
