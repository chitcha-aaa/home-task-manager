import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '@/lib/supabaseClient'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/LoadingSkeleton'
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock } from 'lucide-react'

interface Task {
  id: string
  title: string
  status: 'todo' | 'in_progress' | 'done'
  priority: 'low' | 'medium' | 'high'
  due_date: string | null
}

const WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']
const MONTHS_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
]

export function CalendarPage() {
  const { householdId } = useParams<{ householdId: string }>()
  const [tasks, setTasks] = useState<Task[]>([])
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)
  const [loading, setLoading] = useState(true)

  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth()

  // Helper to format date in local YYYY-MM-DD
  const formatLocalDate = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // Fetch tasks for the current month (and padding months)
  useEffect(() => {
    async function fetchMonthTasks() {
      if (!householdId) return
      setLoading(true)

      // Query from start of previous month to end of next month to cover all visible calendar grid days
      const startOfQuery = formatLocalDate(new Date(currentYear, currentMonth - 1, 1))
      const endOfQuery = formatLocalDate(new Date(currentYear, currentMonth + 2, 0))

      const { data, error } = await supabase
        .from('tasks')
        .select('id, title, status, priority, due_date')
        .eq('household_id', householdId)
        .gte('due_date', `${startOfQuery}T00:00:00Z`)
        .lte('due_date', `${endOfQuery}T23:59:59Z`)

      if (!error && data) {
        setTasks(data as Task[])
      }
      setLoading(false)
    }

    fetchMonthTasks()
  }, [householdId, currentDate, currentYear, currentMonth])

  // Calendar calculations
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay()
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate()

  const prevMonthTotalDays = new Date(currentYear, currentMonth, 0).getDate()

  const calendarDays: { date: Date; isCurrentMonth: boolean }[] = []

  // Prepend previous month's days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    calendarDays.push({
      date: new Date(currentYear, currentMonth - 1, prevMonthTotalDays - i),
      isCurrentMonth: false
    })
  }

  // Current month's days
  for (let i = 1; i <= totalDays; i++) {
    calendarDays.push({
      date: new Date(currentYear, currentMonth, i),
      isCurrentMonth: true
    })
  }

  // Append next month's days to make grid complete (multiple of 7)
  const remaining = 42 - calendarDays.length
  for (let i = 1; i <= remaining; i++) {
    calendarDays.push({
      date: new Date(currentYear, currentMonth + 1, i),
      isCurrentMonth: false
    })
  }

  const prevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1))
    setSelectedDate(null)
  }

  const nextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1))
    setSelectedDate(null)
  }

  // Get tasks due on a specific day comparing year, month, and date parts safely
  const getTasksForDay = (date: Date) => {
    return tasks.filter(t => {
      if (!t.due_date) return false
      const d = new Date(t.due_date)
      return (
        d.getFullYear() === date.getFullYear() &&
        d.getMonth() === date.getMonth() &&
        d.getDate() === date.getDate()
      )
    })
  }

  const selectedDayTasks = selectedDate ? getTasksForDay(selectedDate) : []

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-[560px] w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <CalendarIcon className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight">ปฏิทินงานบ้าน</h1>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="icon" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-lg font-bold min-w-[140px] text-center">
            {MONTHS_TH[currentMonth]} {currentYear + 543}
          </span>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Monthly Grid */}
        <Card className="md:col-span-2 overflow-hidden border-2 shadow-md">
          <CardContent className="p-0">
            {/* Weekdays header */}
            <div className="grid grid-cols-7 border-b bg-muted/30">
              {WEEKDAYS.map((day, idx) => (
                <div key={idx} className="py-3 text-center text-sm font-semibold text-muted-foreground">
                  {day}
                </div>
              ))}
            </div>
            {/* Days grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-border border-b border-r bg-card">
              {calendarDays.map((day, index) => {
                const dayTasks = getTasksForDay(day.date)
                const isSelected = selectedDate && day.date.toDateString() === selectedDate.toDateString()
                const isToday = new Date().toDateString() === day.date.toDateString()

                return (
                  <div
                    key={index}
                    onClick={() => setSelectedDate(day.date)}
                    className={`min-h-[100px] p-2 flex flex-col justify-between cursor-pointer transition-colors hover:bg-muted/40 relative ${
                      day.isCurrentMonth ? 'text-foreground' : 'text-muted-foreground bg-muted/10'
                    } ${isSelected ? 'bg-primary/5 hover:bg-primary/10' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm font-medium flex items-center justify-center h-6 w-6 rounded-full ${
                        isToday ? 'bg-primary text-primary-foreground font-bold' : ''
                      } ${isSelected && !isToday ? 'border border-primary text-primary' : ''}`}>
                        {day.date.getDate()}
                      </span>
                      {dayTasks.length > 0 && (
                        <span className="h-2 w-2 rounded-full bg-indigo-600"></span>
                      )}
                    </div>
                    {/* Task list preview in cell */}
                    <div className="flex-1 space-y-1 overflow-hidden mt-1 max-h-[64px]">
                      {dayTasks.slice(0, 2).map(task => (
                        <div
                          key={task.id}
                          className={`text-[10px] px-1.5 py-0.5 rounded truncate font-medium ${
                            task.status === 'done'
                              ? 'bg-[#A2CB8B] text-[#5B7E3C]'
                              : task.priority === 'high'
                              ? 'bg-destructive/10 text-destructive'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {task.title}
                        </div>
                      ))}
                      {dayTasks.length > 2 && (
                        <div className="text-[9px] text-muted-foreground text-center font-bold">
                          +{dayTasks.length - 2} งานบ้าน
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Selected Date Details */}
        <Card className="border-2 shadow-md">
          <CardHeader>
            <CardTitle className="text-xl font-bold">
              {selectedDate ? (
                <>
                  งานในวันที่ {selectedDate.getDate()} {MONTHS_TH[selectedDate.getMonth()]} {selectedDate.getFullYear() + 543}
                </>
              ) : (
                'กรุณาเลือกวันที่'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedDate ? (
              <div className="text-center py-12 text-muted-foreground">
                <CalendarIcon className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                คลิกเลือกวันที่ในปฏิทินเพื่อดูรายละเอียดงานบ้านที่ครบกำหนด
              </div>
            ) : selectedDayTasks.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed p-4">
                ไม่มีงานบ้านที่ครบกำหนดส่งในวันนี้
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayTasks.map(task => (
                  <div
                    key={task.id}
                    className="p-3 border rounded-lg hover:shadow-sm transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <h4 className="font-bold text-sm line-clamp-2">{task.title}</h4>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          task.priority === 'high' ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground'
                        }`}>
                          {task.priority === 'high' ? 'สูง' : task.priority === 'medium' ? 'กลาง' : 'ต่ำ'}
                        </span>
                      </div>
                      <div className="flex items-center text-xs text-muted-foreground mt-2">
                        <Clock className="h-3.5 w-3.5 mr-1" />
                        สถานะ: {task.status === 'done' ? 'เสร็จสิ้น' : task.status === 'in_progress' ? 'กำลังดำเนินการ' : 'ต้องทำ'}
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="mt-3 w-full" asChild>
                      <Link to={`/h/${householdId}/tasks/${task.id}`}>ดูรายละเอียดงาน</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
