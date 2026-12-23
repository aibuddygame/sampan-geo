(() => {
  const assets = new URL('./', document.currentScript.src)
  const home = 'https://www.sampan.ai/'
  const routes = [
    { id: 'ambassador', url: 'https://ambassador.sampan.ai/', en: 'Corporate AI Ambassador', zh: '企業 AI 大使' },
    { id: 'aeo', url: 'https://aeo.sampan.ai/', en: 'SEO / GEO / AEO', zh: 'SEO / GEO / AEO' },
    { id: 'video', url: home + '#platform', en: 'Video Studio', zh: '影片工作室' },
    { id: 'transformation', url: home + '#solutions', en: 'AI Transformation', zh: '企業 AI 轉型' },
    { id: 'solutions', url: home + '#solutions', en: 'All Solutions', zh: '全部方案' },
  ]

  function icon(paths, size, className = '') {
    return '<svg class="' + className + '" aria-hidden="true" width="' + size +
      '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
      paths + '</svg>'
  }

  function brand() {
    return '<a class="sampan-brand" href="' + home + '" aria-label="SAMPAN.ai">' +
      '<img src="' + new URL('icon.svg', assets).href + '" alt="" width="31" height="31">' +
      '<span>SAMPAN<span>.ai</span></span></a>'
  }

  function storedLocale() {
    try {
      return localStorage.getItem('sampan-shell-locale')
    } catch {
      return null
    }
  }

  function saveLocale(locale) {
    try {
      localStorage.setItem('sampan-shell-locale', locale)
    } catch {
      // The shell can still switch languages when storage is unavailable.
    }
  }

  const header = document.querySelector('sampan-site-header')
  const footer = document.querySelector('sampan-site-footer')
  if (!header || !footer) return
  const service = header.dataset.service
  const savedLocale = storedLocale()
  let locale = ['en', 'zh'].includes(savedLocale) ? savedLocale : (header.dataset.locale === 'en' ? 'en' : 'zh')

  const tr = (en, zh) => locale === 'zh' ? zh : en
  function render() {
    header.lang = footer.lang = tr('en', 'zh-Hant-HK')
    const navigation = routes.map(({ id, url, en, zh }) => {
      const local = header.hasAttribute('data-preview') && (id === 'ambassador' || id === 'aeo')
      return '<a href="' + (local ? id + '.html' : url) + '"' +
        (id === service ? ' aria-current="page"' : '') +
        (id === 'ambassador' ? ' class="sampan-flagship"' : '') + '>' + tr(en, zh) + '</a>'
    }).join('')
    header.innerHTML = '<header class="sampan-header"><div class="sampan-shell-width sampan-header-inner">' +
      brand() +
      '<nav id="sampan-primary-navigation" class="sampan-nav" aria-label="' + tr('Main navigation', '主導覽') + '">' + navigation + '</nav>' +
      '<div class="sampan-actions"><a class="sampan-demo" href="' + home + '">' + tr('Book a demo', '預約示範') +
      icon('<path d="M7 7h10v10M7 17 17 7"/>', 17, 'sampan-demo-arrow') + '</a>' +
      '<button type="button" class="sampan-language" role="switch" aria-checked="' + (locale === 'zh') + '" aria-label="' +
      tr('Switch to Traditional Chinese', '語言切換 — 切換至英文') + '">' +
      icon('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>', 14) +
      '<span lang="en">EN</span><span lang="zh-Hant-HK">繁中</span></button>' +
      '<button type="button" class="sampan-menu" aria-label="' + tr('Open menu', '開啟選單') +
      '" aria-controls="sampan-primary-navigation" aria-expanded="false">' +
      icon('<path d="M4 5h16M4 12h16M4 19h16"/>', 22) + '</button></div></div></header>'

    footer.innerHTML = '<footer class="sampan-footer"><div class="sampan-shell-width sampan-footer-inner">' +
      '<div class="sampan-footer-brand">' + brand() + '<p>© ' + new Date().getFullYear() +
      tr(' Sampan AI. All rights reserved.', ' Sampan AI. 版權所有。') + '</p></div>' +
      '<a class="sampan-credit" href="https://vxreal.com/" target="_blank" rel="noopener noreferrer">' +
      '<span>' + tr('Powered by', '技術支援') + '</span><img src="' + new URL('vxreal-logo.png', assets).href +
      '" alt="VX Real" width="101" height="24"></a></div></footer>'
  }

  function setMenu(open) {
    const menu = header.querySelector('.sampan-menu')
    menu.setAttribute('aria-expanded', String(open))
    menu.setAttribute('aria-label', open ? tr('Close menu', '關閉選單') : tr('Open menu', '開啟選單'))
    menu.innerHTML = icon(open ? '<path d="m6 6 12 12M18 6 6 18"/>' : '<path d="M4 5h16M4 12h16M4 19h16"/>', 22)
    header.querySelector('.sampan-nav').dataset.open = String(open)
  }

  render()

  header.addEventListener('click', event => {
    const menu = event.target.closest('.sampan-menu')
    if (menu) {
      const open = menu.getAttribute('aria-expanded') === 'false'
      setMenu(open)
      if (open) header.querySelector('.sampan-nav a').focus()
    } else if (event.target.closest('.sampan-language')) {
      const menuOpen = header.querySelector('.sampan-menu').getAttribute('aria-expanded') === 'true'
      locale = tr('zh', 'en')
      saveLocale(locale)
      render()
      setMenu(menuOpen)
      header.querySelector('.sampan-language').focus()
      header.dispatchEvent(new CustomEvent('sampan-locale-change', {
        bubbles: true, detail: { locale: header.lang },
      }))
    } else if (event.target.closest('.sampan-demo')) {
      const useHomepage = header.dispatchEvent(new CustomEvent('sampan-book-demo', {
        bubbles: true, cancelable: true, detail: { locale: header.lang },
      }))
      if (!useHomepage) event.preventDefault()
    } else if (event.target.closest('.sampan-nav a')) {
      setMenu(false)
    }
  })

  header.addEventListener('keydown', event => {
    const menu = header.querySelector('.sampan-menu')
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false)
      menu.focus()
    }
  })
})()
