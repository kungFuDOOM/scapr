// What the townsfolk say, as data.
const QUEST = 'timber';
const NEED = 5;
const bye = { label: 'See you around.' };

function chat(lines, back = 'start') {
  return Object.fromEntries(lines.map((text, k) => [
    `chat${k}`, { text, next: k + 1 < lines.length ? `chat${k + 1}` : back },
  ]));
}

export const DIALOGS = {
  'npc:barista': {
    start: 'hello',
    nodes: {
      hello: {
        text: (ctx) => `Morning, ${ctx.player}! Need beans, snacks, or a quick espresso boost?`,
        choices: [
          { label: 'Open Corner Mart', run: (ctx) => ctx.openCity?.('mart') },
          { label: 'How is the coffee trade?', to: 'chat0' },
          { label: 'What do you recommend?', to: 'order' },
          bye,
        ],
      },
      order: {
        text: 'Grab fresh Coffee Beans at the Mart and brew a Street Espresso in Craft & Cook — gives your legs serious bounce!',
        next: 'hello',
      },
      ...chat([
        'Busy. A man ordered a half-caf, quarter-oat, extra-hot iced latte. I am still processing it. Emotionally.',
        'I have spelled one regular\'s name nine different ways. He answers to all of them now.',
        'The giant cup on the roof is not for sale. I have asked.',
      ]),
    },
  },
  'npc:dockhand': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Careful on the quay. Wet planks, loose gulls, and fresh cargo arriving over on East Docks.',
        choices: [{ label: 'What are you working on?', to: 'chat0' }, { label: 'Any fishing tips?', to: 'tips' }, bye],
      },
      tips: {
        text: 'Watch for ripples off the piers. Grill your catch at the shack or food cart for Cooking XP and sprint boosts.',
        next: 'hello',
      },
      ...chat([
        'Counting containers. I got to forty-one, then one of them left.',
        'This vest is so bright that two ships have tried to dock on me.',
        'My lunch is on that crane. Long story. Short rope.',
      ]),
    },
  },
  'npc:ranger': {
    start: (ctx) => ({ new: 'hello', active: 'progress', done: 'thanks' })[ctx.quests.status(QUEST)],
    nodes: {
      hello: {
        text: 'Welcome to Mill Park. Try the red fitness oval north of the bandstand if you want to train your legs!',
        choices: [{ label: 'You look like you need a hand.', to: 'offer' }, { label: 'How are things in the park?', to: 'chat0' }, bye],
      },
      offer: {
        text: 'The trail noticeboard collapsed. Could you bring me 5 Logs? Plain ones, from the ordinary trees. The oaks have lawyers.',
        choices: [
          { label: 'I\'m on it.', to: 'accepted', run: (ctx) => ctx.quests.start(QUEST) },
          { label: 'Not right now.', to: 'later' },
        ],
      },
      later: { text: 'No rush. The noticeboard has already hit the ground.' },
      accepted: { text: 'Splendid. Ordinary trees grow here and Downtown. Come back with 5 Logs in your bag.' },
      progress: {
        text: (ctx) => (ctx.quests.ready(QUEST)
          ? `Now that is a handsome armful. ${NEED} of ${NEED} Logs, as ordered.`
          : `You are carrying ${ctx.quests.progress(QUEST)} of ${NEED} Logs. The noticeboard remains horizontal.`),
        choices: [
          { label: `Hand over ${NEED} Logs.`, to: 'reward', when: (ctx) => ctx.quests.ready(QUEST), run: (ctx) => ctx.quests.complete(QUEST) },
          { label: 'Where do I find them?', to: 'where', when: (ctx) => !ctx.quests.ready(QUEST) },
          { label: 'How are things in the park?', to: 'chat0' },
          bye,
        ],
      },
      where: { text: 'Tap an ordinary tree, here or Downtown. If it looks expensive, it is the wrong tree.', next: 'progress' },
      reward: { text: 'Perfect. Here is something for your trouble, and a few tricks about swinging that hatchet.' },
      thanks: {
        text: 'The noticeboard is upright! It currently says "Please keep off the noticeboard."',
        choices: [{ label: 'How are things in the park?', to: 'chat0' }, bye],
      },
      ...chat([
        'A duck followed me home. We have agreed not to discuss it.',
        'I name every squirrel. Today they are all called Gerald, to save time.',
        'Someone keeps hugging the golden trees. Strictly speaking that is allowed. Strangely, but allowed.',
      ]),
    },
  },
  'npc:banker': {
    start: 'hello',
    nodes: {
      hello: {
        text: (ctx) => `Good day, ${ctx.player}. Finch. Vaults are open and The Exchange across the road is trading live.`,
        choices: [
          { label: 'I\'d like to see my bank.', run: (ctx) => ctx.openBank() },
          { label: 'How is business?', to: 'chat0' },
          bye,
        ],
      },
      ...chat([
        'Steady. A customer deposited forty logs this morning. The vault smells wonderful.',
        'Interest rates? I am personally very interested. The account is not.',
        'It is all play money, naturally. I still iron it.',
      ]),
    },
  },
  'npc:dealer': {
    start: 'hello',
    nodes: {
      hello: {
        text: (ctx) => `Welcome to Motorway Motors, ${ctx.player}! Own a ride so Metro Patrol never complains when you grab the keys.`,
        choices: [
          { label: 'Browse vehicles & paint', run: (ctx) => ctx.openCity?.('motors') },
          { label: 'Any driving tips?', to: 'tips' },
          bye,
        ],
      },
      tips: {
        text: 'Press E near any parked ride to hop in. Hold Space in a turn to drift — clean drifts and courier runs level your Driving skill fast.',
        next: 'hello',
      },
    },
  },
  'npc:stylist': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Fresh fits straight off Westside Strip! Every set comes with signature streetwear colors and headwear.',
        choices: [
          { label: 'Browse Threads & Fits', run: (ctx) => ctx.openCity?.('threads') },
          bye,
        ],
      },
    },
  },
  'npc:fixer': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Looking for honest side hustles — or high-stakes city contracts? Keep your Hacking and Driving sharp.',
        choices: [
          { label: 'Open Hustles & Contracts', run: (ctx) => ctx.openCity?.('jobs') },
          { label: 'How do I lose Wanted Heat?', to: 'heat' },
          bye,
        ],
      },
      heat: {
        text: 'Outrun patrol cruisers until the cooldown bar empties, swing by Pay-N-Clear Auto in Ironworks, craft a Signal Scrambler, or spoof the Alley Terminal at Hacking Lv.2.',
        next: 'hello',
      },
    },
  },
  'npc:surveyor': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Greyreach. The arch still holds, which is more than I can say for the road. Iron and silver are up the slope if you brought a pick.',
        choices: [{ label: 'What is the cut?', to: 'chat0' }, bye],
      },
      ...chat([
        'A ravine. The city calls it a drainage feature. The ravine has not been informed.',
        'Stay on the arch if you are driving. The rope bridge to the east is for people who like regrets.',
      ]),
    },
  },
  'npc:forester': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Ashwood. Ordinary trees, oaks, tall pines, and two goldleaf show-offs. Chop what you can carry.',
        choices: [{ label: 'How do I get back?', to: 'chat0' }, bye],
      },
      ...chat([
        'The rope bridge, if you trust knots. The stone arch, if you trust masons. I trust neither, so I live here.',
      ]),
    },
  },
  'npc:comber': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Saltreach. The sea starts where the sand turns dark. Fish off the last dry step, and do not drive into it.',
        choices: [{ label: 'Find anything good?', to: 'chat0' }, bye],
      },
      ...chat([
        'A boot, a bottle, and a opinion about tourists. The bottle was the best of the three.',
      ]),
    },
  },
  'npc:yardmaster': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Cinder Yard. The steel span is the way back to Ironworks. The boxcars are not a shortcut.',
        choices: [{ label: 'Do the trains run?', to: 'chat0' }, bye],
      },
      ...chat([
        'Not since the timetable rusted. We kept the tracks. They make a better argument than I do.',
      ]),
    },
  },
  'npc:reeds': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Reedwash. The plank bridge is the dry way over. The river is the wet way, and it is not a suggestion.',
        choices: [{ label: 'Any fish?', to: 'chat0' }, bye],
      },
      ...chat([
        'Minnows on the banks, if you stand where the mud is only mostly a trap.',
      ]),
    },
  },
};
