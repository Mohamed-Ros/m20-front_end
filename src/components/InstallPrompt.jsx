import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

// Shows an "install app" banner when the browser says the site can be installed (Android/Chrome/Edge).
export default function InstallPrompt() {
  const { lang } = useLanguage()
  const [deferred, setDeferred] = useState(null)

  useEffect(() => {
    let dismissed = false
    try { dismissed = localStorage.getItem('m20_pwa_dismissed') === '1' } catch { /* ignore */ }
    if (dismissed || window.matchMedia('(display-mode: standalone)').matches) return
    const onPrompt = (e) => { e.preventDefault(); setDeferred(e) }
    const onInstalled = () => setDeferred(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!deferred) return null

  const close = () => {
    try { localStorage.setItem('m20_pwa_dismissed', '1') } catch { /* ignore */ }
    setDeferred(null)
  }
  const install = async () => {
    deferred.prompt()
    await deferred.userChoice
    setDeferred(null)
  }

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 z-[60] flex items-center gap-3 rounded-xl bg-[#174F43] text-white px-4 py-3 shadow-xl">
      <Download size={18} />
      <span className="text-sm flex-1">{lang === 'ar' ? 'ثبّت تطبيق M20 على شاشتك الرئيسية' : 'Install the M20 app on your home screen'}</span>
      <button onClick={install} className="text-xs font-semibold bg-white text-[#174F43] rounded-lg px-3 py-1.5">
        {lang === 'ar' ? 'تثبيت' : 'Install'}
      </button>
      <button onClick={close} aria-label="close" className="opacity-70 hover:opacity-100"><X size={16} /></button>
    </div>
  )
}
