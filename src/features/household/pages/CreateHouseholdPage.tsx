import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'
import { useAuthStore } from '@/store/useAuthStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'

export function CreateHouseholdPage() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    
    setLoading(true)
    setError(null)

    // Generate a simple 6-char invite code
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase()
    
    // Create Household
    const { data: household, error: createError } = await supabase
      .from('households')
      .insert({
        name,
        owner_id: user.id,
        invite_code: inviteCode
      })
      .select()
      .single()

    if (createError) {
      setError(createError.message)
      setLoading(false)
      return
    }

    if (household) {
      // Add owner as a member
      const { error: memberError } = await supabase
        .from('household_members')
        .insert({
          household_id: household.id,
          user_id: user.id,
          role: 'owner'
        })
        
      if (memberError) {
        setError(memberError.message)
      } else {
        navigate(`/h/${household.id}/dashboard`)
      }
    }
    
    setLoading(false)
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
            <CardTitle className="text-2xl font-bold">สร้างบ้านใหม่</CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            สร้างพื้นที่แชร์งานบ้านสำหรับครอบครัวหรือเพื่อนร่วมห้องของคุณ
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">
                ชื่อบ้านของคุณ
              </label>
              <Input 
                placeholder="เช่น บ้านแสนสุข, หอพักห้อง 405" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <Button className="w-full" type="submit" disabled={loading || !name.trim()}>
              {loading ? "กำลังสร้าง..." : "สร้างบ้านใหม่"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
