document.addEventListener("DOMContentLoaded", () => {
  const boardElement = document.getElementById("othello-board");
  const statusElement = document.getElementById("status");
  const resetButton = document.getElementById("reset-button");
  const pieceStyleToggle = document.getElementById("piece-style-toggle");
  const size = 8;
  const player = 1;
  const cpu = 2;
  const pieceStyleStorageKey = "othello-piece-style";

  if (!boardElement || !statusElement || !resetButton || !pieceStyleToggle) {
    return;
  }

  let board = JSON.parse(boardElement.dataset.board);
  let turn = Number(boardElement.dataset.turn);
  const blackImagePath = boardElement.dataset.blackImage;
  const whiteImagePath = boardElement.dataset.whiteImage;
  let useImagePieces = localStorage.getItem(pieceStyleStorageKey) !== "classic";
  pieceStyleToggle.checked = useImagePieces;

  function inBounds(r, c) {
    return r >= 0 && r < size && c >= 0 && c < size;
  }

  function countStones() {
    let black = 0;
    let white = 0;
    board.forEach((row) => {
      row.forEach((cell) => {
        if (cell === 1) black += 1;
        if (cell === 2) white += 1;
      });
    });
    return { black, white };
  }

  function collectFlips(targetBoard, row, col, color) {
    if (targetBoard[row][col] !== 0) return [];
    const dirs = [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1],           [0, 1],
      [1, -1],  [1, 0],  [1, 1]
    ];
    const enemy = color === 1 ? 2 : 1;
    const flips = [];

    dirs.forEach(([dr, dc]) => {
      const line = [];
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c) && targetBoard[r][c] === enemy) {
        line.push([r, c]);
        r += dr;
        c += dc;
      }
      if (line.length > 0 && inBounds(r, c) && targetBoard[r][c] === color) {
        flips.push(...line);
      }
    });

    return flips;
  }

  function validMoves(color) {
    const moves = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (collectFlips(board, r, c, color).length > 0) {
          moves.push([r, c]);
        }
      }
    }
    return moves;
  }

  function applyMove(row, col, color) {
    const flips = collectFlips(board, row, col, color);
    if (flips.length === 0) return false;
    board[row][col] = color;
    flips.forEach(([r, c]) => {
      board[r][c] = color;
    });
    return true;
  }

  function gameFinished() {
    return validMoves(1).length === 0 && validMoves(2).length === 0;
  }

  function updateStatus(message = "") {
    const { black, white } = countStones();
    if (gameFinished()) {
      let result = "引き分け";
      if (black > white) result = "あなたの勝ち";
      if (white > black) result = "CPUの勝ち";
      statusElement.textContent = `ゲーム終了: ${result} (黒:${black} 白:${white})`;
      return;
    }
    const turnText = turn === player ? "あなたの番" : "CPUの番";
    const suffix = message ? ` / ${message}` : "";
    statusElement.textContent = `${turnText} (黒:${black} 白:${white})${suffix}`;
  }

  async function saveState() {
    const token = document.querySelector("meta[name='csrf-token']").content;
    await fetch("/move", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": token
      },
      body: JSON.stringify({ state: { board, turn } })
    });
  }

  async function cpuMoveIfNeeded() {
    if (turn !== cpu || gameFinished()) return;
    const moves = validMoves(cpu);
    if (moves.length === 0) {
      turn = player;
      await saveState();
      updateStatus("CPUは置ける場所がないためパス");
      return;
    }
    const [row, col] = moves[Math.floor(Math.random() * moves.length)];
    applyMove(row, col, cpu);
    turn = player;
    await saveState();
    render();
    updateStatus("CPUが着手");
  }

  async function onCellClick(row, col) {
    if (turn !== player || gameFinished()) return;
    if (!applyMove(row, col, player)) return;

    turn = cpu;
    const cpuHasMove = validMoves(cpu).length > 0;
    if (!cpuHasMove) {
      turn = player;
      if (validMoves(player).length === 0) {
        turn = cpu;
      }
      await saveState();
      render();
      updateStatus("CPUは置ける場所がないためパス");
      return;
    }

    await saveState();
    render();
    updateStatus();
    setTimeout(() => {
      cpuMoveIfNeeded().then(render);
    }, 350);
  }

  function render() {
    boardElement.innerHTML = "";
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        if (board[r][c] === 1) {
          if (useImagePieces && blackImagePath) {
            const img = document.createElement("img");
            img.src = blackImagePath;
            img.alt = "黒";
            img.className = "stone-image";
            cell.appendChild(img);
          } else {
            cell.classList.add("black");
          }
        }
        if (board[r][c] === 2) {
          if (useImagePieces && whiteImagePath) {
            const img = document.createElement("img");
            img.src = whiteImagePath;
            img.alt = "白";
            img.className = "stone-image";
            cell.appendChild(img);
          } else {
            cell.classList.add("white");
          }
        }
        if (board[r][c] === 0 && turn === player && collectFlips(board, r, c, player).length > 0) {
          cell.classList.add("hint");
        }
        cell.addEventListener("click", () => onCellClick(r, c));
        boardElement.appendChild(cell);
      }
    }
    updateStatus();
  }

  resetButton.addEventListener("click", async () => {
    board = Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
    board[3][3] = 2;
    board[3][4] = 1;
    board[4][3] = 1;
    board[4][4] = 2;
    turn = player;
    await saveState();
    render();
  });

  pieceStyleToggle.addEventListener("change", () => {
    useImagePieces = pieceStyleToggle.checked;
    localStorage.setItem(pieceStyleStorageKey, useImagePieces ? "image" : "classic");
    render();
  });

  render();
  if (turn === cpu) {
    setTimeout(() => {
      cpuMoveIfNeeded().then(render);
    }, 350);
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const boardElement = document.getElementById("marubatsu-board");
  const statusElement = document.getElementById("marubatsu-status");
  const resetButton = document.getElementById("marubatsu-reset-button");
  const player = "O";
  const cpu = "X";
  const winLines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  if (!boardElement || !statusElement || !resetButton) {
    return;
  }

  let board = Array(9).fill("");
  let turn = player;
  let finished = false;

  function winnerOf(targetBoard) {
    for (const [a, b, c] of winLines) {
      if (targetBoard[a] && targetBoard[a] === targetBoard[b] && targetBoard[a] === targetBoard[c]) {
        return targetBoard[a];
      }
    }
    if (targetBoard.every((cell) => cell)) return "draw";
    return "";
  }

  function updateStatus() {
    const winner = winnerOf(board);
    if (winner === player) {
      finished = true;
      statusElement.textContent = "あなたの勝ちです（〇）";
      return;
    }
    if (winner === cpu) {
      finished = true;
      statusElement.textContent = "CPUの勝ちです（×）";
      return;
    }
    if (winner === "draw") {
      finished = true;
      statusElement.textContent = "引き分けです";
      return;
    }
    statusElement.textContent = turn === player ? "あなたの番です（〇）" : "CPUの番です（×）";
  }

  function render() {
    boardElement.innerHTML = "";
    board.forEach((cellValue, index) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "mb-cell";
      cell.textContent = cellValue;
      cell.addEventListener("click", () => onCellClick(index));
      boardElement.appendChild(cell);
    });
    updateStatus();
  }

  function availableMoves(targetBoard) {
    return targetBoard
      .map((value, index) => ({ value, index }))
      .filter((item) => item.value === "")
      .map((item) => item.index);
  }

  function cpuMove() {
    if (finished || turn !== cpu) return;
    const moves = availableMoves(board);
    if (moves.length === 0) return;
    const choice = moves[Math.floor(Math.random() * moves.length)];
    board[choice] = cpu;
    turn = player;
    render();
  }

  function onCellClick(index) {
    if (finished || turn !== player || board[index]) return;
    board[index] = player;
    turn = cpu;
    render();
    if (!finished) {
      setTimeout(cpuMove, 250);
    }
  }

  resetButton.addEventListener("click", () => {
    board = Array(9).fill("");
    turn = player;
    finished = false;
    render();
  });

  render();
});

