/*
 * Elenco dei posti dove puoi aver visto un film.
 *
 * - id:    nome breve
 * - nome:  testo mostrato
 * - logo:  file dentro la cartella "loghi/". Se manca, si usa il logo di TMDB
 *          (se "tmdb" è indicato) e altrimenti il nome scritto in grande.
 * - tmdb:  id del provider su TMDB, per il logo di riserva
 *
 * Per aggiungere un posto basta copiare una riga e cambiarla.
 */
window.PIATTAFORME = [
  { id: "thespace",   nome: "The Space Cinema",  logo: "loghi/the_space_cinema.svg" },
  { id: "uci",        nome: "UCI Cinemas",       logo: "loghi/uci_cinema.svg" },
  { id: "cinema",     nome: "Cinema",            logo: "" },
  { id: "netflix",    nome: "Netflix",           logo: "loghi/netflix.svg",           tmdb: 8 },
  { id: "prime",      nome: "Prime Video",       logo: "loghi/prime_video.svg",       tmdb: 119 },
  { id: "disney",     nome: "Disney+",           logo: "loghi/disney_plus.svg",       tmdb: 337 },
  { id: "appletv",    nome: "Apple TV+",         logo: "loghi/apple_tv_plus.svg",     tmdb: 350 },
  { id: "now",        nome: "NOW",               logo: "loghi/now.svg",               tmdb: 39 },
  { id: "sky",        nome: "Sky",               logo: "loghi/sky.svg",               tmdb: 29 },
  { id: "paramount",  nome: "Paramount+",        logo: "loghi/paramout_plus.svg",     tmdb: 531 },
  { id: "raiplay",    nome: "RaiPlay",           logo: "loghi/raiplay.svg",           tmdb: 222 },
  { id: "infinity",   nome: "Mediaset Infinity", logo: "loghi/mediaset_infinity.svg", tmdb: 359 },
  { id: "mubi",       nome: "MUBI",              logo: "loghi/mubi.svg",              tmdb: 11 },
  { id: "timvision",  nome: "TIMVISION",         logo: "loghi/timvision.svg",         tmdb: 109 },
  { id: "youtube",    nome: "YouTube",           logo: "loghi/youtube.svg",           tmdb: 188 },
  { id: "tv",         nome: "In TV",             logo: "loghi/tv.svg" },
  { id: "bluray",     nome: "Blu-ray",           logo: "loghi/blu_ray.svg" },
  { id: "dvd",        nome: "DVD",               logo: "loghi/dvd.svg" },
  { id: "altro",      nome: "Altro",             logo: "" },
];
