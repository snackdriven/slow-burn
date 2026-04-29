import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SegmentCard } from './SegmentCard';
import type { Segment } from '../state/types';

const makeSegment = (overrides: Partial<Segment> = {}): Segment => ({
  id: 's1',
  author: 'claude',
  text: 'line one\nline two',
  createdAt: 0,
  ...overrides,
});

describe('SegmentCard', () => {
  it('renders text preserving line breaks', () => {
    render(
      <SegmentCard segment={makeSegment()} distanceFromNewest={0} turnNumber={3} />,
    );
    expect(screen.getByText(/line one/)).toBeInTheDocument();
    expect(screen.getByText(/line two/)).toBeInTheDocument();
  });

  it('labels seed as SEED // YOU', () => {
    render(
      <SegmentCard
        segment={makeSegment({ author: 'human' })}
        distanceFromNewest={2}
        turnNumber={0}
        isSeed
      />,
    );
    expect(screen.getByText(/SEED \/\/ YOU/)).toBeInTheDocument();
  });

  it('labels turns with author uppercased', () => {
    render(
      <SegmentCard
        segment={makeSegment({ author: 'claude' })}
        distanceFromNewest={1}
        turnNumber={3}
      />,
    );
    expect(screen.getByText(/TURN 3 \/\/ CLAUDE/)).toBeInTheDocument();
  });

  it('exposes distanceFromNewest as a CSS custom property for the aging filter', () => {
    const { container } = render(
      <SegmentCard segment={makeSegment()} distanceFromNewest={2} turnNumber={1} />,
    );
    const article = container.querySelector('article');
    expect(article).not.toBeNull();
    const style = article!.getAttribute('style') || '';
    expect(style).toContain('--slow-burn-distance: 2');
    expect(article!.classList.contains('slow-burn-aged')).toBe(true);
  });

  it('shows blinking cursor when streaming', () => {
    render(
      <SegmentCard
        segment={makeSegment()}
        distanceFromNewest={0}
        turnNumber={1}
        isStreaming
      />,
    );
    expect(screen.getByTestId('stream-cursor')).toBeInTheDocument();
  });

  it('does not show cursor when not streaming', () => {
    render(
      <SegmentCard segment={makeSegment()} distanceFromNewest={0} turnNumber={1} />,
    );
    expect(screen.queryByTestId('stream-cursor')).toBeNull();
  });
});
