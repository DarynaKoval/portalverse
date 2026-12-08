import { useNavigate } from "react-router";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <section className="page-section">
      <div className="empty-state">
        <p>ERROR 404 // SIGNAL LOST</p>
        <button className="cta" onClick={() => navigate("/")}>
          Return to the portal
        </button>
      </div>
    </section>
  );
}
