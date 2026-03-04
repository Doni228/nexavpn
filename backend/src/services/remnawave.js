const axios = require('axios');

/**
 * Сервис интеграции с Remnawave
 * Документация: https://remnawave.github.io/docs
 */
class RemnawaveService {
  constructor() {
    this.api = axios.create({
      baseURL: process.env.REMNAWAVE_API_URL,
      headers: {
        'Authorization': `Bearer ${process.env.REMNAWAVE_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });

    // Логируем все запросы в dev режиме
    if (process.env.NODE_ENV !== 'production') {
      this.api.interceptors.request.use(cfg => {
        console.log(`[Remnawave] ${cfg.method?.toUpperCase()} ${cfg.url}`);
        return cfg;
      });
    }
  }

  /**
   * Получить кол-во дней для плана
   */
  getPlanDays(plan) {
    const map = { MONTHLY: 30, QUARTERLY: 90, ANNUAL: 365 };
    return map[plan] || 30;
  }

  /**
   * Создать пользователя в Remnawave
   * @param {Object} params
   * @param {string} params.email
   * @param {string} params.plan - MONTHLY | QUARTERLY | ANNUAL
   * @returns {Object} - данные созданного пользователя
   */
  async createUser({ email, plan }) {
    const expireDate = new Date();
    expireDate.setDate(expireDate.getDate() + this.getPlanDays(plan));

    const payload = {
      username: email.replace('@', '_').replace('.', '_'),
      email,
      expire: Math.floor(expireDate.getTime() / 1000), // Unix timestamp
      data_limit: 0, // 0 = безлимит
      proxies: {
        vless: { flow: 'xtls-rprx-vision' },
      },
      inbounds: {
        vless: ['VLESS TCP REALITY'],
      },
    };

    const response = await this.api.post('/users', payload);
    return response.data;
  }

  /**
   * Продлить подписку пользователя
   * @param {string} username - username в Remnawave
   * @param {string} plan
   */
  async extendUser(username, plan) {
    // Получаем текущего пользователя
    const current = await this.getUser(username);
    const currentExpire = current.expire ? current.expire * 1000 : Date.now();
    const newExpire = new Date(Math.max(currentExpire, Date.now()));
    newExpire.setDate(newExpire.getDate() + this.getPlanDays(plan));

    const response = await this.api.put(`/users/${username}`, {
      expire: Math.floor(newExpire.getTime() / 1000),
      status: 'active',
    });
    return response.data;
  }

  /**
   * Получить данные пользователя
   * @param {string} username
   */
  async getUser(username) {
    const response = await this.api.get(`/users/${username}`);
    return response.data;
  }

  /**
   * Получить ссылку подписки (конфиг)
   * @param {string} username
   * @returns {string} subscribe URL
   */
  getSubscribeUrl(username) {
    const baseUrl = process.env.REMNAWAVE_API_URL.replace('/api', '');
    return `${baseUrl}/sub/${username}`;
  }

  /**
   * Удалить/деактивировать пользователя
   * @param {string} username
   */
  async disableUser(username) {
    const response = await this.api.put(`/users/${username}`, {
      status: 'disabled',
    });
    return response.data;
  }

  /**
   * Активировать пользователя
   * @param {string} username
   */
  async enableUser(username) {
    const response = await this.api.put(`/users/${username}`, {
      status: 'active',
    });
    return response.data;
  }

  /**
   * Получить статистику трафика пользователя
   * @param {string} username
   */
  async getUserStats(username) {
    const response = await this.api.get(`/users/${username}`);
    return {
      usedTraffic: response.data.used_traffic,
      dataLimit: response.data.data_limit,
      expire: response.data.expire,
      status: response.data.status,
    };
  }

  /**
   * Получить список серверов/нод
   */
  async getNodes() {
    const response = await this.api.get('/nodes');
    return response.data;
  }

  /**
   * Сбросить трафик пользователя
   * @param {string} username
   */
  async resetUserTraffic(username) {
    const response = await this.api.post(`/users/${username}/reset`);
    return response.data;
  }
}

module.exports = new RemnawaveService();
