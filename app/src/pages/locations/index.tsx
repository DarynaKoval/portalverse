import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Frame, Icon, PageTitle, Scene } from "../../app/ui";
import {
  getMany,
  getOne,
  getPage,
  idFromUrl,
  type Character,
  type Location,
} from "../../app/rick-and-morty";

const RESIDENTS_SHOWN = 24;

// Spreads every location of the page over the map (golden-angle spiral),
// so each item from the list has its own point on the map.
function pointPosition(index: number, total: number) {
  const angle = index * 2.39996; // golden angle in radians
  const radius = 0.1 + 0.34 * Math.sqrt((index + 0.5) / Math.max(total, 1));
  return {
    left: 50 + radius * 100 * Math.cos(angle),
    top: 50 + radius * 88 * Math.sin(angle),
  };
}

export default function Locations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusId = Number(searchParams.get("id")) || null; // /locations?id=3

  const [locations, setLocations] = useState<Location[]>([]);
  const [selected, setSelected] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [residents, setResidents] = useState<Character[]>([]);
  const [residentsLoading, setResidentsLoading] = useState(false);
  const layoutRef = useRef<HTMLDivElement>(null);

  const place = locations[selected];
  const shipPosition = pointPosition(selected, locations.length);

  // Search by name: wait until the user stops typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Load a page of locations. If the URL has ?id=..., that location is
  // loaded too, put first in the list and selected (it appears on the map).
  useEffect(() => {
    const controller = new AbortController();
    const filters: Record<string, string> = query ? { name: query } : {};

    setLoading(true);
    setError("");

    Promise.all([
      getPage<Location>("location", page, filters, controller.signal),
      focusId ? getOne<Location>("location", focusId, controller.signal) : null,
    ])
      .then(([data, focused]) => {
        const list = focused
          ? [focused, ...data.results.filter((item) => item.id !== focused.id)]
          : data.results;
        setLocations(list);
        setSelected(0);
        setPages(data.info.pages);
        setCount(data.info.count);
      })
      .catch((reason) => {
        if (reason.name !== "AbortError")
          setError("Unable to load locations. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, query, focusId]);

  // Residents of the selected location (names + pictures in one request).
  useEffect(() => {
    if (!place) return;
    const controller = new AbortController();
    const ids = place.residents
      .map(idFromUrl)
      .filter((id): id is number => id !== null)
      .slice(0, RESIDENTS_SHOWN);

    setResidents([]);
    setResidentsLoading(true);

    getMany<Character>("character", ids, controller.signal)
      .then(setResidents)
      .catch((reason) => {
        if (reason.name !== "AbortError") setResidents([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setResidentsLoading(false);
      });

    return () => controller.abort();
  }, [place?.id]);

  const selectFromList = (index: number) => {
    setSelected(index);
    const layout = layoutRef.current;
    if (layout && layout.getBoundingClientRect().top < 0) {
      layout.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const clearFocus = () => setSearchParams({});

  return (
    <section className="page-section">
      <PageTitle
        eyebrow="LOCATION DATABASE"
        title="LOCATIONS"
        copy="Explore the planets, dimensions, and settlements documented by the Citadel of Ricks."
      />

      <div className="filter-bar">
        <label>
          <Icon name="search" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search locations..."
          />
        </label>
        {focusId && (
          <div>
            <button onClick={clearFocus}>Show all locations</button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="empty-state">LOADING LOCATION RECORDS...</div>
      ) : error ? (
        <div className="empty-state">{error}</div>
      ) : place ? (
        <>
          <div className="locations-layout" ref={layoutRef}>
            <Frame className="star-map">
              <div className="map-grid" />
              {locations.map((location, index) => {
                const position = pointPosition(index, locations.length);
                return (
                  <button
                    key={location.id}
                    className={`map-point ${selected === index ? "active" : ""}`}
                    style={{ left: `${position.left}%`, top: `${position.top}%` }}
                    onClick={() => setSelected(index)}
                    aria-label={location.name}
                  >
                    <i />
                    <span>LOC-{String(location.id).padStart(3, "0")}</span>
                  </button>
                );
              })}
              <div
                className="map-ship"
                aria-hidden="true"
                style={{ left: `${shipPosition.left}%`, top: `${shipPosition.top}%` }}
              >
                <i />
              </div>
              <div className="map-orbit o1" />
              <div className="map-orbit o2" />
              <span className="map-label">
                PAGE {page} // {count} LOCATIONS
              </span>
            </Frame>
            <Frame className="location-panel" key={place.id}>
              <Scene
                tone={["green", "purple", "blue", "orange", "pink", "dark"][selected % 6]}
                compact
              />
              <span className="location-code">LOCATION ID // {place.id}</span>
              <h2>{place.name}</h2>
              <p>{place.type || "Type unknown"}</p>
              <dl>
                <div>
                  <dt>DIMENSION</dt>
                  <dd>{place.dimension || "Unknown"}</dd>
                </div>
                <div>
                  <dt>RESIDENTS</dt>
                  <dd>{place.residents.length}</dd>
                </div>
              </dl>
            </Frame>
          </div>

          <div className="residents-block">
            <h2>
              Who lives here
              <span>{place.residents.length} known residents</span>
            </h2>
            {residentsLoading ? (
              <div className="empty-state">SCANNING FOR LIFEFORMS...</div>
            ) : residents.length ? (
              <div className="residents-grid">
                {residents.map((person) => (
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
                {place.residents.length > RESIDENTS_SHOWN && (
                  <span className="resident resident-more">
                    +{place.residents.length - RESIDENTS_SHOWN} more
                  </span>
                )}
              </div>
            ) : (
              <div className="empty-state">NO KNOWN RESIDENTS</div>
            )}
          </div>

          <div className="location-list">
            {locations.map((location, index) => (
              <button
                onClick={() => selectFromList(index)}
                className={selected === index ? "active" : ""}
                key={location.id}
              >
                <span>LOC-{location.id}</span>
                <b>{location.name}</b>
                <Icon name="arrow" />
              </button>
            ))}
          </div>
          {pages > 1 && (
            <div className="api-pagination">
              <button disabled={page === 1} onClick={() => setPage((value) => value - 1)}>
                Previous
              </button>
              <span>
                Page {page} of {pages}
              </span>
              <button disabled={page === pages} onClick={() => setPage((value) => value + 1)}>
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">NO LOCATIONS FOUND</div>
      )}
    </section>
  );
}
