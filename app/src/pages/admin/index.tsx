import { useCallback, useEffect, useState } from "react";
import { PageTitle } from "../../app/ui";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
type User = {
  id: number;
  name: string;
  isAdmin: boolean;
  _count: { fanArts: number };
};
type FanArt = {
  id: number;
  name: string;
  userId: number;
  user: { id: number; name: string };
};

export default function Admin() {
  const [tab, setTab] = useState<"users" | "fanarts">("users");
  const [users, setUsers] = useState<User[]>([]);
  const [fanArts, setFanArts] = useState<FanArt[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const request = useCallback(async (path: string, method = "GET") => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: token ? { Authorization: `Basic ${token}` } : {},
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok)
      throw new Error(result.message || `Request failed (${response.status})`);

    return result;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [nextUsers, nextFanArts] = await Promise.all([
        request("/admin/users"),
        request("/admin/fanarts"),
      ]);

      setUsers(nextUsers);
      setFanArts(nextFanArts);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to load admin data.",
      );
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (path: string, label: string) => {
    if (!window.confirm(`Delete ${label}? This action cannot be undone.`))
      return;

    try {
      await request(path, "DELETE");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Delete failed.");
    }
  };

  return (
    <section className="page-section admin-page">
      <PageTitle
        eyebrow="CONTROL ROOM"
        title="ADMINISTRATION"
        copy="Manage Portalverse accounts and community artwork."
      />
      <div className="admin-tabs">
        <button
          className={tab === "users" ? "active" : ""}
          onClick={() => setTab("users")}
        >
          Users ({users.length})
        </button>
        <button
          className={tab === "fanarts" ? "active" : ""}
          onClick={() => setTab("fanarts")}
        >
          Fan Art ({fanArts.length})
        </button>
        <button className="admin-refresh" onClick={() => void load()}>
          Refresh
        </button>
      </div>
      {loading ? (
        <div className="empty-state">LOADING CONTROL ROOM…</div>
      ) : error ? (
        <div className="empty-state admin-error">
          {error}
          <button onClick={() => void load()}>Try again</button>
        </div>
      ) : tab === "users" ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Fan Art</th>
                <th>Role</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>#{user.id}</td>
                  <td>{user.name}</td>
                  <td>{user._count.fanArts}</td>
                  <td>{user.isAdmin ? "Administrator" : "Member"}</td>
                  <td>
                    <button
                      disabled={user.isAdmin}
                      onClick={() =>
                        void remove(
                          `/admin/users/${user.id}`,
                          `user ${user.name} and their fan art`,
                        )
                      }
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && <p>No users found.</p>}
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Artwork</th>
                <th>Author</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {fanArts.map((art) => (
                <tr key={art.id}>
                  <td>#{art.id}</td>
                  <td>{art.name}</td>
                  <td>{art.user.name}</td>
                  <td>
                    <button
                      onClick={() =>
                        void remove(
                          `/admin/fanarts/${art.id}`,
                          `fan art “${art.name}”`,
                        )
                      }
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {fanArts.length === 0 && <p>No fan art found.</p>}
        </div>
      )}
    </section>
  );
}
