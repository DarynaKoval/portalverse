import { useState } from "react";
import { Icon } from "./ui";
import { getAvatarUrl, useSession } from "./session";

export type Page =
  "Home" | "Characters" | "Episodes" | "Locations" | "Fan Art" | "Login" | "Profile";

const pages: Page[] = [
  "Home",
  "Characters",
  "Episodes",
  "Locations",
  "Fan Art",
  "Login",
];

export function Header({
  page,
  navigate,
}: {
  page: Page;
  navigate: (page: Page) => void;
}) {
  const [open, setOpen] = useState(false);
  const [shipImage, setShipImage] = useState(true);
  const [headImage, setHeadImage] = useState(true);
  const user = useSession();
  const avatarUrl = user ? getAvatarUrl(user) : null;
  return (
    <header>
      <div className="brand-row">
        {/* Put your own picture at app/public/images/ship.png to replace the UFO */}
        {shipImage ? (
          <img
            className="header-ship"
            src="/images/ship.png"
            alt=""
            onError={() => setShipImage(false)}
          />
        ) : (
          <div className="ufo">
            <span />
            <i />
          </div>
        )}
        <button
          className="brand"
          onClick={() => navigate("Home")}
          aria-label="Portalverse home"
        >
          <span>PORTAL</span>
          <b>VERSE</b>
        </button>
        {/* Picture at app/public/images/head.png replaces the CSS planet */}
        {headImage ? (
          <img
            className="header-head"
            src="/images/head.png"
            alt=""
            onError={() => setHeadImage(false)}
          />
        ) : (
          <div className="header-planet" />
        )}
      </div>
      <button
        className="mobile-toggle pixel-button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        MENU
      </button>
      <nav className={open ? "nav-open" : ""}>
        {pages.map((item) => (
          <button
            key={item}
            className={
              page === item || (item === "Login" && page === "Profile")
                ? "active"
                : ""
            }
            onClick={() => {
              navigate(item === "Login" && user ? "Profile" : item);
              setOpen(false);
            }}
          >
            {item === "Home" ? (
              <Icon name="home" />
            ) : item === "Login" && user ? (
              <>
                {avatarUrl ? (
                  <img className="nav-avatar" src={avatarUrl} alt="" />
                ) : (
                  <Icon name="user" size={16} />
                )}{" "}
                {user.name}
              </>
            ) : item === "Login" ? (
              <>
                <Icon name="user" size={16} /> Log in
              </>
            ) : (
              item
            )}
          </button>
        ))}
      </nav>
    </header>
  );
}

export function Footer({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <footer>
      <div className="footer-brand">
        PORTAL<span>VERSE</span>
      </div>
      <p>Fan-made archive for travelers everywhere.</p>
      <div>
        {pages.slice(1, 5).map((page) => (
          <button key={page} onClick={() => navigate(page)}>
            {page}
          </button>
        ))}
      </div>
      {/* Plain link (not React Router): lab pages are static HTML without React */}
      <a className="footer-lab-link" href="/lab2/index.html">
        HTML/CSS version (Lab 2–3)
      </a>
      <span>© 2026 // SIGNAL ONLINE</span>
    </footer>
  );
}
