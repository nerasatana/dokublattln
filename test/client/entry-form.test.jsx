// Entry form: unsaved changes are protected – leaving asks first.
// The form runs inside a small in-memory router with a second page to leave to.

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import EntryForm from '../../client/src/components/EntryForm.jsx';

// The required fields filled – so "Speichern" reaches onSave
const VALID = { title: 'Kühlschrank', category: 'Sonstiges', tags: 'Küche', description: 'Temperatur prüfen' };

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
