# Software Requirement Specification (SRS)
## ระบบช่วยจัดการงานบ้าน (Home Task Manager)

**เวอร์ชันเอกสาร:** 1.0
**วันที่:** 17 กรกฎาคม 2569
**เทคโนโลยีหลัก:** React (Frontend) + Supabase (Backend / Database / Auth)

---

## 1. ภาพรวมโปรเจกต์ (Project Overview)

### 1.1 วัตถุประสงค์
พัฒนาเว็บแอปพลิเคชัน (Web Application) สำหรับช่วยให้สมาชิกในบ้านหรือครอบครัว สามารถวางแผน มอบหมาย และติดตามงานบ้าน (household tasks/chores) ได้อย่างเป็นระบบ ลดปัญหาการลืมงาน งานซ้ำซ้อน หรือการแบ่งงานไม่เท่าเทียมกัน

### 1.2 กลุ่มผู้ใช้เป้าหมาย
- สมาชิกในครอบครัว / ผู้ที่พักอาศัยร่วมกัน (roommates)
- หัวหน้าครอบครัวที่ต้องการมอบหมายงานให้สมาชิกคนอื่น
- ผู้ที่ต้องการติดตาม to-do list ส่วนตัวและงานร่วมกับคนอื่น

### 1.3 ขอบเขตของระบบ (Scope)
- จัดการบัญชีผู้ใช้ และกลุ่มบ้าน (Household/Group)
- สร้าง มอบหมาย และติดตามสถานะงาน (Task Management)
- แจ้งเตือนงานที่ใกล้ครบกำหนดหรือเกินกำหนด
- แดชบอร์ดสรุปภาพรวมงานของบ้าน
- ระบบงานประจำ (Recurring Task) เช่น ล้างจาน, ทิ้งขยะ ทุกวัน/ทุกสัปดาห์
- ระบบรองรับและแสดงผลเป็นภาษาไทยทั้งหมด (Thai Language System)

---

## 2. สถาปัตยกรรมระบบ (System Architecture)

```
[React Frontend (Vite/Next.js)]
        │  (Supabase JS Client)
        ▼
[Supabase Auth]  [Supabase Database (PostgreSQL)]  [Supabase Storage]  [Supabase Realtime]
```

- **Frontend:** React + TypeScript, ใช้ React Router สำหรับ routing, TailwindCSS สำหรับ UI
- **Backend/BaaS:** Supabase
  - **Auth:** ระบบ login/สมัครสมาชิก (Email/Password, Google OAuth)
  - **Database:** PostgreSQL พร้อม Row Level Security (RLS)
  - **Storage:** เก็บรูปภาพ (เช่น รูปหลักฐานงานเสร็จ, avatar)
  - **Realtime:** อัปเดตสถานะงานแบบเรียลไทม์เมื่อสมาชิกคนอื่นแก้ไข
  - **Edge Functions:** สำหรับ logic การแจ้งเตือน/คำนวณ recurring task

---

## 3. Functional Requirements

### 3.1 ระบบสมาชิกและการยืนยันตัวตน (Authentication & User Management)
| รหัส | รายละเอียด |
|------|-----------|
| FR-01 | ผู้ใช้สามารถสมัครสมาชิกด้วยอีเมล/รหัสผ่าน หรือ Google OAuth |
| FR-02 | ผู้ใช้สามารถเข้าสู่ระบบ/ออกจากระบบได้ |
| FR-03 | ผู้ใช้สามารถแก้ไขโปรไฟล์ (ชื่อ, รูปโปรไฟล์) |
| FR-04 | ระบบรีเซ็ตรหัสผ่านผ่านอีเมล |

### 3.2 การจัดการกลุ่มบ้าน (Household Management)
| รหัส | รายละเอียด |
|------|-----------|
| FR-05 | ผู้ใช้สามารถสร้าง "บ้าน/กลุ่ม" ของตนเองได้ |
| FR-06 | เจ้าของบ้านสามารถเชิญสมาชิกเข้ากลุ่มผ่านลิงก์คำเชิญหรืออีเมล |
| FR-07 | สมาชิกสามารถเข้าร่วมหลายบ้าน/กลุ่มได้ และสลับสลับดูได้ |
| FR-08 | เจ้าของบ้านสามารถลบสมาชิกออกจากกลุ่มได้ |
| FR-09 | กำหนดบทบาท (Role) เช่น Owner, Member |

