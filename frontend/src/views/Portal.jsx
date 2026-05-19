import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Sparkles, Copy, Check, ArrowRight, ExternalLink, Tag, Flame, ShoppingBag, Search, ChevronRight, HelpCircle } from 'lucide-react'

// Demo products for "Mais Vendidos" (Best Sellers)
const DEMO_BEST_SELLERS = [
  {
    id: 'bs1',
    name: 'Smart TV 4K UHD 50" Crystal',
    price: 'R$ 2.199,00',
    original_price: 'R$ 2.599,00',
    image: 'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=500&auto=format&fit=crop&q=60',
    platform: 'Mercado Livre',
    url: 'https://mercadolivre.com.br/tv-crystal-50'
  },
  {
    id: 'bs2',
    name: 'Smartphone Android 5G 128GB',
    price: 'R$ 1.499,00',
    original_price: 'R$ 1.899,00',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&auto=format&fit=crop&q=60',
    platform: 'Amazon',
    url: 'https://amazon.com.br/smartphone-5g'
  },
  {
    id: 'bs3',
    name: 'Fone de Ouvido Noise Cancelling Bluetooth',
    price: 'R$ 389,00',
    original_price: 'R$ 599,00',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60',
    platform: 'Shopee',
    url: 'https://shopee.com.br/fone-bluetooth'
  },
  {
    id: 'bs4',
    name: 'Air Fryer Digital 4L Inox',
    price: 'R$ 429,90',
    original_price: 'R$ 549,00',
    image: 'https://images.unsplash.com/photo-1621972750749-0fbb1abb7736?w=500&auto=format&fit=crop&q=60',
    platform: 'Magalu',
    url: 'https://magazineluiza.com.br/air-fryer-inox'
  }
]

// Demo items for "Promoções" (Promotions)
const DEMO_PROMOTIONS = [
  {
    id: 'p1',
    title: 'Console Playstation 5 Slim 825GB',
    discount: '15% OFF',
    price: 'R$ 3.420,00',
    platform: 'Amazon',
    url: 'https://amazon.com.br/playstation-5-slim'
  },
  {
    id: 'p2',
    title: 'Robô Aspirador de Pó Inteligente',
    discount: '30% OFF',
    price: 'R$ 799,00',
    platform: 'Mercado Livre',
    url: 'https://mercadolivre.com.br/robo-aspirador'
  },
  {
    id: 'p3',
    title: 'Teclado Mecânico RGB Gamer',
    discount: '25% OFF',
    price: 'R$ 249,00',
    platform: 'AliExpress',
    url: 'https://aliexpress.com/teclado-mecanico'
  }
]

