import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import PhotoPicker from './PhotoPicker'

function Harness({ max = 2 }) {
  const [files, setFiles] = useState([])
  return <PhotoPicker label="Fotoğraflar" value={files} onChange={setFiles} max={max} />
}

describe('PhotoPicker', () => {
  it('görsel olmayan dosyayı reddeder, sınırı aşmaz', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(<Harness max={2} />)
    const input = screen.getByLabelText(/Fotoğraflar/)
    await user.upload(input, new File(['x'], 'belge.pdf', { type: 'application/pdf' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Yalnızca JPG, PNG veya WEBP')
    await user.upload(input, [1, 2, 3].map((i) => new File(['x'], `${i}.png`, { type: 'image/png' })))
    expect(screen.getAllByRole('img')).toHaveLength(2)
    expect(screen.getByRole('alert')).toHaveTextContent('En fazla 2 fotoğraf')
  })

  it('5 MB üstü dosyayı almaz', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const big = new File(['x'], 'buyuk.jpg', { type: 'image/jpeg' })
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 })
    await user.upload(screen.getByLabelText(/Fotoğraflar/), big)
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    expect(screen.getByRole('alert')).toHaveTextContent('5 MB')
  })
})
