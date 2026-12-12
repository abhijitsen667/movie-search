import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_URL = "https://www.omdbapi.com/";
const API_KEY = import.meta.env.VITE_OMDB_API_KEY;

function App() {
  const [search, setSearch] = useState("");
  const [movies, setMovies] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("movieFavorites")) || [];
    } catch {
      return [];
    }
  });

  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [loading, setLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("search");

  // Save favorites
  useEffect(() => {
    localStorage.setItem("movieFavorites", JSON.stringify(favorites));
  }, [favorites]);

  // Debounced movie search
  useEffect(() => {
    if (view !== "search") return;

    const keyword = search.trim();

    if (keyword.length < 2) {
      setMovies([]);
      setTotalResults(0);
      setError("");
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(API_URL, {
          params: {
            apikey: API_KEY,
            s: keyword,
            type: "movie",
            page: page
          }
        });

        if (response.data.Response === "True") {
          setMovies(response.data.Search);
          setTotalResults(Number(response.data.totalResults));
        } else {
          setMovies([]);
          setTotalResults(0);
          setError(response.data.Error || "No movies found.");
        }
      } catch (err) {
        setMovies([]);
        setTotalResults(0);
        setError("Unable to connect to OMDb API.");
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [search, page, view]);

  // Fetch movie details
  const getMovieDetails = async (imdbID) => {
    try {
      setDetailsLoading(true);
      setError("");

      const response = await axios.get(API_URL, {
        params: {
          apikey: API_KEY,
          i: imdbID,
          plot: "full"
        }
      });

      if (response.data.Response === "True") {
        setSelectedMovie(response.data);
      } else {
        setError(response.data.Error || "Unable to load movie details.");
      }
    } catch (err) {
      setError("Unable to fetch movie details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  // Add or remove favorite
  const toggleFavorite = (movie) => {
    const exists = favorites.some(
      (item) => item.imdbID === movie.imdbID
    );

    if (exists) {
      setFavorites((prev) =>
        prev.filter((item) => item.imdbID !== movie.imdbID)
      );
    } else {
      setFavorites((prev) => [...prev, movie]);
    }
  };

  const isFavorite = (id) =>
    favorites.some((movie) => movie.imdbID === id);

  // Search handler
  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPage(1);
    setSelectedMovie(null);
    setView("search");
  };

  const totalPages = Math.ceil(totalResults / 10);

  return (
    <div className="app">

      <header className="header">
        <h1>🎬 Movie Explorer</h1>
        <p>Discover your favorite movies</p>
      </header>

      <nav className="navbar">
        <button
          className={view === "search" ? "active" : ""}
          onClick={() => {
            setView("search");
            setSelectedMovie(null);
          }}
        >
          Search Movies
        </button>

        <button
          className={view === "favorites" ? "active" : ""}
          onClick={() => {
            setView("favorites");
            setSelectedMovie(null);
            setError("");
          }}
        >
          ❤️ Favorites ({favorites.length})
        </button>
      </nav>

      <main className="container">

        {view === "search" && (
          <>
            <div className="search-box">
              <input
                type="text"
                placeholder="Search movie name..."
                value={search}
                onChange={handleSearch}
              />
            </div>

            {search.trim().length < 2 && (
              <p className="info">
                Enter at least 2 characters to search movies.
              </p>
            )}
          </>
        )}

        {view === "favorites" && (
          <h2 className="section-title">
            ❤️ My Favorite Movies
          </h2>
        )}

        {error && <p className="error">{error}</p>}

        {loading && (
          <p className="info">Loading movies...</p>
        )}

        {detailsLoading && (
          <p className="info">Loading movie details...</p>
        )}

        {/* Movie Details */}
        {selectedMovie && !detailsLoading && (
          <section className="details">
            <button
              className="back-btn"
              onClick={() => setSelectedMovie(null)}
            >
              ← Back
            </button>

            <div className="details-content">
              <img
                src={
                  selectedMovie.Poster !== "N/A"
                    ? selectedMovie.Poster
                    : "https://placehold.co/300x450?text=No+Poster"
                }
                alt={selectedMovie.Title}
              />

              <div>
                <h2>{selectedMovie.Title}</h2>

                <p><strong>Year:</strong> {selectedMovie.Year}</p>
                <p><strong>Genre:</strong> {selectedMovie.Genre}</p>
                <p><strong>Director:</strong> {selectedMovie.Director}</p>
                <p><strong>Actors:</strong> {selectedMovie.Actors}</p>
                <p><strong>Runtime:</strong> {selectedMovie.Runtime}</p>
                <p><strong>Language:</strong> {selectedMovie.Language}</p>
                <p><strong>IMDb Rating:</strong> ⭐ {selectedMovie.imdbRating}</p>

                <h3>Plot</h3>
                <p>{selectedMovie.Plot}</p>

                <button
                  className="favorite-btn"
                  onClick={() => toggleFavorite(selectedMovie)}
                >
                  {isFavorite(selectedMovie.imdbID)
                    ? "❤️ Remove Favorite"
                    : "🤍 Add to Favorites"}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Movie List */}
        {!selectedMovie && !loading && !detailsLoading && (
          <>
            <div className="movie-grid">

              {(view === "search" ? movies : favorites).map(
                (movie) => (
                  <div className="movie-card" key={movie.imdbID}>

                    <img
                      src={
                        movie.Poster !== "N/A"
                          ? movie.Poster
                          : "https://placehold.co/300x450?text=No+Poster"
                      }
                      alt={movie.Title}
                    />

                    <div className="movie-info">
                      <h3>{movie.Title}</h3>
                      <p>{movie.Year}</p>

                      <button
                        onClick={() => getMovieDetails(movie.imdbID)}
                      >
                        View Details
                      </button>

                      <button
                        className="favorite-btn"
                        onClick={() => toggleFavorite(movie)}
                      >
                        {isFavorite(movie.imdbID)
                          ? "❤️ Remove"
                          : "🤍 Favorite"}
                      </button>
                    </div>

                  </div>
                )
              )}

            </div>

            {view === "search" &&
              movies.length === 0 &&
              search.trim().length >= 2 &&
              !error &&
              (
                <p className="info">No movies found.</p>
              )}

            {view === "favorites" && favorites.length === 0 && (
              <p className="info">
                No favorite movies yet. Search and add your favorites!
              </p>
            )}

            {/* Pagination */}
            {view === "search" && movies.length > 0 && (
              <div className="pagination">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => prev - 1)}
                >
                  Previous
                </button>

                <span>
                  Page {page} of {totalPages}
                </span>

                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((prev) => prev + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}

      </main>

      <footer className="footer">
        <p>Movie Explorer | React + Axios + OMDb API</p>
      </footer>

    </div>
  );
}

export default App;