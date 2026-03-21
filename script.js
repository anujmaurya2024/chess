// piece SVG assets mapping
const pieceImages = {
    'p': 'https://upload.wikimedia.org/wikipedia/commons/c/c7/Chess_pdt45.svg',
    'n': 'https://upload.wikimedia.org/wikipedia/commons/e/ed/Chess_ndt45.svg',
    'b': 'https://upload.wikimedia.org/wikipedia/commons/9/98/Chess_bdt45.svg',
    'r': 'https://upload.wikimedia.org/wikipedia/commons/f/ff/Chess_rdt45.svg',
    'q': 'https://upload.wikimedia.org/wikipedia/commons/4/47/Chess_qdt45.svg',
    'k': 'https://upload.wikimedia.org/wikipedia/commons/f/f0/Chess_kdt45.svg',
    'P': 'https://upload.wikimedia.org/wikipedia/commons/4/45/Chess_plt45.svg',
    'N': 'https://upload.wikimedia.org/wikipedia/commons/7/70/Chess_nlt45.svg',
    'B': 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Chess_blt45.svg',
    'R': 'https://upload.wikimedia.org/wikipedia/commons/7/72/Chess_rlt45.svg',
    'Q': 'https://upload.wikimedia.org/wikipedia/commons/1/15/Chess_qlt45.svg',
    'K': 'https://upload.wikimedia.org/wikipedia/commons/4/42/Chess_klt45.svg'
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
let game = new Chess();
let orientation = 'white'; // 'white' or 'black'

let draggedPiece = null;
let dragSourceSquare = null;
let lastMove = null;

const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const historyBody = document.querySelector('#move-history tbody');
const resetBtn = document.getElementById('reset-btn');
const flipBtn = document.getElementById('flip-btn');
const promoDialog = document.getElementById('promotion-dialog');

const timerWEl = document.getElementById('timer-white');
const timerBEl = document.getElementById('timer-black');

let pendingPromotionMove = null;

// Timer State
let wTime = 600; // 10 minutes in seconds
let bTime = 600;
let timerInterval = null;

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function updateTimerDisplay() {
    timerWEl.textContent = `White: ${formatTime(wTime)}`;
    timerBEl.textContent = `Black: ${formatTime(bTime)}`;
    
    if (game.game_over() || wTime === 0 || bTime === 0) return;

    if (game.turn() === 'w') {
        timerWEl.classList.add('active');
        timerBEl.classList.remove('active');
    } else {
        timerWEl.classList.remove('active');
        timerBEl.classList.add('active');
    }

    if (wTime <= 30) timerWEl.classList.add('danger');
    else timerWEl.classList.remove('danger');
    
    if (bTime <= 30) timerBEl.classList.add('danger');
    else timerBEl.classList.remove('danger');
}

function tickTimer() {
    if (game.game_over()) {
        clearInterval(timerInterval);
        return;
    }
    
    if (game.turn() === 'w') {
        wTime--;
        if (wTime <= 0) {
            wTime = 0;
            clearInterval(timerInterval);
            statusEl.innerHTML = 'Game over, White ran out of time. Black wins!';
            timerWEl.classList.remove('active');
        }
    } else {
        bTime--;
        if (bTime <= 0) {
            bTime = 0;
            clearInterval(timerInterval);
            statusEl.innerHTML = 'Game over, Black ran out of time. White wins!';
            timerBEl.classList.remove('active');
        }
    }
    updateTimerDisplay();
}

function startTimers() {
    clearInterval(timerInterval);
    wTime = 600;
    bTime = 600;
    updateTimerDisplay();
    timerInterval = setInterval(tickTimer, 1000);
}

// Initialize the board UI
function initBoard() {
    boardEl.innerHTML = '';
    
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            // Adjust indices based on orientation
            const rankIndex = orientation === 'white' ? 7 - r : r;
            const fileIndex = orientation === 'white' ? c : 7 - c;
            
            const squareId = FILES[fileIndex] + (rankIndex + 1);
            
            const squareEl = document.createElement('div');
            squareEl.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
            squareEl.dataset.square = squareId;
            
            // Drag and drop events
            squareEl.addEventListener('dragover', handleDragOver);
            squareEl.addEventListener('drop', handleDrop);
            squareEl.addEventListener('dragenter', handleDragEnter);
            squareEl.addEventListener('dragleave', handleDragLeave);
            
            // Click to move (alternative to drag and drop)
            squareEl.addEventListener('click', () => handleSquareClick(squareId));
            
            boardEl.appendChild(squareEl);
        }
    }
    updateBoard();
}

