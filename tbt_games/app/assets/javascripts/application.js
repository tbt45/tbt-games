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
