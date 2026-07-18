import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Clock, Calendar as CalendarIcon, Tag, User, Trash, Plus, Square, CheckSquare, MessageSquare, Send, Camera, Check } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/LoadingSkeleton'
import { Input } from '@/components/ui/Input'

interface Task {
  id: string
  title: string
  description: string | null
  status: 'todo' | 'in_progress' | 'done'
  priority: 'low' | 'medium' | 'high'
  due_date: string | null
  category: string | null
  evidence_image_url: string | null
  created_at: string
}

interface Subtask {
  id: string
  title: string
  is_done: boolean
}

interface Comment {
  id: string
  content: string
  created_at: string
  user_id: string
  profiles: {
    full_name: string | null
  } | null
}

export function TaskDetail() {
  const { householdId, taskId } = useParams<{ householdId: string, taskId: string }>()
  const navigate = useNavigate()
  
  const [task, setTask] = useState<Task | null>(null)
  const [loading, setLoading] = useState(true)

  const [subtasks, setSubtasks] = useState<Subtask[]>([])
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [comments, setComments] = useState<Comment[]>([])
  const [newCommentContent, setNewCommentContent] = useState('')
  const [subtaskLoading, setSubtaskLoading] = useState(false)
  const [commentSaving, setCommentSaving] = useState(false)
  const [evidenceUploading, setEvidenceUploading] = useState(false)
  const [assignees, setAssignees] = useState<{ user_id: string; profiles: { full_name: string | null; avatar_url: string | null } | null }[]>([])

  // Fetch initial task, subtasks, and comments
  useEffect(() => {
    async function fetchTaskDetails() {
      if (!taskId) return
      
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('id', taskId)
        .single()

      if (!error && data) {
        setTask(data as Task)
      }

      // Fetch subtasks
      const { data: subtaskData } = await supabase
        .from('subtasks')
        .select('id, title, is_done')
        .eq('task_id', taskId)
        .order('created_at', { ascending: true })

      if (subtaskData) setSubtasks(subtaskData as Subtask[])

      // Fetch comments
      const { data: commentData } = await supabase
        .from('comments')
        .select(`
          id,
          content,
          created_at,
          user_id,
          profiles (
            full_name
          )
        `)
        .eq('task_id', taskId)
        .order('created_at', { ascending: true })

      if (commentData) setComments(commentData as unknown as Comment[])

      // Fetch assignees
      const { data: assigneesData } = await supabase
        .from('task_assignees')
        .select(`
          user_id,
          profiles (
            full_name,
            avatar_url
          )
        `)
        .eq('task_id', taskId)

      if (assigneesData) {
        setAssignees(assigneesData as any)
      }

      setLoading(false)
    }

    fetchTaskDetails()
  }, [taskId])

  // Realtime subscription setup
  useEffect(() => {
    if (!taskId) return

    // Subscribe to comments
    const commentsChannel = supabase
      .channel(`comments-${taskId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'comments',
          filter: `task_id=eq.${taskId}`
        },
        async (payload) => {
          // Fetch user profile name for new comment
          const { data: commentWithProfile } = await supabase
            .from('comments')
            .select(`
              id,
              content,
              created_at,
              user_id,
              profiles (
                full_name
              )
            `)
            .eq('id', payload.new.id)
            .single()

          if (commentWithProfile) {
            setComments(prev => {
              if (prev.some(c => c.id === commentWithProfile.id)) return prev
              return [...prev, commentWithProfile as unknown as Comment]
            })
          }
        }
      )
      .subscribe()

    // Subscribe to subtasks
    const subtasksChannel = supabase
      .channel(`subtasks-${taskId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subtasks',
          filter: `task_id=eq.${taskId}`
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setSubtasks(prev => {
              if (prev.some(s => s.id === payload.new.id)) return prev
              return [...prev, payload.new as Subtask]
            })
          } else if (payload.eventType === 'UPDATE') {
            setSubtasks(prev => prev.map(s => s.id === payload.new.id ? (payload.new as Subtask) : s))
          } else if (payload.eventType === 'DELETE') {
            setSubtasks(prev => prev.filter(s => s.id !== payload.old.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(commentsChannel)
      supabase.removeChannel(subtasksChannel)
    }
  }, [taskId])

  const handleDelete = async () => {
    if (!task) return
    const confirmed = window.confirm("คุณแน่ใจหรือไม่ว่าต้องการลบงานนี้?")
    if (confirmed) {
      await supabase.from('tasks').delete().eq('id', task.id)
      navigate(`/h/${householdId}/tasks`)
    }
  }

  const handleEvidenceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !taskId) return
    const file = e.target.files[0]
    setEvidenceUploading(true)
    
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${taskId}-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('task_attachments')
        .upload(filePath, file, { upsert: true })

      if (uploadError) {
        throw uploadError
      }

      const { data } = supabase.storage
        .from('task_attachments')
        .getPublicUrl(filePath)

      const publicUrl = data.publicUrl

      // Update task in database
      const { error: updateError } = await supabase
        .from('tasks')
        .update({ evidence_image_url: publicUrl })
        .eq('id', taskId)

      if (updateError) {
        throw updateError
      }

      // Update state
      setTask(prev => prev ? { ...prev, evidence_image_url: publicUrl } : null)
    } catch (err: any) {
      alert(err.message || 'เกิดข้อผิดพลาดในการอัปโหลดหลักฐาน')
    } finally {
      setEvidenceUploading(false)
    }
  }

  const handleRemoveEvidence = async () => {
    if (!taskId) return
    const confirmed = window.confirm("คุณต้องการลบรูปภาพหลักฐานความสำเร็จนี้ใช่หรือไม่?")
    if (!confirmed) return
    
    try {
      const { error: updateError } = await supabase
        .from('tasks')
        .update({ evidence_image_url: null })
        .eq('id', taskId)

      if (updateError) {
        throw updateError
      }

      setTask(prev => prev ? { ...prev, evidence_image_url: null } : null)
    } catch (err: any) {
      alert(err.message || 'เกิดข้อผิดพลาดในการลบรูปภาพหลักฐาน')
    }
  }

  const handleMarkAsDone = async () => {
    if (!taskId) return
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: 'done' })
        .eq('id', taskId)

      if (error) throw error

      setTask(prev => prev ? { ...prev, status: 'done' } : null)
    } catch (err: any) {
      alert(err.message || 'เกิดข้อผิดพลาดในการเปลี่ยนสถานะงาน')
    }
  }

  // Toggle subtask checked status
  const handleToggleSubtask = async (subtaskId: string, currentIsDone: boolean) => {
    if (task?.status === 'done') return
    setSubtasks(prev => prev.map(s => s.id === subtaskId ? { ...s, is_done: !currentIsDone } : s))

    const { error } = await supabase
      .from('subtasks')
      .update({ is_done: !currentIsDone })
      .eq('id', subtaskId)

    if (error) {
      setSubtasks(prev => prev.map(s => s.id === subtaskId ? { ...s, is_done: currentIsDone } : s))
    }
  }

  // Add subtask
  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (task?.status === 'done') return
    if (!newSubtaskTitle.trim() || !taskId) return
    setSubtaskLoading(true)

    const { data, error } = await supabase
      .from('subtasks')
      .insert({
        task_id: taskId,
        title: newSubtaskTitle.trim(),
        is_done: false
      })
      .select('id, title, is_done')
      .single()

    if (!error && data) {
      setSubtasks(prev => [...prev, data as Subtask])
      setNewSubtaskTitle('')
    }
    setSubtaskLoading(false)
  }

  // Delete subtask
  const handleDeleteSubtask = async (subtaskId: string) => {
    if (task?.status === 'done') return
    const { error } = await supabase
      .from('subtasks')
      .delete()
      .eq('id', subtaskId)

    if (!error) {
      setSubtasks(prev => prev.filter(s => s.id !== subtaskId))
    }
  }

  // Add comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    const { data: { session } } = await supabase.auth.getSession()
    if (!newCommentContent.trim() || !taskId || !session) return
    setCommentSaving(true)

    const { data, error } = await supabase
      .from('comments')
      .insert({
        task_id: taskId,
        user_id: session.user.id,
        content: newCommentContent.trim()
      })
      .select(`
        id,
        content,
        created_at,
        user_id,
        profiles (
          full_name
        )
      `)
      .single()

    if (!error && data) {
      setComments(prev => [...prev, data as unknown as Comment])
      setNewCommentContent('')
    }
    setCommentSaving(false)
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (!task) {
    return (
      <div className="text-center p-12">
        <h2 className="text-2xl font-bold mb-4">ไม่พบข้อมูลงานนี้</h2>
        <Button asChild>
          <Link to={`/h/${householdId}/tasks`}>กลับไปที่หน้างานทั้งหมด</Link>
        </Button>
      </div>
    )
  }

  const translateStatus = (status: string) => {
    switch (status) {
      case 'todo': return 'ต้องทำ'
      case 'in_progress': return 'กำลังดำเนินการ'
      case 'done': return 'เสร็จสิ้น'
      default: return status
    }
  }

  const translatePriority = (priority: string) => {
    switch (priority) {
      case 'low': return 'ต่ำ'
      case 'medium': return 'ปานกลาง'
      case 'high': return 'สูง'
      default: return priority
    }
  }

  const completedSubtasks = subtasks.filter(s => s.is_done).length
  const progressPercent = subtasks.length > 0 ? Math.round((completedSubtasks / subtasks.length) * 100) : 0

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" asChild className="-ml-2 mr-2">
            <Link to={`/h/${householdId}/tasks`}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">{task.title}</h1>
        </div>
        <div className="flex space-x-2">
          {task.status !== 'done' && (
            <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={handleMarkAsDone}>
              <Check className="h-4 w-4 mr-2" />
              ทำเสร็จแล้ว
            </Button>
          )}
          {task.status !== 'done' && (
            <Button variant="outline" asChild>
              <Link to={`/h/${householdId}/tasks/${task.id}/edit`}>แก้ไข</Link>
            </Button>
          )}
          <Button variant="destructive" onClick={handleDelete}>
            <Trash className="h-4 w-4 mr-2" />
            ลบงาน
          </Button>
        </div>
      </div>

      {/* Details Card */}
      <Card className="border-2 shadow-sm">
        <CardHeader>
          <CardTitle className="font-bold">รายละเอียดงาน</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {task.description && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">คำอธิบายงาน</h3>
              <p className="whitespace-pre-wrap">{task.description}</p>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="flex items-center text-sm font-medium text-muted-foreground mb-1">
                <Tag className="h-4 w-4 mr-1" />
                สถานะ
              </div>
              <p className="font-medium">{translateStatus(task.status)}</p>
            </div>
            
            <div>
              <div className="flex items-center text-sm font-medium text-muted-foreground mb-1">
                <Clock className="h-4 w-4 mr-1" />
                ระดับความสำคัญ
              </div>
              <p className={`font-medium ${task.priority === 'high' ? 'text-destructive font-bold' : ''}`}>
                {translatePriority(task.priority)}
              </p>
            </div>

            <div>
              <div className="flex items-center text-sm font-medium text-muted-foreground mb-1">
                <CalendarIcon className="h-4 w-4 mr-1" />
                กำหนดส่ง
              </div>
              <p className="font-medium">
                {task.due_date ? new Date(task.due_date).toLocaleDateString('th-TH') : 'ไม่มีกำหนดส่ง'}
              </p>
            </div>
            
            <div>
              <div className="flex items-center text-sm font-medium text-muted-foreground mb-1">
                <User className="h-4 w-4 mr-1" />
                หมวดหมู่
              </div>
              <p className="font-medium capitalize">{task.category || 'ไม่มี'}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-2 flex items-center">
              <User className="h-4 w-4 mr-1 text-indigo-500" />
              <span>ผู้รับผิดชอบงาน</span>
            </h3>
            {assignees.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">ไม่มีผู้รับผิดชอบสำหรับงานชิ้นนี้</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {assignees.map(a => {
                  const profileObj = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles
                  return (
                    <div key={a.user_id} className="inline-flex items-center space-x-2 bg-indigo-50 dark:bg-indigo-900/40 border border-indigo-100 dark:border-indigo-800/60 rounded-full px-3 py-1 text-sm font-medium text-indigo-800 dark:text-indigo-200">
                      <div className="h-6 w-6 rounded-full overflow-hidden border-2 border-indigo-200 dark:border-indigo-700 bg-indigo-100 dark:bg-indigo-800 flex items-center justify-center shrink-0">
                        {profileObj?.avatar_url ? (
                          <img src={profileObj.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300">{(profileObj?.full_name || 'ม').charAt(0)}</span>
                        )}
                      </div>
                      <span className="text-indigo-800 dark:text-indigo-200 font-semibold">{profileObj?.full_name || 'สมาชิกทั่วไป'}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Evidence Image Section (Only shown when task is done) */}
      {task.status === 'done' && (
        <Card className="border-2 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center space-x-2">
              <Camera className="h-5 w-5 text-green-600" />
              <span>หลักฐานความสำเร็จ (Evidence Photo)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {task.evidence_image_url ? (
              <div className="space-y-3">
                <div className="relative max-w-md mx-auto rounded-lg overflow-hidden border-2 border-slate-200 shadow-sm max-h-[300px]">
                  <img src={task.evidence_image_url} alt="Evidence Photo" className="w-full h-full object-contain mx-auto" />
                </div>
                <div className="flex justify-center">
                  <Button variant="destructive" size="sm" onClick={handleRemoveEvidence}>
                    <Trash className="h-4 w-4 mr-1.5" />
                    ลบหลักฐานความสำเร็จ
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg bg-muted/20">
                <Camera className="h-10 w-10 text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground mb-3">ยังไม่มีการแนบรูปภาพหลักฐานยืนยันความสำเร็จ</p>
                <label 
                  htmlFor="evidence-file-upload" 
                  className="inline-flex h-9 items-center justify-center rounded-md bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer shadow-sm animate-pulse"
                >
                  {evidenceUploading ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปภาพผลงาน'}
                </label>
                <input
                  id="evidence-file-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleEvidenceUpload}
                  disabled={evidenceUploading}
                  className="hidden"
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Subtasks Section */}
      <Card className="border-2 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-bold flex items-center justify-between">
            <span>รายการย่อย (Subtasks)</span>
            <span className="text-xs text-muted-foreground font-normal">
              เสร็จสิ้น {completedSubtasks}/{subtasks.length} รายการ ({progressPercent}%)
            </span>
          </CardTitle>
          {subtasks.length > 0 && (
            <div className="w-full bg-secondary h-2 rounded-full overflow-hidden mt-2">
              <div
                className="bg-primary h-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Subtask list */}
          {subtasks.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">ไม่มีงานย่อยในงานบ้านชิ้นนี้</p>
          ) : (
            <div className="divide-y divide-border border rounded-lg overflow-hidden bg-card">
              {subtasks.map(subtask => (
                <div key={subtask.id} className="flex items-center justify-between p-3 hover:bg-muted/30 transition-colors">
                  <div
                    className={`flex items-center space-x-3 flex-1 ${task.status === 'done' ? 'cursor-default opacity-85' : 'cursor-pointer'}`}
                    onClick={() => {
                      if (task.status !== 'done') {
                        handleToggleSubtask(subtask.id, subtask.is_done)
                      }
                    }}
                  >
                    {subtask.is_done ? (
                      <CheckSquare className={`h-5 w-5 ${task.status === 'done' ? 'text-slate-400 dark:text-slate-600' : 'text-primary'}`} />
                    ) : (
                      <Square className="h-5 w-5 text-muted-foreground" />
                    )}
                    <span className={`text-sm ${subtask.is_done ? 'line-through text-muted-foreground' : ''}`}>
                      {subtask.title}
                    </span>
                  </div>
                  {task.status !== 'done' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/15 h-8 w-8 p-0"
                      onClick={() => handleDeleteSubtask(subtask.id)}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Form to add subtask */}
          {task.status !== 'done' && (
            <form onSubmit={handleAddSubtask} className="flex space-x-2">
              <Input
                type="text"
                placeholder="เพิ่มรายการย่อยใหม่..."
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                disabled={subtaskLoading}
              />
              <Button type="submit" disabled={subtaskLoading || !newSubtaskTitle.trim()}>
                <Plus className="h-4 w-4 mr-1" />
                เพิ่ม
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Comments Section */}
      <Card className="border-2 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-bold flex items-center space-x-2">
            <MessageSquare className="h-5 w-5" />
            <span>ความคิดเห็นในบ้าน (Comments)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Comments list */}
          {comments.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">ไม่มีความคิดเห็นร่วมกันในขณะนี้ พิมพ์พูดคุยด้านล่างเลย!</p>
          ) : (
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
              {comments.map(comment => (
                <div key={comment.id} className="flex items-start space-x-3 p-3 border rounded-lg bg-muted/20">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-primary">
                        {comment.profiles?.full_name || 'ไม่ระบุชื่อสมาชิก'}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(comment.created_at).toLocaleString('th-TH')}
                      </span>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{comment.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Form to post comment */}
          <form onSubmit={handleAddComment} className="flex space-x-2 items-end pt-2">
            <textarea
              className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="เขียนความคิดเห็นของคุณ..."
              value={newCommentContent}
              onChange={(e) => setNewCommentContent(e.target.value)}
              disabled={commentSaving}
            />
            <Button type="submit" size="icon" className="h-10 w-10 shrink-0" disabled={commentSaving || !newCommentContent.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