function updateBoard() {
    const boardState = game.board();
    
    // Clear all pieces and highlights
    document.querySelectorAll('.square').forEach(sq => {
        sq.innerHTML = '';
        sq.classList.remove('last-move', 'in-check', 'valid-target', 'highlight');
    });
    
    // Check state
    let kingSquare = null;
    if (game.in_check()) {
        const turn = game.turn();
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                if (boardState[r][c] && boardState[r][c].type === 'k' && boardState[r][c].color === turn) {
                    kingSquare = FILES[c] + (8 - r);
                }
            }
        }
    }

    // Place pieces
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const squareState = boardState[r][c];
            const squareId = FILES[c] + (8 - r);
            const squareEl = document.querySelector(`[data-square="${squareId}"]`);
            
            if (!squareEl) continue;

            if (squareState) {
                const pieceKey = squareState.color === 'w' ? squareState.type.toUpperCase() : squareState.type.toLowerCase();
                
                const pieceEl = document.createElement('div');
                pieceEl.className = 'piece';
                pieceEl.style.backgroundImage = `url(${pieceImages[pieceKey]})`;
                pieceEl.draggable = true;
                pieceEl.dataset.square = squareId;
                
                pieceEl.addEventListener('dragstart', handleDragStart);
                pieceEl.addEventListener('dragend', handleDragEnd);
                
                squareEl.appendChild(pieceEl);
            }
            
            // Highlights
            if (lastMove && (squareId === lastMove.from || squareId === lastMove.to)) {
                squareEl.classList.add('last-move');
            }
            if (squareId === kingSquare) {
                squareEl.classList.add('in-check');
            }
        }
    }
    updateStatus();
    updateHistory();
}

// Drag functionality
function handleDragStart(e) {
    // Only allow dragging if it's that player's turn
    const squareId = e.target.dataset.square;
    const piece = game.get(squareId);
    if (!piece || piece.color !== game.turn()) {
        e.preventDefault();
        return;
    }

    draggedPiece = e.target;
    dragSourceSquare = squareId;
    setTimeout(() => draggedPiece.classList.add('dragging'), 0);
    
    // Highlight valid moves
    const moves = game.moves({ square: squareId, verbose: true });
    moves.forEach(m => {
        const sqEl = document.querySelector(`[data-square="${m.to}"]`);
        if(sqEl) sqEl.classList.add('valid-target');
    });
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    draggedPiece = null;
    dragSourceSquare = null;
    
    // Remove valid target highlights
    document.querySelectorAll('.valid-target').forEach(sq => {
        sq.classList.remove('valid-target');
    });
}

function handleDragOver(e) {
    e.preventDefault(); // Necessary to allow drop
}

function handleDragEnter(e) {
    e.preventDefault();
}

function handleDragLeave(e) {
    // Optional visual feedback
}

function handleDrop(e) {
    e.preventDefault();
    if (!dragSourceSquare) return;
    
    // Find drop target square
    let target = e.target;
    while(target && !target.classList.contains('square')) {
        target = target.parentElement;
    }
    if(!target) return;
    
    const targetSquareId = target.dataset.square;
    if (dragSourceSquare === targetSquareId) return;

    attemptMove(dragSourceSquare, targetSquareId);
}

// Click to move alternative
let selectedSquare = null;
function handleSquareClick(squareId) {
    if (selectedSquare) {
        if (selectedSquare === squareId) {
            // Deselect
            selectedSquare = null;
            document.querySelectorAll('.highlight, .valid-target').forEach(el => el.classList.remove('highlight', 'valid-target'));
        } else {
            // Attempt move
            attemptMove(selectedSquare, squareId);
            selectedSquare = null;
        }
    } else {
        // Select square
        const piece = game.get(squareId);
        if (piece && piece.color === game.turn()) {
            selectedSquare = squareId;
            const sqEl = document.querySelector(`[data-square="${squareId}"]`);
            sqEl.classList.add('highlight');
            
            // Highlight valid moves
            const moves = game.moves({ square: squareId, verbose: true });
            moves.forEach(m => {
                const targetSq = document.querySelector(`[data-square="${m.to}"]`);
                if(targetSq) targetSq.classList.add('valid-target');
            });
        }
    }
}

