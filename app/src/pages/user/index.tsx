import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Frame, PageTitle } from "../../app/ui";
import { userAvatarUrl } from "../../app/api";
import { useSession } from "../../app/session";
import { loadPublicUser, UserActivity, type PublicUser } from "../../app/UserActivity";

// Public page of any traveler: /users/5
export default function UserPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = useSession();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setUser(null);
    setError("");
    loadPublicUser(Number(id))
      .then(setUser)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "User not found."));
  }, [id]);

  if (error) return <div className="page-section empty-state">{error}</div>;
  if (!user) return <div className="page-section empty-state">LOADING TRAVELER…</div>;

  const avatar = userAvatarUrl(user.id, user.hasAvatar);

  return (
    <section className="page-section profile-page">
      <PageTitle eyebrow="TRAVELER CARD" title={user.name.toUpperCase()} copy="Fan art, ratings and comments of this traveler." />
      <div className="profile-layout">
        <Frame className="profile-card">
          <div className="profile-avatar">
            {avatar ? (
              <img src={avatar} alt={`${user.name}'s avatar`} />
            ) : (
              <span aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
            )}
          </div>
          <h2>{user.name}</h2>
          <p className="profile-role">{user.isAdmin ? "ADMINISTRATOR" : "TRAVELER"}</p>
          <p className="profile-stats">
            {user.fanArts.length} art · {user.ratings.length} ratings · {user.comments.length} comments
          </p>
          {me?.id === user.id && (
            <button className="outline-button" onClick={() => navigate("/profile")}>
              Edit my profile
            </button>
          )}
        </Frame>
        <UserActivity user={user} />
      </div>
    </section>
  );
}