### 3.3 การจัดการงาน (Task Management)
| รหัส | รายละเอียด |
|------|-----------|
| FR-10 | สร้างงานใหม่ พร้อมชื่อ, รายละเอียด, กำหนดส่ง (due date/time), หมวดหมู่ |
| FR-11 | มอบหมายงานให้สมาชิกคนใดคนหนึ่ง หรือหลายคน |
| FR-12 | กำหนดระดับความสำคัญ (Priority: Low/Medium/High) |
| FR-13 | ตั้งงานให้เป็นงานประจำ (Recurring) เช่น รายวัน/รายสัปดาห์/รายเดือน |
| FR-14 | เปลี่ยนสถานะงาน (To Do / In Progress / Done) |
| FR-15 | แนบรูปภาพเป็นหลักฐานเมื่องานเสร็จ |
| FR-16 | แก้ไข/ลบงานที่สร้างไว้ |
| FR-17 | ระบบคอมเมนต์ในแต่ละงาน สำหรับพูดคุยระหว่างสมาชิก |
| FR-18 | ระบบ Checklist ย่อยภายในงานเดียว (sub-tasks) |

### 3.4 แดชบอร์ดและการติดตาม (Dashboard & Tracking)
| รหัส | รายละเอียด |
|------|-----------|
| FR-19 | แสดงภาพรวมงานทั้งหมดของบ้าน แยกตามสถานะ |
| FR-20 | แสดงงานของ "ฉัน" ที่ต้องทำวันนี้/สัปดาห์นี้ |
| FR-21 | ปฏิทินแสดงงานตามวันที่ (Calendar View) |
| FR-22 | สรุปสถิติ เช่น จำนวนงานที่ทำเสร็จต่อสมาชิกในแต่ละเดือน |
| FR-23 | Filter/Sort งานตามหมวดหมู่, ผู้รับผิดชอบ, สถานะ |

### 3.5 การแจ้งเตือน (Notification)
| รหัส | รายละเอียด |
|------|-----------|
| FR-24 | แจ้งเตือนเมื่อได้รับมอบหมายงานใหม่ |
| FR-25 | แจ้งเตือนเมื่องานใกล้ครบกำหนด (เช่น ก่อน 1 ชั่วโมง) |
| FR-26 | แจ้งเตือนเมื่องานเกินกำหนด (overdue) |
| FR-27 | แจ้งเตือนแบบ In-app (Realtime) เป็นอย่างน้อย, รองรับ Email/Push เป็น optional |

---

## 4. Non-Functional Requirements

| รหัส | หมวดหมู่ | รายละเอียด |
|------|---------|-----------|
| NFR-01 | Performance | หน้าเว็บโหลดข้อมูลงานหลักภายใน 2 วินาที |
| NFR-02 | Security | ใช้ Supabase RLS ป้องกันไม่ให้ผู้ใช้เห็นข้อมูลของบ้านอื่น |
| NFR-03 | Usability | รองรับการใช้งานบนมือถือ (Responsive Design) |
| NFR-04 | Scalability | รองรับผู้ใช้ต่อบ้านได้อย่างน้อย 20 คน โดยไม่มีปัญหาประสิทธิภาพ |
| NFR-05 | Availability | ระบบพร้อมใช้งาน 99% (ขึ้นกับ SLA ของ Supabase) |
| NFR-06 | Realtime Sync | การเปลี่ยนแปลงสถานะงานต้องอัปเดตในหน้าจอสมาชิกคนอื่นภายใน 3 วินาที |
| NFR-07 | Data Backup | ข้อมูลสำรองอัตโนมัติผ่าน Supabase (Point-in-time recovery) |

---

## 5. โครงสร้างฐานข้อมูล (Database Schema - Supabase/PostgreSQL)

### ตาราง `profiles`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK, FK → auth.users) | รหัสผู้ใช้ |
| full_name | text | ชื่อผู้ใช้ |
| avatar_url | text | รูปโปรไฟล์ |
| created_at | timestamptz | วันที่สร้าง |

### ตาราง `households`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | รหัสบ้าน |
| name | text | ชื่อบ้าน/กลุ่ม |
| owner_id | uuid (FK → profiles) | เจ้าของบ้าน |
| invite_code | text | รหัสเชิญเข้าร่วม |
| created_at | timestamptz | วันที่สร้าง |

### ตาราง `household_members`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | รหัส |
| household_id | uuid (FK → households) | บ้านที่สังกัด |
| user_id | uuid (FK → profiles) | สมาชิก |
| role | text | 'owner' \| 'member' |
| joined_at | timestamptz | วันที่เข้าร่วม |