function attemptMove(from, to) {
    // Check for pawn promotion
    const piece = game.get(from);
    if (piece.type === 'p' && (to[1] === '8' || to[1] === '1')) {
        // Only trigger if it's a valid move (otherwise let chess.js handle invalid)
        const moves = game.moves({ verbose: true });
        const validPromo = moves.some(m => m.from === from && m.to === to);
        if (validPromo) {
            pendingPromotionMove = { from, to };
            showPromotionDialog(piece.color);
            return;
        }
    }

    makeMove({ from, to, promotion: 'q' });
}

function makeMove(moveObj) {
    if (wTime <= 0 || bTime <= 0) return; // Disallow moves if time is up
    
    const move = game.move(moveObj);
    if (move) {
        lastMove = move;
        updateBoard();
        updateTimerDisplay(); // reflect turn chance immediately
    } else {
        // Handle invalid move visually (snap back, which is handled naturally simply by updateBoard)
        updateBoard();
    }
}

function updateStatus() {
    let status = '';
    let moveColor = game.turn() === 'w' ? 'White' : 'Black';

    if (game.in_checkmate()) {
        status = `Game over, ${moveColor} is in checkmate.`;
        clearInterval(timerInterval);
        timerWEl.classList.remove('active');
        timerBEl.classList.remove('active');
    } else if (game.in_draw()) {
        status = 'Game drawn';
        clearInterval(timerInterval);
        timerWEl.classList.remove('active');
        timerBEl.classList.remove('active');
    } else {
        status = `${moveColor} to move`;
        if (game.in_check()) {
            status += ', ' + moveColor + ' is in check';
        }
    }
    statusEl.innerHTML = status;
}

function updateHistory() {
    const history = game.history({ verbose: true });
    historyBody.innerHTML = '';
    
    for (let i = 0; i < history.length; i += 2) {
        const tr = document.createElement('tr');
        
        const turnTd = document.createElement('td');
        turnTd.textContent = Math.floor(i / 2) + 1;
        
        const whiteTd = document.createElement('td');
        whiteTd.textContent = history[i].san;
        
        const blackTd = document.createElement('td');
        blackTd.textContent = history[i+1] ? history[i+1].san : '';
        
        tr.appendChild(turnTd);
        tr.appendChild(whiteTd);
        tr.appendChild(blackTd);
        historyBody.appendChild(tr);
    }
    
    // Auto-scroll to bottom
    const wrapper = document.querySelector('.history-table-wrapper');
    wrapper.scrollTop = wrapper.scrollHeight;
}

// Promotion handling
function showPromotionDialog(color) {
    promoDialog.classList.remove('hidden');
    const colorPrefix = color === 'w' ? 'l' : 'd';
    
    document.getElementById('promo-q').src = pieceImages[color === 'w' ? 'Q' : 'q'];
    document.getElementById('promo-r').src = pieceImages[color === 'w' ? 'R' : 'r'];
    document.getElementById('promo-b').src = pieceImages[color === 'w' ? 'B' : 'b'];
    document.getElementById('promo-n').src = pieceImages[color === 'w' ? 'N' : 'n'];
}

document.querySelectorAll('.promo-pieces img').forEach(img => {
    img.addEventListener('click', (e) => {
        const promoPiece = e.target.dataset.piece;
        promoDialog.classList.add('hidden');
        if (pendingPromotionMove) {
            makeMove({ ...pendingPromotionMove, promotion: promoPiece });
            pendingPromotionMove = null;
        }
    });
});

resetBtn.addEventListener('click', () => {
    game.reset();
    lastMove = null;
    selectedSquare = null;
    updateBoard();
    startTimers();
});

flipBtn.addEventListener('click', () => {
    orientation = orientation === 'white' ? 'black' : 'white';
    initBoard();
});

// Start the game immediately
initBoard();
startTimers();
