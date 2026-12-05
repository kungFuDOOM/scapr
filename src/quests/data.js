// Every quest, as data. `locked` entries are placeholders for later.
export const QUESTS = [
  {
    id: 'timber',
    name: 'Timber for the Ranger',
    giver: 'npc:ranger',
    summary: "Ranger Oakes's trail noticeboard has collapsed, and the squirrels are not helping.",
    objectives: {
      new: 'Talk to Ranger Oakes in Mill Park.',
      active: 'Chop ordinary trees (Downtown or Mill Park) until you carry 5 Logs.',
      ready: 'You have the Logs. Take them to Ranger Oakes in Mill Park.',
      done: 'The noticeboard stands again. Ranger Oakes is delighted.',
    },
    need: { item: 'logs', qty: 5 },
    reward: { skill: 'woodcutting', xp: 150, coins: 250 },
  },
  { id: 'oat-carton', name: 'The Last Oat Carton', locked: true, summary: 'Something has gone missing behind a certain coffee counter.' },
  { id: 'pier-three', name: 'Lost Property, Pier Three', locked: true, summary: 'A crate on the quay is ticking. Probably a clock. Probably.' },
];
