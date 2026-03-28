import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '@/components/admin-layout'
import { RootLayout } from '@/components/layout'
import { RequireAdmin } from '@/components/require-admin'
import { RequireAuth } from '@/components/require-auth'
import { AdminActivityPage } from '@/pages/admin-activity-page'
import { AdminPostsPage } from '@/pages/admin-posts-page'
import { AdminSettingsPage } from '@/pages/admin-settings-page'
import { AdminUsersPage } from '@/pages/admin-users-page'
import { ExportPage } from '@/pages/export-page'
import { ForgotPasswordPage } from '@/pages/forgot-password-page'
import { HomePage } from '@/pages/home-page'
import { LoginPage } from '@/pages/login-page'
import { MyPostsPage } from '@/pages/my-posts-page'
import { PostDetailPage } from '@/pages/post-detail-page'
import { PostFormPage } from '@/pages/post-form-page'
import { PrivatePostsPage } from '@/pages/private-posts-page'
import { ProfilePage } from '@/pages/profile-page'
import { RegisterPage } from '@/pages/register-page'
import { ResetPasswordPage } from '@/pages/reset-password-page'
import { SettingsPage } from '@/pages/settings-page'
import { SharePage } from '@/pages/share-page'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RootLayout />}>
          <Route index element={<HomePage />} />
          <Route path="share/:token" element={<SharePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password/:token" element={<ResetPasswordPage />} />
          <Route path="posts/:postId" element={<PostDetailPage />} />
          <Route path="u/:username" element={<ProfilePage />} />

          <Route element={<RequireAuth />}>
            <Route path="my-posts" element={<MyPostsPage />} />
            <Route path="private-posts" element={<PrivatePostsPage />} />
            <Route path="posts/new" element={<PostFormPage />} />
            <Route path="posts/:postId/edit" element={<PostFormPage />} />
            <Route path="export" element={<ExportPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="posts" replace />} />
              <Route path="posts" element={<AdminPostsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="activity" element={<AdminActivityPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
