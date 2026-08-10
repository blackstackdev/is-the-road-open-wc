import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { Brand } from './Brand'

const links = [
  ['/', 'Road status'], ['/cape-town/road-closures-this-weekend', 'This weekend'], ['/planned', 'Planned'], ['/history', 'History'], ['/agent', 'Agent activity'],
]

export const Header = () => {
  const [open, setOpen] = useState(false)
  return <header className="site-header"><div className="header-inner"><Brand /><button className="menu-button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="main-nav" aria-label={open ? 'Close navigation' : 'Open navigation'}>{open ? <X /> : <Menu />}</button><nav id="main-nav" className={open ? 'main-nav open' : 'main-nav'} aria-label="Primary">{links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}>{label}</NavLink>)}<NavLink to="/methodology">How we verify</NavLink></nav></div></header>
}
