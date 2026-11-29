// Where a live of the group is opened. Catalogue lives have an id; a real room is `host-CODE`.
export const liveHref = (id: string): string => (id.startsWith('host-') ? `/app/room/${id.slice(5)}?auto=1` : `/app/live/${id}`)
export const isRoomLive = (id: string): boolean => id.startsWith('host-')
