import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/LoadingSkeleton'

interface HouseholdMember {
  user_id: string
  profiles: {
    full_name: string | null
    avatar_url: string | null
  } | null
}

export function EditTask() {
  const { householdId, taskId } = useParams<{ householdId: string, taskId: string }>()
  const navigate = useNavigate()
  
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [status, setStatus] = useState<'todo' | 'in_progress' | 'done'>('todo')
  const [dueDate, setDueDate] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrenceRule, setRecurrenceRule] = useState<'daily' | 'weekly' | 'monthly'>('daily')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [isDoneTask, setIsDoneTask] = useState(false)
  const [members, setMembers] = useState<HouseholdMember[]>([])
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([])

  useEffect(() => {
    async function fetchTaskAndMembers() {
      if (!taskId || !householdId) return
      setLoading(true)
      
      // Fetch task details
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', taskId)
        .single()

      if (!error && data) {
        if (data.status === 'done') {
          setIsDoneTask(true)
          setLoading(false)
          return
        }
        setTitle(data.title)
        setDescription(data.description || '')
        setPriority(data.priority)
        setStatus(data.status)
        setIsRecurring(data.is_recurring)
        setRecurrenceRule(data.recurrence_rule || 'daily')
        if (data.due_date) {
          setDueDate(new Date(data.due_date).toISOString().split('T')[0])
        }
      }

      // Fetch household members
      const { data: membersData } = await supabase
        .from('household_members')
        .select(`
          user_id,
          profiles (
            full_name,
            avatar_url
          )
        `)
        .eq('household_id', householdId)

      if (membersData) {
        setMembers(membersData as unknown as HouseholdMember[])
      }

      // Fetch current task assignees
      const { data: currentAssignees } = await supabase
        .from('task_assignees')
        .select('user_id')
        .eq('task_id', taskId)

      if (currentAssignees) {
        setSelectedAssignees(currentAssignees.map(a => a.user_id))
      }

      setLoading(false)
    }

    fetchTaskAndMembers()
  }, [taskId, householdId])

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!taskId || !householdId) return
    
    setSaving(true)
    setError(null)

    const { error: updateError } = await supabase
      .from('tasks')
      .update({
        title,
        description: description || null,
        priority,
        status,
        due_date: dueDate || null,
        is_recurring: isRecurring,
        recurrence_rule: isRecurring ? recurrenceRule : null,
      })
      .eq('id', taskId)

    if (updateError) {
      setError(updateError.message)
      setSaving(false)
    } else {
      // Delete existing assignees
      await supabase
        .from('task_assignees')
        .delete()
        .eq('task_id', taskId)

      // Insert new assignees
      if (selectedAssignees.length > 0) {
        const assigneesPayload = selectedAssignees.map(userId => ({
          task_id: taskId,
          user_id: userId
        }))
        const { error: assignError } = await supabase
          .from('task_assignees')
          .insert(assigneesPayload)

        if (assignError) {
          setError(assignError.message)
          setSaving(false)
          return
        }
      }

      navigate(`/h/${householdId}/tasks/${taskId}`)
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    )
  }

  if (isDoneTask) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" asChild className="-ml-2 mr-2">
            <Link to={`/h/${householdId}/tasks/${taskId}`}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">แก้ไขงานบ้าน</h1>
        </div>

        <Card className="border-destructive/50 bg-destructive/5 dark:bg-destructive/10">
          <CardContent className="pt-6 text-center py-10 space-y-4">
            <p className="text-destructive font-semibold">งานที่มีสถานะ "เสร็จสิ้น" ไม่สามารถแก้ไขรายละเอียดได้ คุณสามารถทำได้เฉพาะการลบงานนี้เท่านั้น</p>
            <div className="flex justify-center space-x-2">
              <Button variant="outline" asChild>
                <Link to={`/h/${householdId}/tasks/${taskId}`}>กลับไปหน้ารายละเอียด</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center">
        <Button variant="ghost" size="icon" asChild className="-ml-2 mr-2">
          <Link to={`/h/${householdId}/tasks/${taskId}`}>
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">แก้ไขงานบ้าน</h1>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleUpdate} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">ชื่องานบ้าน</label>
              <Input 
                placeholder="เช่น ล้างจาน, กวาดบ้าน, ทิ้งขยะ" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">รายละเอียดงาน (ระบุหรือไม่ระบุก็ได้)</label>
              <textarea 
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="อธิบายรายละเอียดขั้นตอนของงานเพิ่มเติม..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">สถานะ</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 capitalize"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                >
                  <option value="todo">ต้องทำ</option>
                  <option value="in_progress">กำลังดำเนินการ</option>
                  <option value="done">เสร็จสิ้น</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">ระดับความสำคัญ</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                >
                  <option value="low">ต่ำ</option>
                  <option value="medium">ปานกลาง</option>
                  <option value="high">สูง</option>
                </select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">กำหนดส่งงาน</label>
                <Input 
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">ผู้รับผิดชอบงาน (เลือกได้หลายคน)</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 border rounded-md max-h-[160px] overflow-y-auto bg-slate-50/50 dark:bg-slate-950/20">
                {members.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-2">ไม่มีสมาชิกในบ้านให้ระบุ</p>
                ) : (
                  members.map(member => {
                    const profileObj = Array.isArray(member.profiles) ? member.profiles[0] : member.profiles
                    const isChecked = selectedAssignees.includes(member.user_id)
                    
                    return (
                      <label key={member.user_id} className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900/50 cursor-pointer">
                        <input 
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            setSelectedAssignees(prev => 
                              isChecked ? prev.filter(id => id !== member.user_id) : [...prev, member.user_id]
                            )
                          }}
                          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <div className="h-6 w-6 rounded-full overflow-hidden border bg-muted flex items-center justify-center shrink-0">
                          {profileObj?.avatar_url ? (
                            <img src={profileObj.avatar_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-bold text-muted-foreground">{(profileObj?.full_name || 'ม').charAt(0)}</span>
                          )}
                        </div>
                        <span className="text-sm font-medium text-foreground truncate">{profileObj?.full_name || 'สมาชิกทั่วไป'}</span>
                      </label>
                    )
                  })
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2 py-2">
              <input
                type="checkbox"
                id="isRecurring"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="isRecurring" className="text-sm font-medium leading-none cursor-pointer">
                ตั้งเป็นงานประจำ (ทำซ้ำอัตโนมัติเมื่อทำเสร็จ)
              </label>
            </div>

            {isRecurring && (
              <div className="space-y-2">
                <label className="text-sm font-medium leading-none">ความถี่ในการทำซ้ำ</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={recurrenceRule}
                  onChange={(e) => setRecurrenceRule(e.target.value as any)}
                >
                  <option value="daily">ทุกวัน (Daily)</option>
                  <option value="weekly">ทุกสัปดาห์ (Weekly)</option>
                  <option value="monthly">ทุกเดือน (Monthly)</option>
                </select>
              </div>
            )}

            <div className="pt-4 flex justify-end space-x-2">
              <Button type="button" variant="outline" asChild>
                <Link to={`/h/${householdId}/tasks/${taskId}`}>ยกเลิก</Link>
              </Button>
              <Button type="submit" disabled={saving || !title.trim()}>
                {saving ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
