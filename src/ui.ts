// The dialogue layer: a Minecraft-ish dialog panel, stone-button choices and
// cards (title / setback / epilogue), all DOM over the canvas.

export interface UiHandles {
  onAdvance(): void;
  onPick(i: number): void;
  onCardButton(resume: boolean): void;
}

export class Ui {
  readonly dlg: HTMLElement;
  readonly who: HTMLElement;
  readonly txt: HTMLElement;
  readonly choices: HTMLElement;
  readonly card: HTMLElement;
  readonly cardTitle: HTMLElement;
  readonly cardBody: HTMLElement;
  readonly cardBtns: HTMLElement;
  readonly journalBadge: HTMLElement;
  private readonly h: UiHandles;

  constructor(h: UiHandles) {
    this.h = h;
    const css = `
      #dlg {
        position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%);
        width: min(780px, 94vw); padding: 12px 16px 14px;
        background: rgba(8, 6, 4, 0.88); border: 3px solid #000;
        box-shadow: inset 0 0 0 2px #3a3226; color: #f4ecd8;
        font: 400 15px/1.5 ui-monospace, monospace; cursor: pointer; z-index: 22;
        display: none;
      }
      #dlg.show { display: block; }
      #dlg .who { color: #e2ab2f; font-weight: 700; margin-bottom: 4px; }
      #dlg .hint { color: #8d8471; font-size: 11px; margin-top: 6px; }
      #choices {
        position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%);
        width: min(780px, 94vw); z-index: 23; display: none;
        background: rgba(8, 6, 4, 0.88); border: 3px solid #000;
        box-shadow: inset 0 0 0 2px #3a3226; padding: 12px;
        font: 400 14px/1.4 ui-monospace, monospace; color: #f4ecd8;
      }
      #choices.show { display: block; }
      #choices .prompt { margin-bottom: 8px; color: #e2ab2f; font-weight: 700; }
      #choices button {
        display: block; width: 100%; margin: 6px 0; padding: 9px 12px;
        background: #6b6b6b; color: #fff; border: 2px solid #000;
        box-shadow: inset 0 2px 0 #a8a8a8, inset 0 -2px 0 #4b4b4b;
        font: 700 14px ui-monospace, monospace; text-align: left; cursor: pointer;
        text-shadow: 1px 1px 0 #3f3f3f;
      }
      #choices button:hover { background: #7d7d7d; }
      #card {
        position: fixed; inset: 0; display: none; place-items: center; z-index: 24;
        background: rgba(4, 3, 2, 0.72);
      }
      #card.show { display: grid; }
      #card .panel {
        width: min(640px, 92vw); padding: 22px 26px;
        background: rgba(8, 6, 4, 0.95); border: 3px solid #000;
        box-shadow: inset 0 0 0 2px #3a3226; color: #f4ecd8;
        font: 400 15px/1.55 ui-monospace, monospace;
      }
      #card h1 { margin: 0 0 10px; font-size: 22px; color: #e2ab2f; }
      #card .btns { margin-top: 16px; display: flex; gap: 10px; flex-wrap: wrap; }
      #card button {
        padding: 9px 16px; background: #6b6b6b; color: #fff; border: 2px solid #000;
        box-shadow: inset 0 2px 0 #a8a8a8, inset 0 -2px 0 #4b4b4b;
        font: 700 14px ui-monospace, monospace; cursor: pointer;
        text-shadow: 1px 1px 0 #3f3f3f;
      }
      #card button:hover { background: #7d7d7d; }
      #hud {
        position: fixed; top: 44px; right: 8px; z-index: 21; display: flex; gap: 6px;
        font: 700 12px ui-monospace, monospace;
      }
      #hud span {
        background: rgba(8, 6, 4, 0.8); border: 2px solid #000; color: #e2ab2f;
        padding: 4px 8px; box-shadow: inset 0 0 0 1px #3a3226;
      }
    `;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);

    this.dlg = document.createElement('div');
    this.dlg.id = 'dlg';
    this.who = document.createElement('div');
    this.who.className = 'who';
    this.txt = document.createElement('div');
    this.txt.className = 'txt';
    const hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = 'click or press space';
    this.dlg.append(this.who, this.txt, hint);
    this.dlg.addEventListener('click', () => h.onAdvance());
    document.body.append(this.dlg);

    this.choices = document.createElement('div');
    this.choices.id = 'choices';
    document.body.append(this.choices);

    this.card = document.createElement('div');
    this.card.id = 'card';
    const panel = document.createElement('div');
    panel.className = 'panel';
    this.cardTitle = document.createElement('h1');
    this.cardBody = document.createElement('div');
    this.cardBtns = document.createElement('div');
    this.cardBtns.className = 'btns';
    panel.append(this.cardTitle, this.cardBody, this.cardBtns);
    this.card.append(panel);
    document.body.append(this.card);

    this.journalBadge = document.createElement('span');
    const hud = document.createElement('div');
    hud.id = 'hud';
    hud.append(this.journalBadge);
    document.body.append(hud);

    document.addEventListener('keydown', (ev) => {
      if (this.choices.classList.contains('show')) {
        const n =
          ev.key === '1' || ev.key.toLowerCase() === 'a' ? 0 :
          ev.key === '2' || ev.key.toLowerCase() === 'b' ? 1 : -1;
        if (n >= 0) h.onPick(n);
        return;
      }
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        h.onAdvance();
      }
    });
  }

  showLine(who: string, text: string): void {
    this.choices.classList.remove('show');
    this.card.classList.remove('show');
    this.dlg.classList.add('show');
    this.who.textContent = who;
    this.txt.textContent = text;
  }

  showChoices(c: { prompt: string; options: string[] }): void {
    this.dlg.classList.remove('show');
    this.card.classList.remove('show');
    this.choices.classList.add('show');
    this.choices.textContent = '';
    const prompt = document.createElement('div');
    prompt.className = 'prompt';
    prompt.textContent = c.prompt;
    this.choices.append(prompt);
    c.options.forEach((label, i) => {
      const b = document.createElement('button');
      b.textContent = `${i === 0 ? 'A' : 'B'}. ${label}`;
      b.addEventListener('click', () => this.h.onPick(i));
      this.choices.append(b);
    });
  }

  showCard(c: { title: string; body: string; button: string; resume?: boolean }): void {
    this.dlg.classList.remove('show');
    this.choices.classList.remove('show');
    this.card.classList.add('show');
    this.cardTitle.textContent = c.title;
    this.cardBody.textContent = c.body;
    this.cardBtns.textContent = '';
    const mk = (label: string, resume: boolean): void => {
      const b = document.createElement('button');
      b.textContent = label;
      b.addEventListener('click', () => this.h.onCardButton(resume));
      this.cardBtns.append(b);
    };
    mk(c.button, false);
    if (c.resume === true) mk('Resume the case', true);
  }

  hideAll(): void {
    this.dlg.classList.remove('show');
    this.choices.classList.remove('show');
    this.card.classList.remove('show');
  }

  setJournal(n: number): void {
    this.journalBadge.textContent = n === 0 ? 'journal: —' : `journal: ${n} clues`;
  }
}