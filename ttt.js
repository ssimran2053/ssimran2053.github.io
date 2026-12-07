// Playable tic-tac-toe: a JavaScript port of my Java SSMachinePlayer strategy (CSC 133, assignment 3).
// Same move order as the Java version, checked against it on all 457 possible games.
const TTT = (() => {
  const E = "-", M = "M", P = "P", N = 3, CENTER = 1;
  const SIDES = [[0, 1], [1, 0], [1, 2], [2, 1]];
  const CORNERS = [[0, 0], [0, 2], [2, 0], [2, 2]];

  const newBoard = () => Array.from({ length: N }, () => Array(N).fill(E));
  const set = (b, r, c, who) => {
    if (r < 0 || r >= N || c < 0 || c >= N || b[r][c] !== E) return false;
    b[r][c] = who; return true;
  };
  const inRow = (b, r, ch) => b[r].filter(x => x === ch).length;
  const inCol = (b, c, ch) => b.filter(row => row[c] === ch).length;
  const inL = (b, ch) => [0, 1, 2].filter(i => b[i][i] === ch).length;          // top-left to bottom-right
  const inT = (b, ch) => [0, 1, 2].filter(i => b[i][N - 1 - i] === ch).length;  // top-right to bottom-left

  const hasWon = (b, ch) => {
    for (let i = 0; i < N; i++) if (inRow(b, i, ch) === N || inCol(b, i, ch) === N) return true;
    return inL(b, ch) === N || inT(b, ch) === N;
  };
  const status = b => {
    if (hasWon(b, M)) return "machine";
    if (hasWon(b, P)) return "player";
    for (let r = 0; r < N; r++) if (inRow(b, r, E) > 0) return "playing";
    return "draw";
  };

  const playRow = (b, r) => { for (let c = 0; c < N; c++) if (set(b, r, c, M)) return [r, c]; return null; };
  const playCol = (b, c) => { for (let r = 0; r < N; r++) if (set(b, r, c, M)) return [r, c]; return null; };
  const playL = b => { for (let i = 0; i < N; i++) if (set(b, i, i, M)) return [i, i]; return null; };
  const playT = b => { for (let i = 0; i < N; i++) if (set(b, i, N - 1 - i, M)) return [i, N - 1 - i]; return null; };

  // Two of `ch` and one empty cell in a line: take that cell (to win, or to block).
  const completeLine = (b, ch) => {
    for (let i = 0; i < N; i++) {
      if (inRow(b, i, ch) === 2 && inRow(b, i, E) === 1) return playRow(b, i);
      if (inCol(b, i, ch) === 2 && inCol(b, i, E) === 1) return playCol(b, i);
    }
    if (inL(b, ch) === 2 && inL(b, E) === 1) return playL(b);
    if (inT(b, ch) === 2 && inT(b, E) === 1) return playT(b);
    return null;
  };

  // A fork cell: placing `ch` there would make two or more lines with one `ch` and two empties.
  const isForkCell = (b, r, c, ch) => {
    if (b[r][c] !== E) return false;
    let threats = 0;
    if (inRow(b, r, ch) === 1 && inRow(b, r, E) === 2) threats++;
    if (inCol(b, c, ch) === 1 && inCol(b, c, E) === 2) threats++;
    if (r === c && inL(b, ch) === 1 && inL(b, E) === 2) threats++;
    if (r + c === N - 1 && inT(b, ch) === 1 && inT(b, E) === 2) threats++;
    return threats >= 2;
  };
  const takeFirst = (b, cells) => { for (const [r, c] of cells) if (set(b, r, c, M)) return [r, c]; return null; };
  const blockFork = b => {
    const forks = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (isForkCell(b, r, c, P)) forks.push([r, c]);
    if (!forks.length) return null;
    if (forks.length === 1) { const [r, c] = forks[0]; return set(b, r, c, M) ? [r, c] : null; }
    return b[CENTER][CENTER] === M ? takeFirst(b, SIDES) : takeFirst(b, CORNERS);  // two forks: make them block us
  };
  const createFork = b => {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++)
      if (isForkCell(b, r, c, M)) return set(b, r, c, M) ? [r, c] : null;
    return null;
  };

  // The machine's whole strategy, in priority order.
  const STEPS = [
    ["win", b => completeLine(b, M)],
    ["block your win", b => completeLine(b, P)],
    ["block your fork", blockFork],
    ["make a fork", createFork],
    ["take the center", b => takeFirst(b, [[CENTER, CENTER]])],
    ["take a side", b => takeFirst(b, SIDES)],
    ["take a corner", b => takeFirst(b, CORNERS)]
  ];
  const machineMove = b => {
    for (const [why, step] of STEPS) { const cell = step(b); if (cell) return { cell, why }; }
    return null;
  };
  const openingReply = (b, r, c) => {          // first reply: center, or a corner if you took the center
    const cell = r === CENTER && c === CENTER ? CORNERS[0] : [CENTER, CENTER];
    set(b, cell[0], cell[1], M);
    return { cell, why: r === CENTER && c === CENTER ? "take a corner (you took the center)" : "take the center" };
  };

  // One full player turn, following the Java game loop.
  const playerTurn = (b, r, c, isFirstMove) => {
    if (!set(b, r, c, P)) return { ok: false };
    if (isFirstMove) return { ok: true, reply: openingReply(b, r, c), status: "playing" };
    let s = status(b);
    if (s !== "playing") return { ok: true, reply: null, status: s };
    const reply = machineMove(b);
    return { ok: true, reply, status: status(b) };
  };

  // Command-line version: same prompts, messages and game loop as the Java console program (DriverTTT).
  const MSG = {
    welcome: "Welcome to your unproductive time of the day!\nEnter valid row, column numbers separated by a space!\n\n",
    prompt: "Enter two numbers (0, 1, or 2) separated by a space, or 'q' to quit: ",
    invalid: "Invalid input! Try again.\n",
    notFree: (r, c) => `cell  [${r}, ${c}] is not available!\n`,
    machine: "Try again - this time machine outsmarted you!\n\n",
    player: "\nCongratulations you have outsmarted the computer!!\n\n",
    draw: "That round was a draw; let's play another round!\n\n",
    cleared: "Board cleared!\n\n",
    again: "Beginning another round; type \"q\" to quit!\n\n",
    quit: "Good bye - game over, come again ASAP and waste more time!\n"
  };
  const printBoard = b => "\n" + b.map(row => row.map(x => x + " ").join("") + "\n").join("") + "\n";
  // Same checks as readInputData(): "q" quits; anything but two whole numbers from 0 to 2 is invalid.
  const parseLine = line => {
    const tokens = line.trim().split(/\s+/);
    if (tokens.length === 1 && tokens[0].toLowerCase() === "q") return { quit: true };
    if (tokens.length !== 2 || !tokens.every(t => /^[+-]?\d+$/.test(t))) return { invalid: true };
    const [r, c] = tokens.map(Number);
    if (r < 0 || r >= N || c < 0 || c >= N) return { invalid: true };
    return { r, c };
  };
  const consoleGame = () => {
    let b = newBoard(), first = true, done = false;
    return {
      start: () => MSG.welcome + printBoard(b) + MSG.prompt,
      get done() { return done; },
      input(line) {
        if (done) return "";
        const mv = parseLine(line);
        if (mv.quit) { done = true; return MSG.quit; }
        if (mv.invalid) return MSG.invalid + MSG.prompt;
        if (b[mv.r][mv.c] !== E) return MSG.notFree(mv.r, mv.c) + MSG.prompt;
        const res = playerTurn(b, mv.r, mv.c, first);
        first = false;
        let out = printBoard(b);
        if (res.status === "playing") return out + MSG.prompt;
        out += MSG[res.status] + MSG.cleared + MSG.again;
        b = newBoard(); first = true;
        return out + printBoard(b) + MSG.prompt;
      }
    };
  };

  return { newBoard, playerTurn, status, consoleGame, E, M, P };
})();
if (typeof module !== "undefined") module.exports = TTT;