### ตาราง `tasks`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | รหัสงาน |
| household_id | uuid (FK → households) | บ้านที่งานสังกัด |
| title | text | ชื่องาน |
| description | text | รายละเอียด |
| category | text | หมวดหมู่ เช่น ทำความสะอาด, ซักผ้า |
| priority | text | 'low' \| 'medium' \| 'high' |
| status | text | 'todo' \| 'in_progress' \| 'done' |
| due_date | timestamptz | กำหนดส่ง |
| is_recurring | boolean | เป็นงานประจำหรือไม่ |
| recurrence_rule | text | เช่น 'daily', 'weekly', 'monthly' |
| created_by | uuid (FK → profiles) | ผู้สร้างงาน |
| created_at | timestamptz | วันที่สร้าง |

### ตาราง `task_assignees`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | รหัส |
| task_id | uuid (FK → tasks) | งานที่เกี่ยวข้อง |
| user_id | uuid (FK → profiles) | ผู้รับผิดชอบ |

### ตาราง `subtasks`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | รหัส |
| task_id | uuid (FK → tasks) | งานหลัก |
| title | text | ชื่อ checklist ย่อย |
| is_done | boolean | เสร็จหรือยัง |

### ตาราง `comments`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | รหัส |
| task_id | uuid (FK → tasks) | งานที่เกี่ยวข้อง |
| user_id | uuid (FK → profiles) | ผู้คอมเมนต์ |
| content | text | ข้อความ |
| created_at | timestamptz | วันที่คอมเมนต์ |

### ตาราง `notifications`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | รหัส |
| user_id | uuid (FK → profiles) | ผู้รับแจ้งเตือน |
| task_id | uuid (FK → tasks) | งานที่เกี่ยวข้อง |
| type | text | 'assigned' \| 'due_soon' \| 'overdue' \| 'comment' |
| is_read | boolean | อ่านแล้วหรือยัง |
| created_at | timestamptz | วันที่แจ้งเตือน |

> **หมายเหตุ:** ทุกตารางต้องเปิดใช้งาน Row Level Security (RLS) เพื่อจำกัดสิทธิ์ให้ผู้ใช้เห็น/แก้ไขได้เฉพาะข้อมูลของบ้านที่ตนเป็นสมาชิก

---

## 6. โครงสร้างหน้าจอหลัก (Key Screens / Pages)

ตารางสรุป route ทั้งหมดของระบบ:

| # | หน้าจอ | Route (ตัวอย่าง) | ต้อง Login? |
|---|--------|-------------------|-------------|
| 1 | Landing Page | `/` | ไม่ต้อง |
| 2 | Register | `/register` | ไม่ต้อง |
| 3 | Login | `/login` | ไม่ต้อง |
| 4 | Forgot / Reset Password | `/forgot-password`, `/reset-password` | ไม่ต้อง |
| 5 | Household Selector | `/households` | ต้อง |
| 6 | Create Household | `/households/new` | ต้อง |
| 7 | Join Household (via invite link) | `/join/:inviteCode` | ต้อง |
| 8 | Dashboard | `/h/:householdId/dashboard` | ต้อง |
| 9 | Task List | `/h/:householdId/tasks` | ต้อง |
| 10 | Task Detail | `/h/:householdId/tasks/:taskId` | ต้อง |
| 11 | Create Task | `/h/:householdId/tasks/new` | ต้อง |
| 12 | Edit Task | `/h/:householdId/tasks/:taskId/edit` | ต้อง |
| 13 | Calendar View | `/h/:householdId/calendar` | ต้อง |
| 14 | Household Settings | `/h/:householdId/settings` | ต้อง |
| 15 | Member Management | `/h/:householdId/settings/members` | ต้อง |
| 16 | Notifications | `/notifications` | ต้อง |
| 17 | Profile Settings | `/profile` | ต้อง |
| 18 | Statistics / Reports | `/h/:householdId/reports` | ต้อง |
| 19 | 404 Not Found | `*` | - |

รายละเอียดแต่ละหน้ามีดังนี้:

---

### 6.1 Landing Page (`/`)
**วัตถุประสงค์:** แนะนำระบบให้ผู้ใช้ใหม่ที่ยังไม่ล็อกอิน

**องค์ประกอบหน้าจอ:**
- Header พร้อมโลโก้ และปุ่ม "เข้าสู่ระบบ" / "สมัครสมาชิก"
- Hero section อธิบายจุดเด่นของระบบ (จัดงานบ้านง่ายขึ้น, แบ่งงานเป็นธรรม)
- ส่วนแสดงฟีเจอร์เด่น (มอบหมายงาน, แจ้งเตือน, ปฏิทิน, สถิติ)
- ปุ่ม Call-to-action "เริ่มต้นใช้งานฟรี"
- Footer (ลิงก์ About, Contact, Privacy Policy)

