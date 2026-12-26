export type Phase =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'done'; original: string }

declare module 'claude-code' {
  interface PluginState {
    'enhance-prompt': { phase: Phase }
  }
}
