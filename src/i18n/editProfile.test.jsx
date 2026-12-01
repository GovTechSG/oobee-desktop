// Render tests: edit profile.
//   CI=true DISABLE_ESLINT_PLUGIN=true npx react-scripts test --watchAll=false src/i18n
import '@testing-library/jest-dom'
import { screen, fireEvent, act } from '@testing-library/react'
import EditUserDetailsModal from '../MainWindow/HomePage/EditUserDetailsModal'
import { setupServices, renderWithI18n } from './testUtils/helpers'

const renderModal = (props = {}) =>
  renderWithI18n(
    <EditUserDetailsModal
      id="edit-details-modal"
      formID="edit-details-form"
      showModal={true}
      initialName="Taro Yamada"
      initialEmail="taro@example.jp"
      setShowEditDataModal={() => {}}
      setUserData={() => {}}
      {...props}
    />
  )

test('profile editing works in Japanese', async () => {
  setupServices({ language: 'ja' })
  renderModal()
  await screen.findByLabelText('氏名')
  fireEvent.change(screen.getByLabelText('氏名'), { target: { value: 'Updated Name' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: '更新' }))
  })
  expect(window.services.editUserData).toHaveBeenCalledWith({ name: 'Updated Name', email: 'taro@example.jp' })
})

test('update stays disabled until the profile changes', async () => {
  setupServices({ language: 'en' })
  renderModal()
  await screen.findByText('Edit your profile')
  expect(screen.getByRole('button', { name: 'Update' })).toBeDisabled()
  fireEvent.change(screen.getByLabelText('Work Email'), { target: { value: 'taro@example.com' } })
  expect(screen.getByRole('button', { name: 'Update' })).toBeEnabled()
})
