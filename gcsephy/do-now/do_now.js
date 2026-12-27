/* Do Now starters: pick topics and a number of questions, then show them on
   the board. Questions are read from questions.csv in this folder. */
(function () {
  "use strict";

  const BANK_URL = "questions.csv";
  const METHODS_URL = "methods.csv";
  const LETTERS = "ABCDEFGHIJ";
  const METHODS_KEY = "practical-methods"; // its entry in the collapsed set
  const IMAGE_DIR = "images/";
  const STORAGE_KEY = "panphy-do-now";
  const MAX_COUNT = 20;
  const PAPER_ONE_UNITS = ["Energy", "Electricity", "Particle model of matter", "Atomic structure"];
  const BOTH_PAPER_UNITS = ["Working scientifically"]; // skills assessed in every paper
  const CHEVRON_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const CLOSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const GRIP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg>';
  const SWAP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4.5L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.5l1.7-2M20 20v-4.5h-4.5"/></svg>';

  const $ = (id) => document.getElementById(id);
  const els = {
    setup: $("setup"), board: $("board"), units: $("units"), search: $("search"), count: $("count"),
    summary: $("summary"), show: $("show"), list: $("questions"), area: $("board-area"),
    showAll: $("show-all"), lightbox: $("lightbox"), date: $("board-date"),
    sheetView: $("sheet-view"), sheet: $("sheet"), sheetFromSetup: $("sheet-from-setup"),
    methods: $("methods"), chosen: $("chosen"), cards: $("cards"), cardsOpen: $("cards-open"),
    picker: $("picker"), picked: $("picked"), pickSearch: $("pick-search"), more: $("more-below"), pickerMore: $("picker-more"), keys: $("keys"),
    randomOptions: $("random-options"), manualOptions: $("manual-options"),
  };

  const state = {
    bank: [],
    topics: [],          // [{ name, unit, questions }] in bank order
    selected: new Set(), // topic names
    course: "all",       // "all" | "combined"
    target: "9",         // "9": the whole bank | "7": only the priority questions (Target column)
    count: 5,
    mode: "random",      // "random" | "manual"
    picks: [],           // question Numbers ticked by the teacher, in the order ticked
    methods: [],         // practical methods from methods.csv
    methodPicks: [],     // their Numbers, in the order ticked
    collapsed: new Set(), // unit names whose topic lists are folded away
    scale: 1,
    sheetKind: "worksheet", // which page the worksheet preview shows: "worksheet" | "key"
    deck: [],            // flashcards still to learn; the first is the one on screen
    deckSize: 0,
    cardLog: [],         // flashcards answered so far, newest last, for Undo
    fitAnswers: false,   // "Show ALL answers" was pressed: size the board to fit the answers too
    opener: null,        // the control that left the landing page, to give focus back to
    shown: [],           // questions on the board
  };

  // RFC 4180 parser: quoted fields may hold commas, doubled quotes and newlines.
  function parseCsv(text) {
    const rows = [];
    let row = [], field = "", quoted = false;
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
        } else field += c;
      } else if (c === '"') quoted = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    const header = rows.shift().map((h) => h.trim());
    return rows.map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] || "").trim()])));
  }

  // Only general settings are remembered between visits. Ticked topics, picked
  // questions and open units are not: every visit starts with nothing selected
  // and every unit folded.
  function loadPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.course === "combined") state.course = "combined";
      if (saved.target === "7") state.target = "7";
      if (Number.isFinite(saved.count)) state.count = clampCount(saved.count);
      if (Number.isFinite(saved.scale)) state.scale = Math.min(1.6, Math.max(0.6, saved.scale));
    } catch (error) { /* storage unavailable: start fresh */ }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ course: state.course, target: state.target, count: state.count, scale: state.scale }));
    } catch (error) { /* ignore */ }
  }

  function clampCount(value) {
    return Math.min(MAX_COUNT, Math.max(1, Math.round(Number(value) || 1)));
  }

  function allowed(question) {
    if (state.course === "combined" && question.Course === "Separate") return false;
    // Practical methods have no Target column, so the target never hides them.
    if (state.target === "7" && "Target" in question && question.Target !== "7") return false;
    return true;
  }

  function buildTopics() {
    const byName = new Map();
    for (const question of state.bank) {
      if (!byName.has(question.Topic)) byName.set(question.Topic, { name: question.Topic, unit: question.Unit, questions: [] });
      byName.get(question.Topic).questions.push(question);
    }
    state.topics = [...byName.values()];
    const names = new Set(byName.keys());
    state.selected = new Set([...state.selected].filter((name) => names.has(name)));
  }

  function searchTerms() {
    return els.search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  }

  // Question and answer text is matched at the start of words, so "electron"
  // finds "electrons" but a short term such as "rp" does not hit "absorption".
  function wordStarts(text, term) {
    let index = text.indexOf(term);
    while (index >= 0) {
      if (index === 0 || !/[\p{L}\p{N}]/u.test(text[index - 1])) return true;
      index = text.indexOf(term, index + 1);
    }
    return false;
  }

  function searchText(item, fields) {
    if (!item.searchText) item.searchText = plainText(fields.map((field) => item[field]).join(" ")).toLowerCase();
    return item.searchText;
  }

  // A topic matches when every term is in its name or unit, or when the terms
  // left over all appear in one of its questions or answers. Returns null for
  // no match, or the questions that matched on their wording ([] for a name match).
  function topicMatch(topic, terms) {
    const label = `${topic.name} ${topic.unit}`.toLowerCase();
    const rest = terms.filter((term) => !label.includes(term));
    if (!rest.length) return [];
    const hits = topic.questions.filter((question) => allowed(question)
      && rest.every((term) => wordStarts(searchText(question, ["Question", "Answer"]), term)));
    return hits.length ? hits : null;
  }

  function renderTopics() {
    const terms = searchTerms();
    els.units.textContent = "";
    // Skills units (working scientifically) come first, set apart from the content units.
    const units = [...new Set(state.topics.map((topic) => topic.unit))]
      .sort((a, b) => BOTH_PAPER_UNITS.includes(b) - BOTH_PAPER_UNITS.includes(a));
    let shownTopics = 0;

    for (const unit of units) {
      const matches = new Map();
      const topics = state.topics.filter((topic) => {
        if (topic.unit !== unit) return false;
        if (!topic.questions.some(allowed)) return false;
        const hits = topicMatch(topic, terms);
        if (hits) matches.set(topic.name, hits);
        return hits !== null;
      });
      if (!topics.length) continue;
      shownTopics += topics.length;

      const section = document.createElement("section");
      section.className = BOTH_PAPER_UNITS.includes(unit) ? "unit skills-block" : "unit";
      const head = document.createElement("div");
      head.className = "unit-head";
      // A search always shows its matches, whatever is folded away.
      const open = terms.length > 0 || !state.collapsed.has(unit);
      const title = document.createElement("h3");
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "unit-toggle";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.innerHTML = CHEVRON_ICON;
      toggle.append(unit);
      toggle.addEventListener("click", () => {
        state.collapsed.has(unit) ? state.collapsed.delete(unit) : state.collapsed.add(unit);
        refresh();
      });
      title.append(toggle);
      const paper = document.createElement("span");
      paper.className = "unit-paper";
      const chosen = topics.filter((topic) => state.selected.has(topic.name)).length;
      const paperLabel = BOTH_PAPER_UNITS.includes(unit) ? "Both papers" : PAPER_ONE_UNITS.includes(unit) ? "Paper 1" : "Paper 2";
      paper.textContent = `${paperLabel}, ${chosen ? `${chosen} of ${topics.length} selected` : `${topics.length} topics`}`;
      paper.dataset.unit = unit;
      if (chosen) paper.classList.add("has-selection");
      const all = document.createElement("button");
      all.type = "button";
      all.className = "unit-all";
      const everySelected = topics.every((topic) => state.selected.has(topic.name));
      all.textContent = everySelected ? "Clear unit" : "Select unit";
      all.addEventListener("click", () => {
        for (const topic of topics) everySelected ? state.selected.delete(topic.name) : state.selected.add(topic.name);
        refresh();
      });
      head.append(title, paper, all);

      const grid = document.createElement("div");
      grid.className = "topics";
      grid.hidden = !open;
      for (const topic of topics) {
        const label = document.createElement("label");
        label.className = "topic";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = state.selected.has(topic.name);
        input.dataset.topic = topic.name;
        input.addEventListener("change", () => {
          input.checked ? state.selected.add(topic.name) : state.selected.delete(topic.name);
          const picked = topics.filter((item) => state.selected.has(item.name)).length;
          paper.textContent = `${paperLabel}, ${picked ? `${picked} of ${topics.length} selected` : `${topics.length} topics`}`;
          paper.classList.toggle("has-selection", picked > 0);
          refresh(false);
        });
        const body = document.createElement("span");
        const name = document.createElement("span");
        name.className = "topic-name";
        name.textContent = topic.name.replace(/^\(S\)\s*/, "");
        const hits = matches.get(topic.name);
        if (hits.length) {
          // Found through its questions: say how many, and list them on hover.
          const match = document.createElement("small");
          match.className = "topic-match";
          match.textContent = `${hits.length} matching question${hits.length === 1 ? "" : "s"}`;
          label.title = hits.map((question) => plainText(question.Question)).join("\n");
          name.append(match);
        }
        body.append(name);
        // A topic is wholly Combined or wholly Separate Physics only.
        if (topic.questions[0].Course === "Separate") {
          const badge = document.createElement("span");
          badge.className = "badge-s";
          badge.textContent = "S";
          badge.title = "Separate Physics only";
          body.append(badge);
        }
        const count = document.createElement("span");
        count.className = "topic-count";
        count.textContent = topic.questions.filter(allowed).length;
        body.append(count);
        label.append(input, body);
        grid.append(label);
      }
      section.append(head, grid);
      els.units.append(section);
    }

    if (!shownTopics) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "No topics, questions or answers match that search.";
      els.units.append(empty);
    }
  }

  function pool() {
    return state.topics.filter((topic) => state.selected.has(topic.name)).flatMap((topic) => topic.questions.filter(allowed));
  }

  // A word in [square brackets] in a question is shown in bold red (e.g. "must [not] be done").
  // The text without that markup, or the "_" of a subscript, for searching and tooltips.
  function plainText(text) {
    return text.replace(/\[([^\]]+)\]/g, "$1").replace(/_(?=[A-Za-z0-9])/g, "");
  }

  // Superscripts and subscripts. Unicode ones ("m/s²", "R₁") are redrawn as real
  // <sup> and <sub> so they look the same in every font; "_" starts a subscript of
  // letters or digits ("V_p", "R_total"). Superscripts directly followed by subscripts
  // ("⁴₂He") are nuclide notation: drawn stacked, mass number over atomic number, and
  // kept on one line with the symbol.
  const SCRIPTS = /([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)([₀₁₂₃₄₅₆₇₈₉₊₋]+)([A-Za-z]*)|([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)|([₀₁₂₃₄₅₆₇₈₉₊₋]+)|_([A-Za-z0-9]+)/g;
  const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻";
  const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉₊₋";
  const SCRIPT_DIGITS = "0123456789+−";

  function fromScript(run, alphabet) {
    return Array.from(run, (char) => SCRIPT_DIGITS[alphabet.indexOf(char)]).join("");
  }

  function appendText(node, text) {
    const script = (tag, value) => { const part = document.createElement(tag); part.textContent = value; return part; };
    let done = 0;
    for (const match of text.matchAll(SCRIPTS)) {
      if (match.index > done) node.append(text.slice(done, match.index));
      done = match.index + match[0].length;
      if (match[1]) {
        const numbers = document.createElement("span");
        numbers.className = "nuclide-numbers";
        numbers.append(script("span", fromScript(match[1], SUPERSCRIPTS)), script("span", fromScript(match[2], SUBSCRIPTS)));
        const nuclide = document.createElement("span");
        nuclide.className = "nuclide";
        nuclide.append(numbers, match[3]);
        node.append(nuclide);
      } else if (match[4]) node.append(script("sup", fromScript(match[4], SUPERSCRIPTS)));
      else if (match[5]) node.append(script("sub", fromScript(match[5], SUBSCRIPTS)));
      else node.append(script("sub", match[6]));
    }
    if (done < text.length) node.append(text.slice(done));
  }

  function setAnswerText(node, text) {
    node.textContent = "";
    appendText(node, text);
  }

  function setQuestionText(node, text) {
    node.textContent = "";
    text.split(/\[([^\]]+)\]/).forEach((part, index) => {
      if (index % 2) {
        const mark = document.createElement("b");
        mark.className = "neg";
        appendText(mark, part);
        node.append(mark);
      } else if (part) appendText(node, part);
    });
  }

  // Questions that share wording and diagram count as one (units are asked in several topics).
  function questionKey(question) {
    return `${question.Question}|${question.Image}`;
  }

  // Two questions on one diagram can give each other away (one names the
  // component the other asks for), so a diagram appears once per board.
  function clashes(question, taken) {
    return taken.keys.has(questionKey(question)) || (question.Image !== "" && taken.images.has(question.Image));
  }

  function takenBy(questions) {
    return { keys: new Set(questions.map(questionKey)), images: new Set(questions.map((question) => question.Image).filter(Boolean)) };
  }

  // How many of these questions could share one board.
  function uniqueCount(questions) {
    const taken = takenBy([]);
    let count = 0;
    for (const question of questions) {
      if (clashes(question, taken)) continue;
      taken.keys.add(questionKey(question));
      if (question.Image) taken.images.add(question.Image);
      count++;
    }
    return count;
  }

  // The ticked questions that are still in the chosen topics and course, in tick order.
  function pickedQuestions() {
    const available = new Map(pool().map((question) => [question.Number, question]));
    return state.picks.filter((number) => available.has(number)).map((number) => available.get(number));
  }

  // The ticked method tasks that the chosen course allows, in tick order.
  function pickedMethods() {
    const available = new Map(state.methods.filter(allowed).map((method) => [method.Number, method]));
    return state.methodPicks.filter((number) => available.has(number)).map((number) => available.get(number));
  }

  // Required practical methods sit below the topic units in their own block: each one
  // becomes a "put the steps in order" task on the board.
  function renderMethods() {
    const terms = searchTerms();
    const methods = state.methods.filter((method) => allowed(method)
      && terms.every((term) => `${method.Practical} required practical methods rp`.toLowerCase().includes(term)
        || wordStarts(searchText(method, ["Task", "Steps", "Note"]), term)));
    els.methods.textContent = "";
    els.methods.hidden = methods.length === 0;
    if (!methods.length) return;

    const open = terms.length > 0 || !state.collapsed.has(METHODS_KEY);
    const head = document.createElement("div");
    head.className = "unit-head";
    const title = document.createElement("h3");
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "unit-toggle";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.innerHTML = CHEVRON_ICON;
    toggle.append("Required practicals");
    toggle.addEventListener("click", () => {
      state.collapsed.has(METHODS_KEY) ? state.collapsed.delete(METHODS_KEY) : state.collapsed.add(METHODS_KEY);
      refresh();
    });
    title.append(toggle);
    const status = document.createElement("span");
    status.className = "unit-paper";
    const describe = () => {
      const chosen = methods.filter((method) => state.methodPicks.includes(method.Number)).length;
      status.textContent = `Optional, ${chosen ? `${chosen} of ${methods.length} selected` : `${methods.length} methods`}`;
      status.classList.toggle("has-selection", chosen > 0);
    };
    describe();
    head.append(title, status);

    const hint = document.createElement("p");
    hint.className = "hint first";
    hint.textContent = "Not recall questions: students see the steps of a required practical method in a jumbled order and put them in the right order. Ticked practicals are added to the board after the questions.";
    hint.hidden = !open;

    const grid = document.createElement("div");
    grid.className = "topics";
    grid.hidden = !open;
    for (const method of methods) {
      const label = document.createElement("label");
      label.className = "topic";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = state.methodPicks.includes(method.Number);
      input.addEventListener("change", () => {
        if (input.checked) state.methodPicks.push(method.Number);
        else state.methodPicks = state.methodPicks.filter((number) => number !== method.Number);
        describe();
        refresh(false);
      });
      const body = document.createElement("span");
      const name = document.createElement("span");
      name.className = "topic-name";
      name.textContent = method.Practical;
      body.append(name);
      if (method.Course === "Separate") {
        const badge = document.createElement("span");
        badge.className = "badge-s";
        badge.textContent = "S";
        badge.title = "Separate Physics only";
        body.append(badge);
      }
      const count = document.createElement("span");
      count.className = "topic-count";
      count.textContent = `${method.Steps.split("\n").length} steps`;
      body.append(count);
      label.append(input, body);
      grid.append(label);
    }
    els.methods.append(head, hint, grid);
  }

  // Turn a method into a board item: its steps jumbled and lettered, and the
  // answer given as the letters in the correct order.
  function methodItem(method) {
    const steps = method.Steps.split("\n").map((step) => step.trim()).filter(Boolean);
    let order;
    do order = shuffle(steps.map((step, index) => index));
    // Jumble thoroughly: at most one step may stay in its correct place.
    while (steps.length > 2 && order.filter((value, index) => value === index).length > 1);
    const correct = steps.map((step, index) => LETTERS[order.indexOf(index)]).join(", ");
    return {
      Number: method.Number, Topic: method.Practical, Course: method.Course, Image: "",
      Question: `${method.Task} Put the steps in the correct order.`,
      Answer: `Correct order: ${correct}${method.Note ? `\n${method.Note}` : ""}`,
      steps: order.map((stepIndex, position) => ({ letter: LETTERS[position], text: steps[stepIndex] })),
    };
  }

  // The ticked questions in board order. A row is dragged to a new place:
  // anywhere on it with a mouse, by its grip on a touch screen (so that a swipe
  // on the text still scrolls). On the keyboard, the grip takes the arrow keys.
  function renderPicked() {
    const picked = pickedQuestions();
    els.picked.textContent = "";
    els.picked.hidden = picked.length === 0;
    if (!picked.length) return;
    const label = document.createElement("span");
    label.className = "chosen-label";
    label.textContent = "On the board, in this order";
    const list = document.createElement("ol");
    const sortable = picked.length > 1;
    picked.forEach((question, index) => {
      const row = document.createElement("li");
      const order = document.createElement("span");
      order.className = "pick-order";
      order.textContent = index + 1;
      const text = document.createElement("span");
      text.className = "pick-text";
      setQuestionText(text, question.Question);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "pick-remove";
      remove.innerHTML = CLOSE_ICON;
      remove.setAttribute("aria-label", `Remove: ${plainText(question.Question)}`);
      remove.addEventListener("click", () => {
        state.picks = state.picks.filter((number) => number !== question.Number);
        refresh(false);
        // The list was rebuilt: keep the keyboard near the question that went.
        const buttons = els.picked.querySelectorAll(".pick-remove");
        (buttons[Math.min(index, buttons.length - 1)] || els.pickSearch).focus();
      });
      if (sortable) {
        const grip = document.createElement("button");
        grip.type = "button";
        grip.className = "pick-grip";
        grip.innerHTML = GRIP_ICON;
        grip.setAttribute("aria-label", `Reorder with the up and down arrow keys, place ${index + 1} of ${picked.length}: ${plainText(question.Question)}`);
        grip.addEventListener("keydown", (event) => {
          const target = event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 : -1;
          if (target < 0 || target >= picked.length) return;
          event.preventDefault();
          movePick(picked, index, target);
          refresh(false);
          els.picked.querySelectorAll(".pick-grip")[target].focus();
        });
        row.classList.add("draggable");
        row.addEventListener("pointerdown", (event) => startPickDrag(event, list, row, index, picked));
        row.append(grip);
      }
      row.append(order, text, remove);
      list.append(row);
    });
    els.picked.append(label, list);
  }

  // Move one of the shown picks to a new place among them. Picks hidden by the
  // course or target switch keep their places.
  function movePick(picked, from, to) {
    const numbers = picked.map((question) => question.Number);
    numbers.splice(to, 0, numbers.splice(from, 1)[0]);
    const shown = new Set(numbers);
    let next = 0;
    state.picks = state.picks.map((number) => (shown.has(number) ? numbers[next++] : number));
  }

  // Drag a picked question to a new place. The other rows slide aside to show
  // where it will land; Escape puts it back.
  function startPickDrag(event, list, row, index, picked) {
    if (event.button !== 0 || event.target.closest(".pick-remove")) return;
    if (event.pointerType === "touch" && !event.target.closest(".pick-grip")) return;
    const rows = [...list.children];
    const pageY = (clientY) => clientY + window.scrollY;
    const boxes = rows.map((item) => {
      const box = item.getBoundingClientRect();
      return { top: pageY(box.top), height: box.height };
    });
    const own = boxes[index];
    const first = boxes[0].top, last = boxes[boxes.length - 1].top + boxes[boxes.length - 1].height;
    const startY = pageY(event.clientY);
    let clientY = event.clientY, target = index, dragging = false, frame = 0;

    const place = () => {
      const shift = Math.max(first - own.top, Math.min(last - own.height - own.top, pageY(clientY) - startY));
      const centre = own.top + shift + own.height / 2;
      row.style.transform = `translateY(${shift}px)`;
      target = index;
      rows.forEach((item, i) => {
        if (i === index) return;
        const middle = boxes[i].top + boxes[i].height / 2;
        const aside = i < index ? centre < middle : centre > middle;
        if (aside) target += i < index ? -1 : 1;
        item.style.transform = aside ? `translateY(${i < index ? own.height : -own.height}px)` : "";
      });
    };
    // Near the top or bottom of the window, scroll so a long list can be crossed.
    const autoScroll = () => {
      const edge = 60, step = clientY < edge ? -12 : clientY > window.innerHeight - edge ? 12 : 0;
      if (step) { window.scrollBy(0, step); place(); }
      frame = requestAnimationFrame(autoScroll);
    };
    const move = (moveEvent) => {
      clientY = moveEvent.clientY;
      if (!dragging) {
        if (Math.abs(pageY(clientY) - startY) < 5) return;
        dragging = true;
        row.classList.add("dragging");
        list.classList.add("sorting");
        frame = requestAnimationFrame(autoScroll);
      }
      moveEvent.preventDefault();
      place();
    };
    const finish = (commit) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", cancel);
      document.removeEventListener("keydown", escape, true);
      if (!dragging) return;
      cancelAnimationFrame(frame);
      if (commit && target !== index) movePick(picked, index, target);
      refresh(false);
    };
    const drop = () => finish(true);
    const cancel = () => finish(false);
    const escape = (keyEvent) => {
      if (keyEvent.key !== "Escape") return;
      keyEvent.preventDefault();
      keyEvent.stopPropagation();
      finish(false);
    };
    // On the window, so a fast drag that leaves the row is still followed.
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", cancel);
    document.addEventListener("keydown", escape, true);
  }

  function renderPicker() {
    if (state.mode !== "manual") return;
    renderPicked();
    const terms = els.pickSearch.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const scroll = els.picker.scrollTop;
    const boardOrder = pickedQuestions().map((question) => question.Number);
    els.picker.textContent = "";
    let shown = 0;
    for (const topic of state.topics) {
      if (!state.selected.has(topic.name)) continue;
      const questions = topic.questions.filter((question) => allowed(question)
        && terms.every((term) => wordStarts(searchText(question, ["Question", "Answer"]), term)));
      if (!questions.length) continue;
      const heading = document.createElement("h3");
      heading.textContent = topic.name.replace(/^\(S\)\s*/, "");
      els.picker.append(heading);
      for (const question of questions) {
        shown++;
        const order = boardOrder.indexOf(question.Number);
        const row = document.createElement("label");
        row.className = order >= 0 ? "pick checked" : "pick";
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = order >= 0;
        input.addEventListener("change", () => {
          if (input.checked) state.picks.push(question.Number);
          else state.picks = state.picks.filter((number) => number !== question.Number);
          refresh(false);
        });
        const text = document.createElement("span");
        text.className = "pick-text";
        setQuestionText(text, question.Question);
        row.append(input);
        if (order >= 0) {
          const badge = document.createElement("span");
          badge.className = "pick-order";
          badge.textContent = order + 1;
          badge.title = "Position on the board";
          row.append(badge);
        }
        row.append(text);
        const tags = [question.Image && "diagram"];
        for (const label of tags.filter(Boolean)) {
          const tag = document.createElement("span");
          tag.className = "pick-tag";
          tag.textContent = label;
          row.append(tag);
        }
        els.picker.append(row);
      }
    }
    if (!shown) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = state.selected.size ? "No questions match that filter." : "Choose at least one topic above to see its questions.";
      els.picker.append(empty);
    }
    els.picker.scrollTop = scroll;
    updatePickerMore();
  }

  // Say so when more questions are below the bottom of the picker.
  function updatePickerMore() {
    const picker = els.picker;
    els.pickerMore.hidden = picker.scrollHeight - picker.scrollTop - picker.clientHeight < 24;
  }

  function renderSummary() {
    const methodCount = pickedMethods().length;
    const bold = (value) => { const b = document.createElement("b"); b.textContent = value; return b; };
    const addMethods = (alone) => {
      if (methodCount) els.summary.append(alone ? "" : ", ", bold(methodCount), ` required practical${methodCount === 1 ? "" : "s"}`);
    };
    if (state.mode === "manual") {
      const picked = pickedQuestions().length;
      els.show.disabled = els.sheetFromSetup.disabled = els.cardsOpen.disabled = picked + methodCount === 0;
      els.summary.textContent = "";
      if (!picked) {
        if (methodCount) addMethods(true);
        else els.summary.textContent = state.selected.size ? "Tick the questions you want to show." : "Choose at least one topic.";
        return;
      }
      els.summary.append(bold(picked), ` question${picked === 1 ? "" : "s"} picked`);
      addMethods(false);
      return;
    }
    const questions = pool();
    const topicCount = state.topics.filter((topic) => state.selected.has(topic.name) && topic.questions.some(allowed)).length;
    const available = uniqueCount(questions);
    els.show.disabled = els.sheetFromSetup.disabled = els.cardsOpen.disabled = available + methodCount === 0;
    els.summary.textContent = "";
    if (!available) {
      if (methodCount) addMethods(true);
      else els.summary.textContent = "Choose at least one topic.";
      return;
    }
    const showing = Math.min(state.count, available);
    els.summary.append(bold(topicCount), ` topic${topicCount === 1 ? "" : "s"}, `, bold(available), " questions to draw from, showing ", bold(showing));
    addMethods(false);
  }

  // Everything on the landing page that can be folded away: the units and the practical methods.
  function foldableSections() {
    return [...new Set(state.topics.map((topic) => topic.unit)), METHODS_KEY];
  }

  function renderControls() {
    const sections = foldableSections();
    $("fold-all").textContent = sections.length && sections.every((name) => state.collapsed.has(name)) ? "Expand all" : "Collapse all";
    els.count.value = state.count;
    document.querySelectorAll("[data-count]").forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.count) === state.count)));
    document.querySelectorAll("[data-course]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.course === state.course)));
    // The exam statistics deck has a view for each course; open the one that matches the switch.
    $("stats-link").href = `exam-stats/?course=${state.course === "combined" ? "trilogy" : "physics"}`;
    document.querySelectorAll("[data-target]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.target === state.target)));
    document.querySelectorAll("[data-mode]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode)));
    els.randomOptions.hidden = state.mode !== "random";
    els.manualOptions.hidden = state.mode !== "manual";
  }

  // List every ticked topic and practical as a removable chip, so selections
  // inside folded units stay visible.
  function renderChosen() {
    const topics = state.topics.filter((topic) => state.selected.has(topic.name) && topic.questions.some(allowed));
    const practicals = pickedMethods();
    els.chosen.textContent = "";
    els.chosen.hidden = topics.length + practicals.length === 0;
    if (els.chosen.hidden) return;
    const label = document.createElement("span");
    label.className = "chosen-label";
    label.textContent = "Selected";
    els.chosen.append(label);
    const addChip = (text, className, remove) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = className;
      chip.append(text);
      chip.insertAdjacentHTML("beforeend", CLOSE_ICON);
      chip.setAttribute("aria-label", `Remove ${text}`);
      chip.addEventListener("click", () => { remove(); refresh(); });
      els.chosen.append(chip);
    };
    for (const topic of topics) {
      addChip(topic.name.replace(/^\(S\)\s*/, ""), "chip", () => state.selected.delete(topic.name));
    }
    for (const method of practicals) {
      addChip(`Practical: ${method.Practical}`, "chip practical", () => {
        state.methodPicks = state.methodPicks.filter((number) => number !== method.Number);
      });
    }
  }

  function refresh(redrawTopics = true) {
    const restoreFocus = keepFocus();
    if (redrawTopics) { renderTopics(); renderMethods(); }
    renderChosen();
    renderControls();
    renderPicker();
    renderSummary();
    savePrefs();
    restoreFocus();
  }

  // Drawing a list again removes the control in use, and the keyboard would start from the top of
  // the page. Give the focus to the control in the same place in the new list, or the last one.
  function keepFocus() {
    const active = document.activeElement;
    const list = [els.units, els.methods, els.chosen, els.picker].find((node) => node.contains(active));
    if (!list) return () => {};
    const controls = () => [...list.querySelectorAll("button, input")];
    const index = controls().indexOf(active);
    return () => {
      if (active.isConnected) return;
      const now = controls();
      now[Math.min(index, now.length - 1)]?.focus({ preventScroll: true });
    };
  }

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // Draw questions one topic at a time so every selected topic gets a fair share.
  function drawQuestions(count) {
    const groups = shuffle(state.topics.filter((topic) => state.selected.has(topic.name)))
      .map((topic) => shuffle(topic.questions.filter(allowed)))
      .filter((group) => group.length);
    const picked = [];
    const taken = takenBy([]);
    while (picked.length < count && groups.some((group) => group.length)) {
      for (const group of groups) {
        if (picked.length >= count) break;
        while (group.length) {
          const question = group.pop();
          if (clashes(question, taken)) continue;
          taken.keys.add(questionKey(question));
          if (question.Image) taken.images.add(question.Image);
          picked.push(question);
          break;
        }
      }
    }
    return picked;
  }

  function buildCard(question, index) {
    const item = document.createElement("li");
    item.className = question.steps ? "q method" : "q";

    const number = document.createElement("div");
    number.className = "q-num";
    number.textContent = index + 1;

    const body = document.createElement("div");
    const text = document.createElement("p");
    text.className = "q-text";
    setQuestionText(text, question.Question);
    body.append(text);

    if (question.Image) {
      const figure = document.createElement("figure");
      figure.className = "q-figure";
      const zoom = document.createElement("button");
      zoom.type = "button";
      zoom.setAttribute("aria-label", "Enlarge diagram");
      const image = document.createElement("img");
      image.src = IMAGE_DIR + question.Image;
      image.alt = "Diagram for this question";
      image.addEventListener("load", () => {
        if (image.naturalHeight) image.style.setProperty("--ratio", (image.naturalWidth / image.naturalHeight).toFixed(3));
        fitBoard();
      });
      zoom.append(image);
      zoom.addEventListener("click", () => openLightbox(image.src));
      figure.append(zoom);
      body.append(figure);
    }

    if (question.steps) {
      const list = document.createElement("ol");
      list.className = "q-steps";
      for (const step of question.steps) {
        const row = document.createElement("li");
        const letter = document.createElement("b");
        letter.textContent = step.letter;
        row.append(letter, document.createTextNode(step.text));
        list.append(row);
      }
      body.append(list);
    }

    const answer = document.createElement("div");
    answer.className = "q-answer";
    setAnswerText(answer, question.Answer);
    answer.hidden = true;
    body.append(answer);

    const actions = document.createElement("div");
    actions.className = "q-actions";
    const reveal = document.createElement("button");
    reveal.type = "button";
    reveal.className = "ans-btn";
    reveal.textContent = "Answer";
    reveal.setAttribute("aria-pressed", "false");
    reveal.setAttribute("aria-label", `Show answer to question ${index + 1}`);
    reveal.dataset.label = "Show answer to question";
    reveal.addEventListener("click", () => {
      setAnswer(item, answer.hidden);
      syncShowAll();
      // Once the last answer is hidden again the text can go back to full size.
      if (state.fitAnswers && !els.list.querySelector(".q-answer:not([hidden])")) {
        state.fitAnswers = false;
        fitBoard();
      }
      if (!answer.hidden) answer.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    const swap = document.createElement("button");
    swap.type = "button";
    swap.className = "swap-btn";
    swap.innerHTML = SWAP_ICON;
    swap.title = "Swap for a different question";
    swap.setAttribute("aria-label", `Swap question ${index + 1} for a different one`);
    swap.dataset.label = "Swap question";
    swap.dataset.labelEnd = " for a different one";
    swap.addEventListener("click", () => swapQuestion(cardIndex(item)));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-btn";
    remove.innerHTML = CLOSE_ICON;
    remove.title = "Remove this question";
    remove.setAttribute("aria-label", `Remove question ${index + 1}`);
    remove.dataset.label = "Remove question";
    remove.addEventListener("click", () => removeQuestion(cardIndex(item)));
    actions.append(reveal, swap);

    // The remove button sits on the card's corner, out of the text's way.
    item.append(number, body, actions, remove);
    return item;
  }

  function setAnswer(item, visible) {
    item.querySelector(".q-answer").hidden = !visible;
    const button = item.querySelector(".ans-btn");
    button.setAttribute("aria-pressed", String(visible));
    button.textContent = visible ? "Hide" : "Answer";
  }

  function syncShowAll() {
    const answers = [...els.list.querySelectorAll(".q-answer")];
    const allVisible = answers.length > 0 && answers.every((answer) => !answer.hidden);
    els.showAll.setAttribute("aria-pressed", String(allVisible));
    els.showAll.textContent = allVisible ? "Hide ALL answers" : "Show ALL answers";
  }

  function renderBoard() {
    state.fitAnswers = false;
    els.list.textContent = "";
    state.shown.forEach((question, index) => els.list.append(buildCard(question, index)));
    syncBoardEdits();
    syncShowAll();
    fitBoard();
  }

  // Where a card is now: adding and removing questions moves the others.
  function cardIndex(item) {
    return [...els.list.children].indexOf(item);
  }

  // Number the cards (and their button labels) in board order.
  function renumber() {
    [...els.list.children].forEach((item, index) => {
      item.querySelector(".q-num").textContent = index + 1;
      item.querySelectorAll("[data-label]").forEach((button) => {
        button.setAttribute("aria-label", `${button.dataset.label} ${index + 1}${button.dataset.labelEnd || ""}`);
      });
    });
  }

  // A recall question that could join the board: from the chosen topics, not
  // already shown and not sharing a diagram, taken from a topic with the
  // fewest questions showing so the spread stays fair.
  function extraQuestion() {
    if (state.shown.filter((question) => !question.steps).length >= MAX_COUNT) return null;
    const taken = takenBy(state.shown);
    const candidates = pool().filter((question) => !clashes(question, taken));
    if (!candidates.length) return null;
    const showing = (topic) => state.shown.filter((question) => question.Topic === topic).length;
    const fewest = Math.min(...candidates.map((question) => showing(question.Topic)));
    const source = candidates.filter((question) => showing(question.Topic) === fewest);
    return source[Math.floor(Math.random() * source.length)];
  }

  // The board keeps at least one question, and adds only what the topics can give.
  function syncBoardEdits() {
    const single = els.list.children.length <= 1;
    els.list.querySelectorAll(".remove-btn").forEach((button) => { button.disabled = single; });
    const add = $("add-question");
    add.disabled = !extraQuestion();
    add.title = add.disabled ? "No more questions in the chosen topics" : "Add another question (+)";
  }

  // A new question goes after the other recall questions, before any practical methods.
  function addQuestion() {
    const question = extraQuestion();
    if (!question) return;
    let index = state.shown.findIndex((item) => item.steps);
    if (index < 0) index = state.shown.length;
    state.shown.splice(index, 0, question);
    const card = buildCard(question, index);
    els.list.insertBefore(card, els.list.children[index] || null);
    renumber();
    syncBoardEdits();
    syncShowAll();
    fitBoard();
    card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function removeQuestion(index) {
    if (index < 0 || state.shown.length <= 1) return;
    const card = els.list.children[index];
    // Keep the keyboard nearby: on the next card's button, else the one before.
    const refocus = card.contains(document.activeElement);
    state.shown.splice(index, 1);
    card.remove();
    renumber();
    syncBoardEdits();
    syncShowAll();
    if (state.fitAnswers && !els.list.querySelector(".q-answer:not([hidden])")) state.fitAnswers = false;
    fitBoard();
    if (refocus) {
      const next = els.list.children[index] || els.list.children[index - 1];
      const button = next && next.querySelector(".remove-btn:not(:disabled)");
      (button || $("add-question")).focus();
    }
  }

  function swapQuestion(index) {
    if (state.shown[index].steps) return;
    const taken = takenBy(state.shown.filter((question, i) => i !== index));
    taken.keys.add(questionKey(state.shown[index]));
    const candidates = pool().filter((question) => !clashes(question, taken));
    if (!candidates.length) return;
    const sameTopic = candidates.filter((question) => question.Topic === state.shown[index].Topic);
    const source = sameTopic.length ? sameTopic : candidates;
    state.shown[index] = source[Math.floor(Math.random() * source.length)];
    els.list.replaceChild(buildCard(state.shown[index], index), els.list.children[index]);
    syncBoardEdits();
    syncShowAll();
    fitBoard();
  }

  // Choose the largest text size (and one or two columns) at which every
  // question fits on screen; below the minimum readable size the board scrolls.
  // Answers are left out of the measurement so the text never shrinks when
  // one is revealed: the board scrolls instead. "Show ALL answers" is the
  // exception, and refits the board with the answers included.
  function fitBoard() {
    if (els.board.hidden || !state.shown.length) return;
    const list = els.list;
    // Measure without the "More below" strip and without a clipped date; both are put back if needed.
    els.more.hidden = true;
    els.date.style.visibility = "";
    if (els.date.scrollWidth > els.date.clientWidth) els.date.style.visibility = "hidden";
    const style = getComputedStyle(els.area);
    const available = els.area.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const viewport = window.innerHeight;
    const readable = Math.max(22, Math.min(viewport * 0.045, window.innerWidth * 0.05));
    // Going through every answer at once, a little smaller beats scrolling.
    const min = state.fitAnswers ? Math.max(22, readable * 0.75) : readable;
    const max = Math.max(min, viewport * 0.085);
    const two = window.innerWidth >= 900 && state.shown.length > 1;
    // In two columns on a narrow board the buttons may also go under the text, which leaves more words per line.
    const layouts = [{ columns: 1, stacked: false }];
    if (two) layouts.push({ columns: 2, stacked: false });
    if (two && window.innerWidth < 1280) layouts.push({ columns: 2, stacked: true });
    const apply = (layout) => {
      list.style.columnCount = layout.columns;
      list.classList.toggle("stacked", layout.stacked);
    };
    // Whole half-pixels only, so the size applied is exactly a size that was measured.
    const snap = (size) => Math.floor(size * 2) / 2;
    const fits = (size) => {
      list.style.setProperty("--q", `${snap(size)}px`);
      return list.offsetHeight <= available;
    };
    let best = null;
    list.classList.toggle("measuring", !state.fitAnswers);
    for (const layout of layouts) {
      apply(layout);
      if (!fits(min)) continue;
      let low = min, high = max;
      if (fits(max)) low = max;
      else for (let i = 0; i < 8; i++) {
        const mid = (low + high) / 2;
        if (fits(mid)) low = mid; else high = mid;
      }
      if (!best || low > best.size * 1.06) best = { size: low, layout };
    }
    if (!best) best = { size: min, layout: two && state.shown.length > 3 ? layouts[layouts.length - 1] : layouts[0] };
    list.classList.remove("measuring");
    apply(best.layout);
    list.style.setProperty("--q", `${snap(snap(best.size) * state.scale)}px`);
    updateMore();
  }

  // Say so when part of the board is below the bottom edge.
  function updateMore() {
    els.more.hidden = els.board.hidden || els.area.scrollHeight - els.area.scrollTop - els.area.clientHeight < 24;
  }

  // The board, flashcards and worksheet are history entries, so the browser's
  // Back button (or a phone's back swipe) returns to the topics instead of
  // leaving the page.
  function currentView() {
    return (history.state && history.state.view) || "setup";
  }

  function pushView(view) {
    if (currentView() !== view) history.pushState({ view }, "");
  }

  function goBack() {
    if (currentView() === "setup") applyView("setup");
    else history.back();
  }

  function applyView(view) {
    const possible = { setup: true, board: state.shown.length > 0, sheet: state.shown.length > 0, cards: state.deckSize > 0 };
    if (!possible[view]) {
      history.replaceState(null, "");
      view = "setup";
    }
    if (view === "setup" && document.fullscreenElement) document.exitFullscreen();
    els.keys.hidden = true;
    els.lightbox.hidden = true;
    els.setup.hidden = view !== "setup";
    els.board.hidden = view !== "board" && view !== "sheet";
    els.cards.hidden = view !== "cards";
    els.sheetView.hidden = view !== "sheet";
    if (view === "setup") (state.opener && state.opener.isConnected && state.opener !== document.body ? state.opener : els.show).focus();
    else if (view === "sheet") $("sheet-print").focus();
    else if (view === "cards") (state.deck.length ? ($("card").classList.contains("flipped") ? $("card-got") : $("card-reveal")) : $("cards-again")).focus();
    else {
      fitBoard();
      els.showAll.focus();
    }
  }

  function showBoard() {
    const manual = state.mode === "manual";
    const questions = [...(manual ? pickedQuestions() : drawQuestions(state.count)), ...pickedMethods().map(methodItem)];
    if (!questions.length) return;
    els.board.classList.toggle("manual", manual);
    state.shown = questions;
    // A narrow board has room beside the buttons only for the short form ("Wed 7 Oct").
    const dateStyle = window.innerWidth < 1200 ? "short" : "long";
    els.date.textContent = new Date().toLocaleDateString("en-GB", { weekday: dateStyle, day: "numeric", month: dateStyle });
    const arriving = els.board.hidden;
    if (arriving) state.opener = document.activeElement;
    els.setup.hidden = true;
    els.board.hidden = false;
    els.area.scrollTop = 0;
    $("board-more").setAttribute("aria-expanded", "false");
    $("board-more").parentNode.classList.remove("open");
    renderBoard();
    pushView("board");
    if (arriving) els.showAll.focus();
  }

  // A stray press of "New set" part-way through the answers would lose the set.
  function redrawBoard() {
    const answers = [...els.list.querySelectorAll(".q-answer")];
    const revealed = answers.filter((answer) => !answer.hidden).length;
    if (revealed && revealed < answers.length && !window.confirm("Replace all of these questions with a new set?")) return;
    showBoard();
  }

  // Flashcards, for students revising alone: every question in the chosen
  // topics (or the hand-picked ones), one at a time. "Got it" retires a card;
  // "Still learning" sends it to the back of the deck.
  function startCards() {
    const questions = state.mode === "manual" ? pickedQuestions() : pool();
    const seen = new Set();
    const unique = questions.filter((question) => !seen.has(questionKey(question)) && seen.add(questionKey(question)));
    state.deck = shuffle([...unique, ...pickedMethods().map(methodItem)]);
    state.deckSize = state.deck.length;
    state.cardLog = [];
    if (!state.deckSize) return;
    if (els.cards.hidden) state.opener = document.activeElement;
    els.setup.hidden = true;
    els.board.hidden = true;
    els.cards.hidden = false;
    pushView("cards");
    renderCard();
  }

  // Turn the card over. Only the face that is showing can be focused or clicked.
  function flipCard(showAnswer, animate = true) {
    const card = $("card");
    card.classList.toggle("no-anim", !animate);
    card.classList.toggle("flipped", showAnswer);
    if (!animate) void card.offsetWidth; // apply the unanimated state before transitions are allowed again
    card.classList.remove("no-anim");
    $("card-front").inert = showAnswer;
    $("card-back").inert = !showAnswer;
    (showAnswer ? $("card-got") : $("card-reveal")).focus({ preventScroll: true });
  }

  function renderCard() {
    const card = state.deck[0];
    const learned = state.deckSize - state.deck.length;
    $("cards-progress").textContent = `Flashcards, ${learned} of ${state.deckSize} learned`;
    $("card").hidden = !card;
    $("cards-done").hidden = Boolean(card);
    $("cards-undo").disabled = state.cardLog.length === 0;
    if (!card) {
      $("cards-done-text").textContent = `You went through all ${state.deckSize} card${state.deckSize === 1 ? "" : "s"}.`;
      $("cards-again").focus();
      return;
    }
    // A new card always starts question side up, without flipping back in view.
    flipCard(false, false);
    $("card-topic").textContent = card.Topic.replace(/^\(S\)\s*/, "");
    setQuestionText($("card-question"), card.Question);
    setQuestionText($("card-recap"), card.Question);
    const steps = $("card-steps");
    steps.textContent = "";
    steps.hidden = !card.steps;
    for (const step of card.steps || []) {
      const row = document.createElement("li");
      const letter = document.createElement("b");
      letter.textContent = step.letter;
      row.append(letter, document.createTextNode(step.text));
      steps.append(row);
    }
    const figure = $("card-figure");
    figure.hidden = !card.Image;
    // A fresh element each time, so the previous card's diagram never shows while the new one loads.
    const image = document.createElement("img");
    image.alt = "Diagram for this question";
    if (card.Image) image.src = IMAGE_DIR + card.Image;
    figure.replaceChildren(image);
    setAnswerText($("card-answer"), card.Answer);
  }

  function answerCard(learned) {
    const card = state.deck.shift();
    if (!learned) state.deck.push(card);
    state.cardLog.push({ card, learned });
    renderCard();
    document.querySelector(".cards-area").scrollTop = 0;
  }

  // Take back the last "Got it" or "Still learning": that card returns to the front.
  function undoCard() {
    const last = state.cardLog.pop();
    if (!last) return;
    if (!last.learned) state.deck.splice(state.deck.lastIndexOf(last.card), 1);
    state.deck.unshift(last.card);
    renderCard();
  }

  function restartCards() {
    const learned = state.deckSize - state.deck.length;
    if (learned && state.deck.length && !window.confirm("Start again? Your progress through this deck will be lost.")) return;
    startCards();
  }

  function openKeys() {
    els.keys.hidden = false;
    $("keys-close").focus();
  }

  function toggleFullscreen() {
    const root = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const request = root.requestFullscreen || root.webkitRequestFullscreen;
      request?.call(root)?.catch?.(() => {}); // refused by the browser
    }
  }

  // The worksheet is an A4 page built from the questions on the board. The
  // browser's print dialog saves it as a PDF, so no PDF library is needed.
  function renderSheet() {
    const withAnswers = state.sheetKind === "key";
    els.sheet.classList.toggle("key", withAnswers);
    document.querySelectorAll("[data-sheet]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.sheet === state.sheetKind)));
    $("sheet-print").textContent = withAnswers ? "Save answer key PDF" : "Save worksheet PDF";
    const element = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    els.sheet.textContent = "";

    const head = element("header", "sheet-head");
    const topics = [...new Set(state.shown.map((question) => question.Topic.replace(/^\(S\)\s*/, "")))];
    head.append(element("h1", "", withAnswers ? "Do Now: answer key" : "Do Now"),
      element("p", "", `GCSE Physics: ${topics.length > 3 ? `${topics.slice(0, 3).join(", ")} and more` : topics.join(", ")}`));

    const info = element("div", "sheet-info");
    for (const label of ["Name", "Class", "Date"]) info.append(element("span", "", label), element("i"));

    const table = element("table", "sheet-table");
    const columns = element("colgroup");
    columns.append(element("col"), element("col"));
    const headRow = element("tr");
    headRow.append(element("th", "", "Question"), element("th", "", "Answer"));
    const thead = element("thead");
    thead.append(headRow);
    const body = element("tbody");
    state.shown.forEach((question, index) => {
      const row = element("tr");
      const questionCell = element("td");
      const wrap = element("div", "sheet-q");
      const text = element("div");
      setQuestionText(text, question.Question);
      if (question.Image) {
        const image = element("img");
        image.src = IMAGE_DIR + question.Image;
        image.alt = "Diagram for this question";
        text.append(image);
      }
      if (question.steps) {
        const list = element("ol", "sheet-steps");
        for (const step of question.steps) {
          const item = element("li");
          item.append(element("b", "", step.letter), document.createTextNode(step.text));
          list.append(item);
        }
        text.append(list);
      }
      wrap.append(element("b", "", index + 1), text);
      questionCell.append(wrap);
      const answerCell = element("td", "sheet-a");
      if (withAnswers) appendText(answerCell, question.Answer);
      row.append(questionCell, answerCell);
      body.append(row);
    });
    table.append(columns, thead, body);
    els.sheet.append(head, ...(withAnswers ? [] : [info]), table);
  }

  function openSheet() {
    if (!state.shown.length) return;
    state.sheetKind = "worksheet";
    renderSheet();
    els.sheetView.hidden = false;
    pushView("sheet");
    $("sheet-print").focus();
  }

  // Print the page shown in the preview: the worksheet or its answer key.
  async function printSheet() {
    const title = document.title;
    const kind = state.sheetKind;
    await Promise.all([...els.sheet.querySelectorAll("img")].map((image) => image.decode().catch(() => {})));
    // The PDF takes its file name from the page title. en-CA writes the local date as YYYY-MM-DD.
    document.title = `Do Now ${kind === "key" ? "answer key" : "worksheet"} ${new Date().toLocaleDateString("en-CA")}`;
    // print() blocks in some browsers and returns at once in others.
    await new Promise((resolve) => {
      window.addEventListener("afterprint", resolve, { once: true });
      window.print();
    });
    document.title = title;
  }

  function openLightbox(src) {
    els.lightbox.querySelector("img").src = src;
    els.lightbox.hidden = false;
    els.lightbox.querySelector("button").focus();
  }

  function setScale(factor) {
    state.scale = Math.min(1.6, Math.max(0.6, state.scale * factor));
    savePrefs();
    fitBoard();
  }

  function bindEvents() {
    els.search.addEventListener("input", () => { renderTopics(); renderMethods(); });
    $("clear").addEventListener("click", () => { state.selected.clear(); state.methodPicks = []; refresh(); });
    $("fold-all").addEventListener("click", () => {
      const sections = foldableSections();
      state.collapsed = sections.every((name) => state.collapsed.has(name)) ? new Set() : new Set(sections);
      refresh();
    });
    $("select-shown").addEventListener("click", () => {
      els.units.querySelectorAll("input[data-topic]").forEach((input) => state.selected.add(input.dataset.topic));
      refresh();
    });
    document.querySelectorAll("[data-course]").forEach((button) => button.addEventListener("click", () => {
      state.course = button.dataset.course;
      refresh();
    }));
    document.querySelectorAll("[data-target]").forEach((button) => button.addEventListener("click", () => {
      state.target = button.dataset.target;
      refresh();
    }));
    document.querySelectorAll("[data-count]").forEach((button) => button.addEventListener("click", () => {
      state.count = clampCount(button.dataset.count);
      refresh(false);
    }));
    $("count-down").addEventListener("click", () => { state.count = clampCount(state.count - 1); refresh(false); });
    $("count-up").addEventListener("click", () => { state.count = clampCount(state.count + 1); refresh(false); });
    els.count.addEventListener("change", () => { state.count = clampCount(els.count.value); refresh(false); });
    els.show.addEventListener("click", showBoard);
    els.cardsOpen.addEventListener("click", startCards);
    $("cards-restart").addEventListener("click", restartCards);
    $("cards-undo").addEventListener("click", undoCard);
    document.querySelectorAll("[data-keys]").forEach((button) => button.addEventListener("click", openKeys));
    els.keys.addEventListener("click", (event) => { if (event.target === els.keys || event.target.id === "keys-close") els.keys.hidden = true; });
    $("board-more").addEventListener("click", (event) => {
      const open = event.currentTarget.parentNode.classList.toggle("open");
      event.currentTarget.setAttribute("aria-expanded", String(open));
      fitBoard();
    });
    els.more.addEventListener("click", () => els.area.scrollBy({ top: els.area.clientHeight * 0.8, behavior: "smooth" }));
    els.area.addEventListener("scroll", updateMore, { passive: true });
    els.picker.addEventListener("scroll", updatePickerMore, { passive: true });
    new ResizeObserver(updatePickerMore).observe(els.picker);
    els.pickerMore.addEventListener("click", () => els.picker.scrollBy({ top: els.picker.clientHeight * 0.8, behavior: "smooth" }));
    if (window.ResizeObserver) new ResizeObserver(updateMore).observe(els.list);
    window.addEventListener("popstate", (event) => applyView((event.state && event.state.view) || "setup"));
    $("cards-again").addEventListener("click", startCards);
    $("card-reveal").addEventListener("click", () => flipCard(true));
    $("card-unflip").addEventListener("click", () => flipCard(false));
    $("card-again").addEventListener("click", () => answerCard(false));
    $("card-got").addEventListener("click", () => answerCard(true));
    document.querySelectorAll("[data-home]").forEach((button) => button.addEventListener("click", goBack));
    els.sheetFromSetup.addEventListener("click", () => { showBoard(); openSheet(); });
    $("sheet-open").addEventListener("click", openSheet);
    $("sheet-close").addEventListener("click", goBack);
    $("sheet-print").addEventListener("click", printSheet);
    document.querySelectorAll("[data-sheet]").forEach((button) => button.addEventListener("click", () => {
      state.sheetKind = button.dataset.sheet;
      renderSheet();
    }));
    document.querySelectorAll("[data-mode]").forEach((button) => button.addEventListener("click", () => {
      state.mode = button.dataset.mode;
      refresh();
    }));
    els.pickSearch.addEventListener("input", renderPicker);
    $("clear-picks").addEventListener("click", () => { state.picks = []; refresh(false); });

    els.showAll.addEventListener("click", () => {
      const visible = els.showAll.getAttribute("aria-pressed") !== "true";
      els.list.querySelectorAll(".q").forEach((item) => setAnswer(item, visible));
      syncShowAll();
      // With every answer showing, shrink the text if that brings them all on screen.
      state.fitAnswers = visible;
      fitBoard();
    });
    $("reshuffle").addEventListener("click", redrawBoard);
    $("add-question").addEventListener("click", addQuestion);
    $("smaller").addEventListener("click", () => setScale(1 / 1.1));
    $("larger").addEventListener("click", () => setScale(1.1));
    $("fullscreen").addEventListener("click", toggleFullscreen);
    $("back").addEventListener("click", goBack);
    els.lightbox.addEventListener("click", () => { els.lightbox.hidden = true; });

    window.addEventListener("resize", fitBoard);
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      const button = $("fullscreen");
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", active ? "Exit fullscreen" : "Fullscreen");
      fitBoard();
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    document.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (!els.keys.hidden) {
        if (event.key === "Escape" || event.key === "?") els.keys.hidden = true;
        return;
      }
      if (!els.sheetView.hidden) {
        if (event.key === "Escape") goBack();
        return;
      }
      if (!els.lightbox.hidden) {
        if (event.key === "Escape") els.lightbox.hidden = true;
        return;
      }
      if (!els.cards.hidden) {
        const revealed = $("card").classList.contains("flipped");
        if (event.key === "Escape") goBack();
        else if (event.key === "?") openKeys();
        else if (event.key.toLowerCase() === "u") undoCard();
        else if (!state.deck.length) return;
        else if (event.key === "ArrowRight" && revealed) answerCard(true);
        else if (event.key === "ArrowLeft" && revealed) answerCard(false);
        else if (event.key === "ArrowDown" && !revealed) flipCard(true);
        else if (event.key === "ArrowUp" && revealed) flipCard(false);
        return;
      }
      if (els.board.hidden) {
        if (event.key === "Enter" && document.activeElement === els.search && !els.show.disabled) showBoard();
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "a") els.showAll.click();
      else if (key === "n" && state.mode === "random") redrawBoard();
      else if (key === "+" || key === "=") addQuestion();
      else if (key === "?") openKeys();
      else if (key === "f") toggleFullscreen();
      else if (key === "w") openSheet();
      else if (key === "escape" && !document.fullscreenElement) goBack();
      else if (/^[0-9]$/.test(key)) {
        const item = els.list.children[key === "0" ? 9 : Number(key) - 1];
        if (item) item.querySelector(".ans-btn").click();
      }
    });
  }

  async function start() {
    loadPrefs();
    // A reload keeps the history entry but not the board it stood for.
    if (history.state && history.state.view) history.replaceState(null, "");
    bindEvents();
    renderControls();
    try {
      const response = await fetch(BANK_URL, { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      state.bank = parseCsv(await response.text()).filter((question) => question.Question && question.Topic);
      // The method tasks are an extra: the page still works if they fail to load.
      state.methods = await fetch(METHODS_URL, { cache: "no-cache" })
        .then((reply) => (reply.ok ? reply.text() : ""))
        .then((text) => (text ? parseCsv(text).filter((method) => method.Task && method.Steps) : []))
        .catch(() => []);
      buildTopics();
      state.collapsed = new Set(foldableSections()); // every visit starts with all units folded
      refresh();
    } catch (error) {
      els.units.textContent = "";
      const message = document.createElement("p");
      message.className = "empty";
      message.textContent = "The question bank could not be loaded. Check your connection and reload the page.";
      els.units.append(message);
    }
  }

  start();
})();
