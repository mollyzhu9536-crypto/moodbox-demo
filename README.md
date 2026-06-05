# Moodbox

一个一天内可以做完的小项目：可分享的匿名留言箱。

## 功能

- 发布匿名或署名留言
- 给留言选择一个心情标签
- 留言墙实时展示和筛选
- 默认使用浏览器 `localStorage` 存储
- 配置 Supabase 后切换为云端存储

## 本地运行

```bash
npm install
npm run dev
```

## Supabase 数据表

在 Supabase SQL Editor 里执行：

```sql
create table messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mood text not null,
  content text not null,
  created_at timestamptz not null default now()
);

alter table messages enable row level security;

create policy "Anyone can read messages"
on messages for select
using (true);

create policy "Anyone can create messages"
on messages for insert
with check (true);
```

然后新建 `.env.local`：

```bash
VITE_SUPABASE_URL=https://你的项目.supabase.co
VITE_SUPABASE_ANON_KEY=你的-anon-key
VITE_SUPABASE_TABLE=messages
```

重启 dev server 后，右上角会显示 `Supabase 云端`。

## GitHub 工作流

```bash
git init
git add .
git commit -m "Build Moodbox demo"
git branch -M main
git remote add origin https://github.com/你的用户名/moodbox-demo.git
git push -u origin main
```

## 部署

推荐用 Vercel：

1. 导入 GitHub 仓库
2. Framework 选择 Vite
3. 如果使用 Supabase，在 Vercel 的 Environment Variables 中加入 `.env.local` 里的三个变量
4. 部署后把链接分享给朋友
