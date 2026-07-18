import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '@/lib/supabaseClient'
import { useHouseholdStore } from '@/store/useHouseholdStore'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { CheckCircle2, Circle, Clock, Trophy, Users, UserX } from 'lucide-react'
import { Skeleton } from '@/components/ui/LoadingSkeleton'
import { useAuthStore } from '@/store/useAuthStore'

interface Task {
  id: string
  title: string
  status: 'todo' | 'in_progress' | 'done'
  due_date: string | null
}

interface Member {
  user_id: string
  role: 'owner' | 'member'
  profiles: {
    full_name: string | null
    avatar_url: string | null
  } | null
}

export function DashboardPage() {
  const { householdId } = useParams<{ householdId: string }>()
  const { setCurrentHouseholdId } = useHouseholdStore()
  const { user, profile, fetchProfile } = useAuthStore()
  
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, done: 0, todo: 0 })
  const [members, setMembers] = useState<Member[]>([])
  const [ownerId, setOwnerId] = useState<string | null>(null)
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [householdName, setHouseholdName] = useState<string | null>(null)

  useEffect(() => {
    if (householdId) setCurrentHouseholdId(householdId)
  }, [householdId, setCurrentHouseholdId])

  useEffect(() => {
    async function fetchDashboardData() {
      if (!householdId) return

      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, status, due_date')
        .eq('household_id', householdId)
        .order('created_at', { ascending: false })
        .limit(5)

      if (!error && data) {
        setTasks(data)
      }

      // Fetch basic stats (in a real app, this might be an RPC or separate query)
      const { data: allTasks } = await supabase
        .from('tasks')
        .select('status')
        .eq('household_id', householdId)

      if (allTasks) {
        const done = allTasks.filter(t => t.status === 'done').length
        setStats({
          total: allTasks.length,
          done,
          todo: allTasks.length - done
        })
      }

      // Fetch household details for name, owner_id and invite_code
      const { data: hhData } = await supabase
        .from('households')
        .select('name, owner_id, invite_code')
        .eq('id', householdId)
        .single()

      if (hhData) {
        setHouseholdName(hhData.name)
        setOwnerId(hhData.owner_id)
        setInviteCode(hhData.invite_code)
      }

      // Fetch members
      const { data: membersData } = await supabase
        .from('household_members')
        .select(`
          user_id,
          role,
          profiles (
            full_name,
            avatar_url
          )
        `)
        .eq('household_id', householdId)

      if (membersData) {
        setMembers(membersData as unknown as Member[])
      }

      if (user) {
        await fetchProfile(user.id)
      }

      setLoading(false)
    }

    fetchDashboardData()
  }, [householdId, user, fetchProfile])

  const handleRemoveMember = async (userId: string, name: string) => {
    if (!householdId) return
    const confirmed = window.confirm(`ต้องการนำ "${name}" ออกจากบ้านนี้ใช่ไหม?`)
    if (!confirmed) return

    const { error } = await supabase
      .from('household_members')
      .delete()
      .eq('household_id', householdId)
      .eq('user_id', userId)

    if (!error) {
      // Remove from local state immediately for snappy UX
      setMembers(prev => prev.filter(m => m.user_id !== userId))
    } else {
      alert('เกิดข้อผิดพลาดในการนำสมาชิกออก กรุณาลองใหม่')
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">แดชบอร์ด</h1>
          {householdName && (
            <p className="text-sm text-muted-foreground mt-1">
              บ้านปัจจุบัน: <span className="font-semibold text-foreground">{householdName}</span>
            </p>
          )}
        </div>
        <Button asChild>
          <Link to={`/h/${householdId}/tasks/new`}>เพิ่มงานใหม่</Link>
        </Button>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">งานทั้งหมด</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">เสร็จสิ้นแล้ว</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.done}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">รอดำเนินการ</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{stats.todo}</div>
          </CardContent>
        </Card>
        <Card className="border-2 border-indigo-200/50 bg-indigo-50/20 dark:bg-indigo-950/10">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold text-indigo-700 dark:text-indigo-300">คะแนนสะสมของคุณ</CardTitle>
            <Trophy className="h-4 w-4 text-amber-500 animate-bounce" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
              {profile?.points || 0} แต้ม
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>งานล่าสุด</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">รายการงานล่าสุดในบ้านของคุณ</p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to={`/h/${householdId}/tasks`}>ดูทั้งหมด</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {tasks.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  ไม่พบรายการงาน เริ่มต้นสร้างงานใหม่กันเลย!
                </div>
              ) : (
                <div className="space-y-4">
                  {tasks.map(task => (
                    <div key={task.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                      <div className="flex items-center space-x-4">
                        {task.status === 'done' ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                        <div>
                          <p className="font-medium line-clamp-1">{task.title}</p>
                          {task.due_date && (
                            <div className="flex items-center text-xs text-muted-foreground mt-1">
                              <Clock className="h-3 w-3 mr-1" />
                              กำหนดส่ง: {new Date(task.due_date).toLocaleDateString('th-TH')}
                            </div>
                          )}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/h/${householdId}/tasks/${task.id}`}>รายละเอียด</Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="flex items-center space-x-2">
                  <Users className="h-5 w-5 text-indigo-500" />
                  <span>สมาชิกในบ้าน</span>
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">ผู้พักอาศัยร่วมกันในบ้านนี้</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {members.map(member => {
                  const profileObj = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles
                  const isOwner = member.user_id === ownerId || member.role === 'owner'

                  return (
                    <div key={member.user_id} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-800">
                      <div className="flex items-center space-x-3 truncate">
                        <div className="h-9 w-9 rounded-full overflow-hidden border bg-muted flex items-center justify-center shrink-0 shadow-inner">
                          {profileObj?.avatar_url ? (
                            <img src={profileObj.avatar_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-muted-foreground">{(profileObj?.full_name || 'ม').charAt(0)}</span>
                          )}
                        </div>
                        <div className="truncate">
                          <p className="font-semibold text-sm text-foreground truncate">{profileObj?.full_name || 'สมาชิกทั่วไป'}</p>
                          <p className="text-xs text-muted-foreground">ผู้ใช้งาน</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isOwner && (
                          <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400 border border-amber-500/20 shadow-sm">
                            เจ้าของบ้าน 👑
                          </span>
                        )}
                        {/* Show remove button only for owner viewing non-owner members */}
                        {user?.id === ownerId && !isOwner && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:bg-destructive/10 hover:text-destructive"
                            title="นำสมาชิกออกจากบ้าน"
                            onClick={() => handleRemoveMember(member.user_id, profileObj?.full_name || 'สมาชิกคนนี้')}
                          >
                            <UserX className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {inviteCode && user?.id === ownerId && (
                <div className="mt-4 pt-4 border-t border-dashed">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">รหัสคำเชิญเข้าร่วมบ้าน</p>
                  <div className="flex items-center justify-between p-2 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/50">
                    <span className="font-mono font-bold text-sm text-indigo-600 dark:text-indigo-400 select-all tracking-wider">{inviteCode}</span>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => {
                        navigator.clipboard.writeText(inviteCode)
                        alert("คัดลอกรหัสคำเชิญเรียบร้อยแล้ว!")
                      }}
                      className="h-8 px-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-bold text-xs"
                    >
                      คัดลอกรหัส
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
