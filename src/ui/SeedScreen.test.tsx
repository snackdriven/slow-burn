import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SeedScreen } from './SeedScreen';

describe('SeedScreen', () => {
  it('renders all fields', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    expect(screen.getByLabelText(/seed/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/fold depth/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/anthropic api key/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/gemini api key/i)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^alternating$/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/tone/i)).toBeInTheDocument();
    expect(
      screen.getByText(/stored only in your browser's localstorage/i),
    ).toBeInTheDocument();
  });

  it('disables submit when seed or anthropic key empty', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    const submit = screen.getByRole('button', { name: /start/i });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/seed/i), {
      target: { value: 'a dream about teeth' },
    });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/anthropic api key/i), {
      target: { value: 'sk-xxx' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('requires gemini key in auto mode', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/seed/i), {
      target: { value: 'seed' },
    });
    fireEvent.change(screen.getByLabelText(/anthropic api key/i), {
      target: { value: 'sk-ant' },
    });
    const submit = screen.getByRole('button', { name: /start/i });
    expect(submit).not.toBeDisabled();

    fireEvent.click(screen.getByRole('radio', { name: /auto/i }));
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/gemini api key/i), {
      target: { value: 'AIza-xxx' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('submit calls onStart with collected values', () => {
    const onStart = vi.fn();
    render(<SeedScreen onStart={onStart} />);

    fireEvent.change(screen.getByLabelText(/seed/i), {
      target: { value: 'a whisper in the hallway' },
    });
    fireEvent.change(screen.getByLabelText(/fold depth/i), {
      target: { value: '4' },
    });
    fireEvent.change(screen.getByLabelText(/anthropic api key/i), {
      target: { value: 'sk-test-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /start/i }));

    expect(onStart).toHaveBeenCalledWith({
      seed: 'a whisper in the hallway',
      foldDepth: 4,
      mode: 'alternating',
      toneHint: 'none',
      apiKey: 'sk-test-123',
      geminiApiKey: '',
    });
  });

  it('enables Phase 2 modes and Phase 4 tones', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    const autoRadio = screen.getByRole('radio', { name: /auto/i }) as HTMLInputElement;
    const customRadio = screen.getByRole('radio', { name: /custom/i }) as HTMLInputElement;
    expect(autoRadio).not.toBeDisabled();
    expect(customRadio).not.toBeDisabled();

    const toneSelect = screen.getByLabelText(/tone/i) as HTMLSelectElement;
    const options = Array.from(toneSelect.options);
    const dark = options.find((o) => o.value === 'dark');
    expect(dark?.disabled).toBe(false);
    const lyrical = options.find((o) => o.value === 'lyrical');
    expect(lyrical?.disabled).toBe(false);
  });
});