**เงื่อนไข:** ถ้าผู้ใช้ล็อกอินอยู่แล้ว ให้ redirect ไปที่ `/households` อัตโนมัติ

---

### 6.2 Register (`/register`)
**วัตถุประสงค์:** สมัครสมาชิกใหม่

**องค์ประกอบหน้าจอ:**
- ฟอร์ม: ชื่อ-นามสกุล, อีเมล, รหัสผ่าน, ยืนยันรหัสผ่าน
- ปุ่ม "สมัครสมาชิกด้วย Google" (OAuth)
- Checkbox ยอมรับข้อตกลงการใช้งาน
- ปุ่ม "สมัครสมาชิก"
- ลิงก์ไปหน้า Login สำหรับผู้ที่มีบัญชีอยู่แล้ว

**Validation:** ตรวจสอบรูปแบบอีเมล, ความยาวรหัสผ่านขั้นต่ำ, รหัสผ่านตรงกัน, แสดง error message แบบ inline

**อ้างอิง:** FR-01

---

### 6.3 Login (`/login`)
**วัตถุประสงค์:** เข้าสู่ระบบ

**องค์ประกอบหน้าจอ:**
- ฟอร์ม: อีเมล, รหัสผ่าน
- ปุ่ม "เข้าสู่ระบบด้วย Google"
- ลิงก์ "ลืมรหัสผ่าน?"
- ปุ่ม "เข้าสู่ระบบ"
- ลิงก์ไปหน้า Register

**อ้างอิง:** FR-02

---

### 6.4 Forgot / Reset Password (`/forgot-password`, `/reset-password`)
**วัตถุประสงค์:** กู้คืนรหัสผ่านผ่านอีเมล

**องค์ประกอบหน้าจอ:**
- หน้า Forgot: ช่องกรอกอีเมล + ปุ่มส่งลิงก์รีเซ็ต
- ข้อความยืนยันว่าส่งอีเมลแล้ว
- หน้า Reset (จากลิงก์ในอีเมล): ช่องกรอกรหัสผ่านใหม่ + ยืนยันรหัสผ่าน

**อ้างอิง:** FR-04

---

### 6.5 Household Selector (`/households`)
**วัตถุประสงค์:** แสดงบ้าน/กลุ่มทั้งหมดที่ผู้ใช้เป็นสมาชิก และให้เลือกเข้าใช้งาน

**องค์ประกอบหน้าจอ:**
- รายการการ์ดบ้านแต่ละหลัง แสดงชื่อบ้าน, จำนวนสมาชิก, จำนวนงานค้าง
- ปุ่ม "สร้างบ้านใหม่"
- ช่องกรอก/ปุ่ม "เข้าร่วมบ้านด้วยรหัสเชิญ"
- คลิกที่การ์ดบ้าน → เข้าสู่ Dashboard ของบ้านนั้น

**อ้างอิง:** FR-05, FR-07

---

### 6.6 Create Household (`/households/new`)
**วัตถุประสงค์:** สร้างบ้าน/กลุ่มใหม่

**องค์ประกอบหน้าจอ:**
- ฟอร์ม: ชื่อบ้าน, คำอธิบายสั้น (optional), รูปภาพ/ไอคอนบ้าน (optional)
- ปุ่ม "สร้างบ้าน"
- หลังสร้างสำเร็จ ระบบ generate `invite_code` อัตโนมัติ และพาไปหน้า Dashboard

**อ้างอิง:** FR-05

---

### 6.7 Join Household (`/join/:inviteCode`)
**วัตถุประสงค์:** เข้าร่วมบ้านผ่านลิงก์คำเชิญ

**องค์ประกอบหน้าจอ:**
- แสดงชื่อบ้านและจำนวนสมาชิกปัจจุบัน (preview ก่อนเข้าร่วม)
- ปุ่ม "เข้าร่วมบ้านนี้"
- กรณียังไม่ล็อกอิน ให้ redirect ไป Login/Register ก่อน แล้วกลับมาหน้านี้อัตโนมัติหลังล็อกอินสำเร็จ

**อ้างอิง:** FR-06, FR-07

---

### 6.8 Dashboard (`/h/:householdId/dashboard`)
**วัตถุประสงค์:** หน้าแรกหลังเข้าบ้าน แสดงภาพรวมงานทั้งหมด

