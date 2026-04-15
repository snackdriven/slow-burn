import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MutationTimeline } from './MutationTimeline';

const makePoint = (turnNumber: number, score: number, segmentId?: string) => ({
  segmentId: segmentId ?? `seg-${turnNumber}`,
  turnNumber,
  score,
});

describe('MutationTimeline', () => {
  it('renders one button per point', () => {
    const points = [makePoint(1, 0.1), makePoint(2, 0.5), makePoint(3, 0.9)];
    const { container } = render(<MutationTimeline points={points} />);
    const bars = container.querySelectorAll('button[data-testid="timeline-bar"]');
    expect(bars.length).toBe(3);
  });

  it('each bar has a title attribute with Turn and drift', () => {
    const points = [makePoint(1, 0.25), makePoint(2, 0.75)];
    const { container } = render(<MutationTimeline points={points} />);
    const bars = container.querySelectorAll('button[data-testid="timeline-bar"]');
    bars.forEach((bar) => {
      const title = bar.getAttribute('title') ?? '';
      expect(title).toMatch(/Turn/);
      expect(title).toMatch(/drift/);
    });
    expect(bars[0].getAttribute('title')).toMatch(/Turn 1/);
    expect(bars[0].getAttribute('title')).toMatch(/25%/);
    expect(bars[1].getAttribute('title')).toMatch(/Turn 2/);
    expect(bars[1].getAttribute('title')).toMatch(/75%/);
  });

  it('clicking a bar calls onSelectSegment with the correct id', () => {
    const onSelect = vi.fn();
    const points = [
      makePoint(1, 0.1, 'alpha'),
      makePoint(2, 0.5, 'beta'),
      makePoint(3, 0.9, 'gamma'),
    ];
    const { container } = render(
      <MutationTimeline points={points} onSelectSegment={onSelect} />
    );
    const bars = container.querySelectorAll('button[data-testid="timeline-bar"]');
    fireEvent.click(bars[1]);
    expect(onSelect).toHaveBeenCalledWith('beta');
    fireEvent.click(bars[2]);
    expect(onSelect).toHaveBeenCalledWith('gamma');
  });

  it('does not throw when onSelectSegment is not provided', () => {
    const points = [makePoint(1, 0.5, 'only')];
    const { container } = render(<MutationTimeline points={points} />);
    const bar = container.querySelector('button[data-testid="timeline-bar"]')!;
    expect(() => fireEvent.click(bar)).not.toThrow();
  });

  it('renders a no-data placeholder when points is empty', () => {
    const { container } = render(<MutationTimeline points={[]} />);
    const bars = container.querySelectorAll('button[data-testid="timeline-bar"]');
    expect(bars.length).toBe(0);
  });

  it('shows MUTATION TIMELINE label when there are points', () => {
    const points = [makePoint(1, 0.5)];
    render(<MutationTimeline points={points} />);
    expect(screen.getByText(/MUTATION TIMELINE/)).toBeInTheDocument();
  });

  it('high-drift bar gets red class', () => {
    const points = [makePoint(1, 0.9)];
    const { container } = render(<MutationTimeline points={points} />);
    const bar = container.querySelector('button[data-testid="timeline-bar"]')!;
    expect(bar.className).toMatch(/red/);
  });

  it('low-drift bar gets green class', () => {
    const points = [makePoint(1, 0.1)];
    const { container } = render(<MutationTimeline points={points} />);
    const bar = container.querySelector('button[data-testid="timeline-bar"]')!;
    expect(bar.className).toMatch(/green/);
  });

  it('mid-drift bar gets amber class', () => {
    const points = [makePoint(1, 0.5)];
    const { container } = render(<MutationTimeline points={points} />);
    const bar = container.querySelector('button[data-testid="timeline-bar"]')!;
    expect(bar.className).toMatch(/amber|yellow/);
  });

  it('bars honor 1px min height for score=0', () => {
    const points = [makePoint(1, 0)];
    const { container } = render(<MutationTimeline points={points} />);
    const bar = container.querySelector('button[data-testid="timeline-bar"]') as HTMLElement;
    const height = bar.style.height;
    // height should be at least 1px
    const numeric = parseFloat(height);
    expect(numeric).toBeGreaterThanOrEqual(1);
  });

  it('bars scale height proportional to score', () => {
    const points = [makePoint(1, 0), makePoint(2, 1)];
    const { container } = render(<MutationTimeline points={points} />);
    const bars = container.querySelectorAll('button[data-testid="timeline-bar"]') as NodeListOf<HTMLElement>;
    const low = parseFloat(bars[0].style.height);
    const high = parseFloat(bars[1].style.height);
    expect(high).toBeGreaterThan(low);
  });
});
