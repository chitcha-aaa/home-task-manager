import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabaseClient'
import { useAuthStore } from '@/store/useAuthStore'
import { useHouseholdStore } from '@/store/useHouseholdStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'

export function ProfilePage() {
  const { user, profile, fetchProfile } = useAuthStore()
  const { currentHouseholdId } = useHouseholdStore()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '')
      setAvatarUrl(profile.avatar_url || '')
    }
  }, [profile])

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !user) return
    const file = e.target.files[0]
    setUploading(true)
    setError(null)
    setMessage(null)

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })

      if (uploadError) {
        throw uploadError
      }

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      setAvatarUrl(data.publicUrl)
      setMessage('อัปโหลดรูปภาพสำเร็จ')
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการอัปโหลด')
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    setLoading(true)
    setError(null)
    setMessage(null)

    const { error: updateError } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        avatar_url: avatarUrl,
      })
      .eq('id', user.id)

    if (updateError) {
      setError(updateError.message)
    } else {
      await fetchProfile(user.id)
      setMessage('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว')
      setTimeout(() => {
        if (currentHouseholdId) {
          navigate(`/h/${currentHouseholdId}/dashboard`)
        } else {
          navigate('/households')
        }
      }, 1500)
    }
    setLoading(false)
  }

  return (
    <div className="flex min-h-[80vh] items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">ตั้งค่าข้อมูลส่วนตัว</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            กรุณากรอกข้อมูลส่วนตัวของคุณเพื่อใช้งานระบบร่วมกับผู้อื่นในบ้าน
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            {message && (
              <div className="rounded-md bg-green-500/15 p-3 text-sm text-green-600">
                {message}
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-sm font-medium">อีเมล (ไม่สามารถเปลี่ยนได้)</label>
              <Input 
                type="email" 
                value={user?.email || ''} 
                disabled 
                className="bg-muted text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">ชื่อจริง / ชื่อเรียกในบ้าน</label>
              <Input 
                placeholder="เช่น สมชาย ใจดี" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2 flex flex-col items-center">
              <label className="text-sm font-medium self-start">รูปโปรไฟล์</label>
              <div className="relative group h-24 w-24 rounded-full overflow-hidden border-2 border-indigo-200 bg-muted flex items-center justify-center shadow-inner">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar Preview" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-muted-foreground text-sm font-medium">ไม่มีรูป</span>
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-xs font-medium">
                    กำลังโหลด...
                  </div>
                )}
              </div>
              
              <label 
                htmlFor="avatar-file-upload" 
                className="mt-2 inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-xs font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer shadow-sm"
              >
                เลือกไฟล์รูปภาพจากเครื่อง
              </label>
              <input
                id="avatar-file-upload"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                disabled={uploading || loading}
                className="hidden"
              />
            </div>

            <div className="flex space-x-2 mt-4">
              <Button 
                type="button" 
                variant="outline" 
                className="flex-1" 
                onClick={() => {
                  if (currentHouseholdId) {
                    navigate(`/h/${currentHouseholdId}/dashboard`)
                  } else {
                    navigate('/households')
                  }
                }}
                disabled={loading || uploading}
              >
                ยกเลิก
              </Button>
              <Button 
                type="submit" 
                className="flex-1" 
                disabled={loading || uploading || !fullName.trim()}
              >
                {loading ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
