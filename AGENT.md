# AGENT.md

คำแนะนำนี้มีไว้สำหรับ AI coding agent (เช่น Claude Code) ที่จะเข้ามาช่วยพัฒนาโปรเจกต์ **Home Task Manager** เพื่อให้เขียนโค้ดสอดคล้องกับสถาปัตยกรรมและ requirement ที่กำหนดไว้ใน `requirement-home-task-manager.md`

**สำคัญ:** อ่านไฟล์ `requirement-home-task-manager.md` ทั้งหมดก่อนเริ่มงานทุกครั้ง โดยเฉพาะ section 6 (โครงสร้างหน้าจอ) ซึ่งระบุ route, องค์ประกอบ UI และ FR ที่เกี่ยวข้องของแต่ละหน้าไว้อย่างละเอียด — ให้ยึดตามนั้นเป็นหลัก ห้ามเดาหรือออกแบบหน้าจอเพิ่มเองโดยไม่จำเป็น

---

## 1. ภาพรวมโปรเจกต์

ระบบเว็บแอปช่วยจัดการงานบ้าน/task ภายในครอบครัวหรือกลุ่มผู้พักอาศัยร่วมกัน รองรับการสร้างบ้าน (household), เชิญสมาชิก, มอบหมายงาน, ติดตามสถานะ, งานประจำ (recurring), แจ้งเตือน, ปฏิทิน และรายงานสรุปผล

---

## 2. Tech Stack

| ส่วน | เทคโนโลยี |
|------|-----------|
| Frontend | React (Vite) + TypeScript |
| Styling | TailwindCSS |
| State Management | Zustand หรือ React Context |
| Routing | React Router |
| Backend/BaaS | Supabase (Auth, Postgres, Storage, Realtime, Edge Functions) |
| Hosting | Vercel / Netlify (frontend), Supabase Cloud (backend) |

---

## 3. โครงสร้างโปรเจกต์ (แนะนำ)

```
/src
  /components      # Reusable UI components (Navbar, Sidebar, Modal, Toast, LoadingSkeleton ฯลฯ)
  /pages           # หน้าเพจหลัก ตาม route ใน requirement section 6
  /features
    /auth          # Register, Login, ForgotPassword, ResetPassword
    /household     # Selector, Create, Join, Settings, Members
    /tasks         # TaskList, TaskDetail, CreateTask, EditTask
    /calendar
    /notifications
    /reports
    /profile
  /lib
    supabaseClient.ts
  /hooks
  /types           # TypeScript types/interfaces ตรงกับ DB schema
  /store           # Zustand stores
  App.tsx
  main.tsx
/supabase
  /migrations      # SQL migration files
  /functions       # Edge Functions
.env.local
```

---

## 4. Route Map (อ้างอิงจาก requirement section 6)

| หน้า | Route | ต้อง Login? |
|------|-------|-------------|
| Landing | `/` | ไม่ต้อง |
| Register | `/register` | ไม่ต้อง |
| Login | `/login` | ไม่ต้อง |
| Forgot/Reset Password | `/forgot-password`, `/reset-password` | ไม่ต้อง |
| Household Selector | `/households` | ต้อง |
| Create Household | `/households/new` | ต้อง |
| Join Household | `/join/:inviteCode` | ต้อง |
| Dashboard | `/h/:householdId/dashboard` | ต้อง |
| Task List | `/h/:householdId/tasks` | ต้อง |
| Task Detail | `/h/:householdId/tasks/:taskId` | ต้อง |
| Create Task | `/h/:householdId/tasks/new` | ต้อง |
| Edit Task | `/h/:householdId/tasks/:taskId/edit` | ต้อง |
| Calendar | `/h/:householdId/calendar` | ต้อง |
| Household Settings | `/h/:householdId/settings` | ต้อง |
| Member Management | `/h/:householdId/settings/members` | ต้อง |
| Notifications | `/notifications` | ต้อง |
| Profile Settings | `/profile` | ต้อง |
| Reports | `/h/:householdId/reports` | ต้อง |
| 404 | `*` | - |

ทุก route ที่ต้อง login ให้ครอบด้วย Protected Route wrapper ที่เช็ค Supabase session; ทุก route ที่ขึ้นต้นด้วย `/h/:householdId/*` ต้องเช็คเพิ่มว่าผู้ใช้เป็นสมาชิกของ household นั้นจริงก่อน render (กันเข้าถึงบ้านคนอื่นผ่านการเดา URL)

---

## 5. Database & Supabase Conventions

