import { useEffect, useState } from 'react'

type Theme = 'dark' | 'light'

const themeKey = 'majillo.theme'

function readTheme(): Theme {
  const storedTheme = window.localStorage.getItem(themeKey)
  return storedTheme === 'light' ? 'light' : 'dark'
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => {
    const initialTheme = readTheme()
    document.documentElement.dataset.theme = initialTheme
    return initialTheme
  })

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(themeKey, theme)
  }, [theme])

  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label={`Activar modo ${nextTheme === 'dark' ? 'oscuro' : 'claro'}`}
      title={`Activar modo ${nextTheme === 'dark' ? 'oscuro' : 'claro'}`}
      onClick={() => setTheme(nextTheme)}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
    </button>
  )
}
