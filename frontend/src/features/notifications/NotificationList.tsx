/** D7 — unread notifications with a link and "Mark as read". */
import { Link } from 'react-router-dom'
import type { NotificationRow } from '@contract/database.types'
import { isSafeInternalPath } from '@/features/auth/roleHome'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate } from '@/lib/format'
import { useMarkNotificationRead, useMyNotifications } from './useNotifications'

/** Shows nothing when there is nothing unread. */
export function NotificationList({ limit = 5 }: { limit?: number }) {
  const { data = [] } = useMyNotifications()
  const markRead = useMarkNotificationRead()
  const unread = data.filter((n: NotificationRow) => !n.read_at).slice(0, limit)
  if (unread.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Notifications</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border">
          {unread.map((n) => (
            <li key={n.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-semibold">
                  {n.link && isSafeInternalPath(n.link) ? (
                    <Link to={n.link} className="text-primary underline-offset-4 hover:underline">
                      {n.title}
                    </Link>
                  ) : (
                    n.title
                  )}
                </p>
                {n.body && <p className="text-muted-foreground">{n.body}</p>}
                <p className="text-helper text-muted-foreground">{formatDate(n.created_at)}</p>
              </div>
              <Button variant="outline" size="sm" aria-label={`Mark "${n.title}" as read`} onClick={() => markRead.mutate(n.id)}>
                Mark as read
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
