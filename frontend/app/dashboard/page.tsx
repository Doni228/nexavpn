'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Shield, LogOut, Copy, QrCode, RefreshCw, Download,
  Server, Clock, Zap, Gift, CreditCard, X, Loader2, Check, Users
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../../lib/api';
import { useAuthStore } from '../../lib/store';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface DashboardData {
  email: string;
  referralCode: string;
  referralsCount: number;
  subscription: {
    isActive: boolean;
    daysLeft: number;
    plan: string;
    status: string;
    expiresAt: string | null;
  };
  hasVpnConfig: boolean;
}

interface VpnConfig {
  subscribeUrl: string;
  server: string;
}

const PLAN_NAMES: Record<string, string> = {
  MONTHLY: 'Месячный',
  QUARTERLY: 'Квартальный',
  ANNUAL: 'Годовой',
};

export default function DashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, logout, checkAuth, isAuthenticated } = useAuthStore();

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [vpnConfig, setVpnConfig] = useState<VpnConfig | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoLoading, setPromoLoading] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      router.push('/auth/login');
      return;
    }
    fetchData();

    // Автооткрыть checkout если пришли с landing
    const checkout = searchParams.get('checkout');
    if (checkout) {
      setSelectedPlan(checkout);
      setShowPaymentModal(true);
    }

    // Успешная оплата
    if (searchParams.get('payment') === 'success') {
      toast.success('Оплата прошла успешно! VPN активирован.');
      fetchData();
    }
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/user/dashboard');
      setDashboard(data);

      if (data.hasVpnConfig) {
        const { data: cfg } = await api.get('/vpn/config');
        setVpnConfig(cfg);
      }
    } catch (err) {
      toast.error('Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckPromo = async () => {
    if (!promoCode) return;
    setPromoLoading(true);
    try {
      const { data } = await api.post('/promo/validate', { code: promoCode });
      setPromoDiscount(data.discount);
      toast.success(`Промокод применён: скидка ${data.discount}%`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Промокод недействителен');
      setPromoDiscount(0);
    } finally {
      setPromoLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!selectedPlan) return;
    setPaymentLoading(true);
    try {
      const { data } = await api.post('/payments/create', {
        plan: selectedPlan,
        promoCode: promoDiscount > 0 ? promoCode : undefined,
      });
      window.location.href = data.confirmationUrl;
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Ошибка при создании платежа');
    } finally {
      setPaymentLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} скопирован!`);
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-accent" />
      </div>
    );
  }

  const sub = dashboard?.subscription;

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="glass border-b border-[rgba(99,120,255,0.1)] sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Shield size={15} className="text-white" />
            </div>
            <span className="font-syne font-bold">NexaVPN</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-text-muted text-sm hidden sm:block">{dashboard?.email}</span>
            <button onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-text-muted hover:text-red-400 transition-colors px-3 py-2 rounded-lg hover:bg-red-500/10">
              <LogOut size={15} />
              <span className="hidden sm:block">Выйти</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">

        {/* Status card */}
        <div className={`glass rounded-2xl p-6 border ${sub?.isActive ? 'border-green-500/30' : 'border-red-500/20'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${sub?.isActive ? 'badge-active' : 'badge-inactive'}`}>
                  {sub?.isActive ? '● Активна' : '○ Неактивна'}
                </span>
                {sub?.plan && (
                  <span className="px-3 py-1 rounded-full text-xs glass border border-[rgba(99,120,255,0.2)] text-text-muted">
                    {PLAN_NAMES[sub.plan] || sub.plan}
                  </span>
                )}
              </div>
              <h2 className="font-syne font-bold text-2xl">
                {sub?.isActive
                  ? `${sub.daysLeft} ${sub.daysLeft === 1 ? 'день' : sub.daysLeft < 5 ? 'дня' : 'дней'} до окончания`
                  : 'Подписка не активна'
                }
              </h2>
              {sub?.expiresAt && (
                <p className="text-text-muted text-sm mt-1 flex items-center gap-1">
                  <Clock size={13} />
                  Истекает {format(new Date(sub.expiresAt), 'd MMMM yyyy', { locale: ru })}
                </p>
              )}
            </div>
            <button
              onClick={() => { setShowPaymentModal(true); setSelectedPlan('MONTHLY'); }}
              className="btn-glow px-6 py-3 rounded-xl bg-accent text-white font-medium text-sm flex items-center gap-2 whitespace-nowrap"
            >
              <CreditCard size={16} />
              {sub?.isActive ? 'Продлить' : 'Оформить подписку'}
            </button>
          </div>
        </div>

        {/* VPN Config */}
        {vpnConfig && (
          <div className="glass rounded-2xl p-6">
            <h3 className="font-syne font-semibold text-lg mb-4 flex items-center gap-2">
              <Zap size={18} className="text-accent" />
              Подключение
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              {/* Subscribe URL */}
              <div className="bg-[rgba(11,15,26,0.8)] rounded-xl p-4 border border-[rgba(99,120,255,0.1)]">
                <p className="text-text-muted text-xs mb-2 flex items-center gap-1">
                  <Server size={11} /> Ссылка подписки
                </p>
                <p className="text-sm font-mono truncate text-[#a5b4fc] mb-3">
                  {vpnConfig.subscribeUrl}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => copyToClipboard(vpnConfig.subscribeUrl, 'Ссылка')}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg glass border border-[rgba(99,120,255,0.2)] text-text-muted hover:text-white transition-colors"
                  >
                    <Copy size={12} /> Копировать
                  </button>
                  <button
                    onClick={() => setShowQR(!showQR)}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg glass border border-[rgba(99,120,255,0.2)] text-text-muted hover:text-white transition-colors"
                  >
                    <QrCode size={12} /> QR код
                  </button>
                </div>
              </div>

              {/* Server info */}
              <div className="bg-[rgba(11,15,26,0.8)] rounded-xl p-4 border border-[rgba(99,120,255,0.1)]">
                <p className="text-text-muted text-xs mb-2 flex items-center gap-1">
                  <Server size={11} /> Сервер
                </p>
                <p className="font-syne font-semibold">{vpnConfig.server || 'EU-1'}</p>
                <p className="text-text-muted text-xs mt-1">VLESS + XTLS-Reality</p>
                <div className="flex items-center gap-1.5 mt-3">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs text-green-400">Онлайн</span>
                </div>
              </div>
            </div>

            {/* QR Code */}
            {showQR && (
              <div className="mt-4 flex justify-center">
                <div className="p-4 bg-white rounded-2xl inline-block">
                  <QRCodeSVG
                    value={vpnConfig.subscribeUrl}
                    size={200}
                    fgColor="#060810"
                    bgColor="#ffffff"
                    level="M"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Referral */}
        <div className="glass rounded-2xl p-6">
          <h3 className="font-syne font-semibold text-lg mb-4 flex items-center gap-2">
            <Gift size={18} className="text-accent" />
            Реферальная программа
          </h3>
          <p className="text-text-muted text-sm mb-4">
            Приглашайте друзей и получайте бонусные дни подписки за каждого приглашённого.
          </p>
          <div className="flex gap-2">
            <div className="flex-1 bg-[rgba(11,15,26,0.8)] rounded-xl px-4 py-3 border border-[rgba(99,120,255,0.1)] font-mono text-sm text-[#a5b4fc]">
              {dashboard?.referralCode || '—'}
            </div>
            <button
              onClick={() => copyToClipboard(
                `${window.location.origin}/auth/register?ref=${dashboard?.referralCode}`,
                'Реферальная ссылка'
              )}
              className="px-4 py-3 rounded-xl glass border border-[rgba(99,120,255,0.2)] text-text-muted hover:text-white transition-colors"
            >
              <Copy size={15} />
            </button>
          </div>
          <p className="text-text-muted text-xs mt-3 flex items-center gap-1">
            <Users size={12} />
            Приглашено: {dashboard?.referralsCount || 0} пользователей
          </p>
        </div>
      </div>

      {/* ── Payment Modal ── */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/70 backdrop-blur-sm">
          <div className="glass rounded-2xl p-6 w-full max-w-md border border-[rgba(99,120,255,0.2)]">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-syne font-bold text-xl">Оформить подписку</h3>
              <button onClick={() => setShowPaymentModal(false)}
                className="text-text-muted hover:text-white transition-colors p-1">
                <X size={20} />
              </button>
            </div>

            {/* Plan selector */}
            <div className="space-y-3 mb-6">
              {[
                { id: 'MONTHLY', name: 'Месячный', price: '299₽', per: 'мес' },
                { id: 'QUARTERLY', name: 'Квартальный', price: '749₽', per: '3 мес', badge: '-17%' },
                { id: 'ANNUAL', name: 'Годовой', price: '2490₽', per: 'год', badge: '-31%' },
              ].map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all text-left
                    ${selectedPlan === plan.id
                      ? 'border-accent bg-accent/10'
                      : 'border-[rgba(99,120,255,0.15)] hover:border-[rgba(99,120,255,0.3)]'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0
                      ${selectedPlan === plan.id ? 'border-accent bg-accent' : 'border-text-muted'}`}>
                      {selectedPlan === plan.id && <Check size={10} className="text-white" />}
                    </div>
                    <div>
                      <span className="font-medium text-sm">{plan.name}</span>
                      {plan.badge && (
                        <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/30">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="font-syne font-bold">{plan.price}<span className="text-text-muted font-normal text-xs">/{plan.per}</span></span>
                </button>
              ))}
            </div>

            {/* Promo code */}
            <div className="mb-6">
              <label className="block text-sm text-text-muted mb-2">Промокод</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => { setPromoCode(e.target.value.toUpperCase()); setPromoDiscount(0); }}
                  placeholder="NEXAVPN"
                  className="input-field flex-1 px-4 py-2.5 rounded-xl text-sm"
                />
                <button
                  onClick={handleCheckPromo}
                  disabled={!promoCode || promoLoading}
                  className="px-4 py-2.5 rounded-xl glass border border-[rgba(99,120,255,0.2)] text-sm text-text-muted hover:text-white transition-colors disabled:opacity-40"
                >
                  {promoLoading ? <Loader2 size={14} className="animate-spin" /> : 'Применить'}
                </button>
              </div>
              {promoDiscount > 0 && (
                <p className="text-green-400 text-xs mt-2 flex items-center gap-1">
                  <Check size={12} /> Скидка {promoDiscount}% применена
                </p>
              )}
            </div>

            <button
              onClick={handlePayment}
              disabled={!selectedPlan || paymentLoading}
              className="btn-glow w-full py-4 rounded-xl bg-accent text-white font-medium flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {paymentLoading
                ? <><Loader2 size={18} className="animate-spin" /> Переход к оплате...</>
                : <><CreditCard size={18} /> Оплатить через ЮKassa</>
              }
            </button>

            <p className="text-text-muted text-xs text-center mt-3">
              Безопасная оплата · Банковские карты · Visa, Mastercard, МИР
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
