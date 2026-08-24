import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Settings2,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

const STORAGE_KEY = 'tablemark-game-v1';
const COLORS = ['#f5b14a', '#3ec3a0', '#e86b4f', '#5aa9e6', '#b07ad8', '#e77ca6'];
const makeId = () =>
  globalThis.crypto?.randomUUID?.() ?? `player-${Date.now()}-${Math.random().toString(16).slice(2)}`;

type Player = { id: string; name: string; color: string };
type Round = { number: number; scores: Record<string, number>; bids?: Record<string, string>; dealerId?: string };
type Game = {
  name: string;
  players: Player[];
  startingRound: number;
  direction: 'up' | 'down';
  dealerEnabled?: boolean;
  dealerId?: string;
  biddingEnabled?: boolean;
  rounds: Round[];
  createdAt: number;
};
type Tab = 'score' | 'table' | 'graph';

function readGame(): Game | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as Game) : null;
  } catch {
    return null;
  }
}

function saveGame(game: Game | null) {
  if (game) localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  else localStorage.removeItem(STORAGE_KEY);
}

function formatNumber(value: number) {
  return value > 0 ? `+${value}` : `${value}`;
}

function getDealerForRound(game: Game, roundIndex: number, round?: Round) {
  if (!game.dealerEnabled) return null;
  const stored = round?.dealerId ? game.players.find((p) => p.id === round.dealerId) : undefined;
  if (stored) return stored;
  const startIdx = Math.max(0, game.players.findIndex((p) => p.id === game.dealerId));
  return game.players[(startIdx + roundIndex) % game.players.length] ?? null;
}

function Brand() {
  return (
    <div className="brand-row">
      <div className="brand">
        <div className="brand-mark">
          <ClipboardList size={21} strokeWidth={2.5} />
        </div>
        <div>
          <div className="brand-name">Tablemark</div>
          <span className="brand-sub">A better score pad</span>
        </div>
      </div>
      <span className="brand-tag">Offline by design</span>
    </div>
  );
}

