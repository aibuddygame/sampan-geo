document.addEventListener('click', event => {
  const replay = event.target.closest('[data-preview-replay]')
  if (!replay) return
  const stepper = replay.closest('[data-answertrace-steps]')
  const steps = [...stepper.querySelectorAll('input[type="radio"]')]
  replay.disabled = true
  steps[0].checked = true
  let timer
  let current = 0
  function stop() {
    clearTimeout(timer)
    replay.disabled = false
    stepper.removeEventListener('change', stop)
  }
  function advance() {
    current += 1
    steps[current].checked = true
    if (current === steps.length - 1) stop()
    else timer = setTimeout(advance, 1800)
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    steps.at(-1).checked = true
    stop()
  } else {
    stepper.addEventListener('change', stop)
    timer = setTimeout(advance, 1800)
  }
})
