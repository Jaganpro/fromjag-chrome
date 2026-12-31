(function () {
  const applyStored = () => {
    const qp = new URLSearchParams(window.location.search).get('theme');
    const forced = qp === 'light' || qp === 'dark' ? qp : null;
    const saved = forced || localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    delete document.documentElement.dataset.terroir;
  };
  applyStored();
  document.addEventListener('astro:after-swap', applyStored);
})();