function Setup({ existing, onStart }: { existing?: Game | null; onStart: (game: Game) => void }) {
  const [name, setName] = useState(existing?.name ?? '');
  const [startingRound, setStartingRound] = useState(`${existing?.startingRound ?? 1}`);
  const [direction, setDirection] = useState<'up' | 'down'>(existing?.direction ?? 'up');
  const [dealerEnabled, setDealerEnabled] = useState(existing?.dealerEnabled ?? false);
  const [dealerId, setDealerId] = useState(existing?.dealerId ?? existing?.players[0]?.id ?? '');
  const [biddingEnabled, setBiddingEnabled] = useState(existing?.biddingEnabled ?? false);
  const [players, setPlayers] = useState<Player[]>(
    existing?.players ?? [
      { id: makeId(), name: '', color: COLORS[0] },
      { id: makeId(), name: '', color: COLORS[1] },
    ],
  );
  const [error, setError] = useState('');

  const updatePlayer = (id: string, value: string) =>
    setPlayers((cur) => cur.map((p) => (p.id === id ? { ...p, name: value } : p)));

  const addPlayer = () => {
    if (players.length < 6)
      setPlayers((cur) => [...cur, { id: makeId(), name: '', color: COLORS[cur.length % COLORS.length] }]);
  };

  const removePlayer = (id: string) => {
    if (players.length > 2) {
      setPlayers((cur) => cur.filter((p) => p.id !== id));
      if (dealerId === id) setDealerId(players.find((p) => p.id !== id)?.id ?? '');
    }
  };

  const cycleColor = (id: string) =>
    setPlayers((cur) =>
      cur.map((p) => {
        if (p.id !== id) return p;
        return { ...p, color: COLORS[(COLORS.indexOf(p.color) + 1) % COLORS.length] };
      }),
    );

  const startGame = (event: FormEvent) => {
    event.preventDefault();
    const clean = players.map((p) => ({ ...p, name: p.name.trim() }));
    if (!name.trim()) return setError('Give this game a name first.');
    if (clean.some((p) => !p.name)) return setError('Every seat needs a player name.');
    if (new Set(clean.map((p) => p.name.toLowerCase())).size !== clean.length)
      return setError('Player names should be unique.');
    const start = Number(startingRound);
    if (!Number.isFinite(start)) return setError('Starting round must be a number.');
    onStart({
      name: name.trim(),
      players: clean,
      startingRound: start,
      direction,
      dealerEnabled,
      dealerId: dealerEnabled ? dealerId : undefined,
      biddingEnabled,
      rounds: existing?.rounds ?? [],
      createdAt: existing?.createdAt ?? Date.now(),
    });
  };

  return (
    <div className="app">
      <div className="shell">
        <Brand />
        <main className="setup-wrap">
          <form className="setup-card" onSubmit={startGame}>
            <div className="eyebrow">Set the table</div>
            <h1>{existing ? 'Tune the rules.' : 'Ready when the cards are.'}</h1>
            <p className="intro">
              A score pad built for the middle of the table. Set the seats once, then keep your hands in the game.
            </p>

            <div className="field-grid">
              <label>
                <span className="field-label">Game name</span>
                <input
                  className="text-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Friday night rummy"
                  autoComplete="off"
                />
              </label>

              <div>
                <div className="player-header">
                  <span className="field-label" style={{ marginBottom: 0 }}>Players</span>
                  <button type="button" className="text-button" onClick={addPlayer} disabled={players.length >= 6}>
                    + Add seat
                  </button>
                </div>
                <div className="player-list">
                  {players.map((player, index) => (
                    <div className="player-row" key={player.id}>
                      <button
                        type="button"
                        className="color-button"
                        style={{ '--player-color': player.color } as CSSProperties}
                        onClick={() => cycleColor(player.id)}
                        aria-label={`Change ${player.name || `player ${index + 1}`} color`}
                      />
                      <input
                        className="text-input"
                        value={player.name}
                        onChange={(e) => updatePlayer(player.id, e.target.value)}
                        placeholder={`Player ${index + 1}`}
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => removePlayer(player.id)}
                        disabled={players.length <= 2}
                        aria-label={`Remove ${player.name || `player ${index + 1}`}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="setting-block">
                  <div className="setting-header">
                    <span className="field-label" style={{ marginBottom: 0 }}>Dealer tracker</span>
                    <span className="setting-status">{dealerEnabled ? 'On' : 'Off'}</span>
                  </div>
                  <div className="choice-grid">
                    <button type="button" className={`choice-button ${dealerEnabled ? 'active' : ''}`} onClick={() => setDealerEnabled(true)}>
                      On
                    </button>
                    <button type="button" className={`choice-button ${!dealerEnabled ? 'active' : ''}`} onClick={() => setDealerEnabled(false)}>
                      Off
                    </button>
                  </div>
                  {dealerEnabled && (
                    <label className="setting-select-label">
                      <span className="field-label">Starting dealer</span>
                      <select className="select-input" value={dealerId} onChange={(e) => setDealerId(e.target.value)}>
                        {players.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name || 'Unnamed player'}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                <div className="setting-block">
                  <div className="setting-header">
                    <span className="field-label" style={{ marginBottom: 0 }}>Round bidding</span>
                    <span className="setting-status">{biddingEnabled ? 'On' : 'Off'}</span>
                  </div>
                  <div className="choice-grid">
                    <button type="button" className={`choice-button ${biddingEnabled ? 'active' : ''}`} onClick={() => setBiddingEnabled(true)}>
                      On
                    </button>
                    <button type="button" className={`choice-button ${!biddingEnabled ? 'active' : ''}`} onClick={() => setBiddingEnabled(false)}>
                      Off
                    </button>
                  </div>
                </div>
              </div>

              <div className="setup-options">
                <label>
                  <span className="field-label">First round</span>
                  <input className="text-input" type="number" value={startingRound} onChange={(e) => setStartingRound(e.target.value)} />
                </label>
                <div>
                  <span className="field-label">Count rounds</span>
                  <div className="choice-grid">
                    <button type="button" className={`choice-button ${direction === 'up' ? 'active' : ''}`} onClick={() => setDirection('up')}>
                      <ArrowUp size={15} /> Up
                    </button>
                    <button type="button" className={`choice-button ${direction === 'down' ? 'active' : ''}`} onClick={() => setDirection('down')}>
                      <ArrowDown size={15} /> Down
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {error && <p className="setup-error">{error}</p>}

            <button type="submit" className="primary-button">
              {existing ? 'Save game setup' : 'Deal the first hand'}
              <ChevronRight size={17} />
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}

function GameView({ initialGame, onReset }: { initialGame: Game; onReset: () => void }) {
  const [game, setGame] = useState(initialGame);
  const [tab, setTab] = useState<Tab>('score');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [draftBids, setDraftBids] = useState<Record<string, string>>({});
  const [graphMode, setGraphMode] = useState<'round' | 'total'>('total');
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState('');
  const [editingSetup, setEditingSetup] = useState(false);

  useEffect(() => saveGame(game), [game]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const totals = useMemo(
    () =>
      game.players
        .map((player) => ({
          ...player,
          total: game.rounds.reduce((sum, r) => sum + (r.scores[player.id] ?? 0), 0),
        }))
        .sort((a, b) => b.total - a.total),
    [game],
  );

  const currentRound = game.startingRound + game.rounds.length * (game.direction === 'up' ? 1 : -1);
  const currentDealer = getDealerForRound(game, game.rounds.length);

  const updateDraft = (id: string, value: string) => setDraft((cur) => ({ ...cur, [id]: value }));
  const updateBid = (id: string, value: string) => setDraftBids((cur) => ({ ...cur, [id]: value }));

  const toggleScoreSign = (id: string) =>
    setDraft((cur) => {
      const value = cur[id] ?? '';
      if (!value) return { ...cur, [id]: '-' };
      return { ...cur, [id]: value.startsWith('-') ? value.slice(1) : `-${value.replace(/^\+/, '')}` };
    });

  const submitRound = () => {
    const scores = Object.fromEntries(game.players.map((p) => [p.id, Number(draft[p.id] || 0)]));
    const bids = Object.fromEntries(game.players.map((p) => [p.id, draftBids[p.id] ?? '']));
    if (game.biddingEnabled && Object.values(bids).some((b) => b.trim() !== '' && !Number.isFinite(Number(b)))) {
      setToast('Use numbers for each bid.');
      return;
    }
    if (Object.values(scores).some((s) => !Number.isFinite(s))) {
      setToast('Use numbers for each score.');
      return;
    }
    setGame((cur) => ({
      ...cur,
      rounds: [...cur.rounds, { number: currentRound, scores, bids: cur.biddingEnabled ? bids : undefined, dealerId: currentDealer?.id }],
    }));
    setDraft({});
    setDraftBids({});
    setToast(`Round ${currentRound} tucked away`);
  };

  const undoRound = () => {
    if (!game.rounds.length) return setToast('There is no round to undo yet.');
    const undone = game.rounds[game.rounds.length - 1];
    setGame((cur) => ({ ...cur, rounds: cur.rounds.slice(0, -1) }));
    setToast(`Round ${undone.number} returned to the deck`);
  };

  const handleNewGame = () => {
    saveGame(null);
    onReset();
  };

  if (editingSetup) {
    return (
      <Setup
        existing={game}
        onStart={(updated) => {
          setGame(updated);
          setEditingSetup(false);
          setToast('Game setup updated');
        }}
      />
    );
  }

  return (
    <div className="app">
      <div className="shell">
        <Brand />

        <header className="game-header">
          <div>
            <div className="eyebrow">In play</div>
            <h1 className="game-title">{game.name}</h1>
            <p className="round-caption">
              Round <strong>{currentRound}</strong> · {game.players.length} players · saved on this device
            </p>
          </div>
          <div className="header-actions">
            <button className="icon-button" onClick={() => setEditingSetup(true)} aria-label="Edit game setup">
              <Settings2 size={17} />
            </button>
            <button className="secondary-button" onClick={() => setConfirm(true)}>
              New game
            </button>
          </div>
        </header>

        <nav className="tabbar" aria-label="Score views">
          <button className={`tab ${tab === 'score' ? 'active' : ''}`} onClick={() => setTab('score')}>
            <Sparkles size={15} /> Enter scores
          </button>
          <button className={`tab ${tab === 'table' ? 'active' : ''}`} onClick={() => setTab('table')}>
            <ClipboardList size={15} /> Score table
          </button>
          <button className={`tab ${tab === 'graph' ? 'active' : ''}`} onClick={() => setTab('graph')}>
            <BarChart3 size={15} /> Graph
          </button>
        </nav>

        {tab === 'score' && (
          <section className="panel panel-pad">
            <div className="panel-heading">
              <h2>Round {currentRound}</h2>
              <span>{currentDealer ? `dealer: ${currentDealer.name}` : game.biddingEnabled ? 'bid + points' : 'add points'}</span>
            </div>
            <div className="score-input-list">
              {game.players.map((player) => (
                <label className="score-input-row" key={player.id}>
                  <span className="player-dot" style={{ '--player-color': player.color } as CSSProperties} />
                  <span className="player-copy">
                    <strong>
                      {player.name}
                      {currentDealer?.id === player.id && <span className="dealer-badge">DEALER</span>}
                    </strong>
                    <small>{totals.find((t) => t.id === player.id)?.total ?? 0} total so far</small>
                  </span>
                  {game.biddingEnabled && (
                    <input
                      className="bid-number"
                      type="text"
                      inputMode="numeric"
                      value={draftBids[player.id] ?? ''}
                      onChange={(e) => updateBid(player.id, e.target.value)}
                      placeholder="Bid"
                      aria-label={`${player.name} bid`}
                    />
                  )}
                  <button
                    type="button"
                    className="score-sign-button"
                    onClick={() => toggleScoreSign(player.id)}
                    aria-label={`Toggle positive or negative for ${player.name} score`}
                  >
                    ±
                  </button>
                  <input
                    className="score-number"
                    type="text"
                    inputMode="decimal"
                    value={draft[player.id] ?? ''}
                    onChange={(e) => updateDraft(player.id, e.target.value)}
                    placeholder="0"
                    aria-label={`${player.name} score`}
                  />
                </label>
              ))}
            </div>
            <div className="score-helper">
              <CircleHelp size={15} />
              {game.biddingEnabled
                ? 'Enter each bid near the player name, then enter points.'
                : 'Enter points with the numeric keyboard. Use ± for negative scores.'}
            </div>
            <button className="primary-button submit-button" onClick={submitRound}>
              <Check size={17} /> Submit round
            </button>
          </section>
        )}

        {tab === 'table' && <ScoreTable game={game} totals={totals} />}
        {tab === 'graph' && <GraphView game={game} mode={graphMode} setMode={setGraphMode} />}

        <div className="footer-row">
          <button className="secondary-button" onClick={undoRound} disabled={!game.rounds.length}>
            <Undo2 size={15} /> Undo last round
          </button>
          <span className="footer-meta">
            {game.rounds.length ? `${game.rounds.length} ${game.rounds.length === 1 ? 'round' : 'rounds'} logged` : 'No rounds logged'}
          </span>
        </div>

        {toast && <div className="toast-note">{toast}</div>}
        {confirm && <ConfirmSheet onCancel={() => setConfirm(false)} onConfirm={handleNewGame} />}
      </div>
    </div>
  );
}

function ScoreTable({ game, totals }: { game: Game; totals: (Player & { total: number })[] }) {
  const displayed = [...game.rounds].reverse();
  return (
    <section className="panel table-panel">
      <div className="panel-pad" style={{ paddingBottom: 8 }}>
        <div className="panel-heading">
          <h2>Every hand, accounted for.</h2>
          <span>{game.rounds.length} rounds</span>
        </div>
      </div>
      {game.rounds.length ? (
        <div className="table-scroll">
          <table className="score-table">
            <thead>
              <tr>
                <th>Player</th>
                {displayed.map((round) => {
                  const dealer = getDealerForRound(game, game.rounds.indexOf(round), round);
                  return (
                    <th key={round.number}>
                      <span className="round-heading">
                        R{round.number}
                        {dealer && <small>{dealer.name}</small>}
                      </span>
                    </th>
                  );
                })}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {totals.map((player, index) => {
                const isWinner = index === 0 || player.total === totals[0]?.total;
                return (
                  <tr className={isWinner ? 'winner-row' : ''} key={player.id}>
                    <td>
                      <span className="table-player">
                        <span className="player-dot" style={{ '--player-color': player.color } as CSSProperties} />
                        {player.name}
                        {isWinner && <span className="winner-badge">WIN</span>}
                      </span>
                    </td>
                    {displayed.map((round) => {
                      const score = round.scores[player.id] ?? 0;
                      const bid = round.bids?.[player.id];
                      const top = Math.max(...game.players.map((rp) => round.scores[rp.id] ?? 0));
                      const isRoundWinner = score === top;
                      return (
                        <td className={score > 0 ? 'positive' : score < 0 ? 'negative' : ''} key={`${player.id}-${round.number}`}>
                          <span className="round-score">
                            {formatNumber(score)}
                            {isRoundWinner && (
                              <span className="round-winner-star" title="Round winner" aria-label="Round winner">★</span>
                            )}
                          </span>
                          {bid && <small className="bid-value">bid {bid}</small>}
                        </td>
                      );
                    })}
                    <td className="total-cell">{player.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState text="Submit the first round to start your table." />
      )}
    </section>
  );
}

function GraphView({
  game,
  mode,
  setMode,
}: {
  game: Game;
  mode: 'round' | 'total';
  setMode: (m: 'round' | 'total') => void;
}) {
  const values = game.players.map((player) =>
    game.rounds.map((round, index) =>
      mode === 'round'
        ? round.scores[player.id] ?? 0
        : game.rounds.slice(0, index + 1).reduce((sum, r) => sum + (r.scores[player.id] ?? 0), 0),
    ),
  );
  const flat = values.flat();
  const max = Math.max(1, ...flat);
  const min = Math.min(0, ...flat);
  const range = max - min || 1;
  const width = 1000;
  const height = 260;

  const xFor = (i: number) =>
    game.rounds.length === 1 ? width / 2 : (i / (game.rounds.length - 1)) * width;
  const yFor = (v: number) => height - ((v - min) / range) * height;
  const pointsFor = (series: number[]) =>
    series.map((v, i) => `${xFor(i)},${yFor(v)}`).join(' ');

  return (
    <section className="panel graph-panel">
      <div className="graph-toolbar">
        <div className="segmented">
          <button className={`segment ${mode === 'round' ? 'active' : ''}`} onClick={() => setMode('round')}>
            Per round
          </button>
          <button className={`segment ${mode === 'total' ? 'active' : ''}`} onClick={() => setMode('total')}>
            Running total
          </button>
        </div>
        <div className="legend">
          {game.players.map((p) => (
            <span className="legend-item" key={p.id}>
              <i className="legend-dot" style={{ '--player-color': p.color } as CSSProperties} />
              {p.name}
            </span>
          ))}
        </div>
      </div>

      {game.rounds.length ? (
        <div className="chart">
          <div className="y-axis">
            <span>{max}</span>
            <span>{Math.round(min + range * 0.5)}</span>
            <span>{min}</span>
          </div>
          <div>
            <div className="chart-area">
              <div className="chart-lines">
                <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
                  {values.map((series, i) => (
                    <polyline
                      key={game.players[i].id}
                      points={pointsFor(series)}
                      fill="none"
                      stroke={game.players[i].color}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))}
                  {values.map((series, pi) =>
                    series.map((v, i) => (
                      <circle
                        className="chart-point"
                        key={`${pi}-${i}`}
                        cx={xFor(i)}
                        cy={yFor(v)}
                        r="7"
                        fill={game.players[pi].color}
                      />
                    )),
                  )}
                </svg>
              </div>
            </div>
            <div className="x-axis">
              {game.rounds.length < 8 ? (
                game.rounds.map((r) => <span key={r.number}>R{r.number}</span>)
              ) : (
                <>
                  <span>R{game.rounds[0].number}</span>
                  <span>R{game.rounds[Math.floor(game.rounds.length / 2)].number}</span>
                  <span>R{game.rounds[game.rounds.length - 1].number}</span>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <EmptyState text="Your score lines will appear after the first round." />
      )}
    </section>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="empty-state">
      <BarChart3 size={26} />
      <strong>Nothing to plot yet</strong>
      <p>{text}</p>
    </div>
  );
}

function ConfirmSheet({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="confirm-backdrop" role="presentation">
      <div className="confirm-sheet" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <button className="icon-button close" onClick={onCancel} aria-label="Close">
          <X size={17} />
        </button>
        <h2 id="confirm-title">Start a new game?</h2>
        <p>This will clear the current score pad from this device. Your table will be ready for a fresh deal.</p>
        <div className="confirm-actions">
          <button className="secondary-button" onClick={onCancel}>
            Keep this game
          </button>
          <button className="secondary-button danger-button" onClick={onConfirm}>
            Clear &amp; start over
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [game, setGame] = useState<Game | null>(() => readGame());

  if (game) {
    return <GameView initialGame={game} onReset={() => setGame(null)} />;
  }
  return (
    <Setup
      onStart={(newGame) => {
        saveGame(newGame);
        setGame(newGame);
      }}
    />
  );
}
