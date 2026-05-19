import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { ArrowRight, Mail, Lock, ShieldCheck, UserPlus, RefreshCw, AlertCircle } from 'lucide-react'

export default function Login({ onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false)
  const [isReset, setIsReset] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (isReset) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/login',
        })
        if (error) throw error
        setMessage('E-mail de redefinição enviado com sucesso!')
      } else if (isRegister) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        })
        if (error) throw error
        setMessage('Cadastro realizado! Por favor, verifique seu e-mail ou faça login.')
        setIsRegister(false)
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (error) throw error
        if (onAuthSuccess) onAuthSuccess(data.session)
      }
    } catch (err) {
      setError(err.message || 'Ocorreu um erro inesperado.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-blue-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-md glass rounded-2xl p-8 relative z-10 shadow-2xl">
        <div className="flex items-center gap-2 mb-8 justify-center">
          <div className="h-10 w-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Rebow Affiliate Hub</span>
        </div>

        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold text-white mb-2">
            {isReset ? 'Recuperar senha' : isRegister ? 'Criar sua conta' : 'Acessar plataforma'}
          </h2>
          <p className="text-sm text-neutral-400">
            {isReset 
              ? 'Digite seu e-mail para receber um link de redefinição' 
              : isRegister 
                ? 'Insira suas credenciais para começar' 
                : 'Insira suas credenciais para gerenciar seus portais'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-500/30 flex items-start gap-2 text-red-400 text-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-6 p-4 rounded-xl bg-green-950/50 border border-green-500/30 flex items-start gap-2 text-green-400 text-sm">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 h-5 w-5 text-neutral-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@email.com"
                className="w-full pl-10 pr-4 py-3 bg-neutral-900/60 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          {!isReset && (
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 h-5 w-5 text-neutral-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-neutral-900/60 border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
          >
            {loading ? (
              <RefreshCw className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <span>{isReset ? 'Enviar Link' : isRegister ? 'Registrar' : 'Entrar'}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-neutral-900 text-center text-sm space-y-2">
          {!isReset && (
            <p className="text-neutral-400">
              {isRegister ? 'Já possui uma conta?' : 'Novo por aqui?'} &nbsp;
              <button
                onClick={() => {
                  setIsRegister(!isRegister)
                  setError(null)
                  setMessage(null)
                }}
                className="text-blue-500 hover:underline font-semibold"
              >
                {isRegister ? 'Fazer login' : 'Criar conta gratuitamente'}
              </button>
            </p>
          )}

          <p>
            <button
              onClick={() => {
                setIsReset(!isReset)
                setIsRegister(false)
                setError(null)
                setMessage(null)
              }}
              className="text-neutral-500 hover:text-neutral-300 hover:underline"
            >
              {isReset ? 'Voltar para login' : 'Esqueceu sua senha?'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
