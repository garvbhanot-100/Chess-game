import { useState, useEffect } from 'react';
import { startBoard, copyBoard, getLegalMoves, isInCheck, hasLegalMoves, makeNotation } from './chessRules';
import './App.css';

// 10 minutes for each player (in seconds)
const START_TIME = 600;

// the picture of each piece
const symbols = {
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟︎',
};

// turns seconds into mm:ss
function showTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  let m = String(mins);
  let s = String(secs);
  if (mins < 10) m = '0' + m;
  if (secs < 10) s = '0' + s;
  return m + ':' + s;
}

function App() {
  const [board, setBoard] = useState(startBoard());
  const [turn, setTurn] = useState('w'); // w = white, b = black
  const [selected, setSelected] = useState(null); // the piece we clicked
  const [possibleMoves, setPossibleMoves] = useState([]);
  const [moveList, setMoveList] = useState([]);
  const [message, setMessage] = useState("White's turn");
  const [gameOver, setGameOver] = useState(false);
  const [whiteTime, setWhiteTime] = useState(START_TIME);
  const [blackTime, setBlackTime] = useState(START_TIME);

  // timer - only the player who has the turn loses time
  useEffect(() => {
    if (gameOver) return;

    const timer = setInterval(() => {
      if (turn === 'w') {
        setWhiteTime((time) => time - 1);
      } else {
        setBlackTime((time) => time - 1);
      }
    }, 1000);

    // stop the old timer when the turn changes
    return () => clearInterval(timer);
  }, [turn, gameOver]);

  // if someone's time is over, the other player wins
  useEffect(() => {
    if (whiteTime <= 0 && !gameOver) {
      setWhiteTime(0);
      setGameOver(true);
      setMessage("White's time is over. Black wins!");
    }
    if (blackTime <= 0 && !gameOver) {
      setBlackTime(0);
      setGameOver(true);
      setMessage("Black's time is over. White wins!");
    }
  }, [whiteTime, blackTime, gameOver]);

  function movePiece(toRow, toCol) {
    const fromRow = selected[0];
    const fromCol = selected[1];

    // write the notation first, before the board changes
    let notation = makeNotation(board, fromRow, fromCol, toRow, toCol);

    // make the move on a copy of the board
    const newBoard = copyBoard(board);
    newBoard[toRow][toCol] = newBoard[fromRow][fromCol];
    newBoard[fromRow][fromCol] = '';

    // pawn reaching the end becomes a queen
    if (newBoard[toRow][toCol] === 'wp' && toRow === 0) {
      newBoard[toRow][toCol] = 'wq';
      notation = notation + '=Q';
    }
    if (newBoard[toRow][toCol] === 'bp' && toRow === 7) {
      newBoard[toRow][toCol] = 'bq';
      notation = notation + '=Q';
    }

    let nextTurn = 'w';
    let thisPlayer = 'Black';
    let nextPlayer = 'White';
    if (turn === 'w') {
      nextTurn = 'b';
      thisPlayer = 'White';
      nextPlayer = 'Black';
    }

    // check if the next player is in check or checkmate
    const check = isInCheck(newBoard, nextTurn);
    const canMove = hasLegalMoves(newBoard, nextTurn);

    if (check && !canMove) {
      notation = notation + '#';
      setMessage('Checkmate! ' + thisPlayer + ' wins!');
      setGameOver(true);
    } else if (check) {
      notation = notation + '+';
      setMessage('Check! ' + nextPlayer + "'s king is in check");
    } else if (!canMove) {
      setMessage('Stalemate! The game is a draw');
      setGameOver(true);
    } else {
      setMessage(nextPlayer + "'s turn");
    }

    setBoard(newBoard);
    setTurn(nextTurn);
    setMoveList([...moveList, notation]);
    setSelected(null);
    setPossibleMoves([]);
  }

  function handleClick(row, col) {
    if (gameOver) return;

    const piece = board[row][col];

    // if a piece is already selected, check if this square is one of its legal moves
    if (selected !== null) {
      let isLegal = false;
      for (let i = 0; i < possibleMoves.length; i++) {
        if (possibleMoves[i][0] === row && possibleMoves[i][1] === col) {
          isLegal = true;
        }
      }
      if (isLegal) {
        movePiece(row, col);
        return;
      }
    }

    if (piece !== '' && piece[0] === turn) {
      // clicked on our own piece, so select it
      const moves = getLegalMoves(board, row, col);
      setSelected([row, col]);
      setPossibleMoves(moves);
      if (moves.length === 0) {
        setMessage('This piece cannot move');
      }
    } else if (selected !== null) {
      // clicked somewhere that is not allowed
      setMessage('Illegal move! Try again');
      setSelected(null);
      setPossibleMoves([]);
    } else if (piece !== '') {
      setMessage('It is not your turn');
    }
  }

  function restartGame() {
    setBoard(startBoard());
    setTurn('w');
    setSelected(null);
    setPossibleMoves([]);
    setMoveList([]);
    setMessage("White's turn");
    setGameOver(false);
    setWhiteTime(START_TIME);
    setBlackTime(START_TIME);
  }

  // make the squares of the board
  const squares = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];

      let className = 'square';
      if ((r + c) % 2 === 0) {
        className = className + ' light';
      } else {
        className = className + ' dark';
      }

      if (selected !== null && selected[0] === r && selected[1] === c) {
        className = className + ' selected';
      }

      for (let i = 0; i < possibleMoves.length; i++) {
        if (possibleMoves[i][0] === r && possibleMoves[i][1] === c) {
          className = className + ' target';
        }
      }

      let pieceColor = 'whitePiece';
      if (piece !== '' && piece[0] === 'b') {
        pieceColor = 'blackPiece';
      }

      squares.push(
        <div key={r + '-' + c} className={className} onClick={() => handleClick(r, c)}>
          {piece !== '' && <span className={pieceColor}>{symbols[piece[1]]}</span>}
        </div>
      );
    }
  }

  // put the moves in pairs like  1. e4 e5
  const rows = [];
  for (let i = 0; i < moveList.length; i = i + 2) {
    rows.push(
      <div key={i} className="moveRow">
        <span className="moveNumber">{i / 2 + 1}.</span>
        <span className="moveText">{moveList[i]}</span>
        <span className="moveText">{moveList[i + 1]}</span>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="board">{squares}</div>

      <div className="panel">
        <h2>Chess Game</h2>

        <div className={turn === 'b' && !gameOver ? 'timer active' : 'timer'}>
          Black: {showTime(blackTime)}
        </div>
        <div className={turn === 'w' && !gameOver ? 'timer active' : 'timer'}>
          White: {showTime(whiteTime)}
        </div>

        <p className="message">{message}</p>

        <h3>Move List</h3>
        <div className="moves">{rows}</div>

        <button onClick={restartGame}>Restart</button>
      </div>
    </div>
  );
}

export default App;
