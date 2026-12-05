// Every prop must be listed here (browsers cannot scan folders). tools/validate.mjs checks that
// each folder in src/props/ is registered.
import vessel from './props/vessel/index.js';
import door from './props/door/index.js';
import chest from './props/chest/index.js';
import book from './props/book/index.js';
import screen from './props/screen/index.js';

import table from './props/table/index.js';
import chair from './props/chair/index.js';
import money from './props/money/index.js';
import window_ from './props/window/index.js';
import bed from './props/bed/index.js';
import lamp from './props/lamp/index.js';
import clock from './props/clock/index.js';
import couch from './props/couch/index.js';
import fridge from './props/fridge/index.js';
import toaster from './props/toaster/index.js';
import shredder from './props/shredder/index.js';
import folder from './props/folder/index.js';

export const REGISTRY = { vessel, door, chest, book, screen, table, chair, money, window: window_, bed, lamp, clock, couch, fridge, toaster, shredder, folder };
