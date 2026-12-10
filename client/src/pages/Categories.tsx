import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { createCategory, deleteCategory, updateCategory } from '../api.ts';
import { categoryStyle, reloadCategories, setCategories, useCategories } from '../categoryStyle.tsx';
import { errorMessage, usePageTitle } from '../helpers.ts';
import type { Category, CategoryWithCount } from '#shared/types.ts';
import CategoryDialog from '../components/CategoryDialog.tsx';
import ConfirmDialog from '../components/ConfirmDialog.tsx';
import IconAction from '../components/IconAction.tsx';
import Loading from '../components/Loading.tsx';
import Message from '../components/Message.tsx';
import ViewToggle from '../components/ViewToggle.tsx';
import { useViewPreference } from '../viewPreference.ts';
import StyledBackLink from '../components/shared/StyledBackLink.tsx';
import {
  StyledItemCount,
  StyledItemCountLink,
  StyledItemName,
  StyledItemText,
} from '../components/shared/StyledItemText.tsx';
import { StyledPageActions, StyledPageHead, StyledPageTitleBlock } from '../components/shared/StyledPageHead.tsx';
import StyledToneIcon from '../components/shared/StyledToneIcon.tsx';
import { StyledCategoryActions, StyledCategoryItem, StyledCategoryList } from './StyledCategories.tsx';

const Categories = () => {
  const { t } = useTranslation();
  usePageTitle(t('nav.categories'));
  const view = useViewPreference('category');
  const categories = useCategories();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  // { category: null | category, key } while the add/edit dialog is open
  // key: a new one for every opening, so the dialog starts fresh
  const [editing, setEditing] = useState<{ category: CategoryWithCount | null; key: number } | null>(null);
  const [removing, setRemoving] = useState<CategoryWithCount | null>(null);
  const [moveTo, setMoveTo] = useState('');
  const [busy, setBusy] = useState(false);

  // Fresh counts every time the page opens
  useEffect(() => {
    reloadCategories()
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoaded(true));
  }, []);

  const save = async (values: Category) => {
    const before = editing?.category;
    try {
      setCategories(before ? await updateCategory(before.name, values) : await createCategory(values));
    } catch (err) {
      return errorMessage(err);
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
  };

  const askRemove = (category: CategoryWithCount) => {
    setRemoving(category);
    setMoveTo(categories.find((c) => c.isDefault)?.name ?? '');
  };

  const remove = async () => {
    if (!removing) return;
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
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      setRemoving(null);
    }
  };

  return (
    <section>
      <StyledBackLink to='/'>
        <ArrowLeft aria-hidden='true' size={18} />
        {t('notFound.home')}
      </StyledBackLink>

      <StyledPageHead>
        <StyledPageTitleBlock>
          <Typography variant='h1'>{t('nav.categories')}</Typography>
          <Typography variant='body2' color='text.secondary'>
            {t('categories.intro')}
          </Typography>
        </StyledPageTitleBlock>
        <StyledPageActions>
          <ViewToggle page='category' />
          <Button
            variant='contained'
            startIcon={<Plus aria-hidden='true' size={16} />}
            onClick={() => setEditing({ category: null, key: Date.now() })}
          >
            {t('categories.new')}
          </Button>
        </StyledPageActions>
      </StyledPageHead>

      <Message kind='success'>{success}</Message>
      <Message>{error}</Message>

      {!loaded && categories.length === 0 && <Loading>{t('categories.loading')}</Loading>}

      <StyledCategoryList view={view}>
        {categories.map((c) => {
          const { Icon, tone } = categoryStyle(c.name, categories);
          return (
            <StyledCategoryItem key={c.name} view={view}>
              <StyledToneIcon className={tone} size={view === 'list' ? 2.25 : 3} aria-hidden='true'>
                <Icon size={24} />
              </StyledToneIcon>
              <StyledItemText>
                <StyledItemName>
                  {c.name}
                  {c.isDefault && <Chip size='small' label={t('categories.default')} />}
                </StyledItemName>
                {c.count > 0 ? (
                  <StyledItemCountLink to={`/?category=${encodeURIComponent(c.name)}`}>
                    {t('tags.entryCount', { count: c.count })}
                  </StyledItemCountLink>
                ) : (
                  <StyledItemCount>{t('categories.noEntries')}</StyledItemCount>
                )}
              </StyledItemText>
              <StyledCategoryActions>
                <IconAction
                  label={t('common.editNamed', { name: c.name })}
                  title={t('common.edit')}
                  onClick={() => setEditing({ category: c, key: Date.now() })}
                >
                  <Pencil aria-hidden='true' size={18} />
                </IconAction>
                {!c.isDefault && (
                  <IconAction
                    tone='danger'
                    label={t('common.deleteNamed', { name: c.name })}
                    title={t('common.delete')}
                    onClick={() => askRemove(c)}
                  >
                    <Trash2 aria-hidden='true' size={18} />
                  </IconAction>
                )}
              </StyledCategoryActions>
            </StyledCategoryItem>
          );
        })}
      </StyledCategoryList>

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
        confirmText={removing && removing.count > 0 ? t('categories.moveAndDelete') : t('categories.delete')}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      >
        {removing && removing.count > 0 ? (
          <>
            <Typography>{t('categories.moveQuestion', { count: removing.count })}</Typography>
            <TextField
              select
              label={t('categories.moveTo')}
              value={moveTo}
              onChange={(e) => setMoveTo(e.target.value)}
              fullWidth
              margin='normal'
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
};

export default Categories;
