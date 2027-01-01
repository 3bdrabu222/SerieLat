import { ComponentType, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { WatchLaterProvider } from './context/WatchLaterContext';
import { TrailerProvider } from './components/Trailer';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminRoute } from './components/AdminRoute';
import { Home } from './pages/Home';

/** Loads a page's code only when it is first visited. */
function page<K extends string, P>(load: () => Promise<Record<K, ComponentType<P>>>, name: K) {
  return lazy(async () => ({ default: (await load())[name] as ComponentType<any> }));
}

const Discover = page(() => import('./pages/Discover'), 'Discover');
const MediaDetails = page(() => import('./pages/MediaDetails'), 'MediaDetails');
const Tonight = page(() => import('./pages/Tonight'), 'Tonight');
const MyShows = page(() => import('./pages/MyShows'), 'MyShows');
const GuessMovie = page(() => import('./pages/GuessMovie'), 'GuessMovie');
const Genres = page(() => import('./pages/Genres'), 'Genres');
const Years = page(() => import('./pages/Years'), 'Years');
const Best100 = page(() => import('./pages/Best100'), 'Best100');
const Lists = page(() => import('./pages/Lists'), 'Lists');
const ListPage = page(() => import('./pages/Lists'), 'ListPage');
const SearchResults = page(() => import('./pages/SearchResults'), 'SearchResults');
const ReleaseCalendar = page(() => import('./pages/ReleaseCalendar'), 'ReleaseCalendar');
const LatestTrailers = page(() => import('./pages/LatestTrailers'), 'LatestTrailers');
const WhatsOnTV = page(() => import('./pages/WhatsOnTV'), 'WhatsOnTV');
const BornToday = page(() => import('./pages/BornToday'), 'BornToday');
const TopBoxOffice = page(() => import('./pages/TopBoxOffice'), 'TopBoxOffice');
const TrendingThisWeek = page(() => import('./pages/TrendingThisWeek'), 'TrendingThisWeek');
const PopularPeople = lazy(() => import('./pages/PopularPeople'));
const PersonDetails = lazy(() => import('./pages/PersonDetails'));
const SerieLatAI = page(() => import('./pages/SerieLatAI'), 'SerieLatAI');
const Login = page(() => import('./pages/Login'), 'Login');
const Register = page(() => import('./pages/Register'), 'Register');
const ForgotPassword = page(() => import('./pages/PasswordReset'), 'ForgotPassword');
const ResetPassword = page(() => import('./pages/PasswordReset'), 'ResetPassword');
const AlertLink = page(() => import('./pages/AlertLink'), 'AlertLink');
const Profile = page(() => import('./pages/Profile'), 'Profile');
const Favorites = page(() => import('./pages/Favorites'), 'Favorites');
const WatchLater = page(() => import('./pages/WatchLater'), 'WatchLater');
const Settings = page(() => import('./pages/Settings'), 'Settings');
const AdminDashboard = page(() => import('./pages/AdminDashboard'), 'AdminDashboard');
const NotFound = page(() => import('./pages/NotFound'), 'NotFound');

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FavoritesProvider>
          <WatchLaterProvider>
            <TrailerProvider>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route path="search" element={<SearchResults />} />

                  <Route path="movie/:id" element={<MediaDetails type="movie" />} />
                  <Route path="series/:id" element={<MediaDetails type="tv" />} />
                  <Route path="person/:id" element={<PersonDetails />} />
                  <Route path="actor/:id" element={<PersonDetails />} />
                  <Route path="popular-people" element={<PopularPeople />} />

                  {/* Browsing: one page, different starting filters */}
                  <Route path="movies" element={<Navigate to="/discover/movies" replace />} />
                  <Route path="discover/movies" element={<Discover key="movies" mediaType="movie" />} />
                  <Route path="discover/tv" element={<Discover key="tv" mediaType="tv" />} />
                  <Route path="genre/:genreId" element={<Discover key="tv-genre" mediaType="tv" />} />
                  <Route path="year/:year" element={<Discover key="tv-year" mediaType="tv" />} />
                  <Route path="movies/genres/:genreId" element={<Discover key="movie-genre" mediaType="movie" />} />
                  <Route path="movies/years/:year" element={<Discover key="movie-year" mediaType="movie" />} />

                  <Route path="best-100" element={<Navigate to="/best-movies" replace />} />
                  <Route path="best-movies" element={<Best100 mediaType="movie" />} />
                  <Route path="best-tv" element={<Best100 mediaType="tv" />} />
                  <Route path="lists" element={<Lists />} />
                  <Route path="lists/:slug" element={<ListPage />} />
                  <Route path="genres" element={<Navigate to="/genres/movies" replace />} />
                  <Route path="genres/movies" element={<Genres mediaType="movie" />} />
                  <Route path="genres/tv" element={<Genres mediaType="tv" />} />
                  <Route path="years" element={<Navigate to="/years/movies" replace />} />
                  <Route path="years/movies" element={<Years mediaType="movie" />} />
                  <Route path="years/tv" element={<Years mediaType="tv" />} />

                  <Route path="tonight" element={<Tonight />} />
                  <Route path="my-shows" element={<MyShows />} />
                  <Route path="guess" element={<GuessMovie />} />
                  <Route path="release-calendar" element={<ReleaseCalendar />} />
                  <Route path="latest-trailers" element={<LatestTrailers />} />
                  <Route path="whats-on-tv" element={<WhatsOnTV />} />
                  <Route path="born-today" element={<BornToday />} />
                  <Route path="top-box-office" element={<TopBoxOffice />} />
                  <Route path="trending" element={<TrendingThisWeek />} />
                  <Route path="serielat-ai" element={<SerieLatAI />} />

                  <Route path="login" element={<Login />} />
                  <Route path="register" element={<Register />} />
                  <Route path="forgot-password" element={<ForgotPassword />} />
                  <Route path="reset-password/:token" element={<ResetPassword />} />
                  <Route path="alerts/:key" element={<AlertLink />} />
                  <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                  <Route path="favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
                  <Route path="watch-later" element={<ProtectedRoute><WatchLater /></ProtectedRoute>} />
                  <Route path="settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                  <Route path="admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </TrailerProvider>
          </WatchLaterProvider>
        </FavoritesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