**องค์ประกอบหน้าจอ:**
- Sidebar/Navbar: สลับเมนู (Dashboard, Task List, Calendar, Reports, Settings, Notifications)
- การ์ดสรุปสถิติด่วน: จำนวนงานทั้งหมด, งานที่ทำเสร็จ, งานค้าง, งานเกินกำหนด
- ส่วน "งานของฉันวันนี้" (My Tasks Today) แสดงเป็นลิสต์ พร้อมปุ่มติ๊กเสร็จเร็ว (quick complete)
- ส่วน "งานใกล้ครบกำหนด" (Due Soon) ของทั้งบ้าน
- กราฟ/แผนภูมิสรุปงานตามสถานะ (Pie/Bar chart)
- ปุ่ม "เพิ่มงานใหม่" แบบลอย (floating action button)

**อ้างอิง:** FR-19, FR-20, FR-22

---

### 6.9 Task List (`/h/:householdId/tasks`)
**วัตถุประสงค์:** แสดงรายการงานทั้งหมดของบ้าน พร้อมค้นหา/กรอง

**องค์ประกอบหน้าจอ:**
- แถบค้นหางานด้วยคำค้น (search bar)
- ตัวกรอง (filter): สถานะ, หมวดหมู่, ผู้รับผิดชอบ, ระดับความสำคัญ, ช่วงวันที่
- ตัวเรียงลำดับ (sort): ตามกำหนดส่ง, ความสำคัญ, วันที่สร้าง
- แสดงผลแบบ List View หรือ Board View (Kanban: To Do / In Progress / Done) ให้สลับได้
- แต่ละรายการงานแสดง: ชื่องาน, ผู้รับผิดชอบ (avatar), กำหนดส่ง, priority badge, สถานะ
- Pagination หรือ infinite scroll
- ปุ่ม "สร้างงานใหม่"

**อ้างอิง:** FR-14, FR-23

---

### 6.10 Task Detail (`/h/:householdId/tasks/:taskId`)
**วัตถุประสงค์:** ดูและจัดการรายละเอียดงานหนึ่งชิ้นแบบเต็ม

**องค์ประกอบหน้าจอ:**
- หัวข้องาน, สถานะ (dropdown เปลี่ยนสถานะได้ทันที), priority badge
- รายละเอียดงาน (description)
- ผู้รับผิดชอบ (avatar หลายคนได้), ผู้สร้างงาน, กำหนดส่ง, หมวดหมู่
- ป้ายกำกับงานประจำ (ถ้าเป็น recurring แสดงความถี่)
- Checklist ย่อย (subtasks) พร้อม checkbox ติ๊กทีละอัน และ progress bar (เช่น 3/5 เสร็จแล้ว)
- ส่วนแนบรูปภาพหลักฐาน (upload/preview รูป)
- ส่วนคอมเมนต์ (comment thread) พร้อมช่องพิมพ์คอมเมนต์ใหม่ และ timestamp
- ปุ่ม "แก้ไขงาน", "ลบงาน" (เฉพาะผู้สร้างงานหรือ owner)
- Activity log ย่อย (ใครเปลี่ยนสถานะ/แก้ไขเมื่อไหร่) — optional

**อ้างอิง:** FR-15, FR-16, FR-17, FR-18

---

### 6.11 Create Task (`/h/:householdId/tasks/new`)
**วัตถุประสงค์:** ฟอร์มสร้างงานใหม่

**องค์ประกอบหน้าจอ:**
- ช่องกรอกชื่องาน (required)
- ช่องกรอกรายละเอียด (rich text หรือ plain text)
- เลือกหมวดหมู่ (dropdown, สร้างหมวดหมู่ใหม่ได้)
- เลือกผู้รับผิดชอบ (multi-select จากสมาชิกในบ้าน)
- เลือกระดับความสำคัญ (Low/Medium/High)
- เลือกวันและเวลากำหนดส่ง (date-time picker)
- Toggle "งานประจำ" → เมื่อเปิดจะมีตัวเลือกความถี่ (รายวัน/รายสัปดาห์/รายเดือน) และวันสิ้นสุด (optional)
- เพิ่ม checklist ย่อยได้ตั้งแต่ตอนสร้าง (dynamic add/remove field)
- ปุ่ม "บันทึก" / "ยกเลิก"

**อ้างอิง:** FR-10, FR-11, FR-12, FR-13, FR-18

---

### 6.12 Edit Task (`/h/:householdId/tasks/:taskId/edit`)
**วัตถุประสงค์:** แก้ไขงานที่มีอยู่แล้ว

**องค์ประกอบหน้าจอ:** เหมือนหน้า Create Task ทุกช่อง แต่ pre-fill ข้อมูลเดิมไว้ทั้งหมด พร้อมปุ่ม "บันทึกการแก้ไข" และ "ลบงานนี้"

