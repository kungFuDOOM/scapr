// What the townsfolk say, as data.
import { QUESTS } from '../quests/data.js';
import { ITEMS } from '../items.js';

const bye = { label: 'See you around.' };

function chat(lines, back = 'start') {
  return Object.fromEntries(lines.map((text, k) => [
    `chat${k}`, { text, next: k + 1 < lines.length ? `chat${k + 1}` : back },
  ]));
}

/**
 * The usual shape of an errand: an offer, a progress check and a reward, hung on
 * the giver's own greeting. `hello` is said before the quest and `thanks` after;
 * `extra` choices stay available throughout.
 */
function errand(id, { hello, hook, offer, yes = 'I\'m on it.', accepted, waiting, hand, where, reward, thanks, extra = [] }) {
  const quest = QUESTS.find((q) => q.id === id);
  const { item, qty } = quest.need;
  const goods = `${qty} ${ITEMS[item].name}`;
  return {
    start: (ctx) => ({ new: 'hello', active: 'progress', done: 'thanks' })[ctx.quests.status(id)],
    nodes: {
      hello: { text: hello, choices: [{ label: hook, to: 'offer' }, ...extra, bye] },
      offer: {
        text: offer,
        choices: [
          { label: yes, to: 'accepted', run: (ctx) => ctx.quests.start(id) },
          { label: 'Not right now.', to: 'later' },
        ],
      },
      later: { text: 'No rush. I will be here. I am always here.' },
      accepted: { text: accepted },
      progress: {
        text: (ctx) => (ctx.quests.ready(id) ? hand : waiting(ctx.quests.progress(id), qty)),
        choices: [
          { label: `Hand over ${goods}.`, to: 'reward', when: (ctx) => ctx.quests.ready(id), run: (ctx) => ctx.quests.complete(id) },
          { label: 'Remind me where to look?', to: 'where', when: (ctx) => !ctx.quests.ready(id) },
          ...extra,
          bye,
        ],
      },
      where: { text: where, next: 'progress' },
      reward: { text: reward },
      thanks: { text: thanks, choices: [...extra, bye] },
    },
  };
}

/** An errand plus small talk. */
const withChat = (tree, lines, more = {}) => ({ ...tree, nodes: { ...tree.nodes, ...more, ...chat(lines) } });

