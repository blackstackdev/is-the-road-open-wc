import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, ZoomControl } from 'react-leaflet'
import type { RoadNotice } from '../types'
import { StatusBadge } from './StatusBadge'

const color: Record<RoadNotice['status'], string> = { Open: '#238452', Partial: '#f4a900', Closed: '#c93d3d', Planned: '#2468b4' }
const escapeHtml = (value: string) => value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]!)
const markerIcon = (notice: RoadNotice, selected: boolean) => {
  const fontSize = notice.route.length > 6 ? '7px' : notice.route.length > 4 ? '9px' : '11px'
  return L.divIcon({ className: '', html: `<span class="map-marker ${selected ? 'selected' : ''}" style="--marker:${color[notice.status]}"><b style="font-size:${fontSize}">${escapeHtml(notice.route)}</b></span>`, iconSize: [44, 44], iconAnchor: [22, 40] })
}

export const MapPanel = ({ notices, selectedId, onSelect }: { notices: RoadNotice[]; selectedId?: string; onSelect: (notice: RoadNotice) => void }) => <div className="map-panel" aria-label="Interactive road-notice map">
  <MapContainer center={[-33.45, 20.45]} zoom={7} scrollWheelZoom={false} zoomControl={false}><ZoomControl position="topright" /><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />{notices.map((notice) => <Marker key={notice.id} position={notice.coordinates} icon={markerIcon(notice, selectedId === notice.id)} eventHandlers={{ click: () => onSelect(notice) }}><Popup><strong>{notice.route} {notice.road}</strong><br />{notice.segment}<br /><StatusBadge status={notice.status} /><br /><small>{notice.demo ? 'Demo fixture — not live advice' : 'Reviewed official-source report — pin may be approximate'}</small></Popup></Marker>)}</MapContainer>
  <div className="map-legend" aria-label="Map legend">{(['Closed', 'Partial', 'Open', 'Planned'] as const).map((status) => <span key={status}><i style={{ background: color[status] }} />{status}</span>)}<small>{notices.some((notice) => !notice.demo) ? 'Pins may use approximate area centroids.' : 'Markers are demo fixtures.'}</small></div>
</div>
