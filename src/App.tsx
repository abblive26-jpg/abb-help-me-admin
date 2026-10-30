import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ThemeSwitch } from './components/ThemeSwitch';
import { Loading } from './components/ui';
import { useAuth } from './lib/auth';
import { configured } from './lib/supabase';
import { Account } from './pages/Account';
import { Audit } from './pages/Audit';
import { Content } from './pages/Content';
import { Feedback } from './pages/Feedback';
import { Login } from './pages/Login';
import { MoodAnalysis } from './pages/MoodAnalysis';
import { Overview } from './pages/Overview';
import { Posts } from './pages/Posts';
import { Reports } from './pages/Reports';
import { Safety } from './pages/Safety';
import { Users } from './pages/Users';
import { Wellbeing } from './pages/Wellbeing';

export function App() {
  const { loading, session, role } = useAuth();

  if (!configured) {
    return (
      <div className="login">
        <div className="login-theme"><ThemeSwitch /></div>
        <div className="card">
          <h1>Not connected</h1>
          <p className="muted">Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (locally in <code>.env</code>, on Vercel under
            Project Settings → Environment Variables), then rebuild.</p>
        </div>
      </div>
    );
  }
  if (loading) return <Loading />;
  if (!session || !role) return <Login />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="wellbeing" element={<Wellbeing />} />
        <Route path="mood" element={<MoodAnalysis />} />
        <Route path="feedback" element={<Feedback />} />
        <Route path="reports" element={<Reports />} />
        <Route path="posts" element={<Posts />} />
        <Route path="safety" element={<Safety />} />
        <Route path="users" element={<Users />} />
        <Route path="content" element={<Content />} />
        <Route path="audit" element={<Audit />} />
        <Route path="account" element={<Account />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