export default function Portal({ previewSettings }) {
  const { slug: routeSlug } = useParams()
  const activeSlug = routeSlug || 'rebow-site'

  const [settings, setSettings] = useState({
    site_name: 'Rebow Affiliate',
    logo_url: null,
    favicon_url: null,
    primary_color: '#3b82f6',
    secondary_color: '#1e293b',
    dark_mode: true,
    footer_text: '© 2026 Rebow Affiliate Hub. Todos os direitos reservados.'
  })

  const [coupons, setCoupons] = useState([])
  const [realLinks, setRealLinks] = useState([])
  const [inputUrl, setInputUrl] = useState('')
  const [generatedLink, setGeneratedLink] = useState(null)
  const [loading, setLoading] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)
  const [error, setError] = useState(null)
 
  // Load site settings, coupons, and real recent links
  useEffect(() => {
    if (previewSettings) {
      setSettings(previewSettings)
      return
    }
 
    const fetchPortalData = async () => {
      try {
        const settingsRes = await fetch(`/api/settings/public/${activeSlug}`)
        if (settingsRes.ok) {
          const data = await settingsRes.json()
          setSettings(data)
          
          // Update favicon dynamically
          if (data.favicon_url) {
            let link = document.querySelector("link[rel~='icon']")
            if (!link) {
              link = document.createElement('link')
              link.rel = 'icon'
              document.getElementsByTagName('head')[0].appendChild(link)
            }
            link.href = data.favicon_url
          }
          
          // Update page title
          document.title = data.site_name
        }
 
        const couponsRes = await fetch(`/api/coupons/public/${activeSlug}`)
        if (couponsRes.ok) {
          const cData = await couponsRes.json()
          setCoupons(cData)
        }

        const linksRes = await fetch(`/api/links/public-links/${activeSlug}`)
        if (linksRes.ok) {
          const lData = await linksRes.json()
          setRealLinks(lData)
        }
      } catch (err) {
        console.error('Failed to load portal configuration', err)
      }
    }
 
    fetchPortalData()
  }, [activeSlug, previewSettings])

  // Custom styling parameters based on colors
  const primaryColor = settings.primary_color || '#3b82f6'
  const secondaryColor = settings.secondary_color || '#1e293b'

  const handleGenerate = async (urlToConvert) => {
    const url = urlToConvert || inputUrl
    if (!url) return

    setLoading(true)
    setError(null)
    setGeneratedLink(null)

    try {
      const response = await fetch('/api/links/generate-public', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          original_url: url,
          slug: activeSlug
        })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.detail || 'Ocorreu um erro ao converter o link.')
      }

      setGeneratedLink(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = () => {
    if (!generatedLink) return
    // Generate absolute tracking link pointing back to backend redirect
    const host = window.location.origin
    navigator.clipboard.writeText(`${host}${generatedLink.tracking_url}`)
    setCopySuccess(true)
    setTimeout(() => setCopySuccess(false), 2000)
  }

  const handleQuickConvert = async (url) => {
    await handleGenerate(url)
    const element = document.getElementById('generator')
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div 
      className={`min-h-screen text-neutral-100 flex flex-col justify-between selection:bg-blue-500/30 selection:text-white`}
      style={{
        '--primary': primaryColor,
        '--secondary': secondaryColor,
        backgroundColor: '#09090b'
      }}
    >
      {/* Dynamic Style injection for custom colors */}
      <style>{`
        .custom-btn-primary {
          background-color: ${primaryColor};
          color: #fff;
          transition: all 0.2s;
        }
        .custom-btn-primary:hover {
          filter: brightness(1.1);
          box-shadow: 0 10px 25px -5px ${primaryColor}40;
        }
        .custom-text-primary {
          color: ${primaryColor};
        }
        .custom-border-primary:focus {
          border-color: ${primaryColor};
          box-shadow: 0 0 0 2px ${primaryColor}30;
        }
      `}</style>

      {/* Decorative Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] bg-[radial-gradient(ellipse_at_top,var(--primary)_0%,transparent_60%)] opacity-[0.12] pointer-events-none z-0" />

      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-neutral-900 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {settings.logo_url ? (
              <img src={settings.logo_url} alt={settings.site_name} className="h-8 object-contain" />
            ) : (
              <div className="h-8 w-8 rounded-lg flex items-center justify-center font-bold text-white shadow-md" style={{ backgroundColor: primaryColor }}>
                {settings.site_name.charAt(0)}
              </div>
            )}
            <span className="font-bold text-lg text-white">{settings.site_name}</span>
          </div>

          <div className="flex items-center gap-4">
            <a href="#coupons" className="text-sm text-neutral-400 hover:text-white transition-colors">Cupons</a>
            <a href="#promotions" className="text-sm text-neutral-400 hover:text-white transition-colors">Ofertas</a>
            <a href="#bestsellers" className="text-sm text-neutral-400 hover:text-white transition-colors">Mais Vendidos</a>
            {!previewSettings && (
              <Link to="/login" className="px-4 py-2 rounded-xl text-sm font-medium border border-neutral-800 bg-neutral-900/60 hover:bg-neutral-900 hover:border-neutral-700 text-white transition-all">
                Login Admin
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow z-10">
        {/* Hero Section / Generator */}
        <section id="generator" className="max-w-4xl mx-auto px-6 pt-20 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-neutral-800 bg-neutral-900/50 mb-6">
            <Sparkles className="h-4 w-4 custom-text-primary" />
            <span className="text-xs text-neutral-300 font-medium">Link Convertido para Afiliado Automaticamente</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-6 leading-tight">
            Economize e Compre com <br />
            <span className="text-gradient-primary">Links Inteligentes</span>
          </h1>
          <p className="text-lg text-neutral-400 max-w-2xl mx-auto mb-10">
            Cole qualquer link de produto do Mercado Livre, Shopee, Amazon, AliExpress ou Magalu e nós converteremos para um link com desconto e comissões integradas.
          </p>

          {/* Generator Input Box */}
          <div className="glass p-3 rounded-2xl max-w-2xl mx-auto shadow-2xl mb-6">
            <div className="flex flex-col md:flex-row gap-2">
              <div className="relative flex-grow">
                <Search className="absolute left-4 top-3.5 h-5 w-5 text-neutral-500" />
                <input
                  type="text"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="Cole aqui o link do produto (ex: mercadolivre.com.br/produto...)"
                  className="w-full pl-11 pr-4 py-3 bg-neutral-900/40 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none custom-border-primary transition-all"
                />
              </div>
              <button
                onClick={() => handleGenerate()}
                disabled={loading || !inputUrl}
                className="custom-btn-primary px-6 py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 whitespace-nowrap active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
              >
                <span>{loading ? 'Processando...' : 'Gerar Desconto'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="max-w-2xl mx-auto p-4 rounded-xl bg-red-950/30 border border-red-500/20 text-red-400 text-sm mb-6">
              {error}
            </div>
          )}

          {/* Generated Result Container */}
          {generatedLink && (
            <div className="max-w-2xl mx-auto glass p-6 rounded-2xl border border-blue-500/30 shadow-2xl shadow-blue-500/5 animate-in fade-in duration-300">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-neutral-900">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Link Afiliado Gerado</span>
                <span className="text-xs px-2.5 py-1 bg-neutral-900 border border-neutral-800 rounded-full font-medium text-neutral-300">
                  {generatedLink.platform_name}
                </span>
              </div>

              {/* Product Preview Card */}
              {(generatedLink.title || generatedLink.image_url) && (
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 mb-4 rounded-xl bg-neutral-950/60 border border-neutral-900 text-left">
                  {generatedLink.image_url && (
                    <img 
                      src={generatedLink.image_url} 
                      alt="" 
                      className="w-20 h-20 object-contain bg-white rounded-lg p-1.5 shrink-0" 
                      onError={(e) => { e.target.style.display = 'none' }}
                    />
                  )}
                  <div className="flex-grow min-w-0">
                    <h4 className="font-bold text-white text-sm line-clamp-2 mb-1">{generatedLink.title}</h4>
                    {generatedLink.price && (
                      <span className="text-sm font-extrabold text-green-400 block">{generatedLink.price}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 mb-4 bg-neutral-900/60 p-3 rounded-xl border border-neutral-850">
                <span className="text-sm text-neutral-300 select-all truncate flex-grow text-left">
                  {window.location.origin}{generatedLink.tracking_url}
                </span>
                <button
                  onClick={handleCopy}
                  className="p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white transition-colors"
                  title="Copiar Link"
                >
                  {copySuccess ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={handleCopy}
                  className="flex-grow py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <Copy className="h-4 w-4" />
                  <span>Copiar Link Afiliado</span>
                </button>
                <a
                  href={generatedLink.affiliate_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="custom-btn-primary flex-grow py-3 font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <span>Ir para Loja</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          )}
        </section>

        {/* Coupons Section */}
        <section id="coupons" className="max-w-6xl mx-auto px-6 py-16 border-t border-neutral-900">
          <div className="flex items-center gap-2 mb-8">
            <Tag className="h-6 w-6 custom-text-primary" />
            <h2 className="text-2xl font-bold text-white">Cupons Ativos</h2>
          </div>

          {coupons.length === 0 ? (
            <div className="text-center py-12 glass rounded-2xl">
              <HelpCircle className="h-12 w-12 text-neutral-600 mx-auto mb-4" />
              <p className="text-neutral-400 font-medium">Nenhum cupom ativo no momento.</p>
              <p className="text-xs text-neutral-600 mt-1">Os administradores deste portal ainda não listaram cupons.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {coupons.map((coupon) => (
                <div key={coupon.id} className="glass glass-hover p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_top_right,var(--primary)_0%,transparent_70%)] opacity-20 pointer-events-none" />
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      {coupon.platforms?.logo_url ? (
                        <img src={coupon.platforms.logo_url} alt="" className="h-6 w-6 object-contain rounded" />
                      ) : (
                        <div className="h-6 w-6 bg-neutral-800 rounded flex items-center justify-center text-xs font-bold">
                          {coupon.platforms?.name.charAt(0)}
                        </div>
                      )}
                      <span className="text-xs text-neutral-400 font-semibold">{coupon.platforms?.name}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2 group-hover:text-blue-400 transition-colors">{coupon.title}</h3>
                    {coupon.discount && (
                      <div className="inline-block text-xs font-bold px-2.5 py-1 bg-green-500/10 text-green-400 rounded-lg border border-green-500/20 mb-4">
                        {coupon.discount}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-neutral-900 flex items-center justify-between gap-4">
                    <div className="bg-neutral-900 border border-neutral-800 px-3 py-1.5 rounded-lg font-mono text-sm text-yellow-400 font-bold select-all">
                      {coupon.code}
                    </div>
                    <button
                      onClick={() => handleQuickConvert(coupon.url)}
                      className="p-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white transition-colors"
                      title="Usar Cupom / Link"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Promotions Section */}
        <section id="promotions" className="max-w-6xl mx-auto px-6 py-16 border-t border-neutral-900">
          <div className="flex items-center gap-2 mb-8">
            <Flame className="h-6 w-6 text-red-500" />
            <h2 className="text-2xl font-bold text-white">Super Ofertas</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_PROMOTIONS.map((promo) => (
              <div key={promo.id} className="glass glass-hover p-6 rounded-2xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs text-neutral-500 font-bold">{promo.platform}</span>
                    <span className="text-xs font-bold px-2 py-0.5 bg-red-500/10 text-red-400 rounded border border-red-500/20">
                      {promo.discount}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">{promo.title}</h3>
                  <p className="text-xl font-extrabold text-white mt-4">{promo.price}</p>
                </div>
                <button
                  onClick={() => handleQuickConvert(promo.url)}
                  className="mt-6 w-full py-2.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-750 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all"
                >
                  <span>Pegar Oferta</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Best Sellers Section */}
        <section id="bestsellers" className="max-w-6xl mx-auto px-6 py-16 border-t border-neutral-900 mb-20">
          <div className="flex items-center gap-2 mb-8">
            <ShoppingBag className="h-6 w-6 text-yellow-500" />
            <h2 className="text-2xl font-bold text-white">Mais Procurados do Mês</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {DEMO_BEST_SELLERS.map((item) => (
              <div key={item.id} className="glass glass-hover rounded-2xl overflow-hidden flex flex-col group">
                <div className="h-48 overflow-hidden relative">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <span className="absolute top-3 left-3 text-xs bg-neutral-950/80 border border-neutral-850 px-2 py-1 rounded font-semibold text-neutral-300">
                    {item.platform}
                  </span>
                </div>
                <div className="p-4 flex-grow flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white line-clamp-2 mb-2 group-hover:text-blue-400 transition-colors">{item.name}</h3>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-base font-extrabold text-white">{item.price}</span>
                      <span className="text-xs text-neutral-500 line-through">{item.original_price}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleQuickConvert(item.url)}
                    className="mt-6 w-full py-2.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-750 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Comprar com Desconto</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="glass border-t border-neutral-950 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
          <div>
            <span className="text-neutral-400 text-sm block">
              {settings.footer_text}
            </span>
          </div>

          {/* Supported platform icons logos */}
          <div className="flex items-center gap-6">
            <span className="text-xs text-neutral-500 font-bold uppercase tracking-wider">Plataformas Parceiras:</span>
            <div className="flex items-center gap-4 filter grayscale opacity-40 hover:opacity-100 transition-all duration-300">
              <span className="text-xs font-semibold text-neutral-400">Mercado Livre</span>
              <span className="text-xs font-semibold text-neutral-400">Shopee</span>
              <span className="text-xs font-semibold text-neutral-400">Amazon</span>
              <span className="text-xs font-semibold text-neutral-400">AliExpress</span>
              <span className="text-xs font-semibold text-neutral-400">Magalu</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
