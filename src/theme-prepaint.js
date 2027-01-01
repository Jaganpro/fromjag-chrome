(function () {
  const applyStored = () => {
    const qp = new URLSearchParams(window.location.search).get('theme');
    const forced = qp === 'light' || qp === 'dark' ? qp : null;
    const saved = forced || localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    delete document.documentElement.dataset.terroir;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', saved === 'dark' ? '#182334' : '#f9f5eb');
  };
  applyStored();
  document.addEventListener('astro:after-swap', applyStored);
})();