export const DIALOGS = {
  'npc:barista': withChat(errand('oat-carton', {
    hello: (ctx) => `Morning, ${ctx.player}! Beans, snacks, a quick espresso? Anything but oat. We do not talk about the oat.`,
    hook: 'What happened to the oat?',
    offer: 'The last carton. Gone. There is a gull on Harbor Row with a very smug walk. Bring me 4 Minnows and I will negotiate.',
    accepted: 'Minnows gather in the shallows off the piers. Tap the ripples. Do not make eye contact with the gull.',
    waiting: (have, need) => `${have} of ${need} Minnows. The gull has started charging interest.`,
    hand: 'Four Minnows. That is exactly one oat carton at current gull rates.',
    where: 'Off the main pier, Harbor Row. Look for pale ripples and start with those.',
    reward: 'It worked! One carton, one beak mark. Here is your cut, and my grilling notes.',
    thanks: (ctx) => `Morning, ${ctx.player}! Oat is back on the menu. The gull has a loyalty card.`,
    extra: [
      { label: 'Open Corner Mart', run: (ctx) => ctx.openCity?.('mart') },
      { label: 'What do you recommend?', to: 'order' },
      { label: 'How is the coffee trade?', to: 'chat0' },
    ],
  }), [
    'Busy. A man ordered a half-caf, quarter-oat, extra-hot iced latte. I am still processing it. Emotionally.',
    'I have spelled one regular\'s name nine different ways. He answers to all of them now.',
    'The giant cup on the roof is not for sale. I have asked.',
  ], {
    order: {
      text: 'Grab Espresso Beans at the Mart and brew a Double Espresso under City, Artisan. It gives your legs serious bounce!',
      next: 'start',
    },
  }),

  'npc:dockhand': withChat(errand('pier-three', {
    hello: 'Careful on the quay. Wet planks, loose gulls, and one crate on Pier Three that is ticking.',
    hook: 'Ticking?',
    offer: 'Probably a clock. Bring me 2 Copper Bars to brace the lid and we find out from a distance.',
    accepted: 'Mine Copper Ore Downtown or in Quarry Yard, then smelt it under City, Artisan. Take your time. Not too much time.',
    waiting: (have, need) => `${have} of ${need} Copper Bars. It has started ticking in a different key.`,
    hand: 'Those are proper bars. Stand behind me. No, further.',
    where: 'Copper Ore from the orange-flecked rocks, one ore to a bar. City, Artisan, Foundry Smithing.',
    reward: 'It was a clock! Four minutes fast. Here, you earned this, and what I know about hot metal.',
    thanks: 'The clock is on the wall now. We all leave four minutes early. Best thing that ever washed up here.',
    extra: [{ label: 'Any fishing tips?', to: 'tips' }, { label: 'What are you working on?', to: 'chat0' }],
  }), [
    'Counting containers. I got to forty-one, then one of them left.',
    'This vest is so bright that two ships have tried to dock on me.',
    'My lunch is on that crane. Long story. Short rope.',
  ], {
    tips: {
      text: 'Watch for ripples off the piers. Grill your catch under City, Artisan for Cooking XP, and eat it for a sprint boost.',
      next: 'start',
    },
  }),

  'npc:ranger': withChat(errand('timber', {
    hello: 'Welcome to Mill Park. Try the red fitness oval north of the bandstand if you want to train your legs!',
    hook: 'You look like you need a hand.',
    offer: 'The trail noticeboard collapsed. Could you bring me 5 Logs? Plain ones, from the ordinary trees. The oaks have lawyers.',
    accepted: 'Splendid. Ordinary trees grow here and Downtown. Come back with 5 Logs in your bag.',
    waiting: (have, need) => `You are carrying ${have} of ${need} Logs. The noticeboard remains horizontal.`,
    hand: 'Now that is a handsome armful. 5 of 5 Logs, as ordered.',
    where: 'Tap an ordinary tree, here or Downtown. If it looks expensive, it is the wrong tree.',
    reward: 'Perfect. Here is something for your trouble, and a few tricks about swinging that hatchet.',
    thanks: 'The noticeboard is upright! It currently says "Please keep off the noticeboard."',
    extra: [{ label: 'How are things in the park?', to: 'chat0' }],
  }), [
    'A duck followed me home. We have agreed not to discuss it.',
    'I name every squirrel. Today they are all called Gerald, to save time.',
    'Someone keeps hugging the golden trees. Strictly speaking that is allowed. Strangely, but allowed.',
  ]),

  'npc:banker': {
    start: 'hello',
    nodes: {
      hello: {
        text: (ctx) => `Good day, ${ctx.player}. Finch. Vaults are open and The Exchange across the road is trading live.`,
        choices: [
          { label: 'I\'d like to see my bank.', run: (ctx) => ctx.openBank() },
          { label: 'Take me to the trading screen.', run: (ctx) => ctx.openExchange?.() },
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
        text: 'Press E near any ride to hop in, and again to brake and step out. Hold Space in a turn to drift: distance and clean drifts both train Focus.',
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
          { label: 'What suits me?', to: 'chat0' },
          bye,
        ],
      },
      ...chat([
        'Confidence. Failing that, the teal cap. The teal cap forgives a lot.',
        'A racing helmet indoors says "I have somewhere to be". It rarely says where.',
      ]),
    },
  },
  'npc:fixer': {
    start: 'hello',
    nodes: {
      hello: {
        text: 'Looking for honest side hustles, or high-stakes city contracts? Keep your Hacking and Focus sharp.',
        choices: [
          { label: 'Open Hustles & Contracts', run: (ctx) => ctx.openCity?.('jobs') },
          { label: 'How do I lose Wanted Heat?', to: 'heat' },
          bye,
        ],
      },
      heat: {
        text: 'Break line of sight until the bar runs out, pay up at Pay-N-Clear in Ironworks, fire a Signal Scrambler, or spoof the Alley Terminal once your Hacking hits level 5.',
        next: 'hello',
      },
    },
  },

  'npc:surveyor': withChat(errand('cairns', {
    hello: 'Greyreach. The arch still holds, which is more than I can say for my cairns. Three went over in the last blow.',
    hook: 'Can I help rebuild them?',
    offer: 'Bring me 8 Grey Stone off the outcrops. Flat ones if you can. Round ones have ambitions.',
    accepted: 'Follow the ridge path and tap the grey outcrops. Iron and silver sit higher up, if your pick is up to it.',
    waiting: (have, need) => `${have} of ${need} Grey Stone. That is a pile. I need a cairn.`,
    hand: 'Eight good stones. Two of them are even flat.',
    where: 'Grey outcrops, all along the ridge path either side of here. Mind the edge of the cut.',
    reward: 'That will stand another winter. Here is your pay, and a trick for finding the grain in a rock.',
    thanks: 'The cairns are up. If you can see one, you are on the path. If you can see two, you are lost.',
    extra: [{ label: 'What is the cut?', to: 'chat0' }],
  }), [
    'A ravine. The city calls it a drainage feature. The ravine has not been informed.',
    'Stay on the arch if you are driving. The rope bridge to the east is for people who like regrets.',
    'The standing stones? Older than the road, older than the city, still better aligned than either.',
  ]),

  'npc:forester': withChat(errand('pine-tar', {
    hello: 'Ashwood. Ordinary trees, oaks, tall pines, and two goldleaf show-offs. The rope bridge is due a tarring.',
    hook: 'What does that take?',
    offer: 'Pine. Bring me 3 Pine Logs and I will cook the tar out of them. Your Woodcutting wants to be level 15.',
    accepted: 'Look for the tall, narrow ones. If it leans over to tell you something, it is an oak.',
    waiting: (have, need) => `${have} of ${need} Pine Logs. The knots are holding on out of politeness.`,
    hand: 'Smell that. Three logs of pure bridge.',
    where: 'Tall pines, all through Ashwood. Mill Park has a stand of them too.',
    reward: 'Good tar. Good fire under it, too: remember how we built that one. Here is your share.',
    thanks: 'The ropes are tarred. Keep your hands on your own side of them for a week.',
    extra: [{ label: 'How do I get back?', to: 'chat0' }],
  }), [
    'The rope bridge, if you trust knots. The stone arch, if you trust masons. I trust neither, so I live here.',
  ]),

  'npc:comber': withChat(errand('tide-supper', {
    hello: 'Saltreach. The sea starts where the sand turns dark. I have a table, a view, and no supper.',
    hook: 'I could catch you something.',
    offer: 'Mackerel. 4 of them. The amber ripples, with a net, once your Fishing is level 10.',
    accepted: 'Stand on the last dry step and be patient. Do not drive into it. People drive into it.',
    waiting: (have, need) => `${have} of ${need} Mackerel. I have set the table twice.`,
    hand: 'Four! And one of them still arguing. Lovely.',
    where: 'Amber ripples, off this beach or the harbor piers.',
    reward: 'Stay for a plate? No? Then take this, and what I know about tides.',
    thanks: 'Best supper in a month. The gulls watched the whole thing.',
    extra: [{ label: 'Find anything good?', to: 'chat0' }],
  }), [
    'A boot, a bottle, and an opinion about tourists. The bottle was the best of the three.',
  ]),

  'npc:yardmaster': withChat(errand('patchwork', {
    hello: 'Cinder Yard. Mind the rails, mind the crane, and mind the long shed. It is mostly holes held together by paint.',
    hook: 'Does it need patching?',
    offer: 'It needs a miracle, but I will take 6 Copper Ore for flashing. There are seams between the sidings.',
    accepted: 'Orange flecks in dark rock. Do not chip at the wagons. They are load-bearing.',
    waiting: (have, need) => `${have} of ${need} Copper Ore. It rained on my desk this morning.`,
    hand: 'That is a roof, that is. It just does not know it yet.',
    where: 'Copper rocks by the sidings, north and south. Quarry Yard has more if you like the walk.',
    reward: 'Dry as a biscuit. Here is your money, and how to work the forge without losing eyebrows.',
    thanks: 'The long shed is dry. The pigeons have withdrawn their demands.',
    extra: [{ label: 'Do the trains run?', to: 'chat0' }],
  }), [
    'Not since the timetable rusted. We kept the tracks. They make a better argument than I do.',
    'The steel span is the way back to Ironworks. The boxcars are not a shortcut.',
  ]),

  'npc:reeds': withChat(errand('planks', {
    hello: 'Reedwash. The plank bridge is the dry way over. Well. Two boards short of the dry way over.',
    hook: 'Shall I find some boards?',
    offer: '3 Oak Logs would do it. You will want Woodcutting level 5, and dry socks.',
    accepted: 'Oaks grow along both banks. Bring them here and I will do the sawing.',
    waiting: (have, need) => `${have} of ${need} Oak Logs. Step long in the middle until then.`,
    hand: 'Lovely grain. It will float beautifully, which is not the plan.',
    where: 'The broad trees on the river banks, or the east side of Mill Park.',
    reward: 'There. A whole bridge. Take this, and mind how you read a trunk before you swing.',
    thanks: 'Every board where it belongs. I counted them twice, for the novelty.',
    extra: [{ label: 'Any fish?', to: 'chat0' }],
  }), [
    'Minnows on the banks, if you stand where the mud is only mostly a trap.',
  ]),
};
