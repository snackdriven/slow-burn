import type { Session, Author } from '../state/types';

export function nextAuthor(session: Session): Author {
  return session.rotation[session.segments.length % session.rotation.length];
}
