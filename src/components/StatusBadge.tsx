import type { RoadStatus } from '../types'

export const StatusBadge = ({ status }: { status: RoadStatus }) => <span className={`status status-${status.toLowerCase()}`}><span aria-hidden="true" />{status}</span>
