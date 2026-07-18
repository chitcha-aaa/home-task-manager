import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabaseClient'
import { useAuthStore } from '@/store/useAuthStore'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/LoadingSkeleton'
import { Bell, Clock, AlertTriangle, MessageSquare, Check, UserPlus, Trash2 } from 'lucide-react'

interface Notification {
  id: string
  type: 'assigned' | 'due_soon' | 'overdue' | 'comment'
  is_read: boolean
  created_at: string
  task_id: string | null
  tasks: {
    title: string
    household_id: string
  } | null
}

export function NotificationsPage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    async function initPage() {
      // 1. Trigger database checks for overdue/due_soon tasks
      try {
        await supabase.rpc('check_and_generate_due_notifications', { user_uuid: user.id })
      } catch (e) {
        console.error('Error generating notifications:', e)
      }

      // 2. Fetch list first (so user sees gray = unread state)
      const { data, error } = await supabase
        .from('notifications')
        .select(`
          id,
          type,
          is_read,
          created_at,
          task_id,
          tasks (
            title,
            household_id
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (!error && data) {
        setNotifications(data as unknown as Notification[])
      }
      setLoading(false)

      // 3. After 1.5s, mark all as read — user can see which were unread first, then they turn white
      setTimeout(async () => {
        const { error: markErr } = await supabase
          .from('notifications')
          .update({ is_read: true })
          .eq('user_id', user.id)
          .eq('is_read', false)

        if (!markErr) {
          setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
        }
      }, 1500)
    }

    initPage()

    // 4. Realtime — re-fetch when new notifications arrive
    const channel = supabase
      .channel(`page-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        async () => {
          const { data } = await supabase
            .from('notifications')
            .select(`
              id,
              type,
              is_read,
              created_at,
              task_id,
              tasks (
                title,
                household_id
              )
            `)
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

          if (data) setNotifications(data as unknown as Notification[])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user])

  const handleMarkAllRead = async () => {
    if (!user || notifications.length === 0) return
    const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id)
    if (unreadIds.length === 0) return
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    await supabase.from('notifications').update({ is_read: true }).in('id', unreadIds)
  }

  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.is_read) {
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, is_read: true } : n))
      await supabase.from('notifications').update({ is_read: true }).eq('id', notif.id)
    }
    if (notif.task_id && notif.tasks?.household_id) {
      navigate(`/h/${notif.tasks.household_id}/tasks/${notif.task_id}`)
    }
  }

  const handleDeleteNotification = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation() // Prevent navigation to task details on click
    const confirmed = window.confirm("คุณต้องการลบการแจ้งเตือนนี้ใช่หรือไม่?")
    if (!confirmed) return

    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id)

    if (!error) {
      setNotifications(prev => prev.filter(n => n.id !== id))
    } else {
      alert("เกิดข้อผิดพลาดในการลบการแจ้งเตือน")
    }
  }

  const getNotificationDetails = (type: string, taskTitle: string) => {
    switch (type) {
      case 'assigned':
        return {
          icon: <UserPlus className="h-5 w-5 text-blue-500" />,
          title: 'ได้รับมอบหมายงานใหม่',
          description: `คุณได้รับมอบหมายให้รับผิดชอบงานบ้าน "${taskTitle}"`,
        }
      case 'comment':
        return {
          icon: <MessageSquare className="h-5 w-5 text-indigo-500" />,
          title: 'มีความคิดเห็นใหม่',
          description: `มีการแสดงความคิดเห็นใหม่ในงานบ้าน "${taskTitle}"`,
        }
      case 'due_soon':
        return {
          icon: <Clock className="h-5 w-5 text-amber-500" />,
          title: 'งานใกล้ครบกำหนดส่ง',
          description: `งานบ้าน "${taskTitle}" ใกล้ครบกำหนดส่ง (ภายใน 24 ชั่วโมง)`,
        }
      case 'overdue':
        return {
          icon: <AlertTriangle className="h-5 w-5 text-destructive" />,
          title: 'งานเกินกำหนดส่ง',
          description: `งานบ้าน "${taskTitle}" เกินกว่าวันที่กำหนดส่งแล้ว!`,
        }
      default:
        return {
          icon: <Bell className="h-5 w-5 text-muted-foreground" />,
          title: 'การแจ้งเตือนใหม่',
          description: `ความเคลื่อนไหวในงาน "${taskTitle}"`,
        }
    }
  }

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    )
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Bell className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">การแจ้งเตือน</h1>
          {unreadCount > 0 && (
            <span className="inline-flex items-center justify-center h-6 min-w-6 rounded-full bg-primary text-primary-foreground text-xs font-bold px-1.5">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
            <Check className="h-4 w-4 mr-1.5" />
            อ่านแล้วทั้งหมด
          </Button>
        )}
      </div>

      {/* List */}
      {notifications.length === 0 ? (
        <Card className="border-2 shadow-sm">
          <CardContent className="text-center py-16 text-muted-foreground">
            <Bell className="h-16 w-16 mx-auto text-muted-foreground/20 mb-4" />
            <p className="text-lg font-medium">ไม่มีรายการแจ้งเตือน</p>
            <p className="text-sm mt-1">เมื่อคุณได้รับมอบหมายงานหรือความคืบหน้า งานจะแจ้งเตือนที่นี่</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map(notif => {
            const details = getNotificationDetails(notif.type, notif.tasks?.title || 'งานบ้านนี้ถูกลบแล้ว')
            return (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className={`p-4 border rounded-xl transition-all duration-500 cursor-pointer flex items-start space-x-4 ${
                  notif.is_read
                    ? 'bg-card border-border hover:bg-muted/30'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 shadow-sm'
                }`}
              >
                {/* Icon */}
                <div className={`p-2 rounded-lg border shadow-xs shrink-0 ${notif.is_read ? 'bg-card' : 'bg-white dark:bg-slate-700'}`}>
                  {details.icon}
                </div>

                {/* Content */}
                <div className="flex-1 space-y-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className={`text-sm truncate ${notif.is_read ? 'font-medium text-muted-foreground' : 'font-bold text-foreground'}`}>
                      {details.title}
                    </h4>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">
                      {new Date(notif.created_at).toLocaleString('th-TH')}
                    </span>
                  </div>
                  <p className={`text-xs ${notif.is_read ? 'text-muted-foreground' : 'text-foreground/80'}`}>
                    {details.description}
                  </p>
                </div>

                {/* Action panel (unread indicator & delete button) */}
                <div className="shrink-0 flex items-center space-x-2">
                  {!notif.is_read && (
                    <span className="block h-2.5 w-2.5 rounded-full bg-blue-500 shadow-sm shadow-blue-400/50" />
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                    title="ลบการแจ้งเตือน"
                    onClick={(e) => handleDeleteNotification(e, notif.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
