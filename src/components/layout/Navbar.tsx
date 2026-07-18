import { Link, useParams, useLocation } from "react-router-dom";
import {
  Home,
  Bell,
  LogOut,
  User as UserIcon,
  Building,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useHouseholdStore } from "@/store/useHouseholdStore";
import { Button } from "@/components/ui/Button";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

export function Navbar() {
  const { user, signOut } = useAuthStore();
  const { householdId } = useParams<{ householdId: string }>();
  const { currentHouseholdId, setCurrentHouseholdId } = useHouseholdStore();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (householdId && householdId !== currentHouseholdId) {
      setCurrentHouseholdId(householdId);
    }
  }, [householdId, currentHouseholdId, setCurrentHouseholdId]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    async function checkAndFetchNotifications() {
      // 1. Trigger database checks for overdue/due_soon tasks
      try {
        await supabase.rpc("check_and_generate_due_notifications", {
          user_uuid: user!.id,
        });
      } catch (e) {
        console.error("Error generating due notifications:", e);
      }

      // 2. Fetch unread count
      await fetchCount();
    }

    async function fetchCount() {
      if (!user) return;
      const { count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false);

      if (!error && count !== null) {
        setUnreadCount(count);
      }
    }

    function triggerBrowserNotification(notif: any) {
      if (!("Notification" in window) || Notification.permission !== "granted")
        return;

      let title = "การแจ้งเตือนใหม่ 🔔";
      let body = "มีกิจกรรมใหม่ในบ้านของคุณ";

      if (notif.type === "assigned") {
        title = "ได้รับมอบหมายงานใหม่ 📋";
        body =
          "คุณได้รับมอบหมายงานใหม่ในบ้านแล้ว เข้าดูรายละเอียดในแอปพลิเคชัน";
      } else if (notif.type === "comment") {
        title = "มีความคิดเห็นใหม่ 💬";
        body = "สมาชิกแสดงความคิดเห็นในงานของคุณ";
      } else if (notif.type === "due_soon") {
        title = "งานใกล้ครบกำหนดส่ง ⏰";
        body = "งานของคุณกำลังจะครบกำหนดส่งภายใน 24 ชม. นี้";
      } else if (notif.type === "overdue") {
        title = "งานเกินกำหนดส่งแล้ว ⚠️";
        body = "งานที่คุณได้รับมอบหมายได้เกินกำหนดส่งแล้ว กรุณาตรวจสอบ!";
      }

      try {
        new Notification(title, { body });
      } catch (e) {
        console.error("Failed to trigger native notification:", e);
      }
    }

    checkAndFetchNotifications();

    // 3. Realtime subscribe to notifications changes
    const channel = supabase
      .channel(`navbar-notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          fetchCount();
          if (payload.eventType === "INSERT") {
            triggerBrowserNotification(payload.new);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const location = useLocation();
  const isHouseholdSelectionPage =
    location.pathname === "/households" ||
    location.pathname === "/households/new" ||
    location.pathname.startsWith("/join");

  const activeHouseholdId = householdId || currentHouseholdId;

  return (
    <nav className="border-b bg-background sticky top-0 z-10 w-full backdrop-blur supports-backdrop-filter:bg-background/60 print:hidden">
      <div className="flex h-14 items-center px-4 md:px-6">
        <div className="flex items-center">
          <Link to="/" className="mr-6 flex items-center space-x-2">
            <Home className="h-5 w-5" />
            <span className="hidden font-bold sm:inline-block">
              จัดการงานบ้าน
            </span>
          </Link>

          {!isHouseholdSelectionPage && activeHouseholdId && (
            <div className="flex items-center space-x-4 text-sm font-medium">
              <Link
                to={`/h/${activeHouseholdId}/dashboard`}
                className="hover:text-primary transition-colors text-muted-foreground"
              >
                แดชบอร์ด
              </Link>
              <Link
                to={`/h/${activeHouseholdId}/tasks`}
                className="hover:text-primary transition-colors text-muted-foreground"
              >
                งานบ้าน
              </Link>
              <Link
                to={`/h/${activeHouseholdId}/calendar`}
                className="hover:text-primary transition-colors text-muted-foreground"
              >
                ปฏิทิน
              </Link>
              <Link
                to={`/h/${activeHouseholdId}/reports`}
                className="hover:text-primary transition-colors text-muted-foreground"
              >
                รายงาน
              </Link>
              <Link
                to="/households"
                className="hover:text-primary transition-colors text-muted-foreground border-l pl-4 border-slate-200"
              >
                สลับบ้าน
              </Link>
            </div>
          )}
        </div>

        <div className="flex flex-1 items-center justify-end space-x-2">
          {!isHouseholdSelectionPage && (
            <>
              <Button
                variant="ghost"
                size="icon"
                asChild
                title="เลือกบ้าน / สลับบ้าน"
              >
                <Link to="/households">
                  <Building className="h-5 w-5" />
                </Link>
              </Button>
              <Button variant="ghost" size="icon" asChild className="relative">
                <Link to="/notifications">
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </Button>
              <Button variant="ghost" size="icon" asChild>
                <Link to="/profile">
                  <UserIcon className="h-5 w-5" />
                </Link>
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" onClick={() => signOut()} title="ออกจากระบบ">
            <LogOut className="h-5 w-5 text-destructive" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
