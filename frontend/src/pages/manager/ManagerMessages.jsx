import { listManagerMessages, replyManagerMessage } from '../../api/manager'
import MessageInbox from '../../components/panel/MessageInbox'

export default function ManagerMessages() {
  return (
    <MessageInbox
      title="Mesajlar"
      seoTitle="Şube Mesajları"
      description="Müşterilerin şubenize yazdığı mesajlar. Yanıtınız müşterinin hesabında görünür."
      queryKey={['manager']}
      fetchList={({ branch: _branch, ...params }) => listManagerMessages(params)}
      reply={replyManagerMessage}
    />
  )
}
