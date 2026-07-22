export function shouldRenderBoard(commandType, events = []) {
  return commandType === 'RequestShuffle' || commandType === 'RestartConfirmed' || events.some((event) => event.type === 'BoardReshuffled');
}

export function escapeRoute({modalOpen, phase}) {
  if (modalOpen) return 'dialog';
  if (phase === 'won' || phase === 'lost') return 'none';
  return phase === 'paused' ? 'resume' : 'pause';
}
