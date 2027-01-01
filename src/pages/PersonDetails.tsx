import { useTitle } from '../lib/hooks';
import { LANG, t, TMDB_LANG } from '../lib/i18n';
import { personSeo } from '../../shared/seo.js';
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { User, MapPin, Calendar, Briefcase, Star, Film, Tv, Loader2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TMDB_API_KEY, TMDB_BASE_URL } from '../lib/utils';
import { FavoritePersonButton } from '../components/FavoritePersonButton';

interface PersonDetails {
  id: number;
  name: string;
  profile_path: string | null;
  biography: string;
  birthday: string | null;
  place_of_birth: string | null;
  known_for_department: string;
  popularity: number;
}

interface Credit {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  vote_count?: number;
  media_type: 'movie' | 'tv';
}

interface CombinedCredits {
  cast: Credit[];
  crew: Credit[];
}

const PersonDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [person, setPerson] = useState<PersonDetails | null>(null);
  useTitle(person ? personSeo(person.name, LANG) : undefined);
  const [credits, setCredits] = useState<CombinedCredits | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedBio, setExpandedBio] = useState(false);
  const [activeTab, setActiveTab] = useState<'known' | 'movies' | 'tv'>('known');

  useEffect(() => {
    if (id) {
      fetchPersonData(id);
    }
  }, [id]);

  const fetchPersonData = async (personId: string) => {
    try {
      setLoading(true);
      setError(null);

      const [personResponse, creditsResponse] = await Promise.all([
        fetch(`${TMDB_BASE_URL}/person/${personId}?api_key=${TMDB_API_KEY}&language=${TMDB_LANG}`),
        fetch(`${TMDB_BASE_URL}/person/${personId}/combined_credits?api_key=${TMDB_API_KEY}&language=${TMDB_LANG}`)
      ]);

      if (!personResponse.ok || !creditsResponse.ok) {
        throw new Error('Failed to fetch person data');
      }

      const personData = await personResponse.json();
      const creditsData = await creditsResponse.json();

      setPerson(personData);
      // Someone with several roles in one title is listed once per role.
      const once = (list: Credit[]) => [...new Map(list.map(credit => [`${credit.media_type}-${credit.id}`, credit])).values()];
      setCredits({ ...creditsData, cast: once(creditsData.cast), crew: once(creditsData.crew) });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('An error occurred'));
    } finally {
      setLoading(false);
    }
  };

  const calculateAge = (birthday: string | null): number | null => {
    if (!birthday) return null;
    const birthDate = new Date(birthday);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const getKnownForWorks = (): Credit[] => {
    if (!credits) return [];
    const allWorks = [...new Map([...credits.crew, ...credits.cast].map(work => [`${work.media_type}-${work.id}`, work])).values()];
    return allWorks
      .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
      .slice(0, 12);
  };

  const getMovies = (): Credit[] => {
    if (!credits) return [];
    return credits.cast
      .filter(credit => credit.media_type === 'movie')
      .sort((a, b) => {
        const dateA = a.release_date ? new Date(a.release_date).getTime() : 0;
        const dateB = b.release_date ? new Date(b.release_date).getTime() : 0;
        return dateB - dateA;
      });
  };

  const getTVShows = (): Credit[] => {
    if (!credits) return [];
    return credits.cast
      .filter(credit => credit.media_type === 'tv')
      .sort((a, b) => {
        const dateA = a.first_air_date ? new Date(a.first_air_date).getTime() : 0;
        const dateB = b.first_air_date ? new Date(b.first_air_date).getTime() : 0;
        return dateB - dateA;
      });
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-red-500 mx-auto" />
          <p className="text-gray-400">{t('Loading person details...')}</p>
        </div>
      </div>
    );
  }

  if (error || !person) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
          <p className="text-red-400">{error || t('Person not found')}</p>
        </div>
      </div>
    );
  }

  const age = calculateAge(person.birthday);
  const bioLength = person.biography?.length || 0;
  const shouldTruncate = bioLength > 500;

  return (
    <div className="min-h-[70vh] py-8">
      {/* Header Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-12"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Image */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative rounded-2xl overflow-hidden "
            >
              {person.profile_path ? (
                <img
                  src={`https://image.tmdb.org/t/p/w500${person.profile_path}`}
                  alt={person.name}
                  className="w-full h-auto"
                />
              ) : (
                <div className="w-full aspect-[2/3] bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
                  <User className="w-32 h-32 text-gray-600" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
            </motion.div>
          </div>

          {/* Info Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Name */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display text-gray-900 dark:text-white ">
              {person.name}
            </h1>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {person.known_for_department && (
                <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Briefcase className="w-5 h-5 text-red-400" />
                    <span className="muted text-xs">{t('Known For')}</span>
                  </div>
                  <p className="font-semibold">{t(person.known_for_department)}</p>
                </div>
              )}

              {age && (
                <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-5 h-5 text-red-400" />
                    <span className="muted text-xs">{t('Age')}</span>
                  </div>
                  <p className="font-semibold">{age} {t('years')}</p>
                </div>
              )}

              {person.place_of_birth && (
                <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800 col-span-2">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-5 h-5 text-red-400" />
                    <span className="muted text-xs">{t('Place of Birth')}</span>
                  </div>
                  <p className="font-semibold line-clamp-1">{person.place_of_birth}</p>
                </div>
              )}

              <div className="p-4 rounded-xl bg-gray-100 dark:bg-gray-800">
                <div className="flex items-center gap-2 mb-2">
                  <Star className="w-5 h-5 text-red-400" />
                  <span className="muted text-xs">{t('Popularity')}</span>
                </div>
                <p className="font-semibold">{person.popularity.toFixed(1)}</p>
              </div>
            </div>

            {/* Add to Favorites Button */}
            <div className="flex justify-center lg:justify-start">
              <FavoritePersonButton
                person={{
                  id: person.id.toString(),
                  name: person.name,
                  profile_path: person.profile_path,
                  known_for_department: person.known_for_department,
                  popularity: person.popularity
                }}
                variant="button"
              />
            </div>

            {/* Biography */}
            {person.biography && (
              <div className="space-y-3">
                <h2 className="font-display text-3xl">{t('Biography')}</h2>
                <div className="relative">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={expandedBio ? 'expanded' : 'collapsed'}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="text-gray-700 dark:text-gray-300 leading-relaxed"
                    >
                      {shouldTruncate && !expandedBio
                        ? `${person.biography.slice(0, 500)}...`
                        : person.biography}
                    </motion.p>
                  </AnimatePresence>
                  
                  {shouldTruncate && (
                    <button
                      onClick={() => setExpandedBio(!expandedBio)}
                      className="mt-3 flex items-center gap-2 text-red-400 hover:text-red-300 transition-colors font-medium"
                    >
                      {expandedBio ? (
                        <>
                          <span>{t('Show Less')}</span>
                          <ChevronUp className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          <span>{t('Read More')}</span>
                          <ChevronDown className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Works Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab('known')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'known'
                ? 'bg-red-600 text-white '
                : 'bg-gray-900/5 text-gray-700 hover:bg-gray-900/10 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4" />
              <span>{t('Known For')}</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('movies')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'movies'
                ? 'bg-red-600 text-white '
                : 'bg-gray-900/5 text-gray-700 hover:bg-gray-900/10 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4" />
              <span>{t('Movies (')}{getMovies().length})</span>
            </div>
          </button>

          <button
            onClick={() => setActiveTab('tv')}
            className={`px-6 py-3 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'tv'
                ? 'bg-red-600 text-white '
                : 'bg-gray-900/5 text-gray-700 hover:bg-gray-900/10 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
            }`}
          >
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4" />
              <span>{t('TV Shows (')}{getTVShows().length})</span>
            </div>
          </button>
        </div>

        {/* Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'known' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {getKnownForWorks().map((work) => (
                  <WorkCard key={`${work.media_type}-${work.id}`} work={work} />
                ))}
              </div>
            )}

            {activeTab === 'movies' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {getMovies().map((movie) => (
                  <WorkCard key={movie.id} work={movie} />
                ))}
              </div>
            )}

            {activeTab === 'tv' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {getTVShows().map((show) => (
                  <WorkCard key={show.id} work={show} />
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

// Work Card Component
const WorkCard: React.FC<{ work: Credit }> = ({ work }) => {
  const title = work.title || work.name || 'Unknown';
  const year = work.release_date?.split('-')[0] || work.first_air_date?.split('-')[0] || 'N/A';
  const linkTo = work.media_type === 'movie' ? `/movie/${work.id}` : `/series/${work.id}`;

  return (
    <motion.div
      whileHover={{ y: -8 }}
      className="group"
    >
      <Link to={linkTo} className="block">
        <div className="relative rounded-xl overflow-hidden bg-gray-900 transition-all duration-300">
          {work.poster_path ? (
            <img
              src={`https://image.tmdb.org/t/p/w500${work.poster_path}`}
              alt={title}
              className="w-full aspect-[2/3] object-cover group-hover:scale-110 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="w-full aspect-[2/3] bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
              {work.media_type === 'movie' ? (
                <Film className="w-12 h-12 text-gray-600" />
              ) : (
                <Tv className="w-12 h-12 text-gray-600" />
              )}
            </div>
          )}
          
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {work.vote_average > 0 && (
            <div className="absolute top-2 end-2 px-2 py-1 rounded-lg bg-black/80 backdrop-blur-sm">
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                <span className="text-xs font-bold text-white">{work.vote_average.toFixed(1)}</span>
              </div>
            </div>
          )}

          <div className="absolute bottom-0 start-0 end-0 p-3 bg-gradient-to-t from-black to-transparent">
            <h3 className="text-sm font-semibold text-white line-clamp-2 mb-1">{title}</h3>
            <p className="muted text-xs">{year}</p>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default PersonDetails;
