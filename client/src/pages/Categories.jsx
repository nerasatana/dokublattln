import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { createCategory, deleteCategory, updateCategory } from '../api.js';
import { categoryStyle, reloadCategories, setCategories, useCategories } from '../categoryStyle.jsx';
import { usePageTitle } from '../helpers.js';
import CategoryDialog from '../components/CategoryDialog.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import IconAction from '../components/IconAction.jsx';
import Loading from '../components/Loading.jsx';
import Message from '../components/Message.jsx';
import ViewToggle from '../components/ViewToggle.jsx';
import { useViewPreference } from '../viewPreference.js';

export default function Categories() {
  const { t } = useTranslation();
  usePageTitle(t('nav.categories'));
  const view = useViewPreference('category');
  const categories = useCategories();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  // { category: null | category, key } while the add/edit dialog is open
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [moveTo, setMoveTo] = useState('');
  const [busy, setBusy] = useState(false);

  // Fresh counts every time the page opens
  useEffect(() => {
    reloadCategories()
      .catch((err) => setError(err.message))
      .finally(() => setLoaded(true));
  }, []);

  async function save(values) {
    const before = editing.category;
    try {
      setCategories(before ? await updateCategory(before.name, values) : await createCategory(values));
    } catch (err) {
      return err.message;
    }
    setEditing(null);
    setError('');
    setSuccess(
      !before
        ? t('categories.created', { name: values.name })
        : before.name !== values.name
          ? t('categories.renamed', { from: before.name, to: values.name })
          : t('categories.saved', { name: values.name }),
    );
    return '';
  }

  function askRemove(category) {
    setRemoving(category);
    setMoveTo(categories.find((c) => c.isDefault)?.name ?? '');
  }

  async function remove() {
    const { name, count } = removing;
    setBusy(true);
    try {
      setCategories(await deleteCategory(name, count > 0 ? moveTo : undefined));
      setError('');
      setSuccess(
        count > 0 ? t('categories.deletedMoved', { name, count, target: moveTo }) : t('categories.deleted', { name }),
      );
    } catch (err) {
      setSuccess('');
      setError(err.message);
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  }

  return (
    <section>
      <Link to="/" className="back">
        <ArrowLeft aria-hidden="true" size={18} />
        {t('notFound.home')}
      </Link>

      <header className="detail-head">
        <Box className="detail-title-block">
          <Typography variant="h1">{t('nav.categories')}</Typography>
          <Typography className="detail-date">{t('categories.intro')}</Typography>
        </Box>
        <Stack direction="row" className="page-head-actions">
          <ViewToggle page="category" />
          <Button
            variant="contained"
            startIcon={<Plus aria-hidden="true" size={16} />}
            onClick={() => setEditing({ category: null, key: Date.now() })}
          >
            {t('categories.new')}
          </Button>
        </Stack>
      </header>

      <Message kind="success">{success}</Message>
      <Message>{error}</Message>

      {!loaded && categories.length === 0 && <Loading>{t('categories.loading')}</Loading>}

      <List className={view === 'list' ? 'category-list list-view' : 'category-list'}>
        {categories.map((c) => {
          const { Icon, tone } = categoryStyle(c.name, categories);
          return (
            <ListItem key={c.name} className="category-item">
              <Box component="span" className={`category-item-icon ${tone}`} aria-hidden="true">
                <Icon size={24} />
              </Box>
              <Box className="category-item-text">
                <Box component="span" className="category-item-name">
                  {c.name}
                  {c.isDefault && (
                    <Box component="span" className="category-default">
                      {t('categories.default')}
                    </Box>
                  )}
                </Box>
                {c.count > 0 ? (
                  <Link to={`/?category=${encodeURIComponent(c.name)}`} className="category-item-count">
                    {t('tags.entryCount', { count: c.count })}
                  </Link>
                ) : (
                  <Box component="span" className="category-item-count">
                    {t('categories.noEntries')}
                  </Box>
                )}
              </Box>
              <Box component="span" className="category-item-actions">
                <IconAction
                  label={t('common.editNamed', { name: c.name })}
                  title={t('common.edit')}
                  onClick={() => setEditing({ category: c, key: Date.now() })}
                >
                  <Pencil aria-hidden="true" size={18} />
                </IconAction>
                {!c.isDefault && (
                  <IconAction
                    tone="danger"
                    label={t('common.deleteNamed', { name: c.name })}
                    title={t('common.delete')}
                    onClick={() => askRemove(c)}
                  >
                    <Trash2 aria-hidden="true" size={18} />
                  </IconAction>
                )}
              </Box>
            </ListItem>
          );
        })}
      </List>

      {editing && (
        <CategoryDialog
          key={editing.key}
          open
          category={editing.category}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(removing)}
        title={t('categories.deleteTitle', { name: removing?.name ?? '' })}
        Icon={Trash2}
        confirmText={removing?.count > 0 ? t('categories.moveAndDelete') : t('categories.delete')}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      >
        {removing?.count > 0 ? (
          <>
            <Typography>{t('categories.moveQuestion', { count: removing.count })}</Typography>
            <TextField
              select
              label={t('categories.moveTo')}
              value={moveTo}
              onChange={(e) => setMoveTo(e.target.value)}
              fullWidth
              sx={{ mt: '1rem' }}
            >
              {categories
                .filter((c) => c.name !== removing.name)
                .map((c) => (
                  <MenuItem key={c.name} value={c.name}>
                    {c.name}
                  </MenuItem>
                ))}
            </TextField>
          </>
        ) : (
          <Typography>{t('categories.unused')}</Typography>
        )}
      </ConfirmDialog>
    </section>
  );
}
