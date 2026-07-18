import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Users, ArrowRight } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { useAuthStore } from '@/store/useAuthStore'
import { useHouseholdStore } from '@/store/useHouseholdStore'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/LoadingSkeleton'

interface Household {
  id: string
  name: string
  owner_id: string
}

export function HouseholdSelectorPage() {
  const { user } = useAuthStore()
  const { setCurrentHouseholdId } = useHouseholdStore()
  const navigate = useNavigate()
  const [households, setHouseholds] = useState<Household[]>([])
  const [loading, setLoading] = useState(true)

  const [inviteCodeInput, setInviteCodeInput] = useState('')
  const [joinError, setJoinError] = useState<string | null>(null)
  const [joining, setJoining] = useState(false)

  useEffect(() => {
    async function fetchHouseholds() {
      if (!user) return

      // Fetch only households the user is actually a member of, joined via household_members
      const { data, error } = await supabase
        .from('household_members')
        .select(`
          household_id,
          households!inner(id, name, owner_id)
        `)
        .eq('user_id', user.id)
      
      if (!error && data) {
        const mapped = data.map((row: any) => {
          const hh = Array.isArray(row.households) ? row.households[0] : row.households
          return { id: hh.id, name: hh.name, owner_id: hh.owner_id }
        })
        setHouseholds(mapped as Household[])
      }
      setLoading(false)
    }

    fetchHouseholds()
  }, [user])

  const selectHousehold = (id: string) => {
    setCurrentHouseholdId(id)
    navigate(`/h/${id}/dashboard`)
  }

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteCodeInput.trim() || !user) return
    setJoinError(null)
    setJoining(true)

    try {
      // Use SECURITY DEFINER RPC function — safely looks up by invite_code without exposing all households
      const { data: rows, error: fetchError } = await supabase
        .rpc('get_household_by_invite_code', { p_invite_code: inviteCodeInput.trim().toUpperCase() })

      const hh = rows && rows.length > 0 ? rows[0] : null

      if (fetchError || !hh) {
        setJoinError("ไม่พบข้อมูลบ้าน หรือรหัสคำเชิญไม่ถูกต้อง")
        setJoining(false)
        return
      }

      // Check if already a member
      const { data: memberData } = await supabase
        .from('household_members')
        .select('id')
        .eq('household_id', hh.id)
        .eq('user_id', user.id)
        .single()

      if (memberData) {
        setJoinError("คุณเป็นสมาชิกของบ้านหลังนี้อยู่แล้ว")
        setJoining(false)
        return
      }

      // Join the household
      const { error: joinError } = await supabase
        .from('household_members')
        .insert({
          household_id: hh.id,
          user_id: user.id,
          role: 'member'
        })

      if (joinError) {
        setJoinError(joinError.message)
      } else {
        setCurrentHouseholdId(hh.id)
        navigate(`/h/${hh.id}/dashboard`)
      }
    } catch (err: any) {
      setJoinError(err.message || 'เกิดข้อผิดพลาดในการเข้าร่วมบ้าน')
    } finally {
      setJoining(false)
    }
  }

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight">บ้านของคุณ</h1>
          <p className="text-muted-foreground mt-2">เลือกบ้านที่ต้องการจัดการ หรือสร้างบ้านหลังใหม่</p>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-40">
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : households.length === 0 ? (
          <div className="space-y-6">
            <div className="text-center p-12 border-2 border-dashed rounded-xl">
              <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">ไม่พบข้อมูลบ้าน</h3>
              <p className="text-muted-foreground mb-6">คุณยังไม่ได้เป็นสมาชิกของบ้านใดเลยในขณะนี้</p>
              <div className="flex justify-center gap-4">
                <Button asChild>
                  <Link to="/households/new">สร้างบ้านใหม่</Link>
                </Button>
              </div>
            </div>

            <Card className="max-w-md mx-auto border-2 border-indigo-100/50 bg-indigo-50/10 dark:border-indigo-950/20 dark:bg-indigo-950/5">
              <CardHeader className="pb-3 text-center sm:text-left">
                <CardTitle className="text-lg font-bold">เข้าร่วมบ้านผ่านรหัสคำเชิญ</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">กรอกรหัสคำเชิญ 6 หลักเพื่อเข้าร่วมบ้านของสมาชิกคนอื่น</p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleJoinByCode} className="space-y-3">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="ตัวอย่าง: ABC123"
                      value={inviteCodeInput}
                      onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                      maxLength={6}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-sans font-bold tracking-wider"
                      required
                    />
                    <Button type="submit" disabled={joining}>
                      {joining ? "กำลังเข้าร่วม..." : "เข้าร่วม"}
                    </Button>
                  </div>
                  {joinError && (
                    <p className="text-xs text-destructive font-medium text-center sm:text-left">{joinError}</p>
                  )}
                </form>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {households.map((h) => (
                <Card 
                  key={h.id} 
                  className="cursor-pointer hover:border-primary transition-colors hover:shadow-md"
                  onClick={() => selectHousehold(h.id)}
                >
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-xl">{h.name}</CardTitle>
                    <ArrowRight className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {h.owner_id === user?.id ? "เจ้าของบ้าน" : "สมาชิก"}
                    </p>
                  </CardContent>
                </Card>
              ))}
              
              <Card 
                className="cursor-pointer border-dashed hover:border-primary transition-colors flex flex-col items-center justify-center text-muted-foreground hover:text-primary min-h-[160px]"
                onClick={() => navigate('/households/new')}
              >
                <Plus className="h-8 w-8 mb-2" />
                <span className="font-medium">สร้างบ้านหลังใหม่</span>
              </Card>
            </div>

            <Card className="max-w-md mx-auto border-2 border-indigo-100/50 bg-indigo-50/10 dark:border-indigo-950/20 dark:bg-indigo-950/5">
              <CardHeader className="pb-3 text-center sm:text-left">
                <CardTitle className="text-lg font-bold">เข้าร่วมบ้านผ่านรหัสคำเชิญ</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">กรอกรหัสคำเชิญ 6 หลักเพื่อเข้าร่วมบ้านของสมาชิกคนอื่น</p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleJoinByCode} className="space-y-3">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="ตัวอย่าง: ABC123"
                      value={inviteCodeInput}
                      onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                      maxLength={6}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-sans font-bold tracking-wider"
                      required
                    />
                    <Button type="submit" disabled={joining}>
                      {joining ? "กำลังเข้าร่วม..." : "เข้าร่วม"}
                    </Button>
                  </div>
                  {joinError && (
                    <p className="text-xs text-destructive font-medium text-center sm:text-left">{joinError}</p>
                  )}
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
