import { useRouteError } from 'react-router-dom'
import { Container, ErrorState } from '../../components/ui'
import { tx } from '../../i18n'

export default function RouteError() {
  const error = useRouteError()
  if (import.meta.env.DEV) console.error(error)
  return (
    <Container className="py-20">
      <ErrorState
        title={tx('Sayfa yüklenirken bir sorun oluştu')}
        message={tx('Beklenmeyen bir hata oluştu. Sayfayı yenilemeyi deneyin; sorun sürerse daha sonra tekrar deneyin.')}
        onRetry={() => window.location.reload()}
      />
    </Container>
  )
}
