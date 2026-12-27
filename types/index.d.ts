export type Phase =
  | { kind: 'idle' }
  /** The mod's own field is open, for a box the app does not let it read. */
  | { kind: 'compose'; draft: string }
  | { kind: 'busy' }
  /** The enhanced prompt is shown, to copy or to put in the box. */
  | { kind: 'result'; original: string; text: string }
  /** The box holds the enhanced prompt; `original` is what Undo restores. */
  | { kind: 'done'; original: string }

declare module 'claude-code' {
  interface PluginState {
    'enhance-prompt': { phase: Phase }
  }
}
