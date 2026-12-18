import { Helmet } from 'react-helmet-async'
import { APP_NAME } from '../../utils/constants'

export default function Seo({ title, description, noIndex = false }) {
  const full = title ? `${title} | ${APP_NAME}` : `${APP_NAME} | Online Araç Kiralama`
  return (
    <Helmet>
      <title>{full}</title>
      {description && <meta name="description" content={description} />}
      {description && <meta property="og:description" content={description} />}
      <meta property="og:title" content={full} />
      <meta property="og:type" content="website" />
      {noIndex && <meta name="robots" content="noindex" />}
    </Helmet>
  )
}
