import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabaseClient'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/LoadingSkeleton'
import { BarChart3, TrendingUp, CheckCircle, Clock, AlertTriangle, Users, Trophy, Download, Printer } from 'lucide-react'

interface TaskWithAssignees {
  id: string
  status: 'todo' | 'in_progress' | 'done'
  priority: 'low' | 'medium' | 'high'
  task_assignees: {
    user_id: string
  }[]
}

interface MemberInfo {
  user_id: string
  profiles: {
    full_name: string | null
    avatar_url: string | null
    points: number | null
  } | null
}

interface MemberStat {
  userId: string
  name: string
  avatarUrl: string | null
  assignedCount: number
  completedCount: number
  successRate: number
  points: number
}

export function ReportsPage() {
  const { householdId } = useParams<{ householdId: string }>()
  const [loading, setLoading] = useState(true)
  
  const [stats, setStats] = useState({
    total: 0,
    done: 0,
    todo: 0,
    inProgress: 0,
    completionRate: 0,
    highPriorityCount: 0,
    mediumPriorityCount: 0,
    lowPriorityCount: 0
  })

  const [memberStats, setMemberStats] = useState<MemberStat[]>([])

  const handleExportCSV = () => {
    if (!memberStats.length) return
    
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF"
    csvContent += "อันดับ,ชื่อสมาชิก,งานที่ได้รับมอบหมาย,งานที่ทำเสร็จ,อัตราความสำเร็จ (%),คะแนนสะสม\n"
    
    const sortedMembers = [...memberStats].sort((a, b) => b.points - a.points)
    
    sortedMembers.forEach((m, index) => {
      csvContent += `${index + 1},"${m.name}",${m.assignedCount},${m.completedCount},${m.successRate},${m.points}\n`
    })
    
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `รายงาน_งานบ้าน_ผู้นำคะแนน_${householdId}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  useEffect(() => {
    async function fetchReportsData() {
      if (!householdId) return
      setLoading(true)

      // 1. Fetch all tasks in the household with their assignees
      const { data: tasksData, error: tasksError } = await supabase
        .from('tasks')
        .select(`
          id,
          status,
          priority,
          task_assignees (
            user_id
          )
        `)
        .eq('household_id', householdId)

      // 2. Fetch household members
      const { data: membersData, error: membersError } = await supabase
        .from('household_members')
        .select(`
          user_id,
          profiles (
            full_name,
            avatar_url,
            points
          )
        `)
        .eq('household_id', householdId)

      if (!tasksError && !membersError && tasksData && membersData) {
        const tasks = tasksData as unknown as TaskWithAssignees[]
        const members = membersData as unknown as MemberInfo[]

        // Compute general stats
        const total = tasks.length
        const done = tasks.filter(t => t.status === 'done').length
        const todo = tasks.filter(t => t.status === 'todo').length
        const inProgress = tasks.filter(t => t.status === 'in_progress').length
        const completionRate = total > 0 ? Math.round((done / total) * 100) : 0

        const highPriorityCount = tasks.filter(t => t.priority === 'high').length
        const mediumPriorityCount = tasks.filter(t => t.priority === 'medium').length
        const lowPriorityCount = tasks.filter(t => t.priority === 'low').length

        setStats({
          total,
          done,
          todo,
          inProgress,
          completionRate,
          highPriorityCount,
          mediumPriorityCount,
          lowPriorityCount
        })

        // Compute member breakdown
        const computedMembers: MemberStat[] = members.map(m => {
          const mTasks = tasks.filter(t => Array.isArray(t.task_assignees) && t.task_assignees.some(ta => ta.user_id === m.user_id))
          const assignedCount = mTasks.length
          const completedCount = mTasks.filter(t => t.status === 'done').length
          const successRate = assignedCount > 0 ? Math.round((completedCount / assignedCount) * 100) : 0

          const profileObj = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles

          return {
            userId: m.user_id,
            name: profileObj?.full_name || 'สมาชิกทั่วไป',
            avatarUrl: profileObj?.avatar_url,
            assignedCount,
            completedCount,
            successRate,
            points: profileObj?.points || 0
          }
        })

        // Sort members by completed count descending
        computedMembers.sort((a, b) => b.completedCount - a.completedCount)
        setMemberStats(computedMembers)
      }
      setLoading(false)
    }

    fetchReportsData()
  }, [householdId])

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-10 w-1/4" />
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-[300px]" />
          <Skeleton className="h-[300px]" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:mb-6">
        <div className="flex items-center space-x-2">
          <BarChart3 className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">รายงานและสถิติ</h1>
        </div>
        <div className="flex space-x-2 print:hidden">
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="h-4 w-4 mr-1.5" />
            ส่งออก Excel (CSV)
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" />
            พิมพ์ / เซฟ PDF
          </Button>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-2 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">งานทั้งหมดในบ้าน</p>
                <h3 className="text-2xl font-bold mt-1">{stats.total}</h3>
              </div>
              <div className="p-3 bg-muted rounded-xl">
                <Clock className="h-6 w-6 text-muted-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">เสร็จสิ้นแล้ว</p>
                <h3 className="text-2xl font-bold text-green-600 mt-1">{stats.done}</h3>
              </div>
              <div className="p-3 bg-green-500/10 rounded-xl">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">อัตราความสำเร็จ</p>
                <h3 className="text-2xl font-bold text-primary mt-1">{stats.completionRate}%</h3>
              </div>
              <div className="p-3 bg-primary/10 rounded-xl">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-2 shadow-xs">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">กำลังทำ / ค้างคา</p>
                <h3 className="text-2xl font-bold text-amber-600 mt-1">{stats.todo + stats.inProgress}</h3>
              </div>
              <div className="p-3 bg-amber-500/10 rounded-xl">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Member Performance breakdown */}
        <Card className="border-2 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-bold flex items-center space-x-2">
              <Users className="h-5 w-5 text-indigo-500" />
              <span>ผลงานของสมาชิกในบ้าน</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {memberStats.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-12">ไม่มีสมาชิกในบ้าน</p>
            ) : (
              <div className="space-y-4">
                {memberStats.map(member => (
                  <div key={member.userId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm font-medium">
                      <div className="flex items-center space-x-2.5">
                        <div className="h-8 w-8 rounded-full overflow-hidden border bg-muted flex items-center justify-center">
                          {member.avatarUrl ? (
                            <img src={member.avatarUrl} alt={member.name} className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-muted-foreground">{member.name.charAt(0)}</span>
                          )}
                        </div>
                        <span className="font-bold text-foreground">{member.name}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        เสร็จ {member.completedCount} / มอบหมาย {member.assignedCount} งาน
                      </span>
                    </div>
                    {/* Visual Bar Chart */}
                    <div className="relative w-full bg-secondary h-4 rounded-full overflow-hidden flex items-center">
                      <div
                        className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${member.assignedCount > 0 ? (member.completedCount / member.assignedCount) * 100 : 0}%` }}
                      ></div>
                      <span className="absolute right-3 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                        {member.successRate}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Priority breakdown */}
        <Card className="border-2 shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-bold">ระดับความสำคัญของงานทั้งหมด</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col justify-center space-y-6 min-h-[220px]">
            {stats.total === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-12">ไม่มีรายการงานบ้านในบ้านหลังนี้</p>
            ) : (
              <div className="space-y-4">
                {/* High Priority Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-destructive font-bold">งานระดับวิกฤต / ความสำคัญสูง (High)</span>
                    <span>{stats.highPriorityCount} งาน</span>
                  </div>
                  <div className="w-full bg-secondary h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-destructive h-full transition-all duration-500"
                      style={{ width: `${(stats.highPriorityCount / stats.total) * 100}%` }}
                    ></div>
                  </div>
                </div>

                {/* Medium Priority Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-amber-600 font-bold">งานความสำคัญปานกลาง (Medium)</span>
                    <span>{stats.mediumPriorityCount} งาน</span>
                  </div>
                  <div className="w-full bg-secondary h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-500 h-full transition-all duration-500"
                      style={{ width: `${(stats.mediumPriorityCount / stats.total) * 100}%` }}
                    ></div>
                  </div>
                </div>

                {/* Low Priority Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-green-600 font-bold">งานทั่วไป / ความสำคัญต่ำ (Low)</span>
                    <span>{stats.lowPriorityCount} งาน</span>
                  </div>
                  <div className="w-full bg-secondary h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-green-500 h-full transition-all duration-500"
                      style={{ width: `${(stats.lowPriorityCount / stats.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard Section */}
      <Card className="border-2 shadow-lg bg-linear-to-br from-indigo-50/10 via-background to-amber-50/10 dark:from-indigo-950/5 dark:to-amber-950/5">
        <CardHeader>
          <CardTitle className="text-xl font-black flex items-center space-x-2">
            <Trophy className="h-6 w-6 text-amber-500 animate-pulse" />
            <span>อันดับสมาชิกผู้ทำงานสูงสุดในบ้าน (Leaderboard)</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {memberStats.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">ไม่มีข้อมูลคะแนนของสมาชิก</p>
          ) : (
            <div className="space-y-4">
              {[...memberStats]
                .sort((a, b) => b.points - a.points)
                .map((member, index) => {
                  let medalColor = ""
                  let medalIcon = ""

                  if (index === 0) {
                    medalColor = "bg-amber-100 text-amber-600 border-amber-300 dark:bg-amber-950/40 dark:text-amber-400"
                    medalIcon = "🥇"
                  } else if (index === 1) {
                    medalColor = "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-900/40 dark:text-slate-400"
                    medalIcon = "🥈"
                  } else if (index === 2) {
                    medalColor = "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/20 dark:text-amber-500"
                    medalIcon = "🥉"
                  } else {
                    medalColor = "bg-muted text-muted-foreground"
                    medalIcon = `#${index + 1}`
                  }

                  return (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between p-3.5 border-2 rounded-xl bg-card hover:shadow-xs transition-all"
                    >
                      <div className="flex items-center space-x-4">
                        <span className={`h-8 w-8 rounded-full border flex items-center justify-center font-bold text-sm shadow-inner ${medalColor}`}>
                          {medalIcon}
                        </span>
                        <div className="h-10 w-10 rounded-full overflow-hidden border bg-muted flex items-center justify-center">
                          {member.avatarUrl ? (
                            <img src={member.avatarUrl} alt={member.name} className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-muted-foreground">{member.name.charAt(0)}</span>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">ทำเสร็จทั้งหมด {member.completedCount} งาน</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xl font-black text-primary">{member.points}</span>
                        <span className="text-[10px] font-bold text-muted-foreground ml-1">คะแนน</span>
                      </div>
                    </div>
                  )
                })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