document.addEventListener("DOMContentLoaded", () => {
  const boardElement = document.getElementById("tetris-board");
  const statusElement = document.getElementById("tetris-status");
  const scoreElement = document.getElementById("tetris-score");
  const resetButton = document.getElementById("tetris-reset-button");
  const rows = 20;
  const cols = 10;
  const emptyCell = 0;
  const shapeNames = ["I", "O", "T", "S", "Z", "J", "L"];
  const shapeMap = {
    I: [[1, 1, 1, 1]],
    O: [
      [1, 1],
      [1, 1]
    ],
    T: [
      [0, 1, 0],
      [1, 1, 1]
    ],
    S: [
      [0, 1, 1],
      [1, 1, 0]
    ],
    Z: [
      [1, 1, 0],
      [0, 1, 1]
    ],
    J: [
      [1, 0, 0],
      [1, 1, 1]
    ],
    L: [
      [0, 0, 1],
      [1, 1, 1]
    ]
  };
  const colorMap = {
    I: "#49c6e5",
    O: "#f0cc4a",
    T: "#b57de8",
    S: "#66d17f",
    Z: "#e36b6b",
    J: "#6f90e6",
    L: "#e6a36f"
  };

  if (!boardElement || !statusElement || !scoreElement || !resetButton) {
    return;
  }

  let board = [];
  let current = null;
  let score = 0;
  let timerId = null;
  let gameOver = false;

  function cloneMatrix(matrix) {
    return matrix.map((row) => row.slice());
  }

  function createEmptyBoard() {
    return Array.from({ length: rows }, () => Array.from({ length: cols }, () => emptyCell));
  }

  function randomShapeName() {
    return shapeNames[Math.floor(Math.random() * shapeNames.length)];
  }

  function createPiece() {
    const name = randomShapeName();
    const matrix = cloneMatrix(shapeMap[name]);
    return {
      name,
      color: colorMap[name],
      matrix,
      row: 0,
      col: Math.floor((cols - matrix[0].length) / 2)
    };
  }

  function rotateRight(matrix) {
    const h = matrix.length;
    const w = matrix[0].length;
    const rotated = Array.from({ length: w }, () => Array.from({ length: h }, () => 0));
    for (let r = 0; r < h; r += 1) {
      for (let c = 0; c < w; c += 1) {
        rotated[c][h - 1 - r] = matrix[r][c];
      }
    }
    return rotated;
  }

  function collides(piece, dRow, dCol, nextMatrix) {
    const matrix = nextMatrix || piece.matrix;
    for (let r = 0; r < matrix.length; r += 1) {
      for (let c = 0; c < matrix[r].length; c += 1) {
        if (!matrix[r][c]) continue;
        const nr = piece.row + dRow + r;
        const nc = piece.col + dCol + c;
        if (nc < 0 || nc >= cols || nr >= rows) return true;
        if (nr >= 0 && board[nr][nc] !== emptyCell) return true;
      }
    }
    return false;
  }

  function mergePiece(piece) {
    for (let r = 0; r < piece.matrix.length; r += 1) {
      for (let c = 0; c < piece.matrix[r].length; c += 1) {
        if (!piece.matrix[r][c]) continue;
        const nr = piece.row + r;
        const nc = piece.col + c;
        if (nr >= 0) {
          board[nr][nc] = piece.color;
        }
      }
    }
  }

  function clearLines() {
    let cleared = 0;
    for (let r = rows - 1; r >= 0; r -= 1) {
      if (board[r].every((cell) => cell !== emptyCell)) {
        board.splice(r, 1);
        board.unshift(Array.from({ length: cols }, () => emptyCell));
        cleared += 1;
        r += 1;
      }
    }
    if (cleared > 0) {
      score += cleared * 100;
    }
  }

  function spawnPiece() {
    current = createPiece();
    if (collides(current, 0, 0)) {
      gameOver = true;
      statusElement.textContent = "ゲームオーバー";
      stopLoop();
    }
  }

  function render() {
    boardElement.innerHTML = "";
    const display = board.map((row) => row.slice());
    if (current && !gameOver) {
      for (let r = 0; r < current.matrix.length; r += 1) {
        for (let c = 0; c < current.matrix[r].length; c += 1) {
          if (!current.matrix[r][c]) continue;
          const nr = current.row + r;
          const nc = current.col + c;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            display[nr][nc] = current.color;
          }
        }
      }
    }

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cell = document.createElement("div");
        cell.className = "tetris-cell";
        if (display[r][c] !== emptyCell) {
          cell.style.backgroundColor = display[r][c];
        }
        boardElement.appendChild(cell);
      }
    }

    if (!gameOver) {
      statusElement.textContent = "プレイ中";
    }
    scoreElement.textContent = `スコア: ${score}`;
  }

  function lockAndContinue() {
    mergePiece(current);
    clearLines();
    spawnPiece();
    render();
  }

  function tick() {
    if (!current || gameOver) return;
    if (collides(current, 1, 0)) {
      lockAndContinue();
      return;
    }
    current.row += 1;
    render();
  }

  function hardDrop() {
    if (!current || gameOver) return;
    while (!collides(current, 1, 0)) {
      current.row += 1;
    }
    lockAndContinue();
  }

  function startLoop() {
    stopLoop();
    timerId = setInterval(tick, 550);
  }

  function stopLoop() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function resetGame() {
    board = createEmptyBoard();
    score = 0;
    gameOver = false;
    spawnPiece();
    render();
    startLoop();
  }

  function onKeyDown(event) {
    if (!current || gameOver) return;
    if (event.key === "ArrowLeft") {
      if (!collides(current, 0, -1)) current.col -= 1;
    } else if (event.key === "ArrowRight") {
      if (!collides(current, 0, 1)) current.col += 1;
    } else if (event.key === "ArrowDown") {
      if (!collides(current, 1, 0)) {
        current.row += 1;
      } else {
        lockAndContinue();
      }
    } else if (event.key === "ArrowUp") {
      const rotated = rotateRight(current.matrix);
      if (!collides(current, 0, 0, rotated)) {
        current.matrix = rotated;
      }
    } else if (event.key === " ") {
      event.preventDefault();
      hardDrop();
    }
    render();
  }

  document.addEventListener("keydown", onKeyDown);
  window.addEventListener("beforeunload", () => {
    stopLoop();
    document.removeEventListener("keydown", onKeyDown);
  });

  resetButton.addEventListener("click", () => {
    resetGame();
  });

  resetGame();
});

