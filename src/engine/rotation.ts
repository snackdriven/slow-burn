import type { Session, Author, Mode, Provider } from '../state/types';

export function nextAuthor(session: Session): Author {
  return session.rotation[session.segments.length % session.rotation.length];
}

export const ROTATION_PRESETS = {
  alternating: ['human', 'claude'] as Author[],
  autoAi: ['claude', 'gemini'] as Author[],
  bookend: ['human', 'claude', 'gemini', 'human'] as Author[],
  triAi: ['claude', 'gemini', 'claude'] as Author[],
};

export function rotationForMode(mode: Mode, custom?: Author[], provider?: Provider): Author[] {
  const isLocal = provider === 'local';
  switch (mode) {
    case 'alternating':
      return isLocal ? ['human', 'ollama'] : ['human', 'claude'];
    case 'auto':
      // ['claude', 'ollama'] keeps next alternating so the React effect re-fires.
      // Both slots route through Ollama when provider === 'local'.
      return isLocal ? ['claude', 'ollama'] : ['claude', 'gemini'];
    case 'custom':
      return custom && custom.length > 0
        ? [...custom]
        : isLocal
          ? ['human', 'ollama']
          : ['human', 'claude'];
  }
}
