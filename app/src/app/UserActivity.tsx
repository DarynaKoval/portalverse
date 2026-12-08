import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiRequest, formatDate } from "./api";
import { getFanArtImageUrl } from "./fan-art";
import { getMany, type Episode } from "./rick-and-morty";
import { Frame } from "./ui";

export interface PublicUser {
  id: number;
  name: string;
  isAdmin: boolean;
  hasAvatar: boolean;
  fanArts: { id: number; name: string }[];
  comments: { id: number; episodeId: number; text: string; createdAt: string }[];
  ratings: { episodeId: number; value: number }[];
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="stars" aria-label={`${value} of 5 stars`}>
      {"★".repeat(value)}
      <span className="stars-empty">{"★".repeat(5 - value)}</span>
    </span>
  );
}

// Fan art, episode ratings and comments of one user (used on public and own profile).
export function UserActivity({
  user,
  showFanArt = true,
}: {
  user: PublicUser;
  showFanArt?: boolean;
}) {
  const [episodes, setEpisodes] = useState<Record<number, Episode>>({});

  // Episode names for ratings and comments (we store only episode ids).
  useEffect(() => {
    const ids = [
      ...new Set([
        ...user.ratings.map((rating) => rating.episodeId),
        ...user.comments.map((comment) => comment.episodeId),
      ]),
    ];
    if (!ids.length) return;
    const controller = new AbortController();
    getMany<Episode>("episode", ids, controller.signal)
      .then((list) => setEpisodes(Object.fromEntries(list.map((item) => [item.id, item]))))
      .catch(() => undefined);
    return () => controller.abort();
  }, [user.id, user.ratings.length, user.comments.length]);

  const episodeLabel = (id: number) =>
    episodes[id] ? `${episodes[id].episode} · ${episodes[id].name}` : `Episode #${id}`;

  return (
    <div className="user-activity">
      {showFanArt && (
        <section>
          <h2>Fan art ({user.fanArts.length})</h2>
          {user.fanArts.length ? (
            <div className="profile-art-grid">
              {user.fanArts.map((art) => (
                <Frame key={art.id} className="profile-art-card">
                  <img src={getFanArtImageUrl(art.id)} alt={art.name} loading="lazy" />
                  <div>
                    <span>{art.name}</span>
                  </div>
                </Frame>
              ))}
            </div>
          ) : (
            <p className="activity-empty">No fan art yet.</p>
          )}
        </section>
      )}

      <section>
        <h2>Episode ratings ({user.ratings.length})</h2>
        {user.ratings.length ? (
          <ul className="activity-list">
            {user.ratings.map((rating) => (
              <li key={rating.episodeId}>
                <Link to={`/episodes?id=${rating.episodeId}`}>{episodeLabel(rating.episodeId)}</Link>
                <Stars value={rating.value} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="activity-empty">No ratings yet.</p>
        )}
      </section>

      <section>
        <h2>Comments ({user.comments.length})</h2>
        {user.comments.length ? (
          <ul className="activity-list activity-comments">
            {user.comments.map((comment) => (
              <li key={comment.id}>
                <div>
                  <Link to={`/episodes?id=${comment.episodeId}`}>
                    {episodeLabel(comment.episodeId)}
                  </Link>
                  <time>{formatDate(comment.createdAt)}</time>
                </div>
                <p>{comment.text}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="activity-empty">No comments yet.</p>
        )}
      </section>
    </div>
  );
}

export function loadPublicUser(id: number) {
  return apiRequest<PublicUser>(`/users/${id}`);
}
