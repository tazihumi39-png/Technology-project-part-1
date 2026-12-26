// Admin page: see all users, change their role, delete them
import { useEffect, useState } from "react";
import { api } from "./api.js";
import { PageHeader, PanelHead } from "./ui.jsx";

export default function AdminUsers({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => api.getUsers()
    .then(setUsers)
    .catch((err) => setError(err.message))
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  async function toggleRole(user) {
    try {
      await api.changeRole(user.id, user.role === "admin" ? "user" : "admin");
      load();
    } catch (err) { setError(err.message); }
  }

  async function remove(user) {
    if (!window.confirm(`Delete ${user.name}?`)) return;
    try {
      await api.deleteUser(user.id);
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <>
      <PageHeader title="User Management" text="Admins can see all accounts, change roles and delete users." />
      <section className="panel">
        <PanelHead title={loading ? "All users" : `All users (${users.length})`} />
        {error && <p className="auth-error">{error}</p>}
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && [1, 2, 3, 4].map((n) => (
                <tr key={n}>
                  {[1, 2, 3, 4, 5].map((c) => (
                    <td key={c}><div className="skeleton" style={{ height: 14, width: c === 2 ? "80%" : "60%" }} /></td>
                  ))}
                </tr>
              ))}
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className={`status ${u.role === "admin" ? "status-inprogress" : "status-implemented"}`}>{u.role}</span></td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td>
                    {u.id === currentUser.id ? "You" : (
                      <>
                        <button className="link-btn" onClick={() => toggleRole(u)}>
                          {u.role === "admin" ? "Make user" : "Make admin"}
                        </button>
                        {"  |  "}
                        <button className="link-btn danger" onClick={() => remove(u)}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}