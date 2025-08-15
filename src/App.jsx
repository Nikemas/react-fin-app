import { useState } from 'react'
import FinSightApp from './components/FinSightApp.jsx'
import ThemeToggle from './components/ThemeToggle.jsx'

function App() {
  const [language, setLanguage] = useState(() => localStorage.getItem('language') || 'en')
  const [isFading, setIsFading] = useState(false)

  const toggleLanguage = () => {
    setIsFading(true)
    setTimeout(() => {
      setLanguage((l) => {
        const next = l === 'ru' ? 'en' : 'ru'
        localStorage.setItem('language', next)
        return next
      })
      requestAnimationFrame(() => setIsFading(false))
    }, 150)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <div className="max-w-6xl mx-auto flex justify-end gap-2 p-4">
        <ThemeToggle />
        <button
          onClick={toggleLanguage}
          className="px-3 py-2 border rounded border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors duration-300"
        >
          {language === 'ru' ? 'EN' : 'RU'}
        </button>
      </div>
      <div className={`transition-opacity duration-300 ${isFading ? 'opacity-0' : 'opacity-100'}`}>
        <FinSightApp language={language} />
      </div>
    </div>
  )
}

export default App
