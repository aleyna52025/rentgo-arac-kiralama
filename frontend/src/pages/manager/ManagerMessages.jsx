import { listManagerMessages, replyManagerMessage } from '../../api/manager'
import MessageInbox from '../../components/panel/MessageInbox'
import { tx } from '../../i18n'

export default function ManagerMessages() {
  return (
    <MessageInbox
      title={tx('Mesajlar')}
      seoTitle={tx('Şube Mesajları')}
      description={tx('Müşterilerin şubenize yazdığı mesajlar. Yanıtınız müşterinin hesabında görünür.')}
      queryKey={['manager']}
      fetchList={({ branch: _branch, ...params }) => listManagerMessages(params)}
      reply={replyManagerMessage}
    />
  )
}
