'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  Users, CreditCard, TrendingUp, Shield, Search,
  Loader2, Plus, X, Trash2, LogOut
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuthStore } from '../../lib/store';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface Stats {
  totalUsers: number;
  activeSubscriptions: number;
  totalRevenue: number;
  recentPayments: any[];
}

interface User {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  subscription?: { status: string; plan: string; expiresAt: string };
  _count: { payments: number };
}

export default function AdminPage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'stats' | 'users' | 'promo'>('stats');
  const [promos, setPromos] = useState<any[]>([]);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [promoForm, setPromoForm] = useState({ code: '', discount: '', maxUses: '', expiresAt: '' });

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) { router.push('/auth/login'); return; }
    fetchStats();
    fetchUsers();
  }, []);

  useEffect(() => {
    if (tab === 'promo') fetchPromos();
  }, [tab]);

  const fetchStats = async () => {
    try {
      const { data } = await api.get('/admin/stats');
      setStats(data);
    } catch {
      toast.error('Нет доступа. Нужна роль Admin.');
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async (q?: string) => {
    const { data } = await api.get('/admin/users', { params: { search: q } });
    setUsers(data.users);
  };

  const fetchPromos = async () => {
    const { data } = await api.get('/admin/promo');
    setPromos(data.promos);
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/promo', promoForm);
      toast.success('Промокод создан');
      setShowPromoModal(false);
      fetchPromos();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Ошибка');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Удалить пользователя?')) return;
    await api.delete(`/admin/users/${id}`);
    setUsers(users.filter(u => u.id !== id));
    toast.success('Пользователь удалён');
  };

  const handleDeletePromo = async (id: string) => {
    await api.delete(`/admin/promo/${id}`);
    setPromos(promos.map(p => p.id === id ? { ...p, isActive: false } : p));
    toast.success('Промокод деактивирован');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="glass border-b border-[rgba(99,120,255,0.1)] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Shield size={15} className="text-white" />
            </div>
            <span className="font-syne font-bold">NexaVPN</span>
            <span className="px-2 py-0.5 rounded bg-accent/20 text-accent text-xs font-semibold">ADMIN</span>
          </div>
          <div className="flex items-center gap-2">
            {(['stats', 'users', 'promo'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-1.5 rounded-lg text-sm transition-all capitalize
                  ${tab === t ? 'bg-accent text-white' : 'text-text-muted hover:text-white'}`}>
                {t === 'stats' ? 'Статистика' : t === 'users' ? 'Пользователи' : 'Промокоды'}
              </button>
            ))}
            <button onClick={() => { logout(); router.push('/'); }}
              className="ml-4 text-text-muted hover:text-red-400 transition-colors p-2">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* STATS */}
        {tab === 'stats' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Всего пользователей', value: stats.totalUsers, icon: Users, color: 'text-accent' },
                { label: 'Активных подписок', value: stats.activeSubscriptions, icon: Shield, color: 'text-green-400' },
                { label: 'Доход (руб)', value: `${Number(stats.totalRevenue).toLocaleString()}₽`, icon: TrendingUp, color: 'text-cyan' },
                { label: 'Последних платежей', value: stats.recentPayments.length, icon: CreditCard, color: 'text-purple-400' },
              ].map((s) => (
                <div key={s.label} className="glass rounded-2xl p-5">
                  <s.icon size={20} className={`${s.color} mb-3`} />
                  <div className="font-syne font-bold text-2xl">{s.value}</div>
                  <div className="text-text-muted text-xs mt-1">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="glass rounded-2xl p-6">
              <h3 className="font-syne font-semibold mb-4">Последние платежи</h3>
              <div className="space-y-2">
                {stats.recentPayments.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between py-2 border-b border-[rgba(99,120,255,0.08)]">
                    <div>
                      <p className="text-sm">{p.user?.email}</p>
                      <p className="text-text-muted text-xs">{format(new Date(p.createdAt), 'd MMM yyyy HH:mm', { locale: ru })}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-400">{Number(p.amount).toLocaleString()}₽</p>
                      <p className="text-text-muted text-xs">{p.plan}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="space-y-4">
            <div className="relative">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Поиск по email..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); fetchUsers(e.target.value); }}
                className="input-field w-full pl-11 pr-4 py-3 rounded-xl text-sm"
              />
            </div>

            <div className="glass rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[rgba(99,120,255,0.1)]">
                    <th className="text-left p-4 text-text-muted font-medium">Email</th>
                    <th className="text-left p-4 text-text-muted font-medium hidden md:table-cell">Подписка</th>
                    <th className="text-left p-4 text-text-muted font-medium hidden lg:table-cell">Платежи</th>
                    <th className="text-left p-4 text-text-muted font-medium hidden lg:table-cell">Дата</th>
                    <th className="p-4" />
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-[rgba(99,120,255,0.05)] hover:bg-[rgba(91,110,245,0.04)]">
                      <td className="p-4">
                        <div>
                          <p className="font-medium">{u.email}</p>
                          {u.role === 'ADMIN' && (
                            <span className="text-xs text-accent">admin</span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 hidden md:table-cell">
                        {u.subscription ? (
                          <span className={`px-2 py-0.5 rounded-full text-xs ${u.subscription.status === 'ACTIVE' ? 'badge-active' : 'badge-inactive'}`}>
                            {u.subscription.status === 'ACTIVE' ? 'Активна' : 'Неактивна'}
                          </span>
                        ) : <span className="text-text-muted text-xs">—</span>}
                      </td>
                      <td className="p-4 hidden lg:table-cell text-text-muted">{u._count.payments}</td>
                      <td className="p-4 hidden lg:table-cell text-text-muted text-xs">
                        {format(new Date(u.createdAt), 'd MMM yyyy', { locale: ru })}
                      </td>
                      <td className="p-4">
                        <button onClick={() => handleDeleteUser(u.id)}
                          className="text-text-muted hover:text-red-400 transition-colors p-1">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PROMO */}
        {tab === 'promo' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button onClick={() => setShowPromoModal(true)}
                className="btn-glow flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white text-sm font-medium">
                <Plus size={16} /> Создать промокод
              </button>
            </div>

            <div className="glass rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[rgba(99,120,255,0.1)]">
                    <th className="text-left p-4 text-text-muted font-medium">Код</th>
                    <th className="text-left p-4 text-text-muted font-medium">Скидка</th>
                    <th className="text-left p-4 text-text-muted font-medium">Использований</th>
                    <th className="text-left p-4 text-text-muted font-medium">Статус</th>
                    <th className="p-4" />
                  </tr>
                </thead>
                <tbody>
                  {promos.map((p) => (
                    <tr key={p.id} className="border-b border-[rgba(99,120,255,0.05)]">
                      <td className="p-4 font-mono font-bold">{p.code}</td>
                      <td className="p-4 text-green-400">{p.discount}%</td>
                      <td className="p-4 text-text-muted">
                        {p.usedCount}{p.maxUses ? `/${p.maxUses}` : ''}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${p.isActive ? 'badge-active' : 'badge-inactive'}`}>
                          {p.isActive ? 'Активен' : 'Отключён'}
                        </span>
                      </td>
                      <td className="p-4">
                        {p.isActive && (
                          <button onClick={() => handleDeletePromo(p.id)}
                            className="text-text-muted hover:text-red-400 transition-colors p-1">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Promo Modal */}
      {showPromoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/70 backdrop-blur-sm">
          <div className="glass rounded-2xl p-6 w-full max-w-sm border border-[rgba(99,120,255,0.2)]">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-syne font-bold text-lg">Новый промокод</h3>
              <button onClick={() => setShowPromoModal(false)} className="text-text-muted hover:text-white">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreatePromo} className="space-y-4">
              <div>
                <label className="text-xs text-text-muted block mb-1">Код</label>
                <input value={promoForm.code} onChange={e => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
                  placeholder="NEXAVPN20" required
                  className="input-field w-full px-3 py-2.5 rounded-xl text-sm font-mono" />
              </div>
              <div>
                <label className="text-xs text-text-muted block mb-1">Скидка (%)</label>
                <input type="number" min="1" max="100" value={promoForm.discount}
                  onChange={e => setPromoForm({ ...promoForm, discount: e.target.value })}
                  placeholder="20" required
                  className="input-field w-full px-3 py-2.5 rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs text-text-muted block mb-1">Лимит использований</label>
                <input type="number" value={promoForm.maxUses}
                  onChange={e => setPromoForm({ ...promoForm, maxUses: e.target.value })}
                  placeholder="Без ограничений"
                  className="input-field w-full px-3 py-2.5 rounded-xl text-sm" />
              </div>
              <div>
                <label className="text-xs text-text-muted block mb-1">Истекает</label>
                <input type="date" value={promoForm.expiresAt}
                  onChange={e => setPromoForm({ ...promoForm, expiresAt: e.target.value })}
                  className="input-field w-full px-3 py-2.5 rounded-xl text-sm" />
              </div>
              <button type="submit" className="btn-glow w-full py-3 rounded-xl bg-accent text-white font-medium text-sm">
                Создать
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
