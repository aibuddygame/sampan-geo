const exampleUrl = document.getElementById('mcp-example-url')
const copyButton = document.getElementById('mcp-copy')
const status = document.getElementById('mcp-copy-status')

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(exampleUrl.value)
    status.textContent = copyButton.dataset.copied
  } catch {
    exampleUrl.focus()
    exampleUrl.select()
    status.textContent = copyButton.dataset.selected
  }
})
