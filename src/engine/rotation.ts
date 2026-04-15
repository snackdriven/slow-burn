import type { Session, Author } from '../state/types';

export function nextAuthor(session: Session): Author {
  void session;
  throw new Error('not implemented');
}
