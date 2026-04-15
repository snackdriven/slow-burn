import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Tape } from './Tape';
import type { Segment } from '../state/types';

// jsdom doesn't implement scrollIntoView
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
});

const seg = (id: string, author: Segment['author'], text: string): Segment => ({
  id,
  author,
  text,
  createdAt: 0,
});

describe('Tape', () => {
  it('renders N cards and N-1 fold indicators', () => {
    const segments = [
      seg('1', 'human', 'seed text'),
      seg('2', 'claude', 'turn one'),
      seg('3', 'gemini', 'turn two'),
    ];
    render(<Tape segments={segments} foldDepth={3} />);
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getAllByText(/FOLD \(3 lines visible\)/)).toHaveLength(2);
  });

  it('labels the first segment as SEED', () => {
    const segments = [
      seg('1', 'human', 'seed'),
      seg('2', 'claude', 'response'),
    ];
    render(<Tape segments={segments} foldDepth={2} />);
    expect(screen.getByText(/SEED \/\/ YOU/)).toBeInTheDocument();
    expect(screen.getByText(/TURN 1 \/\/ CLAUDE/)).toBeInTheDocument();
  });

  it('renders nothing special with empty segments', () => {
    const { container } = render(<Tape segments={[]} foldDepth={3} />);
    expect(container.querySelectorAll('article')).toHaveLength(0);
  });

  it('passes isStreaming to the matching segment', () => {
    const segments = [seg('1', 'human', 'seed'), seg('2', 'claude', 'streaming')];
    render(<Tape segments={segments} foldDepth={3} streamingSegmentId="2" />);
    expect(screen.getByTestId('stream-cursor')).toBeInTheDocument();
  });
});
