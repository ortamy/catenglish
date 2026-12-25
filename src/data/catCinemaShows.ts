import { CinemaShow } from '../engine/catCinemaEngine';
import { BIRD_OUTSIDE_WINDOW_SHOW } from './cinema/birdOutsideWindow';
import { LIGHTHOUSE_SYMPOSIUM_SHOW } from './cinema/lighthouseSymposium';
import { MISSING_FISH_MYSTERY_SHOW } from './cinema/missingFishMystery';
import { PASSIVE_FAME_SHOW } from './cinema/passiveFame';
import { TINY_BOX_LAB_SHOW } from './cinema/tinyBoxLab';
import { TWO_SOFAS_ONE_PURR_SHOW } from './cinema/twoSofasOnePurr';
import { WHISKERS_BOOKSHOP_SHOW } from './cinema/whiskersBookshop';

export const CAT_CINEMA_SHOWS: CinemaShow[] = [
  MISSING_FISH_MYSTERY_SHOW,
  WHISKERS_BOOKSHOP_SHOW,
  TWO_SOFAS_ONE_PURR_SHOW,
  TINY_BOX_LAB_SHOW,
  BIRD_OUTSIDE_WINDOW_SHOW,
  PASSIVE_FAME_SHOW,
  LIGHTHOUSE_SYMPOSIUM_SHOW,
];
