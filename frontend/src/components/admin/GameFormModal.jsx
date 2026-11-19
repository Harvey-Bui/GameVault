// Admin create/edit game form (POST /api/games, PUT /api/games/:id).
import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import Modal from '../Modal';
import GameImage from '../GameImage';
import { LoadingState, Spinner } from '../StatusStates';
import { gamesApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const REQ_FIELDS = ['os', 'processor', 'memory', 'graphics', 'storage'];
const emptyReq = () => Object.fromEntries(REQ_FIELDS.map((k) => [k, '']));
const EMPTY = {
  title: '', description: '', developer_name: '', publisher_name: '', release_date: '',
  price: '', discount_percentage: 0, cover_image: '', banner_image: '', is_featured: false,
  genre_ids: [], screenshots: '', requirements: { minimum: emptyReq(), recommended: emptyReq() },
};

export default function GameFormModal({ open, gameId, genres, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);
  const [lookups, setLookups] = useState({ developers: [], publishers: [] });

  useEffect(() => {
    if (!open) return;
    setErrors([]);
    Promise.all([gamesApi.developers(), gamesApi.publishers()])
      .then(([developers, publishers]) => setLookups({ developers, publishers })).catch(() => {});
    if (!gameId) { setForm(EMPTY); return; }
    setLoading(true);
    gamesApi.get(gameId).then((g) => {
      const reqs = { minimum: emptyReq(), recommended: emptyReq() };
      g.requirements.forEach((r) => { reqs[r.tier] = Object.fromEntries(REQ_FIELDS.map((k) => [k, r[k] || ''])); });
      setForm({
        title: g.title, description: g.description, developer_name: g.developer_name, publisher_name: g.publisher_name,
        release_date: g.release_date, price: g.price, discount_percentage: g.discount_percentage,
        cover_image: g.cover_image, banner_image: g.banner_image, is_featured: g.is_featured,
        genre_ids: g.genre_list.map((x) => x.genre_id), screenshots: g.screenshots.join('\n'), requirements: reqs,
      });
    }).catch((err) => { toast.error(err.message); onClose(); }).finally(() => setLoading(false));
  }, [open, gameId]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const setReq = (tier, k) => (e) => setForm({ ...form, requirements: { ...form.requirements, [tier]: { ...form.requirements[tier], [k]: e.target.value } } });
  const toggleGenre = (id) => setForm({ ...form, genre_ids: form.genre_ids.includes(id) ? form.genre_ids.filter((g) => g !== id) : [...form.genre_ids, id] });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    const body = {
      ...form,
      price: Number(form.price),
      discount_percentage: Number(form.discount_percentage) || 0,
      screenshots: form.screenshots.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    try {
      const { message } = gameId ? await gamesApi.update(gameId, body) : await gamesApi.create(body);
      toast.success(message);
      onSaved();
    } catch (err) {
      setErrors(err.message.split(' · '));
    } finally {
      setSaving(false);
    }
  };

  const finalPrice = Math.round(Number(form.price || 0) * (100 - Number(form.discount_percentage || 0))) / 100;

  return (
    <Modal open={open} onClose={onClose} title={gameId ? 'Edit game' : 'Add a new game'} size="lg">
      {loading ? <LoadingState className="py-16" /> : (
        <form onSubmit={submit} className="space-y-5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="title">Title *</label><input id="title" className="input" value={form.title} onChange={set('title')} required maxLength={150} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="description">Description *</label><textarea id="description" rows={3} className="input" value={form.description} onChange={set('description')} required /></div>
            <div>
              <label className="label" htmlFor="developer">Developer *</label>
              <input id="developer" list="developers" className="input" value={form.developer_name} onChange={set('developer_name')} required placeholder="Pick or type a new one" />
              <datalist id="developers">{lookups.developers.map((d) => <option key={d.developer_id} value={d.developer_name} />)}</datalist>
            </div>
            <div>
              <label className="label" htmlFor="publisher">Publisher *</label>
              <input id="publisher" list="publishers" className="input" value={form.publisher_name} onChange={set('publisher_name')} required placeholder="Pick or type a new one" />
              <datalist id="publishers">{lookups.publishers.map((p) => <option key={p.publisher_id} value={p.publisher_name} />)}</datalist>
            </div>
            <div><label className="label" htmlFor="release_date">Release date *</label><input id="release_date" type="date" className="input" value={form.release_date} onChange={set('release_date')} required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="price">Price ($) *</label><input id="price" type="number" step="0.01" min="0" className="input" value={form.price} onChange={set('price')} required /></div>
              <div><label className="label" htmlFor="discount">Discount %</label><input id="discount" type="number" min="0" max="100" className="input" value={form.discount_percentage} onChange={set('discount_percentage')} /></div>
            </div>
            <p className="text-xs text-slate-500 sm:col-span-2">Customers will pay <span className="font-semibold text-white">${finalPrice.toFixed(2)}</span> (computed, not stored).</p>
          </div>

          <div>
            <p className="label">Genres *</p>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <button type="button" key={g.genre_id} onClick={() => toggleGenre(g.genre_id)}
                        className={`chip cursor-pointer px-3 py-1 ${form.genre_ids.includes(g.genre_id) ? 'border-electric bg-electric/20 text-white' : 'hover:border-electric/50'}`}>
                  {g.genre_name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[['cover_image', 'Cover image URL (portrait) *', 'aspect-[3/4] w-20'], ['banner_image', 'Banner image URL (wide) *', 'aspect-video w-32']].map(([k, label, size]) => (
              <div key={k}>
                <label className="label" htmlFor={k}>{label}</label>
                <input id={k} type="url" className="input" value={form[k]} onChange={set(k)} required placeholder="https://…" />
                {form[k] && <GameImage src={form[k]} alt="preview" className={`mt-2 rounded-lg ${size}`} />}
              </div>
            ))}
          </div>

          <div>
            <label className="label" htmlFor="screenshots">Screenshot URLs (one per line)</label>
            <textarea id="screenshots" rows={3} className="input font-mono text-xs" value={form.screenshots} onChange={set('screenshots')} placeholder="https://…" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {['minimum', 'recommended'].map((tier) => (
              <fieldset key={tier} className="space-y-2 rounded-xl border border-vault-700 p-3">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-electric-light">{tier} requirements</legend>
                {REQ_FIELDS.map((k) => (
                  <input key={k} className="input py-2 text-xs" placeholder={k[0].toUpperCase() + k.slice(1)} aria-label={`${tier} ${k}`}
                         value={form.requirements[tier][k]} onChange={setReq(tier, k)} />
                ))}
              </fieldset>
            ))}
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={form.is_featured} onChange={set('is_featured')} className="h-4 w-4 accent-[#2f7bff]" /> Show in the featured carousel
          </label>

          {errors.length > 0 && (
            <ul className="list-inside list-disc rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300" role="alert">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}

          <div className="flex justify-end gap-2 border-t border-vault-700 pt-4">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} {gameId ? 'Save changes' : 'Create game'}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