**อ้างอิง:** FR-16

---

### 6.13 Calendar View (`/h/:householdId/calendar`)
**วัตถุประสงค์:** แสดงงานทั้งหมดในรูปแบบปฏิทิน

**องค์ประกอบหน้าจอ:**
- สลับมุมมอง: รายเดือน / รายสัปดาห์ / รายวัน
- แต่ละวันแสดง badge จำนวนงาน หรือชื่องานย่อ (ถ้ามีที่ว่างพอ)
- สีของงานแยกตาม priority หรือ status
- คลิกวันที่ → แสดง popup รายการงานของวันนั้น
- คลิกงาน → ไปหน้า Task Detail
- ปุ่ม "เพิ่มงานในวันนี้" เมื่อคลิกวันว่าง

**อ้างอิง:** FR-21

---

### 6.14 Household Settings (`/h/:householdId/settings`)
**วัตถุประสงค์:** ตั้งค่าทั่วไปของบ้าน (เฉพาะ Owner เข้าถึงบางส่วนได้)

**องค์ประกอบหน้าจอ:**
- แก้ไขชื่อบ้าน, คำอธิบาย, รูปภาพ/ไอคอนบ้าน
- แสดง/สร้างใหม่ invite code หรือ invite link (พร้อมปุ่ม copy)
- รายการหมวดหมู่งาน (เพิ่ม/แก้ไข/ลบ category)
- ปุ่ม "ออกจากบ้านนี้" (สำหรับ member)
- ปุ่ม "ลบบ้านนี้ถาวร" (เฉพาะ Owner, มี confirm dialog)

**อ้างอิง:** FR-05, FR-06

---

### 6.15 Member Management (`/h/:householdId/settings/members`)
**วัตถุประสงค์:** จัดการสมาชิกภายในบ้าน

**องค์ประกอบหน้าจอ:**
- รายชื่อสมาชิกทั้งหมด พร้อม avatar, ชื่อ, บทบาท (Owner/Member), วันที่เข้าร่วม
- ปุ่ม "เชิญสมาชิก" (เปิด modal ให้กรอกอีเมลหรือแชร์ลิงก์)
- ปุ่ม "ลบสมาชิก" ต่อรายชื่อ (เฉพาะ Owner, มี confirm dialog)
- ปุ่มเปลี่ยนบทบาทสมาชิก (ถ้าต้องการรองรับหลาย Owner ในอนาคต)

**อ้างอิง:** FR-06, FR-08, FR-09

---

### 6.16 Notifications (`/notifications`)
**วัตถุประสงค์:** ศูนย์รวมการแจ้งเตือนทั้งหมดของผู้ใช้ (ทุกบ้านที่เป็นสมาชิก)

**องค์ประกอบหน้าจอ:**
- รายการแจ้งเตือนเรียงตามเวลาล่าสุด แยกกลุ่ม "ยังไม่ได้อ่าน" / "อ่านแล้ว"
- ไอคอนแยกตามประเภท (มอบหมายงานใหม่, ใกล้ครบกำหนด, เกินกำหนด, คอมเมนต์ใหม่)
- คลิกแจ้งเตือน → ไปยัง Task Detail ที่เกี่ยวข้อง พร้อม mark as read อัตโนมัติ
- ปุ่ม "อ่านทั้งหมดแล้ว" (mark all as read)
- Badge ตัวเลขจำนวนแจ้งเตือนที่ยังไม่อ่าน แสดงที่ Navbar ตลอดเวลา (ทุกหน้า)

**อ้างอิง:** FR-24, FR-25, FR-26, FR-27

---

### 6.17 Profile Settings (`/profile`)
**วัตถุประสงค์:** จัดการข้อมูลส่วนตัวของผู้ใช้

**องค์ประกอบหน้าจอ:**
- แก้ไขชื่อ-นามสกุล, อัปโหลด/เปลี่ยนรูปโปรไฟล์
- เปลี่ยนรหัสผ่าน (สำหรับบัญชีที่สมัครด้วยอีเมล)
- ตั้งค่าการแจ้งเตือน (เปิด/ปิด email notification, push notification)
- ปุ่ม "ออกจากระบบ"
- ปุ่ม "ลบบัญชีถาวร" (มี confirm dialog เตือนผลกระทบ)

**อ้างอิง:** FR-03

---

### 6.18 Statistics / Reports (`/h/:householdId/reports`)
**วัตถุประสงค์:** วิเคราะห์และสรุปผลการทำงานของสมาชิกในบ้าน

