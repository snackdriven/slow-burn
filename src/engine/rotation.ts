import type { Session, Author, Mode } from '../state/types';

export function nextAuthor(session: Session): Author {
  return session.rotation[session.segments.length % session.rotation.length];
}

export const ROTATION_PRESETS = {
  alternating: ['human', 'claude'] as Author[],
  autoAi: ['claude', 'gemini'] as Author[],
  bookend: ['human', 'claude', 'gemini', 'human'] as Author[],
  triAi: ['claude', 'gemini', 'claude'] as Author[],
};

export function rotationForMode(mode: Mode, custom?: Author[]): Author[] {
  switch (mode) {
    case 'alternating':
      return ['human', 'claude'];
    case 'auto':
      return ['claude', 'gemini'];
    case 'custom':
      return custom && custom.length > 0 ? [...custom] : ['human', 'claude'];
  }
}
