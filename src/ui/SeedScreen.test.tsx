import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SeedScreen } from './SeedScreen';

describe('SeedScreen', () => {
  it('renders primary fields without key inputs on the main form (they live in the drawer)', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    expect(screen.getByLabelText(/seed/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/fold depth/i)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /^alternating$/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/tone/i)).toBeInTheDocument();
    // No key inputs at top level — they live in the drawer.
    expect(screen.queryByLabelText(/anthropic api key/i)).toBeNull();
  });

  it('submit is disabled when seed is empty (local provider needs no keys)', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    const submit = screen.getByRole('button', { name: /begin/i });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/seed/i), {
      target: { value: 'a dream about teeth' },
    });
    // Local provider is the default and needs no keys.
    expect(submit).not.toBeDisabled();
  });

  it('submit calls onStart with local provider by default', () => {
    const onStart = vi.fn();
    render(<SeedScreen onStart={onStart} />);

    fireEvent.change(screen.getByLabelText(/seed/i), {
      target: { value: 'a whisper in the hallway' },
    });
    fireEvent.change(screen.getByLabelText(/fold depth/i), {
      target: { value: '4' },
    });
    fireEvent.click(screen.getByRole('button', { name: /begin/i }));

    expect(onStart).toHaveBeenCalledWith(
      expect.objectContaining({
        seed: 'a whisper in the hallway',
        foldDepth: 4,
        mode: 'alternating',
        toneHint: 'none',
        provider: 'local',
      }),
    );
  });

  it('opens the settings drawer when the settings button is clicked', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /open settings/i }));
    expect(screen.getByRole('dialog', { name: /settings/i })).toBeInTheDocument();
    // Provider toggle lives inside the drawer.
    expect(screen.getAllByRole('radio', { name: /direct/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('radio', { name: /local/i }).length).toBeGreaterThan(0);
  });

  it('switching to direct provider reveals key inputs inside the drawer', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /open settings/i }));
    const directRadios = screen.getAllByRole('radio', { name: /direct/i });
    fireEvent.click(directRadios[0]);
    expect(screen.getByLabelText(/anthropic api key/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/gemini api key/i)).toBeInTheDocument();
  });

  it('direct provider without anthropic key disables Begin', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /open settings/i }));
    const directRadios = screen.getAllByRole('radio', { name: /direct/i });
    fireEvent.click(directRadios[0]);
    fireEvent.change(screen.getByLabelText(/seed/i), {
      target: { value: 'seed' },
    });
    const submit = screen.getByRole('button', { name: /begin/i });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/anthropic api key/i), {
      target: { value: 'sk-ant' },
    });
    expect(submit).not.toBeDisabled();
  });

  it('exposes all tones and modes on the main form', () => {
    render(<SeedScreen onStart={vi.fn()} />);
    const autoRadio = screen.getByRole('radio', { name: /auto/i }) as HTMLInputElement;
    const customRadio = screen.getByRole('radio', { name: /custom/i }) as HTMLInputElement;
    expect(autoRadio).not.toBeDisabled();
    expect(customRadio).not.toBeDisabled();

    const toneSelect = screen.getByLabelText(/tone/i) as HTMLSelectElement;
    const options = Array.from(toneSelect.options);
    const dark = options.find((o) => o.value === 'dark');
    expect(dark?.disabled).toBe(false);
  });
});
