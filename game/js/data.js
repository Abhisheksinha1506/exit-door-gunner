'use strict';
// INTERF, SOUND, ENVIRO, EPIS1-4, OTHER), 186 .map files, sprite
// archives HEROLOWR/UPPR, weapons/mines/explosions/bloods/manim.
// NFO: "began life as a side-scroller in 1996", DOS/Win16, tools incl
const DATA = (() => {
  const VIEW = { w: 640, h: 400 };
  const GRAV = 1500, JUMP = 470, SPEED = 165;
  const PLAYER = {
    w: 16, h: 24, speed: SPEED, jumpV: JUMP, gravity: GRAV,
    hp: 100, armor: 50, maxHp: 100, maxArmor: 50,
    weapons: {
      pistol:   { dmg: 10, rate: 5,  spread: 0.03, speed: 460, ammo: Infinity, pellets: 1, name: 'Pistol' },
      shotgun:  { dmg: 7,  rate: 2,  spread: 0.14, speed: 380, ammo: 40,      pellets: 5, name: 'Shotgun' },
      chaingun: { dmg: 6,  rate: 10, spread: 0.09, speed: 440, ammo: 160,     pellets: 1, name: 'Chaingun' },
    },
    weapon: 'pistol',
  };
  // levels: solids = [x,y,w,h]; spawn = player start; exit = door
  const LEVELS = [
    {
      name: 'LEVEL A-01 — THE JUNGLE ROAD', theme: 'jungle',
      width: 2200,
      solids: [
        [0, 360, 2200, 40],          // ground
        [300, 300, 90, 12], [520, 240, 90, 12], [740, 300, 90, 12],
        [980, 250, 110, 12], [1200, 310, 90, 12], [1420, 230, 100, 12],
        [1650, 290, 90, 12], [1860, 240, 110, 12],
        [420, 360, 24, 120], [1100, 360, 24, 90], [1560, 360, 24, 110], // pillars
      ],
      spawn: { x: 60, y: 320 },
      exit: { x: 2100, y: 300, w: 40, h: 60 },
      enemies: [
        { type: 'walker', x: 700, y: 330 }, { type: 'walker', x: 1300, y: 320 },
        { type: 'turret', x: 1600, y: 250 }, { type: 'walker', x: 1900, y: 330 },
      ],
      pickups: [
        { type: 'hp', x: 545, y: 210 }, { type: 'ammo', x: 1030, y: 215 },
        { type: 'armor', x: 1470, y: 200 },
      ],
    },
    {
      name: 'LEVEL B-01 — THE FORTRESS', theme: 'fortress',
      width: 2400,
      solids: [
        [0, 360, 2400, 40],
        [200, 300, 100, 12], [450, 240, 100, 12], [700, 300, 100, 12],
        [950, 220, 120, 12], [1200, 290, 100, 12], [1450, 230, 100, 12],
        [1700, 300, 110, 12], [1950, 240, 110, 12],
        [350, 360, 30, 130], [800, 360, 30, 100], [1250, 360, 30, 110], [1800, 360, 30, 100],
      ],
      spawn: { x: 60, y: 320 },
      exit: { x: 2300, y: 290, w: 40, h: 70 },
      enemies: [
        { type: 'walker', x: 500, y: 330 }, { type: 'turret', x: 1000, y: 180 },
        { type: 'walker', x: 1350, y: 320 }, { type: 'heavy', x: 1600, y: 330 },
        { type: 'turret', x: 2000, y: 190 }, { type: 'walker', x: 2150, y: 330 },
      ],
      pickups: [
        { type: 'hp', x: 500, y: 205 }, { type: 'ammo', x: 1000, y: 185 },
        { type: 'armor', x: 1500, y: 195 }, { type: 'hp', x: 2000, y: 200 },
      ],
    },
    {
      name: 'LEVEL A-06 — GUNNER HQ', theme: 'hq',
      width: 2600,
      solids: [
        [0, 360, 2600, 40],
        [250, 290, 100, 12], [500, 230, 100, 12], [750, 300, 100, 12],
        [1000, 210, 120, 12], [1250, 280, 100, 12], [1500, 220, 100, 12],
        [1750, 300, 110, 12], [2000, 240, 110, 12], [2250, 300, 100, 12],
        [400, 360, 30, 120], [900, 360, 30, 90], [1400, 360, 30, 100], [1900, 360, 30, 110], [2300, 360, 30, 90],
      ],
      spawn: { x: 60, y: 320 },
      exit: { x: 2500, y: 280, w: 40, h: 80 },
      enemies: [
        { type: 'walker', x: 450, y: 330 }, { type: 'turret', x: 800, y: 250 },
        { type: 'walker', x: 1100, y: 320 }, { type: 'heavy', x: 1300, y: 330 },
        { type: 'turret', x: 1550, y: 170 }, { type: 'walker', x: 1800, y: 330 },
        { type: 'heavy', x: 2100, y: 330 }, { type: 'turret', x: 2350, y: 250 },
      ],
      pickups: [
        { type: 'hp', x: 550, y: 195 }, { type: 'ammo', x: 1050, y: 175 },
        { type: 'armor', x: 1550, y: 180 }, { type: 'hp', x: 2050, y: 195 },
      ],
    },
  ];
  const ENEMIES = {
    walker: { hp: 30, speed: 55, dmg: 10, score: 100, w: 14, h: 22, color: '#8d6e63', ranged: false },
    heavy:  { hp: 80, speed: 40, dmg: 18, score: 250, w: 18, h: 26, color: '#5d4037', ranged: false },
    turret: { hp: 50, speed: 0,  dmg: 8,  score: 150, w: 18, h: 18, color: '#546e7a', ranged: true },
  };
  return { VIEW, GRAV, JUMP, SPEED, PLAYER, LEVELS, ENEMIES };
})();
if (typeof module !== 'undefined') module.exports = DATA;