document.addEventListener("DOMContentLoaded", () => {
  const mapElement = document.getElementById("rpg-map");
  const statusElement = document.getElementById("rpg-status");
  const battleRoot = document.getElementById("rpg-battle");
  const battleStatusElement = document.getElementById("rpg-battle-status");
  const hpElement = document.getElementById("rpg-hp");
  const attackButton = document.getElementById("rpg-attack-button");
  const escapeButton = document.getElementById("rpg-escape-button");

  if (!mapElement || !statusElement || !battleRoot || !battleStatusElement || !hpElement || !attackButton || !escapeButton) {
    return;
  }

  const tileSize = 10;
  const tileTypes = {
    grass: "grass",
    road: "road",
    water: "water",
    tree: "tree",
    house: "house",
    fence: "fence"
  };
  const village = [
    "WWWWWWWWWW",
    "WGGGGGGGGW",
    "WGHHFGGGGW",
    "WGRRFRTRGW",
    "WGRRRRRTGW",
    "WGRGTRGRTW",
    "WGRGTRGGGW",
    "WGRRRRRRGW",
    "WGGGGGGGGW",
    "WWWWWWWWWW"
  ];
  const npcStart = { row: 6, col: 7 };
  let player = { row: 2, col: 2, hp: 30, maxHp: 30 };
  let npc = { row: npcStart.row, col: npcStart.col, alive: true };
  let inBattle = false;
  let slime = null;
  let encounterCount = 0;

  function tileAt(row, col) {
    const raw = village[row] && village[row][col];
    if (raw === "W") return tileTypes.water;
    if (raw === "R") return tileTypes.road;
    if (raw === "T") return tileTypes.tree;
    if (raw === "H") return tileTypes.house;
    if (raw === "F") return tileTypes.fence;
    return tileTypes.grass;
  }

  function canMoveTo(row, col) {
    if (row < 0 || row >= tileSize || col < 0 || col >= tileSize) return false;
    const tile = tileAt(row, col);
    return ![tileTypes.water, tileTypes.tree, tileTypes.house, tileTypes.fence].includes(tile);
  }

  function drawMap() {
    mapElement.innerHTML = "";
    for (let r = 0; r < tileSize; r += 1) {
      for (let c = 0; c < tileSize; c += 1) {
        const cell = document.createElement("div");
        cell.className = `rpg-tile ${tileAt(r, c)}`;
        if (npc.alive && npc.row === r && npc.col === c) {
          cell.classList.add("npc");
          const npcSprite = document.createElement("div");
          npcSprite.className = "sprite npc-sprite";
          cell.appendChild(npcSprite);
          cell.title = "村人(スライムトレーナー)";
        }
        if (player.row === r && player.col === c) {
          cell.classList.add("player");
          const playerSprite = document.createElement("div");
          playerSprite.className = "sprite player-sprite";
          playerSprite.innerHTML = "<span class='sword'></span>";
          cell.appendChild(playerSprite);
          cell.title = "あなた";
        }
        mapElement.appendChild(cell);
      }
    }
  }

  function showBattle(show) {
    battleRoot.classList.toggle("hidden", !show);
  }

  function updateHpText() {
    if (!inBattle || !slime) return;
    hpElement.textContent = `あなた HP ${player.hp}/${player.maxHp}  |  スライム HP ${slime.hp}/${slime.maxHp}`;
  }

  function endBattle(message) {
    inBattle = false;
    slime = null;
    showBattle(false);
    statusElement.textContent = message;
    drawMap();
  }

  function enemyTurn() {
    if (!inBattle || !slime) return;
    const damage = 3 + Math.floor(Math.random() * 3);
    player.hp = Math.max(0, player.hp - damage);
    if (player.hp <= 0) {
      battleStatusElement.textContent = `スライムの攻撃! ${damage} ダメージ。あなたは力尽きた...`;
      updateHpText();
      attackButton.disabled = true;
      escapeButton.disabled = true;
      statusElement.textContent = "ゲームオーバー。ページを再読み込みして再挑戦。";
      return;
    }
    battleStatusElement.textContent = `スライムの攻撃! ${damage} ダメージ。`;
    updateHpText();
  }

  function startBattle() {
    if (inBattle || !npc.alive) return;
    inBattle = true;
    encounterCount += 1;
    slime = { hp: 16 + encounterCount * 2, maxHp: 16 + encounterCount * 2 };
    battleStatusElement.textContent = "村人がスライムをけしかけてきた!";
    statusElement.textContent = "バトル発生! 攻撃か逃げるを選択";
    attackButton.disabled = false;
    escapeButton.disabled = false;
    showBattle(true);
    updateHpText();
  }

  function tryMove(dRow, dCol) {
    if (inBattle || player.hp <= 0) return;
    const nr = player.row + dRow;
    const nc = player.col + dCol;
    if (!canMoveTo(nr, nc)) return;
    player.row = nr;
    player.col = nc;
    drawMap();
    statusElement.textContent = "村を探索中。村人に話しかけるとスライム戦闘";
    if (npc.alive && player.row === npc.row && player.col === npc.col) {
      startBattle();
    }
  }

  function onAttack() {
    if (!inBattle || !slime || player.hp <= 0) return;
    const damage = 5 + Math.floor(Math.random() * 4);
    slime.hp = Math.max(0, slime.hp - damage);
    if (slime.hp <= 0) {
      battleStatusElement.textContent = `あなたの剣攻撃! ${damage} ダメージ。スライムを倒した!`;
      updateHpText();
      npc.alive = false;
      endBattle("スライム討伐! 村は平和になった。");
      return;
    }
    battleStatusElement.textContent = `あなたの剣攻撃! ${damage} ダメージ。`;
    updateHpText();
    setTimeout(enemyTurn, 250);
  }

  function onEscape() {
    if (!inBattle || player.hp <= 0) return;
    const escaped = Math.random() < 0.75;
    if (escaped) {
      endBattle("うまく逃げ切った。村の入口に戻る。");
      player.row = 2;
      player.col = 2;
      drawMap();
    } else {
      battleStatusElement.textContent = "逃げられなかった!";
      setTimeout(enemyTurn, 200);
    }
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "w") tryMove(-1, 0);
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "s") tryMove(1, 0);
    if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") tryMove(0, -1);
    if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") tryMove(0, 1);
  });

  attackButton.addEventListener("click", onAttack);
  escapeButton.addEventListener("click", onEscape);

  drawMap();
  showBattle(false);
});
