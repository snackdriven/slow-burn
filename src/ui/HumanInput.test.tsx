import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HumanInput } from './HumanInput';

describe('HumanInput', () => {
  it('renders visible context and fold depth', () => {
    render(
      <HumanInput
        visibleContext="the last three lines"
        foldDepth={3}
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByText(/the last three lines/)).toBeInTheDocument();
  });

  it('fires onSubmit with text and clears textarea', () => {
    const onSubmit = vi.fn();
    render(
      <HumanInput visibleContext="ctx" foldDepth={3} onSubmit={onSubmit} />,
    );
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'my contribution' } });
    fireEvent.click(screen.getByRole('button', { name: /pass to next contributor/i }));
    expect(onSubmit).toHaveBeenCalledWith('my contribution');
    expect(textarea.value).toBe('');
  });

  it('does not submit empty text', () => {
    const onSubmit = vi.fn();
    render(
      <HumanInput visibleContext="ctx" foldDepth={3} onSubmit={onSubmit} />,
    );
    fireEvent.click(screen.getByRole('button', { name: /pass to next contributor/i }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
