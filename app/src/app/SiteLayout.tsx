import { useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { Footer, Header, type Page } from "./navigation";

const routeByPage: Record<Page, string> = {
  Home: "/",
  Characters: "/characters/",
  Episodes: "/episodes/",
  Locations: "/locations/",
  "Fan Art": "/fan-art/",
  Login: "/login/",
  Profile: "/profile/",
};

const pageByRoute: Record<string, Page> = {
  "/": "Home",
  "/characters": "Characters",
  "/episodes": "Episodes",
  "/locations": "Locations",
  "/fan-art": "Fan Art",
  "/login": "Login",
  "/profile": "Profile",
};

export function SiteLayout() {
  const location = useLocation();
  const routerNavigate = useNavigate();
  const pathname =
    location.pathname === "/" ? "/" : location.pathname.replace(/\/$/, "");
  const page = pageByRoute[pathname] ?? "Home";

  // Background stars move slower than the page while scrolling (parallax).
  const starsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        starsRef.current?.style.setProperty("--scroll", String(window.scrollY));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const navigate = (next: Page) => {
    routerNavigate(routeByPage[next]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="site-shell">
      <div className="starfield" ref={starsRef} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <Header page={page} navigate={navigate} />
      <main>
        <Outlet />
      </main>
      <Footer navigate={navigate} />
    </div>
  );
}
