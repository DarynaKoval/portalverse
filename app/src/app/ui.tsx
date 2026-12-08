import { type ReactNode } from "react";
import { Link } from "react-router";
import { idFromUrl, type Character } from "./rick-and-morty";

export function Icon({
  name,
  size = 18,
}: {
  name:
  "home" | "search" | "heart" | "play" | "pin" | "user" | "arrow" | "spark";
  size?: number;
}) {
  const paths: Record<typeof name, ReactNode> = {
    home: (
      <>
        <path d="m3 11 9-8 9 8" />
        <path d="M5 10v10h14V10M9 20v-6h6v6" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 5 5" />
      </>
    ),
    heart: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    ),
    play: <path d="m8 5 11 7-11 7Z" />,
    pin: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c.7-5 3.4-7 8-7s7.3 2 8 7" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M14 6l6 6-6 6" />
      </>
    ),
    spark: (
      <path d="m12 2 1.8 7.2L21 12l-7.2 2.8L12 22l-1.8-7.2L3 12l7.2-2.8Z" />
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      {paths[name]}
    </svg>
  );
}

export function Scene({
  tone,
  compact = false,
}: {
  tone: string;
  compact?: boolean;
}) {
  return (
    <div className={`scene scene-${tone} ${compact ? "scene-compact" : ""}`}>
      <span className="scene-star s1" />
      <span className="scene-star s2" />
      <span className="scene-star s3" />
      <div className="planet">
        <div className="planet-ring" />
      </div>
      <div className="portal">
        <i />
        <i />
        <i />
      </div>
      <div className="mountains back" />
      <div className="mountains front" />
    </div>
  );
}

export function Frame({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`pixel-frame ${className}`}>{children}</div>;
}

export function PageTitle({
  eyebrow,
  title,
  copy,
}: {
  eyebrow?: string;
  title: string;
  copy: string;
}) {
  return (
    <div className="page-title">
      {eyebrow && <span>{eyebrow}</span>}
      <h1>
        {title}
        <i>
          <Icon name="spark" />
        </i>
      </h1>
      <p>{copy}</p>
    </div>
  );
}

export function CharacterCard({ person }: { person: Character }) {
  return (
    <Frame className="character-card">
      <div className="avatar" style={{ background: "#181b2b" }}>
        <img
          src={person.image}
          alt={person.name}
          loading="lazy"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </div>
      <div className="character-info">
        <h3>{person.name}</h3>
        <span>
          {person.species}
          {person.type ? ` · ${person.type}` : ""}
        </span>
        <p>
          {person.status} · {person.gender}
        </p>
        <p className="character-origin">
          Origin: <PlaceLink place={person.origin} />
        </p>
        <p className="character-origin">
          Now: <PlaceLink place={person.location} />
        </p>
      </div>
    </Frame>
  );
}

// A location name that opens the Locations page with this place on the map.
function PlaceLink({ place }: { place: { name: string; url: string } }) {
  const id = idFromUrl(place.url);
  if (!id) return <>{place.name}</>;
  return (
    <Link className="place-link" to={`/locations?id=${id}`} title={place.name}>
      {place.name}
    </Link>
  );
}
