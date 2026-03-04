'use client';
import Link from 'next/link';
import { Shield, Zap, Eye, Globe, Lock, ChevronRight, Check, Star, Wifi } from 'lucide-react';
import { motion } from 'framer-motion';

const PLANS = [
  {
    id: 'MONTHLY',
    name: 'Месячный',
    price: '299',
    period: 'мес',
    features: ['Безлимитный трафик', 'Все серверы', 'Без логов', 'Поддержка 24/7'],
    popular: false,
  },
  {
    id: 'QUARTERLY',
    name: 'Квартальный',
    price: '749',
    period: '3 мес',
    badge: 'Популярный',
    features: ['Безлимитный трафик', 'Все серверы', 'Без логов', 'Поддержка 24/7', 'Скидка 17%'],
    popular: true,
  },
  {
    id: 'ANNUAL',
    name: 'Годовой',
    price: '2490',
    period: 'год',
    features: ['Безлимитный трафик', 'Все серверы', 'Без логов', 'Поддержка 24/7', 'Скидка 31%', 'Приоритетная поддержка'],
    popular: false,
  },
];

const FEATURES = [
  { icon: Zap, title: 'Молниеносная скорость', desc: 'До 10 Гбит/с на каждом сервере. Никаких задержек — только чистый интернет.' },
  { icon: Eye, title: 'Строго без логов', desc: 'Мы никогда не храним данные о вашей активности. Ваша конфиденциальность — наш приоритет.' },
  { icon: Shield, title: 'Военное шифрование', desc: 'VLESS + XTLS-Reality — самый современный протокол, неотличимый от HTTPS.' },
  { icon: Globe, title: 'Серверы по всему миру', desc: 'ЕС, США, Азия. Подключайтесь откуда угодно с минимальным пингом.' },
  { icon: Lock, title: 'Kill Switch', desc: 'При разрыве VPN весь трафик мгновенно блокируется. Утечек не будет.' },
  { icon: Wifi, title: 'Все устройства', desc: 'Windows, macOS, iOS, Android. Один аккаунт — все платформы.' },
];

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden">
      {/* ── Navbar ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-[rgba(99,120,255,0.1)]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <span className="font-syne font-bold text-lg tracking-tight">NexaVPN</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-text-muted">
            <a href="#features" className="hover:text-white transition-colors">Возможности</a>
            <a href="#pricing" className="hover:text-white transition-colors">Тарифы</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/auth/login" className="text-sm text-text-muted hover:text-white transition-colors px-4 py-2">
              Войти
            </Link>
            <Link href="/auth/register"
              className="btn-glow text-sm font-medium px-4 py-2 rounded-lg bg-accent text-white">
              Начать
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative pt-32 pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-[rgba(91,110,245,0.3)] text-sm text-text-muted mb-8">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span>Серверы онлайн · 99.9% uptime</span>
            </div>

            <h1 className="font-syne font-extrabold text-5xl md:text-7xl leading-tight mb-6">
              Интернет без<br />
              <span className="gradient-text">границ и слежки</span>
            </h1>

            <p className="text-text-muted text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
              Современный VPN на протоколе VLESS+Reality. Обходит любые блокировки,
              не хранит логов и работает быстрее, чем обычный интернет.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/register"
                className="btn-glow group flex items-center gap-2 px-8 py-4 rounded-xl bg-accent text-white font-medium text-lg w-full sm:w-auto justify-center">
                Подключиться сейчас
                <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <a href="#pricing"
                className="px-8 py-4 rounded-xl glass border border-[rgba(99,120,255,0.2)] text-text-muted hover:text-white hover:border-[rgba(99,120,255,0.4)] transition-all w-full sm:w-auto text-center font-medium">
                Посмотреть тарифы
              </a>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            className="grid grid-cols-3 gap-6 mt-16 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
          >
            {[
              { value: '10 Гбит/с', label: 'Скорость' },
              { value: '0 логов', label: 'Хранится' },
              { value: '3+ стран', label: 'Серверов' },
            ].map((s) => (
              <div key={s.label} className="glass rounded-2xl p-4 text-center">
                <div className="font-syne font-bold text-2xl gradient-text">{s.value}</div>
                <div className="text-text-muted text-sm mt-1">{s.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-syne font-bold text-4xl md:text-5xl mb-4">
              Почему выбирают <span className="gradient-text">NexaVPN</span>
            </h2>
            <p className="text-text-muted text-lg max-w-2xl mx-auto">
              Технологии, которые реально защищают. Не маркетинг — факты.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                className="glass rounded-2xl p-6 hover:border-[rgba(91,110,245,0.3)] transition-all hover:shadow-glow-sm group"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                  <f.icon size={22} className="text-accent" />
                </div>
                <h3 className="font-syne font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-text-muted text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-syne font-bold text-4xl md:text-5xl mb-4">
              Простые <span className="gradient-text">тарифы</span>
            </h2>
            <p className="text-text-muted text-lg">Без скрытых платежей. Отмена в любой момент.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((plan, i) => (
              <motion.div
                key={plan.id}
                className={`relative glass rounded-2xl p-8 flex flex-col transition-all
                  ${plan.popular
                    ? 'border-accent/50 shadow-glow scale-105'
                    : 'hover:border-[rgba(99,120,255,0.3)]'
                  }`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="px-4 py-1 rounded-full bg-accent text-white text-xs font-semibold flex items-center gap-1">
                      <Star size={10} fill="white" />
                      {plan.badge}
                    </span>
                  </div>
                )}

                <div className="mb-6">
                  <h3 className="font-syne font-bold text-xl mb-1">{plan.name}</h3>
                  <div className="flex items-end gap-1">
                    <span className="font-syne font-extrabold text-4xl gradient-text">{plan.price}₽</span>
                    <span className="text-text-muted mb-1">/ {plan.period}</span>
                  </div>
                </div>

                <ul className="space-y-3 flex-1 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-3 text-sm">
                      <div className="w-5 h-5 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center flex-shrink-0">
                        <Check size={10} className="text-green-400" />
                      </div>
                      <span className="text-text-muted">{f}</span>
                    </li>
                  ))}
                </ul>

                <Link href={`/auth/register?plan=${plan.id}`}
                  className={`btn-glow w-full py-3 rounded-xl text-center font-medium text-sm transition-all
                    ${plan.popular
                      ? 'bg-accent text-white'
                      : 'glass border border-[rgba(99,120,255,0.2)] text-text-muted hover:text-white'
                    }`}>
                  Выбрать тариф
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[rgba(99,120,255,0.08)] py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <Shield size={14} className="text-white" />
            </div>
            <span className="font-syne font-bold">NexaVPN</span>
          </div>
          <p className="text-text-muted text-sm">
            © {new Date().getFullYear()} NexaVPN. Все права защищены.
          </p>
          <div className="flex gap-6 text-sm text-text-muted">
            <a href="#" className="hover:text-white transition-colors">Политика конфиденциальности</a>
            <a href="#" className="hover:text-white transition-colors">Условия использования</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
