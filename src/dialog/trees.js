// What the townsfolk say, as data. A tree is { start, nodes }. A node is
// { text, next?, choices? }: without choices it waits for "Click to continue"
// and goes to `next` (or closes); `next: 'start'` returns to the opening. A choice is { label, to?, run?, when? }:
// `run(ctx)` happens first, and with no `to` the dialog closes before it runs.
// `text`, `label` and `start` may be functions of ctx = { quests, inventory,
// player: name, openBank() }.

const QUEST = 'timber';
const NEED = 5;
const bye = { label: 'See you around.' };

/** Chain lines of small talk, ending back at `back` ('start' is the opening). */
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
        text: (ctx) => `Morning, ${ctx.player}! Or evening. The sky here refuses to commit.`,
        choices: [{ label: 'How is the coffee trade?', to: 'chat0' }, { label: 'What do you recommend?', to: 'order' }, bye],
      },
      order: {
        text: 'The house special: a flat white so flat that surveyors use it. I am out of cups, though.',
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
        text: 'Careful on the quay. Wet planks, loose gulls.',
        choices: [{ label: 'What are you working on?', to: 'chat0' }, { label: 'Any fishing tips?', to: 'tips' }, bye],
      },
      tips: {
        text: 'Watch for ripples off the piers. Minnows first. The tuna will not take you seriously until much later.',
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
        text: 'Welcome to Mill Park. Please keep off the squirrels.',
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
      // 'start' brings these back to whichever greeting the quest has reached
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
        text: (ctx) => `Good day, ${ctx.player}. Finch. I look after things so that you need not carry them.`,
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
};
