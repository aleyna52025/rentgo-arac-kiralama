import {
  approveBranchReservation, deliverBranchReservation, listManagerReservations, rejectBranchReservation,
  returnBranchReservation,
} from '../../api/manager'
import ReservationBoard from '../../components/panel/ReservationBoard'
import { useAuth } from '../../hooks/useAuth'

const ACTIONS = {
  approve: approveBranchReservation,
  reject: rejectBranchReservation,
  deliver: deliverBranchReservation,
  ret: returnBranchReservation,
}

export default function ManagerReservations() {
  const { user } = useAuth()
  return (
    <ReservationBoard
      title="Rezervasyonlar"
      seoTitle="Şube Rezervasyonları"
      description="Şubenizden alınan veya şubenize iade edilecek rezervasyonlar. Durumu buradan ilerletebilirsiniz."
      queryKey={['manager']}
      fetchList={listManagerReservations}
      actions={ACTIONS}
      highlightBranchId={user?.branch?.id}
    />
  )
}