**องค์ประกอบหน้าจอ:**
- ตัวเลือกช่วงเวลา (สัปดาห์นี้/เดือนนี้/กำหนดเอง)
- กราฟจำนวนงานที่ทำเสร็จต่อสมาชิก (Bar chart เปรียบเทียบ)
- กราฟแนวโน้มงานเสร็จตามช่วงเวลา (Line chart)
- ตารางสรุป: สมาชิก, งานที่ได้รับมอบหมาย, งานที่เสร็จ, % ความสำเร็จ
- ปุ่ม Export รายงานเป็น PDF/Excel (Phase 4)

**อ้างอิง:** FR-22

---

### 6.19 404 Not Found (`*`)
**วัตถุประสงค์:** แสดงเมื่อผู้ใช้เข้าถึง URL ที่ไม่มีอยู่จริง หรือไม่มีสิทธิ์เข้าถึง

**องค์ประกอบหน้าจอ:**
- ข้อความแจ้งว่าไม่พบหน้านี้
- ปุ่ม "กลับหน้าหลัก" หรือ "กลับ Dashboard"

---

### 6.20 องค์ประกอบที่ใช้ร่วมกันทุกหน้า (Shared Layout Components)

- **Top Navbar:** โลโก้, ชื่อบ้านปัจจุบัน (พร้อมปุ่มสลับบ้าน), ไอคอนแจ้งเตือน (พร้อม badge), เมนู avatar ผู้ใช้ (ลิงก์ไป Profile/Logout)
- **Sidebar (Desktop) / Bottom Navigation (Mobile):** ลิงก์ไป Dashboard, Task List, Calendar, Reports, Settings
- **Toast/Snackbar:** แจ้งเตือนผลลัพธ์การทำงาน เช่น "บันทึกสำเร็จ", "เกิดข้อผิดพลาด"
- **Modal/Dialog:** ใช้สำหรับ confirm การลบ, เชิญสมาชิก, quick-view งาน
- **Loading Skeleton:** แสดงระหว่างโหลดข้อมูลในทุกหน้าเพื่อ UX ที่ดี (ตาม NFR-01)

---

## 7. Tech Stack สรุป

| ส่วน | เทคโนโลยี |
|------|-----------|
| Frontend Framework | React (Vite) + TypeScript |
| UI Styling | TailwindCSS |
| State Management | React Context / Zustand |
| Routing | React Router |
| Backend/BaaS | Supabase (Auth, Database, Storage, Realtime, Edge Functions) |
| Database | PostgreSQL (ผ่าน Supabase) |
| Hosting Frontend | Vercel / Netlify |
| Notification (Optional) | Supabase Edge Function + Web Push / Resend (email) |

---

## 8. แผนการพัฒนาแบบ Phase (Development Phases) และ Checklist

### Phase 1 (MVP) - Core Features
- [x] **ระบบ Auth (Authentication)**
  - [x] สร้างหน้าสมัครสมาชิก (`/register`) พร้อม validation
  - [x] สร้างหน้าเข้าสู่ระบบ (`/login`)
  - [x] สร้างหน้าระบบกู้คืน/รีเซ็ตรหัสผ่าน (`/forgot-password`, `/reset-password`)
  - [x] เชื่อมต่อ Supabase Auth (Email/Password และ Google OAuth)
  - [x] ตั้งค่า Protected Routes สำหรับหน้าที่ต้องล็อกอิน
- [x] **การจัดการกลุ่มบ้าน (Household Management)**
  - [x] สร้างหน้า Household Selector (`/households`)
  - [x] สร้างหน้า Create Household (`/households/new`)
  - [x] สร้างหน้า Join Household ผ่าน Invite Code (`/join/:inviteCode`)
- [x] **การจัดการงาน (Task Management)**
  - [x] สร้างหน้า Create Task (`/h/:householdId/tasks/new`)
  - [x] สร้างหน้า Task List (`/h/:householdId/tasks`) และระบบ Filter/Sort
  - [x] สร้างหน้า Task Detail (`/h/:householdId/tasks/:taskId`)
  - [x] สร้างหน้า Edit Task (`/h/:householdId/tasks/:taskId/edit`)
  - [x] สร้างระบบการเปลี่ยนสถานะงาน (To Do / In Progress / Done)
  - [x] เชื่อมต่อกับ Supabase Database (CRUD tasks)
- [x] **Dashboard พื้นฐาน**
  - [x] สร้างหน้า Dashboard (`/h/:householdId/dashboard`)
  - [x] แสดงการ์ดสรุปสถิติด่วน และรายการงานของฉันวันนี้
