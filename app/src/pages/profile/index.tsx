import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router";
import { Frame, Icon, PageTitle } from "../../app/ui";
import { getFanArtImageUrl } from "../../app/fan-art";
import { loadPublicUser, UserActivity, type PublicUser } from "../../app/UserActivity";
import {
  API_URL,
  clearSession,
  getAvatarUrl,
  getToken,
  saveSession,
  updateSessionUser,
  useSession,
} from "../../app/session";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];

interface Profile {
  id: number;
  name: string;
  isAdmin: boolean;
  hasAvatar: boolean;
  fanArts: { id: number; name: string }[];
}

async function api(path: string, init: RequestInit = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Basic ${getToken()}` },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(result.message)
      ? result.message.join(", ")
      : result.message;
    throw new Error(message || `Request failed (${response.status})`);
  }
  return result;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const user = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activity, setActivity] = useState<PublicUser | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setError("");
      const result: Profile = await api("/profile");
      setProfile(result);
      setName(result.name);
      updateSessionUser({ hasAvatar: result.hasAvatar });
      loadPublicUser(result.id).then(setActivity).catch(() => undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    void load();
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const handleRename = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(async () => {
      const result = await api("/profile/name", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      saveSession(result.token, { ...result.user, hasAvatar: profile?.hasAvatar });
      setProfile((current) => current && { ...current, name: result.user.name });
      setMessage("Name updated.");
    });
  };

  const handleAvatar = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Only PNG, JPEG and WebP images are supported.");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setError("Avatar must be 2 MB or smaller.");
      return;
    }

    void run(async () => {
      const formData = new FormData();
      formData.append("avatar", file);
      await api("/profile/avatar", { method: "PUT", body: formData });
      updateSessionUser({ hasAvatar: true, avatarVersion: Date.now() });
      setProfile((current) => current && { ...current, hasAvatar: true });
      setMessage("Avatar updated.");
    });
  };

  const handleRemoveAvatar = () =>
    void run(async () => {
      await api("/profile/avatar", { method: "DELETE" });
      updateSessionUser({ hasAvatar: false, avatarVersion: Date.now() });
      setProfile((current) => current && { ...current, hasAvatar: false });
      setMessage("Avatar removed.");
    });

  const handleDeleteArt = (id: number, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    void run(async () => {
      await api(`/fanarts/${id}`, { method: "DELETE" });
      setProfile((current) =>
        current && { ...current, fanArts: current.fanArts.filter((art) => art.id !== id) },
      );
      setMessage("Fan art deleted.");
    });
  };

  const handleLogout = () => {
    clearSession();
    navigate("/login");
  };

  if (!user || !getToken()) {
    return (
      <section className="page-section">
        <PageTitle eyebrow="CREW PROFILE" title="PROFILE" copy="Log in to see your profile." />
        <div className="empty-state">
          <button className="cta" onClick={() => navigate("/login")}>
            Log in <Icon name="arrow" />
          </button>
        </div>
      </section>
    );
  }

  const avatarUrl = getAvatarUrl(user);

  return (
    <section className="page-section profile-page">
      <PageTitle
        eyebrow="CREW PROFILE"
        title="PROFILE"
        copy="Your traveler card, avatar and uploaded artwork."
      />

      {loading ? (
        <div className="empty-state">LOADING PROFILE…</div>
      ) : (
        <div className="profile-layout">
          <Frame className="profile-card">
            <div className="profile-avatar">
              {avatarUrl ? (
                <img src={avatarUrl} alt={`${user.name}'s avatar`} />
              ) : (
                <span aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <h2>{user.name}</h2>
            <p className="profile-role">{user.isAdmin ? "ADMINISTRATOR" : "TRAVELER"}</p>

            <div className="profile-avatar-actions">
              <label className={`outline-button ${busy ? "is-disabled" : ""}`}>
                Change avatar
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatar}
                  disabled={busy}
                />
              </label>
              {profile?.hasAvatar && (
                <button className="outline-button" onClick={handleRemoveAvatar} disabled={busy}>
                  Remove
                </button>
              )}
            </div>

            <form className="profile-name-form" onSubmit={handleRename}>
              <label>
                DISPLAY NAME
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={3}
                  maxLength={30}
                  required
                />
              </label>
              <button
                className="cta"
                type="submit"
                disabled={busy || name.trim() === user.name || name.trim().length < 3}
              >
                Save name
              </button>
            </form>

            {message && <p className="auth-success">{message}</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}

            <div className="profile-links">
              <button className="outline-button" onClick={() => navigate(`/users/${user.id}`)}>
                Public profile
              </button>
              {user.isAdmin && (
                <button className="outline-button" onClick={() => navigate("/admin")}>
                  Admin panel
                </button>
              )}
              <button className="pink-button" onClick={handleLogout}>
                Log out
              </button>
            </div>
          </Frame>

          <div className="profile-arts">
            <div className="profile-arts-heading">
              <h2>My fan art ({profile?.fanArts.length ?? 0})</h2>
              <button className="outline-button" onClick={() => navigate("/fan-art")}>
                + Upload new
              </button>
            </div>
            {profile && profile.fanArts.length > 0 ? (
              <div className="profile-art-grid">
                {profile.fanArts.map((art) => (
                  <Frame key={art.id} className="profile-art-card">
                    <img src={getFanArtImageUrl(art.id)} alt={art.name} loading="lazy" />
                    <div>
                      <span>{art.name}</span>
                      <button
                        onClick={() => handleDeleteArt(art.id, art.name)}
                        disabled={busy}
                        aria-label={`Delete ${art.name}`}
                      >
                        Delete
                      </button>
                    </div>
                  </Frame>
                ))}
              </div>
            ) : (
              <div className="empty-state">YOU HAVEN'T UPLOADED ANY ART YET</div>
            )}
            {activity && <UserActivity user={activity} showFanArt={false} />}
          </div>
        </div>
      )}
    </section>
  );
}
