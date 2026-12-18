import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { AppStateProvider } from '../state';

// jsdom has no Web Worker or WebAssembly model: the embedding call fails and the UI must fall back gracefully.
vi.mock('../ml/client', () => ({
  embeddings: {
    status: { state: 'idle' },
    subscribe: () => () => {},
    load: () => {},
    embed: () => Promise.reject(new Error('no model in tests')),
  },
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppStateProvider>
        <App />
      </AppStateProvider>
    </MemoryRouter>,
  );
}

describe('pages', () => {
  it('analyzes the sample resume against the sample job without the model', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const analyze = screen.getByRole('button', { name: 'Analyze match' });
    expect(analyze).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Use sample resume' }));
    await user.click(screen.getByRole('button', { name: 'Use sample job' }));
    await user.click(analyze);
    expect(Number(screen.getByTestId('overall-score').textContent)).toBeGreaterThan(40);
    const skills = screen.getByRole('heading', { name: 'Skills' }).closest('section')!;
    expect(within(skills).getByText('GraphQL')).toBeInTheDocument();
    expect(await screen.findByText(/Semantic score unavailable/)).toBeInTheDocument();
  });

  it('asks for a resume on Roles and Bullets, then offers the sample', async () => {
    const user = userEvent.setup();
    renderAt('/roles');
    await user.click(screen.getByRole('button', { name: 'Try the sample resume' }));
    expect(screen.getByTestId('top-role')).toHaveTextContent('Full-Stack Developer');
  });

  it('reviews a single bullet on the Bullets page', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"enabled":false}', { headers: { 'content-type': 'application/json' } })));
    renderAt('/bullets');
    await user.type(screen.getByLabelText('Bullet text'), 'Responsible for testing');
    expect(screen.getByText(/Starts with a weak phrase/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rewrite with AI' })).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('shows the AI button only when the server enables it', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"enabled":true}', { headers: { 'content-type': 'application/json' } })));
    renderAt('/bullets');
    await user.type(screen.getByLabelText('Bullet text'), 'Worked on the API');
    expect(await screen.findByRole('button', { name: 'Rewrite with AI' })).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('renders the About page', () => {
    renderAt('/about');
    expect(screen.getByRole('heading', { level: 1, name: 'How CareerPath AI works' })).toBeInTheDocument();
  });

  it('renders the not-found page', () => {
    renderAt('/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
