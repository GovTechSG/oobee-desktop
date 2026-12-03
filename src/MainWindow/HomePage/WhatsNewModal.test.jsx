// Release notes come from the remote catalog, so malformed HTML must not crash the home page.
//   CI=true DISABLE_ESLINT_PLUGIN=true npx react-scripts test --watchAll=false src/MainWindow/HomePage/WhatsNewModal
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { I18nProvider } from '../../i18n'
import WhatsNewModal from './WhatsNewModal'

// I18nProvider loads the locale asynchronously before rendering children.
const showNotes = async (releaseNotes) => {
  render(
    <I18nProvider>
      <WhatsNewModal
        showModal
        setShowModal={() => {}}
        version="1.0.0"
        releaseNotes={`<h3 id="whats-new">What's New</h3>${releaseNotes}`}
      />
    </I18nProvider>
  )
  return screen.findAllByRole('heading', { level: 4 })
}

test('renders well-formed sections with text, safe links and inline formatting', async () => {
  const headings = await showNotes(
    '<h4>Features</h4><ul><li>New <strong>bold</strong> <a href="https://example.com">link</a></li></ul>' +
      '<h4>Fixes</h4><ul><li><code>x</code> fixed</li></ul>'
  )
  expect(headings.map((h) => h.textContent)).toEqual(['Features', 'Fixes'])
  expect(screen.getByText('bold').tagName).toBe('STRONG')
  expect(screen.getByRole('link', { name: /link/ })).toHaveAttribute('href', 'https://example.com')
  expect(screen.getByText('x').tagName).toBe('CODE')
})

test('a comment node inside a list item is dropped instead of crashing', async () => {
  await showNotes('<h4>a</h4><ul><li>keep<!--x--></li></ul>')
  expect(screen.getByRole('listitem').innerHTML).toBe('keep')
})

test('more <h4> headings than <ul> lists does not crash', async () => {
  const headings = await showNotes('<h4>a</h4><ul><li>one</li></ul><h4>b</h4><h4>c</h4>')
  expect(headings).toHaveLength(1)
  expect(screen.getByRole('listitem')).toHaveTextContent('one')
})

test('non-allowlisted elements inside a list item are dropped', async () => {
  await showNotes('<h4>a</h4><ul><li>ok<iframe src="https://evil"></iframe><svg><script>1</script></svg></li></ul>')
  expect(screen.getByRole('listitem').innerHTML).toBe('ok')
})
