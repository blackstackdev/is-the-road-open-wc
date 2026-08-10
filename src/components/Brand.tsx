import { Link } from 'react-router-dom'

export const RouteShield = ({ route = 'WC\n001', className = '' }: { route?: string; className?: string }) => {
  const [top, bottom] = route.includes('\n') ? route.split('\n') : ['', route]
  const lengthClass = bottom.length > 6 ? 'route-xlong' : bottom.length > 4 ? 'route-long' : ''
  return <span className={`route-shield ${lengthClass} ${className}`} aria-hidden="true"><span>{top}</span><strong>{bottom}</strong></span>
}

export const Brand = () => <Link to="/" className="brand" aria-label="Is The Road Open? Western Cape home"><RouteShield /><span><strong>Is The Road Open?</strong><small>Western Cape</small></span></Link>
