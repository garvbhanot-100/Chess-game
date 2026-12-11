// This file has all the rules of chess
// Every piece is a 2 letter code: first letter = color (w or b), second letter = type
// p = pawn, r = rook, n = knight, b = bishop, q = queen, k = king
// An empty square is just an empty string ''

export function startBoard() {
  return [
    ['br', 'bn', 'bb', 'bq', 'bk', 'bb', 'bn', 'br'],
    ['bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp'],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['', '', '', '', '', '', '', ''],
    ['wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp'],
    ['wr', 'wn', 'wb', 'wq', 'wk', 'wb', 'wn', 'wr'],
  ];
}

// checks that the square is on the board
function inside(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

// makes a copy of the board so we can try a move without changing the real board
export function copyBoard(board) {
  const newBoard = [];
  for (let r = 0; r < 8; r++) {
    const newRow = [];
    for (let c = 0; c < 8; c++) {
      newRow.push(board[r][c]);
    }
    newBoard.push(newRow);
  }
  return newBoard;
}

// all the squares a piece can go to (not checking about the king yet)
function getMoves(board, r, c) {
  const piece = board[r][c];
  const color = piece[0];
  const type = piece[1];
  const moves = [];

  // add the square if it is empty or has an enemy piece
  function addSquare(nr, nc) {
    if (!inside(nr, nc)) return;
    const target = board[nr][nc];
    if (target === '' || target[0] !== color) {
      moves.push([nr, nc]);
    }
  }

  // keep going in one direction until we hit something (rook, bishop, queen)
  function slide(dr, dc) {
    let nr = r + dr;
    let nc = c + dc;
    while (inside(nr, nc)) {
      if (board[nr][nc] === '') {
        moves.push([nr, nc]);
      } else {
        if (board[nr][nc][0] !== color) {
          moves.push([nr, nc]); // we can capture it
        }
        break; // cannot jump over pieces
      }
      nr = nr + dr;
      nc = nc + dc;
    }
  }

  if (type === 'p') {
    let dir = -1; // white pawns go up
    let startRow = 6;
    if (color === 'b') {
      dir = 1; // black pawns go down
      startRow = 1;
    }

    // one step forward
    if (inside(r + dir, c) && board[r + dir][c] === '') {
      moves.push([r + dir, c]);
      // two steps from the start
      if (r === startRow && board[r + 2 * dir][c] === '') {
        moves.push([r + 2 * dir, c]);
      }
    }

    // capture diagonally
    if (inside(r + dir, c - 1) && board[r + dir][c - 1] !== '' && board[r + dir][c - 1][0] !== color) {
      moves.push([r + dir, c - 1]);
    }
    if (inside(r + dir, c + 1) && board[r + dir][c + 1] !== '' && board[r + dir][c + 1][0] !== color) {
      moves.push([r + dir, c + 1]);
    }
  }

  if (type === 'n') {
    addSquare(r - 2, c - 1);
    addSquare(r - 2, c + 1);
    addSquare(r - 1, c - 2);
    addSquare(r - 1, c + 2);
    addSquare(r + 1, c - 2);
    addSquare(r + 1, c + 2);
    addSquare(r + 2, c - 1);
    addSquare(r + 2, c + 1);
  }

  if (type === 'k') {
    addSquare(r - 1, c - 1);
    addSquare(r - 1, c);
    addSquare(r - 1, c + 1);
    addSquare(r, c - 1);
    addSquare(r, c + 1);
    addSquare(r + 1, c - 1);
    addSquare(r + 1, c);
    addSquare(r + 1, c + 1);
  }

  // rook and queen move straight
  if (type === 'r' || type === 'q') {
    slide(-1, 0);
    slide(1, 0);
    slide(0, -1);
    slide(0, 1);
  }

  // bishop and queen move diagonal
  if (type === 'b' || type === 'q') {
    slide(-1, -1);
    slide(-1, 1);
    slide(1, -1);
    slide(1, 1);
  }

  return moves;
}

// is the king of this color in check?
export function isInCheck(board, color) {
  // first find where the king is
  let kingRow = -1;
  let kingCol = -1;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === color + 'k') {
        kingRow = r;
        kingCol = c;
      }
    }
  }

  let enemy = 'w';
  if (color === 'w') {
    enemy = 'b';
  }

  // now see if any enemy piece can reach the king
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece === '' || piece[0] !== enemy) continue;

      if (piece[1] === 'p') {
        // pawns only attack diagonally
        let dir = -1;
        if (enemy === 'b') {
          dir = 1;
        }
        if (r + dir === kingRow && (c - 1 === kingCol || c + 1 === kingCol)) {
          return true;
        }
      } else {
        const moves = getMoves(board, r, c);
        for (let i = 0; i < moves.length; i++) {
          if (moves[i][0] === kingRow && moves[i][1] === kingCol) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

// moves that are really allowed (our own king must not be in check after the move)
export function getLegalMoves(board, r, c) {
  const color = board[r][c][0];
  const allMoves = getMoves(board, r, c);
  const legalMoves = [];

  for (let i = 0; i < allMoves.length; i++) {
    const move = allMoves[i];
    const testBoard = copyBoard(board);
    testBoard[move[0]][move[1]] = testBoard[r][c];
    testBoard[r][c] = '';

    if (!isInCheck(testBoard, color)) {
      legalMoves.push(move);
    }
  }
  return legalMoves;
}

// does this color have at least one legal move?
export function hasLegalMoves(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] !== '' && board[r][c][0] === color) {
        if (getLegalMoves(board, r, c).length > 0) {
          return true;
        }
      }
    }
  }
  return false;
}

// writes the move in chess notation like e4, Nf3, exd5
// (call this BEFORE the board is changed)
export function makeNotation(board, fromR, fromC, toR, toC) {
  const files = 'abcdefgh';
  const piece = board[fromR][fromC];
  const type = piece[1];
  const isCapture = board[toR][toC] !== '';
  const square = files[toC] + (8 - toR);

  let text = '';
  if (type === 'p') {
    if (isCapture) {
      text = files[fromC] + 'x' + square;
    } else {
      text = square;
    }
  } else {
    text = type.toUpperCase();
    if (isCapture) {
      text = text + 'x';
    }
    text = text + square;
  }
  return text;
}
