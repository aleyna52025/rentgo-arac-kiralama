export function toPhotoForm(fields = {}, photos = []) {
  const body = new FormData()
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null) body.append(k, v)
  })
  photos.forEach((file) => body.append('photos', file))
  return body
}
