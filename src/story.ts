// The script: "The Adventure of the Speckled Band" (Arthur Conan Doyle, 1892,
// public domain — full text kept in research/speckled-band.txt), transposed
// into a Minecraft village. Each beat is lines, then an A/B choice whose
// options are played out by the characters before the case moves on.

import type { Sfx } from './audio';
import type { Accessory } from './chars';

export interface Line {
  who: string;
  text: string;
  sfx?: Sfx;
}

export interface ChoiceOpt {
  label: string;
  /** true = the way forward; anything else = setback, choice re-offered. */
  ok?: boolean;
  lines: Line[];
  journal?: string;
}

export interface ActorSpec {
  id: string;
  x: number;
  y: number;
  face: string;
  robe: string;
  dark: string;
  acc?: Accessory[];
  kind?: 'villager' | 'snake' | 'item';
  scale?: number;
  /** ground height: a snake coiled on a head sits at z ≈ 2. */
  z?: number;
}

export interface Beat {
  id: string;
  /** scene id from the registry; 'none' keeps the current scene. */
  scene: string;
  actors?: ActorSpec[];
  lines: Line[];
  choice?: { prompt: string; options: ChoiceOpt[] };
  next?: string;
  card?: { title: string; body: string; button: string };
}

const NARR = '—';
const HOLMES: ActorSpec = {
  id: 'holmes',
  x: 2.5,
  y: 3.4,
  face: 'face_base',
  robe: '#7a5c3e',
  dark: '#5d452e',
  acc: ['deerstalker', 'pipe'],
};
const WATSON: ActorSpec = {
  id: 'watson',
  x: 4.4,
  y: 4.4,
  face: 'face_base',
  robe: '#5d6e5a',
  dark: '#46543f',
  acc: ['mustache'],
};
const HELEN: ActorSpec = {
  id: 'helen',
  x: 3.4,
  y: 1.6,
  face: 'face_base',
  robe: '#e8e4d8',
  dark: '#c9c2b0',
  acc: ['dress'],
};
const ROYLOTT: ActorSpec = {
  id: 'roylott',
  x: 4.6,
  y: 1.8,
  face: 'face_base',
  robe: '#6b4a7c',
  dark: '#4e3560',
  acc: ['spectacles'],
};

function at(a: ActorSpec, x: number, y: number): ActorSpec {
  return { ...a, x, y };
}

