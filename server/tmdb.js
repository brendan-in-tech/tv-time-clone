const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p';

const DEMO_DATA = {
  trendingShows: [
    { id: 1396, name: 'Breaking Bad', poster_path: '/ggFHVNu6YYI5L9pCfOacjizxPF.jpg', vote_average: 8.9, first_air_date: '2008-01-20', overview: 'A chemistry teacher diagnosed with cancer turns to cooking meth.' },
    { id: 66732, name: 'Stranger Things', poster_path: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg', vote_average: 8.6, first_air_date: '2016-07-15', overview: 'When a young boy vanishes, a small town uncovers a mystery.' },
    { id: 94605, name: 'Arcane', poster_path: '/fqldf2t8ztc9aiwnPHGY3TphOSY.jpg', vote_average: 8.8, first_air_date: '2021-11-06', overview: 'Amid the stark discord of Piltover and Zaun, two sisters fight on rival sides.' },
    { id: 1399, name: 'Game of Thrones', poster_path: '/1XS1oqL89opfnbLl8WnZY1O1uJ2.jpg', vote_average: 8.4, first_air_date: '2011-04-17', overview: 'Nine noble families fight for control over the lands of Westeros.' },
    { id: 82856, name: 'The Mandalorian', poster_path: '/eU1i6eHXlzMOlEq0ku1Rzq7Y4wM.jpg', vote_average: 8.5, first_air_date: '2019-11-12', overview: 'The travels of a lone bounty hunter in the outer reaches of the galaxy.' },
    { id: 76479, name: 'The Boys', poster_path: '/2zmTngn1tew1ZRq40OMpm8Ic3pZ.jpg', vote_average: 8.4, first_air_date: '2019-07-26', overview: 'A group of vigilantes set out to take down corrupt superheroes.' },
  ],
  trendingMovies: [
    { id: 872585, title: 'Oppenheimer', poster_path: '/8Gxv8gSFCU0XGDykEGv7zR1n1ua.jpg', vote_average: 8.1, release_date: '2023-07-21', overview: 'The story of American scientist J. Robert Oppenheimer.' },
    { id: 550, title: 'Fight Club', poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg', vote_average: 8.4, release_date: '1999-10-15', overview: 'An insomniac office worker forms an underground fight club.' },
    { id: 27205, title: 'Inception', poster_path: '/9oGK5exfa6Q8lRWhHZfNvmro4in.jpg', vote_average: 8.4, release_date: '2010-07-16', overview: 'A thief who steals corporate secrets through dream-sharing technology.' },
    { id: 155, title: 'The Dark Knight', poster_path: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg', vote_average: 8.5, release_date: '2008-07-18', overview: 'Batman raises the stakes in his war on crime.' },
    { id: 157336, title: 'Interstellar', poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', vote_average: 8.4, release_date: '2014-11-07', overview: 'A team of explorers travel through a wormhole in space.' },
  ],
  showDetails: {
    1396: {
      id: 1396, name: 'Breaking Bad', poster_path: '/ggFHVNu6YYI5L9pCfOacjizxPF.jpg',
      backdrop_path: '/tsRy63MuVuc7URlKJeeXaxYktiV.jpg', overview: 'A chemistry teacher diagnosed with cancer turns to cooking meth.',
      first_air_date: '2008-01-20', status: 'Ended', number_of_seasons: 5, number_of_episodes: 62,
      genres: [{ id: 18, name: 'Drama' }, { id: 80, name: 'Crime' }],
      networks: [{ name: 'AMC' }],
      seasons: [
        { season_number: 1, episode_count: 7, name: 'Season 1', episodes: [
          { id: 1, episode_number: 1, season_number: 1, name: 'Pilot', overview: 'Diagnosed with cancer, Walter White teams up with Jesse Pinkman.', runtime: 58, air_date: '2008-01-20' },
          { id: 2, episode_number: 2, season_number: 1, name: 'Cat\'s in the Bag...', overview: 'Walt and Jesse attempt to dispose of two bodies.', runtime: 48, air_date: '2008-01-27' },
          { id: 3, episode_number: 3, season_number: 1, name: '...And the Bag\'s in the River', overview: 'Walt must decide whether to kill Krazy-8.', runtime: 48, air_date: '2008-02-10' },
        ]},
      ],
      credits: { cast: [
        { name: 'Bryan Cranston', character: 'Walter White', profile_path: '/fnglr16yO2M8kGJ1O9Q5kcp85dM.jpg' },
        { name: 'Aaron Paul', character: 'Jesse Pinkman', profile_path: '/78AgyLRQDMQkF1uHFR0Mrt2T0gJ.jpg' },
      ]},
      watch_providers: { results: { US: { flatrate: [{ provider_name: 'Netflix', logo_path: '/pbpMk2JmcoNnQwx5JGpXng6W2as.jpg' }] } } },
    },
  },
  movieDetails: {
    550: {
      id: 550, title: 'Fight Club', poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
      backdrop_path: '/52AvEk0GXYWqnDlq7Fk3Uvm0hQR.jpg', overview: 'An insomniac office worker forms an underground fight club.',
      release_date: '1999-10-15', runtime: 139, status: 'Released',
      genres: [{ id: 18, name: 'Drama' }],
      credits: { cast: [
        { name: 'Brad Pitt', character: 'Tyler Durden', profile_path: '/cckcYc2v0yh1tc9Qjrlpt1XDZUk.jpg' },
        { name: 'Edward Norton', character: 'The Narrator', profile_path: '/5XBzD5GlTcq4c9nUJkJW0wVz4L8.jpg' },
      ]},
      watch_providers: { results: { US: { rent: [{ provider_name: 'Amazon Video', logo_path: '/emthpNHZeIX0daGv8hFgHDENpe3.jpg' }] } } },
    },
  },
};

function hasApiKey() {
  return Boolean(process.env.TMDB_API_KEY && process.env.TMDB_API_KEY !== 'your_tmdb_api_key_here');
}

async function tmdbFetch(path, params = {}) {
  if (!hasApiKey()) return null;
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set('api_key', process.env.TMDB_API_KEY);
  for (const [k, v] of Object.entries(params)) {
    if (v != null) url.searchParams.set(k, v);
  }
  const res = await fetch(url);
  if (!res.ok) return null;
  return res.json();
}

export function posterUrl(path, size = 'w342') {
  if (!path) return null;
  return `${IMG_BASE}/${size}${path}`;
}

export function backdropUrl(path) {
  if (!path) return null;
  return `${IMG_BASE}/w780${path}`;
}

export async function searchMulti(query) {
  const data = await tmdbFetch('/search/multi', { query, include_adult: 'false' });
  if (data) {
    return data.results.filter(r => r.media_type === 'tv' || r.media_type === 'movie').slice(0, 20);
  }
  const q = query.toLowerCase();
  const shows = DEMO_DATA.trendingShows.filter(s => s.name.toLowerCase().includes(q));
  const movies = DEMO_DATA.trendingMovies.filter(m => m.title.toLowerCase().includes(q));
  return [
    ...shows.map(s => ({ ...s, media_type: 'tv' })),
    ...movies.map(m => ({ ...m, media_type: 'movie' })),
  ];
}

export async function getTrending(type = 'all', time = 'week') {
  const data = await tmdbFetch(`/trending/${type}/${time}`);
  if (data) return data.results.slice(0, 20);
  if (type === 'movie') return DEMO_DATA.trendingMovies;
  return DEMO_DATA.trendingShows;
}

export async function discoverShows({ genre, status } = {}) {
  const params = { sort_by: 'popularity.desc' };
  if (genre) params.with_genres = genre;
  if (status === 'ongoing') params.with_status = '0';
  if (status === 'ended') params.with_status = '3';
  const data = await tmdbFetch('/discover/tv', params);
  if (data) return data.results.slice(0, 20);
  return DEMO_DATA.trendingShows;
}

export async function discoverMovies({ genre } = {}) {
  const params = { sort_by: 'popularity.desc' };
  if (genre) params.with_genres = genre;
  const data = await tmdbFetch('/discover/movie', params);
  if (data) return data.results.slice(0, 20);
  return DEMO_DATA.trendingMovies;
}

export async function getShowDetails(id) {
  const data = await tmdbFetch(`/tv/${id}`, { append_to_response: 'credits,watch/providers' });
  if (data) return data;
  return DEMO_DATA.showDetails[id] || null;
}

export async function getMovieDetails(id) {
  const data = await tmdbFetch(`/movie/${id}`, { append_to_response: 'credits,watch/providers' });
  if (data) return data;
  return DEMO_DATA.movieDetails[id] || null;
}

export async function getShowSeason(showId, seasonNumber) {
  const data = await tmdbFetch(`/tv/${showId}/season/${seasonNumber}`);
  if (data) return data;
  const show = DEMO_DATA.showDetails[showId];
  return show?.seasons?.find(s => s.season_number === seasonNumber) || null;
}

export async function getGenres(type = 'tv') {
  const data = await tmdbFetch(`/genre/${type}/list`);
  if (data) return data.genres;
  return type === 'tv'
    ? [{ id: 18, name: 'Drama' }, { id: 10765, name: 'Sci-Fi & Fantasy' }, { id: 35, name: 'Comedy' }, { id: 80, name: 'Crime' }]
    : [{ id: 28, name: 'Action' }, { id: 18, name: 'Drama' }, { id: 878, name: 'Science Fiction' }];
}

export async function getRecommendations(showId) {
  const data = await tmdbFetch(`/tv/${showId}/recommendations`);
  if (data?.results?.length) return data.results.slice(0, 10);
  return DEMO_DATA.trendingShows.filter(s => s.id !== showId).slice(0, 6);
}

export { hasApiKey, DEMO_DATA };
