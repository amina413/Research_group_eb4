/**
 * Manage users — /admin/users (E2 see all users, A6 change a user's role).
 * Admins can't change their own role (R-X4).
 */
import { useState } from 'react'
import type { ProfileRow, UserRole } from '@contract/database.types'
import { LoadError, Loading } from '@/components/shared/QueryState'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentProfile } from '@/features/auth/useCurrentProfile'
import { useProfiles, useUpdateUserRole } from '@/features/admin/useUsers'
import { formatDate } from '@/lib/format'

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'participant', label: 'Participant' },
  { value: 'researcher', label: 'Researcher' },
  { value: 'admin', label: 'Admin' },
]
const roleLabel = (role: UserRole) => ROLES.find((r) => r.value === role)?.label ?? role

type Filter = 'all' | UserRole

function RoleCell({ user, isMe }: { user: ProfileRow; isMe: boolean }) {
  const update = useUpdateUserRole()
  if (isMe) return <span>{roleLabel(user.role)} (you)</span>
  return (
    <div className="flex flex-col gap-1">
      <Select
        value={user.role}
        disabled={update.isPending}
        onValueChange={(role) => update.mutate({ userId: user.id, role: role as UserRole })}
      >
        <SelectTrigger aria-label={`Role for ${user.full_name}`} className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {ROLES.map((r) => (
            <SelectItem key={r.value} value={r.value}>
              {r.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {update.isError && (
        <span role="alert" className="text-helper text-destructive">
          Couldn't change the role.
        </span>
      )}
    </div>
  )
}

export default function AdminUsersPage() {
  const { data: me } = useCurrentProfile()
  const { data, isPending, isError, refetch } = useProfiles()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const q = search.trim().toLowerCase()
  const shown = (data ?? []).filter(
    (u) => (filter === 'all' || u.role === filter) && (!q || u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)),
  )

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-hero font-semibold">Manage users</h1>
      <Alert>
        <AlertDescription>Changing a role changes what that person can see and do straight away. You can't change your own role.</AlertDescription>
      </Alert>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-full flex-col gap-2 sm:w-80">
          <Label htmlFor="user-search">Search by name or email</Label>
          <Input id="user-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="max-w-full overflow-x-auto">
          <TabsList aria-label="Filter by role">
            <TabsTrigger value="all">All</TabsTrigger>
            {ROLES.map((r) => (
              <TabsTrigger key={r.value} value={r.value}>
                {r.label}s
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {isPending && <Loading label="Loading users…" />}
      {isError && <LoadError message="We couldn't load the users." onRetry={() => void refetch()} />}
      {data && (
        <>
          <p className="text-muted-foreground" aria-live="polite">
            Showing {shown.length} of {data.length} users
          </p>
          {shown.length > 0 && (
            <Card className="py-0">
              <CardContent className="px-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead>Role</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shown.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-semibold">{u.full_name}</TableCell>
                        <TableCell>{u.email}</TableCell>
                        <TableCell>{formatDate(u.created_at)}</TableCell>
                        <TableCell>
                          <RoleCell user={u} isMe={u.id === me?.id} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