export const STORY: Record<string, Beat> = {
  title: {
    id: 'title',
    scene: 'none',
    lines: [],
    card: {
      title: 'The Adventure of the Speckled Band',
      body:
        'A Minecraft village mystery, played out in Baker Lane and at Stoke Moran. ' +
        'You choose how the case is answered; the village acts it out. ' +
        'After A. C. Doyle, 1892.',
      button: 'Begin the case',
    },
  },

  b1: {
    id: 'b1',
    scene: 'baker',
    actors: [at(HOLMES, 2.2, 2.6), at(WATSON, 4.6, 4.2), at(HELEN, 3.2, 1.4)],
    lines: [
      {
        who: NARR,
        text: 'Baker Lane, a quarter past seven in the morning. The village fog is hardly up when a knock comes at No. 221B.',
        sfx: 'knock',
      },
      {
        who: 'Helen Stoner',
        text: 'Pardon the hour, Mr. Holmes. My name is Helen Stoner. I come from Stoke Moran, in Surrey — and I am frightened of my own house.',
      },
      {
        who: 'Holmes',
        text: 'Pray sit down. You have the air of a lady who has not slept in days. Who frightens you?',
        sfx: 'hmm',
      },
    ],
    choice: {
      prompt: 'How does the case begin?',
      options: [
        {
          label: 'Ask what frightens her, before anything else',
          ok: true,
          lines: [
            {
              who: 'Helen Stoner',
              text: 'My twin sister Julia died two years ago, the night before her wedding. She woke me in the dark and said: “Oh, my God! Helen! It was the band! The speckled band!” And then she was dead.',
            },
            {
              who: 'Helen Stoner',
              text: 'The inquest said accident. But I marry next spring — and my stepfather, Dr. Roylott, has begun “repairs” at Stoke Moran. They are no repairs. They are an excuse to move me into Julia’s room.',
            },
            {
              who: 'Helen Stoner',
              text: 'Last night I heard a low whistle, and a hissing like steam from a kettle. There is nowhere else to go.',
            },
            {
              who: 'Holmes',
              text: 'Watson — order the trap for the nine o’clock. We go to Surrey.',
            },
          ],
          journal:
            'Julia Stoner died whispering of “the speckled band”. Helen is being moved into her sister’s room by “repairs” that repair nothing.',
        },
        {
          label: 'Offer tea and a chair first; the case can wait five minutes',
          lines: [
            { who: 'Watson', text: 'Tea, madam? It is barely seven.' },
            {
              who: 'Holmes',
              text: 'There is no time for tea, Watson, and none for her nerve to settle. Ask her what frightens her, quickly.',
            },
            { who: 'NARR', text: 'She does. The rest goes as it should have gone.' },
          ],
        },
      ],
    },
    next: 'b2',
  },

  b2: {
    id: 'b2',
    scene: 'baker',
    actors: [at(HOLMES, 2.2, 2.6), at(WATSON, 4.6, 4.2), at(ROYLOTT, 3.6, 1.6)],
    lines: [
      {
        who: NARR,
        text: 'The visitor does not knock: the door is dashed open and a huge man frames himself in it, his top-hat brushing the crossbar, a hunting-crop swinging in his hand. His breadth seems to span the doorway from side to side.',
        sfx: 'knock',
      },
      {
        who: 'Dr. Roylott',
        text: 'Which of you is Holmes? I am Dr. Grimesby Roylott, of Stoke Moran.',
      },
      { who: 'Holmes', text: 'Pray take a seat.' },
      {
        who: 'Dr. Roylott',
        text: 'I will do nothing of the kind. What has my stepdaughter been saying to you?',
      },
    ],
    choice: {
      prompt: 'Roylott bears down on the room. How does Holmes answer?',
      options: [
        {
          label: 'Deflect, blandly: “But I have heard that the crocuses promise well.”',
          ok: true,
          lines: [
            {
              who: 'Dr. Roylott',
              text: 'Ha! You put me off, do you? I know you, you scoundrel! You are Holmes, the meddler! Holmes, the busybody!',
              sfx: 'sting',
            },
            {
              who: 'Holmes',
              text: 'The crocuses, doctor — now that you have finished shouting. A man who shouts has something to hide.',
            },
            {
              who: 'Dr. Roylott',
              text: 'This is not over, Mr. Holmes. I shall remember it.',
            },
          ],
          journal: 'Roylott shouts but cannot forbid: he fears what Holmes will find at Stoke Moran.',
        },
        {
          label: 'Let Watson rise and put the law to him',
          lines: [
            { who: 'Watson', text: 'Sir — the law has something to say to a man who breaks down doors —' },
            {
              who: 'Dr. Roylott',
              text: 'The law! I am no man’s law, sir. I am a Roylott of Stoke Moran, and I answer to no man.',
              sfx: 'sting',
            },
            { who: 'Holmes', text: 'Watson. Sit down. As I was saying: the crocuses promise well.' },
          ],
        },
      ],
    },
    next: 'b3',
  },

  b3: {
    id: 'b3',
    scene: 'baker',
    actors: [at(HOLMES, 2.4, 2.8), at(WATSON, 4.2, 3.6)],
    lines: [
      {
        who: NARR,
        text: 'At the county court: the mother’s will, and the arithmetic of it.',
        sfx: 'click',
      },
      {
        who: 'Holmes',
        text: 'I have seen the will of the deceased wife. The total income was near eleven hundred at her death; the fall in agricultural prices has cut it to seven hundred and fifty. Each daughter can claim two hundred and fifty a year in case of marriage: one marriage cripples him, two would leave him a pittance.',
      },
    ],
    choice: {
      prompt: 'What does Holmes make of the will?',
      options: [
        {
          label: 'Do the arithmetic aloud: marriage costs Roylott his income',
          ok: true,
          lines: [
            {
              who: 'Holmes',
              text: 'A man who needs his daughters unmarried will do anything to keep them so — and he has the very strongest motives for standing in the way of anything of the sort.',
            },
            {
              who: 'Holmes',
              text: 'When a doctor does go wrong he is the first of criminals. He has nerve, and he has knowledge. Palmer and Pritchard were among the heads of their profession; this man strikes deeper still.',
            },
            { who: 'Holmes', text: 'Take the nine o’clock, Watson. We go to Stoke Moran.' },
          ],
          journal:
            'Motive: while his stepdaughters stay single, Roylott keeps their 250 a year. Marriage costs him everything.',
        },
        {
          label: 'Ask Watson what he makes of it',
          lines: [
            { who: 'Watson', text: 'I make nothing of it, sir. I am a doctor, not an accountant.' },
            {
              who: 'Holmes',
              text: 'Nor am I an accountant, Watson — but the will reads like one: 250 a year to each daughter on marriage, and nothing to Roylott unless they never marry.',
            },
          ],
          journal:
            'Motive: while his stepdaughters stay single, Roylott keeps their 250 a year. Marriage costs him everything.',
        },
      ],
    },
    next: 'b4',
  },

  b4: {
    id: 'b4',
    scene: 'stoke-out',
    actors: [
      at(HOLMES, 13.5, 6.5),
      at(WATSON, 14.5, 7.2),
      at(HELEN, 12.5, 7.0),
      at(ROYLOTT, 15.5, 5.6),
    ],
    lines: [
      {
        who: NARR,
        text: 'Stoke Moran: a stone manor on its hill, scaffolding against the end wall that has been “under repair” for a month past. No workmen anywhere.',
      },
      {
        who: 'Dr. Roylott',
        text: 'This is my house, Mr. Holmes. I permit you over my ground. I permit nothing further.',
      },
      {
        who: NARR,
        text: 'From the laurel bushes darted what seemed a hideous distorted child, threw itself upon the grass writhing, and ran across the lawn into the dark.',
        sfx: 'sting',
      },
      { who: 'Watson', text: 'My God! Did you see it?' },
      {
        who: 'Holmes',
        text: 'It is a nice household. That is the baboon. He is the only creature here I would trust at cards.',
      },
    ],
    choice: {
      prompt: 'How do the detectives press?',
      options: [
        {
          label: 'Ask to walk the rooms of tonight’s case, in daylight',
          ok: true,
          lines: [
            {
              who: 'Holmes',
              text: 'Then walk us through, doctor. We shall look with our own eyes — the beds, the cords, the holes in the walls.',
            },
            {
              who: NARR,
              text: 'He walks them through, because a Roylott does not hide a room from a guest.',
            },
          ],
        },
        {
          label: 'Slip into Julia’s old room unasked, before the walk',
          lines: [
            {
              who: NARR,
              text: 'You are three steps inside when a shutter slams and the doctor’s voice carries over the hill: “I am watching, gentlemen. The rooms are walked at ten.”',
              sfx: 'sting',
            },
            {
              who: 'Holmes',
              text: 'The plan, Watson, not the door: we walk the rooms in daylight, and we watch by night.',
            },
          ],
        },
      ],
    },
    next: 'b5',
  },

  b5: {
    id: 'b5',
    scene: 'stoke-in',
    actors: [at(HOLMES, 2.4, 2.4), at(WATSON, 4.2, 3.4), at(HELEN, 1.6, 1.4)],
    lines: [
      {
        who: 'Holmes',
        text: 'The bed is clamped to the floor. Did you ever see a bed fastened like that before?',
      },
      { who: 'Watson', text: 'No. Perhaps she fears thieves.' },
      {
        who: 'Holmes',
        text: 'Thieves do not whistle, Watson. Look: a bell cord pulled down beside the pillow — and follow it up: no bell at the end of it. A cord that rings nothing.',
      },
      {
        who: 'Holmes',
        text: 'And here, cobwebbed: a ventilator, joining this room to Dr. Roylott’s. A hole for something small and warm to travel through.',
      },
      {
        who: 'Helen Stoner',
        text: 'Julia said she could smell Dr. Roylott’s cigar in the night, through the wall. That is what the ventilator carried.',
      },
    ],
    choice: {
      prompt: 'Which reading of the room is right?',
      options: [
        {
          label: 'The bolted bed: the sleeper is meant to stay put',
          lines: [
            {
              who: 'Watson',
              text: 'The bed, sir — bolted to the floor. She cannot shift an inch in the night.',
            },
            {
              who: 'Holmes',
              text: 'Half of it, Watson. The bed, the dead cord and the hole are one story: something comes down that cord to the pillow, and the sleeper is exactly where it wants her.',
            },
          ],
        },
        {
          label: 'Ventilator + dead cord + bolted bed: one story, not three',
          ok: true,
          lines: [
            {
              who: 'Holmes',
              text: 'All three are the same sentence. A cord that rings no bell is not a bell cord; it is a ladder. And a ladder down from the ventilator lands on the pillow.',
            },
            {
              who: 'Holmes',
              text: 'What comes down is not a ghost, Watson. Ghosts do not travel by cord and ventilator.',
            },
          ],
          journal:
            'Three fixtures, one sentence: a bolted bed, a cord to nothing, a hole between the rooms. Something travels the cord to the pillow.',
        },
      ],
    },
    next: 'b6',
  },

  b6: {
    id: 'b6',
    scene: 'stoke-in',
    actors: [at(HOLMES, 2.4, 2.4), at(WATSON, 4.2, 3.4), at(HELEN, 1.6, 1.4)],
    lines: [
      {
        who: 'Holmes',
        text: 'Miss Stoner: tonight you keep your room on pretence of a headache. When the doctor retires, open your shutter and set the lamp as our signal — then withdraw with everything into the room you used to occupy, the end one, empty now.',
      },
      { who: 'Helen Stoner', text: 'And you?' },
      {
        who: 'Holmes',
        text: 'We spend the night in Julia’s room and investigate the noise. The least sound would be fatal to our plans; we sit without light.',
      },
    ],
    choice: {
      prompt: 'The plan for tonight:',
      options: [
        {
          label: 'Follow it exactly: signal, withdraw, watch in darkness',
          ok: true,
          lines: [
            {
              who: NARR,
              text: 'The lamp goes out at eleven. Over the moor the two detectives come, shoes in hand, guided by one yellow light twinkling in front of them.',
              sfx: 'chime',
            },
          ],
          journal:
            'Plan: Helen signals from the middle window and sleeps in the empty end room; Holmes and Watson watch in the danger room, without light.',
        },
        {
          label: 'Hide in Roylott’s room instead and ambush him',
          lines: [
            {
              who: NARR,
              text: 'You are found within the hour. Roylott locks you in Julia’s old room himself, laughing, and takes the lamp from the window: no signal, no watchers, and a whistle in the dark with nobody at the cord.',
              sfx: 'sting',
            },
            {
              who: 'Holmes',
              text: '(afterwards, generously) The plan was better, Watson. It is always better.',
            },
          ],
        },
      ],
    },
    next: 'vigil',
  },

  vigil: {
    id: 'vigil',
    scene: 'vigil',
    actors: [at(HOLMES, 1.6, 3.4), at(WATSON, 4.3, 2.6)],
    lines: [
      {
        who: NARR,
        text: 'Twelve, one, two, three. The quarters boom over a village that sleeps. In the danger room the shutters are closed and nobody sits with a light.',
      },
      {
        who: NARR,
        text: 'From outside: a night-bird; once at the window a long drawn catlike whine. The cheetah is at liberty.',
        sfx: 'hiss',
      },
      {
        who: NARR,
        text: 'Then a momentary gleam of light up in the direction of the ventilator, and a strong smell of burning oil and heated metal. The doctor has lit his dark lantern.',
      },
      {
        who: NARR,
        text: 'And then, very gentle, soothing: a sound like a small jet of steam escaping from a kettle. The instant that we heard it—',
        sfx: 'hiss',
      },
    ],
    choice: {
      prompt: 'Holmes moves:',
      options: [
        {
          label: 'Strike the match and lash at the cord with the cane',
          ok: true,
          lines: [
            {
              who: NARR,
              text: 'The match flares; the cane lashes furiously at the bell-pull that rings nothing. “You see it, Watson? You see it?” — and in the glare: nothing yet, but the cord is moving.',
              sfx: 'sting',
            },
            {
              who: NARR,
              text: 'A low, clear whistle. Then the most horrible cry: a hoarse yell of pain and fear and anger, that raises the sleepers down in the village.',
              sfx: 'whistle',
            },
            {
              who: 'Holmes',
              text: 'It means that it is all over. Take your pistol, and we will enter Dr. Roylott’s room.',
            },
          ],
        },
        {
          label: 'Hold still: let it come down and see its face',
          lines: [
            {
              who: NARR,
              text: 'You wait. The hissing reaches the pillow of the bolted bed, stops… then the soft scrape of scales going back up the cord, unhurt.',
              sfx: 'hiss',
            },
            {
              who: NARR,
              text: 'From the next room: a lamp dropped, a cry, and silence. Roylott is dead — and the safe is open, the band unaccounted for. The village will say what it likes; Holmes will say nothing.',
              sfx: 'sting',
            },
            { who: 'Holmes', text: '(quietly) Waiting taught us nothing tonight, Watson. Strike the match.' },
          ],
        },
      ],
    },
    next: 'reveal',
  },

  reveal: {
    id: 'reveal',
    scene: 'reveal',
    actors: [
      {
        id: 'roylott',
        x: 4.2,
        y: 2.6,
        face: 'face_base',
        robe: '#b9b9b9',
        dark: '#8f8f8f',
        acc: ['spectacles'],
      },
      {
        id: 'band',
        x: 4.2,
        y: 2.6,
        z: 2.05,
        face: 'face_base',
        robe: '#d8c24a',
        dark: '#7a5a20',
        kind: 'snake',
        scale: 0.55,
      },
      {
        id: 'milk',
        x: 5.2,
        y: 1.2,
        z: 1.05,
        face: 'milk_bucket',
        robe: '#ffffff',
        dark: '#ffffff',
        kind: 'item',
        scale: 0.5,
      },
      at(HOLMES, 1.8, 3.2),
      at(WATSON, 4.6, 4.8),
    ],
    lines: [
      {
        who: NARR,
        text: 'Roylott’s room: a dark lantern on the table, its shutter half open, a brilliant beam upon the iron safe — door ajar. The doctor sits in his grey dressing gown and red slippers, a long lash across his lap, chin cocked, eyes fixed on the corner of the ceiling.',
        sfx: 'click',
      },
      {
        who: NARR,
        text: 'Round his brow is a peculiar yellow band with brownish speckles, bound tightly, as it were.',
      },
      { who: 'Holmes', text: 'The band! The speckled band!', sfx: 'hiss' },
      {
        who: NARR,
        text: 'He makes neither sound nor motion. Then the headgear begins to move: there rears from among his hair the squat diamond-shaped head and the puffed neck of a loathsome serpent.',
      },
      {
        who: 'Holmes',
        text: 'The swamp adder. The deadliest snake in India. Roylott has died within ten seconds of being bitten.',
      },
    ],
    choice: {
      prompt: 'How much of the truth does Holmes tell the inquest?',
      options: [
        {
          label: 'Tell it all: motive, milk, whistle, safe, ventilator, cord',
          lines: [
            {
              who: NARR,
              text: 'The constables write it down; Helen hears it in the village by nightfall: every ugly word, her sister’s name among them.',
            },
            {
              who: 'Holmes',
              text: '(later, to Watson) I spared her the last of it. Grief is not a subject for the coroner’s court.',
            },
          ],
        },
        {
          label: 'Tell them enough: an indiscreet man and his pet; spare the girl the motive',
          ok: true,
          lines: [
            {
              who: NARR,
              text: 'The inquest rules that Dr. Grimesby Roylott met his fate while indiscreetly playing with a dangerous pet. Holmes does not tell the police the whole of it.',
              sfx: 'chime',
            },
            {
              who: 'Holmes',
              text: 'He kept the adder in the safe by day and fed it milk on the saucer beside it; the whistle was its recall; the ventilator and the cord were its road. I will not write the rest for the police, Watson. Some truths are for the dead man only.',
            },
          ],
          journal:
            'Resolution: the band is a swamp adder, trained by whistle, milk-fed, travelling ventilator and cord; Roylott dies of his own pet; Helen keeps her inheritance and her quiet.',
        },
      ],
    },
    next: 'epilogue',
  },

  epilogue: {
    id: 'epilogue',
    scene: 'none',
    lines: [],
    card: {
      title: 'Case closed',
      body:
        'The Adventure of the Speckled Band, played out in a Minecraft village: the will, the ' +
        'repairs, the dead cord, the bolted bed, the ventilator, the milk saucer, and one yellow ' +
        'band with brownish speckles. After A. C. Doyle, 1892 — the whole original tale lives in ' +
        'research/speckled-band.txt beside this game.',
      button: 'Back to the village',
    },
  },
};
