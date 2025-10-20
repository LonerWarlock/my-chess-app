// src/app/page.tsx
'use client';

import { useState, useMemo, useCallback } from 'react';
// Import necessary types and classes from chess.js
import { Chess, Move, Square } from 'chess.js'; 
import { Chessboard } from 'react-chessboard';
// Import CSSProperties directly for local type safety
import type { CSSProperties } from 'react'; 

// --- Custom Types & Styles ---
type CustomStyles = {[square: string]: CSSProperties};

// Define concrete, reusable style objects
const highlightStyle: CSSProperties = { background: 'rgba(0, 200, 0, 0.2)', borderRadius: '50%' };
const captureStyle: CSSProperties = { background: 'rgba(255, 0, 0, 0.5)', borderRadius: '50%' };
const selectedStyle: CSSProperties = { background: 'rgba(255, 255, 0, 0.4)' };


// --- Main Game Component (Hot-Seat Logic) ---

export default function ChessGame() {
  const game = useMemo(() => new Chess(), []);
  
  const [fen, setFen] = useState(game.fen());
  const [status, setStatus] = useState('White to move');
  
  // NEW STATE: Tracks the visual orientation of the board, allowing us to delay the flip.
  const [boardView, setBoardView] = useState<'white' | 'black'>('white'); 
  
  // State for click-to-move and highlighting
  const [selectedSquare, setSelectedSquare] = useState<Square | ''>('');
  const [optionSquares, setOptionSquares] = useState<CustomStyles>({});

  // --- Utility Functions ---

  const clearHighlights = useCallback(() => {
    setSelectedSquare('');
    setOptionSquares({});
  }, []);

  const updateGameStatus = useCallback(() => {
    if (game.isCheckmate()) {
      setStatus(`Checkmate! ${game.turn() === 'w' ? 'Black' : 'White'} wins!`);
    } else if (game.isGameOver()) {
      // isGameOver covers all other end conditions (stalemate, draw, etc.)
      setStatus('Game Over. It\'s a Draw.');
    } else {
      const turn = game.turn() === 'w' ? 'White' : 'Black';
      const checkStatus = game.isCheck() ? ' (in Check!)' : '';
      setStatus(`${turn} to move${checkStatus}`);
    }
  }, [game, setStatus]);

  /**
   * Helper to safely mutate the game state.
   */
  const safeGameMutate = useCallback((modify: (game: Chess) => Move | null): Move | null => {
    const move = modify(game);
    setFen(game.fen()); // Triggers piece movement animation
    return move;
  }, [game, setFen]);


  // --- Click-to-Move Logic ---

  /**
   * Handles the first or second click on a square.
   */
  const onSquareClick = (square: Square) => {
    
    // 1. If no piece is currently selected: This must be the first click.
    if (selectedSquare === '') {
      const piece = game.get(square);
      
      // If the clicked square is empty OR not the current player's piece, clear/do nothing.
      if (!piece || piece.color !== game.turn()) {
        clearHighlights();
        return;
      }

      // Calculate all legal moves for this piece (verbose = true gives move details)
      const moves = game.moves({ square, verbose: true });
      
      if (moves.length === 0) {
        clearHighlights();
        return;
      }
      
      // Build the highlight styles object
      const newOptionSquares: CustomStyles = {};

      moves.forEach((move) => {
        // Use capture style if the destination square contains an opponent piece
        const targetPiece = game.get(move.to);
        const isCapture = targetPiece && targetPiece.color !== game.turn();
        
        const style = isCapture ? captureStyle : highlightStyle;
        newOptionSquares[move.to] = style;
      });

      newOptionSquares[square] = selectedStyle;
      setOptionSquares(newOptionSquares);
      setSelectedSquare(square);
      return;
    } 
    
    // 2. If a piece IS currently selected: This is the second click.
    
    if (selectedSquare === square) {
        clearHighlights();
        return;
    }

    if (optionSquares[square]) {
      // Attempt the move
      const moveAttempt = {
        from: selectedSquare,
        to: square,
        promotion: game.get(selectedSquare as Square)?.type === 'p' && (square.endsWith('8') || square.endsWith('1'))
          ? 'q'
          : undefined,
      };

      const move: Move | null = safeGameMutate((game) => {
        try {
          return game.move(moveAttempt);
        } catch {
          return null;
        }
      });
      
      // --- DELAYED ROTATION LOGIC ---
      if (move) {
        // Clear highlights instantly
        clearHighlights(); 
        
        // Delay the status and orientation update until the animation finishes
        setTimeout(() => {
          // 1. Update text status
          updateGameStatus(); 
          
          // 2. ROTATE THE BOARD
          const nextOrientation = game.turn() === 'b' ? 'black' : 'white';
          setBoardView(nextOrientation);
        }, 300); // 300ms is a common animation duration in react-chessboard
        
        return; // Exit function after successful move and setup of delay
      }
    }

    // 3. Always clear selection after the second click (even if move failed)
    clearHighlights();
  };

  /**
   * Resets the game locally.
   */
  const resetGame = () => {
    safeGameMutate((g) => {
      g.reset();
      return null; 
    });
    setBoardView('white'); // Reset orientation instantly
    updateGameStatus(); // Update status instantly
    clearHighlights();
  };

  // --- Render Logic ---
  type BoardOrientation = 'white' | 'black';

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      padding: '40px', 
      minHeight: '100vh', 
      backgroundColor: '#f0f0f0' 
    }}>
      <p style={{ color: '#333' }}>Game Status: <strong>{status}</strong></p>

      <div style={{ width: '90vw', maxWidth: '400px', margin: '20px 0' }}>
        <Chessboard 
          // This ensures the custom onSquareClick logic is used for moves.
          onSquareClick={onSquareClick} 
          customSquareStyles={optionSquares} 
          boardOrientation={boardView as BoardOrientation} 
          position={fen} 
        />
      </div>

      <button
        onClick={resetGame}
        style={{ 
          marginTop: '20px', 
          padding: '10px 20px', 
          cursor: 'pointer', 
          backgroundColor: '#007bff', 
          color: 'white', 
          border: 'none', 
          borderRadius: '5px' 
        }}
      >
        Reset Board
      </button>
    </div>
  );
}