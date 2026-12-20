import { useParams } from 'react-router-dom'
import { useStore } from '../store/useStore'

export function useTrip() {
    const { tripId } = useParams()
    const trip = useStore((s) => s.trips[tripId])
    const user = useStore((s) => s.user)
    const me = trip?.members.find((m) => m.userId === user?.id)
    return { trip, me, user, isOrganizer: !!me && trip.organizerId === me.id }
}