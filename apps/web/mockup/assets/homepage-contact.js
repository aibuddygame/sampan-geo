document.querySelectorAll('[data-home-contact]').forEach((form) => {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const lines = ['name', 'email', 'company', 'phone', 'message']
      .map((name) => {
        const value = data.get(name).trim();
        return value ? form.elements.namedItem(name).dataset.emailLabel + ': ' + value : '';
      })
      .filter(Boolean);
    const draft = form.action + '?subject=' + encodeURIComponent(form.dataset.emailSubject)
      + '&body=' + encodeURIComponent(lines.join('\n'));
    form.querySelector('[role="status"]').textContent = form.dataset.draftHelp;
    window.location.href = draft;
  });
});