/* ---------- Board UI (added later for the portfolio) and command-line UI (the original assignment) ---------- */
(() => {
  if (typeof document === "undefined") return;
  document.querySelectorAll("[data-ttt]").forEach(root => {
    // Tabs
    const tabs = [...root.querySelectorAll("[role=tab]")];
    const panels = tabs.map(t => root.querySelector("#" + t.getAttribute("aria-controls")));
    const show = i => tabs.forEach((t, k) => {
      t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i;
      if (k === i && panels[k].querySelector(".term-in")) panels[k].querySelector(".term-in").focus({ preventScroll: true });
    });
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(i));
      t.addEventListener("keydown", e => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const n = (i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length; show(n); tabs[n].focus(); }
      });
    });

    // Board
    const cells = [...root.querySelectorAll(".ttt-cell")];
    const msg = root.querySelector(".ttt-msg");
    const log = root.querySelector(".ttt-log");
    const again = root.querySelector(".ttt-again");
    const scoreEl = root.querySelector(".ttt-score");
    const score = { you: 0, machine: 0, draw: 0 };
    let board, first, over;
    const paint = last => {
      cells.forEach((el, i) => {
        const v = board[(i / 3) | 0][i % 3];
        el.textContent = v === TTT.P ? "X" : v === TTT.M ? "O" : "";
        el.className = "ttt-cell" + (v === TTT.P ? " you" : v === TTT.M ? " bot" : "") + (last === i ? " last" : "");
        el.disabled = over || v !== TTT.E;
        el.setAttribute("aria-label", `row ${(i / 3) | 0}, column ${i % 3}: ${v === TTT.P ? "you" : v === TTT.M ? "machine" : "empty"}`);
      });
      scoreEl.textContent = `you ${score.you} · machine ${score.machine} · draws ${score.draw}`;
    };
    const reset = () => {
      board = TTT.newBoard(); first = true; over = false;
      msg.textContent = "You're X. Pick any square to start.";
      log.textContent = ""; again.hidden = true; paint(-1);
    };
    cells.forEach((el, i) => el.addEventListener("click", () => {
      if (over) return;
      const r = (i / 3) | 0, c = i % 3;
      const res = TTT.playerTurn(board, r, c, first);
      if (!res.ok) return;
      first = false;
      const lastIdx = res.reply ? res.reply.cell[0] * 3 + res.reply.cell[1] : i;
      log.textContent = `you: [${r}, ${c}]` + (res.reply ? `  →  machine: [${res.reply.cell.join(", ")}] to ${res.reply.why}` : "");
      if (res.status === "playing") msg.textContent = "Your move.";
      else {
        over = true; again.hidden = false;
        if (res.status === "machine") { score.machine++; msg.textContent = "The machine wins. Try again?"; }
        else if (res.status === "player") { score.you++; msg.textContent = "You won! That shouldn't be possible. Please tell me how."; }
        else { score.draw++; msg.textContent = "Draw. That's the best anyone can do against it."; }
      }
      paint(lastIdx);
    }));
    again.addEventListener("click", reset);
    reset();

    // Command line
    const term = root.querySelector(".term");
    if (term) {
      const out = term.querySelector(".term-out"), input = term.querySelector(".term-in"), rerun = root.querySelector(".term-rerun");
      let game;
      const run = () => { game = TTT.consoleGame(); out.textContent = "$ java pkgDriver.DriverTTT\n" + game.start(); input.hidden = false; rerun.hidden = true; input.value = ""; };
      const scroll = () => { term.scrollTop = term.scrollHeight; };
      input.addEventListener("keydown", e => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        const line = input.value; input.value = "";
        out.textContent += line + "\n" + game.input(line);
        if (game.done) { input.hidden = true; rerun.hidden = false; }
        scroll();
      });
      term.addEventListener("click", () => { if (!input.hidden) input.focus(); });
      rerun.addEventListener("click", () => { run(); input.focus(); });
      run();
    }
  });
})();
