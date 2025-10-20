'use client';

import { useState, useMemo, useCallback } from 'react';
import { Chess, Move, Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';

type CustomStyles = { [square: string]: CSSProperties };

const highlightStyle: CSSProperties = { background: 'rgba(0, 200, 0, 0.2)', borderRadius: '50%' };
const captureStyle: CSSProperties = { background: 'rgba(255, 0, 0, 0.5)', borderRadius: '50%' };
const selectedStyle: CSSProperties = { background: 'rgba(255, 255, 0, 0.4)' };

export default function ChessGame() {
  const game = useMemo(() => new Chess(), []);
  const [fen, setFen] = useState(game.fen());
  const [status, setStatus] = useState('White to move');
  const [selectedSquare, setSelectedSquare] = useState<Square | ''>('');
  const [optionSquares, setOptionSquares] = useState<CustomStyles>({});

  const clearHighlights = useCallback(() => {
    setSelectedSquare('');
    setOptionSquares({});
  }, []);

  const updateGameStatus = useCallback(() => {
    if (game.isCheckmate()) {
      setStatus(`Checkmate! ${game.turn() === 'w' ? 'Black' : 'White'} wins!`);
    } else if (game.isGameOver()) {
      setStatus("Game Over. It's a Draw.");
    } else {
      const turn = game.turn() === 'w' ? 'White' : 'Black';
      const checkStatus = game.isCheck() ? ' (in Check!)' : '';
      setStatus(`${turn} to move${checkStatus}`);
    }
  }, [game]);

  const safeGameMutate = useCallback(
    (modify: (game: Chess) => Move | null): Move | null => {
      const move = modify(game);
      setFen(game.fen());
      updateGameStatus();
      return move;
    },
    [game, updateGameStatus]
  );

  const onSquareClick = (square: Square) => {
    if (selectedSquare === '') {
      const piece = game.get(square);
      if (!piece || piece.color !== game.turn()) {
        clearHighlights();
        return;
      }

      const moves = game.moves({ square, verbose: true });
      if (moves.length === 0) {
        clearHighlights();
        return;
      }

      const newOptionSquares: CustomStyles = {};
      moves.forEach((move) => {
        const targetPiece = game.get(move.to);
        const isCapture = targetPiece && targetPiece.color !== game.turn();
        newOptionSquares[move.to] = isCapture ? captureStyle : highlightStyle;
      });
      newOptionSquares[square] = selectedStyle;

      setOptionSquares(newOptionSquares);
      setSelectedSquare(square);
      return;
    }

    if (selectedSquare === square) {
      clearHighlights();
      return;
    }

    if (optionSquares[square]) {
      const moveAttempt = {
        from: selectedSquare,
        to: square,
        promotion:
          game.get(selectedSquare as Square)?.type === 'p' &&
          (square.endsWith('8') || square.endsWith('1'))
            ? 'q'
            : undefined,
      };

      safeGameMutate((g) => {
        try {
          return g.move(moveAttempt);
        } catch {
          return null;
        }
      });
    }

    clearHighlights();
  };

  const resetGame = () => {
    safeGameMutate((g) => {
      g.reset();
      return null;
    });
    clearHighlights();
  };

  const orientation = game.turn() === 'b' ? 'black' : 'white';
type BoardOrientation = 'white' | 'black';

return (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '40px',
      minHeight: '100vh',
      backgroundColor: '#f0f0f0',
    }}
  >
    <h1 style={{ color: '#333' }}>Basic Next.js Hot-Seat Chess ♟️</h1>
    <p style={{ color: '#333' }}>
      Game Status: <strong>{status}</strong>
    </p>

    {/* 🔥 Smooth board rotation animation */}
    <motion.div
      style={{ width: '90vw', maxWidth: '400px', margin: '20px 0' }}
      animate={{ rotateY: orientation === 'black' ? 180 : 0 }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
    >
      <Chessboard
        position={fen}
        onSquareClick={onSquareClick}
        customSquareStyles={optionSquares}
        boardOrientation={orientation as BoardOrientation}
      />
    </motion.div>

    <button
      onClick={resetGame}
      style={{
        marginTop: '20px',
        padding: '10px 20px',
        cursor: 'pointer',
        backgroundColor: '#007bff',
        color: 'white',
        border: 'none',
        borderRadius: '5px',
      }}
    >
      Reset Board
    </button>
  </div>
);
}
