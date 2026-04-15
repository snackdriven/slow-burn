import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DriftMeter } from './DriftMeter';

describe('DriftMeter', () => {
  it('renders DRIFT 0% for score=0', () => {
    render(<DriftMeter score={0} />);
    expect(screen.getByText(/DRIFT 0%/)).toBeInTheDocument();
  });

  it('renders DRIFT 100% for score=1', () => {
    render(<DriftMeter score={1} />);
    expect(screen.getByText(/DRIFT 100%/)).toBeInTheDocument();
  });

  it('rounds score to nearest integer percent', () => {
    render(<DriftMeter score={0.456} />);
    expect(screen.getByText(/DRIFT 46%/)).toBeInTheDocument();
  });

  it('uses green class for low drift', () => {
    const { container } = render(<DriftMeter score={0.1} />);
    const root = container.firstChild as HTMLElement;
    expect(root.className).toMatch(/green/);
  });

  it('uses amber class for mid drift', () => {
    const { container } = render(<DriftMeter score={0.5} />);
    const root = container.firstChild as HTMLElement;
    expect(root.className).toMatch(/amber|yellow/);
  });

  it('uses red class for high drift', () => {
    const { container } = render(<DriftMeter score={0.9} />);
    const root = container.firstChild as HTMLElement;
    expect(root.className).toMatch(/red/);
  });

  it('renders 10 cells', () => {
    const { container } = render(<DriftMeter score={0} />);
    const cells = container.querySelectorAll('[data-testid="drift-cell"]');
    expect(cells.length).toBe(10);
  });

  it('lights all 10 cells at score=0 (full signal)', () => {
    const { container } = render(<DriftMeter score={0} />);
    const lit = container.querySelectorAll('[data-testid="drift-cell"][data-lit="true"]');
    expect(lit.length).toBe(10);
  });

  it('lights 0 cells at score=1 (no signal)', () => {
    const { container } = render(<DriftMeter score={1} />);
    const lit = container.querySelectorAll('[data-testid="drift-cell"][data-lit="true"]');
    expect(lit.length).toBe(0);
  });

  it('lights 5 cells at score=0.5', () => {
    const { container } = render(<DriftMeter score={0.5} />);
    const lit = container.querySelectorAll('[data-testid="drift-cell"][data-lit="true"]');
    expect(lit.length).toBe(5);
  });

  it('uses monospace font on the label', () => {
    render(<DriftMeter score={0.5} />);
    const label = screen.getByText(/DRIFT 50%/);
    expect(label.className).toMatch(/mono/);
  });
});
