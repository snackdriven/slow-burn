import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FoldIndicator } from './FoldIndicator';

describe('FoldIndicator', () => {
  it('shows correct line count', () => {
    render(<FoldIndicator foldDepth={3} />);
    expect(screen.getByText(/fold . 3 lines visible/i)).toBeInTheDocument();
  });

  it('renders different counts', () => {
    const { rerender } = render(<FoldIndicator foldDepth={1} />);
    expect(screen.getByText(/1 lines visible/i)).toBeInTheDocument();
    rerender(<FoldIndicator foldDepth={5} />);
    expect(screen.getByText(/5 lines visible/i)).toBeInTheDocument();
  });
});