- ใช้ตารางตาม schema ใน requirement section 5: `profiles`, `households`, `household_members`, `tasks`, `task_assignees`, `subtasks`, `comments`, `notifications`
- **ทุกตารางต้องเปิด Row Level Security (RLS)** — ห้าม query ข้าม household โดยเด็ดขาด
- เขียน migration เป็นไฟล์ SQL แยกไว้ใน `/supabase/migrations` ห้ามแก้ schema ตรง ๆ ผ่าน dashboard โดยไม่บันทึกเป็น migration
- ใช้ `supabase gen types typescript` เพื่อ sync type กับ frontend เสมอหลังแก้ schema
- Query ผ่าน Supabase JS client เท่านั้น ห้ามฝัง raw SQL ใน frontend
- Logic ที่ซับซ้อน (generate recurring task, ส่ง notification, คำนวณสถิติ) ให้ทำเป็น Supabase Edge Function หรือ Postgres function/trigger ไม่ใช่ทำใน frontend

---

## 6. Coding Conventions

- ใช้ TypeScript แบบ strict mode เสมอ ห้ามใช้ `any` โดยไม่จำเป็น
- Component ใช้ Functional Component + Hooks เท่านั้น
- ตั้งชื่อไฟล์ component เป็น PascalCase เช่น `TaskCard.tsx`
- ตั้งชื่อ hook ขึ้นต้นด้วย `use` เช่น `useTasks.ts`
- แยก business logic ออกจาก UI component ให้มากที่สุด (เก็บไว้ใน hooks หรือ services)
- ใช้ TailwindCSS utility classes เป็นหลัก หลีกเลี่ยง inline style
- **การออกแบบหน้า UI/UX ให้ไปอิงจากโฟลเดอร์ `design_web` เป็นหลักเสมอ**
- ทุก async call ต้องมี error handling (try/catch หรือ error state) และแสดง Loading Skeleton ระหว่างโหลด (ตาม NFR-01)
- Component ที่ใช้ร่วมกันทุกหน้า (Navbar, Sidebar/Bottom Nav, Toast, Modal, Loading Skeleton) ให้เก็บใน `/src/components` และนำกลับมาใช้ซ้ำ ห้าม copy-paste สร้างใหม่ในแต่ละหน้า

---

## 7. Commands

```bash
# ติดตั้ง dependencies
npm install

# รัน dev server
npm run dev

# build production
npm run build

# type check
npm run typecheck

# lint
npm run lint
```

> หมายเหตุ: หาก script จริงในโปรเจกต์แตกต่างจากนี้ ให้ตรวจสอบ `package.json` ก่อนรันคำสั่งเสมอ

---

## 8. การติดตั้ง Supabase CLI และการ Migrate ฐานข้อมูลอัตโนมัติ

Agent ต้องสามารถติดตั้ง Supabase CLI และรัน migration ขึ้นฐานข้อมูลจริงได้เองโดยไม่ต้องให้ผู้ใช้ทำมือ ให้ทำตามลำดับนี้

### 8.1 ติดตั้ง Supabase CLI

Agent ควรตรวจสอบก่อนว่ามี CLI อยู่แล้วหรือไม่ด้วย `supabase --version` ถ้ายังไม่มีให้เลือกวิธีติดตั้งตาม environment:

```bash
# วิธีที่ 1: npm (ใช้ได้ทุกแพลตฟอร์ม ติดตั้งแบบ dev dependency ของโปรเจกต์ - แนะนำที่สุดสำหรับ agent)
npm install supabase --save-dev
npx supabase --version

# วิธีที่ 2: Homebrew (macOS/Linux ที่มี brew)
brew install supabase/tap/supabase

# วิธีที่ 3: Scoop (Windows)
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# วิธีที่ 4: ดาวน์โหลด binary ตรงจาก GitHub Releases (กรณีไม่มี package manager)
# ดูเวอร์ชันล่าสุดที่ https://github.com/supabase/cli/releases
```

> **หมายเหตุสำคัญ:** ถ้า agent รันอยู่ใน sandbox ที่ไม่มีสิทธิ์ติดตั้งแบบ global (เช่น apt/brew ใช้ไม่ได้ หรือ network ถูกจำกัดโดเมน) ให้ใช้วิธีที่ 1 (`npm install supabase --save-dev` แล้วเรียกผ่าน `npx supabase ...`) เพราะ npm registry มักเปิดให้เข้าถึงได้เสมอ และไม่ต้องใช้สิทธิ์ระดับระบบ

