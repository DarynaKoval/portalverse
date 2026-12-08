import { Link, useNavigate } from "react-router";
import { getFanArts, getFanArtImageUrl } from "../../app/fan-art";
import type { FanArt } from "../../app/fan-art";
import {
  getPage,
  type Character,
  type Episode,
  type Location,
} from "../../app/rick-and-morty";
import { type Page } from "../../app/navigation";
import { CharacterCard, Frame, Icon, Scene } from "../../app/ui";
import { useEffect, useState } from "react";

const paths: Record<Page, string> = {
  Home: "/",
  Characters: "/characters/",
  Episodes: "/episodes/",
  Locations: "/locations/",
  "Fan Art": "/fan-art/",
  Login: "/login/",
  Profile: "/profile/",
};

export default function Home() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [latestEpisode, setLatestEpisode] = useState<Episode | null>(null);
  const [locationCount, setLocationCount] = useState<number | null>(null);
  const [characterCount, setCharacterCount] = useState<number | null>(null);
  const [fanArts, setFanArts] = useState<FanArt[]>([]);
  const navigate = useNavigate();
  const go = (page: Page) => navigate(paths[page]);

  useEffect(() => {
    let active = true;

    getFanArts()
      .then((items) => {
        if (active) setFanArts(items.slice(0, 3));
      })
      .catch((error) => console.error("Fan Art API:", error));

    Promise.all([
      getPage<Character>("character", 1),
      getPage<Episode>("episode", 1),
      getPage<Location>("location", 1),
    ])
      .then(async ([characterData, episodeData, locationData]) => {
        const lastEpisodePage =
          episodeData.info.pages > 1
            ? await getPage<Episode>("episode", episodeData.info.pages)
            : episodeData;
        if (!active) return;
        setCharacters(characterData.results.slice(0, 4));
        setCharacterCount(characterData.info.count);
        setLatestEpisode(
          lastEpisodePage.results[lastEpisodePage.results.length - 1] ?? null,
        );
        setLocationCount(locationData.info.count);
      })
      .catch((error) => console.error("Rick and Morty API:", error));
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <span className="kicker">RICK AND MORTY // MULTIVERSE DATABASE</span>
          <h1>
            ENTER THE
            <br />
            <em>PORTALVERSE</em>
          </h1>
          <p>
            Explore characters, episodes, and locations from across the Rick and
            Morty multiverse.
          </p>
          <button className="cta" onClick={() => go("Episodes")}>
            <Icon name="play" /> Start exploring
          </button>
        </div>
        <div className="hero-art">
          <Scene tone="green" />
          <img className="hero-portal" src="/images/portal.png" alt="Rick and Morty flying through a portal" />
          <div className="coordinate">X 86.4 / Y 02.7</div>
        </div>
      </section>
      <section className="signal-strip">
        <span>LIVE SIGNAL</span>
        <p>LIVE DATA FROM THE RICK AND MORTY API</p>
        <b>API ONLINE</b>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <div>
            <span>CHARACTER DATABASE</span>
            <h2>Meet the characters</h2>
          </div>
          <button onClick={() => go("Characters")}>
            View all <Icon name="arrow" />
          </button>
        </div>
        <div className="home-characters">
          {characters.map((person) => (
            <CharacterCard key={person.name} person={person} />
          ))}
        </div>
      </section>
      <section className="split-feature section-block">
        <Frame className="latest-episode">
          <Scene tone="purple" compact />
          <div className="episode-copy">
            <span>
              {latestEpisode
                ? `${latestEpisode.episode} // ${latestEpisode.air_date}`
                : "EPISODE DATABASE"}
            </span>
            <h2>{latestEpisode?.name ?? "Explore the episodes"}</h2>
            <p>
              {latestEpisode
                ? `${latestEpisode.characters.length} characters appear in this episode.`
                : "Discover every episode from the animated series."}
            </p>
            <button
              className="outline-button"
              onClick={() =>
                navigate(latestEpisode ? `/episodes?id=${latestEpisode.id}` : "/episodes")
              }
            >
              <Icon name="play" /> View episode
            </button>
          </div>
        </Frame>
        <div className="quick-grid">
          <button onClick={() => go("Locations")}>
            <Icon name="pin" />
            <span>
              <b>{locationCount ?? "—"}</b> locations
            </span>
            <Icon name="arrow" />
          </button>
          <button onClick={() => go("Characters")}>
            <Icon name="spark" />
            <span>
              <b>{characterCount ?? "—"}</b> characters
            </span>
            <Icon name="arrow" />
          </button>
        </div>
      </section>
      <section className="section-block">
        <div className="section-heading">
          <div>
            <span>COMMUNITY SIGNAL</span>
            <h2>Art from across the rift</h2>
          </div>
          <button onClick={() => go("Fan Art")}>
            Open gallery <Icon name="arrow" />
          </button>
        </div>
        <div className="home-art">
          {fanArts.map((item) => (
            <Frame key={item.id} className="art-card home-fan-art-card">
              <img
                src={getFanArtImageUrl(item.id)}
                alt={item.name}
                loading="lazy"
              />
              <div>
                <span>{item.name}</span>
                <Link className="author-link" to={`/users/${item.user.id}`}>
                  @{item.user.name}
                </Link>
              </div>
            </Frame>
          ))}
          {fanArts.length === 0 && (
            <p className="home-art-empty">
              No community artwork has been uploaded yet.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
