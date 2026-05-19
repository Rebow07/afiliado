import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import Portal from './Portal' // For real-time preview
import { 
  LayoutDashboard, Users, Sliders, Globe, Tag, Palette, Settings, LogOut, 
  Plus, Edit2, Trash2, Save, Link2, MousePointerClick, BarChart3, RefreshCw,
  TrendingUp, Percent, Check, AlertCircle, Copy, Sparkles, ExternalLink
} from 'lucide-react'
import { 
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, Cell 
} from 'recharts'

export default function Dashboard({ session, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [loading, setLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)
  
  // Dashboard metrics
  const [stats, setStats] = useState({
    kpis: { total_links: 0, total_clicks: 0, active_platforms: 0, average_ctr: 0 },
    platform_distribution: [],
    trends: [],
    recent_links: []
  })

  // Users CRUD
  const [usersList, setUsersList] = useState([])
  const [editingUser, setEditingUser] = useState(null)

  // Platforms
  const [platforms, setPlatforms] = useState([])
  const [editingPlatform, setEditingPlatform] = useState(null)
  const [showPlatformForm, setShowPlatformForm] = useState(false)
  const [platformForm, setPlatformForm] = useState({ name: '', logo_url: '', base_url: '', tracking_parameter: '', status: 'active' })

  // Affiliate Configs
  const [affiliates, setAffiliates] = useState([])
  const [affiliateForm, setAffiliateForm] = useState({})

  // Coupons CRUD
  const [coupons, setCoupons] = useState([])
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [showCouponForm, setShowCouponForm] = useState(false)
  const [couponForm, setCouponForm] = useState({ title: '', code: '', discount: '', url: '', platform_id: '', expiry_date: '' })

  // Theme & WhiteLabel Settings
  const [themeSettings, setThemeSettings] = useState({
    site_name: 'Rebow Affiliate',
    slug: 'rebow-site',
    logo_url: '',
    favicon_url: '',
    primary_color: '#3b82f6',
    secondary_color: '#1e293b',
    dark_mode: true,
    footer_text: '© 2026 Rebow Affiliate Hub. Todos os direitos reservados.'
  })

  // Auth profile
  const [profile, setProfile] = useState({ email: '', role: 'user' })

  // Colors for charts
  const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

  // Headers helper
  const getHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${session.access_token}`
  })

  useEffect(() => {
    fetchProfile()
    fetchDashboardStats()
    fetchPlatforms()
    fetchAffiliates()
    fetchCoupons()
    fetchThemeSettings()
    fetchUsers()
  }, [session])

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        // Fetch role from profiles
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        setProfile({
          email: user.email,
          role: data?.role || 'user'
        })
      }
    } catch (err) {
      console.error('Error fetching user profile', err)
    }
  }

  const fetchDashboardStats = async () => {
    try {
      const res = await fetch('/api/dashboard/stats', { headers: getHeaders() })
      if (res.ok) {
        const data = await res.json()
        setStats(data)
      }
    } catch (err) {
      console.error('Error fetching stats', err)
    }
  }

  const fetchUsers = async () => {
    // Standard mock list for multi-tenant users / subscription control demo, synced with Supabase profiles if exists
    try {
      const { data, error } = await supabase.from('profiles').select('*')
      if (data) {
        // Fetch matching subscriptions
        const { data: subs } = await supabase.from('subscriptions').select('*')
        const formatted = data.map(u => {
          const sub = subs?.find(s => s.user_id === u.id)
          return {
            id: u.id,
            email: u.email,
            role: u.role,
            created_at: u.created_at,
            plan_name: sub?.plan_name || 'Free',
            status: sub?.status || 'active'
          }
        })
        setUsersList(formatted)
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchPlatforms = async () => {
    try {
      const res = await fetch('/api/platforms', { headers: getHeaders() })
      if (res.ok) {
        const data = await res.json()
        setPlatforms(data)
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchAffiliates = async () => {
    try {
      const res = await fetch('/api/affiliates', { headers: getHeaders() })
      if (res.ok) {
        const data = await res.json()
        setAffiliates(data)
        // Map to affiliateForm with full credentials
        const formObj = {}
        data.forEach(item => {
          formObj[item.platform_id] = {
            tracking_code: item.tracking_code || '',
            client_id: item.client_id || '',
            client_secret: item.client_secret || ''
          }
        })
        setAffiliateForm(formObj)
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchCoupons = async () => {
    try {
      const res = await fetch('/api/coupons', { headers: getHeaders() })
      if (res.ok) {
        const data = await res.json()
        setCoupons(data)
      }
    } catch (err) {
      console.error(err)
    }
  }

  const fetchThemeSettings = async () => {
    try {
      const res = await fetch('/api/settings', { headers: getHeaders() })
      if (res.ok) {
        const data = await res.json()
        setThemeSettings({
          site_name: data.site_name,
          slug: data.slug,
          logo_url: data.logo_url || '',
          favicon_url: data.favicon_url || '',
          primary_color: data.primary_color,
          secondary_color: data.secondary_color,
          dark_mode: data.dark_mode,
          footer_text: data.footer_text
        })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const showNotification = (msg, isError = false) => {
    if (isError) {
      setError(msg)
      setTimeout(() => setError(null), 4000)
    } else {
      setSuccess(msg)
      setTimeout(() => setSuccess(null), 4000)
    }
  }

  // Handle Log Out
  const handleLogoutClick = async () => {
    await supabase.auth.signOut()
    if (onLogout) onLogout()
  }

  // Handle Affiliate Save
  const handleAffiliateSave = async (platformId) => {
    const config = affiliateForm[platformId] || {}
    const code = config.tracking_code || ''
    if (!code) {
      showNotification('O ID de rastreamento é obrigatório!', true)
      return
    }

    setSaveLoading(true)
    try {
      const res = await fetch('/api/affiliates', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          platform_id: platformId,
          tracking_code: code,
          client_id: config.client_id || '',
          client_secret: config.client_secret || ''
        })
      })
      if (res.ok) {
        showNotification('Configuração de afiliado salva com sucesso!')
        fetchAffiliates()
        fetchDashboardStats()
      } else {
        const err = await res.json()
        throw new Error(err.detail || 'Falha ao salvar')
      }
    } catch (err) {
      showNotification(err.message, true)
    } finally {
      setSaveLoading(false)
    }
  }

  // Handle Theme Config Save
  const handleThemeSave = async (e) => {
    e.preventDefault()
    setSaveLoading(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(themeSettings)
      })
      if (res.ok) {
        showNotification('Identidade visual salva com sucesso!')
        fetchThemeSettings()
      } else {
        const err = await res.json()
        throw new Error(err.detail || 'Falha ao salvar')
      }
    } catch (err) {
      showNotification(err.message, true)
    } finally {
      setSaveLoading(false)
    }
  }

  // Handle Coupon operations
  const handleCouponSubmit = async (e) => {
    e.preventDefault()
    setSaveLoading(true)
    try {
      const url = editingCoupon ? `/api/coupons/${editingCoupon.id}` : '/api/coupons'
      const method = editingCoupon ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(couponForm)
      })

      if (res.ok) {
        showNotification(editingCoupon ? 'Cupom atualizado!' : 'Cupom adicionado!')
        setCouponForm({ title: '', code: '', discount: '', url: '', platform_id: '', expiry_date: '' })
        setEditingCoupon(null)
        setShowCouponForm(false)
        fetchCoupons()
      } else {
        const err = await res.json()
        throw new Error(err.detail || 'Falha ao enviar cupom')
      }
    } catch (err) {
      showNotification(err.message, true)
    } finally {
      setSaveLoading(false)
    }
  }

  const handleCouponDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este cupom?')) return
    try {
      const res = await fetch(`/api/coupons/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })
      if (res.ok) {
        showNotification('Cupom excluído com sucesso!')
        fetchCoupons()
      }
    } catch (err) {
      showNotification('Erro ao excluir cupom', true)
    }
  }

  // Handle Platform Operations (Admin only)
  const handlePlatformSubmit = async (e) => {
    e.preventDefault()
    setSaveLoading(true)
    try {
      const url = editingPlatform ? `/api/platforms/${editingPlatform.id}` : '/api/platforms'
      const method = editingPlatform ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(platformForm)
      })

      if (res.ok) {
        showNotification(editingPlatform ? 'Plataforma atualizada!' : 'Plataforma criada!')
        setPlatformForm({ name: '', logo_url: '', base_url: '', tracking_parameter: '', status: 'active' })
        setEditingPlatform(null)
        setShowPlatformForm(false)
        fetchPlatforms()
      } else {
        const err = await res.json()
        throw new Error(err.detail || 'Falha ao enviar plataforma')
      }
    } catch (err) {
      showNotification(err.message, true)
    } finally {
      setSaveLoading(false)
    }
  }

  const handlePlatformDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir esta plataforma?')) return
    try {
      const res = await fetch(`/api/platforms/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })
      if (res.ok) {
        showNotification('Plataforma excluída com sucesso!')
        fetchPlatforms()
      }
    } catch (err) {
      showNotification('Erro ao excluir plataforma', true)
    }
  }

  // Handle Subscription Plan Modification (Admin only mock handler)
  const handlePlanChange = async (userId, planName, status) => {
    try {
      // Sync subscription via Supabase directly bypass API
      const { error } = await supabase.from('subscriptions').update({
        plan_name: planName,
        status: status
      }).eq('user_id', userId)

      if (error) throw error
      showNotification('Inscrição do usuário atualizada com sucesso!')
      fetchUsers()
    } catch (err) {
      showNotification(err.message, true)
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 flex">
      {/* Notifications banner */}
      {success && (
        <div className="fixed top-4 right-4 z-50 p-4 rounded-xl bg-green-950/80 border border-green-500/30 text-green-400 text-sm flex items-center gap-2 shadow-2xl backdrop-blur">
          <Check className="h-5 w-5 shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="fixed top-4 right-4 z-50 p-4 rounded-xl bg-red-950/80 border border-red-500/30 text-red-400 text-sm flex items-center gap-2 shadow-2xl backdrop-blur">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-64 border-r border-neutral-900 bg-neutral-950/50 flex flex-col justify-between p-6 shrink-0">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-lg">
              R
            </div>
            <span className="font-bold text-base text-white">Affiliate Panel</span>
          </div>

          {/* Nav links */}
          <nav className="space-y-1.5">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Dashboard</span>
            </button>

            {profile.role === 'admin' && (
              <button
                onClick={() => setActiveTab('users')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'users' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
              >
                <Users className="h-4 w-4" />
                <span>Usuários</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('platforms')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'platforms' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
            >
              <Globe className="h-4 w-4" />
              <span>Plataformas</span>
            </button>

            <button
              onClick={() => setActiveTab('affiliates')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'affiliates' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
            >
              <Sliders className="h-4 w-4" />
              <span>Códigos Afiliado</span>
            </button>

            <button
              onClick={() => setActiveTab('coupons')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'coupons' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
            >
              <Tag className="h-4 w-4" />
              <span>Cupons</span>
            </button>

            <button
              onClick={() => setActiveTab('theme')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'theme' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
            >
              <Palette className="h-4 w-4" />
              <span>Marca / Tema</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'settings' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'}`}
            >
              <Settings className="h-4 w-4" />
              <span>Configurações</span>
            </button>
          </nav>
        </div>

        {/* Footer Sidebar info */}
        <div className="pt-6 border-t border-neutral-900 flex flex-col gap-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="h-9 w-9 bg-neutral-900 rounded-full flex items-center justify-center font-bold text-neutral-300 uppercase shrink-0">
              {profile.email.charAt(0)}
            </div>
            <div className="truncate">
              <span className="text-sm font-bold text-white block truncate">{profile.email}</span>
              <span className="text-xs text-neutral-500 capitalize">{profile.role}</span>
            </div>
          </div>
          <button
            onClick={handleLogoutClick}
            className="w-full flex items-center gap-3 px-3 py-2 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-red-400 rounded-xl text-sm font-semibold transition-all border border-neutral-850"
          >
            <LogOut className="h-4 w-4" />
            <span>Sair do Painel</span>
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-grow p-10 overflow-y-auto max-h-screen">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-white capitalize">{activeTab}</h1>
            <p className="text-sm text-neutral-400 mt-1">Gerencie a operação do seu hub afiliado</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchDashboardStats()
                fetchPlatforms()
                fetchAffiliates()
                fetchCoupons()
                fetchThemeSettings()
                fetchUsers()
                showNotification('Dados atualizados!')
              }}
              className="p-2.5 rounded-xl border border-neutral-800 hover:border-neutral-700 bg-neutral-900/60 text-neutral-400 hover:text-white transition-all active:scale-95"
              title="Atualizar"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            {/* Link to public white-labeled page */}
            <a
              href={`/portal/${themeSettings.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-blue-600/15"
            >
              <span>Ver Site Público</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>

        {/* Contents by tabs */}

        {/* 1. DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-250">
            {/* KPIs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="glass p-6 rounded-2xl">
                <div className="flex justify-between items-start text-neutral-400 mb-4">
                  <span className="text-sm font-semibold">Total de Cliques</span>
                  <MousePointerClick className="h-5 w-5 text-blue-500" />
                </div>
                <h3 className="text-3xl font-bold text-white">{stats.kpis.total_clicks}</h3>
                <p className="text-xs text-neutral-500 mt-2 flex items-center gap-1">
                  <TrendingUp className="h-3 w-3 text-green-400" /> Redirecionamentos de links ativos
                </p>
              </div>

              <div className="glass p-6 rounded-2xl">
                <div className="flex justify-between items-start text-neutral-400 mb-4">
                  <span className="text-sm font-semibold">Links Gerados</span>
                  <Link2 className="h-5 w-5 text-green-500" />
                </div>
                <h3 className="text-3xl font-bold text-white">{stats.kpis.total_links}</h3>
                <p className="text-xs text-neutral-500 mt-2">URLs encurtadas gravadas no banco</p>
              </div>

              <div className="glass p-6 rounded-2xl">
                <div className="flex justify-between items-start text-neutral-400 mb-4">
                  <span className="text-sm font-semibold">Plataformas Ativas</span>
                  <Globe className="h-5 w-5 text-yellow-500" />
                </div>
                <h3 className="text-3xl font-bold text-white">{stats.kpis.active_platforms}</h3>
                <p className="text-xs text-neutral-500 mt-2">Canais com códigos configurados</p>
              </div>

              <div className="glass p-6 rounded-2xl">
                <div className="flex justify-between items-start text-neutral-400 mb-4">
                  <span className="text-sm font-semibold">Taxa de Cliques</span>
                  <Percent className="h-5 w-5 text-purple-500" />
                </div>
                <h3 className="text-3xl font-bold text-white">{stats.kpis.average_ctr} %</h3>
                <p className="text-xs text-neutral-500 mt-2">Média de cliques por link</p>
              </div>
            </div>

            {/* Graphs Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Trends Graph */}
              <div className="glass p-6 rounded-2xl lg:col-span-2">
                <h3 className="text-base font-bold text-white mb-6">Desempenho Semanal (Cliques)</h3>
                <div className="h-80 w-full">
                  {stats.trends.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-neutral-500 text-sm">Sem dados de acesso no momento</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={stats.trends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                        <XAxis dataKey="date" stroke="#666" fontSize={11} />
                        <YAxis stroke="#666" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }} />
                        <Legend />
                        <Line type="monotone" dataKey="clicks" name="Cliques" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        <Line type="monotone" dataKey="links" name="Links" stroke="#10b981" strokeWidth={2} strokeDasharray="5 5" />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Distribution Graph */}
              <div className="glass p-6 rounded-2xl">
                <h3 className="text-base font-bold text-white mb-6">Cliques por Plataforma</h3>
                <div className="h-80 w-full">
                  {stats.platform_distribution.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-neutral-500 text-sm">Sem cliques por plataforma</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.platform_distribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                        <XAxis dataKey="name" stroke="#666" fontSize={10} />
                        <YAxis stroke="#666" fontSize={11} />
                        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '12px' }} />
                        <Bar dataKey="clicks" name="Cliques" radius={[6, 6, 0, 0]}>
                          {stats.platform_distribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* Recent Activity List */}
            <div className="glass p-6 rounded-2xl">
              <h3 className="text-base font-bold text-white mb-6">Últimos Links Gerados</h3>
              {stats.recent_links.length === 0 ? (
                <div className="text-center py-10 text-neutral-500 text-sm">Nenhum link gerado ainda.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-900 text-neutral-400">
                        <th className="pb-3 font-semibold">Plataforma</th>
                        <th className="pb-3 font-semibold">URL Original</th>
                        <th className="pb-3 font-semibold">Link de Afiliado</th>
                        <th className="pb-3 font-semibold text-center">Cliques</th>
                        <th className="pb-3 font-semibold">Criado em</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent_links.map((link) => (
                        <tr key={link.id} className="border-b border-neutral-900/40 hover:bg-neutral-900/10">
                          <td className="py-3.5">
                            <span className="px-2.5 py-1 rounded-full bg-neutral-900 border border-neutral-800 text-xs font-semibold text-neutral-300">
                              {link.platform}
                            </span>
                          </td>
                          <td className="py-3.5 max-w-xs truncate text-neutral-400 select-all" title={link.original_url}>
                            {link.original_url}
                          </td>
                          <td className="py-3.5 max-w-xs truncate text-blue-400 select-all" title={link.affiliate_url}>
                            {link.affiliate_url}
                          </td>
                          <td className="py-3.5 text-center font-bold text-white">{link.clicks}</td>
                          <td className="py-3.5 text-neutral-500 text-xs">
                            {new Date(link.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. USERS (Admin only) */}
        {activeTab === 'users' && profile.role === 'admin' && (
          <div className="glass p-6 rounded-2xl animate-in fade-in duration-250">
            <h3 className="text-base font-bold text-white mb-6">Assinaturas e Tenants Registrados</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-neutral-900 text-neutral-400">
                    <th className="pb-3 font-semibold">E-mail</th>
                    <th className="pb-3 font-semibold">Role</th>
                    <th className="pb-3 font-semibold">Plano</th>
                    <th className="pb-3 font-semibold">Status Plano</th>
                    <th className="pb-3 font-semibold">Cadastro</th>
                    <th className="pb-3 font-semibold text-center">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((usr) => (
                    <tr key={usr.id} className="border-b border-neutral-900/40 hover:bg-neutral-900/10">
                      <td className="py-3.5 font-semibold text-white">{usr.email}</td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${usr.role === 'admin' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-neutral-900 text-neutral-400 border border-neutral-800'}`}>
                          {usr.role}
                        </span>
                      </td>
                      <td className="py-3.5 text-yellow-400 font-semibold">{usr.plan_name}</td>
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${usr.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                          {usr.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-neutral-500 text-xs">{new Date(usr.created_at).toLocaleDateString()}</td>
                      <td className="py-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handlePlanChange(usr.id, usr.plan_name === 'Pro' ? 'Free' : 'Pro', 'active')}
                            className="px-2.5 py-1 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs text-neutral-300 font-semibold transition-all"
                          >
                            Mudar para {usr.plan_name === 'Pro' ? 'Free' : 'Pro'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. PLATFORMS */}
        {activeTab === 'platforms' && (
          <div className="space-y-6 animate-in fade-in duration-250">
            {profile.role === 'admin' && (
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    setEditingPlatform(null)
                    setPlatformForm({ name: '', logo_url: '', base_url: '', tracking_parameter: '', status: 'active' })
                    setShowPlatformForm(!showPlatformForm)
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg"
                >
                  <Plus className="h-4 w-4" />
                  <span>Nova Plataforma</span>
                </button>
              </div>
            )}

            {showPlatformForm && (
              <div className="glass p-6 rounded-2xl border border-neutral-800">
                <h3 className="text-base font-bold text-white mb-4">{editingPlatform ? 'Editar' : 'Adicionar'} Plataforma</h3>
                <form onSubmit={handlePlatformSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Nome</label>
                    <input
                      type="text"
                      required
                      value={platformForm.name}
                      onChange={(e) => setPlatformForm({ ...platformForm, name: e.target.value })}
                      placeholder="ex: Mercado Livre"
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Logo URL</label>
                    <input
                      type="url"
                      value={platformForm.logo_url}
                      onChange={(e) => setPlatformForm({ ...platformForm, logo_url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">URL Base (Identificador)</label>
                    <input
                      type="text"
                      required
                      value={platformForm.base_url}
                      onChange={(e) => setPlatformForm({ ...platformForm, base_url: e.target.value })}
                      placeholder="ex: mercadolivre.com.br"
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Parâmetro de Tracking (Afiliado)</label>
                    <input
                      type="text"
                      required
                      value={platformForm.tracking_parameter}
                      onChange={(e) => setPlatformForm({ ...platformForm, tracking_parameter: e.target.value })}
                      placeholder="ex: tag, ref, source"
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Status</label>
                    <select
                      value={platformForm.status}
                      onChange={(e) => setPlatformForm({ ...platformForm, status: e.target.value })}
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="active">Ativo</option>
                      <option value="inactive">Inativo</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 flex justify-end gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => setShowPlatformForm(false)}
                      className="px-4 py-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 rounded-xl text-sm font-semibold text-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={saveLoading}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-semibold text-white disabled:opacity-55"
                    >
                      {saveLoading ? 'Salvando...' : 'Salvar Plataforma'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {platforms.map((plat) => (
                <div key={plat.id} className="glass p-6 rounded-2xl flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      {plat.logo_url ? (
                        <img src={plat.logo_url} alt="" className="h-8 w-8 object-contain rounded" />
                      ) : (
                        <div className="h-8 w-8 bg-neutral-950 border border-neutral-800 rounded flex items-center justify-center font-bold text-white">
                          {plat.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h4 className="font-bold text-white text-base">{plat.name}</h4>
                        <span className="text-xs text-neutral-500">{plat.base_url}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${plat.status === 'active' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                      {plat.status}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-neutral-400 py-3 border-t border-b border-neutral-900/60 my-3">
                    <div className="flex justify-between">
                      <span>Param Tracking:</span>
                      <span className="font-mono text-neutral-300">{plat.tracking_parameter}</span>
                    </div>
                  </div>

                  {profile.role === 'admin' && (
                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        onClick={() => {
                          setEditingPlatform(plat)
                          setPlatformForm({
                            name: plat.name,
                            logo_url: plat.logo_url || '',
                            base_url: plat.base_url,
                            tracking_parameter: plat.tracking_parameter,
                            status: plat.status
                          })
                          setShowPlatformForm(true)
                        }}
                        className="p-2 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-blue-400 transition-colors"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handlePlatformDelete(plat.id)}
                        className="p-2 rounded bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. AFFILIATES */}
        {activeTab === 'affiliates' && (
          <div className="glass p-8 rounded-2xl animate-in fade-in duration-250 max-w-4xl">
            <h3 className="text-base font-bold text-white mb-2">Insira seus Códigos de Afiliado</h3>
            <p className="text-sm text-neutral-400 mb-6">Para cada plataforma ativada, adicione seu ID de rastreamento (tracking tag) correspondente. Para plataformas com API como Mercado Livre, configure opcionalmente o Client ID e Client Secret da API para encurtar links nativamente.</p>
            
            <div className="space-y-6">
              {platforms.filter(p => p.status === 'active').map((plat) => (
                <div key={plat.id} className="p-6 rounded-2xl bg-neutral-900/40 border border-neutral-900/60 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {plat.logo_url ? (
                        <img src={plat.logo_url} alt="" className="h-7 w-7 object-contain rounded" />
                      ) : (
                        <div className="h-7 w-7 bg-neutral-950 rounded flex items-center justify-center font-bold text-white text-xs">
                          {plat.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <span className="font-bold text-white text-sm block">{plat.name}</span>
                        <span className="text-xs text-neutral-500">Usa parâmetro: <code className="text-neutral-400 font-mono">?{plat.tracking_parameter}=</code></span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleAffiliateSave(plat.id)}
                      disabled={saveLoading}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg active:scale-95 disabled:opacity-50"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Salvar Configuração</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-neutral-900/40">
                    <div>
                      <label className="block text-xs text-neutral-400 font-bold mb-1.5">ID de Afiliado (Tracking Code) *</label>
                      <input
                        type="text"
                        placeholder="ex: tag-20"
                        value={affiliateForm[plat.id]?.tracking_code || ''}
                        onChange={(e) => setAffiliateForm({
                          ...affiliateForm,
                          [plat.id]: {
                            ...(affiliateForm[plat.id] || {}),
                            tracking_code: e.target.value
                          }
                        })}
                        className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 placeholder-neutral-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-neutral-400 font-bold mb-1.5">Client ID da API (Opcional)</label>
                      <input
                        type="text"
                        placeholder="Client ID da plataforma"
                        value={affiliateForm[plat.id]?.client_id || ''}
                        onChange={(e) => setAffiliateForm({
                          ...affiliateForm,
                          [plat.id]: {
                            ...(affiliateForm[plat.id] || {}),
                            client_id: e.target.value
                          }
                        })}
                        className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 placeholder-neutral-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-neutral-400 font-bold mb-1.5">Client Secret da API (Opcional)</label>
                      <input
                        type="password"
                        placeholder="Client Secret da plataforma"
                        value={affiliateForm[plat.id]?.client_secret || ''}
                        onChange={(e) => setAffiliateForm({
                          ...affiliateForm,
                          [plat.id]: {
                            ...(affiliateForm[plat.id] || {}),
                            client_secret: e.target.value
                          }
                        })}
                        className="w-full px-3.5 py-2 bg-neutral-950 border border-neutral-800 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500 placeholder-neutral-600"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. COUPONS */}
        {activeTab === 'coupons' && (
          <div className="space-y-6 animate-in fade-in duration-250">
            <div className="flex justify-end">
              <button
                onClick={() => {
                  setEditingCoupon(null)
                  setCouponForm({ title: '', code: '', discount: '', url: '', platform_id: platforms[0]?.id || '', expiry_date: '' })
                  setShowCouponForm(!showCouponForm)
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg"
              >
                <Plus className="h-4 w-4" />
                <span>Novo Cupom</span>
              </button>
            </div>

            {showCouponForm && (
              <div className="glass p-6 rounded-2xl border border-neutral-800 max-w-2xl">
                <h3 className="text-base font-bold text-white mb-4">{editingCoupon ? 'Editar' : 'Adicionar'} Cupom</h3>
                <form onSubmit={handleCouponSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Título / Descrição</label>
                    <input
                      type="text"
                      required
                      value={couponForm.title}
                      onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
                      placeholder="ex: R$20 de desconto em eletrônicos"
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Código do Cupom</label>
                    <input
                      type="text"
                      required
                      value={couponForm.code}
                      onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })}
                      placeholder="ex: PASCOA20"
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Desconto (Opcional)</label>
                    <input
                      type="text"
                      value={couponForm.discount}
                      onChange={(e) => setCouponForm({ ...couponForm, discount: e.target.value })}
                      placeholder="ex: 20% OFF / R$ 50,00"
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Plataforma</label>
                    <select
                      required
                      value={couponForm.platform_id}
                      onChange={(e) => setCouponForm({ ...couponForm, platform_id: e.target.value })}
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="">Selecione uma plataforma</option>
                      {platforms.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Link da Oferta / URL original</label>
                    <input
                      type="url"
                      required
                      value={couponForm.url}
                      onChange={(e) => setCouponForm({ ...couponForm, url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Expiração (Opcional)</label>
                    <input
                      type="date"
                      value={couponForm.expiry_date}
                      onChange={(e) => setCouponForm({ ...couponForm, expiry_date: e.target.value })}
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="md:col-span-2 flex justify-end gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => setShowCouponForm(false)}
                      className="px-4 py-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 rounded-xl text-sm font-semibold text-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={saveLoading}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-semibold text-white disabled:opacity-55"
                    >
                      {saveLoading ? 'Salvando...' : 'Salvar Cupom'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {coupons.map((coupon) => (
                <div key={coupon.id} className="glass p-6 rounded-2xl flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs text-neutral-500 font-semibold">{coupon.platforms?.name}</span>
                      {coupon.discount && (
                        <span className="px-2.5 py-0.5 bg-green-500/10 text-green-400 border border-green-500/20 text-xs font-bold rounded">
                          {coupon.discount}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-white text-base mb-2">{coupon.title}</h4>
                    <div className="bg-neutral-950 border border-neutral-900 px-3 py-2 rounded-lg font-mono text-sm text-yellow-400 font-bold select-all w-fit mb-3">
                      {coupon.code}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-neutral-900/60 mt-4">
                    <span className="text-xs text-neutral-500">
                      {coupon.expiry_date ? `Expira em: ${new Date(coupon.expiry_date).toLocaleDateString()}` : 'Sem expiração'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingCoupon(coupon)
                          setCouponForm({
                            title: coupon.title,
                            code: coupon.code,
                            discount: coupon.discount || '',
                            url: coupon.url,
                            platform_id: coupon.platform_id,
                            expiry_date: coupon.expiry_date || ''
                          })
                          setShowCouponForm(true)
                        }}
                        className="p-2 rounded bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 text-neutral-300 hover:text-blue-400"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleCouponDelete(coupon.id)}
                        className="p-2 rounded bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 text-neutral-300 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. THEME / WHITE LABEL */}
        {activeTab === 'theme' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in duration-250">
            {/* Left - customization form */}
            <div className="glass p-8 rounded-2xl">
              <h3 className="text-base font-bold text-white mb-2">Customizar Identidade Visual</h3>
              <p className="text-sm text-neutral-400 mb-6">Mude o logotipo, cores primárias, favicon e rodapés de seu portal de ofertas e veja as mudanças em tempo real no preview.</p>

              <form onSubmit={handleThemeSave} className="space-y-4">
                <div>
                  <label className="block text-xs text-neutral-400 font-bold mb-2">Nome do Site / Portal</label>
                  <input
                    type="text"
                    required
                    value={themeSettings.site_name}
                    onChange={(e) => setThemeSettings({ ...themeSettings, site_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 font-bold mb-2">Caminho da URL (Slug)</label>
                  <div className="flex">
                    <span className="px-3.5 py-2.5 bg-neutral-900 border border-r-0 border-neutral-800 rounded-l-xl text-xs text-neutral-500 flex items-center font-mono">/portal/</span>
                    <input
                      type="text"
                      required
                      value={themeSettings.slug}
                      onChange={(e) => setThemeSettings({ ...themeSettings, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '') })}
                      className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-r-xl text-white focus:outline-none focus:border-blue-500 font-mono text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 font-bold mb-2">Logotipo URL (Opcional)</label>
                  <input
                    type="url"
                    value={themeSettings.logo_url}
                    onChange={(e) => setThemeSettings({ ...themeSettings, logo_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 font-bold mb-2">Favicon URL (Opcional)</label>
                  <input
                    type="url"
                    value={themeSettings.favicon_url}
                    onChange={(e) => setThemeSettings({ ...themeSettings, favicon_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Cor Primária</label>
                    <div className="flex gap-2 items-center">
                      <input
                        type="color"
                        value={themeSettings.primary_color}
                        onChange={(e) => setThemeSettings({ ...themeSettings, primary_color: e.target.value })}
                        className="h-10 w-10 bg-transparent border-0 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={themeSettings.primary_color}
                        onChange={(e) => setThemeSettings({ ...themeSettings, primary_color: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-lg text-white font-mono text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 font-bold mb-2">Cor Secundária</label>
                    <div className="flex gap-2 items-center">
                      <input
                        type="color"
                        value={themeSettings.secondary_color}
                        onChange={(e) => setThemeSettings({ ...themeSettings, secondary_color: e.target.value })}
                        className="h-10 w-10 bg-transparent border-0 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={themeSettings.secondary_color}
                        onChange={(e) => setThemeSettings({ ...themeSettings, secondary_color: e.target.value })}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-lg text-white font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-400 font-bold mb-2">Rodapé Text</label>
                  <textarea
                    rows="2"
                    value={themeSettings.footer_text}
                    onChange={(e) => setThemeSettings({ ...themeSettings, footer_text: e.target.value })}
                    className="w-full px-4 py-2.5 bg-neutral-900 border border-neutral-800 rounded-xl text-white focus:outline-none focus:border-blue-500 text-sm"
                  />
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={saveLoading}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold text-white shadow-lg shadow-blue-600/10 transition-all active:scale-[0.98]"
                  >
                    {saveLoading ? 'Salvando...' : 'Salvar Alterações'}
                  </button>
                </div>
              </form>
            </div>

            {/* Right - Live Preview in box */}
            <div className="border border-neutral-900 bg-neutral-950 rounded-3xl overflow-hidden flex flex-col relative max-h-[700px] shadow-2xl">
              <div className="bg-neutral-900 px-6 py-3 flex items-center justify-between border-b border-neutral-950 shrink-0">
                <span className="text-xs font-semibold text-neutral-400 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
                  Live Preview em Tempo Real
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-neutral-950 font-mono text-neutral-500">
                  /portal/{themeSettings.slug}
                </span>
              </div>
              <div className="flex-grow overflow-y-auto transform scale-[0.95] origin-top">
                <Portal previewSettings={themeSettings} />
              </div>
            </div>
          </div>
        )}

        {/* 7. SETTINGS */}
        {activeTab === 'settings' && (
          <div className="glass p-8 rounded-2xl animate-in fade-in duration-250 max-w-xl space-y-8">
            <div>
              <h3 className="text-base font-bold text-white mb-4">Perfil Administrativo</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-neutral-400 font-bold mb-2">Endereço de E-mail</label>
                  <input
                    type="email"
                    disabled
                    value={profile.email}
                    className="w-full px-4 py-2.5 bg-neutral-900/50 border border-neutral-800/80 rounded-xl text-neutral-500 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-400 font-bold mb-2">Permissão do Sistema</label>
                  <input
                    type="text"
                    disabled
                    value={profile.role}
                    className="w-full px-4 py-2.5 bg-neutral-900/50 border border-neutral-800/80 rounded-xl text-neutral-500 cursor-not-allowed capitalize font-semibold"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-neutral-900">
              <h3 className="text-base font-bold text-white mb-4">Informações de Integração</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Este painel está conectado diretamente à API do Supabase em <code className="text-neutral-400">{supabase.supabaseUrl}</code>. As transações de rede e atualizações de banco de dados usam Row Level Security (RLS) para garantir a privacidade dos dados de cada tenant.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
