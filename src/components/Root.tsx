import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { TourPanel } from './Tour'
import { MiniLive } from '../features/MiniLive'
import { HostLiveLayer } from '../features/HostLiveLayer'

/** Wraps both the public site and the app, so the demo tour follows the visitor everywhere. */
export function Root() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <Outlet />
      <MiniLive />
      <HostLiveLayer surface="web" />
      <TourPanel />
    </>
  )
}