### 8.2 เชื่อมต่อโปรเจกต์กับ Supabase

```bash
# ล็อกอินเข้า Supabase (ต้องมี Access Token จาก https://supabase.com/dashboard/account/tokens)
npx supabase login

# เชื่อมโปรเจกต์ local เข้ากับโปรเจกต์บน Supabase Cloud
npx supabase link --project-ref <PROJECT_REF>
```

`PROJECT_REF` และ Access Token ต้องเก็บเป็น environment variable (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`) ห้าม hardcode ลงในโค้ดหรือ commit ลง git

### 8.3 สร้างและรัน Migration อัตโนมัติ

```bash
# สร้างไฟล์ migration ใหม่ (agent สร้างทุกครั้งที่มีการแก้ schema)
npx supabase migration new <migration_name>
# เช่น: npx supabase migration new create_tasks_table

# เขียน SQL ลงในไฟล์ที่ /supabase/migrations/<timestamp>_<migration_name>.sql

# รัน migration ขึ้น local database (สำหรับพัฒนา/ทดสอบก่อน)
npx supabase start          # เปิด local Postgres + services ผ่าน Docker
npx supabase db reset       # รันทุก migration ใหม่ตั้งแต่ต้นบน local db

# Push migration ขึ้น database จริงบน Supabase Cloud
npx supabase db push

# ดึง type ล่าสุดจาก schema มาใช้ใน frontend ทันทีหลัง migrate
npx supabase gen types typescript --linked > src/types/database.ts
```

**ขั้นตอนมาตรฐานที่ agent ควรทำทุกครั้งที่แก้ไข schema:**
1. `npx supabase migration new <ชื่องาน>` เพื่อสร้างไฟล์ SQL
2. เขียน SQL migration (CREATE TABLE / ALTER TABLE / RLS policy) ลงในไฟล์นั้น
3. รัน `npx supabase db reset` เพื่อทดสอบบน local ก่อน
4. เมื่อทดสอบผ่านแล้ว รัน `npx supabase db push` เพื่อ migrate ขึ้น database จริง
5. รัน `npx supabase gen types typescript --linked > src/types/database.ts` เพื่อ sync type
6. Commit ทั้งไฟล์ migration และไฟล์ type ที่ generate ใหม่ลง git ด้วยกัน

### 8.4 Automate ผ่าน npm scripts (แนะนำให้เพิ่มใน package.json)

```json
{
  "scripts": {
    "db:start": "supabase start",
    "db:reset": "supabase db reset",
    "db:push": "supabase db push",
    "db:types": "supabase gen types typescript --linked > src/types/database.ts",
    "db:migrate": "npm run db:push && npm run db:types"
  }
}
```

จากนั้น agent (หรือผู้ใช้) รันแค่ `npm run db:migrate` ครั้งเดียวก็ migrate ขึ้นจริงและ sync type ให้เสร็จในคำสั่งเดียว

### 8.5 Automate ผ่าน CI/CD (GitHub Actions) — ทางเลือกสำหรับ migrate อัตโนมัติเมื่อ push ขึ้น branch main

```yaml
# .github/workflows/supabase-migrate.yml
name: Deploy Supabase Migrations
on:
  push:
    branches: [main]
    paths:
      - 'supabase/migrations/**'
jobs:
  migrate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: supabase/setup-cli@v1
        with:
          version: latest
      - run: supabase link --project-ref ${{ secrets.SUPABASE_PROJECT_REF }}
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
      - run: supabase db push
        env:
          SUPABASE_ACCESS_TOKEN: ${{ secrets.SUPABASE_ACCESS_TOKEN }}
```

วิธีนี้ทำให้ migration ขึ้น production อัตโนมัติทุกครั้งที่มีไฟล์ migration ใหม่ถูก merge เข้า `main` โดยไม่ต้องรันคำสั่งมือ

### 8.6 ทางเลือกอื่นนอกจาก Supabase CLI (กรณีติดตั้ง CLI ไม่ได้จริง ๆ)

| วิธี | เหมาะกับ | ข้อจำกัด |
|------|----------|----------|
| **Supabase Dashboard → SQL Editor** | รัน SQL migration ด้วยมือแบบเร็ว ๆ ครั้งเดียว | ไม่ track เป็น version, ไม่เหมาะกับทีม/production |
| **psql เชื่อมต่อตรงผ่าน connection string** (`postgresql://postgres:[password]@[host]:5432/postgres`) | เมื่อมี `psql` แต่ไม่มี Supabase CLI | ต้องจัดการ migration versioning เอง |
| **Supabase Management API** (REST API ของ Supabase) | Automate จากระบบอื่นที่เรียก HTTP ได้ โดยไม่ต้องติดตั้ง CLI | ต้องเขียน script เรียก API เอง ซับซ้อนกว่า CLI |
| **ORM migration tool** เช่น Prisma (`prisma migrate deploy`) หรือ Drizzle Kit (`drizzle-kit push`) โดยชี้ไปที่ Supabase Postgres connection string | ทีมที่คุ้นเคยกับ ORM อยู่แล้ว ต้องการ type-safe schema ฝั่ง code | ต้องดูแล RLS/Auth policy แยกต่างหาก เพราะ ORM ไม่รู้จัก Supabase-specific features |
| **Terraform Supabase Provider** | Infrastructure-as-code ระดับองค์กร ต้องการจัดการหลาย environment | Setup ซับซ้อนกว่า เหมาะกับทีมใหญ่มากกว่า MVP |

**คำแนะนำ:** ใช้ Supabase CLI (8.1–8.5) เป็นวิธีหลัก เพราะเป็นเครื่องมือทางการที่รองรับทั้ง migration versioning, RLS, Edge Functions และ type generation ในเครื่องมือเดียว ใช้วิธีอื่นเฉพาะกรณีที่ environment ไม่สามารถติดตั้ง CLI ได้จริง ๆ เท่านั้น

---

## 9. ลำดับความสำคัญในการพัฒนา (อ้างอิงจาก Phase ใน requirement section 8)

1. **Phase 1 (MVP):** Auth (Register/Login/Forgot-Reset Password), Household Selector/Create/Join, Dashboard พื้นฐาน, Task List, Task Detail, Create/Edit Task
2. **Phase 2:** Recurring task, Calendar View, Subtask checklist, คอมเมนต์, Realtime sync
3. **Phase 3:** Notifications center, Reports/Statistics, แนบรูปหลักฐาน (Supabase Storage)
4. **Phase 4:** Push notification, gamification, Export report (PDF/Excel)

Agent ควรพัฒนาตามลำดับ phase นี้ ไม่ควรข้ามไปทำฟีเจอร์ phase หลังก่อนที่ phase ก่อนหน้าจะสมบูรณ์ เว้นแต่ผู้ใช้ระบุเป็นอย่างอื่น
**ข้อบังคับสำคัญ:** เมื่อพัฒนาเสร็จสิ้นในแต่ละ Phase จะต้องทำการทดสอบ (Test) ระบบทั้งหมดใน Phase นั้นให้แน่ใจว่าสามารถใช้งานได้จริง (Functional) ก่อนที่จะข้ามไปทำ Phase ถัดไปเสมอ

---

## 10. ข้อควรระวัง

- ห้าม commit ค่า Supabase API key หรือ secret ลงในโค้ด ให้ใช้ `.env.local` และเข้าถึงผ่าน `import.meta.env`
- ตรวจสอบ RLS policy ทุกครั้งที่เพิ่มตารางใหม่หรือแก้ policy เดิม
- การจัดการ `due_date` ต้องคำนึงถึง timezone ของผู้ใช้แต่ละคน
- หน้าที่ผูกกับ `:householdId` ต้อง validate สิทธิ์สมาชิกทุกครั้งก่อน render ไม่ใช่เชื่อ URL param เพียงอย่างเดียว
- ก่อน merge/ส่งงาน ให้รัน `npm run typecheck` และ `npm run lint` ให้ผ่านทุกครั้ง
- หากไม่แน่ใจ requirement ส่วนใด ให้กลับไปอ้างอิง `requirement-home-task-manager.md` ก่อนตัดสินใจเอง โดยเฉพาะ section 6 สำหรับรายละเอียดหน้าจอ
- ห้าม commit `SUPABASE_ACCESS_TOKEN`, database password, หรือ connection string ลงในโค้ดหรือไฟล์ migration เด็ดขาด ให้เก็บใน environment variable / GitHub Secrets เท่านั้น
- ก่อนรัน `supabase db push` ขึ้น production ทุกครั้ง ต้องรัน `supabase db reset` ทดสอบบน local ให้ผ่านก่อนเสมอ เพื่อป้องกัน migration พังบนฐานข้อมูลจริง
- ไฟล์ migration ที่ merge เข้า `main` แล้วห้ามแก้ไขย้อนหลัง ถ้าต้องแก้ schema เพิ่มเติมให้สร้าง migration ใหม่เสมอ (append-only)
