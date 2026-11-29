// Detail page: ← / → change to the neighbouring entry – but not while a dialog is open
// (the photo view uses the arrow keys itself). That bug existed once; this test keeps it away.

import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { usePager } from '../../client/src/components/Pager.jsx';

// A search result list passed along like Home.jsx does – so no server is needed
const pager = { list: ['a', 'b', 'c'].map((id) => ({ id, title: `Eintrag ${id}` })), returnTo: '/?q=x' };

function Probe() {
  const { id } = useParams();
  const info = usePager(id, '');
  return <p data-testid="current">{`${id} (${info?.position} von ${info?.total})`}</p>;
}

function renderAt(id) {
  render(
    <MemoryRouter initialEntries={[{ pathname: `/entry/${id}`, state: { pager } }]}>
      <Routes>
        <Route path="/entry/:id" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  );
}

const current = () => screen.getByTestId('current').textContent;
const press = (key, options) => act(() => fireEvent.keyDown(window, { key, ...options }));

describe('arrow keys on the detail page', () => {
  it('→ and ← change to the next and previous entry', () => {
    renderAt('b');
    expect(current()).toBe('b (2 von 3)');
    press('ArrowRight');
    expect(current()).toBe('c (3 von 3)');
    press('ArrowLeft');
    press('ArrowLeft');
    expect(current()).toBe('a (1 von 3)');
  });

  it('stays at the ends of the list', () => {
    renderAt('a');
    press('ArrowLeft');
    expect(current()).toBe('a (1 von 3)');
  });

  it.each([
    [
      'an MUI dialog is open',
      () => document.body.append(Object.assign(document.createElement('div'), { className: 'MuiDialog-root' })),
    ],
    [
      'a native dialog is open',
      () => document.body.append(Object.assign(document.createElement('dialog'), { open: true })),
    ],
  ])('does nothing while %s', (_, openDialog) => {
    renderAt('b');
    openDialog();
    press('ArrowRight');
    expect(current()).toBe('b (2 von 3)');
  });

  it('does nothing while typing in a field', () => {
    renderAt('b');
    const input = document.body.appendChild(document.createElement('input'));
    act(() => fireEvent.keyDown(input, { key: 'ArrowRight' }));
    expect(current()).toBe('b (2 von 3)');
  });

  it('ignores the arrow keys with modifier keys (e.g. Alt+← = browser back)', () => {
    renderAt('b');
    press('ArrowRight', { altKey: true });
    expect(current()).toBe('b (2 von 3)');
  });
});
