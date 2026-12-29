// What the fight takes from here in place of its 3D picture: the view, its drawings, the portraits.
import { DrawnView, loadDrawn } from './view.js';
import { FilmView, loadFilm } from './film.js';
import { FILM } from './setup.js';
import { N } from './data.js';
const F = `${import.meta.env.BASE_URL}drawn/`;
export const ART = {
  make: (cv, D, o) => new (FILM ? FilmView : DrawnView)(cv, D, o), load: (S, low) => (FILM ? loadFilm(S, low) : loadDrawn(S.units, S.send ?? [], low)),
  face: (u) => `${F}face-${N.who[u.look ?? u.cls ?? u.kind]}.webp`, eyes: (u) => `${import.meta.env.BASE_URL}portraits/${u?.look === 'rogue2' ? 'pharos-13' : 'storm-f1'}.webp`,
};
export const figure = (cls) => `${F}card-${N.who[cls]}.webp`;
