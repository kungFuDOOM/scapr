// The townsfolk, as data. `id` also keys the examine line (examine.js) and the
// dialog tree (dialog/trees.js). `home` is the tile they potter about; they
// stay within `radius` tiles of it. `outfit` names an entry in outfits.js.
export const NPCS = [
  {
    id: 'npc:barista', name: 'Maya the Barista', district: 'downtown', home: { x: 1.5, z: -7.5 }, radius: 1.6,
    outfit: 'barista', badge: '#e07a5f',
    appearance: { gender: 'woman', skin: '#b97a55', hair: '#3a261c', shirt: '#e8e2da', pants: '#2c3350' },
  },
  {
    id: 'npc:dockhand', name: 'Dockhand Dre', district: 'harbor', home: { x: 21.5, z: 30.5 }, radius: 3,
    outfit: 'dockhand', badge: '#e9a23b',
    appearance: { gender: 'guy', skin: '#8a5636', hair: '#17141a', shirt: '#3d5878', pants: '#4a4a52' },
  },
  {
    id: 'npc:ranger', name: 'Ranger Oakes', district: 'park', home: { x: 28.5, z: 13.5 }, radius: 2.5,
    outfit: 'ranger', badge: '#5f9460',
    appearance: { gender: 'woman', skin: '#d49a74', hair: '#8c3b25', shirt: '#3f6b42', pants: '#8a7a55' },
  },
  {
    id: 'npc:banker', name: 'Mr. Finch, Banker', district: 'market', home: { x: 11.5, z: -37.5 }, radius: 1.5,
    outfit: 'banker', badge: '#7d6ab0', bank: true,
    appearance: { gender: 'guy', skin: '#f3cfb3', hair: '#8b8f9c', shirt: '#2b2f4a', pants: '#262a42' },
  },
  {
    id: 'npc:dealer', name: 'Vinnie (Motorway Motors)', district: 'westside', home: { x: -49.5, z: -38.5 }, radius: 2,
    outfit: 'banker', badge: '#3ecfb6',
    appearance: { gender: 'guy', skin: '#d49a74', hair: '#23202a', shirt: '#23475c', pants: '#2b2f3c' },
  },
  {
    id: 'npc:stylist', name: 'Tessa (Threads & Fits)', district: 'westside', home: { x: -36.5, z: -38.5 }, radius: 2,
    outfit: 'barista', badge: '#f27d9b',
    appearance: { gender: 'woman', skin: '#e8bc9c', hair: '#8f355c', shirt: '#d96c87', pants: '#342b3c' },
  },
  {
    id: 'npc:fixer', name: 'Kira the Fixer', district: 'westside', home: { x: -52.5, z: -27.5 }, radius: 1.8,
    outfit: 'ranger', badge: '#f2b84b',
    appearance: { gender: 'woman', skin: '#a36846', hair: '#1d1c24', shirt: '#2c3c48', pants: '#242730' },
  },
  {
    id: 'npc:surveyor', name: 'Nell the Surveyor', district: 'greyreach', home: { x: -36.5, z: -86.5 }, radius: 2.2,
    outfit: 'ranger', badge: '#c4b49a',
    appearance: { gender: 'woman', skin: '#c48a62', hair: '#3a2a22', shirt: '#6a5a48', pants: '#3a3834' },
  },
  {
    id: 'npc:forester', name: 'Moss', district: 'ashwood', home: { x: 78.5, z: -92.5 }, radius: 2.4,
    outfit: 'ranger', badge: '#8aaa70',
    appearance: { gender: 'guy', skin: '#a86b42', hair: '#2a241c', shirt: '#3e4a34', pants: '#4a3a2c' },
  },
  {
    id: 'npc:comber', name: 'Ivo', district: 'saltreach', home: { x: 108.5, z: 8.5 }, radius: 2.2,
    outfit: 'dockhand', badge: '#e0c48a',
    appearance: { gender: 'guy', skin: '#d4a07a', hair: '#6a4a30', shirt: '#8a7a62', pants: '#4a4840' },
  },
  {
    id: 'npc:yardmaster', name: 'Soot', district: 'cinderyard', home: { x: -146.5, z: 14.5 }, radius: 2,
    outfit: 'dockhand', badge: '#e08a5a',
    appearance: { gender: 'woman', skin: '#8a5a3c', hair: '#1a1816', shirt: '#5a4034', pants: '#2c2a28' },
  },
  {
    id: 'npc:reeds', name: 'Willa', district: 'reedwash', home: { x: -70.5, z: 86.5 }, radius: 2,
    outfit: 'ranger', badge: '#9aaa78',
    appearance: { gender: 'woman', skin: '#c4946a', hair: '#4a3028', shirt: '#4a5840', pants: '#3a3428' },
  },
];
