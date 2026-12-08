import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { createFanArt, getFanArts, getFanArtImageUrl } from "../../app/fan-art";
import type { FanArt as FanArtItem } from "../../app/fan-art";
import { Frame, Icon, PageTitle } from "../../app/ui";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];

export default function FanArt() {
  const [fanArts, setFanArts] = useState<FanArtItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const navigate = useNavigate();

  const selected = useMemo(
    () => fanArts.find((item) => item.id === selectedId) ?? fanArts[0] ?? null,
    [fanArts, selectedId],
  );

  const loadFanArts = async () => {
    try {
      setLoadError("");

      const result = await getFanArts();

      setFanArts(result);
      setSelectedId((current) => current ?? result[0]?.id ?? null);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Could not load fan art.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFanArts();
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!modalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !uploading) closeModal();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen, uploading]);

  const closeModal = () => {
    if (uploading) return;

    setModalOpen(false);
    setName("");
    setFile(null);
    setUploadError("");
  };

  const openModal = () => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    setModalOpen(true);
  };

  const handleFileChange = (nextFile: File | null) => {
    setUploadError("");
    setFile(null);

    if (!nextFile) {
      setFile(null);
      return;
    }

    if (!ACCEPTED_TYPES.includes(nextFile.type)) {
      setUploadError("Only PNG, JPEG and WebP images are supported.");
      return;
    }

    if (nextFile.size > MAX_FILE_SIZE) {
      setUploadError("The image must be 5 MB or smaller.");
      return;
    }

    setFile(nextFile);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file || !name.trim()) return;

    try {
      setUploading(true);
      setUploadError("");

      const created = await createFanArt(name.trim(), file);

      setFanArts((current) => [created, ...current]);
      setSelectedId(created.id);
      setModalOpen(false);
      setName("");
      setFile(null);
      setUploadError("");
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Could not upload fan art.",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="page-section">
      <PageTitle
        eyebrow="COMMUNITY UPLINK"
        title="FAN ART"
        copy="Creative transmissions from artists in every corner of the known universe."
      />
      <div className="gallery-actions">
        <div className="gallery-count">
          {loading
            ? "CONNECTING TO ARCHIVE…"
            : `${fanArts.length} TRANSMISSIONS`}
        </div>
        <button className="pink-button" onClick={openModal}>
          + Upload your art
        </button>
      </div>
      {loading ? (
        <div className="fan-art-state">
          <span className="loading-indicator" /> Loading transmissions…
        </div>
      ) : loadError ? (
        <div className="fan-art-state fan-art-error">
          <p>{loadError}</p>
          <button
            className="outline-button"
            onClick={() => {
              setLoading(true);
              void loadFanArts();
            }}
          >
            Try again
          </button>
        </div>
      ) : fanArts.length === 0 ? (
        <div className="fan-art-state">
          <Icon name="spark" size={30} />
          <h2>NO TRANSMISSIONS YET</h2>
          <p>Be the first traveler to share an artwork with the community.</p>
          <button className="pink-button" onClick={openModal}>
            Upload your art
          </button>
        </div>
      ) : (
        <div className="gallery-layout">
          <div className="art-grid">
            {fanArts.map((item) => (
              <button
                onClick={() => setSelectedId(item.id)}
                className={selected?.id === item.id ? "selected" : ""}
                key={item.id}
                aria-label={`View ${item.name} by ${item.user.name}`}
              >
                <Frame className="art-card">
                  <div className="fan-art-thumbnail">
                    <img
                      src={getFanArtImageUrl(item.id)}
                      alt={item.name}
                      loading="lazy"
                    />
                  </div>
                  <div className="fan-art-card-info">
                    <span>{item.name}</span>
                    <b>@{item.user.name}</b>
                  </div>
                </Frame>
              </button>
            ))}
          </div>
          {selected && (
            <Frame className="featured-art">
              <span className="feature-label">COMMUNITY TRANSMISSION</span>
              <h2>{selected.name}</h2>
              <p>
                by <Link className="author-link" to={`/users/${selected.user.id}`}>@{selected.user.name}</Link>
              </p>
              <div className="fan-art-feature-image">
                <img src={getFanArtImageUrl(selected.id)} alt={selected.name} />
              </div>
              <div className="art-stats">
                <Link className="author-link" to={`/users/${selected.user.id}`}>
                  <Icon name="user" /> @{selected.user.name}
                </Link>
                <span>ART #{selected.id}</span>
              </div>
            </Frame>
          )}
        </div>
      )}
      {modalOpen && (
        <div
          className="fan-art-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            className="fan-art-modal pixel-frame"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fan-art-modal-title"
          >
            <button
              className="fan-art-modal-close"
              type="button"
              onClick={closeModal}
              disabled={uploading}
              aria-label="Close popup"
            >
              ×
            </button>
            <span className="feature-label">NEW COMMUNITY TRANSMISSION</span>
            <h2 id="fan-art-modal-title">UPLOAD YOUR ART</h2>
            <p className="fan-art-modal-copy">
              Share your creation with travelers across the multiverse.
            </p>
            <form onSubmit={handleSubmit}>
              <label className="fan-art-field">
                ARTWORK NAME
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  placeholder="My interdimensional masterpiece"
                  required
                />
              </label>
              <label className="fan-art-upload-area">
                {preview ? (
                  <img src={preview} alt="Artwork preview" />
                ) : (
                  <>
                    <Icon name="spark" size={30} />
                    <b>SELECT YOUR ARTWORK</b>
                    <span>PNG, JPEG or WebP · Max 5 MB</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) =>
                    handleFileChange(event.target.files?.[0] ?? null)
                  }
                  required
                />
              </label>
              {file && <p className="fan-art-file-name">{file.name}</p>}
              {uploadError && (
                <p className="fan-art-form-error" role="alert">
                  {uploadError}
                </p>
              )}
              <div className="fan-art-modal-actions">
                <button
                  className="outline-button"
                  type="button"
                  onClick={closeModal}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  className="pink-button"
                  type="submit"
                  disabled={uploading || !name.trim() || !file}
                >
                  {uploading ? "UPLOADING…" : "PUBLISH ART"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
