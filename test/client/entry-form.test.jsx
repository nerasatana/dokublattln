// Entry form: unsaved changes are protected – leaving asks first, the text is kept as a draft in the
// browser and offered again. The form runs inside a small in-memory router with a second page to leave to.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import EntryForm from '../../client/src/components/EntryForm.jsx';
import { loadDraft, saveDraft } from '../../client/src/drafts.js';

// The required fields filled – so "Speichern" reaches onSave
const VALID = { title: 'Kühlschrank', category: 'Sonstiges', tags: 'Küche', description: 'Temperatur prüfen' };
const DRAFT_KEY = 'edit:test';

/** The form on /form with a link to /other; formProps go to EntryForm. Returns the router. */
function renderForm(formProps = {}) {
  const router = createMemoryRouter(
    [
      {
        path: '/form',
        element: (
          <>
            <Link to="/other">Woandershin</Link>
            <EntryForm initialValues={VALID} onSave={async () => true} {...formProps} />
          </>
        ),
      },
      { path: '/other', element: <p>Andere Seite</p> },
    ],
    { initialEntries: ['/form'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

const titleField = () => document.getElementById('title');
const type = (field, value) => fireEvent.change(field, { target: { value } });
const leave = () => fireEvent.click(screen.getByText('Woandershin'));
const dialog = () => screen.queryByRole('dialog');

beforeEach(() => {
  localStorage.clear();
});

describe('leaving the form', () => {
  it('goes straight on without changes', async () => {
    renderForm();
    leave();
    expect(await screen.findByText('Andere Seite')).toBeTruthy();
  });

  it('asks after a change – "Weiter bearbeiten" stays, "Verwerfen" leaves', async () => {
    renderForm();
    type(titleField(), 'Kühlschrank neu');

    leave();
    expect(await screen.findByRole('dialog', { name: 'Änderungen verwerfen?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Weiter bearbeiten' }));
    await waitFor(() => expect(dialog()).toBeNull());
    expect(titleField().value).toBe('Kühlschrank neu');

    leave();
    fireEvent.click(await screen.findByRole('button', { name: 'Verwerfen' }));
    expect(await screen.findByText('Andere Seite')).toBeTruthy();
  });

  it('does not ask when the change is undone again', async () => {
    renderForm();
    type(titleField(), 'Anders');
    type(titleField(), VALID.title);
    leave();
    expect(await screen.findByText('Andere Seite')).toBeTruthy();
  });

  it('asks for changes next to the form too (e.g. photos)', async () => {
    renderForm({ changedOutside: true });
    leave();
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('does not ask when saving leads to the next page', async () => {
    const router = renderForm({
      onSave: async () => {
        await router.navigate('/other');
        return true;
      },
    });
    type(titleField(), 'Kühlschrank neu');
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(await screen.findByText('Andere Seite')).toBeTruthy();
    expect(dialog()).toBeNull();
  });

  it('protects again after a failed save', async () => {
    const onSave = vi.fn(async () => undefined); // the page shows the error and stays
    renderForm({ onSave });
    type(titleField(), 'Kühlschrank neu');
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());

    leave();
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('lets the browser ask before reloading or closing the tab', () => {
    renderForm();
    const reload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(reload()).toBe(false);
    type(titleField(), 'Kühlschrank neu');
    expect(reload()).toBe(true);
  });
});

describe('drafts', () => {
  it('keeps the text shortly after typing and drops it when back to the start', async () => {
    renderForm({ draftKey: DRAFT_KEY });
    type(titleField(), 'Kühlschrank neu');
    await waitFor(() => expect(loadDraft(DRAFT_KEY)?.values.title).toBe('Kühlschrank neu'));

    type(titleField(), VALID.title);
    await waitFor(() => expect(loadDraft(DRAFT_KEY)).toBeNull());
  });

  it('offers a draft again and restores it', async () => {
    saveDraft(DRAFT_KEY, { ...VALID, description: 'Aus dem Entwurf', ocrText: '', links: [] });
    renderForm({ draftKey: DRAFT_KEY });

    expect(screen.getByText(/Ungespeicherter Entwurf vom/)).toBeTruthy();
    expect(document.getElementById('description').value).toBe(VALID.description);
    fireEvent.click(screen.getByRole('button', { name: 'Entwurf wiederherstellen' }));

    expect(document.getElementById('description').value).toBe('Aus dem Entwurf');
    expect(screen.queryByText(/Ungespeicherter Entwurf/)).toBeNull();
  });

  it('discards a draft on request', () => {
    saveDraft(DRAFT_KEY, { ...VALID, description: 'Alt', ocrText: '', links: [] });
    renderForm({ draftKey: DRAFT_KEY });
    fireEvent.click(screen.getByRole('button', { name: 'Verwerfen' }));

    expect(loadDraft(DRAFT_KEY)).toBeNull();
    expect(document.getElementById('description').value).toBe(VALID.description);
  });

  it('does not offer a draft that equals the form', () => {
    saveDraft(DRAFT_KEY, { ...VALID, ocrText: '', links: [] });
    renderForm({ draftKey: DRAFT_KEY });
    expect(screen.queryByText(/Ungespeicherter Entwurf/)).toBeNull();
  });

  it('warns when the entry was saved after the draft was made', () => {
    saveDraft(DRAFT_KEY, { ...VALID, description: 'Alt', ocrText: '', links: [] }, '2026-11-01T10:00:00.000Z');
    renderForm({ draftKey: DRAFT_KEY, draftBase: '2026-11-20T10:00:00.000Z' });
    expect(screen.getByText(/Der Eintrag wurde seitdem gespeichert/)).toBeTruthy();
  });

  it('is removed after saving and when leaving with "Verwerfen"', async () => {
    const router = renderForm({
      draftKey: DRAFT_KEY,
      onSave: async () => {
        await router.navigate('/other');
        return true;
      },
    });
    type(titleField(), 'Kühlschrank neu');
    await waitFor(() => expect(loadDraft(DRAFT_KEY)).not.toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    await screen.findByText('Andere Seite');
    expect(loadDraft(DRAFT_KEY)).toBeNull();

    await act(() => router.navigate('/form'));
    type(titleField(), 'Noch einmal neu');
    await waitFor(() => expect(loadDraft(DRAFT_KEY)).not.toBeNull());
    leave();
    fireEvent.click(await screen.findByRole('button', { name: 'Verwerfen' }));
    await screen.findByText('Andere Seite');
    expect(loadDraft(DRAFT_KEY)).toBeNull();
  });

  it('removes drafts older than 30 days', () => {
    localStorage.setItem(
      'doku-draft:edit:old',
      JSON.stringify({ values: {}, saved: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString() }),
    );
    saveDraft(DRAFT_KEY, { title: 'Neu' });
    loadDraft(DRAFT_KEY);
    expect(localStorage.getItem('doku-draft:edit:old')).toBeNull();
    expect(loadDraft(DRAFT_KEY)).not.toBeNull();
  });
});
