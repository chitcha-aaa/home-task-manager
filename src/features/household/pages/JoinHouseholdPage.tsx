import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Home } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { useAuthStore } from '@/store/useAuthStore'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/LoadingSkeleton'

export function JoinHouseholdPage() {
  const { inviteCode } = useParams<{ inviteCode: string }>()
  const { user } = useAuthStore()
  const navigate = useNavigate()
  
  const [household, setHousehold] = useState<{ id: string, name: string } | null>(null)
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function checkInviteCode() {
      if (!inviteCode) {
        setError("รหัสคำเชิญไม่ถูกต้อง")
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('households')
        .select('id, name')
        .eq('invite_code', inviteCode)
        .single()

      if (error || !data) {
        setError("ไม่พบข้อมูลบ้าน หรือรหัสคำเชิญไม่ถูกต้อง")
      } else {
        setHousehold(data)
        
        // Optional: Check if already a member
        if (user) {
          const { data: memberData } = await supabase
            .from('household_members')
            .select('id')
            .eq('household_id', data.id)
            .eq('user_id', user.id)
            .single()
            
          if (memberData) {
            setError("คุณเป็นสมาชิกของบ้านหลังนี้อยู่แล้ว")
          }
        }
      }
      setLoading(false)
    }

    checkInviteCode()
  }, [inviteCode, user])

  const handleJoin = async () => {
    if (!user || !household) return
    setJoining(true)
    setError(null)

    const { error: joinError } = await supabase
      .from('household_members')
      .insert({
        household_id: household.id,
        user_id: user.id,
        role: 'member'
      })

    if (joinError) {
      setError(joinError.message)
      setJoining(false)
    } else {
      navigate(`/h/${household.id}/dashboard`)
    }
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center mb-4">
            <Button variant="ghost" size="icon" asChild className="-ml-2 mr-2">
              <Link to="/households">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <CardTitle className="text-2xl font-bold">เข้าร่วมบ้าน</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : error ? (
            <div className="text-center space-y-4">
              <div className="rounded-md bg-destructive/15 p-4 text-destructive">
                {error}
              </div>
              <Button asChild className="w-full">
                <Link to="/households">กลับไปที่หน้าบ้านทั้งหมด</Link>
              </Button>
            </div>
          ) : household ? (
            <div className="text-center space-y-6 py-4">
              <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center">
                <Home className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">คุณได้รับการเชิญให้เข้าร่วม</h3>
                <p className="text-2xl font-bold text-primary">{household.name}</p>
              </div>
            </div>
          ) : null}
        </CardContent>
        {household && !error && (
          <CardFooter>
            <Button 
              className="w-full" 
              size="lg"
              onClick={handleJoin}
              disabled={joining}
            >
              {joining ? "กำลังเข้าร่วม..." : "ยอมรับคำเชิญและเข้าบ้าน"}
            </Button>
          </CardFooter>
        )}
      </Card>
    </div>
  )
}