- [x] **งานแก้ไขเพิ่มเติม (MVP fixes)**
  - [x] เพิ่มขั้นตอนบังคับกรอกข้อมูลโปรไฟล์/ตั้งชื่อ เมื่อลงชื่อเข้าใช้ด้วย Google หรือสมัครสมาชิกใหม่
  - [x] แก้ไขปัญหา RLS Infinite Recursion บนตาราง `household_members`
  - [x] ปรับเปลี่ยนและรองรับระบบการแสดงผลภาษาไทยทั้งหมด
- [x] **Testing Phase 1**
  - [x] ทดสอบระบบโดยรวมของ Phase 1 ว่าสามารถใช้งานได้จริง (End-to-End Test) ก่อนเริ่ม Phase 2

### Phase 2 - Advanced Task & Collaboration
- [x] **งานประจำ (Recurring Task)**
  - [x] เพิ่ม UI สำหรับตั้งค่างานประจำในหน้า Create/Edit Task
  - [x] สร้าง Logic (PostgreSQL Trigger) สำหรับสร้างงานประจำซ้ำใหม่อัตโนมัติเมื่อทำเสร็จสิ้น
- [x] **ปฏิทิน (Calendar View)**
  - [x] สร้างหน้า Calendar (`/h/:householdId/calendar`)
  - [x] แสดงงานตามวันที่ในปฏิทินรายเดือนที่สวยงามและรองรับภาษาไทย
- [x] **การทำงานร่วมกัน (Collaboration)**
  - [x] เพิ่มระบบ Checklist ย่อย (Subtasks) ในหน้า Task Detail
  - [x] เพิ่มระบบคอมเมนต์ (Comments) ในหน้า Task Detail
- [x] **Realtime Sync**
  - [x] เชื่อมต่อ Supabase Realtime เพื่อให้หน้าจออัปเดตอัตโนมัติเมื่อมีการเปลี่ยนแปลงสถานะงาน รายการย่อย หรือคอมเมนต์
- [x] **Testing Phase 2**
  - [x] ทดสอบระบบโดยรวมของ Phase 2 ว่าสามารถใช้งานได้จริง (End-to-End Test) เรียบร้อยแล้ว

### Phase 3 - Notification & Reports
- [ ] **ระบบแจ้งเตือน (Notifications)**
  - [ ] สร้างหน้า Notifications (`/notifications`) และ Badge แจ้งเตือนใน Navbar
  - [ ] สร้าง Logic แจ้งเตือนเมื่อได้รับมอบหมายงาน
  - [ ] สร้าง Logic แจ้งเตือนเมื่องานใกล้ครบกำหนด หรือเกินกำหนด
- [ ] **สถิติและรายงาน (Reports/Statistics)**
  - [ ] สร้างหน้า Reports (`/h/:householdId/reports`)
  - [ ] สร้างกราฟและตารางสรุปผลการทำงานของสมาชิก
- [ ] **แนบรูปภาพ (Image Attachments)**
  - [ ] เชื่อมต่อ Supabase Storage
  - [ ] เพิ่มฟีเจอร์อัปโหลดและแสดงรูปภาพหลักฐานในหน้า Task Detail
- [ ] **Testing Phase 3**
  - [ ] ทดสอบระบบโดยรวมของ Phase 3 ว่าสามารถใช้งานได้จริง (End-to-End Test) ก่อนเริ่ม Phase 4

### Phase 4 - Enhancement (Optional/Future)
- [ ] **Push Notification**
  - [ ] รองรับการส่ง Push Notification ไปยังอุปกรณ์มือถือ
- [ ] **Gamification**
  - [ ] สร้างระบบแต้มสะสมจากงานที่ทำเสร็จ
- [ ] **Export Reports**
  - [ ] เพิ่มปุ่ม Export รายงานเป็นไฟล์ PDF และ Excel
- [ ] **Testing Phase 4**
  - [ ] ทดสอบความสมบูรณ์และเสถียรภาพของระบบทั้งหมด

---

## 9. ความเสี่ยงและข้อควรพิจารณา (Risks & Considerations)

- **RLS Policy ผิดพลาด** อาจทำให้ผู้ใช้เห็นข้อมูลบ้านอื่น ต้องทดสอบ policy อย่างละเอียด
- **Recurring Task Logic** ควรใช้ Supabase Edge Function หรือ pg_cron ในการ generate งานซ้ำล่วงหน้า
- **การจัดการ Timezone** ของ due_date ต้องเลือกให้เหมาะกับผู้ใช้แต่ละคน
- **Free Tier Limit ของ Supabase** ควรตรวจสอบ storage/bandwidth หากมีผู้ใช้จำนวนมาก

---

*จบเอกสาร Requirement*
